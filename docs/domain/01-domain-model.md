# Domain model

## Ownership and boundaries

The Go API owns all canonical records, lifecycle decisions, normalization, deduplication and writes. A TypeScript source adapter owns only retrieval and extraction into `SourceCandidate v1`. The crawler never reads or writes canonical tables directly. Editors use the same `Event` model as crawled content: a manual event has an `EventSource` whose source type is `manual`.

An `Event` is stable editorial identity; an `EventOccurrence` is one concrete time window at one venue. Offers, media, tags, provenance and weather are related records, not duplicated event fields.

## Entities and invariants

| Entity | Responsibility | Invariants |
|---|---|---|
| Event | Editorial identity and publication | UUIDv7 ID; unique current slug; status is `draft`, `review`, `published`, or `archived`; optimistic `version`; no start/end or raw source payload. |
| EventOccurrence | A scheduled presentation | Belongs to one event; `start_at < end_at` when end is known; stores IANA timezone (default `Asia/Taipei`); status is active, cancelled, or postponed. |
| EventSource | Provenance/link to a source | Unique `(source_id, external_id)` when external ID exists; retains original URL, extraction version, timestamps, confidence and observed metadata. |
| RawSourceRecord | Bounded evidence of a crawl item | Belongs to a crawler run; contains sanitized payload, content hash, candidate, parser version, processing state and expiry; is never public. |
| Venue / VenueAlias | Canonical place and observed names | Venue holds canonical location; aliases map observed names/address variants to a venue or review state. |
| EventOffer / EventMedia / Tag | Commercial, visual and taxonomy detail | Offers use integer minor units and ISO 4217 currency; media requires attribution and remote URLs only unless rights permit copying; tags attach through `event_tags`. |
| DedupeCandidate / EventMerge | Human-reviewable identity decisions | Store rule version, evidence and actor; merge history is immutable and source provenance remains attached. |
| WeatherArea / WeatherForecast | Time- and area-scoped external data | Forecasts are separate from events and are selected at read/score time. |
| User data | Preferences and engagement | Favorites and event statuses belong to local users; statuses are interested, attended, or ignored. |

## Lifecycle rules

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> review: needs editorial or duplicate review
  review --> draft: corrections needed
  review --> published: validation and approval
  draft --> published: permitted editor approval
  published --> archived: normal retirement or stale policy
  archived --> draft: restore for correction
```

Cancellation is an occurrence status, not an event deletion. A normal archive preserves all provenance, audit history and public-slug redirect behavior. Hard deletion is restricted to approved privacy/legal cleanup.

```mermaid
erDiagram
  EVENT ||--|{ EVENT_OCCURRENCE : schedules
  EVENT ||--o{ EVENT_SOURCE : proven_by
  SOURCE ||--o{ EVENT_SOURCE : supplies
  CRAWLER_RUN ||--o{ RAW_SOURCE_RECORD : captures
  RAW_SOURCE_RECORD ||--o| EVENT_SOURCE : produces
  VENUE ||--o{ EVENT_OCCURRENCE : hosts
  VENUE ||--o{ VENUE_ALIAS : resolves
  EVENT ||--o{ EVENT_OFFER : offers
  EVENT ||--o{ EVENT_MEDIA : displays
  EVENT }o--o{ TAG : tagged
  EVENT ||--o{ DEDUPE_CANDIDATE : compared
  EVENT ||--o{ EVENT_MERGE : survives
  USER ||--o{ FAVORITE : saves
  USER ||--o{ USER_EVENT_STATUS : tracks
  WEATHER_AREA ||--o{ WEATHER_FORECAST : has
```

## Actors and audit

System processing may create drafts, link provenance and mark items for review; it may not silently replace curated fields merely because a source is newer. Editors can curate, publish, archive, resolve venues and decide duplicates according to role policy. Every staff mutation, source-precedence decision, publication change, merge and manual source edit emits an immutable `audit_log` entry with actor, action, target, before/after summary, request ID and timestamp.

## Merge and slug behavior

A merge selects one survivor, rewires dependent records transactionally, retains all source links and evidence, and creates an immutable `event_merges` record. The losing event becomes archived/redirect-only; its old slug is reserved as a redirect to the survivor and cannot be reissued. Reversal is an explicit staff operation using retained evidence, not a destructive undo.
