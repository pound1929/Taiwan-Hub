# Secret and token handling

## Credential inventory

| Credential/data | Owner and storage | May reach | Scope / rotation | Logging policy |
| --- | --- | --- | --- | --- |
| Database URL/password | API deploy secret; provider secret store | Go API only | least-privilege DB role; rotate on exposure and scheduled provider policy | never log |
| Supabase service-role key | API deploy secret | Go identity/admin integration only | server-only; rotate immediately on exposure | never log |
| Supabase anon config | web build public config | browser | deliberately public, domain-restricted where possible | do not treat as secret |
| First-party session plaintext | browser `__Host-` cookie only | browser and API request path | 7-day idle/30-day absolute; rotate login/role change; revoke logout | redact/hash identifiers |
| Session verifier and pepper | PostgreSQL verifier; API secret for pepper | API only | pepper key ID permits staged rotation; revoke individual sessions | never log |
| Crawler machine secret | GitHub environment/deployment secret; verifier in PostgreSQL | crawler and internal API | source/environment scoped; dual-key rotation then revoke | redact header/value/key verifier |
| Google server key / CWA key | API deploy secret | API integration only | restrict API, quota, and origin/IP as supported; rotate on exposure | never log URLs containing keys |
| Identity provider tokens | transient Go callback handling | API only | discard after identity exchange unless later delegated feature approval | never persist or log |
| Signing/JWKS cache | API memory/cache | API only | honor issuer rotation/cache headers | no token contents |

`.env.example` is deferred to implementation and will list names/descriptions only. Secrets are injected at runtime/build deployment, never committed, placed in frontend bundles, fixture files, raw records, screenshots, or issue text.

## Handling requirements

Use separate credentials for local development, CI, preview, staging (if introduced), and production. Grant GitHub workflows the minimum environment access: crawl jobs receive only crawler/API endpoint secrets; web deploys receive no DB or crawler secret; API deploys receive only API-required values. Mask known secret values in CI and disable shell tracing around secret-bearing commands.

Secrets are validated for presence and format at process start without echoing values. Rotate through an overlapping key ID period, test the replacement on the smallest safe request, revoke old material, and record owner/time/reason in the audit trail. On suspected disclosure: revoke/rotate, invalidate affected sessions/keys, search sanitized logs and CI history for exposure, assess data access, and document the incident. Hash comparisons are constant-time; password-like/verifier inputs use an approved slow/KDF strategy where appropriate, and session/crawler lookup values are additionally peppered.

Raw payload sanitation removes cookies, authorization headers, query secrets, tokens, and irrelevant personal data before hashing/storage. Successful raw content expires after 30 days; failed/review content after 90 days; hashes/provenance/statistics remain longer under the retention policy.
