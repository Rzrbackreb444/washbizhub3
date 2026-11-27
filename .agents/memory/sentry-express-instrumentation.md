---
name: Sentry express auto-instrumentation
description: Why "[Sentry] express is not instrumented" warning is left in the boot log and what NOT to try.
---

The "[Sentry] express is not instrumented. Please make sure to initialize Sentry in a separate file that you `--import` when running node" warning is informational from `@sentry/node` v10.

**Rule:** Leave it. Do not try to silence it with `skipOpenTelemetrySetup: true` in `Sentry.init()`.

**Why:** The only proper fix is launching node with `--import ./instrument.mjs` per Sentry's ESM docs, which requires editing the `dev` / `start` scripts in `package.json`. That file is locked by the Replit fullstack-js template (`<forbidden_changes>`). The `skipOpenTelemetrySetup: true` workaround was tried and it broke `@sentry/node` v10 startup entirely — the server hung on import and the workflow failed with `DIDNT_OPEN_A_PORT`. Reverted.

**How to apply:** If the user authorizes editing `package.json`, swap the dev script to `tsx --import ./instrument.mjs server/index.ts`, move the `Sentry.init()` call into `instrument.mjs`, and remove the explanatory comment in `server/sentry.ts`. Until then, error capture still works (we call `setupExpressErrorHandler(app)` manually in `server/index.ts`); only auto-traced performance spans are lost, and `tracesSampleRate` is only 0.05 so the loss is small.
