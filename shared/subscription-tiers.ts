/**
 * SUBSCRIPTION TIERS — SINGLE SOURCE OF TRUTH
 *
 * Imported by:
 *  - client/src/hooks/useSubscription.ts        (getTierPrice / display)
 *  - client/src/components/monetization/FeatureGate.tsx
 *  - client/src/components/UpgradePrompt.tsx
 *  - client/src/pages/pricing.tsx
 *  - client/src/lib/tier-config.ts              (re-exports + adds icons/marketing copy)
 *  - server/cleanbi-subscription-manager.ts     (tier id alignment)
 *  - server/lib/stripe-price-ids.ts             (env-backed price-id resolver)
 *  - server/lib/update-subscription-state.ts    (webhook tier consistency helper)
 *
 * Rules:
 *  - PURE DATA. No React, no env, no side effects. Safe for both server + client.
 *  - Prices here are the truth. Pricing page, hooks, gates all read from here.
 *  - Stripe price IDs are NOT in this file (server-only env resolution).
 */

export type TierId = "free" | "pro" | "business" | "enterprise";

export interface TierDefinition {
  id: TierId;
  name: string;
  /** Monthly price in USD when paying month-to-month. 0 = free or contact-us. */
  monthlyPrice: number;
  /** Total yearly price in USD when paying annually. 0 = N/A. */
  yearlyPrice: number;
  /** Effective $/month when paying yearly (for display). 0 = N/A. */
  yearlyMonthlyEquiv: number;
  /** Free trial length in days. 0 = no trial. */
  trialDays: number;
  /** Higher = more access. Used for >= comparisons. */
  level: number;
  /**
   * CLEANBI 17-factor full-report quota.
   *  - free: 0 custom reports (address validation and limited previews remain free)
   *  - pro/business/enterprise: -1 = unlimited
   *  Mirrors server quotas in `server/cleanbi-subscription-manager.ts`
   *  (FREE_TIER_LIMIT is enforced separately for score-letter previews; all
   *  paid tiers reportsPerMonth = -1).
   */
  cleanbiReports: number;
  /** Saved locations / dashboard slots. -1 = unlimited. */
  savedLocations: number;
  /** Public API calls/month. 0 = none, -1 = unlimited. */
  apiCallsPerMonth: number;
  /** Short one-line audience summary used on tier matrix cards. */
  summary: string;
  /**
   * 4-6 short feature highlights shown on tier matrix cards.
   * Order matters — most decision-relevant first.
   */
  highlights: readonly string[];
  /** Lever copy: hard limits / what's NOT included. Empty for unlimited tiers. */
  limits: readonly string[];
}

