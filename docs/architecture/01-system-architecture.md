# System Architecture

## Decision summary

The platform is a provider-independent modular monolith: a Nuxt 4 web/PWA, a stateless Go REST API, an independently executed TypeScript crawler, and PostgreSQL. The Go API is the sole writer of canonical data. External content is untrusted until it has been persisted as raw input, validated, normalized, deduplicated, and accepted by publication rules.

The initial hosting combination (Cloudflare, Render, Supabase) is an adapter choice, not a domain dependency. All integrations are reached through interfaces owned by the API or crawler.

## C4 views

The rendered sources are [context.mmd](diagrams/context.mmd), [containers.mmd](diagrams/containers.mmd), [api-components.mmd](diagrams/api-components.mmd), and [crawler-components.mmd](diagrams/crawler-components.mmd). Mermaid diagrams intentionally use generic flowchart syntax so they render in GitHub and common documentation tools.

### Trust and write boundaries

| Boundary | Trusted action | Prohibited action |
|---|---|---|
| Browser | Read public data; carry same-origin session cookie | Direct database, provider service-role, crawler secret access |
| Nuxt server boundary | Proxy same-origin API requests and complete identity exchange | Domain authorization decisions |
| Go API | Authorize, validate, normalize, persist canonical data | Trust external candidates as published facts |
| Crawler | Fetch allowlisted sources and submit versioned candidates | Direct PostgreSQL writes or use identity/map/weather secrets |
| PostgreSQL | Store canonical, raw, operational, and account data | Serve as an external integration boundary |

## Component ownership

`transport/http` owns HTTP concerns, `auth` maps verified identity to local roles, and `event` owns the canonical event lifecycle. `ingestion` owns raw-batch receipt and item state; `normalization`, `deduplication`, and `venue` turn candidates into reviewable canonical proposals. `weather`, `recommendation`, and `sourceops` are independent domain modules. Repositories own SQL, while `integration` owns provider-specific requests.

The crawler is split into reusable runtime, fetch, security, validation, and submission layers; each source adapter is isolated under `sources/<source-key>` and tested with saved fixtures.

## Quality attributes and evolution

- **Portability:** vendor SDKs stay at integration edges; application policies use interfaces and standard HTTP/PostgreSQL.
- **Correctness:** event identity is separate from dated occurrences; provenance is separate from editorial data.
- **Resilience:** batches are idempotent, item outcomes persist, and source disappearance becomes stale review rather than deletion.
- **Security:** same-origin opaque sessions, scoped crawler credentials, server-only provider keys, and auditable staff writes.
- **Operability:** request IDs, run IDs, structured logs, health endpoints, and source freshness metrics are mandatory.

See the scale triggers in the architecture plan before adding PostGIS, queues, Redis, a search service, separate workers/services, or AI.
