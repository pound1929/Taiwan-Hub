# Cost model and quotas

The MVP starts with Cloudflare, Render, Supabase, and GitHub Actions free tiers where available; their pricing and limits can change and must be rechecked before launch and monthly thereafter. The first likely paid constraints are PostgreSQL/storage/backups, always-on API capacity, Google Places/geocoding calls, and crawler/Actions minutes. CWA use is monitored for policy/quota changes even if currently no-cost.

| Area | MVP guardrail | Budget / trigger | Response |
| --- | --- | --- | --- |
| PostgreSQL/raw storage | 30-day successful, 90-day failure/review raw retention; payload caps | alert at 70% and 85% of provider quota | expire eligible raw payloads; upgrade/move only with backup verified |
| API hosting | stateless, low client JS, public cache | readiness/latency or provider usage reaches 80% sustained for 7 days | tune/cache; price managed/VPS option |
| Google calls | venue aliases/place cache; no client server key | 80% monthly configured call/spend cap | stop nonessential enrichments; use existing aliases/manual resolution |
| Crawler minutes | at most three sources, per-source rate/concurrency caps | 80% included minutes or two overage forecasts | reduce schedule, optimize HTTP-first adapters, move command to VPS job |
| Logs/backups | bounded retention and redaction | 80% free storage or restore cost exceeds budget | archive aggregates, keep recovery evidence |

An operations owner sets actual monthly TWD caps before production because provider prices/allowances are not architecture constants. The API rejects/enqueues no unbounded paid work: batch sizes, source schedules, geocoding attempts, raw sizes, and provider retries are configured ceilings. A provider quota breach degrades optional map/weather enrichment and preserves browsing/ingestion evidence rather than silently spending above budget.

When stable demand or quotas justify it, retain Cloudflare at the edge and move containerized Go/crawler processes to a low-cost VPS with standard PostgreSQL (managed or isolated self-hosted). Compare total hosting, backup, egress, on-call time, and migration risk—not only sticker price—before moving. Provider adapters and standard PostgreSQL keep that transition reversible.