export const TIERS: Record<TierId, TierDefinition> = {
  free: {
    id: "free",
    name: "Free",
    monthlyPrice: 0,
    yearlyPrice: 0,
    yearlyMonthlyEquiv: 0,
    trialDays: 0,
    level: 0,
    cleanbiReports: 0,
    savedLocations: 0,
    apiCallsPerMonth: 0,
    summary: "A free taste — enough to see the platform's value, not enough to run a buying season on.",
    highlights: [
      "Address validation and a fixed showcase report",
      "Limited CLEANBI score-letter previews / month per device",
      "Hood Report ZIP-level market intel — free",
      "Service Guy AI — 2 free fixes / month",
      "Community Jobs Board — unlimited",
      "All blogs, methodology & basic calculators",
    ],
    limits: [
      "No competitor mapping",
      "No saved locations or My Laundromat dashboard",
      "No PDF export",
      "No Deal Alerts on new listings",
      "No Equipment Vault appraisals or Listing Analyzer",
    ],
  },
  pro: {
    id: "pro",
    name: "WashBizHub Pro",
    monthlyPrice: 149,
    yearlyPrice: 1490, // $124/mo billed annually → save $298/yr vs monthly
    yearlyMonthlyEquiv: 124,
    trialDays: 0, // 2026-05 PIVOT: trial removed. 30-day money-back guarantee instead.
    level: 1,
    cleanbiReports: -1,
    savedLocations: -1,
    apiCallsPerMonth: 500,
    summary: "5 Acquisition Memos a month ($645 value), unlimited CLEANBI, Deal Alerts. Pays for itself in one deal.",
    highlights: [
      // Outcomes-first to match S4 canonical Pro triplet (mirrors PRO_HIGHLIGHTS).
      "5 Acquisition Memos/month included ($645 value) — the 15-section investment memo brokers charge $1,500 for",
      "Avoid the $200K mistake — score every deal before you offer (unlimited CLEANBI + competitor maps)",
      "Be first on good deals — Deal Alerts email you the moment new listings match your buy box",
      "Underwrite & operate with confidence — full PDFs, Hood Reports, My Laundromat dashboard",
      "Equipment Vault, Listing Analyzer, Service Guy AI + 500 API calls/month",
    ],
    limits: [],
  },
  business: {
    id: "business",
    name: "Broker / Elite",
    monthlyPrice: 399,
    yearlyPrice: 3990, // $332/mo billed annually → save $798/yr vs monthly
    yearlyMonthlyEquiv: 332,
    trialDays: 0, // 2026-05 PIVOT: trial removed. 30-day money-back guarantee instead.
    level: 2,
    cleanbiReports: -1,
    savedLocations: -1,
    apiCallsPerMonth: -1,
    summary: "For brokers, multi-store operators, and acquisition teams who need ownership data + a team seat.",
    highlights: [
      "Everything in Pro",
      "Unlimited API access (no monthly cap)",
      "Ownership + lien data, motivated-seller scoring",
      "Property tax records + drive-time catchment maps",
      "Team collaboration (unlimited seats)",
      "White-label PDFs + priority + Slack support",
    ],
    limits: [],
  },
  enterprise: {
    id: "enterprise",
    name: "Enterprise",
    monthlyPrice: 0, // contact sales
    yearlyPrice: 0,
    yearlyMonthlyEquiv: 0,
    trialDays: 0, // 2026-05 PIVOT: trial removed. 30-day money-back guarantee instead.
    level: 3,
    cleanbiReports: -1,
    savedLocations: -1,
    apiCallsPerMonth: -1,
    summary: "Custom pricing for chains, lenders, and franchise networks needing dedicated infra.",
    highlights: [
      "Everything in Business",
      "Dedicated account manager",
      "Custom integrations + data exports",
      "SLA-backed uptime + dedicated infra",
    ],
    limits: [],
  },
};

export const TIER_LEVELS: Record<TierId, number> = {
  free: TIERS.free.level,
  pro: TIERS.pro.level,
  business: TIERS.business.level,
  enterprise: TIERS.enterprise.level,
};

const TIER_ALIASES: Record<string, TierId> = {
  // Legacy ids that webhooks / Stripe metadata may still emit.
  starter: "pro",         // CLEANBI legacy "starter" key was always Pro at $79
  cleanbi_pro: "pro",
  cleanbi_business: "business",
  cleanbi_enterprise: "business", // CLEANBI naming used "enterprise" for the $149 Business tier
  white_label: "business",
};

/** Normalize any tier-ish string to a canonical TierId. Defaults to "free". */
export function normalizeTierId(raw: string | null | undefined): TierId {
  if (!raw) return "free";
  const lower = String(raw).toLowerCase().trim();
  if (lower in TIERS) return lower as TierId;
  return TIER_ALIASES[lower] ?? "free";
}

export function getTierPrice(tier: string): number {
  return TIERS[normalizeTierId(tier)].monthlyPrice;
}

export function getTierDisplayName(tier: string): string {
  return TIERS[normalizeTierId(tier)].name;
}

export function getTierLevel(tier: string): number {
  return TIERS[normalizeTierId(tier)].level;
}

/** True if currentTier grants access to a feature requiring requiredTier. */
export function tierMeets(currentTier: string, requiredTier: string): boolean {
  return getTierLevel(currentTier) >= getTierLevel(requiredTier);
}

/**
 * PRO_HIGHLIGHTS — canonical short feature list shown on every Pro upsell
 * surface so messaging is consistent. Order matters: lead with the unlimited
 * CLEANBI promise + competitor mapping (the two highest-intent asks from
 * $49 funnel buyers), then dashboard, then everything-else value.
 *
 * Used by:
 *  - client/src/pages/credit-success.tsx       (post-$49-purchase upsell)
 *  - client/src/pages/report-success.tsx       (post-CLEANBI-PDF upsell)
 *  - client/src/components/AnalysisPaywall.tsx (pre-purchase paywall)
 *  - client/src/components/monetization/UpgradeModal.tsx
 *  - client/src/pages/pricing.tsx              (decision page)
 *
 * Receipt cross-sell (`secondaryLink.description` in
 * server/email/paid-product-receipt.ts callers) should mirror the first two
 * bullets verbatim where space allows.
 */
