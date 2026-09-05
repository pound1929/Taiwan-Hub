# ADR 003: PostgreSQL with pgx, sqlc, and Goose

## Context

The platform needs relational integrity, explicit SQL, text search, transactional merges, and portable operations.

## Options considered

| Option | Assessment |
|---|---|
| PostgreSQL + pgx/sqlc/Goose | Explicit typed SQL and reviewed migrations |
| GORM or Ent | Faster modeling with runtime/ORM abstraction |
| Document database | Flexible input but weaker relational constraints |

## Decision

Use standard PostgreSQL, pgx v5, sqlc, and Goose SQL migrations.

## Advantages and disadvantages

- Advantages: transactions, portable hosting, query control.
- Disadvantages: migration/query discipline and generated-code review are required.

## Consequences and risks

Use bounded raw JSON, indexes justified by query plans, and test migrations on clean and upgraded databases.

## Trigger to revisit

Revisit a data subsystem only after documented PostgreSQL quality, latency, or operational misses.

## Migration strategy

Use expand/backfill/dual-read/contract migrations; retain reversible backups before destructive schema work.
