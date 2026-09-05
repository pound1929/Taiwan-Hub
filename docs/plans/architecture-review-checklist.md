# Architecture Review Checklist

## Participants

Product owner, experienced application engineer, security reviewer, operations owner, and the person accountable for source permissions must review their relevant sections.

## Required evidence

- [ ] Requirements traceability maps every source requirement once; exclusions and contradictions are explicit.
- [ ] Language, publication policy, source permissions, and account scope have an owner, decision, and date—or are accepted blockers.
- [ ] Context, container, component, and request-flow diagrams render correctly.
- [ ] Event/occurrence/provenance ownership, state transitions, retention, merge, and venue policies are reviewed.
- [ ] Endpoint inventory, authorization matrix, errors, pagination, idempotency, concurrency, cache, and versioning are approved.
- [ ] Identity exchange, session, CSRF, credential inventory, and secret rotation policies are approved.
- [ ] Adapter, SSRF, fixture, source onboarding, and failure/replay policies are approved.
- [ ] Route map, responsive behavior, states, performance budgets, and WCAG checks are approved.
- [ ] Deployment, observability, testing, cost, backup, recovery, and portability plans are approved.
- [ ] ADR alternatives, risks, scale triggers, and migration strategies are reviewed.
- [ ] The roadmap issues have dependencies, labels, acceptance criteria, and observable exit evidence.

## Decision record

| Area | Approver | Date | Evidence/link | Open concern |
|---|---|---|---|---|
| Product and scope |  |  |  |  |
| Domain and ingestion |  |  |  |  |
| API and auth |  |  |  |  |
| Frontend |  |  |  |  |
| Security and operations |  |  |  |  |

## Gate

**Approval recorded 2026-09-05:** the user explicitly authorized implementation. M1 foundation work may proceed; unresolved decisions still block the dependent feature areas. Do not begin crawler, migration, Docker, workflow, or deployment work before their relevant review items are accepted.
