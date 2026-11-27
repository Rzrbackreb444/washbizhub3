---
name: BullMQ ioredis offline-queue hangs
description: Why awaiting an ioredis command can hang forever when the BullMQ connection is dead, and the safe alternative to a pre-flight probe.
---

BullMQ requires `maxRetriesPerRequest: null` on its `ioredis` connection. That option also disables ioredis's per-command rejection on connection errors — when the socket can't reach Redis (or every command fails, e.g. Upstash quota exhausted), commands queue in ioredis's offline buffer **forever** instead of rejecting.

So a pre-flight probe like:

```ts
await conn.ping(); // hangs forever when the broker is unreachable + maxRetriesPerRequest: null
```

deadlocks the awaiting code path. In our app this manifested as boot stopping at `📦 CLEANBI cache: Redis quota blocked` — `await startCartAbandonmentWorker()` never returned because its pre-flight PING was queued indefinitely.

**Rule:** never await an ioredis command on a BullMQ connection as a health probe. Decide whether to start the worker from an EXTERNAL signal (e.g. the `isRedisQuotaBlocked()` flag in `server/redis-connection.ts`, or a previous client's connection state) BEFORE you even build the BullMQ connection.

**Why:** the offline queue + `maxRetriesPerRequest: null` is a hard requirement from BullMQ (lifting it breaks job processing). Adding a custom `Promise.race` timeout works but is fragile and leaves an orphan command queued in ioredis memory.

**How to apply:** when adding a new BullMQ queue/worker, gate `startXxxWorker()` on the global quota guard first, then call `getConnection()`. Do not probe. If you need a richer health check, build it on the primary `redis` (node-redis) client which DOES reject promptly.
