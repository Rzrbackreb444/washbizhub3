---
name: Early listen for Autoscale startup probe
description: Why server.listen() must open the socket BEFORE slow route registration, or deploys fail at promote.
---

# Open the HTTP socket before heavy boot work

Replit Autoscale (cloud_run) promotes a deploy only after a startup probe gets a
2xx on the bound port within a ~35s budget. If `server.listen()` runs only AFTER
synchronous route registration / seeding, a cold 2-vCPU prod container can take
longer than the budget to open the port → deploy fails with
"expected port NNNNN, never opened" (NOT a build failure — `npm run build` is fine).

**Rule:** call `server.listen()` EARLY in boot, before `registerRoutes` and any
seeding/migrations. Register the probe endpoints (`GET /`, `/healthz`, `/__health`)
at module top so they answer the instant the socket is listening. Pass the
already-listening server into `registerRoutes(app, existingServer?)` so no second
server is created (avoids double-listen/EADDRINUSE).

**Why:** the failure is at PROMOTE/startup-probe, not build. The port opening late
is the whole problem; opening it first decouples probe-pass from boot duration.

**How to apply / guardrails:**
- A fail-open readiness gate (`app.use`) must serve a retryable 503 for non-probe
  paths until registration completes, so real traffic never hits unmounted routes
  (404s) during the promote window. A watchdog force-flips ready after ~90s so a
  bug can't trap the app in permanent 503.
- Fail FAST on boot errors before the gate flips: `server.on('error')` →
  `process.exit(1)` (bind failure can never pass probe), and the boot IIFE
  `.catch` must `process.exit(1)` while `!serverReady` (don't let the watchdog
  promote a half-initialized app). After ready, late errors are non-fatal.
- Prod binds the localPort that `.replit` maps to externalPort 80 (the probe
  target), NOT the injected `PORT` env. See deploy-port-mapping.md.

**Local-test gotcha:** you can't bind the prod port (24678) locally to verify —
the dev workflow's Vite HMR squats 24678, so a local prod run gets EADDRINUSE and
curls return 426 (Upgrade Required) from Vite's HMR socket. Verify ordering from
the dev boot log instead: `[BOOT] early listen on :5000` must appear ~80 route
registrations BEFORE `[BOOT] routes registered — server ready`, with seeding after.
