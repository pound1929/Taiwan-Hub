# Product requirements

## Product statement

Taiwan Lifestyle helps people discover, evaluate, save, and attend Taiwan lifestyle activities. It aggregates permitted source material and staff-entered content into one curated, attributable catalogue of concerts, exhibitions, festivals, markets, sports, promotions, entertainment, and government/local events.

The MVP serves Taiwan in `zh-TW`, is mobile-first, and optimizes for trustworthy event data over catalogue size. An event is a stable editorial identity; each actual time and place is an occurrence.

## Actors and outcomes

| Actor | Primary outcome |
|---|---|
| Visitor | Find a currently published activity by time, place, category, price, or text search without an account. |
| Member | Save events and record interested, attended, or ignored status; manage discovery preferences. |
| Editor | Turn crawled or manual material into accurate, publishable events and correct public content. |
| Administrator | Operate sources/runs, resolve venues and duplicates, manage taxonomy, and audit staff actions. |

## Functional requirements

| ID | Requirement and acceptance criteria |
|---|---|
| FR-01 | Browse published events in list, calendar, and map views. A visitor can move among views without losing supported filters. |
| FR-02 | Search and filter by time, category, tag, city/district, price/free, source, indoor/outdoor, weather fit, and location when supplied as a complete latitude/longitude/radius set. Filter state is shareable in the URL. |
| FR-03 | Show event detail with occurrence selection, venue, offer/price, weather context where available, source attribution, last-updated or stale state, share link, ICS export, and correction-report action. |
| FR-04 | Support one event with multiple occurrences, venues, offers, media, tags, and sources without duplicating editorial content. Cancelled is a status, never an implicit deletion. |
| FR-05 | Let members save/remove favorites and set an event status. Unauthenticated attempts invite login and preserve the intended destination. |
| FR-06 | Let members maintain interests, distance, price, and weather preferences. Recommendations, when enabled, are explainable and do not conceal non-eligible events. |
| FR-07 | Allow staff to create manual-source event drafts, edit with conflict protection, publish/unpublish/archive, and retain audit history. |
| FR-08 | Provide staff workflows for duplicate evidence and decisions, transactional merges with redirects/history, unresolved venues, source settings, crawler runs, sanitized raw records, taxonomy, and audit log. |
| FR-09 | Make provenance visible: every public event identifies applicable sources and update timing; crawler material is never published without validation and applicable editorial rules. |
| FR-10 | Ingest only configured, permitted sources. A missed observation flags content after its source policy threshold; it never immediately deletes a canonical event. |

## Non-functional requirements

| ID | Requirement and acceptance criteria |
|---|---|
| NFR-01 | Mobile usability: primary discovery works at 320 CSS px and touch targets are at least 44 x 44 CSS px. |
| NFR-02 | Accessibility: public and admin journeys meet WCAG 2.2 AA, including keyboard use, focus visibility, semantic landmarks/headings, contrast, text zoom, reduced motion, and screen-reader labels. |
| NFR-03 | Performance: useful list/agenda content renders before map/calendar enhancement. Numeric budgets are set against a documented representative mobile device and network before implementation. |
| NFR-04 | Privacy and security: no provider refresh token or application session appears in browser storage; personal location is opt-in and is not retained beyond the request unless the member explicitly saves a preference. |
| NFR-05 | Trust and recovery: show loading, empty, stale, partial-data, offline, location-denied, provider-outage, and error states; preserve a usable fallback wherever possible. |
| NFR-06 | Localization: primary interface, dates, currencies, and editorial copy are locale-aware for `zh-TW`; the model permits future English without schema changes. |
| NFR-07 | Portability: public web, API, crawler, identity, maps, weather, and hosting remain behind replaceable boundaries. No application implementation is part of this documentation phase. |

## Product rules

- Only `published` events are publicly discoverable; events transition `draft -> review -> published -> archived`.
- A source record is untrusted until normalized, deduplicated, venue-resolved as needed, and permitted by publication policy.
- Staff changes and merge decisions are attributable. Old slugs redirect after a merge.
- Source attribution, correction reporting, occurrence selection, ICS/share, stale notices, location fallback, crawl retry/reprocess, audit history, and saved filter URLs are MVP capabilities.
- The public catalogue is not a ticketing system; booking links point to the source/provider.

## Traceability and contradictions

All source-brief goals map to FR-01 through FR-10 and NFR-01 through NFR-07. The key resolved ambiguity is that event identity is separate from dated occurrences. The following require product owner confirmation before production publication: language beyond `zh-TW`, source permissions/terms and attribution, editorial auto-publication policy, account eligibility/age policy, retention policy, and notification behavior. They are tracked in [03-open-decisions.md](03-open-decisions.md).
