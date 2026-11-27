---
name: full-project tsc is too slow to gate on
description: npm run check (tsc) on this repo routinely exceeds the tool timeout; use the dev-server boot + architect review as the practical type gate.
---

# Full-project `tsc` is too slow to use as a turn gate

Note: the script is `npm run check` (NOT `npm run typecheck`, which replit.md
references but does not exist in package.json).

`npm run check` (plain `tsc`, no incremental) on this codebase routinely runs
**>5 minutes** — it repeatedly blows past the 115s bash cap even when launched
detached and polled. The bottleneck is the very large `shared/schema.ts` plus the
whole server/client graph, not memory (plenty free).

**Practical verification stack instead of waiting on tsc:**
1. The dev server runs via `tsx`/esbuild — a clean restart that reaches
   `server ready on :5000` with no `error TS` / import errors confirms runtime +
   syntax validity of your edits.
2. Run the architect code review (`includeGitDiff: true`) for type-level reasoning
   on the diff.
3. If you must run tsc, launch it detached with `setsid ... < /dev/null &
   disown` writing to a log with an `EXIT=$?` sentinel, then poll for the
   sentinel across multiple turns — a plain `&` job gets KILLED when the bash
   tool returns.

**Gotcha:** `pkill -f "tsc"` / `pkill -f "db:push"` will also match (and kill)
your own bash invocation — the call returns exit 143 and the chained commands
never run. Use a more specific pattern or kill by PID.
