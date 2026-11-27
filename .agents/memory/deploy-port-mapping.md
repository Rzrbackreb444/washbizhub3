---
name: Replit deploy probe port vs .replit externalPort 80
description: How Replit autoscale (cloud_run) picks the health-check port, and why this app's prod bind port is coupled to .replit's externalPort-80 mapping.
---

# Replit autoscale health-check port

**Replit autoscale/cloud_run probes the localPort that `.replit` maps to `externalPort 80`** — NOT the platform-injected `PORT` env var. The container's `PORT` is Cloud Run's default (e.g. 8080) and is the wrong target; binding to it makes the promote step fail with `expected port <X>, never opened` while the build phase itself succeeds.

**Evidence:** a known-good deploy bound the server to the exact localPort that `.replit` mapped to `externalPort 80` and passed; when a source restore left `.replit`'s `externalPort 80` pointing at a *different* localPort than the server's hardcoded prod port, the next deploy's build succeeded but promote/health-check timed out.

**Why this bites:** `.replit` `[[ports]]` mappings can silently drift (e.g. a Vite HMR port getting promoted to `externalPort 80`) and **the agent cannot edit `.replit` `[[ports]]` directly** — direct edits are rejected ("port mappings have their own tool"). There is no agent-facing tool to reassign `externalPort` either, so the only available lever is the server's prod bind port.

**It bit again (Aug 2026):** a config update re-pointed `externalPort 80` back to localPort 5000 while the prod code still hardcoded 24678 → publish failed with `connection refused` on the probe. Prod now binds 5000 (same as dev). Always re-check the mapping after any `.replit` change.

**How to apply:**
- When a deploy's build phase succeeds but promote/health-check fails, FIRST diff `.replit`'s `externalPort 80` localPort against the port the prod server binds. They must match.
- If they don't and you can't fix `.replit`, set the prod bind port in code to whatever localPort currently maps to `externalPort 80`.
- Dev intentionally hardcodes 5000 (the Replit dev shell can leak `PORT` from the HMR port-forward declaration, which breaks startup if honored).
- Do NOT "fix" this by honoring `process.env.PORT` in production — that reintroduces the 8080 mismatch.
