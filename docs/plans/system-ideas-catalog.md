# Taiwan-Hub System Ideas Catalog

Processed synthesis of every idea, rule, and decision documented across
`docs/` (requirements, architecture, domain, api, crawler, frontend,
security, operations, plans) and the current `apps/` code. Use this as the
single index of *what the system is supposed to be* versus *what exists today*.

---

## 1. What the system is

**Taiwan Lifestyle** — a curated, attributable catalog of Taiwan lifestyle
activities (concerts, exhibitions, festivals, markets, sports, promotions,
entertainment, government/local events). It aggregates permitted source
material plus staff-entered content into one canonical model, and later
recommends activities by combining event + location + weather + preference.

- MVP serves Taiwan in `zh-TW`, mobile-first, PWA.
- Optimizes for **trustworthy data over catalog size**.
- One experienced engineer, near-zero cost, portability over vendor lock-in.
- **Event = stable editorial identity; Occurrence = one concrete time/place.**
- The Go API is the **only writer of canonical data**. External content is
  untrusted until persisted raw → validated → normalized → deduplicated →
  venue-resolved → published under editorial policy.

## 2. Actors

| Actor | Outcome |
|---|---|
| Visitor | Find published activities by time/place/category/price/search, no account |
| Member | Favorites, interested/attended/ignored status, preferences |
| Editor | Turn crawled/manual material into publishable events; fix content |
| Admin | Operate sources/runs, resolve venues and duplicates, taxonomy, audit |

## 3. Functional requirements (FR-01..FR-10)

1. Browse published events in **list, calendar, map** views without losing filters.
2. Search/filter by time, category, tag, city/district, price/free, source,
   indoor/outdoor, weather fit, and `lat+lng+radius` (all-or-none); filters
   are shareable in the URL.
3. Event detail: occurrence picker, venue, offers, weather context,
   source attribution, updated/stale state, share, ICS export,
   correction report.
4. One event → many occurrences, venues, offers, media, tags, sources.
   *Cancelled is a status, never an implicit delete.*
5. Member favorites + event status; unauthenticated attempts invite login
   and preserve destination.
6. Member preferences (interests, distance, price, weather);
   recommendations must be explainable and never conceal eligible events.
7. Staff: manual drafts, conflict-protected edits, publish/unpublish/
   archive, audit history.
8. Staff workflows: duplicate evidence/decisions, transactional merges with
   redirects/history, unresolved venues, source settings, crawler runs,
   sanitized raw records, taxonomy, audit log.
9. Provenance is public: every event identifies sources and update timing;
   crawler material is never published without validation + editorial rules.
10. Only configured, permitted sources are ingested. A missed observation
    flags content after a source-policy threshold — never deletes it.

## 4. Core domain ideas

### Entity model

- `Event` — editorial identity: UUIDv7, unique slug, status
  `draft → review → published → archived`, optimistic `version`. No time
  fields, no raw payload.
- `EventOccurrence` — start/end, IANA timezone (default `Asia/Taipei`),
  venue, status (active/cancelled/postponed). `start_at < end_at` when end
  known; absent end is `null` (never synthesized).
- `EventSource` — provenance link: `(source_id, external_id)` unique,
  original URL, extraction version, first/last seen, confidence.
- `RawSourceRecord` — bounded sanitized evidence per crawl item: content
  hash, candidate, parser version, processing state, expiry. Never public.
- `Venue` / `VenueAlias` — canonical place + observed-name mappings that
  prevent repeated geocoding. Aliases never overwrite the canonical name.
- `EventOffer` — integer minor-unit prices + ISO 4217 currency (free = 0
  with currency; unknown = `null`, never 0), sale windows, terms, booking URL.
- `EventMedia` — remote URLs + attribution only; no copied binaries.
- `DedupeCandidate` / `EventMerge` — reviewable identity decisions;
  merges are immutable, provenance-preserving, reversible via evidence.
- `WeatherArea` / `WeatherForecast` — external, TTL-cached; never copied
  onto events; selected at read/score time.
