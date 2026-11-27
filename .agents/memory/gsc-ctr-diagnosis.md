---
name: GSC CTR offender diagnosis
description: How to find and fix pages bleeding clicks — the pos-vs-CTR gap method using the GSC API.
---

When sitewide CTR is tanking, do NOT guess. Pull GSC and find the pages where actual CTR is <50% of the expected CTR for their average position, weighted by missed clicks.

**Why:** A page at pos 6 with 3000 impressions and 0 clicks is bleeding ~120 clicks/quarter. A page at pos 30 with 100 impressions and 0 clicks is bleeding nothing. Sort offenders by `expected_clicks − actual_clicks`, not by raw CTR.

**How to apply:**
1. Run `npx tsx scripts/gsc-ctr-offenders.ts` (uses `GOOGLE_SERVICE_ACCOUNT_JSON`, scope webmasters.readonly). Outputs ranked offender list to stdout + `/tmp/gsc-ctr-offenders.json`.
2. For each top offender, run `scripts/gsc-page-queries.ts` to see which queries the page actually appears for. The query intent tells you what the title should say.
3. Look for the four common offender patterns:
   - **AI Overview eats the click** — money queries (cost, multiples, checklist, how-to). Fix: lead the title with a specific number/dollar that the AI summary won't have.
   - **Year mismatch** — top query says "2025 2026" but title says only "2026". Fix: use the range "2025-2026" in title.
   - **Brand query on wrong page** — "washbizhub" lands on a blog post. Not a title fix; needs internal-link / canonical pruning.
   - **Generic "Complete Guide" framing** — vs working pages that exact-match the query verbatim (e.g. "speed queen vs dexter" → 5.6% CTR at pos 6). Fix: rewrite title to mirror the top GSC query for the page.

CTR baseline curve used (sistrix/AWR average): pos1=32%, pos2=16%, pos3=10%, pos4=7%, pos5=5.4%, pos6=4.3%, pos7=3.3%, pos8=2.7%, pos9=2.2%, pos10=1.9%, pos11-20=1.2%, pos20+=0.5%.

**June 2026 snapshot + key lesson:** sitewide was 279 clicks / 37,018 impr (0.75% CTR) at avg pos 9.78. The top offenders were already-well-optimized blog "guide" pages (dollar-amount + stat-hook titles) ranking pos 3–8 with literally 0 clicks on thousands of impressions. **When titles are already good and CTR is still ~0 at a decent position, it is NOT a title problem — it is AI Overview zero-click.** Do NOT rewrite good titles (wasted effort, can hurt). The two real causes: (1) AI Overview answers informational queries inline and logs the page as an impression without a click; (2) avg pos ~10 = most content sits at page-2/bottom-page-1 where CTR is near zero regardless. Real levers in the AI-Overview era: pivot keyword/content targeting toward transactional/tool/local/comparison queries that survive AI Overview (calculators, "for sale [city]", brand terms), lift page-2 pages onto page-1-top via internal links/authority, and funnel the residual informational clicks hard to the free tool above the fold. Note: **FAQPage rich results are deprecated for non-gov/health sites (since 2023)** — FAQ schema still aids AEO/AI-Overview comprehension but is NOT a SERP click lever, so don't sell it as one.

Google's Indexing API is NOT dead — it accepts any URL (HTTP 200) and enforces a hard free-tier quota of 200 publish requests/day/project (over → `RESOURCE_EXHAUSTED` / `RATE_LIMIT_EXCEEDED`). But for non-JobPosting/BroadcastEvent URLs a 200 is only a crawl HINT, not a guarantee. So treat it as a free bonus nudge, not a lever. Sitemap-ping endpoints ARE dead: `google.com/ping?sitemap=...` 404 (deprecated June 2023), `bing.com/ping` 410. Real levers: sitemaps submitted via GSC API + IndexNow (free, no quota, Bing/Yandex/DDG) + organic re-crawl (title changes recrawled 1-7d). See [SEO indexing backfill](seo-indexing-backfill.md) for the 200/day catalog automation.

**Three-phase rewrite pattern** (when more than ~10 pages and using an LLM): split into Phase A (pull GSC + DB, cheap, write to `/tmp/ctr-phase-a.json`), Phase B (LLM rewrites, expensive, write to `/tmp/ctr-phase-b.json`), Phase C (apply, may need `--slice=0-N` to fit Replit's 120s bash-tool timeout). Phase C should have per-row retry on ECONNRESET — Neon drops mid-loop occasionally. Adding `await new Promise(r=>setTimeout(r,150))` between rows materially reduces the drop rate. The split also means an LLM failure or DB hiccup doesn't waste the expensive Phase B output.

**OpenAI `json_object` response_format echoes char-counts**: gpt-4o sometimes appends ` (50)` or ` (55)` to title fields when the system prompt mentions a hard character limit. Sanitize trailing `\s*\(\d{1,3}\)\s*$` before applying. Years like `(2026)` are 4 digits so they survive the regex.

**OPENAI_API_KEY works, ANTHROPIC_API_KEY does not** in this repl (May 2026). Default to OpenAI or Gemini for batch copy work; don't waste time on Anthropic without checking the key first.
