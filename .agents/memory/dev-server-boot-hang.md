---
name: Dev server boot event-loop hang
description: Why API curls return 000 / hang for ~10-15s right after a Start application restart, and how to smoke-test reliably.
---

After restarting the `Start application` workflow, the Node/Express dev server
blocks its event loop for ~10-15s doing synchronous boot work (migrations,
tenant/listing seeding, search-index build). During that window **API requests
hang and curl returns `000` / times out**, even for trivial routes like
`/api/status`. SSR page GETs may still return 200 sooner, which is misleading.

**Why:** this looks like a code bug (route hangs) but is just boot-time CPU
blocking — the same request returns the correct status (200/401/etc) once boot
finishes.

**How to apply:** after a restart, `sleep ~12` before smoke-testing API
endpoints, or retry once on `000`. Don't conclude a new route is broken from a
single post-restart `000`.

**Redis-quota amplifier (seen 2026-05):** when Upstash hits its monthly cap,
the boot hang can stretch to 60-90s+ and `000` recurs *intermittently* well
after boot. The reconnect storm (`Redis reconnecting in Nms (attempt x/5)` →
`Redis quota exhausted … disabling Redis for the rest of this process`) blocks
the event loop in bursts until Redis self-disables and falls back to in-memory.
Confirm via `refresh_all_logs` (live logs, not stale `/tmp/logs` snapshots): if
you see the quota message and a successful request line (e.g. `GET /api/... 200`)
the server IS healthy — keep retrying curls, they'll succeed between bursts.
`/api/status` may keep returning `000` because its own Redis health-check times
out; test a plain DB route instead. Cap resets at the start of the next month.