- Manual events reuse the same model via a `manual` source type —
  **no `ManualEvent` aggregate**.
- Soft archive for normal ops; hard delete only for privacy/legal.

### Lifecycle rules

- Event: `draft → review → published → archived` (archive → draft allowed
  for correction).
- CrawlerRun: `queued → running → succeeded | partially_succeeded |
  failed | cancelled`.
- RawSourceRecord: `received → validated → normalized → linked |
  review_required | rejected`.
- Every staff mutation emits an immutable `audit_log` entry (actor,
  action, target, before/after, request ID).
- Merge = transaction: lock survivor+loser, rewire relations, archive
  loser, reserve its slug as a permanent redirect, immutable `event_merges`
  record. No merge deletes provenance or audit history.

### Normalization rules

- Adapters emit `SourceCandidate v1` (source fields → candidate);
  the API owns candidate → canonical. Adapters never fabricate values.
- Unicode-normalize display text vs. comparison keys separately;
  preserve Traditional Chinese distinctions.
- Dates parsed in source-declared timezone else `Asia/Taipei` (record the
  assumption); instants stored UTC + original IANA zone. Date-only →
  documented all-day representation, never midnight guesses.
- Ingestion replay identity: `(source_id, external_id, content_hash,
  adapter_version)` — replays return the stored outcome, never re-create.
- Source precedence: each source declares field ownership + max freshness;
  a newer crawl never overrides editorial fields by timestamp alone.

### Deduplication

Ordered decision sequence: exact `(source_id, external_id)` → stable URL/
provider key → normalized title+date+venue → weighted features:

| Feature | Weight |
|---|---:|
| title token similarity | 0.40 |
| start-time proximity | 0.25 |
| venue alias/canonical match | 0.20 |
| organizer/performer | 0.10 |
| price-range compatibility | 0.05 |

- `≥0.90` auto-link (with no hard conflict), `0.60–0.89` review queue,
  `<0.60` new draft. Thresholds are versioned config — ADR + offline
  evaluation to change.
- Hard conflicts veto auto-link: different date/time, exclusive venue,
  different organizer, source identity already linked elsewhere.
- Rejected comparisons persist as negative evidence per rule version.

### Venue resolution

- Resolution states: `resolved / unresolved / ambiguous / manual_review /
  retired`; unresolved venues block location-dependent claims only.
- Flow: alias lookup → canonical candidate → bounded provider cache →
  API-side geocoding (never user location) → accept unique high-confidence
  in-Taiwan result else review queue.
- lat/lng + indexed bounding-box in MVP; PostGIS only after measured need.

### Weather & recommendations

- CWA forecasts mapped to `weather_areas`, TTL-cached; matched to
  occurrence venue area + interval. Unavailable → explicit `unavailable`
  state, never inferred from another city.
- Eligibility first (published + active upcoming occurrence + user
  constraints), then **weighted additive** score; missing inputs are
  neutral, never zero-out:

| Feature | Weight | Reason code |
|---|---:|---|
| category/tag match | 0.30 | `matches_interests` |
| proximity/city-district | 0.20 | `nearby` / `in_selected_area` |
| time-window fit | 0.15 | `fits_your_time` |
| price/free fit | 0.15 | `within_budget` / `free` |
| weather/indoor-outdoor | 0.10 | `weather_suitable` / `rain_friendly` |
| freshness/editorial | 0.10 | `recently_updated` / `editorial_pick` |

- Score normalized by available weight total; tie-break = nearest start
  then UUIDv7. Deterministic fixtures required (rain/outdoor vs indoor,
  unknown weather, no location, ties). No ML/LLM in MVP.

## 5. Crawler system ideas

- Separate TypeScript runtime; owns retrieval/parsing/checkpoints/submit
  retries only — no canonical rules, no DB credentials.
- Module direction: `core/{contracts,runtime,fetch,security,validation,
  submit}` never imports adapters; `sources/<key>` adapters use core only.
