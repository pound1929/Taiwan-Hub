# Observability

## Signals

Every API and crawler log is structured JSON with `timestamp`, `level`, `service`, `environment`, `request_id`, `crawler_run_id`, `source_id`, `route`, `status`, `duration_ms`, and stable `error_code` when applicable. Logs also include bounded operation/attempt/item counts; they never include credentials, cookies, authorization headers, CSRF tokens, raw bodies, email, preference contents, or full IP addresses. Request IDs propagate web → API and crawler → API; crawler run IDs link every source operation and ingestion result.

MVP metrics use application counters/gauges and provider logs/export where available: request count/latency/5xx, auth success/failure, rate-limit/CSRF failures, ingestion received/rejected/review-required, crawler run state/duration/checkpoint, source last successful observation, event staleness, provider call/error/quota estimates, DB connection failures, and backup/restore result. A minimal endpoint may expose aggregate metrics only to a protected internal network; it is never public.

## Alerts and operating thresholds

| Signal | Threshold | Action |
| --- | --- | --- |
| API availability | readiness fails twice in 10 minutes or 5xx >2% for 15 minutes | investigate deploy/provider, roll back if correlated |
| Source freshness | expected run missed, or no successful observation for twice its schedule | inspect run/checkpoint, pause source if unsafe, re-run after fix |
| Ingestion quality | rejected + review-required >20% of a run, or sudden 3× baseline | quarantine parser version; inspect fixtures/raw evidence |
| Authentication | 401/CSRF failures >5× 7-day hourly baseline | check IdP/config/attack signal; do not weaken validation |
| Provider quota | 80% monthly budget or repeated quota errors | throttle/cache, suspend nonessential enrichment, notify owner |
| Backup | scheduled backup/restore validation fails | open incident; repair before next risky migration |

Free-tier provider dashboards and retained structured logs are sufficient initially. Alerts may be a scheduled GitHub workflow/email or provider notification, but every alert has a named operational owner and runbook link. Review baselines monthly and after adding a source; no alert sends raw content or secrets.
