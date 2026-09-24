# SvelteKit Implementation Plan

> Companion to [system-ideas-catalog.md](system-ideas-catalog.md). This plan
> processes the documented ideas into an executable Svelte 5 / SvelteKit
> design. Adopting it requires **ADR 013** (supersedes the Nuxt decision in
> ADR 001); the Go API, crawler, PostgreSQL, and all non-frontend decisions
> are unaffected.

## 1. Decision delta: Nuxt → SvelteKit

| Documented choice | SvelteKit equivalent | Notes |
|---|---|---|
| Nuxt 4 SSR/PWA | SvelteKit SSR + `service-worker.js` / vite-pwa | Same rendering boundary rules apply. |
| Nuxt UI | Bits UI (headless) + project tokens | Matches the "isolate visual system behind project tokens" requirement better than a heavy widget library. |
| `server/api/*` BFF proxy | `src/routes/api/v1/[...path]/+server.ts` or `hooks.server.ts` proxy | Keeps same-origin rule and server-only secrets. |
| Composables (`useCatalog`) | `.svelte.ts` modules with runes | Shared reactive state, no store boilerplate. |
| `app/pages` | `src/routes` file-based routing | Direct 1:1 route mapping. |

## 2. Route tree (from `frontend/01-information-architecture.md`)

```text
src/
├── routes/
│   ├── +layout.svelte                  # AppShell: header, bottom nav, skip link, live region
│   ├── +layout.server.ts               # exposes session user to all pages
│   ├── +page.svelte                    # / — Today / This Weekend / Near You / Rain-friendly / New Promotions
│   ├── +page.ts                        # SSR discovery load (public, cacheable)
│   ├── events/
│   │   ├── +page.svelte                # list + filter sheet + list/map switch
│   │   ├── +page.ts                    # reads URL params → GET /api/v1/events
│   │   └── [slug]/
│   │       ├── +page.svelte            # detail: OccurrencePicker, venue, offers, weather, attribution
│   │       └── +page.server.ts         # SSR detail + stale/redirect handling (merged slugs 301)
│   ├── calendar/+page.svelte           # agenda default; lazy month/week grid
│   ├── map/+page.svelte                # lazy map + MapResultSheet (client-only enhancement)
│   ├── saved/+page.svelte              # login-gated member view
│   ├── preferences/+page.svelte
│   ├── about/sources/+page.svelte
│   ├── api/v1/[...path]/+server.ts     # same-origin proxy → Go API (server-only base URL + headers)
│   ├── auth/
│   │   ├── login/+server.ts            # starts PKCE flow (server-side state/verifier)
│   │   ├── callback/+server.ts         # completes exchange → Go session cookie
│   │   └── logout/+server.ts
│   └── (admin)/
│       ├── +layout.server.ts           # role check → error(403) (UX; Go authorizes)
│       ├── +layout.svelte              # admin shell: compact header + slide-out nav
│       ├── admin/+page.svelte          # exception-first dashboard
│       ├── admin/events/+page.svelte
│       ├── admin/events/new/+page.svelte
│       ├── admin/events/[id]/+page.svelte
│       ├── admin/review/duplicates/+page.svelte
│       ├── admin/review/venues/+page.svelte
│       ├── admin/sources/+page.svelte
│       ├── admin/crawler-runs/+page.svelte
│       ├── admin/crawler-runs/[id]/+page.svelte
│       ├── admin/taxonomy/categories/+page.svelte
│       ├── admin/taxonomy/tags/+page.svelte
│       ├── admin/settings/+page.svelte
│       └── admin/audit-log/+page.svelte
├── lib/
│   ├── components/                     # per design-system contracts (§4)
│   ├── state/catalog.svelte.ts         # shared reactive catalog state
│   ├── server/                         # proxy, session, Go API client
│   └── types/                          # generated from OpenAPI (packages/contracts)
├── app.html
├── service-worker.js                   # PWA shell/offline (M8)
└── hooks.server.ts                     # session cookie → locals; proxy fallback
```

Route-group rules:

- `(admin)` group gets `export const ssr = false` in its layout — admin is
  client-rendered per the rendering-boundary table.
- Public `+page.ts`/`+page.server.ts` loads hit the same-origin proxy so no
  server secret reaches the client bundle.
- Merged slugs: `events/[slug]/+page.server.ts` follows the API's slug
  redirect and returns a `301` via `redirect()`.

## 3. Data flow

| Layer | Responsibility | Mechanism |
|---|---|---|
| `+page.server.ts` / `+page.ts` | Fetch public data at SSR time with cache policy | `fetch` → `/api/v1` proxy; `setHeaders` mirrors API `Cache-Control`/ETag |
| `catalog.svelte.ts` | Shared client state (events, filters, last sync) | `$state` + `$derived`; singleton module |
| Form mutations (favorites, status, preferences) | Member writes | `use:enhance` or `fetch` to `+server.ts` mutation endpoints that forward `Origin` + `X-CSRF-Token` |
| Admin mutations | `If-Match` version + CSRF; `409` → compare/reload UI | same-origin `fetch` with explicit headers |
| Auth | `hooks.server.ts` reads `__Host-` cookie → `event.locals.user` | `+layout.server.ts` returns `{ user }` |