- Retrieval ladder: official API/JSON → HTTP/HTML parse → Playwright
  (justified, recorded, fixture-backed last resort).
- Security: host allowlist, private-IP/redirect rejection, byte/time caps,
  secret redaction. No arbitrary URLs ever.
- Idempotent bounded batches to `/internal/v1` (limits: 100 items / 1 MiB /
  64 KiB per item in the crawler doc; API doc proposes 500 / 5 MiB / 256 KiB
  — **discrepancy to reconcile**). Same key+body → same result.
- Retry only transient failures (timeout, 429, selected 5xx) with backoff +
  jitter + `Retry-After`; never retry validation/permission/parser errors.
- Checkpoints committed only after a page is durably submitted; cancelled
  run records accepted work, needs a new run.
- Raw retention: 30 days success / 90 days failure-review payloads;
  hashes/provenance/stats longer; staff can pin with reason+expiry;
  scheduled observable purge.
- One missed observation never deletes; source-configurable missed-run
  threshold → stale flag → policy-driven archive.
- Onboarding is a gated checklist (permissions, attribution, rate limits,
  fixtures, baselines, owner, alerts) — enabling is an audited admin action.

## 6. API contract ideas

- `/api/v1` public+admin, `/internal/v1` machine ingestion.
- `snake_case` JSON, UUIDv7 IDs, RFC 3339 UTC + IANA timezone, minor-unit
  money, `X-Request-ID` everywhere.
- Cursor pagination `page[cursor]/page[size]` (20/100); opaque signed
  cursors bound to query+sort; OR within a field, AND across fields;
  allowlisted sort keys with `-` prefix.
- `application/problem+json` errors with stable `code`, `field_errors`,
  `request_id`; specific status map (400/401/403/404/409/413/415/428/429/500).
- `Idempotency-Key` on replayable writes (24h records, `409` on key/body
  mismatch); `If-Match`/version on admin edits (`428` missing, `409` stale).
- ETag + `public max-age=60 swr=300` on public GETs (taxonomy up to 1h;
  map/weather ≤60s); `private no-store` on anything authenticated.
- Rate limits per class: public 120/min IP (search/map 30), user 120/min,
  editor 60/min, admin-sensitive 20/min, ingestion 10 batches/min/key.
- Endpoints: discovery (`/events`, `/{slug}`, `/nearby`, `/calendar`,
  `/map/events`, `/venues/{id}`, `/categories`, `/tags`,
  `/weather/context`, `.ics`), personalization (`/recommendations`,
  `/me/favorites`, `/me/events/{id}/status`, `/me/preferences`), session
  (`/auth/login|callback|logout|csrf`, `/me`), admin (events CRUD +
  publish/unpublish/archive/merge, dedupe decisions, sources, runs,
  raw-records, venues, taxonomy, settings, audit-log), internal
  (crawler-runs create/complete/heartbeat, ingestion-batches).

## 7. Auth & security ideas

- PKCE auth-code flow via same-origin boundary → IdP verifies → Go
  exchanges server-side → maps `(issuer, subject)` to local user →
  issues opaque first-party session.
- Session = `__Host-` `Secure HttpOnly SameSite=Lax` cookie; DB stores
  keyed hash only; 7-day idle / 30-day absolute; rotate on login/role
  change; CSRF token + Origin check on mutations.
- Roles `user < editor < admin`, additive, resolved from PostgreSQL;
  frontend route middleware is UX only.
- Provider tokens discarded after exchange; nothing sensitive in browser
  storage.
- Crawler credential: high-entropy, per-deployment, source-scoped, hash
  persisted, constant-time compare, dual-key rotation.
- Credential inventory disciplines every secret (owner/storage/reach/
  rotation/logging); `.env.example` names only; CI masks values.
- Threat model covers XSS/CSRF/session theft, IdP substitution, privilege
  escalation, SSRF/redirect/parser compromise, ingestion forgery/replay,
  injection, enumeration/DDoS/cache leaks, provider poisoning, supply
  chain (pinned actions, least-privilege tokens).
