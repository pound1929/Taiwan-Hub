# Implementation Roadmap

> Architecture documentation is complete only after review. This roadmap is executable **after** the approval gate in [architecture-review-checklist.md](architecture-review-checklist.md) passes.

## Sequence

| Milestone | Vertical slice | Dependencies | Exit evidence |
|---|---|---|---|
| M0 | Approve architecture package | All architecture docs | Decision log and checklist signed off |
| M1 | Bootstrap, migration, health, CI | M0 | macOS/Linux clean bootstrap; CI green |
| M2 | One source to reviewable draft | M1; source permission approval | deterministic fixture replay; no DB secret in crawler |
| M3 | Public list/detail/agenda + admin publication | M2 | E2E and accessibility critical paths pass |
| M4 | Three sources and duplicate review | M3 | false-merge benchmark under agreed threshold |
| M5 | Venue review and cached map | M4 | repeat views do not geocode |
| M6 | Weather context | M5 | outage degrades without blocking browse |
| M7 | Explainable recommendations | M6 | stable fixture rankings and reason codes |
| M8 | PWA refinement | M3 | defined performance/device checks pass |
| M9/M10 | Optional integrations/AI | product decision/labeled data | approved separate scope |

## Issue-ready slices

### M1-01: Repository bootstrap and local environment (2–3 days)

**Depends on:** M0. **Labels:** `foundation`, `devex`. Create the approved workspace layout, typed config validation, local Postgres path, basic API health/readiness, and CI checks. **Acceptance:** fresh macOS/Linux checkout reaches documented health response without committed secrets.

### M1-02: Canonical schema and migration harness (2–3 days)

**Depends on:** M1-01. **Labels:** `database`, `foundation`. Implement reviewed initial schema/migrations and query generation. **Acceptance:** clean database and upgrade database both migrate; constraints/indexes have integration tests.

### M1-03: Contract pipeline and API skeleton (2 days)

**Depends on:** M1-01, API prose approval. **Labels:** `api`, `contracts`. Write OpenAPI, validate it, generate TS client, wire request/problem middleware. **Acceptance:** CI fails on generated-client or schema drift.

### M2-01: One approved source adapter and fixtures (2–4 days)

**Depends on:** M1-03, source permission. **Labels:** `crawler`, `source`. Implement one lowest-risk adapter using its recorded fetch tier. **Acceptance:** saved fixtures replay deterministically; host/redirect/payload guards prove rejection tests.

### M2-02: Idempotent raw ingestion to draft event (3–5 days)

**Depends on:** M1-02, M1-03, M2-01. **Labels:** `ingestion`, `api`. Implement run/batch/item state and source identity linking. **Acceptance:** replay does not duplicate data; malformed item gives a per-item outcome; crawler lacks DB credential.

### M3-01: Public discovery and event detail (3–5 days)

**Depends on:** M2-02. **Labels:** `web`, `public`. Build event list/detail/agenda against generated contract. **Acceptance:** responsive filtered browse, cache headers, empty/error/stale states, key keyboard flow.

### M3-02: Manual event and publication workflow (3–4 days)

**Depends on:** M2-02. **Labels:** `admin`, `event`. Build draft/edit/publish/archive with audit/version conflicts. **Acceptance:** editor mutation is authorized, CSRF-protected, auditable, and handles `409`.

### M4-01: Two additional permitted sources (2–5 days each)

**Depends on:** M2-02. **Labels:** `crawler`, `source`. Add only after permission and fixture onboarding checklists pass. **Acceptance:** each adapter meets fixture/retry/attribution checks.

### M4-02: Dedupe review and merge audit (3–5 days)

**Depends on:** M4-01. **Labels:** `data-quality`, `admin`. Implement deterministic match evidence and transactional merge. **Acceptance:** agreed fixture benchmark; survivors preserve source relations and old slugs redirect.

### M5-01: Venue resolution and map projection (3–5 days)

**Depends on:** M4-02. **Labels:** `venue`, `map`. Add venue review/cache and bounding-box map. **Acceptance:** cache-hit views cause zero geocoder calls; location is opt-in.

### M6-01: Weather cache and event fit (2–4 days)

**Depends on:** M5-01. **Labels:** `weather`. Add CWA adapter/cache/context. **Acceptance:** provider outage produces visible partial data while browse succeeds.

### M7-01: Preferences and recommendation explanations (3–5 days)

**Depends on:** M6-01. **Labels:** `recommendations`, `account`. Add eligibility, weights, reason codes, offline fixtures. **Acceptance:** rankings are stable and every item displays reasons.

### M8-01: PWA and performance hardening (3–5 days)

**Depends on:** M3-01. **Labels:** `pwa`, `performance`, `a11y`. Finish offline shell, budgets, and target-device tests. **Acceptance:** approved Lighthouse/device and WCAG checks pass.
