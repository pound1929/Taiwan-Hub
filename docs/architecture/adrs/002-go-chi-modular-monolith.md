# ADR 002: Go Chi modular monolith

## Context

The API needs explicit domain boundaries without distributed-system operations.

## Options considered

| Option | Assessment |
|---|---|
| Go + Chi modular monolith | Idiomatic handlers and a small middleware surface |
| Standard library only | Fewer dependencies but more routing/middleware assembly |
| Gin or Echo | Productive but adds framework coupling |

## Decision

Use Go `net/http` with Chi and domain modules in one stateless API process.

## Advantages and disadvantages

- Advantages: clear boundaries, simple deployment, direct testability.
- Disadvantages: modules share a release cycle and database.

## Consequences and risks

Module interfaces, transactions, and dependency direction must be reviewed to prevent a monolith tangle.

## Trigger to revisit

Split only when a module has independently measured scaling, ownership, or availability needs.

## Migration strategy

Extract an interface-backed module behind a versioned internal API and migrate reads/writes with audit reconciliation.
