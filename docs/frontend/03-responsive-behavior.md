# Responsive behavior

## Layout policy

Design mobile first. Content is one column until it gains a clear comparison, reading, or operation benefit from additional space. Breakpoints are implementation tokens validated with real content—not device-brand labels. Support 320 CSS px, safe-area insets, 200% text zoom, portrait/landscape, and keyboard-only desktop use.

## Key screen behavior

| Surface | Narrow | Medium | Wide |
|---|---|---|---|
| Discover/events | Single-column cards; filters in bottom sheet; list default. | Two-column results where card width remains readable. | Persistent filter rail may appear; list/map split is optional. |
| Event detail | Story then occurrence picker, offers, venue, weather; sticky action bar only if it avoids content loss. | Related metadata may form a secondary column. | Reading column plus stable detail rail; no critical action is rail-only. |
| Calendar | Agenda is the default. | Month/week/day control becomes available. | Grid can coexist with agenda/detail panel if keyboard navigation remains clear. |
| Map | List/result sheet is first; map is opt-in/lazy. | Map and resizable result sheet. | Split map/list with synchronized focus and selected result. |
| Admin | Compact header, slide-out nav, labeled `AdminDataCard`s in place of dense tables. | Cards or scrollable table according to task. | Persistent navigation and full table with non-hidden row actions. |

## Low-fidelity responsive flow

```mermaid
flowchart LR
  mobile[Mobile: list or agenda baseline] --> sheet[Filters / map results in bottom sheet]
  sheet --> detail[Event detail with occurrence picker]
  tablet[Tablet: optional two-column or calendar grid] --> detail
  desktop[Desktop: filter rail or split map/list] --> detail
```

## Sheets, overlays, and controls

- Filter and map-result sheets are true dialogs: labelled, keyboard-dismissable, focus-contained while open, and restored to the invoking control when closed.
- Sheets expose Apply, Clear, and result count; filtering changes are announced without trapping a screen-reader user in incidental updates.
- Bottom navigation accounts for `env(safe-area-inset-bottom)` and does not cover page actions. All tappable icons include text or an accessible name.
- Location is requested only after a user invokes Near You/nearby. On denial, timeout, or unsupported browser, offer city/district selection and preserve it in the URL.

## Responsive acceptance checks

1. No horizontal scrolling at 320 CSS px except an intentionally scrollable, labelled data region.
2. All primary public routes and priority admin decisions work at 200% text zoom.
3. Admin table data remains complete in card transformation, including status, owner, evidence, and priority actions.
4. Map/calendar failure or disabled JavaScript leaves event list/agenda navigation usable.
