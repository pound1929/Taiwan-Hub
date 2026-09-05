# ADR 004: Separate TypeScript crawler runtime

## Context

Source parsing and optional Playwright automation change more often and have different runtime needs from the API.

## Options considered

| Option | Assessment |
|---|---|
| TypeScript crawler runtime | Strong browser tooling and isolated source adapters |
| Go crawler in API process | Fewer deployables but couples browser workload to API |
| Third-party ETL | Faster initial setup but weak portability/control |

## Decision

Use an independently executed TypeScript crawler that posts versioned candidates to the API.

## Advantages and disadvantages

- Advantages: Playwright ecosystem, isolated failures, source-specific fixtures.
- Disadvantages: one additional runtime and cross-language contract maintenance.

## Consequences and risks

The crawler has no database credential; contract validation and idempotency are mandatory.

## Trigger to revisit

Revisit only if source volume or run duration exceeds bounded request processing and a worker/queue is measured necessary.

## Migration strategy

Preserve the HTTP ingestion contract; move execution to a worker platform without changing adapters.
