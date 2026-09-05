# Ingestion contract

This document defines behavior at the machine boundary; the approved OpenAPI document will later define wire schemas. Crawler routes are under `/internal/v1`, distinct from public/admin `/api/v1` routes, and accept only the scoped crawler machine credential over TLS.

## Run and batch protocol

1. The crawler registers a run before retrieval and receives a run ID.
2. It submits a bounded batch for one source/run containing sanitized raw record evidence and validated `SourceCandidate v1` items.
3. The API authenticates the machine, verifies source scope, validates request limits, records batch idempotency, persists raw records first, and processes each item synchronously within bounded work.
4. The response reports a durable per-item result: accepted/link result, `review_required`, rejected with stable validation reason, or retryable processing failure.
5. The crawler commits its checkpoint only for the accepted terminal item set. It retries unresolved transport failures using the same idempotency key, then completes the run with counters and final state.

`POST /crawler-runs` registers the source, trigger, adapter version and safe run metadata. `POST /ingestion-batches` requires a run ID and batch key. `POST /crawler-runs/{id}/complete` submits final counters, terminal state and last committed checkpoint. Heartbeats are optional and restricted to long-running Playwright jobs.

## Limits and idempotency

MVP batch limits are **100 items**, **1 MiB sanitized request body**, and **64 KiB maximum retained payload per item** after sanitization. These are intentional safety ceilings, reviewed with production measurements before change. An item is identified for replay by `(source_id, external_id, content_hash, adapter_version)` when an external ID exists. A batch uses an opaque `Idempotency-Key` unique within its machine/source scope and retains a request hash; replaying the same key and body returns the original result, while key/body mismatch is rejected.

The API may reject the entire batch for authentication, scope, malformed envelope or size limit failures. Otherwise it returns a partial response: one item's permanent rejection/review does not discard successfully persisted siblings. A transport timeout after submission is ambiguous; resend the identical bounded batch/key rather than inventing new IDs.

## Authentication and safety

The crawler credential is high entropy, scoped only to run/ingestion endpoints, stored in GitHub/deployment secrets and redacted everywhere. The API stores only a verifier/hash and key identifier if persistence is needed; comparisons are timing-safe and credentials are rotatable. The crawler never holds database credentials, identity service-role keys, user sessions, Google server keys or CWA keys.

Raw evidence is sanitized before submission: remove cookies, `Authorization` headers, session identifiers, irrelevant personal data and downloaded binary content. The API repeats validation and applies payload/field bounds. Request IDs are propagated in logs and responses; error details are safe for the crawler but raw diagnostic content remains restricted to authorized staff views.

## Replay and completion

Runs are resumable from persisted checkpoints and item states, not from in-memory promises. Completion is idempotent: the same terminal report is accepted once, while incompatible counter/state changes are rejected for review. A cancelled run records accepted work and requires a new run to resume. The crawler must not mark a run successful when any unreported page, terminal submission error or exhausted retry remains; use `partially_succeeded` when durable work completed alongside classified failures.
