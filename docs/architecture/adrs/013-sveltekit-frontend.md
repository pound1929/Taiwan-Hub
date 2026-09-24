# ADR 013: SvelteKit + Svelte 5 frontend

**Status:** Proposed — supersedes [ADR 001](001-nuxt-and-nuxt-ui.md) only if
accepted; otherwise ADR 001 stands.

## Context

ADR 001 chose Nuxt 4 + Nuxt UI before implementation began. The current
frontend is a two-page Nuxt demo; the architecture review requires SSR/PWA
fit, accessible mobile-first interactions, Traditional Chinese-capable
design tokens, and isolation of visual identity behind project-owned
tokens. A Svelte 5 + SvelteKit stack must meet the same constraints and the
same route map, rendering boundaries, and WCAG 2.2 AA matrix.

## Options considered

| Option | Assessment |
|---|---|
| SvelteKit + Svelte 5 runes + Bits UI | Explicit compiler-level reactivity, small runtime, headless primitives align with project-token design; ecosystem smaller than Nuxt UI for complex widgets |
| Keep Nuxt 4 + Nuxt UI (ADR 001) | Already decided, larger component inventory, Vue ecosystem; heavier client runtime and prescribed component styling |
| SvelteKit + shadcn-svelte or similar styled kit | Faster visual delivery but re-introduces prescriptive styling the design system avoids |

## Decision

Adopt SvelteKit (Svelte 5 with runes) for `apps/web`, with Bits UI for
headless accessible primitives, project-owned design tokens, and
`vite-plugin-pwa`/hand-rolled `service-worker.js` for PWA needs. The same-origin
`/api/v1` BFF proxy moves to a `+server.ts` endpoint; the Go API contract,
auth session model, and all non-frontend decisions are unchanged.

## Advantages and disadvantages

- Advantages: smaller client JavaScript on mobile-first pages; compiler
  reactivity (`$state`/`$derived`) matches the documented
  enhancement-over-SSR rendering model; headless primitives make the
  calm-editorial token design straightforward; file-based routing maps
  1:1 to the documented information architecture.
- Disadvantages: rewrites the two existing Nuxt demo pages; Bits UI has a
  thinner complex-widget inventory than Nuxt UI (calendar grid needs the
  documented spike); smaller hiring/community pool; one more stack change
  requires re-approving the frontend review items.

## Consequences and risks

- Requires ADR 001 supersession recorded in the decision log and
  re-review of `docs/frontend/*` items tied to Nuxt names (route
  middleware, `ClientOnly`, composables map to load functions,
  `svelte:boundary`, `.svelte.ts` modules).
- Risk: runes misuse (duplicating derived data in `$state`, effects for
  derivation). Mitigation: follow the runes patterns in
  `docs/plans/sveltekit-implementation-plan.md` and lint rules.
- Risk: PWA/offline quality differs from Nuxt tooling. Mitigation: M8
  acceptance checks are unchanged and measured, not assumed.
- Server-only secrets remain server-only via `$env` — never
  `PUBLIC_`-prefixed.

## Trigger to revisit

- Bits UI/headless ecosystem cannot deliver an accessible calendar grid or
  bottom-sheet dialog meeting the WCAG matrix after the scheduled spike.
- Measured bundle or INP regressions against the documented budgets with
  no fix within the component boundary.
- Team capacity shifts such that the Vue/Nuxt ecosystem becomes the
  lower-risk path again.

## Migration strategy

- Frontend is one replaceable container: keep `/api/v1` same-origin
  contract fixed; the Nuxt app and SvelteKit app can coexist in
  `apps/web-nuxt` and `apps/web` during transition, shipped
  independently.
- Port screens by the route map in `docs/plans/sveltekit-implementation-plan.md`;
  no data migration is needed because state lives in PostgreSQL and the
  session cookie format is unchanged.
- Reversal: restore the Nuxt app directory and revert this ADR; no API or
  database change is implicated.
