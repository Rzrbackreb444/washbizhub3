/**
 * Funnel doctrine — single source of truth for "what's the ONE next ask?"
 *
 * Replaces ad-hoc per-page upsell logic. Every CTA slot in the app should call
 * `getNextCTA(state)` and render whatever it returns (or render nothing if it
 * returns null). This guarantees:
 *
 *   1. A user is never asked the same thing twice across surfaces.
 *   2. A user who already bought X is never re-pitched X.
 *   3. The Buyer's Gauntlet sequence is honored: CLEANBI → Simulator → Memo
 *      → SBA → Pro/Academy.
 *
 * Pure function — no DB, no React, no env. The server reads user state and
 * calls this; the client renders the result via <NextCTA />.
 *
 * To add a new product to the funnel: add a stage below in priority order.
 * Higher-priority stages win when multiple match.
 */

export type NextCtaId =
  | "simulator"
  | "memo"
  | "sba"
  | "buyer_bundle"
  | "consultation"
  | "pro"
  | "academy"
  | "close"
  | null;

/**
 * Per-deal progress for deal-aware CTAs. When supplied to getNextCTA, the
 * returned ask reflects THIS specific target's next step in the gauntlet
 * (forward-only), with the deal pre-linked. Falls back to the global funnel
 * once a deal has exhausted its per-deal steps.
 */
export interface DealProgress {
  id: number;
  address: string;
  /** scored | simulated | memo | sba | closing | owned */
  stage: string;
  hasSimulated: boolean;
  hasMemo: boolean;
  hasSba: boolean;
  /** True once this deal has an authoritative Consultation verdict. */
  hasConsultation: boolean;
}

export interface NextCtaState {
  /** Authenticated user's subscription tier ("free", "pro", "business", "enterprise"). */
  tier: string;
  /** Days since subscription started, or 0 if free / no record. */
  daysActive: number;
  /** Count of READY (paid + delivered) acquisition memos this user owns. */
  memoCount: number;
  /** True if user has bought at least one SBA Lender Pack. */
  hasSba: boolean;
  /** True if user has bought a Buyer Bundle (memo + sba combo). */
  hasBundle: boolean;
  /** True if user owns Doctrine Academy (purchase OR enrollment). */
  hasAcademy: boolean;
  /** True if user has bought at least one Landlord Prospectus ($299). */
  hasLandlordProspectus?: boolean;
  /** True if user has bought at least one Project Binder ($1,499). */
  hasProjectBinder?: boolean;
}

export interface NextCta {
  id: NonNullable<NextCtaId>;
  headline: string;
  sub: string;
  cta: string;
  href: string;
  priceDollars: number;
  /** Machine-readable funnel stage for analytics. */
  stage: "consideration" | "decision" | "expansion";
}

const PAID_TIERS = ["pro", "business", "enterprise"];
const ACADEMY_MIN_MEMOS = 1;
const ACADEMY_MIN_DAYS_ACTIVE = 30;

/**
 * Returns the single most-relevant next ask for a user, or null if they're at
 * the top of the funnel and shouldn't be upsold.
 *
 * Order matters — first matching rule wins.
 */
function dealQs(deal: DealProgress): string {
  return `?dealId=${deal.id}&address=${encodeURIComponent(deal.address)}`;
}

/**
 * The single next step for ONE specific deal, forward-only along the gauntlet.
 * Returns null once the deal has cleared every per-deal step (caller then falls
 * back to the global funnel for expansion asks).
 */
export function getDealNextCTA(deal: DealProgress): NextCta | null {
  const qs = dealQs(deal);

  if (!deal.hasSimulated) {
    return {
      id: "simulator",
      headline: "Pressure-test the numbers",
      sub: "Run this target through the Deal Simulator — cash flow, debt service, and return on day one.",
      cta: "Open the Simulator",
      href: `/simulator${qs}`,
      priceDollars: 0,
      stage: "consideration",
    };
  }

  if (!deal.hasMemo) {
    return {
      id: "memo",
      headline: "Get the investment-grade verdict",
      sub: "Acquisition Memo: 15-section write-up on this target — financials, red flags, deal verdict.",
      cta: "Order the Memo — $129",
      href: `/acquisition-memo${qs}`,
      priceDollars: 129,
      stage: "decision",
    };
  }

  if (!deal.hasSba) {
    return {
      id: "sba",
      headline: "Walk into the bank ready",
      sub: "SBA Lender Pack for this deal: 5-yr proforma, DSCR, SBA 7(a) eligibility, cover memo.",
      cta: "Get the SBA Pack — $179",
      href: `/sba-lender-pack${qs}`,
      priceDollars: 179,
      stage: "decision",
    };
  }

  if (!deal.hasConsultation) {
    return {
      id: "consultation",
      headline: "Get the authoritative verdict",
      sub: "The WashBizHub Consultation: one advisor's BUY / HOLD / AVOID call on this project — market, financials, ops, risk, and a negotiation playbook on top of your numbers.",
      cta: "Get the Consultation — $399",
      href: `/washbizhub-consulting${qs}`,
      priceDollars: 399,
      stage: "decision",
    };
  }

  // Memo + SBA + Consultation in hand for this deal → drive it to close.
  return {
    id: "close",
    headline: "Take this deal to the closing table",
    sub: "Track diligence, valuation, and the path to close in My Laundromat with the live Pro toolkit.",
    cta: "Go Pro — $149/mo",
    href: "/pricing",
    priceDollars: 149,
    stage: "expansion",
  };
}

