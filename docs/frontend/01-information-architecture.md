# Frontend information architecture

## Navigation model

```mermaid
flowchart TD
  home[/ Discover /] --> events[Events]
  home --> calendar[Calendar]
  home --> map[Map]
  home --> saved[Saved]
  events --> detail[Event detail]
  calendar --> detail
  map --> detail
  detail --> venue[Venue]
  saved --> preferences[Preferences]
  home --> sources[About sources]
  admin[/Admin/] --> adminEvents[Events]
  admin --> review[Duplicate and venue review]
  admin --> operations[Sources and crawler runs]
  admin --> taxonomy[Taxonomy]
  admin --> audit[Audit log]
```

## Public and member routes

| Route | Task | Content and behavior |
|---|---|---|
| `/` | Discover timely ideas | Today, This Weekend, Near You, Rain-friendly, and New Promotions; link to filtered event lists. Personalization is progressive, never required. |
| `/events` | Search and compare | URL-persisted filters; list is baseline and map is a switch/enhancement. |
| `/events/[slug]` | Decide whether to attend | Editorial story, occurrence picker, venue/map, offers, weather, provenance, freshness, save/share/ICS, correction report. |
| `/calendar` | Plan by date | Agenda default on mobile; month/week/day views at larger breakpoints. |
| `/map` | Explore by area | Lazy map and synchronized accessible result sheet/list; list remains usable without map provider. |
| `/saved` | Revisit choices | Favorites and event statuses; login gate only when a member action requires it. |
| `/preferences` | Tune discovery | Interests, distance, price, weather; explain the effect before saving. |
| `/about/sources` | Assess trust | Source attribution, timing, policy summary, and correction channel. |

## Admin routes and access

| Route | Primary task | Roles |
|---|---|---|
| `/admin` | Resolve exceptions before reviewing metrics | editor, admin |
| `/admin/events`, `/admin/events/new`, `/admin/events/[id]` | Create and curate drafts/publications | editor, admin |
| `/admin/review/duplicates`, `/admin/review/venues` | Resolve ambiguous canonical data | editor, admin |
| `/admin/sources`, `/admin/crawler-runs`, `/admin/crawler-runs/[id]` | Operate sources and inspect sanitized runs | admin; editor read access as policy permits |
| `/admin/taxonomy/categories`, `/admin/taxonomy/tags` | Manage controlled labels | admin |
| `/admin/settings`, `/admin/audit-log` | Safe settings and mutation history | admin |

Go enforces authorization; Nuxt route middleware provides only navigation guidance and should never be the permission boundary.

## Route and state conventions

- Filters use the API’s stable query keys and repeated values; unsupported/invalid values are removed with an announced explanation.
- Back/forward preserves filters, result context, selected occurrence, and list/map mode when representable in the URL.
- Detail routes use canonical slugs. A merge redirect preserves old shared URLs.
- Login returns to the originally requested route. `/saved` may render a useful empty/login invitation before authentication.
- Admin mutations surface version conflicts as a compare/reload choice; they never silently overwrite a colleague’s change.

## Mobile primary navigation

At narrow widths, the persistent bottom navigation is Discover, Calendar, Map, and Saved. Account and eligible Admin entry live in an accessible overflow menu. The active item is named in text, not icon alone. Account/admin controls move to the desktop header at larger widths.
