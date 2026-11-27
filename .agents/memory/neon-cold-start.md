---
name: Neon serverless cold-start drops first queries
description: Neon WS pool can fail the first 1-2 queries against a freshly-booted process; any boot-time sequential queries must retry and log .cause
---

# Neon serverless cold-start drops the first 1-2 queries

The Neon serverless WS pool can drop or time out the first 1-2 queries fired against a freshly-booted Node process. The third query usually succeeds because the WS connection has warmed up. Symptom in dev: individual `SELECT` takes 15-25s and may throw `Connection timeout` / `Failed query: ...` with no useful surface message.

**Why:** Past incident — seed-tenants logged "Error creating tenant WashBizHub / Stroke Recovery Academy" for the first two domains while the third (HawgWash) succeeded, even though all three rows existed and the schema matched. Root cause was cold-start WS pool, not data. Catch block was only logging `error.message`, hiding the real Neon/PG cause in `error.cause`.

**How to apply:**
- Any boot-time sequential DB query (seeders, ensureTable checks, warmup pings) must retry 2-3 times with small backoff (250ms × attempt) before treating the failure as real.
- Always log `error.cause` — DrizzleQueryError wraps the underlying PG / WS / timeout error there. Logging only `.message` is useless for debugging.
- Production is generally unaffected because connections stay warm under traffic; this bites dev restarts and post-deploy boots hardest.
- Do NOT add retries inside `db-storage.ts` methods themselves — keep them at the call site (seeder, migrator) where the cold-start window is bounded. Retrying every query forever just hides slow paths.
