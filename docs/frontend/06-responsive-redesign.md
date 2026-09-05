# Responsive redesign handoff

## Intent

The public view answers “what can I attend?” quickly; the management view exposes source health and sync control. The system uses warm paper, ink, and jade; coral is reserved for errors and amber for focus/live signals.

## Tokens and responsive rules

| Area | Rule |
|---|---|
| Spacing | 8-point-derived scale: 8, 16, 24, 32, 48, and 64 px. |
| Controls | 44 px project minimum; visible 3 px focus outline. |
| Mobile | 320 px single column; filters stack and rows become labelled cards. |
| Wide layouts | At 48 rem, introduce hero columns, inline filters, and card grids. |
| Accessibility | Native table semantics on wide screens; text labels accompany health dots; reduced motion is respected. |

## Component inventory

`SiteHeader`, `SyncPanel`, `SearchFilter`, `EventTable`, `ManagementStats`, and `SourceCard` share tokens in `main.css`. Both screens call the same API action, so management does not introduce another write path.

## Evidence

The layout uses content-driven media-query breakpoints, mobile-first layout, and a touch-control size above WCAG 2.2 AA’s 24×24 CSS-pixel minimum.
