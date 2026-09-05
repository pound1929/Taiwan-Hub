# ADR 006: API-owned ingestion boundary

## Context

Untrusted source data requires canonical normalization, deduplication, provenance, and audit behavior in one place.

## Options considered

| Option | Assessment |
|---|---|
| API receives idempotent batches | Central ownership and no crawler DB secret |
| Direct crawler database writes | Simpler path but bypasses domain rules |
| File handoff | Durable but adds operational latency |

## Decision

The API persists raw inputs first and owns all canonical writes.

## Advantages and disadvantages

- Advantages: uniform validation, policy enforcement, auditability.
- Disadvantages: synchronous MVP processing must stay bounded.

## Consequences and risks

Persist per-item state, support replay, scope crawler credentials, and keep processing time budgets visible.

## Trigger to revisit

Add a worker or queue only when backlog or request timeout metrics cross an agreed threshold.

## Migration strategy

Move processing after raw persistence to a claimed job table; retain the same batch endpoint and idempotency keys.
