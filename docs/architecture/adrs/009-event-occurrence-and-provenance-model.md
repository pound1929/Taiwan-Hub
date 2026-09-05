# ADR 009: Event, occurrence, and provenance model

## Context

Festivals and exhibitions can have multiple dated sessions, venues, offers, and sources. Editorial content must not be overwritten by a source record.

## Options considered

| Option | Assessment |
|---|---|
| Events + occurrences + event_sources | Normalized schedule and auditable provenance |
| Dates directly on events | Breaks recurrence/multi-session support |
| One event row per occurrence | Duplicates editorial identity and sources |

## Decision

Separate canonical events, event occurrences, offers, media, and source provenance.

## Advantages and disadvantages

- Advantages: correct scheduling, flexible offers, source reconciliation.
- Disadvantages: occurrence-aware queries are more involved.

## Consequences and risks

Event deletion is not a normal source disappearance; archive state and stale review protect curation and links.

## Trigger to revisit

Revisit only if recurring-rule volume justifies an explicit recurrence-rule representation.

## Migration strategy

Backfill each legacy event into one occurrence, preserve source IDs and redirects, then switch reads to occurrence projection.
