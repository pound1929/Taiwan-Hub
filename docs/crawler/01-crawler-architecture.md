# Crawler architecture

## Purpose and trust boundary

The independently executed TypeScript crawler retrieves allowlisted external source data and submits bounded raw evidence plus `SourceCandidate v1` to the Go API. It owns retrieval, parsing, source checkpoints and submission retries. It does not own canonical normalization, deduplication, publication, venue resolution, weather, recommendations, user data or PostgreSQL credentials.

```mermaid
flowchart LR
  Trigger[GitHub Actions or manual trigger] --> Runtime[Run runtime]
  Runtime --> Adapter[sources/source-key adapter]
  Adapter --> Fetch[API, HTTP/HTML, or Playwright]
  Fetch --> Validate[Candidate validation]
  Validate --> Submit[Authenticated batch submit]
  Submit --> API[Go internal ingestion API]
  Runtime --> Checkpoint[Persisted source checkpoint]
  Runtime --> Telemetry[Sanitized run metrics/errors]
```

## Modules and dependency direction

| Module | Responsibility | May depend on |
|---|---|---|
| `core/contracts` | versioned envelope and `SourceCandidate` runtime types | no source implementation |
| `core/runtime` | run lifecycle, cancellation, checkpoints, bounded concurrency | contracts, adapter interface, submit client |
| `core/fetch` | API/HTTP/HTML/Playwright strategies and limits | security policy |
| `core/security` | allowlist, redirect/IP validation, payload limits, redaction | platform libraries only |
| `core/validation` | candidate and batch validation | contracts |
| `core/submit` | machine authentication, idempotency, retries and response handling | contracts/security |
| `sources/<source-key>` | source configuration, fetch/parse/map and fixtures | core interfaces only |

Core modules must not import individual adapters. Adapters must not call the database, API domain tables or other source adapters.

## Run lifecycle

A scheduled or manual trigger registers a run, then moves it `queued → running → succeeded`, `partially_succeeded`, `failed`, or `cancelled`. The runtime uses a bounded worker count configured per source, source-specific rate limits, request timeouts and cancellation. It records a checkpoint only after a page/cursor has been safely submitted or a terminal per-item failure has been recorded; replay begins from the last committed checkpoint.

The MVP uses synchronous bounded batches. It does not create untracked durable work in API goroutines or require a queue. A source run is partially successful when at least one bounded unit is accepted while another has a recoverable or permanent failure; final counters distinguish fetched, submitted, accepted, rejected, review-required and failed items.

## Retrieval strategy

Choose the least complex permitted method per source:

1. Official API or documented JSON feed when authorized and stable.
2. Direct HTTP fetch plus HTML/structured-data parse when no usable API exists and terms permit it.
3. Playwright only when required content cannot be legally and reliably obtained through the earlier options.

Playwright use requires an onboarding record explaining why lower-cost methods fail, an explicit rendering timeout, limited navigation scope and fixtures. It is not a generic browser for arbitrary URLs.

## Operational defaults

Each source configuration sets concurrency, request/connect/render timeouts, maximum pages/items, byte limits, request rate, retry budget and stale-source policy. Defaults must be deliberately conservative and overridden only with observed evidence. Logs and metrics include source key, run ID, adapter version, counts and safe error class; they never include credential values, raw authorization headers or unbounded page bodies.
