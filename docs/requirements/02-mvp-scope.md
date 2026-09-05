# MVP scope

## MVP outcome

Prove that a small number of permitted Taiwan sources plus manual editorial entry can produce a reliable, mobile-friendly event catalogue that users can browse, filter, save, and trust.

## Included

| Area | MVP capability | Exit evidence |
|---|---|---|
| Discovery | Home modules for Today, This Weekend, Near You, Rain-friendly, and New Promotions; event list/search/filter; calendar agenda; map/list views. | A visitor can reach a relevant event using a shareable filter URL or city/district fallback. |
| Event detail | Occurrences, venue, offers, source attribution, updated/stale label, weather context when available, share, ICS, and correction report. | Detail displays a selected occurrence accurately and never implies missing source/weather data is current. |
| Accounts | Login, favorites, interested/attended/ignored status, and preferences. | Session and member mutations work without browser-stored secrets. |
| Curation | Manual event drafts; edit/publish/unpublish/archive; taxonomy; duplicates/venue review; audit history. | A staff member can resolve every review exception without direct database access. |
| Ingestion | Up to three permitted sources, scheduled/manual runs, retries/reprocess, provenance, stale detection, and failure visibility. | A partial source failure does not corrupt published data or erase a canonical event. |
| Quality | Responsive PWA shell, offline/read-failure states, WCAG 2.2 AA checks, and documented performance assumptions/budgets. | Core browse/save/admin-review paths meet the acceptance checks in frontend documentation. |

## Phasing

| Phase | Includes | Explicitly defers |
|---|---|---|
| MVP | Capabilities above, deterministic dedupe, explainable eligibility/score design, bounded-box location queries, CWA weather cache, and normal map/calendar enhancement. | Scaling infrastructure and opaque automation. |
| Phase 2 | Authenticated recommendations after sufficient preference/data-quality validation; additional source adapters; optional weather endpoint; operational refinements. | Features requiring new third-party account scope. |
| Later / approval required | Follow venue/organizer, travel-time routing, notification preferences, LINE login/LIFF/messages, Google Calendar sync, editorial collections, multilingual editorial content, semantic search, and AI features. | None are implied by MVP delivery. |

## Explicit exclusions

- Native mobile apps, ticket purchasing/payment, user-generated event publishing, social feeds, and real-time chat.
- React/Next.js, GraphQL, microservices, Kubernetes, Kafka/RabbitMQ, Redis, Elasticsearch/OpenSearch, CQRS, service mesh, and AI/LLM features.
- Direct crawler database access, unmanaged source scraping, copying remote image binaries without rights, or browser storage of app/provider session tokens.
- PostGIS, separate recommendation service, queue, or cache cluster until their documented adoption triggers are met.

## Scope guardrails

- Use a single Nuxt web/PWA, one Go modular monolith, one separately executed TypeScript crawler, and PostgreSQL.
- Crawl through official API/JSON first, HTTP/HTML second, Playwright only as a justified fallback.
- The Go API is the only writer of canonical data; manual events use the same model and a `manual` source.
- Keep external integrations optional and replaceable. A provider outage must not make previously published event content unusable.

## MVP completion criteria

1. At least one complete, permission-reviewed source-to-publication path and one manual-event path operate end to end.
2. Core public, member, and staff paths have agreed acceptance tests and accessibility checks.
3. Duplicate, venue, stale-source, and publication exceptions are observable and actionable in admin UI.
4. Documentation review closes or explicitly accepts all blocking decisions in [03-open-decisions.md](03-open-decisions.md).
