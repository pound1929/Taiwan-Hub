# Testing strategy

## Test pyramid and required evidence

| Layer | Scope | Required evidence |
| --- | --- | --- |
| Go unit | domain normalization, dedupe rules, recommendation scoring, RBAC/policy, config | deterministic table tests including boundary/error cases |
| Go repository/integration | pgx/sqlc repositories, transaction/merge, migrations, session verifier | disposable PostgreSQL; migration apply and rollback/forward compatibility check |
| HTTP/contract | handlers, problem format, pagination, ETag, CSRF, role rules, idempotency, internal ingestion | versioned contract fixtures; no generated code until prose/OpenAPI approval |
| Crawler | source fixtures, parser/normalization, URL/redirect safeguards, retry/checkpoints, submit client | saved sanitized JSON/HTML fixtures and source-specific tests |
| Nuxt | utilities and high-value components (filters, event state, accessibility states) | component tests only where logic merits them |
| E2E/accessibility | browse/filter, login, favorite/status, critical editor lifecycle, duplicate review | mobile and desktop critical paths; automated keyboard/focus/contrast checks plus manual screen-reader review |

Playwright is a parser fallback and selected integration-test tool, not the default fetching strategy. Routine CI never depends on a live external event site. A limited scheduled smoke policy runs one allowlisted low-cost source/provider check per source no more than daily, uses a non-mutating path, records only outcome/latency, and pauses on terms, rate-limit, or reliability concern.

## Data, migration, and restore policy

Fixtures are sanitized and contain no production cookies, credentials, personal data, or copyrighted source bodies beyond what is necessary for parser behavior. Contract fixtures include valid and malformed candidates, partial batches, duplicate replays, stale versions, and pagination cursor errors. Production incident fixtures are manually redacted before addition.

Every migration is SQL-first, reviewed, tested on a copy-like disposable dataset, and designed expand → deploy compatible code → backfill/verify → contract. A migration either has a tested rollback before data-bearing rollout or documents why rollback is unsafe and supplies a tested forward recovery. Backup restoration is exercised at least quarterly and before destructive/schema-risk changes; results feed the disaster-recovery record.
