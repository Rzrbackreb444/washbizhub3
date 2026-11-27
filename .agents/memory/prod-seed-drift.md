---
name: Prod content drift via dev-only SQL
description: Why content edited directly in the dev DB 404s in production, and the safe pattern to ship it.
---

# Prod content drift via dev-only SQL

Dev and production run on SEPARATE databases. Production is read-only to the
agent; prod rows are created ONLY by boot seeders in `server/index.ts`. So any
row/content created by a one-off SQL `UPDATE`/`INSERT` against the dev DB exists
in dev only and 404s in prod (and is absent from the prod sitemap).

**Rule:** to make content live in prod, it must (1) live in a seed file as real
source, and (2) be seeded by a function that is wired into the boot block AND is
boot-safe.

**Boot-safe seeder checklist** (mirror `seedToolBlogs` / `seedPillarSeoBlogs`):
- INSERT-ONLY: preload existing slugs, skip them — never upsert/overwrite (would
  clobber manual prod edits and the ~982 existing posts).
- NO external API calls at boot (no DALL-E/LLM image gen). Use static asset maps
  (e.g. slug→`/blog-images/*-hero.png`, shipped via Vite `client/public`→`dist`).
- Wire into the boot seeder sequence in `server/index.ts` with the non-fatal
  `.catch()` pattern the other seeders use.
- Seeded rows need `published: true` + `status: 'published'` to enter sitemap-blog.

**Why:** boot seeders run on every deploy/instance; an upsert or a per-boot
external API call turns a harmless re-seed into data loss or quota/cost burn.

**After shipping:** the user must RE-PUBLISH — the new seeder only runs in prod
on deploy. First prod run logs `Inserted N, skipped 0`; dev logs `Inserted 0,
skipped N`.

**Gotchas:**
- executeSql double-escapes backslashes in both params and `E'\\n'`. To match a
  literal `\n` build the needle in SQL with `chr(92)||'n'`; for a real newline
  replacement use `chr(10)`, NOT `E'\n'` (which arrives as literal backslash-n).
- Product-blog slugs are not the intuitive guesses — query the DB / grep the seed
  file for the real slug before smoke-testing (e.g. the deal-simulator slug is
  `laundromat-deal-simulator-underwriting-guide`).
