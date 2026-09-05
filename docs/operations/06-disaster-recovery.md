# Disaster recovery

## Objectives and backups

MVP targets an RPO of 24 hours and an RTO of 8 hours for canonical PostgreSQL data. These are operational targets, not provider guarantees. Back up PostgreSQL daily with provider backups plus an encrypted export/snapshot retained in a separately access-controlled location when the selected plan permits it. Retain at least 7 daily and 4 weekly restore points. Preserve migration versions, deployment artifact digests, source configuration, and sanitized crawler run metadata alongside data recovery evidence; do not rely on raw payload retention as a backup.

The recovery owner verifies that backups exist daily and performs a full isolated restore quarterly and before any destructive migration or host migration. Evidence records date, backup ID, restore target, migration version, elapsed time, row-count/integrity checks, application readiness, and cleanup. A failed restore is a high-priority operational incident.

## Runbooks

| Scenario | First action | Recovery and verification |
| --- | --- | --- |
| Bad web/API release | stop promotion, roll back artifact/image | verify readiness, public browse, authenticated mutation, and error baseline |
| Failed/risky migration | halt deploy; use tested rollback only when safe | otherwise forward-fix from backup/compatible schema; verify data/constraints and audit trail |
| Database loss/corruption | put writes in maintenance mode; preserve incident evidence | restore latest verified point, apply migrations, reconcile durable ingestion batches, validate counts and sample provenance |
| Crawler credential/source compromise | revoke key and pause source | rotate credential, inspect run/audit metadata, re-enable with one validated run |
| Provider outage/quota | degrade optional dependency; maintain cached/public state | follow provider status, retry with bounded backoff, alert owner; no unbounded retries |
| Accidental event merge/edit | use merge history/audit evidence | execute authorized reversible correction transaction; verify redirects, occurrences, provenance |

Recovery communications state impact, timestamp, owner, actions, and next update without disclosing secrets or personal data. After any RTO/RPO breach, perform a blameless review, update this runbook/thresholds, and schedule a restore or failover rehearsal. VPS migration is not approved until a restore test meets the same objectives.
