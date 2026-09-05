# Deployment and portability

## Initial placement

```mermaid
flowchart LR
  U[Browser PWA] --> CF[Cloudflare: Nuxt static/SSR edge]
  CF --> API[Render: stateless Go API]
  API --> SB[Supabase: PostgreSQL and Auth]
  API --> EXT[Google Places / CWA]
  GA[GitHub Actions scheduled crawler] --> API
  GA --> SRC[Allowlisted event sources]
```

Cloudflare hosts the Nuxt artifact; Render runs the stateless Go process; Supabase supplies standard PostgreSQL and identity; GitHub Actions runs at most three source adapters. The API owns schema migrations and all database writes. The crawler communicates only with the API. Provider SDKs are confined to integration/adaptor layers so the domain uses neither provider-specific types nor provider-specific database features.

## Local SQLite and deployed PostgreSQL

Local development defaults to `DATABASE_URL=sqlite://data/taiwan-lifestyle.db`. The API creates this ignored SQLite file and uses it for event rows plus sync-run/source-health history, so restarting the local API does not clear the catalogue. Deployment sets `DATABASE_URL` to a managed PostgreSQL connection URL; the API applies the same portable tables and preserves the same HTTP behavior. SQLite is only a local developer convenience: production, backups, roles, concurrent ingestion, and future canonical domain tables remain PostgreSQL responsibilities.

Required runtime configuration is environment-injected: public API/identity rendering configuration in web only; database, identity validation, session pepper, crawler verifier policy, and server provider keys in API only; crawler key and endpoint in crawler only. HTTPS is mandatory; production has distinct secrets and least-privilege service accounts. API startup fails closed on invalid mandatory secret/configuration and exposes no secret through diagnostic endpoints.

## Container migration path

```mermaid
flowchart LR
  U[Browser] --> CF[Cloudflare CDN / Nuxt artifact]
  CF --> VPS[VPS reverse proxy]
  VPS --> API[Go API container]
  VPS --> CR[Crawler container or scheduled host job]
  API --> PG[Managed or VPS PostgreSQL]
  CR --> API
  API --> EXT[Google / CWA]
  CR --> SRC[Allowlisted sources]
```

The migration moves processes, not domain ownership: build a container image for the API and crawler command later, run PostgreSQL with managed backups or an isolated VPS service, configure a reverse proxy/TLS, migrate with Goose, and cut traffic after read/write checks. Cloudflare may remain at the edge. No provider-native queue, identity, database extension, or scheduler API becomes a core dependency. A rollback retains the previous image and database-compatible migration state; destructive migrations require an explicit reversible/expand-contract plan.

Deployment is independent from crawling: web/API release workflows never trigger crawls; a crawler schedule can be paused without taking public browsing down. Health is liveness (`/healthz`, process alive) and readiness (`/readyz`, config loaded, DB query succeeds); readiness must not fail merely because an optional weather/map provider is unavailable.
