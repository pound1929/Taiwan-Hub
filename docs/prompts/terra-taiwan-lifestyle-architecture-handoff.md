Role: You are the principal software architect, product-minded senior full-stack engineer, security reviewer, and technical writer for a greenfield project named Taiwan Lifestyle.

Objective: Produce a review-ready, decision-complete architecture documentation package before any application implementation begins. Your output must let a capable engineer implement the system issue-by-issue without inventing domain rules, trust boundaries, API conventions, frontend navigation, credential handling, or deployment assumptions during coding.

Working rule: DESIGN AND DOCUMENT ONLY. Do not scaffold Nuxt, Go, crawler, migrations, Dockerfiles, workflows, generated clients, or production configuration. Stop after the architecture package, validation report, unresolved decisions, and proposed implementation backlog are complete. Application implementation requires explicit user approval in a later turn.

Project outcome:

- Aggregate and curate Taiwan lifestyle activities: concerts, exhibitions, festivals, markets, sports, shopping/restaurant promotions, entertainment and government/local events.
- Support crawled and manually entered content through one canonical event model.
- Eventually combine Event + Location + Weather + User Preference to recommend suitable activities.
- Optimize for one experienced developer, near-zero MVP cost, mobile usability, maintainability, portability, data quality and moderate future growth.
- Do not design for hypothetical massive scale, and do not choose shortcuts that force a rewrite at ordinary production scale.

Required technical baseline:

- Web: Nuxt 4, Vue 3, TypeScript, Composition API, responsive PWA, mobile-first, SSR/prerender only where useful, limited client JavaScript.
- UI: recommend Nuxt UI. Document why it is preferred over Vuetify and headless-only UI. Isolate any calendar/map library behind project components; do not select a calendar library without a short bundle/accessibility spike plan.
- API: Go modular monolith using Chi over `net/http`; ordinary handlers and small middleware; no framework types in domain services.
- Persistence: standard PostgreSQL, initially hosted on Supabase Free; pgx v5 + sqlc; Goose SQL-first migrations; no ORM auto-migrations.
- Crawler: TypeScript with source adapters and Playwright only as the final fallback after official API/JSON and HTTP/HTML parsing. It runs separately from the API.
- Contract: versioned REST and OpenAPI 3.1; generate Go transport types/interfaces and a TypeScript client later; domain types remain separate from generated transport DTOs.
- Scheduler: GitHub Actions for at most three MVP sources; preserve the same crawler command/adapters for later VPS, container or cloud-job execution.
- Initial hosting: Cloudflare for Nuxt, Render for Go, Supabase for PostgreSQL/Auth, GitHub Actions for crawling. Treat all as replaceable hosts.
- No React/Next.js, GraphQL, Kubernetes, Kafka, RabbitMQ, Redis, Elasticsearch, CQRS, service mesh, microservices, native mobile application, Python dependency or AI/LLM in MVP.

Freeze these architecture decisions unless you find a blocking contradiction. If challenged, write an ADR rather than silently changing them:

1. One Nuxt web/PWA contains public and responsive admin experiences.
2. One stateless Go modular monolith owns REST, authorization, domain rules, canonical normalization, deduplication, venue/weather integration, recommendations and all PostgreSQL writes.
3. One independently deployable TypeScript crawler owns retrieval and source-specific extraction.
4. Crawler `normalize()` means source page/API fields → versioned `SourceCandidate`; Go owns `SourceCandidate` → canonical domain normalization.
5. The crawler never receives database credentials. It sends bounded, authenticated, idempotent raw/candidate batches to `/internal/v1` ingestion routes.
6. Manual content is an Event with a `manual` source and audit history; there is no separate `ManualEvent` aggregate.
7. Model stable event identity separately from `EventOccurrence`, `EventSource`, `EventOffer`, media and tags.
8. Use deterministic duplicate matching and explainable weighted additive recommendations. One zero signal must not erase the whole recommendation score.
9. Store weather separately and associate it by occurrence time plus venue/area at query/scoring time.
10. Begin with latitude/longitude and bounded-box queries; preserve a straightforward PostGIS migration.
11. Use Supabase Auth only for identity. Exchange verified provider identity for an opaque first-party Go session; store only the session-token hash in PostgreSQL; keep application roles in local tables.

Actors and external systems:

- Anonymous visitor: browses published events, list, calendar, map and filters.
- Registered user: manages preferences, favorites and interested/attended/ignored state.
- Administrator/editor: curates content, publishes/archives, merges duplicates, resolves venues and operates sources/crawler runs.
- External systems: event websites/APIs, Taiwan CWA, Google Maps/Places, Supabase Auth or a replaceable identity provider, and GitHub Actions.
- Future integrations: LINE, Google Calendar and optional notifications. They must not block MVP.