export const PRO_HIGHLIGHTS: readonly string[] = [
  // NEW lead value — $99 deliverable bundled 5×/mo
  "5 Acquisition Memos/month included ($645 value) — investment-grade 15-section deal memos",
  // Outcome 1 — Avoid the $200K mistake
  "Score every deal before you offer — unlimited CLEANBI + competitor maps",
  // Outcome 2 — Be first on good deals (Deal Alerts shipped — buy-box scanner runs every 4h)
  "Deal Alerts on your saved buy box — emailed the moment new listings match",
  // Outcome 3 — Underwrite & operate with confidence
  "Full PDFs, Hood Reports & My Laundromat dashboard for your underwriting",
  // Supporting tools that ladder into all three
  "Equipment Vault appraisals, Listing Analyzer, Service Guy AI + 500 API calls/month",
] as const;

/**
 * ACQUISITION MEMO — $129 one-time premium deliverable, also bundled 5×/mo with Pro.
 * 15-section investment-grade analysis (executive verdict, 17-factor scorecard,
 * demographics, competition atlas, NOI projection, risk register, max-offer cap,
 * negotiation playbook, 90-day operational plan, location intelligence, lease &
 * equipment checklist, SWOT, AI analyst notes, sources & methodology). Delivered
 * as branded PDF + emailed via Resend + viewable web page + shareable link.
 */
// LIVE PRICE: $129 (Stripe price STRIPE_ACQUISITION_MEMO_PRICE_ID).
// 2026-05-16 raise: new Stripe product prod_UWuy93mpf8Wbgr / price
// price_1TXr8aGL1nWJiIGoXeATNz1G created by scripts/raise-memo-sba-2026-05.ts.
// Old $99 product/price stays ACTIVE in Stripe so in-flight sessions
// complete at the old price; new checkouts use the new price via env var.
export const ACQUISITION_MEMO_PRICE_CENTS = 12900;
export const ACQUISITION_MEMO_PRICE_DOLLARS = 129;
export const ACQUISITION_MEMO_PRO_LIMIT_PER_MONTH = 5;
export const ACQUISITION_MEMO_VALUE_PER_MONTH_DOLLARS =
  ACQUISITION_MEMO_PRICE_DOLLARS * ACQUISITION_MEMO_PRO_LIMIT_PER_MONTH; // 645

/** Short cross-sell description for receipt emails (≤180 chars). */
export const PRO_CROSS_SELL_DESCRIPTION =
  "Pro is the co-pilot for active buyers and operators: unlimited CLEANBI, competitor maps, full PDFs, Hood Reports and the My Laundromat dashboard. $149/mo, 30-day money-back guarantee.";

/**
 * MONEY-BACK GUARANTEE — 2026-05 monetization pivot replaced the 14-day free
 * trial across Pro / Broker-Elite. Subscriptions now charge on day 1; users
 * can refund within MONEY_BACK_GUARANTEE_DAYS for a no-questions full refund.
 * Per-product refunds (Memo, SBA Pack, etc.) keep their own per-product
 * windows defined on those product surfaces.
 */
export const MONEY_BACK_GUARANTEE_DAYS = 30;

/**
 * 24-HOUR DAY PASS — $49 one-time, expires 24h after purchase.
 * Unlocks unlimited Quick Look reports + 1 Full CLEANBI Report.
 * Self-qualifying upsell to Pro: heavy users see "you ran 14 reports today,
 * Pro is $149/mo = 4 day passes" on the receipt.
 *
 * Stripe wiring: separate product to be created via
 * scripts/create-day-pass-product.ts before public launch.
 * Until that script runs + env var STRIPE_DAY_PASS_PRICE_ID is set, the
 * /pricing surface advertises this as "coming soon."
 */
export const DAY_PASS_PRICE_CENTS = 4900;
export const DAY_PASS_PRICE_DOLLARS = 49;
export const DAY_PASS_DURATION_HOURS = 24;
export function isDayPassEnabled(): boolean {
  if (typeof process === "undefined") return false; // browser bundle — hide until env-confirmed
  return Boolean(process.env?.STRIPE_DAY_PASS_PRICE_ID);
}

