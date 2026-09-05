# Rendering, performance, and accessibility

## Rendering boundaries

| Surface | Rendering choice | Reason |
|---|---|---|
| Public home and event detail | SSR or selective prerender with cache-aware public API fetches. | Fast first content, share/link previews, and discoverability. |
| Event list/calendar agenda | SSR baseline plus client enhancement. | A usable result list/agenda precedes optional controls. |
| Map | Client-only, lazy-loaded. | Provider SDK and interactive pins are non-essential to first content. |
| Rich calendar grid | Client-only, lazy-loaded behind `CalendarShell`. | Avoids forcing heavy JavaScript into mobile agenda visits. |
| Saved/preferences/admin | Client-rendered after session-aware route access. | Private data must not be public-cached; Go remains authorization authority. |

Nuxt uses same-origin `/api/v1`; authenticated and admin responses are private/no-store. Public responses can use ETag and explicit cache headers. Server-only keys never enter client bundles.

## Performance budget process

Before implementation, record the representative low-to-mid-tier mobile device, viewport, CPU state, and network profile. Then approve per-route budgets for initial HTML, critical CSS, initial JavaScript, lazy map/calendar chunks, image bytes, LCP, INP, and CLS. CI reports measured values against those conditions; a budget breach requires an owner and exception, not a silent increase.

Implementation rules: lazy-load map/calendar and non-critical media; serve responsive dimension-reserved images; defer third parties; avoid client fetching data already rendered; virtualize only after profiling; and treat list/agenda HTML as the no-enhancement baseline.

## State matrix

| State | Public behavior | Admin behavior |
|---|---|---|
| Loading | Layout-stable skeleton with meaningful labels; do not mimic unavailable data. | Preserve current table/card while refreshing; show operation status. |
| Empty | Explain why no events match and offer clear filter/location recovery. | Explain missing queue/runs and link to the appropriate source or creation action. |
| Stale | Show last-updated/source context and avoid a false freshness claim. | Surface policy threshold and review action. |
| Offline | Show cached/saved content where available and a retryable offline notice. | Disable writes clearly; never queue ambiguous admin changes silently. |
| Partial data | Render known fields and identify unavailable map/weather/offers. | Identify failed items/fields and reprocess options. |
| Error/provider outage | Retain list/agenda fallback; retry without discarding filters. | Display safe diagnostic ID, retry path, and sanitized detail. |
| Location denied | Offer city/district selector. | Not applicable unless an admin map tool requests it. |

## WCAG 2.2 AA acceptance matrix

| Check | Representative coverage |
|---|---|
| Keyboard and focus | Navigate header, bottom nav, filters, occurrence picker, map-result list, login return, and admin review decision without pointer. |
| Semantics | Verify landmarks, heading order, form labels/errors, table/card equivalents, dialog names, and live-region restraint. |
| Contrast and visual state | Test token combinations, category/status badges, focus indicators, disabled/selected states, and high-contrast mode where available. |
| Reflow and touch | Test 320 px width, 200% zoom, safe areas, 44 x 44 targets, and no critical hover-only action. |
| Motion and media | Respect reduced motion; captions/alternatives follow content policy; images have meaningful alt text or are decorative. |
| Screen reader | Test filter changes, sheet lifecycle, occurrence selection, stale/partial status, errors, and admin evidence in a current browser/screen-reader pair. |

Automated axe-style checks complement, but never replace, the manual keyboard, zoom, and screen-reader scenarios above.