- Required automated abuse tests before public ingestion.

## 8. Frontend ideas

### Routes

- Public: `/` (Today / This Weekend / Near You / Rain-friendly / New
  Promotions), `/events` (URL-persisted filters + list/map switch),
  `/events/[slug]`, `/calendar` (agenda-first mobile), `/map` (lazy),
  `/saved`, `/preferences`, `/about/sources`.
- Admin: `/admin` (exception-first dashboard), `/admin/events[/new]/[id]`,
  `/admin/review/{duplicates,venues}`, `/admin/sources`,
  `/admin/crawler-runs[/id]`, `/admin/taxonomy/{categories,tags}`,
  `/admin/settings`, `/admin/audit-log`.

### Interaction/visual

- Mobile bottom nav: Discover / Calendar / Map / Saved (+overflow);
  filters & map results in accessible bottom sheets; admin tables →
  labeled `AdminDataCard`s; 44×44 px targets; safe areas; location opt-in
  with city/district fallback.
- Visual direction: calm Taiwan editorial — warm off-white, deep ink,
  **jade primary**, coral reserved for urgent/time-sensitive; Traditional-
  Chinese-capable variable sans; restrained radius/shadow; attributed
  photography only.
- Components: `AppShell`, `EventCard`, `EventListItem`, `EventHero`,
  `OccurrencePicker`, `EventFilterSheet`, `CalendarShell`,
  `MapResultSheet`, `WeatherFitBadge`, `PriceBadge`, `SourceAttribution`,
  `EmptyState`, `ErrorState`, `Skeleton`, `AdminDataCard`,
  `ReviewEvidencePanel`, `CrawlerRunStatus`.
- Rendering: SSR/prerender public landing/detail; SSR list/agenda +
  client enhancement; map & rich calendar lazy client-only; admin/member
  client-rendered. Numeric budgets only after device/network assumptions
  are recorded. WCAG 2.2 AA matrix (keyboard, semantics, contrast,
  reflow, motion, screen reader).

### Dashboard order (admin)

Failed/partial runs → publication-blocking exceptions → dedupe + venue
queues → drafts awaiting review → aggregate metrics.

## 9. Operations ideas

- Initial hosting adapters: Cloudflare (Nuxt), Render (Go), Supabase
  (Postgres/Auth), GitHub Actions (crawler) — all replaceable; VPS
  container path documented.
- Local dev uses SQLite file; production PostgreSQL via `DATABASE_URL`.
- Health = `/healthz` liveness, `/readyz` readiness (must not fail on
  optional provider outage).
- Structured JSON logs (request/run/source IDs, no secrets/PII); metrics:
  request/auth/rate-limit/ingestion/run/freshness/provider-quota/backup.
- Alert thresholds: readiness, source freshness (2× schedule), ingestion
  quality (>20% reject+review or 3× baseline), auth anomalies (5×
  baseline), provider quota (80%), backup validation.
- Independent workflows: CI vs deploy-web vs deploy-api vs crawl —
  releases never trigger crawls; crawl is independently pausable.
- Cost guardrails: free tiers first, 80% quota alerts, monthly TWD caps,
  provider breach degrades enrichment not browsing.
- DR: RPO 24h / RTO 8h, daily backups, 7 daily + 4 weekly restore points,
  quarterly restore tests, per-scenario runbooks, blameless reviews.
- Scale triggers: PostGIS / worker / queue / Redis / search service / AI
  each has a *measured* adoption trigger — none by default.

## 10. Frozen architecture decisions (ADRs)

