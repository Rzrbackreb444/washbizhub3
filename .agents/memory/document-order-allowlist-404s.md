---
name: Allowlist-pruned page 404 enforcement
description: Programmatic pages gated by live-* allowlists must return real 404s to GSC, not 200-but-noindex.
---

`server/seo/live-error-code-slugs.ts` and `server/seo/live-laundromat-zips.ts` gate which programmatic pages get indexed. The page renders for any slug (noindex + canonical when off-allowlist) but `server/vite-wrapper.ts::getHttpStatus` still resolves them as 200. GSC reads that as "Indexed not in sitemap" and complains.

**Why:** noindex tells crawlers not to add to the index, but does not tell them the URL is gone. A real 404 cleans up the index over time and stops GSC from flagging.

**How to apply:** in `getHttpStatus`, before the generic "valid first segment → 200" branch, check the two allowlist patterns:

- `/error-codes/<brand>/<slug>` — if slug not in `LIVE_ERROR_CODE_SLUGS`, return 404.
- `/laundromats/<state>/<zip>` — if `${state}/${zip}` not in `LIVE_LAUNDROMAT_ZIPS`, return 404.

Keep the brand hubs (`/error-codes/<brand>`) and state hubs (`/laundromats-for-sale/<state>`) returning 200 — those are the canonical destinations the canonical tags already point to.
