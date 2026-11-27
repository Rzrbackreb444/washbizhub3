# Architecture Notes — Gotchas (the ones that will burn you)

These are deep-context notes extracted from `replit.md` to keep the README scannable. Always read the relevant subsection before touching payment fulfillment, quota enforcement, the memo pipeline, or any SSR/programmatic-SEO surface.

## Gotchas (the ones that will burn you)

### Auth & admin
- All `/admin/*` routes use `requireAdmin` middleware (`server/services/unified-auth.ts`). Inline `if (!user?.isAdmin)` is deprecated — convert any new findings.
- `/api/single-analysis/report/:reportId` — returns full payload only when `report.userId === currentUserId`; anonymous/non-owner gets stub. Prevents UUID-guess enumeration.

### Stripe & purchases
- Tier writes ALWAYS via `updateUserSubscriptionState()` (`server/lib/update-subscription-state.ts`) — never write subscription fields directly.
- **Webhook idempotency:** `markEventProcessed(event.id)` in `server/index.ts` is called ONLY at end of outer try block. Transient handler failures must return 500 so Stripe retries. Do NOT move it back to the top.
- **Fulfillment helpers** (`server/fulfillment/sba-lender-pack.ts`, `cleanbi-addon.ts`) — race-safe via `UPDATE...WHERE status='pending' RETURNING`, return `firstFulfillment` flag so receipts/notifications fire once. Webhook branches in `server/index.ts` keyed off `metadata.product`. Verify-on-redirect endpoints in `server/routes.ts` (~484, ~684) still have duplicated inline logic — TODO refactor to call helpers.
- **CLEANBI addon cents catalog** is duplicated between `server/fulfillment/cleanbi-addon.ts` and `server/routes.ts:600` — keep in sync.
- **Anonymous purchase auto-claim:** `claimAnonymousReportPurchase()` in `server/report-purchase-routes.ts` — find-or-create user by email, atomic `UPDATE...WHERE userId IS NULL RETURNING`. Also runs on every `/api/credit-balance` fetch as safety net. **Gated on `user.emailVerified === true`** so bad actor can't sign up with someone else's email to steal anonymous purchases.
- **Admin Stripe reconcile:** `POST /api/admin/stripe-reconcile` — manual catch-net for stuck pending rows >1h old. Origin-header CSRF check on top of `requireAdmin`. Wired into admin Activity tab. No cron yet.
- **Stripe dispute alerts:** `charge.dispute.created` in `server/index.ts` logs + emails `ADMIN_ALERT_EMAIL || info@washbizhub.com`. Does NOT auto-revoke entitlements.
- **All-Activity admin feed** (`GET /api/admin/all-activity`): unified event stream, undercounts pageviews (real GA4 has those). Trust GA4 for traffic, this for revenue events.

