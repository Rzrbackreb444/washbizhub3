---
name: Upstash quota guard
description: Pattern for surviving Upstash "max requests limit exceeded" without an upgrade — single process-lifetime flag consulted by every Redis consumer.
---

When Upstash returns `ERR max requests limit exceeded. Limit: N, Usage: M` every subsequent Redis call against that URL fails the same way until the cap resets (monthly on the free tier). Once we see that error once, further connection attempts only burn more failed-request budget and spam the log.

**Rule:** the process must trip a single quota-blocked flag the first time this error appears, and EVERY Redis consumer must consult it before opening its own connection. The flag lives in `server/redis-connection.ts` and is exported as `isRedisQuotaBlocked()`. There is also an env opt-out (`DISABLE_REDIS=1`) for manual lockdown.

**Why:** WashBizHub has three independent Redis clients — the primary `redis` client (rate limiter), a second `redis` client in `cleanbi-cache-layer.ts`, and an `ioredis` connection inside BullMQ (`cart-abandonment-queue.ts`). Without a shared guard, each one independently retries, each one spams its own quota warning, and the BullMQ worker keeps polling forever. With the guard, the first quota error trips the flag; the second client sees `quotaBlocked=true` during init and never opens a connection; the BullMQ worker bails out of `startCartAbandonmentWorker` before even calling `getConnection()`.

**How to apply:** any new Redis consumer must:
1. Check `process.env.DISABLE_REDIS` and short-circuit to in-memory mode if set.
2. `await import('./redis-connection').then(m => m.isRedisQuotaBlocked())` and short-circuit if true.
3. On its OWN client's 'error' event, regex-match `/max requests limit exceeded/i`; on match, set its local flag, disconnect, and null the client (warn once, not per error).
4. Set `reconnectStrategy: () => false` (or equivalent) so the underlying client doesn't loop on its own.

All app features that use Redis MUST have an in-memory fallback path so the quota-blocked state degrades gracefully rather than 500-ing. The one feature that loses functionality entirely under quota lockdown is cart-abandonment emails (BullMQ has no in-memory mode); long-term plan is to migrate it to a Postgres-backed delayed-jobs table so we stop renting Redis cycles for a workload that doesn't need sub-second latency.
