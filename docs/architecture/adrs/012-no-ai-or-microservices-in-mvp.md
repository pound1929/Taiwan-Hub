# ADR 012: No AI or microservices in MVP

## Context

The central risk is trusted event data, not model sophistication or service count.

## Options considered

| Option | Assessment |
|---|---|
| Modular monolith and deterministic rules | Lowest operational cost and strongest traceability |
| Microservices | Independent deployment with high coordination overhead |
| AI-first normalization/recommendations | Flexible output but weak reproducibility without labels |

## Decision

Do not introduce AI or microservices in MVP.

## Advantages and disadvantages

- Advantages: focus on quality, speed, and observable operations.
- Disadvantages: manual rule maintenance and one deployment unit.

## Consequences and risks

Keep module seams and evaluation fixtures so later extraction or scoring changes are reversible.

## Trigger to revisit

Revisit only after measured throughput/ownership needs or a labeled, benchmarked deterministic quality gap.

## Migration strategy

Extract one interface-backed module or shadow-deploy an AI scorer with auditable fallback; never replace canonical data flow directly.
