# Source onboarding checklist

An editor/operations owner completes this checklist before enabling a source. The source remains disabled until every blocking item is approved.

## Product and permission

- [ ] Named business/operational owner and backup are recorded.
- [ ] The source serves Taiwan lifestyle events/promotions within MVP scope.
- [ ] Terms, robots policy, API license and applicable copyright/database restrictions are reviewed; allowed retrieval method, rate and attribution are recorded.
- [ ] The source's content may be displayed with the planned title/description/media/price usage. Remote image links are used unless explicit copying rights exist.
- [ ] Contact/correction path, takedown process and source-specific retention exception are recorded.

## Adapter design

- [ ] Stable source key, approved domains/paths and source type (`api`, `http_html`, or approved `playwright`) are recorded.
- [ ] API/JSON was evaluated before HTML; HTML before Playwright. Any Playwright exception explains necessity and render cost.
- [ ] External ID/provider key, original URL, title, occurrences, timezone behavior, venue/organizer hints, offers and source-update time are mapped without fabrication.
- [ ] Parser and adapter version are defined; pagination and checkpoint semantics are deterministic.
- [ ] Source-specific rate limit, concurrency, timeouts, byte/page/item ceilings, retry budget and stale/missed-run policy are configured.
- [ ] No configuration accepts arbitrary URLs, selector code from users, database credentials or unrelated secrets.

## Quality and safety gate

- [ ] Fixtures cover normal output, pagination, missing optional fields, invalid/changed markup, cancellation and a provider failure response.
- [ ] Fixture tests validate SourceCandidate fields, timezone/money handling, stable external identity, attribution and secret redaction.
- [ ] SSRF/redirect/host validation and response-size limits are exercised for the source path.
- [ ] Sample records are reviewed for duplicate behavior, venue ambiguity, taxonomy mapping and publication readiness.
- [ ] Baseline runtime, request count, accepted/review/rejected rate and expected cadence are recorded.

## Enablement and ongoing ownership

- [ ] Scoped crawler credential is provisioned in the scheduler/API secret stores; no secret is committed or shown in fixtures/logs.
- [ ] Alert thresholds and owner escalation for run failures, parser drift, rate limiting and stale source state are set.
- [ ] Attribution/last-updated display, source status and correction reporting are verified in a review environment.
- [ ] The owner has a scheduled review date and understands disable, replay, retention and takedown procedures.

Enabling a source is an audited administrative action. A material terms change, parser drift or rights concern pauses the source until it is reassessed.
