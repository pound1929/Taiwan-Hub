# Resource contracts

## Shared representations

An event is stable identity; a concrete time is an occurrence; provenance is an event source. Public event detail returns a bounded occurrence list and offer summaries. It never exposes raw payloads, source credentials, internal duplicate scores, or private audit data.

```json
{
  "id": "018f8c4e-7c3a-7a12-9a8f-34ea16e9b3f2",
  "slug": "taipei-jazz-week-2026",
  "title": "Taipei Jazz Week",
  "description": "...",
  "category": {"id": "...", "slug": "music", "name": "音樂"},
  "tags": [{"id": "...", "slug": "jazz", "name": "爵士"}],
  "publication_status": "published",
  "indoor_outdoor": "outdoor",
  "occurrences": [{
    "id": "...", "start_at": "2026-09-12T11:00:00Z", "end_at": "2026-09-12T14:00:00Z",
    "timezone": "Asia/Taipei", "status": "scheduled",
    "venue": {"id": "...", "name": "大安森林公園", "city": "Taipei", "district": "Da'an", "lat": 25.033, "lng": 121.535}
  }],
  "offers": [{"id": "...", "occurrence_id": "...", "currency": "TWD", "price_min_minor": 0, "price_max_minor": 0, "booking_url": "https://example.tw/tickets"}],
  "source_attribution": [{"source_name": "Example Culture", "original_url": "https://example.tw/event/42", "last_seen_at": "2026-09-01T08:00:00Z"}],
  "updated_at": "2026-09-01T08:10:00Z",
  "version": 4
}
```

`GET /events` returns `{ "data": [EventSummary], "page": { "next_cursor": "opaque-or-null" }, "meta": { "total_estimate": 42 } }`. `GET /calendar` returns occurrence summaries grouped only by the requested client range; `GET /map/events` returns event/occurrence summaries with coordinates and may omit unresolved venues. `GET /weather/context` requires `occurrence_id` and returns the freshest forecast snapshot, observed time, area, and an `unavailable` state rather than fabricating weather.

`GET /recommendations` is authenticated and returns `{data:[{event, score, reasons:["matches_preferred_category","short_distance"]}], generated_at}`. It must make clear that score/reasons are explainable and not a guarantee.

## Requests and mutations

`PUT /me/preferences` replaces the documented preference object (`categories`, `cities`, `indoor_outdoor`, optional budget minor units, and weather sensitivity); unknown keys are rejected. `PUT /me/events/{event_id}/status` accepts only `interested`, `attended`, or `ignored`. Favorite creation returns `201`; deletion returns `204` whether or not the favorite already existed.

Manual event creation accepts canonical editable fields plus one or more occurrence input objects. It creates `publication_status: draft` and a `manual` event source. `PATCH /admin/events/{id}` accepts a partial allowlisted document and requires `If-Match`; life-cycle actions are separate to make audit intent unambiguous.

```json
POST /internal/v1/ingestion-batches
{
  "crawler_run_id": "018f...",
  "source_id": "018f...",
  "schema_version": "v1",
  "items": [{
    "external_id": "evt-42",
    "canonical_url": "https://events.example.tw/42",
    "observed_at": "2026-09-01T08:00:00Z",
    "candidate": {"title": "活動名稱", "occurrences": [{"start_at": "2026-09-12T11:00:00+08:00", "timezone": "Asia/Taipei"}]},
    "raw": {"content_type": "application/json", "sha256": "hex", "body": "bounded-redacted-content"},
    "parser_version": "source-x@1.2.0"
  }]
}
```

The maximum request is 500 items, 5 MiB compressed/20 MiB decompressed, and 256 KiB raw body per item after redaction. The server persists raw records before canonical normalization and returns `202` with an item result for every supplied client item ID: `received`, `validated`, `normalized`, `linked`, `review_required`, or `rejected`. Partial results are not a batch failure; an invalid item has a problem-shaped embedded error. Crawler run creation returns a server UUID; complete accepts terminal state, checkpoint, item counts, and sanitized failure summary. Duplicate keys replay the same batch result.

## Admin operations contracts

Duplicate decision accepts `{ "decision": "link|new_event|merge|reject", "target_event_id": "...", "reason": "..." }`; merge additionally requires the two version preconditions. Venue resolution accepts the canonical venue fields, aliases, resolution evidence, and optional approved place-cache reference. Source patch is allowlisted to enabled state, schedule policy, URL allowlist, rate limits, and freshness policy—never executable code or arbitrary network destinations. Raw-record views expose only sanitized bounded data and retention metadata.

`GET /admin/audit-log` is paginated and filterable by actor, action, target type/ID, and time. It returns summaries, not secret values or full sensitive before/after documents.