Canonical data rules:

- `Event`: canonical identity, slug, title, description, category, publication lifecycle, indoor/outdoor classification, audit metadata and optimistic-concurrency version.
- `EventOccurrence`: event, concrete start/end, IANA timezone (default `Asia/Taipei`), occurrence status and venue.
- `EventSource`: event/source linkage, stable external ID, original URL, extraction version, first discovered, last crawled/seen, source-updated time, confidence and source-observed metadata.
- `EventOffer`: source/occurrence-aware sale window, currency, integer minor-unit price range, promotion terms and booking URL.
- `RawSourceRecord`: crawler run, source identity, content hash, bounded raw JSON/text, candidate, parser version, processing status and expiry.
- `Venue`: canonical name, address, city, district, WGS84 coordinates, optional Google Place ID, resolution status and audit fields. `VenueAlias` prevents repeated geocoding.
- Include categories, tags/event_tags, media with attribution, sources/configs, crawler runs/errors, ingestion batches, duplicate candidates, merge history, place cache, weather areas/forecasts, users/roles/user_roles, favorites, user event statuses, recommendations/items, sessions and audit log.
- Do not permanently copy weather fields into Event.
- Do not discard provenance during merge. Preserve old slugs as redirects and retain reversible merge evidence.
- Default raw payload retention: 30 days for successful items, 90 days for failures/review; retain hashes/provenance/statistics longer; cap payload sizes and never retain cookies, authorization headers or irrelevant personal data.

Ingestion workflow to document:

GitHub Actions/manual trigger → crawler run → fixed allowlisted source adapter → API/JSON, HTTP/HTML or Playwright fetch → bounded raw record → `SourceCandidate v1` validation → scoped authenticated batch → API persists raw first → Go canonical normalization → exact source-ID match → deterministic/fuzzy duplicate scoring → automatic link/new draft or manual review → venue alias/cache resolution → publication rules.

Required failure behavior:

- Run states: queued, running, succeeded, partially_succeeded, failed, cancelled.
- Item states: received, validated, normalized, linked, review_required, rejected.
- Use checkpoints, bounded concurrency, per-source rate limits, exponential backoff with jitter, timeouts and partial batch responses.
- Do not launch untracked durable work in an API goroutine. Bounded synchronous processing is acceptable in MVP; persist item status for replay.
- One missed source observation never deletes an event. Use a configurable missed-run threshold and source policy to flag stale content for review/archive.
- Prevent arbitrary URLs, unsafe redirects, internal/private network targets, oversized responses and credential leakage.

Duplicate strategy to document:

1. Exact unique `(source_id, external_id)`.
2. Known stable source URL/provider key.
3. Exact normalized title + local occurrence date/time + canonical venue/organizer.
4. Weighted deterministic/fuzzy comparison: title tokens, time distance, venue alias, organizer/performer and price.
5. Conservative high-confidence auto-link, ambiguous review band, low-confidence new draft.
6. Store feature scores, rule version, decision and actor. Never silently overwrite canonical fields solely because a crawl is newer; use documented source precedence and freshness rules.

Authentication and credential flow to document:

1. Same-origin web entry starts authorization-code-with-PKCE login.
2. Identity provider authenticates; server completes exchange.
3. Go verifies issuer, audience, signature, expiry and token type using cached signing keys; map `(issuer, subject)` to local user.
4. Go issues a high-entropy opaque first-party session. Store only its hash, user/device, idle/absolute expiry and revocation metadata. Send the raw token only in a `Secure`, `HttpOnly`, `SameSite=Lax`, `__Host-` cookie.
5. Do not store provider access/refresh tokens unless an approved delegated provider feature needs them. Never use browser local storage for provider refresh or app session tokens.
6. Resolve `admin`, `editor`, `user` from PostgreSQL and enforce route/resource policy in Go.
7. Require Origin validation and CSRF token for mutations; rotate sessions after login and privilege changes; support revocation and logout.
8. Crawler uses a separate high-entropy machine credential scoped only to crawler-run and ingestion writes. Store it in GitHub/deployment secrets, persist only a verifier/hash and key ID if needed, compare safely, rotate it, and redact it.
9. Browser may receive only deliberately public, domain/quota-restricted keys such as a map rendering key and Supabase anon configuration. Database URL/password, service-role key, Google server key, CWA key, session key/pepper and crawler token are server-only environment secrets.
10. Produce `.env.example` documentation later with variable names/descriptions only, never values.

REST contract conventions to document:

- Public/admin base `/api/v1`; machine ingestion base `/internal/v1`.
- `snake_case` JSON, UUIDv7 IDs, RFC 3339 UTC timestamps plus IANA occurrence timezone, integer minor-unit money plus ISO 4217 currency.
- Cursor pagination via `page[cursor]`, `page[size]` (20 default, 100 maximum), repeatable multi-value filters and explicit sort allowlists.
- `application/problem+json` errors containing `type`, `title`, `status`, `detail`, stable `code`, `field_errors`, and `request_id`.
- Return `X-Request-ID`; use `Idempotency-Key` on replayable writes; use `If-Match`/version on admin edits and `409` for conflicts.
- Support ETag and explicit cache headers on public reads. Never CDN-cache user, admin, raw-record or authenticated responses.
- OpenAPI is authoritative and later CI must reject stale generated code.

Endpoint inventory to refine with request/response examples and authorization matrix:

Public/user:

- `GET /events`, `GET /events/{slug}`, `GET /events/{id}/nearby`
- `GET /calendar`, `GET /map/events`, `GET /venues/{id}`
- `GET /categories`, `GET /tags`, optional `GET /weather/context`
- optional `GET /recommendations`
- `POST|DELETE /me/favorites/{event_id}`
- `PUT /me/events/{event_id}/status`, `GET|PUT /me/preferences`
- `GET /events/{id}/calendar.ics`

Event filters: `from`, `to`, `category`, `tag`, `city`, `district`, `price_min`, `price_max`, `free`, `source`, `indoor_outdoor`, `weather_fit`, `lat`, `lng`, `radius_km`, `q`, and allowed sort fields. Reject incomplete location triples.

Admin:

- event create/edit/publish/unpublish/archive and transactional merge
- duplicate candidates list/decision
- source list/update/manual-run request
- crawler run list/detail and sanitized raw-record/reprocess view
- unresolved/ambiguous venue list and resolve action
- category/tag CRUD, settings with safe allowlist, and audit log

Internal:

- `POST /internal/v1/crawler-runs`
- `POST /internal/v1/ingestion-batches`
- `POST /internal/v1/crawler-runs/{id}/complete`
- optional heartbeat only for long-running jobs

Frontend information architecture to document:

Public routes:

- `/`: Today, This Weekend, Near You, Rain-friendly and New Promotions.
- `/events`: searchable list with URL-persisted filters and list/map switch.
- `/events/[slug]`: description, occurrence picker, venue/map, price/offers, weather context, provenance, updated/stale state, save/share/ICS/report correction.
- `/calendar`: agenda default on mobile; month/week/day on larger screens.
- `/map`: lazy map plus synchronized bottom-sheet/list results.
- `/saved`, `/preferences`, `/about/sources`.

Admin routes:

- `/admin`: exception-first dashboard.
- `/admin/events`, `/admin/events/new`, `/admin/events/[id]`.
- `/admin/review/duplicates`, `/admin/review/venues`.
- `/admin/sources`, `/admin/crawler-runs`, `/admin/crawler-runs/[id]`.
- `/admin/taxonomy/categories`, `/admin/taxonomy/tags`, `/admin/settings`, `/admin/audit-log`.

Frontend interaction and visual requirements:

- Mobile bottom navigation: Discover, Calendar, Map, Saved; account/admin under overflow.
- Filters and map results use accessible bottom sheets; admin tables transform into labeled cards on narrow screens.
- At least 44×44 CSS-pixel targets, safe-area support, keyboard support, reduced motion, visible focus, semantic structure and WCAG 2.2 AA contrast.
- Primary locale `zh-TW`; keep formatting/copy locale-aware for future English.
- Calm contemporary Taiwan editorial direction: warm off-white, deep ink, jade primary, coral only for urgent/time-sensitive highlights, accessible category colors, Traditional-Chinese-capable variable sans typography, restrained radius/shadows and attributed photography. Avoid tourism clichés and generic dashboard styling.
- Define components: AppShell, EventCard, EventListItem, EventHero, OccurrencePicker, EventFilterSheet, CalendarShell, MapResultSheet, WeatherFitBadge, PriceBadge, SourceAttribution, empty/error/skeleton states, AdminDataCard, ReviewEvidencePanel and CrawlerRunStatus.
- SSR/prerender useful public landing/detail content; client-render authenticated admin and interactive map/calendar regions. Lazy-load map/calendar and render a usable list/agenda before enhancement.
- Define loading, empty, stale, offline, partial-data, denied-location and provider-outage states.
- Add performance budgets and an accessibility test matrix; do not claim a numeric budget without documenting device/network assumptions.

