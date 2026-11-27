---
name: Workflow restart rg failure
description: Platform-side ripgrep error blocks all workflow restarts; how to keep the app alive meanwhile
---
Workflow restarts can fail platform-side with "Ripgrep exited with code 2" complaining about already-deleted `.local/skills/.tmp-*` dirs. Deleting the dirs and retrying does NOT clear it — it's a stale platform cache, not a repo problem.

**Why:** the restart's file scanner runs before the workflow command, so the app never even starts; more restarts just reproduce it.

Also: a `setsid nohup` dev server does NOT survive after the launching ShellExec ends — verify everything (curl checks) inside the same command that starts it. And `pgrep -f "tsx server/index.ts"` / `kill $(pgrep -f ...)` matches your OWN shell's command line (the pattern is in it) — self-kill shows as exit -1. Check liveness via the port (`curl localhost:5000/healthz`), not process names.

**How to apply:** if 2 restarts fail with this exact error, stop retrying. Keep the app alive with `setsid nohup npm run dev </dev/null >/tmp/manual-app.log 2>&1 & disown`, wait for the "server ready" log marker, and verify with curl. Note: the manual process does NOT reliably survive across separate ShellExec calls — re-check port 5000 before any preview/screenshot and restart it if dead. Tell the user restarts are platform-blocked so they can escalate/reload the workspace.