/**
 * QUICK LOOK — $19 one-time per address. The "shortlist" tier between the
 * free Demographic Snapshot and the $49 Full CLEANBI Report.
 *
 * What's included: full 17-factor score (number, not just letter), named
 * competitors within 1.5mi with distance + ratings, walk score, traffic
 * count, 1-paragraph AI verdict. NO ATTOM property data, NO PDF, NO
 * shareable web report.
 *
 * Rationale: a serious buyer evaluating 10 listings won't pay $49×10 = $490
 * to shortlist. $19×10 = $190 to narrow to 3, then $49×3 = $147 to deep-
 * dive. Captures the middle of the funnel that we're currently leaving
 * on the table.
 */
export const QUICK_LOOK_PRICE_CENTS = 1900;
export const QUICK_LOOK_PRICE_DOLLARS = 19;
export function isQuickLookEnabled(): boolean {
  if (typeof process === "undefined") return false;
  return Boolean(process.env?.STRIPE_QUICK_LOOK_PRICE_ID);
}

/**
 * SBA LENDER PACK — $149 one-time. Bank-ready loan packet generator.
 * 5-year proforma, debt-service coverage, sources & uses, sponsor bio template,
 * SBA 7(a) eligibility checklist, lender cover memo. PDF + emailed via Resend.
 */
// LIVE PRICE: $179 (Stripe price STRIPE_SBA_LENDER_PACK_PRICE_ID).
// 2026-05-16 raise: new Stripe product prod_UWuyVM12NrOVnR / price
// price_1TXr8bGL1nWJiIGoKqRIxwl9 created by scripts/raise-memo-sba-2026-05.ts.
// Old $149 product/price stays ACTIVE so in-flight sessions complete at
// the old price; new checkouts use the new price via env var.
export const SBA_LENDER_PACK_PRICE_CENTS = 17900;
export const SBA_LENDER_PACK_PRICE_DOLLARS = 179;

/**
 * LANDLORD PROSPECTUS — $299 one-time. Hand-touched lease-negotiation packet.
 * AI-drafted foundation + founder review pass + signature on cover
 * ("Reviewed by Nick, 3rd-generation laundromat owner, WashBizHub Founder").
 * Target buyer: operator about to sign or renegotiate a commercial lease. The deliverable
 * convinces a property owner that a laundromat is the lowest-risk anchor tenant on the strip:
 * utility infrastructure value, daypart traffic, sales-per-sqft vs typical retail, recession
 * resilience, demographic anchor-tenant case, lease economics.
 * 2026-06 pivot: now AI-generated and shipped INSTANTLY on purchase (mirrors the
 * Acquisition Memo pipeline) — no admin queue. The founder brand voice is preserved
 * ("Reviewed by Nick" cover note) but the analysis + PDF + email are automated.
 * A separate Founder-Reviewed tier ($499) routes through the existing draft_ready →
 * Approve & Sign admin queue for buyers who want Nick's personal eyes before it ships.
 */
export const LANDLORD_PROSPECTUS_PRICE_CENTS = 29900;
export const LANDLORD_PROSPECTUS_PRICE_DOLLARS = 299;
// Retained for the in-queue email copy on the Founder-Reviewed tier only.
export const LANDLORD_PROSPECTUS_TURNAROUND_HOURS = 48;

/**
 * LANDLORD PROSPECTUS — FOUNDER-REVIEWED ($499 one-time). Same instant AI engine
 * generates the draft, but instead of auto-delivering it queues as `draft_ready`
 * so Nick reviews and Approve & Signs it via /admin/document-orders before it ships
 * (~2 business days). For buyers who want a human capstone on the lease pitch.
 */
export const LANDLORD_FOUNDER_PRICE_CENTS = 49900;
export const LANDLORD_FOUNDER_PRICE_DOLLARS = 499;
export const LANDLORD_FOUNDER_TURNAROUND_DAYS = 2;

/**
 * PROJECT BINDER — $1,499 one-time. Full hand-touched premium package.
 * 30-minute intake call, 5-day turnaround, founder co-authored, 1-hour revision call.
 * Branded binder PDF + editable Google Doc copy + cover signature.
 * The premium anchor in the catalog — even at low volume it makes Landlord Prospectus
 * look like a steal and the Acquisition Memo look like a no-brainer entry product.
 */
export const PROJECT_BINDER_PRICE_CENTS = 149900;
export const PROJECT_BINDER_PRICE_DOLLARS = 1499;
export const PROJECT_BINDER_TURNAROUND_DAYS = 5;

/**
 * BUYER BUNDLE — Acquisition Memo + SBA Lender Pack at a $59 discount.
 * One-click hand-off from underwriting (Memo) to lender packet (SBA Pack).
 * Cross-sell on memo and SBA success pages.
 */