| # | Decision |
|---|---|
| 001 | Nuxt 4 + Nuxt UI (over Vuetify/headless) |
| 002 | Go + Chi modular monolith (over microservices/stdlib/Gin) |
| 003 | PostgreSQL + pgx/sqlc/Goose (over GORM/Ent/ORM migrations) |
| 004 | Separate TypeScript crawler runtime (Playwright-capable) |
| 005 | REST + OpenAPI 3.1, generated TS client (over GraphQL/hand models) |
| 006 | API-owned ingestion boundary; crawler never has DB creds |
| 007 | Supabase identity → opaque first-party session; local RBAC |
| 008 | GitHub Actions scheduling for ≤3 MVP sources |
| 009 | Event + occurrences + event_sources model |
| 010 | Deterministic dedupe + additive recommendations |
| 011 | lat/lng bbox now, PostGIS on measured trigger |
| 012 | No AI/microservices in MVP |

## 11. Open product decisions (OD-01..OD-09)

| ID | Decision | Default | Blocks |
|---|---|---|---|
| OD-01 | Publication policy | staff review before publish | source onboarding |
| OD-02 | Source permission/licensing | recorded terms+robots+attribution | each source |
| OD-03 | Account scope/age policy | general consumer | public beta |
| OD-04 | Location privacy | opt-in, not persisted | implementation |
| OD-05 | Retention/correction SLA | 30/90-day raw, SLA TBD | production |
| OD-06 | Notifications | none in MVP | Phase 2 |
| OD-07 | Language | `zh-TW` only | content sign-off |
| OD-08 | Launch geography | Taiwan-wide schema, cities TBD | source priority |
| OD-09 | Recommendation release | designed, not exposed | Phase 2 |

Escalation: changing OD-01/02/03/07 stops review for a written product
decision.

## 12. Explicit scope boundaries

- **In MVP:** ≤3 permitted sources, manual events, dedupe review, venue
  review, CWA weather, PWA, audit, ICS/share/stale/correction/saved-filter
  URLs.
- **Phase 2:** authenticated recommendations, more sources, optional
  weather endpoint.
- **Later/approval:** follow venue/organizer, travel-time, notifications,
  LINE login/LIFF/messages, Google Calendar sync, editorial collections,
  multilingual content, semantic search, AI.
- **Excluded:** native apps, ticketing/payments, UGC publishing, social
  feeds, chat, React/Next.js, GraphQL, K8s, Kafka/RabbitMQ, Redis,
  Elasticsearch, CQRS, microservices, crawler DB access, unmanaged
  scraping, binary image copying, browser-stored tokens.

## 13. Milestones

M0 architecture approval → M1 foundation (bootstrap/migrations/CI) →
M2 first source → draft → M3 public+admin experience → M4 three sources +
dedupe → M5 venue/map → M6 weather → M7 recommendations → M8 PWA
hardening → M9/M10 optional integrations/AI. Each has exit evidence;
issues are 2–5 day vertical slices.

## 14. Current implementation vs. documented vision

| Area | Documented | Exists today |
|---|---|---|
| Web | Full IA + admin + PWA | Nuxt shell, 2 pages (`index` catalog table, `management`), `useCatalog` |
| API | Full `/api/v1` surface + auth + ingestion | Go `net/http` mux: `/healthz`, `/readyz`, `GET /api/v1/events`, `POST /api/v1/admin/sync`; SQLite/Postgres store |
| Crawler | Runtime + adapters + contract | Single `cli.ts` (parse test exists) |
| DB | Full canonical schema | `supabase/schema.sql`: `events`, `sync_runs`, `source_sync_results` (demo shape — flat event rows, RLS enabled) |
| Auth | PKCE + opaque sessions + RBAC | none |
| Ingestion | `/internal/v1` idempotent batches | `POST /admin/sync` invokes the crawler CLI directly |
| Admin | Queues, merges, venue review, audit | none |

The code is a thin demo slice; the docs are the real asset — the ideas
above are ~95% unimplemented.

## 15. Idea → Svelte/SvelteKit mapping (if rebuilt on Svelte)

The docs freeze Nuxt/Vue, but every frontend idea maps cleanly:

