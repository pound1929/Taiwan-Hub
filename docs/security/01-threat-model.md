# Threat model

## Assets and trust boundaries

Protected assets are local roles/sessions, user preferences and activity state, unpublished/admin content, crawler credentials, database data/backups, provider keys, raw records, and audit evidence. Trust boundaries separate the browser, identity provider, CDN/web host, Go API, crawler runner, PostgreSQL/Auth host, external sources, map/CWA providers, and CI secrets. The API is the only boundary allowed to translate untrusted candidates into canonical records.

| Boundary / threat | Main controls | Residual risk and signal |
| --- | --- | --- |
| Browser to API: session theft, CSRF, XSS | `__Host-` HttpOnly Secure cookie, CSP and output encoding, Origin+CSRF on mutations, no local token storage, short idle expiry | XSS can act through an active session; CSP reports and unusual auth/mutation rates are reviewed |
| Identity callback: code/token substitution | PKCE, state/nonce, server-side exchange, issuer/audience/signature/expiry/type validation, cached JWKS with key rotation | IdP outage or compromise; login error rate and issuer validation failures alert |
| User/editor/admin access: privilege escalation or stale access | PostgreSQL roles, Go resource policy, audit, session revocation on role change, `If-Match` | legitimate admin misuse; audit review and least-privilege role assignment |
| Crawler/external sites: SSRF, redirect abuse, parser compromise, credential leak | source-owned allowlists, DNS/IP private-range rejection, redirect revalidation, response/payload caps, timeouts, sandboxed runner, redaction | malicious public pages; rejected-host and parser-error metrics trigger investigation |
| Crawler to internal API: forged/replayed ingestion | scoped per-runner secret verifier, TLS, rate/payload limits, idempotency, source authorization, durable item states | token theft until revoked; key use/source mismatch and auth failures alert |
| API/database: injection, data loss, unauthorized reads | parameterized pgx/sqlc queries, migrations reviewed, least-privilege DB roles, private network/TLS, backups/restore tests | host/provider compromise; backup verification and database audit/provider alerts |
| Public/API abuse: enumeration, DDoS, cache privacy leak | rate limits, generic auth failures, cursor integrity, cache separation, no CDN caching authenticated responses | volumetric attacks beyond free tier; CDN/WAF/provider escalation runbook |
| External APIs: quota exhaustion, poisoned responses | server-side keys, schemas, timeouts, retries, cached place/weather data, quota budgets | bad upstream data or outage; provider errors/quota and stale-data alerts |
| CI/dependency supply chain | pinned action revisions, least-privilege tokens, isolated deployment/crawl workflows, dependency review and secret scanning | compromised upstream action/package; lockfile and provenance review |

## Abuse cases and required tests

Test that CSRF-less/cross-origin mutations fail; role changes revoke sessions; users cannot access admin identifiers; candidate URLs cannot reach loopback, link-local, RFC1918, or redirect targets; oversized/compressed-bomb payloads fail safely; duplicate ingestion does not double-write; logs/raw records redact credentials; and cache headers prevent private content from shared caches. Penetration testing is proportionate to launch risk, but these cases are required automated integration tests before public ingestion.

## Risk acceptance and review

MVP deliberately accepts third-party free-tier availability, same-origin cookie-session XSS exposure, and no dedicated SIEM/WAF subscription. It does not accept direct database access by crawlers, bearer tokens in browser storage, public raw-record access, or unbounded outbound fetch. Review this model before a new provider, source type, delegated token feature, role, public write route, or production host change.