export const BUYER_BUNDLE_PRICE_CENTS = 24900; // $249 vs $129 + $179 = $308
export const BUYER_BUNDLE_PRICE_DOLLARS = 249;
export const BUYER_BUNDLE_SAVINGS_DOLLARS = 59;

/**
 * DOCTRINE ACADEMY — $499 one-time, includes 1 year of WashBizHub Pro ($1,490 value).
 * The full operator playbook: 12-chapter doctrine + acquisition workshop +
 * underwriting templates + 1 year Pro access bundled in.
 */
export const DOCTRINE_ACADEMY_PRICE_CENTS = 49900;
export const DOCTRINE_ACADEMY_PRICE_DOLLARS = 499;

/**
 * THE WASHBIZHUB CONSULTATION — $399 one-time per project, INCLUDED with Pro.
 *
 * The single authoritative Gemini advisor's verdict on a project of ANY kind
 * (acquisition / new-build / retool / lease / operate / sell). It sits on top of
 * the numeric tools (CLEANBI, Simulator, Valuation, Equipment, etc.) as the
 * QUALITATIVE verdict + negotiation/strategy playbook — never a second charge for
 * the same write-up. Replaces the retired $49 / $149 / $499 "council" tiers.
 *
 * Pro entitlement: paid-tier users get the Consultation for free (the checkout
 * route returns `{ included: true }` instead of a Stripe session).
 *
 * Stripe: the consultation checkout uses dynamic `price_data` (no fixed price ID
 * required), so the dollar amount here is the SINGLE source of truth — no
 * create-product/--apply step is needed to change it.
 */
export const CONSULTATION_PRICE_CENTS = 39900;
export const CONSULTATION_PRICE_DOLLARS = 399;
export const CONSULTATION_PRO_INCLUDED = true;

/**
 * FOUNDER REVIEW — RETIRED in the 2026-06 pricing pivot. The only human-touch
 * tier is now Project Binder ($1,499). The self-service Consultation ($399,
 * Pro-included) covers the AI verdict; there is no $999 mid-tier any more.
 * Constants removed — do NOT reintroduce a Founder Review SKU.
 */

/**
 * GRANDFATHER LOCKDOWN — pre-pivot legacy pricing for existing users.
 * These prices stay ACTIVE in Stripe so any subscriber on the old plan keeps
 * paying the legacy rate. The /pricing-grandfather lock-in flow checks out
 * against these legacy Stripe price IDs (env: STRIPE_LEGACY_PRO_*).
 *
 * Display only — do NOT use these for new public checkout. The lock-in flow
 * is gated on email capture + a campaign window.
 */
export const GRANDFATHER_PRO_MONTHLY_DOLLARS = 79;
export const GRANDFATHER_PRO_ANNUAL_DOLLARS = 799;
export const GRANDFATHER_PRO_ANNUAL_MONTHLY_EQUIV = 66; // $799/12

/**
 * Grandfather lock-in window deadline (ISO). Shared by /pricing-grandfather
 * countdown UI and any future server-side window check. Override with env
 * GRANDFATHER_DEADLINE_ISO if the campaign extends.
 */
export const GRANDFATHER_DEADLINE_ISO =
  (typeof process !== "undefined" && process.env?.GRANDFATHER_DEADLINE_ISO) ||
  "2026-06-30T23:59:59-04:00";

/**
 * PRICE LADDER FILL — between free and the $249 Acquisition Memo.
 *
 * STATUS: stub / not yet enabled. Constants exist so server + UI can wire
 * once pricing + scope are signed off. Toggle `LITE_MEMO_ENABLED` /
 * `COMP_PACK_ENABLED` to true (and add Stripe price IDs) to surface them.
 *
 * Rationale: $0 → $49 (CLEANBI PDF) → $249 (Memo) leaves no $99 step. A
 * "Comp Pack" is the warmest cross-sell after a free score reveal —
 * customer wants to know "who else is nearby and how good are they?"
 * without paying $249 or committing to Pro.
 */
