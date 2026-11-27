---
name: Validation runs need self-booting servers
description: Server-dependent validation checks must own the app lifecycle safely and gate readiness on real JSON API responses.
---
Validation/CI checks that hit the app on :5000 cannot assume a workflow has the server running.

**Why:** validation runs start with no workflows up, and GET / can answer mid-boot with non-JSON banner text while API routes are still registering — so both "server absent" and "server half-booted" produce false failures.

**How to apply:** a server-dependent validation should reuse an already-bound :5000 (never start a second server or kill one it didn't start), boot its own only when the port is free, gate readiness on the API endpoint under test returning a JSON body (starts with `{`), allow minutes for boot, and tear down only the process it started. Never add a validation workflow to the `Project` parallel run group — it must stay validation-only or it races the app workflow for the port.
