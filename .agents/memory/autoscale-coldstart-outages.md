---
name: Autoscale cold-start "outages"
description: Why uptime monitoring shows dozens of outages while the live site is healthy
---
Uptime monitor "outages" on the autoscale deployment are cold-start windows, not crashes: every scale-from-zero has ~9s where healthcheck `/` fails (npm→node→~7s module-graph load before early listen opens the socket). Warm site serves in ~150ms with zero error logs.

**Why:** the entire route graph is imported at module top of server/index.ts, so even "early listen" happens after ~7s of bundle evaluation. Low-traffic hours = many scale-to-zero cycles = many probed cold starts.

**How to apply:** don't hunt for prod errors when the monitor shows many short outages but the site curls fine. Levers: (1) deployment run changed to `node dist/index.js` (skips npm overhead — needs republish), (2) user can set min instances ≥ 1 in Publishing settings to eliminate cold starts, (3) real code fix would be a tiny pre-import listener that responds to probes before the heavy bundle loads.
