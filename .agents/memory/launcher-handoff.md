---
name: Probe launcher socket handoff
description: Prod cold-start probes are answered by a tiny launcher that opens :5000 in ms, then hands the socket to the app bundle.
---
Production runs `node dist/launcher.js` (not dist/index.js). The launcher (server/launcher.ts, built unbundled, node:http only) opens :5000 within ~10ms, answers /, /healthz, /__health, then dynamic-imports the ~9s app bundle, which adopts the same socket via `globalThis.__launcherHandoff` (no EADDRINUSE).

**Why:** dist/index.js has ~7-9s of module-graph evaluation before its early-listen ran, so uptime monitors logged fake outages on every scale-from-zero.

**How to apply:** never point the deployment run command back at dist/index.js; keep the second esbuild step for launcher.ts in the build script; dev (tsx) has no launcher and uses the original createServer path. Launcher probe semantics must stay in sync with the app's probe short-circuit (non-text/html GET / → 200 "ok").
