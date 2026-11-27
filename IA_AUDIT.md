# Information Architecture Audit — WashBizHub

**Date:** May 4, 2026  
**Scope:** Frontend route registry only (`client/src/App.tsx`).  
**Total registered routes:** 495 unique paths, 509 `<Route>` declarations.  
**This audit is NON-DESTRUCTIVE** — recommendations only. Nothing has been deleted.

---

## TL;DR

The platform has accumulated route sprawl typical of a 12-month-old SaaS that bolted on features without periodic consolidation. The 495 routes break into roughly:

- **~80 high-value, actively-used pages** (homepage, /sitescore, /cleanbi-explorer, /pricing, /jobs, /customers, /buy, /sell, /funding, /service-guy, /machine-scanner, /my-laundromat, dashboards, blog templates, etc.)
- **~120 long-tail SEO/AEO/programmatic pages** (`/blog/:id`, `/cleanbi/:state/:city`, `/sitescore/example/:slug`, `/funding/:partner`, `/calc/:slug`, `/vault/:slug`, equipment guides, courses/lessons) — these are intentional and should stay.
- **~180 admin / internal / dashboard routes** (23 under `/admin/*` plus distributor, vendor, broker, buyer, tech dashboards) — lots of duplication but mostly authenticated, low cost to keep.
- **~115 routes that are duplicates, orphans, A/B variants, or near-dead** — the actual cleanup target.

Recommended action: **kill or merge ~50 routes**, **rename ~20 for clarity**, **verify ~45 are still linked anywhere**. No more than 1 file delete per route to keep the change reviewable.

---

## CATEGORY 1 — Confirmed duplicates (kill one, redirect)

These pairs serve the same intent. Pick one, redirect the other.

| Keep | Kill / 301 → Keep | Reason |
|---|---|---|
| `/about` | `/about-us` | identical pages |
| `/contact` | `/contact-sales` | sales contact is just contact with intent param |
| `/terms` | `/terms-of-service` | one wins |
| `/privacy` | `/privacy-policy` | one wins |
| `/admin/login` | `/admin-login` | pick one canonical admin-login URL |
| `/admin` | `/admin/dashboard` | pick one entrypoint |
| `/help` | `/help-center` | one wins |
| `/buy` | `/buy-laundromat` + `/buy-coin-laundry` | three flavors of the same page |
| `/calculators` | `/calculators-suite` + `/calculators/builder` + `/calculator-builder` + `/calculator-marketplace` | five overlapping landing pages |
| `/valuation` | `/valuation-calculator` + `/laundromat-valuation` + `/laundromat-valuation-tool` + `/calculators/valuation` + `/potential-value-calculator` | six valuation entry points |
| `/roi-calculator` | `/roi-calculator-advanced` + `/roi-calculator-enhanced` + `/landing/roi-calculator` + `/laundromat-roi-calculator` | five ROI calculator pages |
| `/cleanbi-explorer` | `/cleanbi-auto` + `/cleanbi-map` (verify usage first) | likely earlier iterations |
| `/my-laundromat` | `/dashboard` + `/dashboard-home` + `/user-dashboard` (verify) | possibly all the same surface |
| `/community/jobs` | `/jobs` | same data, two URLs |
| `/community` | `/community/hub` | one wins |

**Estimated kills: ~25 routes.** Each needs a 301 redirect in `server/routes.ts` + nav-link cleanup.

---

## CATEGORY 2 — Calculator URL chaos (4 incompatible patterns)

This is the single worst sub-tree. Calculators currently live under:

1. `/{calc-name}-calculator` — `/break-even-calculator`, `/cac-calculator`, `/loan-calculator`, `/ltv-calculator`, `/tpd-calculator`, `/utility-calculator`, `/wdf-efficiency-calculator`, `/staffing-level-calculator`, `/labor-calculator`, `/downtime-cost-calculator`, `/laundromat-roi-calculator`, `/laundromat-startup-cost-calculator`, `/retool-calculator`
2. `/calc/:slug` — generic dynamic catch-all
3. `/calc/labor-cost` — hardcoded one (overlaps with `/labor-calculator`)
4. `/calculators/:specific` — `/calculators/valuation`, `/calculators/builder`

