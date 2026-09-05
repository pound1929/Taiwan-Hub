# Venue normalization

## Canonical venue model

A venue represents a physical place: canonical name, formatted address, city, district, WGS84 latitude/longitude, optional Google Place ID, resolution status and audit metadata. An occurrence references one venue when known; an unknown venue does not block preserving the occurrence but blocks location-dependent claims such as map precision or weather fit.

`VenueAlias` stores source-observed name/address/source context and maps it to a canonical venue or a review state. This avoids repeated geocoding and preserves names that audiences recognize. Aliases never overwrite the canonical display name without editorial review.

## Resolution flow

1. Normalize the observed venue name/address into comparison keys while retaining raw display text.
2. Look up a confirmed source-specific alias, then a general alias/canonical venue candidate.
3. Consult a bounded, unexpired provider cache for the normalized query; only the API calls the geocoding provider.
4. Accept a unique high-confidence result inside Taiwan with sufficient address/coordinate consistency; create or link the venue and alias.
5. Route multiple plausible results, incomplete location, outside-Taiwan result or provider failure to `review_required`.

Resolution states are `resolved`, `unresolved`, `ambiguous`, `manual_review`, and `retired`. A cache hit may support a decision but never hides ambiguous alternatives. Editors select an existing venue, create a new venue or mark an alias unsuitable; each decision is audited.

## Security, privacy and quality

Only normalized venue queries are sent to the configured geocoder, with strict quotas, caching and redacted logs. Do not geocode user location through this workflow. Validate provider results against Taiwan bounds and reject impossible coordinates. Store coordinates at precision useful for venue discovery; public UI must avoid implying exactness for an unresolved venue.

Use latitude/longitude plus indexed bounding-box queries in MVP. A PostGIS migration is justified only after measured radius/polygon query needs, not by default. Venue merges use the same provenance-preserving, audited approach as event merges.