### Free-tier quotas
- **Unified system:** `server/lib/quota.ts` — `enforceFreeQuota({feature, identifier, period, limit, uniqueKey?})` and `peekQuota(...)`. Identifiers MUST be `u:<userId>` or `ip:<hashIp(ip)>`. `hashIp()` is salted HMAC-SHA256 keyed on `SESSION_SECRET` — NOT plain SHA256.
- Race-safe via single `INSERT...ON CONFLICT DO UPDATE` — Drizzle `select→update` pattern is NOT race-safe.
- Score-letter pattern: `peekQuota` first, `enforceFreeQuota` only after analysis succeeds (failed runs don't burn slots).
- Used by: Hood Reports (weekly unique-ZIP, anon=1 / free=3 / Pro=∞), CLEANBI score-letter previews (monthly free=3), Service Guy (monthly 2 per user|session|IP, only cache misses burn).
- 429 responses include `{upgradeUrl, upgradeRequired:true, message}`. Frontend handles BOTH 429 AND in-band `data.upgradeRequired` (Service Guy daily Grok cap returns 200 with the flag).

### Acquisition Memo (`$249` / 5-per-mo Pro)
- 14-section investor-grade memo. Schema: `acquisition_memos` table. Generator: `server/acquisition-memo/generator.ts` (parallel CLEANBI + WalkScore + enrichment + 1 Gemini-2.5-flash call). PDF: `server/acquisition-memo/pdf-builder.ts` (Navy `#0A1628` / Gold `#C8A661`). Email: `server/email/acquisition-memo-ready.ts` (Resend with base64 PDF attachment). Routes: `server/routes/acquisition-memo.ts`.
- **Pricing constants:** `ACQUISITION_MEMO_PRICE_CENTS`, `_DOLLARS`, `_PRO_LIMIT_PER_MONTH` in `shared/subscription-tiers.ts` — no magic numbers anywhere.
- **Generic "CLEANBI Report Ready" email is suppressed** when `reportType === "acquisition_memo"` (dedicated memo email is the only delivery).
- **Generation-failure recovery:** generator catch block emails buyer + alerts admin so a charged customer never goes silent.
- **Post-purchase flow:** generator mints 24-byte hex `shareToken`. `/report-success` polls both `/api/report-checkout/verify` AND `/api/acquisition-memo/{slug}?t={token}` every 4-5s. Buyer email embeds `?t={token}` so anonymous Stripe buyers can open from inbox without signup.
- **Pro detection on landing page:** uses `useAuth`, calls `POST /api/acquisition-memo/generate` directly skipping Stripe. On 429 quota-exhausted (`err.status === 429`, NOT string match) falls through to Stripe with toast.
- **Memo viewer (`client/src/pages/acquisition-memo.tsx`):** zod-validated `memo.sections` BEFORE destructure (graceful PDF-fallback for legacy memos). Slide-deck UI with Scroll/Present modes (keyboard nav: ← → Space Esc Home End). `RefineFinancialModel` recomputes NOI/max-offer/cap rate client-side.
- **Email re-send** (`POST /api/acquisition-memo/:slug/email`): owner OR share-token OR showcase. In-memory cap of 5 sends per slug per hour.
- **My Memos** (`/my-memos`): auth-required Pro library, ordered `desc(createdAt)`.
- **Public demo** at `/acquisition-memo-demo` (slug=`demo`, `is_showcase=true`) — frozen real memo for 740 Myrtle Ave Brooklyn. Internal seed: `POST /api/acquisition-memo/_internal/seed-demo` guarded by `SESSION_SECRET` via `x-seed-token` header. Demo banner reads `?from_grade=X` (regex-validated `/^[A-F][+-]?$/`) so CLEANBI scorers arriving via the tease see "yours scored X — same structure, customized to your numbers" framing instead of the generic preview line.
- **Free Executive Verdict lever** (`POST /api/acquisition-memo/preview-verdict`) — email-gated 2-section preview (verdict + offer-cap multiplier) computed for the user's CLEANBI-scored address. One Gemini-2.5-flash call, 25s timeout, deterministic fallback if AI fails. Rate-limited 8/min via `rateLimitMiddleware` keyed `memo-preview-verdict`. Captures email into the same drip pipeline as `/api/lead-capture` (source: `acquisition_memo_preview`). Frontend in `AcquisitionMemoTease.tsx` caches the result in localStorage (`memo_preview_v1:` prefix) so returning visitors don't re-enter their email. **Demographics path gotcha:** the CLEANBI engine breakdown does NOT include `demographics.data` — only `footTraffic/competition/reviews/location/visibility`. Demographics live in `enrichCLEANBIData()` (used only by the full memo generator). The preview prompt deliberately omits demographics to avoid pulling that extra fetch.
- **Public stats counter** (`GET /api/acquisition-memo/_public/stats`) — returns `{generated}` count of `status='ready' AND isShowcase != true` memos. 5-min in-memory cache. `AcquisitionMemoTease` only shows the chip when `>= 25` so we don't display embarrassing low numbers in the early-revenue stage. Honest social proof — never fabricate testimonials we don't have.
- **Exit-intent on memo pages:** `ExitIntentModal` uses wouter `useLocation` to swap to the `acquisition_memo` variant on `/acquisition-memo-landing*` and `/acquisition-memo-demo*` paths. Variant locks the moment the modal opens (won't swap mid-flow on route change). Has its own STORAGE_KEY so users see it once even if they've already dismissed the default exit-intent elsewhere.
- **Number coercion gotcha:** competitor `distance` arrives as string from CLEANBI engine — `Number(c.distance)` already applied in generator + pdf-builder.

### Conversion / CTA hygiene
- **CLEANBI Explorer post-score CTA** is intentionally pruned: ONE primary CTA (`<AcquisitionMemoTease>`) immediately after free score reveal inside `CleanBIExplorerContent`, gated `!hasAnalysisAccess && analysisResult?.address`. Plus `AnalysisPaywall` (gating), `CleanbiUpsellPanel` (addons), post-purchase Pro link. **Pro is pitched 3 times — do NOT add a 4th without removing one.** `ContextualUpgradeNudge.tsx` sources `TIERS.pro.monthlyPrice` so price drift cannot recur.
- **Pro outcome triplet** — every Pro upsell across the platform leads with the SAME 3 outcomes (defined in `shared/subscription-tiers.ts`).
- **Homepage section order** (May 2026 conversion pass): hero → trust → welcome-back → quick-start → equipment-funding → analyze-listing → **pricing-nudge (promoted up)** → supporting → social-proof → live-activity → newsletter. Pricing now leads the light-background half of the page so the offer hits before the operator-tools deep dive.
- **Trust bar** trimmed from 5 stats to 2 ("35,000+ Locations Scored" + "89,000+ Operators in Community").
- **Hero subhead** leads with "Free 17-factor location grade. No signup. No credit card." (was vague enterprise copy).
- **Header "Funding" dropdown removed** — items folded into Buy (funding-matcher, sba-loans, sba-readiness) and Own (equipment-financing, aadvantage-equipment, financing-scenario-mixer). Reduced top-level dropdowns from 6 to 5.
- **Header guest CTA** — "Score an Address" (was "Find a Laundromat" which was being truncated at 1280px).
- **Exit-intent default variant** offers free 17-factor address grade with optional address field; routes to `/api/lead-capture` when address provided so CLEANBI-aware drip + sourceUrl is preserved.

### CLEANBI Canada Lite (`/cleanbi-canada`)
- **What it is:** location-only 4-factor score (renter%, income, density, competition) for any Canadian address. Free, no signup, no card. Gateway product for Canadian prospects.
- **Stack:** Google geocoding (`components=country:CA` + city/postal guard rejects US-fallback centroids) → Google Places nearbysearch type=laundry 1.6km radius → curated demographics. POST `/api/cleanbi-canada/score`, rate-limited 20/min.
- **Demographics:** `server/lib/canada-demographics.ts` — top 50 Canadian cities (real StatsCan 2021 numbers) + 13 province/territory fallbacks + national avg. `dataSource: 'city' | 'province'` surfaced in UI for honest labeling.
- **Scoring formulas mirror US** (`server/cleanbi-master-formulas.ts`) — keep in sync if US thresholds ever change. Composite is equal-weight 25%/25%/25%/25%.
- **Failure honesty:** when Google Places scan fails (vs returns 0 competitors legitimately), endpoint returns 503 instead of fake 100/100 competition score. `scanCompetitors()` returns `{competitors, ok}`.
- **Both Google fetches have 8s AbortController timeout** — production stalls won't tie up the server.
- **NOT included in Lite:** property data, traffic, anchor tenants, dwelling-area precision, Acquisition Memos. UI explicitly says "coming Q3" — never overpromise Canadian coverage.

### Platform-strengthening pass (May 2026)
- **Stripe reconcile cron** (`server/lib/stripe-reconcile.ts`): single shared `runStripeReconcile()` used by both `POST /api/admin/stripe-reconcile` and a 15-min interval registered in `server/index.ts` (first run +10min). Catches stuck `pending` rows >1h old in `sba_lender_pack_purchases` + `cleanbi_addon_purchases`. Webhook idempotency makes the tight cron safe.
- **`GET /api/status`** (`server/index.ts`): public health endpoint — `{ok, db, stripePendingPurchases, lastReconcileAt, lastReconcileSummary, lastLifecycleRun, uptimeSec, nodeVersion, env}`. Use for uptime probes / status pages. Reconcile and lifecycle telemetry come from in-memory module state in `stripe-reconcile.ts` and `lifecycle-cron.ts` — they reset on process restart, that's intentional.
- **Lifecycle email cron** (`server/lib/lifecycle-cron.ts`): daily scan (first run +30min). Triggers: trial day-5 nudge (`server/email/pro-trial-day-5.ts`), 30-day Pro winback (`pro-winback-30.ts`), anonymous-buyer claim reminder (`anonymous-buyer-claim.ts`). Idempotency via `sent_lifecycle_emails` table — same `(userId, kind)` row never sends twice. **Sent rows ARE the dedupe key — don't truncate that table without understanding the consequence.**
- **Funnel admin** (`/admin/funnel` + `GET /api/admin/funnel-stats`): 7d/30d conversion funnel — visits → CLEANBI scores → memo tease views → memo purchases → Pro trials → Pro paid. Aggregates from existing tables; no new event store. Uses `requireAdmin`.
- **Programmatic SEO 35K (`/laundromats/:state/:city`)**: SSR catch-all backed by `GET /api/public/laundromats/:state/:city` (NOT `/api/seo/*` — that namespace is auth-gated by `seo-routes.ts`). Renders top-10 scored locations + market intel from `laundromat_locations`. Sitemap at `/sitemap-laundromat-cities.xml` (≥3 locations per city, capped 5K URLs in sitemap, 30K+ pages reachable via city list endpoint). `"laundromats"` added to `VALID_FIRST_SEGMENTS`. Wholly server-data — no Google API calls per page view.
- **Pro retention metric** (`GET /api/_public/pro-stats` + `<ProRetentionMetric/>` on pricing.tsx Pro card): "Pro members run an average of X analyses/month." Component gates on `showAvg` (true only when ≥10 active Pros AND avg≥1) — silent during early-revenue stage. Same honest-social-proof discipline as the public memo counter on `AcquisitionMemoTease`.
- **Hreflang Canada/US**: `extraHead` field on `PageMeta` (`server/ssr-meta.ts`) renders raw `<head>` HTML. Used by `/cleanbi-canada` and `/cleanbi-explorer` to declare en-US ↔ en-CA alternates so Google routes Canadian searches to the Canada page. **Pattern for any future region-split content** — set both sides' `extraHead` with the full alternate set + x-default.
- **Price ladder stubs** ($49 Lite Memo / $99 Comp Pack): constants exist in `shared/subscription-tiers.ts` (`LITE_MEMO_PRICE_CENTS`, `COMP_PACK_PRICE_CENTS`, both `_ENABLED=false`). NO checkout routes yet — pricing not approved. When ready, copy `acquisition-memo` route shape and gate on the `_ENABLED` flag.
- **Security audit script**: `scripts/security-audit.sh` runs `npm audit --audit-level=high` and prints a one-line summary. Run before every release: `bash scripts/security-audit.sh`. Existing helmet+CSP config (`server/index.ts`) verified intact during this pass — no gaps surfaced.
### Follow-up pass (May 2026, post-strengthening)
- **SSR body for `/laundromats/:state/:city`**: `getBodyContentForUrl` in `server/ssr-meta.ts` now serves a real HTML body (top 25 indexed locations, NAV breadcrumbs, stat boxes, score-an-address CTAs) for non-JS crawlers (Bingbot, DuckDuckBot, AI bots). Returns `null` on no-data so unknown city/state combos fall through to noindex meta. Reuses existing `STYLE/NAV/STAT_BOX/LINK_GRID` helpers — keep that pattern for any future programmatic SEO surfaces.
- **Lifecycle email opt-out guard**: `isOptedOut({userId, email})` helper in `server/lib/lifecycle-cron.ts` checks BOTH `notification_preferences.email_enabled` AND `email_subscribers.status` (unsubscribed/complained/bounced). Called before every `sendProTrialDay5Email`, `sendProWinback30Email`, `sendAnonymousBuyerClaimEmail`. Fail-open on infra errors (won't block cron over a missing table). CAN-SPAM compliance — DON'T remove these guards.
- **Weekly security-audit cron**: in `server/index.ts` near other crons. Hourly tick that fires only when `getUTCDay()===0 && getUTCHours()===3` (Sunday 03:00 UTC). Spawns `bash scripts/security-audit.sh`, logs HIGH/CRITICAL findings to console + Sentry warning. No auto-blocking — finding = action item for next dev cycle. `lastAuditDay` guard prevents double-fire within the 03:00 hour window.
- **GitHub Actions CI** (`.github/workflows/ci.yml`): three jobs on push/PR to main — `typecheck` (`npx tsc --noEmit`), `security-audit` (the same shell script), `build` (`npm run build`, depends on typecheck). Concurrency group cancels in-progress runs on same ref. Node 20, npm cache enabled.

- **Deferred** — `server/routes.ts` (~6K lines) refactor into per-domain route modules. Several inline-Stripe-fulfillment branches (~lines 484, 600, 684) still duplicate logic now centralized in `server/fulfillment/*` and `server/lib/stripe-reconcile.ts`. Touch them only when you're already editing nearby — full refactor is its own session.

### Other
- `VALID_FIRST_SEGMENTS` in `server/vite-wrapper.ts` MUST be updated for any new SSR route.
- Vertical Expert Pack factor weights must sum to `1 - horizontalWeight` (currently 0.55).
- Listing flows are NOT duplicated: `/list-your-laundromat` (laundromats), `/list-equipment` (equipment), `/classifieds/submit` (general).
- Deal Alerts: `saved_alerts` rows with `alert_type='deal_alert'`. Criteria jsonb: `{name, sourceTypes, states, cities, zips, minPrice, maxPrice, minCleanbiGrade, keywords}`. 4-hour scanner registered in `server/index.ts`.
- Hood Reports set `X-Hood-Weekly-Limit` + `X-Hood-Weekly-Remaining` headers; `client/src/pages/hood.tsx` reads them for the badge + 429 dedicated error card.
- Specialty calculators are Pro-gated via `client/src/components/CalculatorProGate.tsx`. Free calculators hardcoded in `client/src/pages/calculators.tsx`.
- Ask WashBizHub Q&A surface: real AI advisor (NOT the old "Ask Larry" stub). Backend at `server/routes/ask-washbizhub.ts`.
- Valuation Calculator (`/valuation-calculator`): Google Places autocomplete, auto-scores on blur AND autocomplete pick (deduped via `autoScoredRef`). Backend returns `calibratedToAddress: false` when no real CLEANBI score sent — frontend shows amber `banner-uncalibrated`. Empty-equipment warning ("undercounts $50K-$150K") with opt-out. Sticky mobile Calculate bar pre-results. Results includes Acquisition Memo upsell card (the warmest conversion moment) deep-linking to `/acquisition-memo-landing?address=...`.
- Free-trial duration sourced from `shared/subscription-tiers.ts`.
- MegaMenu / Footer trim (S5): `/forum` and `/success-stories` removed from both.


---

## Homepage / nav audit (May 2026 — "Ship all 5")

- **No floating help pill on `/` or `/cleanbi-explorer`** — `SmartHelpWidget.pillFor()` returns `null` for these paths. They have a hero CTA; a competing FAB diluted conversion. If you add a new wedge page with its own hero CTA, add it to the suppress list there.
- **No "Memo · $249" pill in the desktop top-bar.** The Memo lives in the Buy and Sell mega-menus (highlighted) and on contextual surfaces (`/analyze-listing` result, `/pricing`, marketplace listing detail). Don't re-add it to nav — it read as noise next to category dropdowns.
- **Mobile sheet quick-actions order is intentional**: Score an Address → Try Pro Free → Find My Purchases → Acquisition Memo. Lead with the wedge, then the trial, then stranded-buyer recovery. Don't reshuffle without a conversion test.
- **Homepage partner wordmark bar** uses TEXT wordmarks (Georgia serif), not image assets, because we don't have explicit logo licensing from Dexter / Continental / Speed Queen / Alliance / AAdvantage. If/when we get permission, swap to actual SVGs in `client/src/pages/home.tsx` `partner-wordmark-bar` section.
- **`CleanbiPageSkeleton`** no longer says "Loading the full toolkit…" (read as a bug indicator). Now shows the methodology eyebrow line so the skeleton looks like content, not a glitch.

## Universal post-analysis review widget (May 2026)

- **`<PostAnalysisReview targetType targetId />`** in `client/src/components/PostAnalysisReview.tsx`. Fades in 2.5s after mount, single-line stars, click → expand to optional one-line comment + Submit/Skip → "Got it." then auto-fade. localStorage key `wbh-rev-${targetType}-${targetId}` prevents nagging. Aggregate badge `★ avg · count ratings` shown only when count ≥ 5.
- Mounted on: CLEANBI explorer (after `AnalysisSocialShare`), `/memo/:id` viewer (between deck and AAdvantage CTA), Service Guy AI diagnosis card. Same widget will drop into Consulting / Equipment / Listing detail surfaces — just pass `targetType` from the allowlist in `server/routes/reviews.ts:ALLOWED_TARGETS`.
- API: `POST /api/reviews` (auth optional, 15/hr/IP, dedupes per user+target), `GET /api/reviews/:targetType/:targetId/summary` (120/min/IP), `GET /api/reviews/:targetType/showcase?limit=N` (returns 4-5★ reviews with comments ≥12 chars across all targets of a type — powers landing-page social proof). Storage uses the existing polymorphic `reviews` table. To add a new surface: append the type to `ALLOWED_TARGETS` in `server/routes/reviews.ts` AND the `Props["targetType"]` union in both `PostAnalysisReview.tsx` and `ReviewShowcase.tsx`.
- **Landing-page showcase** — `<ReviewShowcase targetType title? subtitle? tone="light"|"dark" />` renders only when ≥2 reviews exist. Mounted on `/cleanbi-explorer` (after `<CleanbiTestimonials/>`), `/acquisition-memo` landing (dark tone), and `/service-guy-ai` landing (after trust indicators, dark tone).
- Live activity feed was moved from section 7 up to immediately after the partner wordmark bar — `section-live-activity-hero`. The legacy `section-live-activity` is now `hidden aria-hidden`.

## Stripe product hygiene (May 2026)

- **96 active products, 147 active prices in LIVE mode** (account `rzrbackreb444@gmail.com`). 31/31 code-referenced price IDs validated healthy as of 2026-05-07.
- **`scripts/audit-stripe-products.ts`** — read-only audit. Walks `client/server/shared/scripts/`, finds every `process.env.STRIPE_PRICE_*` / `STRIPE_PRODUCT_*` reference, then validates each set value against Stripe LIVE. Reports: 404s, inactive products/prices, env-unset code refs. Run before any product/pricing change with `npx tsx scripts/audit-stripe-products.ts`.
- **`scripts/create-lite-memo-product.ts`** — idempotent product creation. Searches by `metadata.wbh_product='lite_memo'` first; only creates when missing. Pattern to copy for any new one-time product.
- **Healed May 2026**: `STRIPE_PRODUCT_STARTER/PRO/ENTERPRISE` env vars pointed to deleted products (`prod_TXnQ*`). Updated to the real owners of `STRIPE_PRICE_*_MONTHLY` (`prod_TiCg*`).

## Revenue rescue pass (May 2026 — A/B/C/D, all shipped)

- **A — Funnel dashboard**: `/admin/funnel` reads from `lead_captures`, `report_purchases`, `acquisition_memos`, `users`. Auto-refreshes every 60s. 7d + 30d windows. **First place to look** when revenue stalls. API at `GET /api/admin/funnel-stats` (NOT `/funnel/stats`).
- **B — CLEANBI score follow-up email**: 24h drip after a free CLEANBI grade with no purchase. Cron in `server/lib/cleanbi-followup-cron.ts` runs every 24h alongside lifecycle-cron. Email template at `server/email/cleanbi-score-followup.ts`. Dedupe key `cleanbi_score_followup` + `email|address` in `sent_lifecycle_emails`. Honors `notification_preferences.email_enabled` + `email_subscribers.status`. Only fires for users without an active sub AND no paid `report_purchases` row.
- **C — LITE_MEMO ($49)**: Half-price entry to the Acquisition Memo. `isLiteMemoEnabled()` in `shared/subscription-tiers.ts` returns true when `STRIPE_PRICE_LITE_MEMO` env is set. Checkout at `POST /api/lite-memo/checkout`, config probe at `GET /api/lite-memo/config`. UI auto-mounts the upsell card on `/acquisition-memo` above the Authority Strip via `<LiteMemoUpsell/>`.
- **D — Re-engagement blast tool**: Admin-only `/admin/blast`. 4 segments: all_users, free_scorers_no_purchase, churned_pro, anon_purchasers. Slug is the dedupe key. Body is wrapped with WashBizHub navy/gold branding + unsubscribe footer. Rate limited ~25/sec. Endpoints: `GET /api/admin/blast/segments` + `POST /api/admin/blast/send`.

## Lite Memo fulfillment + tier system (May 2026)

- **Why this exists**: pre-fix, a `lite_memo` Stripe purchase flipped the report row to `completed` but the webhook only generated/emailed when `reportType === "acquisition_memo"`. Lite buyers got the generic CLEANBI "report ready" email and no memo. Five money-traps healed in one pass.
- **`acquisition_memos.tier`** column (`'full' | 'lite'`, default `'full'`). Single source of truth for what the viewer + email render. AI generation cost is fixed per memo so we **always generate the full payload**; lite-tier just hides 11 of 14 sections behind a $200 upgrade CTA. Schema in `shared/schema.ts`. To roll back: `update acquisition_memos set tier='full' where slug=...`.
- **Generator** (`server/acquisition-memo/generator.ts`): `generateAcquisitionMemo({...tier})` persists tier on the row + forwards to email template.
- **Webhook fulfillment** (`server/report-purchase-routes.ts`):
  - Skips generic CLEANBI report email for both `acquisition_memo` AND `lite_memo` (line ~1438).
  - Memo gen branch (line ~1494) handles BOTH `reportType` values, passing `tier: "lite"` for `lite_memo` purchases.
  - **Lite→Full upgrade short-circuit** at TOP of webhook (line ~1408): when `metadata.product === "lite_memo_upgrade"`, resolves memo by `metadata.memoSlug` (server-side bound) and flips `tier='full'`. Returns immediately so downstream report-purchase logic doesn't fire (no row exists for upgrades).
- **Verify endpoint** (`server/report-purchase-routes.ts:622`): looks up the memo for both `acquisition_memo` AND `lite_memo` reportTypes.
- **Email template** (`server/email/acquisition-memo-ready.ts`): accepts `tier`. Lite copy: "3 sections that drive the buy decision" + dedicated "UPGRADE TO FULL MEMO — $200" panel.
- **Viewer tier-gate** (`client/src/pages/acquisition-memo.tsx:1748`): when `memo.tier === "lite"`, filters `buildSlides(...)` to keys `executiveVerdict`, `offerCap`, `riskRegister` and mounts `<LiteUpgradeBanner/>`. Banner POSTs to `/api/lite-memo/:slug/upgrade` and redirects to Stripe checkout for $200.
- **Server-side paywall enforcement** (`server/routes/acquisition-memo.ts:186` + `:242`): UI gate is for UX only — API enforces it too. `GET /api/acquisition-memo/:slug` returns `tier` AND filters `sections` to the 3 lite keys when tier=lite (showcase memos exempt). `pdfUrl` is null for lite. `GET /api/acquisition-memo/:slug/pdf` returns `402 upgrade_required` for lite tier regardless of share-token / owner.
- **Webhook upgrade is atomic + retry-safe**: uses `.returning()` and **throws** if affected ≠ 1 rows or `memoSlug` missing. Errors propagate so Stripe retries. Triggered by `metadata.product === "lite_memo_upgrade"` OR `metadata.upgradeKind === "lite_to_full"`.
- **Upgrade endpoint** (`server/routes/lite-memo.ts:149`): `POST /api/lite-memo/:slug/upgrade`. Resolves by slug, validates `tier === "lite"`, creates Stripe session for `$200` with `metadata.product = "lite_memo_upgrade"` + `metadata.memoSlug`. **No reportPurchases row created** — only state change is `tier`.
- **Address prefill** on landing (`client/src/pages/acquisition-memo-landing.tsx:416`): `<LiteMemoUpsell defaultAddress={address} defaultEmail={email} />`. The component mirrors prop changes via useEffect.
- **Success page** (`client/src/pages/report-success.tsx`): `REPORT_INFO.lite_memo` entry; `isMemo` + polling check both updated to include `lite_memo` so the polling loop waits for the memo row.
- **Known gaps**: (1) `conversion_events` table for paywall_view → checkout_start → checkout_success funnel telemetry; (2) actual rendered counts for "$ left on the table" require this telemetry.

## Error-codes page crash + content gap (May 2026)

- **The bug Anant Patel was complaining about** ("your software is not pulling up my washers") was a hard crash on `/error-codes/:slug`, not missing OCR. Drizzle returns `null` for empty `text[]` columns, and `client/src/pages/error-code-detail.tsx` was calling `.slice()` / `.length` directly on `code.possibleCauses` and `code.troubleshootingSteps`. Production logs showed `TypeError: Cannot read properties of null (reading 'slice')` on `/error-codes/payrange-timeout`. **78% of `diagnostic_codes` rows (1,852 of 2,388) had NULL on these arrays** — every one of those slugs crashed the page.
- **Fixed in two layers** (defense in depth):
  - Server: `/api/error-codes/slug/:slug` AND `/api/error-codes/:manufacturer/:code` in `server/routes.ts` now coalesce nullable array columns + scalar fallbacks (`severity → "medium"`, `machineType → "washer"`, `skillLevel → "intermediate"`) BEFORE calling `obfuscateForAnonymous`.
  - Client: `error-code-detail.tsx` adds a `normalizeCode()` helper (line ~219) so a single bad row from any source can never crash the page.
- **Empty-state UI** (`Possible Causes` and `Troubleshooting Steps` cards): when array is empty, shows a dashed-border CTA pointing to `/service-guy-ai` (snap a photo) + a "Browse all {manufacturer} codes" fallback. Salvages the 1,852 content-gap rows so they convert to Service Guy AI usage instead of bouncing.
- **Backfill script**: `scripts/backfill-empty-error-codes.ts`. Uses `gpt-4o-mini` to generate `possibleCauses[]` + `troubleshootingSteps[]` for any row missing them. Idempotent (re-checks NULL), concurrency-limited, skips on AI failure rather than crashing. Run with `npx tsx scripts/backfill-empty-error-codes.ts [--limit N]`.

## Tenant resolver cache (May 2026)

- `server/tenant-middleware.ts` wraps `storage.getTenantByDomain()` in a 5-min in-memory cache (`TENANT_CACHE`). Kills boot-race "Failed query" Neon WS log noise AND saves a query per request. On transient query failure with stale cache hit, returns stale tenant (graceful degrade) — only throws if cache is cold AND query fails. Transient-error suppression list extended to cover `Failed query`, `terminating connection`, `Connection terminated`, `fetch failed`.

## Self-service purchase recovery (May 2026)

- **`/find-my-purchases`** — anonymous public page. POSTs `{email}` to `/api/account/find-purchases` (5/hr). Always returns the same 200 message regardless of whether email exists (anti-enumeration). If matches found, emails user a list of direct report links via Resend (`server/email/find-purchases.ts`). Live route: `server/routes/find-purchases.ts`.
- **`/my-reports`** — auth-gated unified library. `GET /api/account/my-reports` aggregates `acquisition_memos`, `report_purchases`, `cleanbi_addon_purchases`, `sba_lender_pack_purchases` for current user, ordered desc. Auto-claims anonymous purchases by `user.email` on every fetch (gated on `emailVerified === true`).
- **`GET /api/account/export-data`** — auth-gated. Streams JSON dump of everything user owns. GDPR-friendly "download all my data" CTA on `/my-reports`.
- **`POST /api/admin/heal-stripe-session`** — admin-only catch-net for webhook-failed purchases. Pulls a Stripe session, looks up `metadata.product`, calls the matching fulfillment helper, then optionally re-sends receipt email. Logs every heal. Used to recover Anant Patel's $49 ghost charge from 2026-04-22.
