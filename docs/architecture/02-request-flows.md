# Request and Processing Flows

## Public browse

```mermaid
sequenceDiagram
  participant B as Browser
  participant W as Nuxt
  participant A as Go API
  participant D as PostgreSQL
  B->>W: GET /events?from=&category=
  W->>A: same-origin GET /api/v1/events
  A->>D: published occurrences query
  D-->>A: cursor page and version
  A-->>W: JSON, ETag, cache policy, X-Request-ID
  W-->>B: SSR/list response
```

Public reads query published state only. A matching `If-None-Match` returns `304`; invalid filters return a problem document, never a partial silent interpretation.

## Login and staff mutation

```mermaid
sequenceDiagram
  participant B as Browser
  participant I as Identity provider
  participant W as Nuxt boundary
  participant A as Go API
  participant D as PostgreSQL
  B->>I: authorization code with PKCE
  I-->>W: verified identity exchange
  W->>A: verify issuer/audience/signature/expiry
  A->>D: map identity and role; store session hash
  A-->>B: Secure HttpOnly __Host- session cookie
  B->>A: PATCH admin event + CSRF + If-Match
  A->>D: authorize, versioned update, audit entry
  A-->>B: updated resource or 409 problem
```

Tokens from the identity provider are discarded after identity exchange unless a separately approved delegated feature requires them. Session rotation occurs after login and privilege changes.

## Ingestion

```mermaid
sequenceDiagram
  participant S as Scheduler
  participant C as Crawler adapter
  participant A as Go API
  participant D as PostgreSQL
  S->>C: start run
  C->>A: create run (scoped credential)
  C->>C: fetch allowlisted source and create candidate
  C->>A: idempotent bounded batch
  A->>D: persist raw input before processing
  A->>A: validate, normalize, match duplicate
  A->>D: link/upsert or review-required outcome
  C->>A: complete counters and checkpoint
```

Retries reuse the same idempotency key. The API returns per-item outcomes; one malformed candidate cannot discard the remaining batch. Authentication failure, host validation failure, and payload limits fail closed and redact secrets.

## Venue resolution and weather enrichment

```mermaid
sequenceDiagram
  participant A as Go API
  participant D as PostgreSQL
  participant G as Geocoder
  participant C as CWA
  A->>D: resolve known venue alias
  alt unresolved or ambiguous
    A->>G: server-side, cache-backed resolution
    G-->>A: candidate places
    A->>D: resolved venue or review queue
  end
  A->>C: bounded forecast request for mapped weather area
  C-->>A: forecast
  A->>D: TTL cache and time-area association
```

External failures leave browse data available. No geocoding is performed on repeated reads when a valid cache entry exists; stale weather produces a visible degraded context rather than blocking events.
