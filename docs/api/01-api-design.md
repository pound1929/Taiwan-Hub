# API design

## Boundary and conventions

The Go API is the sole owner of domain rules and PostgreSQL writes. Public, user, and admin routes are under `/api/v1`; crawler-only routes are under `/internal/v1`. The crawler submits `SourceCandidate v1` records and never accesses canonical tables or database credentials.

- JSON is `application/json`, fields are `snake_case`, identifiers are UUIDv7 strings, and timestamps are RFC 3339 UTC. Occurrences also include their IANA timezone (`Asia/Taipei` by default).
- Money is an integer minor unit plus ISO 4217 `currency`; no floats. Coordinates use WGS84 decimal degrees.
- A response carries `X-Request-ID`; clients may supply a valid UUID request ID, otherwise the API generates one.
- Collections use `page[cursor]` and `page[size]` (default 20; maximum 100). Repeated filters such as `category=music&category=festival` are ORed within a field and ANDed across fields.
- Public event filters are `from`, `to`, `category`, `tag`, `city`, `district`, `price_min`, `price_max`, `free`, `source`, `indoor_outdoor`, `weather_fit`, `lat`, `lng`, `radius_km`, and `q`. Location filtering requires all of `lat`, `lng`, and `radius_km`; invalid or unsupported values return `400 invalid_filter`.
- Sort is allowlisted: events `start_at`, `updated_at`, `title`, `distance`; calendar `start_at`; admin lists `updated_at`, `created_at`, `status`. A descending sort prefixes `-`. Cursor tokens bind the normalized query and sort to prevent cross-query reuse.

Public reads may use ETag and explicit `Cache-Control` (`public, max-age=60, stale-while-revalidate=300` for list/detail; taxonomy up to one hour). Map and weather-context responses are at most 60 seconds. `private, no-store` applies to all authenticated, admin, internal, raw-record, and mutation responses. The CDN must vary cached public content only on documented locale/representation headers, never cookies.

## Endpoint inventory

| Route group | Endpoints | Access |
| --- | --- | --- |
| Discovery | `GET /events`, `/events/{slug}`, `/events/{id}/nearby`, `/calendar`, `/map/events`, `/venues/{id}`, `/categories`, `/tags`, `/weather/context`, `/events/{id}/calendar.ics` | anonymous; a session only adds saved/status flags |
| Personalization | `GET /recommendations`, `POST|DELETE /me/favorites/{event_id}`, `PUT /me/events/{event_id}/status`, `GET|PUT /me/preferences` | `user`, `editor`, `admin` |
| Session | `GET /auth/login`, `GET /auth/callback`, `POST /auth/logout`, `GET /me`, `GET /auth/csrf` | login/callback public; logout and identity require session |
| Event administration | `GET|POST /admin/events`, `GET|PATCH /admin/events/{id}`, `POST /admin/events/{id}/publish`, `/unpublish`, `/archive`, `POST /admin/events/{id}/merge` | editor or admin as defined below |
| Review and source operations | `GET /admin/duplicate-candidates`, `POST /admin/duplicate-candidates/{id}/decision`, `GET|PATCH /admin/sources/{id}`, `POST /admin/sources/{id}/runs`, `GET /admin/crawler-runs`, `/admin/crawler-runs/{id}`, `/admin/raw-records/{id}`, `POST /admin/raw-records/{id}/reprocess`, `GET /admin/venues/unresolved`, `POST /admin/venues/{id}/resolve` | editor/admin; sensitive actions admin-only |
| Taxonomy and governance | `GET|POST /admin/categories`, `PATCH|DELETE /admin/categories/{id}`, corresponding tag routes, `GET|PATCH /admin/settings/{key}`, `GET /admin/audit-log` | admin |
| Machine ingestion | `POST /internal/v1/crawler-runs`, `POST /internal/v1/ingestion-batches`, `POST /internal/v1/crawler-runs/{id}/complete`; optional `POST /internal/v1/crawler-runs/{id}/heartbeat` | crawler credential only |

`POST /admin/events` creates a manual-source draft and audit entry. Publish, unpublish, archive, merge, source configuration, manual runs, reprocessing, settings, and taxonomy writes create audit entries with actor, target, before/after summary, request ID, and reason where applicable. A merge is transactional, retains provenance and redirect history, and requires an explicit `target_event_id`, candidate evidence, and `If-Match` versions for both events.

## Authorization, rate limits, and write rules

| Class | Authorization | Limit per subject | Write protection |
| --- | --- | --- | --- |
| Public reads | none | 120 requests/min/IP; search/map 30/min/IP | n/a |
| User reads/writes | first-party session | 120/min/user; preference/status/favorite writes 30/min/user | Origin + CSRF; idempotency on writes |
| Editor writes | local role | 60/min/user | Origin + CSRF + `If-Match` on revisions |
| Admin-sensitive | local `admin` | 20/min/user | Origin + CSRF + `If-Match`, audit reason; merge/settings/manual run confirmation |
| Internal ingestion | active crawler key scoped to source | 10 batches/min/key, max 500 candidates/batch | mTLS is optional later; credential, host policy, `Idempotency-Key`, payload limits |

Limits are enforced at the API, respond with `429` and `Retry-After`, and are configuration rather than business-domain dependencies. Public detail/ICS reads tolerate anonymous traffic; abusive addresses are rate limited without exposing whether an account exists.

All replayable `POST`, `PUT`, and `PATCH` requests require `Idempotency-Key`; delete is naturally idempotent but accepts the key for retry tracing. An idempotency record is keyed by authenticated subject/key plus method/path/body hash, lasts 24 hours, and returns the original status/body for an identical retry. Reusing a key with a different body yields `409 idempotency_key_reused`. Editor/admin modifications require `If-Match: "<version>"`; stale versions yield `409 version_conflict`.

## Contract ownership and approval gate

The API prose in this directory is the review artifact. OpenAPI 3.1 will become authoritative and generate transport code only after prose approval; no OpenAPI YAML, generated client, or server scaffold is created in this phase.