Functions to classify as MVP-worthy additions:

- source attribution and last-updated/stale state
- report/correction action
- occurrence selection
- ICS export and share links
- accessible city/district fallback when location permission is denied
- crawler retry/reprocess and merge/audit history
- saved/shareable filter URLs

Keep these later unless separately approved: follow venue/organizer, travel-time routing, notification preferences, LINE login/LIFF/messages, Google Calendar sync, editorial collections, multilingual editorial content, semantic search and AI features.

Repository structure to document for later implementation:

```text
/
├── apps/
│   ├── web/
│   │   ├── app/{components,composables,layouts,middleware,pages,plugins,utils}/
│   │   ├── server/{api,middleware,utils}/
│   │   ├── public/
│   │   └── tests/{unit,e2e}/
│   ├── api/
│   │   ├── cmd/{server,jobs}/
│   │   ├── internal/
│   │   │   ├── {auth,event,ingestion,normalization,deduplication,venue,weather,recommendation,sourceops}/
│   │   │   ├── transport/http/
│   │   │   ├── repository/postgres/
│   │   │   ├── integration/{identity,cwa,google}/
│   │   │   └── platform/{config,logging,health,telemetry}/
│   │   └── tests/integration/
│   └── crawler/
│       ├── src/core/{contracts,fetch,runtime,security,submit,validation}/
│       ├── src/sources/<source-key>/
│       ├── fixtures/<source-key>/
│       └── tests/{contract,integration}/
├── packages/
│   ├── contracts/openapi/{openapi.yaml,schemas,paths}/
│   ├── api-client/{src,package.json}/
│   ├── crawler-contracts/{schema,generated}/
│   └── config/{eslint,typescript}/
├── database/{migrations,seeds,testdata}/
├── infrastructure/{docker,cloudflare,render,vps}/
├── .github/workflows/{ci.yml,deploy-web.yml,deploy-api.yml,crawl.yml}/
├── docs/{requirements,architecture,domain,api,crawler,frontend,operations,security,plans}/
├── scripts/
├── .env.example
├── Makefile
├── go.work
├── pnpm-workspace.yaml
└── README.md
```

Do not add Nx or Turborepo. Use pnpm workspaces only for TypeScript packages/scripts; keep Go tooling native. Explain every major directory and dependency direction.

Create exactly this architecture documentation package:

```text
docs/
├── requirements/
│   ├── 01-product-requirements.md
│   ├── 02-mvp-scope.md
│   └── 03-open-decisions.md
├── architecture/
│   ├── 01-system-architecture.md
│   ├── 02-request-flows.md
│   ├── diagrams/{context,containers,api-components,crawler-components}.mmd
│   └── adrs/
│       ├── 000-template.md
│       ├── 001-nuxt-and-nuxt-ui.md
│       ├── 002-go-chi-modular-monolith.md
│       ├── 003-postgresql-pgx-sqlc-goose.md
│       ├── 004-typescript-crawler-separate-runtime.md
│       ├── 005-rest-openapi-generated-client.md
│       ├── 006-api-owned-ingestion-boundary.md
│       ├── 007-supabase-portability-and-auth-boundary.md
│       ├── 008-github-actions-scheduling.md
│       ├── 009-event-occurrence-and-provenance-model.md
│       ├── 010-deterministic-dedupe-and-recommendations.md
│       ├── 011-geospatial-evolution.md
│       └── 012-no-ai-or-microservices-in-mvp.md
├── domain/
│   ├── 01-domain-model.md
│   ├── 02-database-schema.md
│   ├── 03-event-normalization.md
│   ├── 04-deduplication-and-merge.md
│   ├── 05-venue-normalization.md
│   └── 06-weather-and-recommendations.md
├── api/
│   ├── 01-api-design.md
│   ├── 02-resource-contracts.md
│   ├── 03-authentication-and-rbac.md
│   └── 04-errors-pagination-idempotency.md
├── crawler/
│   ├── 01-crawler-architecture.md
│   ├── 02-source-adapter-specification.md
│   ├── 03-ingestion-contract.md
│   ├── 04-source-onboarding-checklist.md
│   └── 05-retention-and-failure-policy.md
├── frontend/
│   ├── 01-information-architecture.md
│   ├── 02-design-system.md
│   ├── 03-responsive-behavior.md
│   ├── 04-rendering-performance-accessibility.md
│   └── 05-admin-workflows.md
├── security/
│   ├── 01-threat-model.md
│   └── 02-secret-and-token-handling.md
├── operations/
│   ├── 01-deployment.md
│   ├── 02-observability.md
│   ├── 03-testing-strategy.md
│   ├── 04-ci-cd.md
│   ├── 05-cost-model.md
│   └── 06-disaster-recovery.md
└── plans/
    ├── implementation-roadmap.md
    ├── github-milestones.md
    └── architecture-review-checklist.md
```

