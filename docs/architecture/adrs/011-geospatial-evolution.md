# ADR 011: Geospatial evolution

## Context

MVP requires map pins and nearby filtering without prematurely coupling deployment to a database extension.

## Options considered

| Option | Assessment |
|---|---|
| Latitude/longitude + bounding boxes | Portable and sufficient for early map use |
| PostGIS immediately | Strong spatial functions with added extension dependency |
| External geo service | Avoids SQL work but adds vendor coupling |

## Decision

Store coordinates and indexed bounding-box query fields now; remain PostGIS migration-ready.

## Advantages and disadvantages

- Advantages: simple queries and hosting portability.
- Disadvantages: precise radius/nearest calculations are limited.

## Consequences and risks

Validate coordinate precision and protect user location; city/district fallback remains available.

## Trigger to revisit

Add PostGIS when bounding-box latency misses target or precise radius/nearest search becomes core.

## Migration strategy

Enable the extension, backfill geography values, dual-query compare, then migrate indexes and endpoints.