**Recommendation:** Standardize on `/calc/:slug` for all leaf calculators. Keep `/calculators` as the index. Redirect every `*-calculator` to `/calc/{slug}`. Delete `/calc/labor-cost` (covered by `/calc/:slug`). Audit which are actually distinct calculators vs. UI tabs of one underlying component — likely you can merge ~6 into a single `/calc/:slug` and reduce file count.

---

## CATEGORY 3 — CleanBI surface fragmentation (7 entry points)

Per `replit.md` the CLEANBI System is the core product. But the URLs don't reflect that:

```
/cleanbi               (?)
/cleanbi-auto          (?)
/cleanbi-explorer      (premium, the canonical UI)
/cleanbi-map           (?)
/cleanbi-market-report (?)
/cleanbi-methodology   (educational/SEO)
/cleanbi-reports       (?)
/cleanbi/:state/:city  (programmatic SEO — keep)
/widget/cleanbi        (embeddable — keep)
```

**Recommendation:**
- Confirm intent of each via traffic data + linking audit
- Likely keep: `/cleanbi-explorer` (app), `/cleanbi-methodology` (SEO), `/cleanbi/:state/:city` (programmatic), `/widget/cleanbi` (API)
- Merge or kill: `/cleanbi`, `/cleanbi-auto`, `/cleanbi-map`, `/cleanbi-market-report`, `/cleanbi-reports`
- Most users hit `/sitescore` now (the new horizontal product) anyway — shrinking CleanBI URLs simplifies the funnel.

---

## CATEGORY 4 — AI / Content / Studio sprawl (likely internal/admin tools)

```
/ai-blogging /ai-book-suite /ai-command-center /ai-consultant
/ai-consultation /ai-consultation-council /ai-content-studio
/ai-council /ai-media-studio
/content-command-center /content-editor /content-empire
/book /book-ad-preview /book-studio
```

- **Recommendation:** Move all of these under `/admin/ai/*` and `/admin/content/*`. Public-facing AI features should use clear noun-based URLs (`/consult`, `/courses`). The current names suggest internal tools that leaked into the public route table.
- Many appear to be A/B variants of the same workflow (`/ai-consultation` vs `/ai-consultation-council` vs `/ai-council`).

**Estimated consolidation: 13 → 4 routes.**

---

## CATEGORY 5 — Equipment surface (verify all are linked)

```
/equipment /equipment-appraiser /equipment-builder /equipment-configurator
/equipment-diagnostics /equipment-financing /equipment-for-sale
/equipment-funding /equipment-guides /equipment-help /equipment-marketplace
/equipment-matcher /equipment-mix-optimizer /equipment-wizard
/equipment/blog /equipment/blog/:slug /equipment/compare/:slug /equipment/:id
/machine-scanner /commercial-washer-appraiser
```

- `/equipment-financing` and `/equipment-funding` appear identical — keep one.
- `/equipment-appraiser` and `/commercial-washer-appraiser` likely the same product — consolidate.
- Per `replit.md`, "Parts & Service routes to AAdvantage affiliate link (not internal superstore)". Verify that's true and any old internal equipment-funnel routes are removed from nav.
- `/machine-scanner` is the canonical Equipment Vault per `replit.md` — keep.

---

## CATEGORY 6 — Funding partner pages (intentional, mostly keep)

24 funding routes including 8 partner-specific pages (`/funding/rok-financial`, `/funding/south-end-capital`, `/funding/david-allen-capital`, etc.).

Per `replit.md`: *"Old individual partner pages (ROK, South End, etc.) kept at their URLs for blog backlinks — NOT linked from navigation."* — so this is correct.

- **Action:** Audit `client/src/components/Header.tsx` to confirm partner pages aren't in the nav. Add `noindex` if not yet.
- Keep `/funding`, `/funding-hub`, `/funding-wizard`, `/funding-matcher`, `/funding-help` — but verify these aren't 5 versions of the same page.

