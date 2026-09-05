# ADR 005: REST OpenAPI generated client

## Context

Web, crawler, and API work must stay compatible across two languages and independent delivery schedules.

## Options considered

| Option | Assessment |
|---|---|
| REST + OpenAPI 3.1 client generation | Explicit versioned HTTP contract |
| Hand-written shared models | Drift-prone duplicate definitions |
| GraphQL | Flexible reads with higher schema/tooling complexity |

## Decision

Use REST under `/api/v1` and `/internal/v1`; OpenAPI 3.1 becomes authoritative after prose approval.

## Advantages and disadvantages

- Advantages: cache-friendly public reads and independent client work.
- Disadvantages: schema generation and examples need CI enforcement.

## Consequences and risks

Breaking changes require a new version or backwards-compatible evolution; error and pagination conventions are global.

## Trigger to revisit

Revisit if documented client needs repeatedly require inefficient endpoint fan-out.

## Migration strategy

Add a versioned endpoint or resource expansion, generate both clients, then deprecate after adoption telemetry.
