# Open decisions and assumptions

## Decision register

| ID | Decision needed | Default / assumption | Owner | Blocking date | Architecture impact |
|---|---|---|---|---|---|
| OD-01 | Publication policy | Staff review before publication; no crawl-only auto-publish in MVP. | Product + editorial | Before source onboarding | Determines review queue volume and publish permissions. |
| OD-02 | Source permission and licensing | Onboard only sources with recorded terms, robots/technical policy, attribution text, rate limit, and operational owner. | Product/legal | Before each source is enabled | Blocking for crawler configuration and public attribution. |
| OD-03 | Supported account scope | General consumer accounts; no special age/identity verification assumed. | Product/legal | Before public beta | May change consent/copy and data handling. |
| OD-04 | Location privacy | Request location only at point of use; do not persist precise location by default. | Product/privacy | Before implementation | Affects consent, analytics, and preferences. |
| OD-05 | Retention and correction policy | Raw payload: 30 days success, 90 days failure/review; correction reports need a retention/response SLA. | Product/legal + operations | Before production | Governs purge job, staff access, and privacy notices. |
| OD-06 | Notifications | No notifications in MVP. | Product | Before Phase 2 | Avoids premature consent, scheduler, and channel design. |
| OD-07 | Language policy | `zh-TW` primary; English is future-ready but not MVP editorial scope. | Product/editorial | Before content design sign-off | Affects tone, translation workflow, and navigation labels. |
| OD-08 | Geographic launch area | Taiwan-wide schema; launch cities/source coverage must be named. | Product | Before source prioritization | Determines city taxonomy, weather areas, and discovery copy. |
| OD-09 | Recommendation release | Design explainable scoring now; do not expose personalized ranking until evaluation data and privacy copy are approved. | Product + data | Before Phase 2 | Keeps discovery deterministic in MVP. |

## Frozen assumptions

- Primary timezone is `Asia/Taipei`; timestamps are stored as UTC with an IANA occurrence timezone.
- Staff roles are `admin`, `editor`, and `user`; PostgreSQL is authoritative for authorization.
- Content may be stale rather than silently removed. A source policy sets missed-run thresholds.
- No external provider token is retained unless a separately approved delegated integration requires it.

## Escalation rule

Stop architecture review and obtain a written product decision if OD-01, OD-02, OD-03, or OD-07 changes. Each can alter publication trust boundaries, legal exposure, account flow, or information architecture. Record any change as an ADR; do not silently revise a frozen technical decision.
