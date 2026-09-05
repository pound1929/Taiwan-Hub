# Design system

## Direction and principles

The interface is a calm contemporary Taiwan editorial product: warm off-white surfaces, deep-ink reading text, jade for primary action, and coral only for urgent/time-sensitive emphasis. It avoids tourism clichés and generic dashboard chrome. Nuxt UI is the component foundation because it fits Nuxt, SSR, and customization; project tokens own the visual identity. Any map or calendar library stays behind project components and requires an accessibility/bundle-size spike before selection.

## Token proposal

| Token group | Semantics |
|---|---|
| `color.canvas`, `color.surface`, `color.surface-raised` | Warm neutral page and layered surfaces. |
| `color.ink`, `color.muted`, `color.border` | Reading hierarchy and non-interactive structure; contrast is checked in every state. |
| `color.primary` | Jade; primary calls to action, selected controls, and focus-adjacent emphasis. |
| `color.urgent` | Coral; cancellation, deadline, or time-sensitive highlight only—not a second primary action. |
| `color.success`, `warning`, `danger`, `info` | Status meanings, always paired with text/icon and not color alone. |
| `color.category.*` | Category accents meeting foreground/background contrast requirements. |
| `space.1..8` | 4 px base rhythm; use layout gaps/padding rather than ad-hoc margins. |
| `radius.sm`, `md`, `lg` and `shadow.1`, `2` | Restrained grouping and elevation, never used to imply interactivity alone. |
| `motion.fast`, `standard` | Brief transitions; disabled or reduced under user motion preference. |

Exact values are chosen with contrast testing; no token may be introduced only for a single screen.

## Typography and imagery

- Use one readable variable sans family with Traditional Chinese coverage, system fallbacks, tabular numerals for time/price, and a fluid type scale that remains legible at browser text zoom.
- Use semantic heading levels for page hierarchy; visual weight never replaces structure.
- Photography is purposeful, cropped responsively, dimension-reserved, and visibly attributed. If no rights-cleared image exists, use a neutral branded treatment—not a copied remote image.

## Component contracts

| Component | Responsibility |
|---|---|
| `AppShell` | Header/desktop navigation, mobile bottom navigation, safe areas, skip link, live-region placement. |
| `EventCard`, `EventListItem`, `EventHero` | Distinct density contexts; title, selected occurrence summary, category, price, and freshness semantics. |
| `OccurrencePicker` | Accessible selection of time/place alternatives; preserves timezone-aware labels. |
| `EventFilterSheet`, `MapResultSheet` | Modal bottom sheets with labelled dialog, focus management, clear/apply actions, and URL-synced state. |
| `CalendarShell`, `WeatherFitBadge`, `PriceBadge` | Adapter boundaries for rich views and compact, text-complete status information. |
| `SourceAttribution` | Source, original link where permitted, and update/freshness context. |
| `EmptyState`, `ErrorState`, `Skeleton` | Purpose-specific recovery, retry, and layout-stable loading. |
| `AdminDataCard`, `ReviewEvidencePanel`, `CrawlerRunStatus` | Narrow-screen admin alternatives and evidence/status, not merely decorative widgets. |

## Interaction states

All controls define default, hover where available, focus-visible, active, disabled, loading, selected, invalid, and error states. Focus is never removed without moving it to a meaningful destination. Destructive admin actions use clear copy and a confirmation that names the target; normal saves favor undo/recovery where practical.