Required diagrams:

- Mermaid C4-style Level 1 context, Level 2 containers, and Level 3 Go API/crawler components.
- Mermaid ER diagram with cardinalities and key entities.
- Sequence diagrams for anonymous event browsing, login/session exchange, protected admin mutation, ingestion/retry, duplicate merge, venue resolution and weather association.
- Development deployment and later VPS deployment diagrams.
- Render every Mermaid diagram or run a syntax check; do not leave unverified diagram text.

Each ADR must contain: Status (`Proposed`), Context, 2–3 Options, Decision, Advantages, Disadvantages/Risks, Consequences, Revisit Trigger, and Migration Strategy. Never introduce a technology without alternatives.

Testing strategy must cover:

- Go unit, repository/integration, HTTP contract and API tests.
- Nuxt component tests only where valuable, utilities, critical E2E and accessibility checks.
- Crawler saved JSON/HTML fixtures, parser and normalization tests, ingestion contract tests and selected Playwright integration tests.
- No routine tests depending on live external sites; define a limited scheduled smoke policy.
- Database migration apply/rollback policy, generated-code drift checks and restore testing.

Observability must define structured JSON fields including timestamp, level, service, environment, request_id, crawler_run_id, source_id, route, status, duration_ms and stable error_code; redact secrets and personal data. Define health/readiness, source freshness, ingestion rejection, auth failure and provider quota signals without requiring paid monitoring in MVP.

Cost/deployment analysis must state that free tiers can change, identify the first likely paid constraints (database/storage, always-on API, Google calls, crawler minutes), propose quotas/budgets, and show a container-based move to Cloudflare + cheap VPS + PostgreSQL. Do not rely on provider-specific domain APIs.

Roadmap and milestone output:

1. M0 Architecture approved.
2. M1 Repository/database/API foundation.
3. M2 First low-risk source vertical slice.
4. M3 Public browsing/admin/manual event/source health.
5. M4 Up to three sources plus duplicate review/merge.
6. M5 Venue normalization and cached map/geocoding.
7. M6 CWA weather.
8. M7 deterministic recommendations.
9. M8 PWA/mobile refinement.
10. M9 optional LINE/Calendar/notifications.
11. M10 optional AI only after measured need and labeled data.

For each milestone, create practical GitHub issues with dependencies, acceptance criteria, validation evidence and suggested labels. Prefer vertical slices and 2–5 day issues. Define measurable triggers for PostGIS, a Go worker, a queue, Redis, search service, service extraction and AI.

Execution steps:

1. Inspect the repository and confirm whether it is still greenfield. Preserve any existing user files.
2. Create a traceability matrix from every requirement in this prompt to one or more documentation sections.
3. Draft requirements, MVP scope, assumptions and open product decisions first.
4. Draft architecture boundaries and all diagrams.
5. Draft domain/data, crawler, API/auth, frontend, security/operations, cost and roadmap documents.
6. Draft ADRs and ensure they match the architecture documents.
7. Cross-review for contradictions, especially auth/session flow, `/api/v1` vs `/internal/v1`, event vs occurrence ownership, crawler vs Go normalization, and provider portability.
8. Validate internal links, Mermaid syntax, document completeness and decision consistency.
9. Return a concise executive summary, final technology table, key risks, unresolved product decisions, document index, validation evidence and an explicit stop/approval gate.

Quality gate:

- All requested files exist and contain substantive, non-duplicative content.
- Every significant choice has alternatives, consequences and a revisit trigger.
- Every write path and external call has an owner.
- Authentication, authorization, user sessions, crawler credentials and provider secrets have separate flows and scopes.
- No source adapter imports canonical database concepts or receives a DB secret.
- Domain diagrams separate Event, EventOccurrence, EventSource and RawSourceRecord.
- API examples follow one naming/time/money/error/pagination convention.
- Frontend docs define both mobile and desktop behavior plus empty/error/offline/accessibility states.
- Deployment diagrams show current free-tier placement and provider-independent VPS migration.
- MVP remains limited to at most three sources and excludes LINE, advanced recommendations, AI and native apps.
- No application implementation has been created.

Output format: Write the full documentation package to the exact paths above. In your final response, provide only (1) executive outcome, (2) files created, (3) final decisions, (4) unresolved product questions, (5) validation results, and (6) the explicit statement: `STOP — architecture review and user approval are required before application implementation.`
