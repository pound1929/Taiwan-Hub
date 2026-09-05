# Authentication and RBAC

## Browser session flow

1. Same-origin Nuxt starts authorization-code login with PKCE at `GET /api/v1/auth/login`; state, nonce, verifier, and return target are short-lived server-side values bound to the initiating browser.
2. The identity provider authenticates the user and redirects to the Go callback. Go exchanges the code server-side and verifies issuer, audience, signature, expiry, nonce, and token type using cached signing keys.
3. Go maps `(issuer, subject)` to a local user, reads roles only from PostgreSQL, rotates any existing session, and creates an opaque high-entropy first-party token.
4. PostgreSQL stores only a keyed hash/verifier, user ID, device label, created/last-used time, idle expiry (7 days), absolute expiry (30 days), revocation metadata, and key ID. The plaintext session exists only in the response path as a `__Host-` cookie with `Secure`, `HttpOnly`, `Path=/`, and `SameSite=Lax`.
5. Mutations require same-origin `Origin` validation plus an authenticated CSRF token fetched from `GET /api/v1/auth/csrf` and echoed in `X-CSRF-Token`. Logout revokes the server record, clears the cookie, and returns `204`.

The browser never stores provider refresh/access tokens or app-session tokens in local storage. Provider tokens are discarded after identity exchange unless a separately approved delegated integration requires encrypted, scoped storage. Login, role change, password/security event reported by the provider, and admin deactivation revoke/rotate affected sessions.

## Roles and enforcement

Roles are additive local assignments: `user` is the default registered role; `editor` includes user capabilities and curation/review; `admin` includes editor capabilities and governance. The Go authorization middleware authenticates the session, then resource policies perform ownership and lifecycle checks. Nuxt route middleware is only navigation UX, never the security boundary.

| Capability | User | Editor | Admin |
| --- | --- | --- | --- |
| Browse, preferences, own favorites/status | yes | yes | yes |
| Create/edit drafts; publish/unpublish/archive events | no | yes | yes |
| Decide duplicate candidates; resolve venues; inspect sanitized runs/raw records | no | yes | yes |
| Update source operational settings; request manual source runs; reprocess | no | no | yes |
| Taxonomy CRUD, settings allowlist, role assignment, full audit access | no | no | yes |

Admin role changes require an audit reason, take effect on the next request, and revoke target-user sessions. Sensitive actions require reauthentication only if the identity provider makes a recent-authentication claim available; otherwise the initial MVP records an audit event and relies on session expiry, with step-up authentication an explicit future security enhancement.

## Machine credential flow

Each crawler deployment has a distinct high-entropy credential, key ID, source scope, activation/expiry, and optional environment scope. GitHub Actions reads it from repository/environment secrets; the API stores only a peppered verifier/hash and metadata. The crawler sends it only over HTTPS to the configured API host, using an authorization scheme defined by the later OpenAPI contract. Constant-time verification resolves the key ID and denies inactive, expired, or out-of-scope keys. It may create/complete its own runs and submit bounded batches only; it cannot read events, raw data, roles, or settings.

Keys rotate by creating a new key, validating one scheduled run, withdrawing the old key, and revoking immediately on suspected exposure. Credentials, cookies, authorization headers, CSRF values, and session identifiers are redacted before logs, audit details, error bodies, and raw record retention.
