# Source adapter specification

## Adapter responsibility

One adapter is isolated under `sources/<source-key>` and turns a fixed, approved source into validated `SourceCandidate v1` items. It declares source metadata, permitted hostnames and paths, retrieval strategy, parser/adapter version, cursor/checkpoint semantics, rate/timeout profile and attribution requirements. It returns structured successes and per-item failures; it never decides duplicate, event status, taxonomy, venue identity or canonical fields.

## Interface behavior

An adapter receives a run context containing immutable source configuration, safe secret references resolved by the runtime, a cancellation signal, last committed checkpoint and a logger that redacts secrets. It emits bounded pages of either candidates or classified errors, plus the next checkpoint only after the page is complete. It must be deterministic against a saved fixture of the same source response.

The output candidate uses the field model in [event normalization](../domain/03-event-normalization.md): source key, original URL, title, at least one occurrence start, observed time, adapter version and sanitized provenance are mandatory. Stable external IDs/provider keys, source update times, venue/organizer hints, offers, media attribution and category/tag hints are emitted when actually observed. Missing data stays absent; adapters do not manufacture values or silently use current time as an event time.

## Fetch and parsing rules

- Use official API/JSON first, then HTTP/HTML, then Playwright under the documented escalation criteria.
- Construct only approved URLs from adapter configuration and validated cursor values. Never accept a user-supplied URL.
- Parse explicit structured data before brittle presentation selectors; retain parser diagnostics without retaining unrestricted documents.
- Treat layout changes, schema changes and anti-bot/interstitial responses as classified adapter failures, not empty event lists.
- Use source-local normalization only to express source fields faithfully; leave comparison keys and canonical mappings to the API.

## Resilience profile

The runtime enforces per-source request timeout, connect timeout, maximum response bytes, concurrency and token-bucket style rate limit. Retry only transient conditions (timeouts, connection interruption, 429, selected 5xx) with exponential backoff and full jitter, honoring `Retry-After`; do not retry validation, permission, parser-schema or disallowed-host errors. A retry budget is per request/page and cannot extend a run indefinitely.

## Fixture and contract tests

Every adapter ships versioned saved fixtures for normal listings/details, missing optional fields, changed/invalid markup, pagination/checkpoint behavior and a representative failure page. Tests assert candidate schema validity, source IDs/URLs, dates/timezones, money null/free behavior, stable mapping and redaction. Network tests are separate and opt-in; fixture tests run in CI without live provider access. A parser-breaking source change increments the adapter version and records a source incident.
