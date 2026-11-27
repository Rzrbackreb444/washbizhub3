# WashBizHub

SaaS platform for the laundromat industry — business intelligence, market analysis, AI consulting, and valuation tools.

## Run & Operate

- `npm run dev` — start dev server
- `npm run build` — production build
- `npm run typecheck` — TS check
- `npm run db:push` (or `--force`) — push schema; never write SQL migrations by hand

**Required env:** see `.env.example` (DATABASE_URL, SESSION_SECRET, STRIPE_*, GEMINI_API_KEY, OPENAI_API_KEY, RESEND_API_KEY, GOOGLE_*).

## Stack

- React 18 + Vite (PWA) · Node/Express · TypeScript
- Drizzle ORM + Zod · PostgreSQL (Neon) · Redis · BullMQ
- Radix UI / shadcn / Tailwind
- Auth: Clerk (primary) + Google OAuth + email OTP (legacy session fallback)
- AI: OpenAI, Anthropic, Gemini, Perplexity, Grok (multi-model orchestration)
- Payments: Stripe (subscriptions + one-time + credits)

## Where things live

- `client/src/` — frontend (`pages/`, `components/`, `hooks/`)
- `server/` — backend (`routes/`, `fulfillment/`, `acquisition-memo/`, `email/`)
- `shared/schema.ts` — single source of truth for DB models + Zod schemas
- `shared/subscription-tiers.ts` — single source of truth for tier prices, free-trial duration, Pro outcomes, memo pricing constants
- `server/cleanbi-master-formulas.ts` — 17-factor scoring engine
- `server/expert-packs/` — Vertical Expert Pack definitions
- `server/lib/quota.ts` — unified free-tier quota system
- `server/vite-wrapper.ts` — `VALID_FIRST_SEGMENTS` (must update for new SSR routes)
- `/api/openapi.json` + Scalar docs at `/api/docs`

## Architecture decisions

- **Zero mock data** — every user-facing endpoint returns real data
- **Multi-AI orchestration** — different models for different jobs, not one provider lock-in
- **PWA-first** — Vite build, mobile-optimized
- **SEO/AEO** — centralized public-path registry, auto-generated metadata + structured data + OG images, dynamic `/llms.txt`
- **Hybrid payments** — subscriptions AND universal credit system AND one-time report purchases
- **Single-source-of-truth pricing** — `shared/subscription-tiers.ts` is the only place tier prices, memo prices, free limits live. Stripe price IDs live in env, NOT in code.
- **2026 pricing pivot (current)** — Pro $149/mo ($1,490/yr), Broker/Elite $299/mo ($2,990/yr), Memo $129, SBA Pack $179, Buyer Bundle $249 (save $59), Academy $499. Memo + SBA raised from $99/$149 to $129/$179 on 2026-05-16 via `scripts/raise-memo-sba-2026-05.ts --apply` — new Stripe products created, env vars swapped, constants synced. Old prices stay ACTIVE so in-flight sessions complete cleanly. Run `npx tsx scripts/create-2026-pricing-pivot.ts --apply` to create the new Stripe products; then swap env vars in Secrets. Legacy $79 Pro / $249 Memo prices stay ACTIVE for grandfathered subscribers (lifecycle managed by Stripe webhooks). 2026-05 SUNSET: grandfather lock-in is closed to new buyers — `/pricing-grandfather` SPA route removed, checkout factory returns 410 for `tierId='pro-legacy'`, existing subs untouched.

## Product