export function getNextCTA(state: NextCtaState, deal?: DealProgress): NextCta | null {
  const { tier, daysActive, memoCount, hasSba, hasBundle, hasAcademy } = state;
  const isPaidTier = PAID_TIERS.includes(tier.toLowerCase());

  // Deal-aware: when a specific target is in context, honor ITS next step first.
  if (deal) {
    const dealCta = getDealNextCTA(deal);
    if (dealCta) {
      // The Consultation is INCLUDED with Pro — reframe the paid ask as a free
      // "open it" nudge instead of a $199 buy for paid-tier users.
      if (dealCta.id === "consultation" && isPaidTier) {
        return {
          ...dealCta,
          headline: "Open your Consultation",
          sub: "Included with Pro — get the authoritative verdict on this project: market, financials, ops, risk, and a negotiation playbook.",
          cta: "Open your Consultation (included)",
          priceDollars: 0,
        };
      }
      // Once the deal is past every per-deal step, only keep the "close" ask if
      // the user isn't already paid; otherwise fall through to global expansion.
      if (!(dealCta.id === "close" && isPaidTier)) return dealCta;
    }
  }

  // Top of the funnel — owns everything that matters. Don't upsell.
  if (hasAcademy) return null;

  // Engaged Pro with at least one memo and 30+ days active → Academy.
  // (Same cohort as the email push; this is the in-page replacement for the
  // dismissed global banner.)
  if (isPaidTier && memoCount >= ACADEMY_MIN_MEMOS && daysActive >= ACADEMY_MIN_DAYS_ACTIVE) {
    return {
      id: "academy",
      headline: "You've run the numbers — now learn the doctrine",
      sub: "Doctrine Academy: 12 chapters + workshop + underwriting templates. Includes 1 year of Pro ($1,490 value).",
      cta: "Enroll for $499",
      href: "/doctrine",
      priceDollars: 499,
      stage: "expansion",
    };
  }

  // Active Pro user who hasn't earned the Academy ask yet.
  // If they've never run a Memo, nudge them toward the included feature — not an upsell,
  // just activating something they already paid for.
  if (isPaidTier) {
    if (memoCount === 0) {
      return {
        id: "memo",
        headline: "Run your first Acquisition Memo",
        sub: "Included with Pro — 15-section investment-grade write-up: CLEANBI score, financials, red flags, deal verdict.",
        cta: "Run a Memo (included with Pro)",
        href: "/acquisition-memo",
        priceDollars: 0,
        stage: "engagement",
      };
    }
    return null;
  }

  // Has memo + SBA (or bundle which contains both) → Go Pro for the live tools.
  if ((memoCount >= 1 && hasSba) || hasBundle) {
    return {
      id: "pro",
      headline: "Run the playbook on every deal",
      sub: "Pro unlocks unlimited CLEANBI, the live valuation dashboard, deal alerts, and 5 memos/month.",
      cta: "Go Pro — $149/mo",
      href: "/pricing",
      priceDollars: 149,
      stage: "decision",
    };
  }

  // Has memo but no SBA → cross-sell the SBA Lender Pack.
  if (memoCount >= 1) {
    return {
      id: "sba",
      headline: "Walk into the bank ready",
      sub: "SBA Lender Pack: 5-yr proforma, DSCR, SBA 7(a) eligibility, cover memo. Bank-ready for any 7(a) lender.",
      cta: "Get the SBA Pack — $179",
      href: "/sba-lender-pack",
      priceDollars: 179,
      stage: "decision",
    };
  }

  // Default: the memo is the entry point to paid. Don't fall into a money pit
  // before you make an offer.
  return {
    id: "memo",
    headline: "Don't fall into a money pit",
    sub: "Acquisition Memo: 15-section investment-grade write-up on any laundromat — CLEANBI score, financials, red flags, deal verdict.",
    cta: "Order a Memo — $129",
    href: "/acquisition-memo",
    priceDollars: 129,
    stage: "consideration",
  };
}
