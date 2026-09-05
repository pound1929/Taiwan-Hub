# ADR 007: Supabase identity with local authorization

## Context

MVP needs secure login without password handling while retaining provider portability and local role control.

## Options considered

| Option | Assessment |
|---|---|
| Supabase identity + opaque local session | Hosted identity, local authorization portability |
| Direct provider JWT authorization | Less session code but provider claims become policy |
| Custom credentials | Maximum control and high security burden |

## Decision

Use Supabase Auth initially for identity exchange; Go verifies it and issues hashed opaque first-party sessions.

## Advantages and disadvantages

- Advantages: no local passwords, roles remain in PostgreSQL, tokens stay out of browser storage.
- Disadvantages: session store and exchange flow need careful implementation.

## Consequences and risks

Apply PKCE, HttpOnly `__Host-` cookies, CSRF/origin checks, session rotation, expiry, revocation, and distinct environments.

## Trigger to revisit

Revisit if identity-provider costs, features, or portability constraints fail agreed requirements.

## Migration strategy

Map `(issuer, subject)` to local users; add a new issuer adapter and migrate identities without changing local roles/sessions.
