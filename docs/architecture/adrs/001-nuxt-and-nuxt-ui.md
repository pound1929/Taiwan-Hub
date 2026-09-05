# ADR 001: Nuxt 4 and Nuxt UI

## Context

The web needs SSR/PWA support, accessible mobile-first interactions, and Traditional Chinese-capable design tokens without a heavy prescribed visual system.

## Options considered

| Option | Assessment |
|---|---|
| Nuxt 4 + Nuxt UI | SSR/PWA fit and small customizable surface |
| Vuetify | Mature widgets but heavier and visually prescriptive |
| Headless-only Vue | Maximum control with higher delivery cost |

## Decision

Use Nuxt 4, Vue 3, Nuxt UI, and project-owned tokens.

## Advantages and disadvantages

- Advantages: same-origin server boundary, strong Vue integration, incremental adoption.
- Disadvantages: calendar and map accessibility still require a library spike.

## Consequences and risks

Public pages should SSR/prerender where useful; map/calendar code is lazy-loaded. Component-level accessibility remains the team's responsibility.

## Trigger to revisit

Revisit if SSR, PWA, or bundle budgets cannot be met after an accessibility/bundle spike.

## Migration strategy

Keep API contracts and design tokens framework-neutral; replace route and component layers incrementally.
