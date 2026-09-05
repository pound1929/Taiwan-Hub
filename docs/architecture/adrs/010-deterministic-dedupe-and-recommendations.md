# ADR 010: Deterministic deduplication and recommendations

## Context

Data quality and user trust require explainable duplicate and recommendation decisions before labeled data exists.

## Options considered

| Option | Assessment |
|---|---|
| Rules + weighted additive score | Testable, explainable, zero does not erase all signals |
| Multiplicative score | Simple but a zero-valued feature nullifies others |
| ML/LLM | Potentially flexible but lacks evaluation data/control |

## Decision

Use deterministic candidate features, high/middle thresholds, review queues, and additive recommendation scoring with reason codes.

## Advantages and disadvantages

- Advantages: fixtures can prove behavior; staff sees evidence.
- Disadvantages: weights require periodic calibration.

## Consequences and risks

Store features, scores, decisions, merge history, and offline fixture results; auto-actions require conservative thresholds.

## Trigger to revisit

Consider ML/AI only after a benchmarked quality gap and sufficient labeled evaluations exist.

## Migration strategy

Run a new scorer in shadow mode, compare against recorded decisions, then enable with a rollback switch and retained explanations.
