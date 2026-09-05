# Weather and recommendations

## Weather data

The API fetches Taiwan CWA data through an integration adapter, maps provider locations to `weather_areas`, and stores time-bounded normalized `weather_forecasts` with fetched time, provider metadata and expiry. It does not copy weather fields onto `events`.

At query/scoring time, the system selects the occurrence's resolved venue area and interval-overlapping forecast. If an occurrence has no resolved area, a forecast is expired, or CWA is unavailable, weather context is `unavailable`; it must not be inferred from a different city. Cache responses and disclose their observed/valid time in UI/API responses.

## Recommendation eligibility

An item is eligible only when its event is published, its occurrence is active and upcoming/in the configured window, and it passes explicit user constraints (ignored status, distance when a location is available, selected interests, price ceiling where known). Missing preference, location, price or weather inputs make that feature neutral rather than excluding the item unless the user explicitly required it.

Recommendations are not a separate authority over publication, source precedence or event state. They return an occurrence-aware event reference, score time, input versions and reason codes; cached results expire quickly enough to respect schedule, weather and user-state changes.

## Additive score and reasons

| Feature | Default weight | Explanation code |
|---|---:|---|
| category/tag preference match | 0.30 | `matches_interests` |
| proximity / selected city-district | 0.20 | `nearby` or `in_selected_area` |
| time-window fit | 0.15 | `fits_your_time` |
| price/free fit | 0.15 | `within_budget` or `free` |
| weather/indoor-outdoor fit | 0.10 | `weather_suitable` or `rain_friendly` |
| freshness/editorial quality | 0.10 | `recently_updated` or `editorial_pick` |

The final score is the weighted sum of available normalized feature scores, normalized by the available weight total when inputs are missing. One zero-valued signal never erases unrelated value. Stable tie-breakers are nearest start time then UUIDv7. Eligibility exclusions carry separate diagnostics and are not misrepresented as a low score.

## Evaluation and safeguards

Maintain offline fixtures covering: rainy outdoor versus indoor events, unknown weather, no user location, free/unknown price, conflicting preferences, cancelled occurrences, and deterministic ties. Record feature values, rule versions and reason codes for sampled results; test that identical inputs yield identical ranks. Before changing weights, compare fixture rank changes and editorial review samples. No ML/LLM, behavioral profiling beyond stated preferences, or notifications are in MVP.