| Documented idea | Nuxt form | SvelteKit equivalent |
|---|---|---|
| Route map | `app/pages/*.vue` | `src/routes/**/+page.svelte` (+ `+layout.svelte` for public vs `(admin)` groups) |
| BFF/proxy boundary | `server/api/*.ts` proxying `/api/v1` | `+server.ts` endpoints or hooks proxying to Go; server-only secrets in `$env` |
| `useCatalog` composable | composable + `ref/computed` | `+page.ts`/`+page.server.ts` load + `.svelte.ts` shared state with `$state`/`$derived` |
| Bottom nav / `AppShell` | layout component | root `+layout.svelte` + `{@render children()}` |
| Filter URL persistence | `useRoute` query sync | `page.url.searchParams` + `goto`/`pushState`; `$derived` filter state |
| Bottom sheets | headless UI | Svelte component with `$bindable` open state, `{@attach}` for focus trap |
| OccurrencePicker | prop/emit | `$props()` + callback props or `$bindable` selection |
| Lazy map/calendar | dynamic import + `ClientOnly` | `onMount` dynamic `import()`, `{#if browser}`, `svelte:boundary` pending/error UI |
| Skeleton/empty/error states | `v-if` blocks | `{#if}/{:else}` + `<svelte:boundary>` + `+error.svelte` per route group |
| SSR/prerender policy | `routeRules` | `export const ssr/prerender` per route; admin group `ssr=false` |
| Session cookie auth | Nuxt middleware (UX only) | `hooks.server.ts` reads `__Host-` cookie → `locals`; `+layout.server.ts` exposes user |
| CSRF on mutations | fetch header | `+server.ts` mutation endpoints validating Origin + `X-CSRF-Token` |
| Admin review queues | pages + tables | `(admin)/review/duplicates/+page.svelte` + `ReviewEvidencePanel.svelte` |
| Live regions/status | `aria-live` markup | same semantics; runes keep reactivity simple |

Suggested SvelteKit structure for the documented IA:

```text
src/routes/
├── +layout.svelte                  # AppShell: header, bottom nav, skip link
├── +page.svelte                    # / discover modules
├── events/+page.svelte             # list + filter sheet + map switch
├── events/[slug]/+page.svelte      # detail, OccurrencePicker, ICS, share
├── calendar/+page.svelte           # agenda default, lazy grid
├── map/+page.svelte                # lazy map + MapResultSheet
├── saved/+page.svelte
├── preferences/+page.svelte
├── about/sources/+page.svelte
├── api/v1/[...path]/+server.ts     # same-origin proxy → Go API
└── (admin)/
    ├── +layout.server.ts           # role gate (UX; Go still authorizes)
    ├── admin/+page.svelte          # exception-first dashboard
    ├── admin/events/...            # list/new/[id]
    ├── admin/review/{duplicates,venues}/+page.svelte
    ├── admin/{sources,crawler-runs,settings,audit-log}/+page.svelte
    └── admin/taxonomy/{categories,tags}/+page.svelte
```

State model with runes: `useCatalog` → a `catalog.svelte.ts` module
exporting `$state` collections; `filteredEvents` → `$derived`; sync
action → async method mutating state; filter form → `$bindable` sheet
props; selected occurrence → `$state` on detail page; URL-synced filters
→ `$derived(page.url.searchParams)` or `$effect` writing back.

## 16. Discrepancies / things to resolve

1. **Ingestion batch limits differ**: crawler doc says 100 items/1 MiB/
   64 KiB-item; API contract says 500 items/5 MiB/256 KiB-item.
2. **Stack vs. Svelte**: docs freeze Nuxt; this catalog maps to SvelteKit
   only as an option — adopting SvelteKit requires a new ADR (001
   supersession).
3. Demo `supabase/schema.sql` flat `events` table predates the canonical
   event/occurrence model — needs real migrations per `domain/02`.
4. `POST /admin/sync` shells out to the crawler CLI — conflicts with the
   `/internal/v1` authenticated-batch design.
5. Local SQLite vs. production Postgres dual-dialect `store` predates the
   pgx/sqlc/Goose decision.
