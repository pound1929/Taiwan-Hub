# ADR 008: GitHub Actions crawler scheduling

## Context

MVP crawls have moderate cadence and need visible, replaceable scheduling without new infrastructure.

## Options considered

| Option | Assessment |
|---|---|
| GitHub Actions schedule | Low-cost, observable, replaceable |
| API cron loop | Couples scheduling to availability |
| VPS/cloud jobs | More control with more operations |

## Decision

Use GitHub Actions to start crawler runs initially.

## Advantages and disadvantages

- Advantages: history, manual dispatch, simple secrets storage.
- Disadvantages: scheduler timing and runtime quotas are external constraints.

## Consequences and risks

Runs are idempotent, checkpointed, and independently deployable from API/web delivery.

## Trigger to revisit

Move when missed schedules, quota, duration, or concurrency has a documented reliability impact.

## Migration strategy

Reuse the crawler command and environment contract in a cloud job or VPS cron; preserve run records.
