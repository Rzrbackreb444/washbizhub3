---
name: db:push blocked by pre-existing drift
description: When db:push hits the interactive rename-resolver on unrelated drift, apply additive column changes directly instead.
---

# db:push blocked by pre-existing schema drift

`npm run db:push --force` on this repo drops into Drizzle's **interactive
rename-resolver** (e.g. "Is `achievements` created or renamed from
`sent_lifecycle_emails`?"). This is PRE-EXISTING drift between `shared/schema.ts`
and the live DB, unrelated to most feature work. The prompt needs a TTY, so it
errors in the agent shell — and blindly piping `Enter` could accept a destructive
rename that DROPS a table with data.

**Rule:** For purely *additive* column work, do NOT run a whole-schema db:push.
Apply the columns directly and idempotently with psql (it's installed at a Nix
path; `which psql`):

```
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -c \
  "ALTER TABLE <t> ADD COLUMN IF NOT EXISTS <col> <type> ...;"
```

Keep `shared/schema.ts` as the source of truth and make the Drizzle definitions
match exactly what you ALTER in (type / nullability / default), so a future clean
db:push is a no-op for these columns.

**Why:** db:push is interactive here and the global drift makes a full push unsafe.
**How to apply:** additive ALTERs only; never use this to drop/rename. The real
drift fix (resolving the achievements/sent_lifecycle_emails rename) is a separate
deliberate task, not something to auto-accept mid-feature.