---

## CATEGORY 7 — Multi-tenant role dashboards (audit, don't kill)

```
/admin/dashboard /broker-dashboard /buyer/dashboard /vendor-dashboard
/affiliate-dashboard /tech-dashboard /distributor-command-center
/competitor-dashboard /pos-command-center
```

Each role needs its own dashboard, fine. But:
- `/admin` vs `/admin/dashboard` — pick one
- `/dashboard` vs `/dashboard-home` vs `/user-dashboard` vs `/my-laundromat` — likely a 4-way duplicate
- Consider converting role dashboards to `/dashboard/:role` for consistency (low priority — not user-visible)

---

## CATEGORY 8 — Suspected orphans (verify before deciding)

These are routes I see registered but cannot trace any nav link to from the major hubs. Before killing, run:

```bash
rg -n "/aadvantage-equipment\b|/affiliate-blogs\b|/all-features\b|/analysis-hub\b|..." client/src/
```

Suspected orphans (sample):
- `/aadvantage-equipment`, `/affiliate-blogs`, `/all-features`, `/analysis-hub`
- `/build-my-business`, `/business-builder`
- `/become-a-laundromat-broker`, `/broker-signup` (one is enough)
- `/consult` vs `/consultant-inquiry` vs `/consultation` vs `/consulting-help` vs `/consultation-landing`
- `/calculators-suite`, `/template-vault` (vs `/templates`)
- `/competitor-radar` vs `/competitor-intelligence` vs `/competitor-dashboard`

---

## CATEGORY 9 — Naming inconsistencies (rename, redirect)

| Current | Recommended | Why |
|---|---|---|
| `/why-washbizhub` | `/why` | shorter, brand obvious from context |
| `/laundromat-valuation-tool` | `/calc/valuation` | match standard |
| `/customer-churn-predictor` | `/tools/churn-predictor` | group tools |
| `/utility-bill-auditor`, `/utility-bill-scanner`, `/utility-load-forecaster`, `/utility-rate-forecaster`, `/utility-calculator` | move under `/tools/utility/*` | they're all utility tools |
| `/wdf-efficiency-calculator`, `/wdf-margin-master`, `/wdf-pricing-optimizer` | `/tools/wdf/*` | group by product line |
| `/delivery-route-optimizer` | `/tools/delivery-routes` | consistency |
| `/ad-builder` | `/tools/ad-builder` | tool, not feature |

---

## What I'm NOT recommending

- **Don't touch `/funding/:partner`** routes — kept for blog backlinks per `replit.md`.
- **Don't touch `/blog/:id`, `/blog/state/:state`, `/blog/tag/:tag`, `/cleanbi/:state/:city`, `/sitescore/example/:slug`** — programmatic SEO pages, indexed.
- **Don't touch role-specific dashboards** — auth-gated, not in public route count for SEO purposes.
- **Don't kill `/widget/cleanbi`** — it's the public embeddable API per `replit.md`.

---

## Recommended execution plan (NON-DESTRUCTIVE first)

1. **Week 1:** Add server-side 301 redirects for the Category 1 confirmed duplicates (~25 routes). No file deletions yet — just `server/routes.ts` redirect entries.
2. **Week 1:** Verify Category 8 orphans by greping for inbound links. Generate "really orphan" list.
3. **Week 2:** Kill verified orphans (delete files, route entries, sitemap entries).
4. **Week 2:** Standardize calculator URLs under `/calc/:slug`. Keep file count low.
5. **Week 3:** Consolidate CleanBI URLs (Category 3) — biggest user-facing win.
6. **Week 3:** Move AI/Content sprawl to `/admin/*` (Category 4).
7. **Ongoing:** Add a CI check — fail PRs that introduce >1 new top-level route without a corresponding sitemap entry + nav link.

**Expected outcome:** 495 → ~340 routes. Faster build, clearer sitemap, simpler SEO.
