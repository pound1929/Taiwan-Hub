# Deduplication and merge

## Decision sequence

1. Match exact unique `(source_id, external_id)` and update the existing provenance link.
2. Match a known stable source URL or provider key when no external ID is available.
3. Compare normalized title plus local occurrence date/time and resolved venue or organizer.
4. Score deterministic features against candidates in a bounded time/place search window.
5. Auto-link only if the score is at least **0.90**, no conflict rule fires, and the evidence is sufficiently complete. Scores from **0.60–0.89** require review; below **0.60** creates a new draft.

Thresholds and weights are configuration controlled but versioned. Changes require an ADR/audit entry and offline evaluation before activation; they are not altered source-by-source to force a result.

## Features and conflict guards

| Feature | Weight | Evidence |
|---|---:|---|
| normalized title token similarity | 0.40 | token overlap and exact-title boost |
| local start-time proximity | 0.25 | concrete occurrence, not publication date |
| venue alias/canonical match | 0.20 | resolved venue or high-confidence alias |
| organizer/performer match | 0.10 | normalized source-provided identity |
| compatible price range | 0.05 | optional corroboration only |

Weights are additive and missing optional signals contribute zero, rather than rejecting a candidate. Hard conflicts prevent auto-link: materially different date/time, mutually exclusive confirmed venue, clearly different organizer/performer, or an existing source identity linked to another event. The API stores individual feature values, total score, matching window, rule version and decision explanation.

## Review workflow

Reviewers see both canonical and source evidence, source precedence, occurrence comparison, venue resolution state and prior decisions. They choose one of: link provenance to an existing event, merge two canonical events, reject the candidate relationship, or retain a new draft. Their identity, rationale and request ID are recorded. Rejected comparisons remain available as negative evidence for the same rule version; they do not permanently block a later corrected candidate.

## Transactional merge

1. Lock the selected survivor and losing event; reject self-merge, archived-only ambiguity and stale `If-Match` versions.
2. Recheck duplicate decision and source identity conflicts.
3. Rewire occurrences, offers, media, tags, source links, user relationships and review references without discarding provenance. Collapse only truly identical join records; retain conflicting source facts as evidence.
4. Archive the losing event, reserve its slug as a redirect, increment the survivor version, and write immutable `event_merges` plus audit entries in the same transaction.
5. Invalidate public caches and surface the redirect. A later reversal is a reviewed operation based on retained merge evidence.

No merge may delete raw records, event sources, audit history or source attribution. Publication is rechecked after a merge; a published survivor never makes unreviewed source content public by accident.
