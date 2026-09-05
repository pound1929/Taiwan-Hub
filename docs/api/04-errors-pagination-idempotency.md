# Errors, pagination, and safe retries

## Problem responses

All non-success API responses use `application/problem+json` and include the request ID.

```json
{
  "type": "https://api.taiwan-lifestyle.example/problems/version-conflict",
  "title": "Version conflict",
  "status": 409,
  "detail": "The event changed after version 4.",
  "code": "version_conflict",
  "field_errors": [{"field": "if_match", "code": "stale", "message": "Fetch the latest version and retry."}],
  "request_id": "018f8c4e-..."
}
```

Stable codes include `invalid_request`, `invalid_filter`, `not_authenticated`, `csrf_failed`, `forbidden`, `not_found`, `version_conflict`, `idempotency_key_reused`, `rate_limited`, `payload_too_large`, `unsupported_schema_version`, `invalid_candidate`, `provider_unavailable`, and `internal_error`. Validation errors use `400`; unauthenticated is `401`; role/resource denial is `403`; absent or undiscoverable resources are `404`; stale/precondition/key conflicts are `409`; missing `If-Match` on a revision is `428`; rate limits are `429`; unsupported media is `415`; bounded payload refusal is `413`; unexpected faults are `500`. Internal detail never leaks secrets, SQL, provider tokens, or raw payload content.

## Pagination

The first request omits `page[cursor]`; `page[size]` defaults to 20 and is clamped/rejected above 100. The opaque cursor contains the last ordered tuple, direction, normalized query fingerprint, expiry, and integrity signature. A tampered, expired, or mismatched cursor returns `400 invalid_cursor`. Results use a stable secondary UUID tie-breaker. No endpoint promises an exact total for an expensive search; `meta.total_estimate` is optional and clearly approximate.

## Idempotency and concurrency

Replayable writes send a UUID `Idempotency-Key`; the server records subject/key, method, canonical route, request hash, final response, and 24-hour expiry before returning. A retry with the same fingerprint returns the original result without repeating side effects. Same key plus another fingerprint returns `409 idempotency_key_reused`. In-flight duplicates are serialized per key; transient processing failures are not cached as completed outcomes unless a durable operation actually began.

Editable admin resources expose integer `version` and ETag. The client sends `If-Match: "<version>"`; a mismatch returns `409 version_conflict` with no partial update. Merge evaluates both named source and target versions in one transaction. Ingestion uses its machine subject plus key/body hash, returns each item’s durable state, and is safely replayable after an interrupted crawler run.
