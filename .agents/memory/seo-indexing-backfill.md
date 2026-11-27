---
name: SEO indexing backfill (200/day catalog)
description: How the full-catalog Google Indexing API backfill is automated within the free 200/day quota, and why it runs as a Scheduled Deployment not an in-app cron.
---

The whole URL catalog (~1088 URLs across 5 child sitemaps) is pushed to the Google Indexing API at the free-tier limit of 200/day via a standalone stateful script, then maintained.

**Why a standalone script + Scheduled Deployment (not in-app cron):**
- The in-app indexing scheduler (`server/indexing-scheduler.ts` → `startIndexingScheduler()`) is **deliberately commented out** in `server/index.ts`. Do NOT resurrect it.
- The web app deploys as **autoscale** (scales to zero) per `.replit`, so in-app `setInterval` crons are unreliable — they don't fire when there's no traffic.
- The correct Replit primitive for a daily job is a **Scheduled Deployment** (separate from the main autoscale deployment). It can't be created via `deployConfig` (that would overwrite the live web app's `[deployment]` block) — the user must create it in the Publishing UI: type=Scheduled, command `npx tsx scripts/index-next-batch.ts`, daily.

**How the engine works** (`scripts/index-next-batch.ts`, state in `google_index_submissions` table — url PK, lastSubmittedAt, submitCount):
- Gathers the live universe by parsing `<loc>` from the 5 child sitemaps.
- Submits never-submitted URLs first (sitemap order), then recycles the oldest submissions older than `GOOGLE_RECYCLE_DAYS` (default 30) to keep the index fresh once caught up.
- **Marks a URL only on success** → a quota/429 failure loses no progress; it's just retried tomorrow (self-correcting).
- **Stops early** the moment Google returns `RESOURCE_EXHAUSTED` / `RATE_LIMIT_EXCEEDED`.
- Reinforces the same batch through IndexNow (free, no quota).
- Tunables: `GOOGLE_DAILY_BATCH` (default 200), `GOOGLE_RECYCLE_DAYS` (default 30).

**How to apply:** run `npx tsx scripts/index-next-batch.ts` manually any day to advance; it's idempotent and quota-safe. Full catalog takes ~6 daily runs from empty.

**Gotcha:** `npm run db:push` hits drizzle-kit's create-vs-rename prompt which needs a TTY — `--force` does NOT bypass it (only auto-confirms data-loss). For a brand-new additive table, creating it with raw SQL matching the Drizzle definition exactly is fine; `push` is a stateless diff so it then sees no drift.
