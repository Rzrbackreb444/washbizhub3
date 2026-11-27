---
name: Redis error log noise
description: How to log @redis/client v5 'error' events so quota exhaustion and transient errors don't look like crashes at boot.
---

When attaching a handler to `redisClient.on('error', ...)`, log `err.message`, never the full `err` object.

**Why:** `@redis/client` v5 errors include a deep "SimpleError" decoder stack trace. `console.error('Redis error:', err)` dumps the entire trace into the boot log and makes the app look broken when it's actually fine. We had this in `server/cleanbi-cache-layer.ts` and it produced ~20 lines of red text at every restart whenever Upstash had hit its monthly quota cap.

**How to apply:** Use this pattern in every Redis `on('error', ...)` handler:

```ts
redisClient.on('error', (err: Error) => {
  const msg = err?.message || String(err);
  if (/max requests limit exceeded/i.test(msg)) {
    console.warn('⚠️  Redis quota exhausted (Upstash monthly cap) — falling back to in-memory.');
  } else {
    console.error('❌ Redis error:', msg);
  }
  // app-specific fallback: flip useRedis = false here if applicable
});
```

Upstash's monthly 500K request cap is the common dev-mode trigger. Treating it as a `warn` (not `error`) keeps the boot log green and makes real Redis problems visible again. Active handlers live in `server/redis-connection.ts` and `server/cleanbi-cache-layer.ts` — keep them in sync.