- **CLEANBI** — 17-factor location scoring + Explorer + PDF reports + public API + embeddable widget
- **CLEANBI Public API** — paid 4-endpoint REST API at `/api/v1/cleanbi/{score,analyze,competitors,demographics}`. Two product lines (single SoT in `shared/cleanbi-api-tiers.ts`): monthly subscriptions ($99 Basic / $299 Pro / $499 Enterprise — 1K/5K/25K calls per month, also annual at 2-months-free), and one-time credit packs ($49/100, $199/500, $799/2500 — never expire). Provisioning is webhook-driven via `handleCleanbiApiSubscription` / `handleCleanbiApiCreditPack` in `server/cleanbi-api-routes.ts` — on first purchase we auto-create a dedicated `whiteLabelTenants` row (tagged with `tier='cleanbi_api_*'` to keep separate from white-label reseller tenants) and mint a default API key with `cleanbi:*` permissions. Run `npx tsx scripts/create-cleanbi-api-products-2026.ts --apply` to create the 6 Stripe products, then set the printed `STRIPE_CLEANBI_API_*` env vars in Secrets. Subscription tenants get `dailyLimit/monthlyLimit` enforcement; PAYG credit-pack tenants get high limits and rely on `creditBalance` (per-request decrement enforcement is a follow-up — currently logged via `whiteLabelUsageLogs.creditsUsed`).
- **My Laundromat** — Pro owner dashboard (live valuation, financials, equipment, competitors)
- **Equipment Vault** — OCR machine appraisal across 71 models / 14 brands
- **Acquisition Memo** — $129 one-time / 5-per-mo Pro: 15-section investment-grade memo + PDF email. Lite tier ($49) shows 3 sections + upgrade. (Was $249 → $99 → $129; legacy buyers at each tier grandfathered.)
- **SBA Lender Pack** — $179 one-time: bank-ready loan packet (5-yr proforma, DSCR, SBA 7(a) eligibility, cover memo). (Was $149 → $179 on 2026-05-16.)
- **Buyer Bundle** — $249 one-time (Memo + SBA Pack, save $59): one checkout, both deliverables for the same address. Cross-sold from /acquisition-memo, /sba-lender-pack, and post-purchase receipt emails for whichever half wasn't bought.
- **Landlord Prospectus** — $299 one-time, 48-hour hand-touched turnaround: anchor-tenant case, demographic + daypart traffic analysis, recession resilience, lease economics. Founder-signed by Nick. Mirrors SBA Pack plumbing but with a queue-based fulfillment flow: purchase → `paid` (in queue) email → admin uploads PDF via `/admin/document-orders` → `delivered` (ready) email with secure token download. Unified table `document_orders` (status: pending→paid→in_review→ready→delivered) shared with Project Binder. Stripe products created via `npx tsx scripts/create-hand-touched-skus-2026.ts --apply`; webhook + verify both call `fulfillDocumentOrderFromSession` for idempotent fulfillment.
- **Project Binder** — $1,499 one-time, 5-business-day hand-touched turnaround: founder co-authored deal package, 30-min intake call + 1-hour revision call included, branded binder PDF + editable Google Doc copy. Same `document_orders` plumbing as Landlord Prospectus. Both SKUs surface on `/my-reports` with status badges (In Queue / In Review / Delivered) and are filtered/managed from `/admin/document-orders` (founder workspace).
- **Doctrine Academy** — $499 one-time, includes 1 year of Pro ($1,490 value): 12-chapter doctrine + workshop + underwriting templates. 2026-05 push: engaged-Pro segment (≥1 ready memo + active >30d, suppresses past Academy buyers) drives a one-time cohort email + global dismissible in-app banner. Admin trigger: `POST /api/admin/blast/doctrine-academy-push`. Segment query: `engaged_pro_no_academy` in `server/routes/admin-blast.ts`. Banner eligibility: `GET /api/banner/doctrine-academy-eligibility`.
- **Hood Report** — free ZIP-level market intel (weekly digest)
- **Deal Alerts** — Pro: emailed when a new listing matches your saved buy box
- **SiteScore** — horizontal site-scoring for any address + business vertical
- **Service Guy AI** — diagnose machine errors, repair guides, ticket log
- **Community** — free jobs board, store showcase, 78K+ Facebook group
- **Pro Consulting / Doctrine Academy / Templates / Calculators** — content + tool ecosystem

## User preferences

