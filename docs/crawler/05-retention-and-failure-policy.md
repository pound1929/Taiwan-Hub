# Retention and failure policy

## Record retention

Raw records contain only bounded, sanitized JSON/text evidence and candidate data; no downloaded binaries, cookies, authorization headers or credentials are retained. Default retention is **30 days** for successfully processed items and **90 days** for failures or review-required items. Hashes, source provenance, extraction metadata, decision/audit history and aggregated run statistics remain longer because they support attribution, duplicate repair and operations without retaining full source payloads.

An authorized staff member may pin a diagnostic raw record with a reason and explicit expiry. Pins are exceptional, visible in audit history and subject to source terms and legal/takedown obligations. A scheduled, observable purge removes expired raw payloads and caches; it records counts and failures without reconstructing deleted content. Source-specific shorter retention overrides the defaults.

## Failure classification and response

| Class | Examples | Response |
|---|---|---|
| transient | timeout, temporary DNS/network error, 429, selected 5xx | retry with exponential backoff/full jitter and `Retry-After`; exhaust budget then mark partial/failed. |
| source drift | changed markup, schema mismatch, interstitial/anti-bot page | stop affected parser path, preserve bounded evidence, alert owner; do not treat as an empty listing. |
| permanent input | invalid candidate, unsupported timezone/currency, disallowed URL | persist item rejection with stable reason; no retry until adapter/data changes. |
| security/policy | host/redirect violation, private IP target, oversized response, terms concern | stop request/source as appropriate, redact evidence, alert owner; do not retry automatically. |
| API boundary | invalid credential/scope, batch limit, idempotency mismatch | stop submission, surface run failure and require configuration/credential correction. |

All retries are bounded by request/page and run deadline. Errors carry source key, run ID, adapter version and safe class; logs exclude raw tokens and unbounded responses. Partial batch response is expected: accepted records remain durable while individual bad items advance to rejected/review state.

## Stale and missing-source behavior

One missed observation never deletes an event. Each source defines a configurable missed-successful-run threshold and policy. Once reached, the API flags affected provenance/event content as stale for editorial review; archival happens only under the configured policy and preserves event, source and audit history. A failed run does not count as a missed successful observation. A source disabled for permission or security reasons immediately stops retrieval but does not erase canonical events.

## Recovery

Operators first inspect sanitized run/item state, then repair the source adapter/configuration and rerun from the last committed checkpoint or reprocess an existing raw record when still retained. Replays use the original ingestion identity and idempotency semantics; they never bulk-delete canonical data. A run is `succeeded` only when all intended work reached terminal recorded outcomes without unresolved submission failure; use `partially_succeeded` for durable partial progress, `failed` for no viable completion, and `cancelled` for deliberate stop.
