---
name: Deploy probe port — wrong externalPort=80 mapping
description: Autoscale probes the localPort mapped to externalPort 80; it must be the app's real port (5000), not Vite's HMR port (24678).
---

## The Rule

The `[[ports]]` entry in `.replit` with `externalPort = 80` is the port Autoscale's health-check probe targets. It must point to the port the production app actually listens on.

**Wrong (causes promote failure):**
```toml
[[ports]]
localPort = 24678   # Vite HMR — never opened in prod
externalPort = 80
```

**Correct:**
```toml
[[ports]]
localPort = 5000    # Where the Express app (via launcher) serves
externalPort = 80
```

## Why

Cloud Run / Autoscale sends `GET /` to the port mapped to `externalPort = 80`. If nothing opens that localPort (e.g., Vite's HMR port 24678 only exists in dev), the probe gets "connection refused" and the infrastructure logs:
- `healthcheck / returned status 500` (proxy represents the conn-refused as 500)
- `a port configuration was specified but the required port was never opened, expected port 24678`

The deployment then fails at the promote step even though the build succeeded.

## Secondary Defense

When Redis quota is exhausted at boot, session middleware can throw. Session middleware is registered AFTER the `GET /` probe short-circuit in `server/index.ts`, so normally it can't block the probe. As belt-and-suspenders, `req.path === '/'` was added to the session middleware bypass list alongside `/healthz` and `/__health`.

## How to Apply

Any time a new port is added to `.replit` that should receive external traffic, ensure `externalPort = 80` points to the app's actual serving port (currently 5000). The Vite HMR port (24678) must never be mapped to externalPort 80.