export const LITE_MEMO_PRICE_CENTS = 4900;       // $49 — 3-section memo (verdict + offer cap + risk register)
export const LITE_MEMO_PRICE_DOLLARS = 49;
// FLIPPED LIVE (May 2026 monetization push). The function still honors an
// explicit kill-switch via env LITE_MEMO_ENABLED=false in case Stripe price
// is missing — but defaults ON. Pricing + Stripe checkout for $49 lite tier
// is wired through the existing acquisition_memo fulfillment path with
// `tier="lite"`; no separate Stripe product needed (price_data is built
// inline in the checkout call).
export function isLiteMemoEnabled(): boolean {
  if (typeof process === "undefined") return true; // browser bundle — show it
  if (process.env?.LITE_MEMO_ENABLED === "false") return false;
  return true;
}
export const LITE_MEMO_ENABLED = true;           // legacy const kept for any old imports — prefer isLiteMemoEnabled()

export const COMP_PACK_PRICE_CENTS = 9900;       // $99 — full competitor map + 1.5mi radius study, no AI memo
export const COMP_PACK_PRICE_DOLLARS = 99;
// Comp Pack: not yet built (needs scope sign-off + dedicated route work). Kept
// as a constant so pricing/Lite Memo upsell can reference the price tag.
export const COMP_PACK_ENABLED = false;

/**
 * NEW BUILD PLAN — premium $499 deliverable for someone planning a brand-new
 * laundromat (vs. the Acquisition Memo, which analyzes one for purchase).
 *
 * Outputs: peak utility load (gas BTU/hr, electrical amps, water GPM, sewer
 * DFU), MEP narrative, state permit checklist, build-cost roll-up, 3-year
 * projection, AAdvantage equipment quote handoff. Banker-grade PDF emailed
 * via Resend + shareable web view.
 *
 * Pricing rationale: a real MEP engineer charges $3-8K for a similar deck.
 * $499 anchors well below that and pairs with Pro (3 included/month) so an
 * active developer planning multiple sites converts to the $149/mo Pro plan.
 */
export const LAUNDROMAT_PLAN_PRICE_CENTS = 49900;
export const LAUNDROMAT_PLAN_PRICE_DOLLARS = 499;
export const LAUNDROMAT_PLAN_PRO_LIMIT_PER_MONTH = 3;
export const LAUNDROMAT_PLAN_VALUE_PER_MONTH_DOLLARS =
  LAUNDROMAT_PLAN_PRICE_DOLLARS * LAUNDROMAT_PLAN_PRO_LIMIT_PER_MONTH; // 1497

/**
 * OPLBI — On-Premise Laundry Business Intelligence (commercial / industrial /
 * healthcare laundry plant intelligence). Three-tier deliverable ladder for
 * hospitality, hospital, industrial, and prison laundry operators, brokers,
 * and acquirers. Powered by the OPL_PACK 12-factor engine + DCF + HLAC.
 *
 * Tier A — Scoping Call + Memo ($499 one-time):
 *   30-min scoping call + 8-page strategic memo (operator + market read,
 *   priority KPIs, comp multiple range, Tier B/C recommendation).
 *
 * Tier B — Full OPL Valuation ($2,500 one-time):
 *   25-page investment-grade plant valuation: 12-factor OPL_PACK score,
 *   5-year DCF with sensitivities, comparable transaction multiples,
 *   HLAC/TRSA HC accreditation gap analysis, equipment ITV (in-place value)
 *   from the commercial OPL Equipment Vault, customer concentration risk,
 *   labor + utility benchmarks, recommended max-offer cap.
 *
 * Tier C — SBA Lender-Grade Pack ($5,000 one-time):
 *   Everything in Tier B + bank-ready 7(a) loan packet, signed equipment
 *   collateral schedule, 5-year proforma + DSCR walk-through, sources & uses,
 *   sponsor bio template, lender cover memo, 60-min lender Q&A call.
 *
 * Pricing rationale: a real M&A advisor + appraiser package for an OPL plant
 * runs $15K-$40K. Anchoring at $2,500 for Tier B is the under-cut that lets
 * smaller hospitality/healthcare buyers underwrite a deal without paying
 * boutique rates — and gives WashBizHub the highest-revenue single SKU.
 */
export const OPL_SCOPING_PRICE_CENTS = 49900;       // $499  Tier A
export const OPL_SCOPING_PRICE_DOLLARS = 499;
export const OPL_VALUATION_PRICE_CENTS = 250000;    // $2,500 Tier B
export const OPL_VALUATION_PRICE_DOLLARS = 2500;
export const OPL_LENDER_PACK_PRICE_CENTS = 500000;  // $5,000 Tier C
export const OPL_LENDER_PACK_PRICE_DOLLARS = 5000;
