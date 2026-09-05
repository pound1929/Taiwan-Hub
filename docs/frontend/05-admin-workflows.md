# Admin workflows

## Operating principle

The dashboard is exception-first: work that can affect public accuracy outranks aggregate metrics. Admin UI displays evidence and consequences before an irreversible-looking choice; the API records the authoritative decision, actor, version, and audit entry.

## Dashboard queue order

1. Failed/partially succeeded crawler runs and source health.
2. Publication-blocking validation, stale-source, and correction-report exceptions.
3. Duplicate candidates and unresolved/ambiguous venues.
4. Draft/review events awaiting editorial action.
5. Aggregate run, catalogue, and operational metrics.

## Core workflows

| Workflow | Steps | Guardrails / outcome |
|---|---|---|
| Manual event | Create draft -> enter editorial data, occurrence, offers, venue/source attribution -> validate -> publish or retain in review. | Uses `manual` provenance; publish requires required fields and records actor/version. |
| Edit/publish/archive | Open event -> inspect sources/occurrences/freshness -> patch with current version -> publish, unpublish, or archive. | `If-Match` conflict presents reload/compare; archive preserves provenance and public behavior follows policy. |
| Duplicate review | Inspect normalized fields, matched occurrences, source links, feature scores, and prior decisions -> merge, link, reject, or defer. | No automatic overwrite from newer crawl. Decision stores evidence/rule version/actor. |
| Merge | Select survivor -> compare fields/relations -> confirm -> transact merge -> retain provenance and redirect old slug. | Reversible evidence and audit history are retained; an error cannot leave half-rewired relations. |
| Venue review | Inspect raw alias, candidate places, coordinates/address confidence -> select/create canonical venue -> apply alias. | Avoid repeated geocoding; unresolved state remains visible instead of guessed. |
| Source/run operation | View source policy and sanitized run detail -> request permitted manual run or reprocess item -> track completion. | Never display secrets/raw cookies/authorization; machine actions respect source rate/permission policy. |
| Taxonomy/settings | Create/update controlled category/tag or safe setting -> review impact -> save. | Settings are allowlisted, role-restricted, audited, and concurrency-protected. |

## Review evidence panel

`ReviewEvidencePanel` presents the canonical value beside source candidate values, source/update time, normalized fields, confidence and match features, raw-record identifier (not unbounded raw payload), and prior staff decisions. It makes uncertainty explicit and links to a safe correction/reprocess path.

## Status vocabulary

- Event: `draft`, `review`, `published`, `archived`.
- Crawler run: `queued`, `running`, `succeeded`, `partially_succeeded`, `failed`, `cancelled`.
- Raw item: `received`, `validated`, `normalized`, `linked`, `review_required`, `rejected`.

Statuses have text labels and do not rely on color alone. A missing source observation becomes a review/stale exception only after that source’s configured threshold.

## Admin acceptance checks

1. Every exception state has an owner-facing next action or an explicit non-actionable reason.
2. A staff user can complete each workflow at narrow width using `AdminDataCard`s and at desktop width using efficient tables.
3. Conflict, failure, and permission-denied responses retain entered context where safe and show the request ID.
4. Every mutation has a confirm/cancel/recovery path appropriate to its impact and produces audit evidence.
