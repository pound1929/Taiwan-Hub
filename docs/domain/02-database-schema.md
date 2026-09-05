# Database schema proposal

This is a PostgreSQL design proposal for reviewed SQL migrations; it is not a migration specification. IDs are API-generated UUIDv7. Canonical mutable records include `created_at`, `updated_at`, and where applicable actor IDs; all timestamps are `timestamptz` in UTC.

## Canonical and provenance tables

| Table | Selected columns | Keys and constraints |
|---|---|---|
| `events` | id, slug, title, description, status, indoor_outdoor, category_id, published_at, archived_at, version | PK id; unique active slug; FK category; version is positive. |
| `event_occurrences` | id, event_id, venue_id, start_at, end_at, timezone, status | PK id; FKs event/venue; start precedes end if present; timezone is valid IANA name. |
| `event_sources` | id, event_id, source_id, external_id, original_url, extraction_version, first_discovered_at, last_seen_at, source_updated_at, confidence, observed_metadata | PK id; FKs event/source; unique `(source_id, external_id)` where external ID is non-null. |
| `event_offers` | id, event_id, occurrence_id nullable, source_id nullable, sale_start_at, sale_end_at, price_min_minor, price_max_minor, currency, terms, booking_url | FK event; price range ordered; currency ISO 4217. |
| `event_media` | id, event_id, source_id nullable, remote_url, alt_text, attribution, display_order | FK event; unique ordering per event; no binary payload. |
| `categories`, `tags`, `event_tags` | taxonomy fields; event/tag links | unique normalized category/tag keys; `event_tags` composite unique event/tag. |
| `venues`, `venue_aliases`, `place_cache` | canonical place, observed aliases, bounded provider response cache | aliases unique by normalized name/address/source context; cache is expiring and provider-scoped. |

## Ingestion and operations tables

| Table | Selected columns | Keys and constraints |
|---|---|---|
| `sources`, `source_configs` | source key/type, owner, policy, enabled state, safe configuration/version | unique source key; config secrets are references only, never values. |
| `crawler_runs`, `crawler_errors` | source, trigger, state, checkpoint, counters, times; sanitized errors | run state constrained to queued/running/succeeded/partially_succeeded/failed/cancelled. |
| `ingestion_batches` | run, idempotency key, request hash, response summary, expiry | unique machine scope plus idempotency key; mismatched replay is rejected. |
| `raw_source_records` | run, source/external ID, content hash, sanitized payload/candidate, adapter version, status, expiry | processing status constrained to received/validated/normalized/linked/review_required/rejected; unique ingestion identity `(source_id, external_id, content_hash, adapter_version)` when external ID exists. |
| `dedupe_candidates` | incoming record/event, candidate event, feature scores, rule version, score, decision, reviewer | duplicate pair uniqueness per rule version; evidence is immutable after decision. |
| `event_merges` | survivor, merged event, decision evidence, actor, timestamp | survivor differs from merged event; each merged event has one active merge record. |
| `audit_log` | actor, action, target type/id, before/after summary, request ID, occurred_at | append-only; payload is redacted and bounded. |

## User, weather and recommendation tables

| Table | Selected columns | Keys and constraints |
|---|---|---|
| `users`, `roles`, `user_roles`, `auth_sessions` | local identity mapping, role grants, hashed opaque sessions | unique `(issuer, subject)`; role key unique; session token hash unique and never exposes raw token. |
| `favorites`, `user_event_statuses` | user/event links and state | unique `(user_id, event_id)` for each relation; event status is controlled vocabulary. |
| `weather_areas`, `weather_forecasts` | CWA area mapping, forecast interval, observed/fetched time, normalized signals, expiry | forecast unique by provider/area/valid interval/version. |
| `recommendations`, `recommendation_items` | user/run context, score, reason codes, event/occurrence | items unique per recommendation/event occurrence; retain score inputs for evaluation. |

## Required relationships and deletion behavior

Foreign keys use restrictive behavior for canonical parents and cascading cleanup only for join/ephemeral records such as `event_tags`, expired caches and recommendation items. Events are soft-archived; sources and venues are deactivated rather than deleted while referenced. Raw records may be purged after retention expiry, leaving provenance hashes, processing summaries and audit entries.

## High-value indexes

- `events(status, published_at desc)` and a unique normalized active-slug index.
- `event_occurrences(start_at, end_at)`, `(venue_id, start_at)`, and `(event_id, start_at)` for calendar/detail queries.
- `event_sources(source_id, external_id)`, `(event_id, last_seen_at desc)` and source URL/provider-key lookup.
- search indexes for normalized title and full-text/trigram-ready title/description; add trigram extension only when its query plan justifies it.
- `venues(city, district)`, `(latitude, longitude)`, and bounding-box query support; PostGIS is deferred.
- `raw_source_records(crawler_run_id, processing_status)`, `(expires_at)`, and ingestion identity.
- `dedupe_candidates(decision, score desc)`, `crawler_runs(source_id, started_at desc)`, `weather_forecasts(weather_area_id, valid_from, valid_to)`, and user-link composite keys.

Every query added later must be checked with realistic cardinality and `EXPLAIN`; an index is not justified solely by a possible future filter.
