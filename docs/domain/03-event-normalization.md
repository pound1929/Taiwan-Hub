# Event normalization

## Boundary

Source adapters translate source pages/APIs into the versioned `SourceCandidate v1`; they do not map to tables or decide canonical identity. The API persists raw evidence first, validates the candidate, normalizes it, applies source precedence, deduplicates it, resolves venue aliases and then creates/updates a draft or linked event.

## `SourceCandidate v1` field model

| Area | Required / optional fields | Rules |
|---|---|---|
| Identity | required `source_key`, `original_url`; preferred `external_id`, `provider_key` | Stable external ID is preferred. URL is canonicalized only for matching, while original form is retained. |
| Extraction | required `adapter_version`, `observed_at`; optional source update time and confidence | Adapter version is semantic/traceable; timestamps are RFC 3339. |
| Content | required title; optional description, organizer, category hints, tags, indoor/outdoor hint | Preserve source text separately from canonical editorial text; never invent missing facts. |
| Occurrences | at least one start time; optional end time, timezone, venue hint and occurrence status | One candidate can contain multiple concrete occurrences. |
| Offers/media | optional price range/currency/sale window/terms/booking URL and attributed remote media | Money stays source-denominated; images must retain attribution and rights context. |
| Evidence | bounded sanitized raw payload reference and content hash | No cookies, authorization headers, trackers, credentials or downloaded binaries. |

An item lacking source identity, original URL, title or usable occurrence start time is `rejected` with a stable reason. An unknown field is retained only in bounded evidence/observed metadata, not silently promoted to canonical schema.

## Canonical rules

1. Trim Unicode whitespace, normalize Unicode and repeated spaces, preserve display text, and derive separate comparison keys. Do not transliterate or erase Traditional Chinese distinctions.
2. Parse dates in the source-declared timezone; otherwise default to `Asia/Taipei` and record that assumption. Persist instants in UTC plus the original IANA timezone. Date-only schedules become a documented all-day/local-date representation during implementation; they must not be guessed as midnight timed events.
3. An absent end is `null`; do not synthesize duration. Reject a known end before its start. Preserve cancelled/postponed semantics at the occurrence level.
4. Validate URLs as HTTPS where supported and preserve source URL exactly for attribution. Remove known tracking parameters only in a separate matching key.
5. Normalize money only after a currency is known: integer minor units plus ISO 4217 code. A free offer is zero with currency, while unknown price is null, never zero.
6. Map category and tag hints through reviewed taxonomy mappings. Unknown hints remain source metadata and may trigger review.
7. Source observations update provenance timestamps and source-owned facts. Editorial fields, publication state and manually corrected data change only under documented source-precedence/freshness rules and audit logging.

## Processing and outcomes

`received → validated → normalized → linked` is the normal path. Validation failures become `rejected`; missing/ambiguous canonical facts or duplicates become `review_required`. Replays with the same ingestion identity return the persisted item result, never create another canonical event. A new low-confidence candidate is a draft, not published content.

## Source precedence and freshness

Each source configuration declares field ownership/precedence and a maximum freshness age. Higher-precedence verified data may update source-owned canonical fields; equal/lower precedence produces review evidence if it conflicts. A newer crawl does not override title, description, venue, schedule, category, publication or editor changes merely by timestamp. All conflict decisions identify the source, prior value, new value, rule and actor/system in the audit log.