Filter persistence: read `page.url.searchParams` in `+page.ts` → API query;
client-side updates use `goto(url, { keepFocus: true, noScroll: true })` so
back/forward restores filters, list/map mode, and selected occurrence.

## 4. Component map (design-system contracts → Svelte 5)

| Contract | File | API sketch |
|---|---|---|
| `AppShell` | root `+layout.svelte` + `BottomNav.svelte` | `{@render children()}`; safe-area padding; `$derived` active route |
| `EventCard` / `EventListItem` / `EventHero` | `components/events/*` | `let { event, occurrence, density } = $props()` |
| `OccurrencePicker` | `components/events/OccurrencePicker.svelte` | `let { occurrences, selected = $bindable() } = $props()`; timezone-aware labels via `Intl.DateTimeFormat('zh-TW')` |
| `EventFilterSheet` / `MapResultSheet` | `components/sheets/*` | Bits UI Dialog; `let { open = $bindable() }`; Apply/Clear/count; URL-synced |
| `CalendarShell` | `components/calendar/CalendarShell.svelte` | adapter boundary; agenda markup SSR, grid lazy via `onMount` import |
| `MapResultSheet` + map | `components/map/*` | `{#if browser}` + dynamic `import()`; `svelte:boundary` for provider failure → list fallback |
| `WeatherFitBadge`, `PriceBadge`, `SourceAttribution` | `components/badges/*` | text-complete status (never color-only) |
| `EmptyState`, `ErrorState`, `Skeleton` | `components/states/*` | per state matrix (loading/empty/stale/offline/partial/error/denied) |
| `AdminDataCard`, `ReviewEvidencePanel`, `CrawlerRunStatus` | `components/admin/*` | evidence-first admin UI; canonical vs candidate side-by-side |

Reactive patterns per skill guidance:

- `$props()` for inputs; `$bindable()` for parent-synced values (sheet
  `open`, picker `selected`).
- `$derived` for filtered lists, sorted occurrences, computed freshness —
  never duplicate in `$state`.
- `$effect` only for genuine side effects (map instance sync, URL write
  back); derivation stays in `$derived`.
- `{@attach}` for imperative bindings (focus trap in sheets, map mount).
- `{#snippet}` for repeated row/badge content instead of component-per-cell.

## 5. Rendering & performance mapping

| Documented rule | SvelteKit mechanism |
|---|---|
| SSR/prerender public landing/detail | `export const prerender = true` where content is static; SSR elsewhere |
| SSR list/agenda baseline + enhancement | SSR `+page.ts` load returns event list; JS only enhances |
| Lazy map/calendar | `onMount(async () => (map = (await import('...')).default))`; no library in initial chunk |
| Private admin/member responses | `private, no-store` on proxy responses; `(admin)` `ssr=false` |
| Budgets | measure after device/network assumptions; `svelte:boundary` pending UI that never blocks usable HTML |
| WCAG 2.2 AA | Bits UI primitives (dialogs, focus trap); the a11y matrix from `frontend/04` is unchanged |

## 6. Milestone mapping (same M-sequence, frontend slices re-scoped)

| Milestone | SvelteKit slice | Exit evidence (unchanged) |
|---|---|---|
| M1 | SvelteKit app skeleton: root layout, `/api/v1` proxy, token CSS, health page | clean bootstrap; CI green |
| M2 | (backend-led, no SvelteKit change) | deterministic fixture replay |
| M3 | `/`, `/events`, `/events/[slug]`, `/calendar` agenda, filter sheet, state matrix, admin event lifecycle pages | responsive E2E + a11y paths |
| M4 | dedupe review page + `ReviewEvidencePanel` | merge benchmark |
| M5 | `/map` + venue review | no repeat geocode |
| M6 | weather badge/context on detail | graceful outage |
| M7 | preferences + `GET /recommendations` UI with reason codes | stable fixtures |
| M8 | `service-worker.js`, offline shell, budgets | Lighthouse/device checks |

## 7. What does NOT change

- Go API, `/api/v1` + `/internal/v1` contracts, auth session model, RBAC.
- Crawler, ingestion batches, dedupe/venue/weather/recommendation logic.
- PostgreSQL schema, retention, ops, security, cost, DR docs.
- All open decisions OD-01..09 and scale triggers.

## 8. Risks / trade-offs vs. Nuxt decision

- ADR 001 chose Nuxt for SSR/PWA fit; SvelteKit parity: adapter-node or
  adapter-cloudflare SSR, vite-pwa plugin, `service-worker.js` — acceptable
  but adds a new ADR and re-implements the demo Nuxt pages (small: 2 pages).
- Bits UI is less complete than Nuxt UI for complex widgets (calendar grid,
  date pickers) — the calendar-grid spike criterion applies unchanged.
- Team familiarity with runes is required; the runes rules in this plan
  (derived-not-duplicated, effects-for-effects-only) prevent the common
  reactivity mistakes.