- **Communication:** plain everyday language; concise; talk directly to user
- **Build philosophy:** ENHANCE existing features — never rebuild from scratch, never create duplicate pages, delete orphaned files immediately, one canonical version of each feature
- **Copy philosophy:** Platform UI is short and direct. Blogs do the deep teaching. Be genuinely useful — earn trust first, revenue follows. Nav descriptions = 1 line, action-oriented.
- **Master marketing hook (2026-06):** Primary H1 = "Self-service professional consulting. What used to cost $2–3K and days of work — now seconds." (Reworded 2026-06 from "Days of work, $2–3K in fees — now seconds." because the old order misread as if WE charge $2–3K for days of work; "What used to cost" clearly frames the $2–3K/days as the OLD way being replaced. Keep the $2–3K anchor — it's the value comparison — but always frame it as the cost AVOIDED, never lead with it as our offer.) Subhead positions CLEANBI as "the same 17-factor analysis brokers and consultants charge thousands for — built by a 3rd-gen operator, not a generic AI wrapper." Note: H1 frames WashBizHub as a NEW CATEGORY ("self-service professional consulting") rather than attacking consulting — we still SELL hand-touched consulting via Landlord Prospectus ($299) and Project Binder ($1,499) AND the new self-service WashBizHub Consultation ($399/Pro-included), so "consulting is dead"/"manual consulting is dead" would contradict our own catalog. Positioning is **automation with manual feel**, not AI-feeling, priced right (not cheap). The prior "Slow consulting is dead" H1 (2026-05 pivot) and the older money-pit framing both stay as secondary hooks on CLEANBI peak-intent CTA, cross-sell + winback emails — do NOT restore either as the home H1.
- **Nav doctrine (2026-05 consulting pivot):** Top-level labels are **Acquisitions / Underwriting / Operations / Insights** — professional consulting tone, NOT the prior "Hunter / Underwriter / Operator / Learn" hunter-vibe labels. (Open question: "Acquisitions" may be inside-baseball for first-time buyers on mobile — watch hover-rate over 2 weeks, swap to "Find a Deal" if engagement drops.) Forum and Jobs Board are HIDDEN from nav (MegaMenu Insights dropdown + Footer Community section) — pages stay live for SEO/backlinks but are unlinked from primary nav. Same pattern as ROK/South End partner pages. Do NOT re-add `/community`, `/community/jobs`, or `/facebook-group` (in MegaMenu) to nav without explicit user approval. Three-paths section on home uses HUMAN-VOICE kickers (NOT the formal nav labels — two registers on purpose): **Find the deal / Pressure-test it / Run the store**.
- **AAdvantage routing:** ALL funding/equipment CTAs route to `https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry`. Old partner pages (ROK, South End, etc.) stay live for blog backlinks but are NOT linked from nav.
- **No half work** — finish the job, optimize fully, verify it works.
- **Overflow fixes:** when text bleeds out of a container (mobile menu buttons, cards, nav items, anywhere), make the text FIT the container — wrap to multiple lines, shrink the font, tighten padding, or shorten the copy. Do NOT use `truncate` / `text-ellipsis` / `...` as the fix. Ellipses hide information; the goal is readability.
- **Always execute the recommendation:** when Agent gives a clear "I recommend X," default to X. Do not ask for confirmation, do not present X as an option among others, do not wait for sign-off. Ship the recommended path. Only surface a question when there's a genuinely destructive trade-off (irreversible deletion, billing change, public-facing copy that contradicts brand voice). The user wants Agent to act like a senior PM with authority, not a junior asking permission.
- **Stop giving so much away free:** before adding any new free tool, free tier, or free feature, ask "does this earn revenue downstream, or is it just generosity?" Default answer is gate it, paywall it, or email-gate it. The funnel doctrine: CLEANBI free (wedge) → Simulator email-gated (proven intent) → everything else paid.
- **Funnel doctrine (2026-05):** The Buyer's Gauntlet — CLEANBI → Simulator → Memo → SBA → Pro/Academy — is the canonical buyer flow. Every free-tool result page must end with the single dominant CTA to the next step, auto-prefilled. Buffet-style "explore more features" CTAs are forbidden on free-tool result pages.
- **One-ask doctrine (2026-05):** All upsell slots — sidebar widgets, post-tool result pages, dashboard hero, paywall fallbacks — must compute their CTA via `<NextCTA />` (`client/src/components/NextCTA.tsx`) which calls `/api/me/next-cta` → `getNextCTA(state)` in `shared/next-cta.ts`. The helper returns the ONE next ask based on real purchase state (memo, sba, bundle, academy, tier, daysActive). Never hardcode "Upgrade to Pro" or "Buy a Memo" buttons — call the helper. A user who already bought X will never be re-pitched X. The global `<DoctrineAcademyBanner />` mount was retired on 2026-05 because the engaged_pro_no_academy email cohort already covers the same segment; the eligibility endpoint stays for legacy callers.

## Sentry release tags (stable per-deploy IDs)

`server/sentry.ts` resolves the release identifier in this priority order:
1. `SENTRY_RELEASE` / `RELEASE_SHA` env var (Secrets)
2. `.release-sha` file at workspace root or `dist/` — written by `scripts/write-release-sha.mjs`
3. Replit `REPLIT_DEPLOYMENT_ID` / `REPLIT_DEPLOYMENT`
4. `.git/HEAD` (works only when the repo is in the deploy bundle)
5. Boot-timestamp fallback (per-restart, breaks regression detection)

For stable Sentry release tracking in production, chain the SHA-write script
before `vite build` in the deploy build command (via Replit UI → Deployments →
Build command):

```
node scripts/write-release-sha.mjs && npm run build
```

The script captures `git rev-parse HEAD` + package version into both
`.release-sha` and `dist/.release-sha`, so the resolver finds it regardless of
the deploy bundle layout. No package.json or .replit edits required.

## Quick reminders that bite often

- `VALID_FIRST_SEGMENTS` in `server/vite-wrapper.ts` MUST be updated for every new SSR route.
- Tier writes ALWAYS via `updateUserSubscriptionState()` — never write subscription columns directly.
- All `/admin/*` routes use `requireAdmin` middleware. No inline `if (!user?.isAdmin)`.
- `npm run db:push` is interactive — never run in non-TTY contexts. Use `--force` if data-loss warnings are expected.
- `server/seo-middleware.ts` `CANONICAL_REDIRECTS` is a 301 trap — never put a path here that has an active React route or POST form.
- Anonymous public-write endpoints: pass `userId = null` (NOT the string "anonymous") and gate the row with `status='pending'`.
- Stripe products/prices: 96 active products, 147 active prices in LIVE mode. Validate before changing with `npx tsx scripts/audit-stripe-products.ts`.
- **Error-codes SEO consolidation (2026-05)**: GSC audit found 95% of 812 per-code URLs had zero impressions in 90d. Per-code pages are now traffic-gated against `server/seo/live-error-code-slugs.ts` — slugs not in the set get `noindex` + canonical to `/error-codes/brand/:slug` + omitted from sitemap. The 14 brand hubs render the full per-brand code table SSR and are the canonical destinations. Regenerate the allowlist quarterly: `npx tsx scripts/gen-live-error-slugs.ts` (needs GOOGLE_SERVICE_ACCOUNT_JSON). `FLOOR_SLUGS` in that script protects anchor codes from accidental nuke if they go silent.
- **Laundromat-zips SEO consolidation (2026-05)**: Same GSC audit found all 5,000 `/laundromats/:state/:zip` URLs had zero impressions in 90d. Pages are now traffic-gated against `server/seo/live-laundromat-zips.ts` — zips not in the set get `noindex` + canonical to `/laundromats-for-sale/:state` (state hub, guaranteed indexable) + omitted from sitemap. Sitemap shrank 5,000 → ~14. State hubs are the canonical destinations. Regenerate quarterly: `npx tsx scripts/gen-live-zip-slugs.ts`. `FLOOR_KEYS` in that script (NY/CA/IL/TX/etc anchor zips) keeps a minimum baseline indexed regardless of GSC.

## Gotchas

The deep "you-will-burn-yourself" notes (auth, Stripe webhooks, free-tier quotas, Acquisition Memo, Lite Memo paywall, error-codes coalescing, Conversion/CTA hygiene, CLEANBI Canada Lite, post-analysis review widget, self-service purchase recovery, tenant resolver, May 2026 strengthening passes) all live in `docs/architecture-notes.md`. **Read that file before touching payment fulfillment, quota enforcement, the memo pipeline, the error-codes detail page, or any SSR/programmatic-SEO surface.**

## Pointers

- Google Maps: `@vis.gl/react-google-maps`
- Replit Auth: https://docs.replit.com/auth
- Drizzle ORM: https://orm.drizzle.team/docs/overview
- Neon: https://neon.tech/docs
