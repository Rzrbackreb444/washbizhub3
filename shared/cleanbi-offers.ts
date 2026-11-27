/**
 * CLEANBI offer catalog.
 *
 * This module is pure data so the server and browser can render the same
 * offer language. The server remains authoritative for checkout amount,
 * fulfillment, and entitlement decisions.
 */

export type CleanbiOfferId =
  | "cleanbi_sample"
  | "cleanbi_quick_look"
  | "cleanbi_full_report"
  | "acquisition_memo"
  | "buyer_bundle"
  | "pro";

export type CleanbiFulfillmentMode =
  | "sample"
  | "quick_look"
  | "full_report"
  | "acquisition_memo"
  | "buyer_bundle"
  | "subscription";

export interface CleanbiOffer {
  readonly id: CleanbiOfferId;
  readonly name: string;
  readonly shortName: string;
  readonly description: string;
  readonly priceInCents: number;
  readonly currency: "usd";
  readonly priceLabel: string;
  readonly billingLabel: string;
  readonly fulfillmentMode: CleanbiFulfillmentMode;
  readonly reportType?: "cleanbi_location" | "acquisition_memo" | "buyer_bundle";
  readonly features: readonly string[];
  readonly active: boolean;
  readonly explorerVisible: boolean;
  readonly pricingVisible: boolean;
  readonly emailVisible: boolean;
  readonly ssrVisible: boolean;
  readonly buyerQuestion?: string;
}

export const CLEANBI_OFFERS: Readonly<Record<CleanbiOfferId, CleanbiOffer>> = {
  cleanbi_sample: {
    id: "cleanbi_sample",
    name: "CLEANBI Sample Report",
    shortName: "Fixed Sample",
    description: "A fixed showcase report demonstrating the CLEANBI buyer-intelligence methodology.",
    priceInCents: 0,
    currency: "usd",
    priceLabel: "Free",
    billingLabel: "Fixed showcase report",
    fulfillmentMode: "sample",
    features: ["Fixed showcase report", "Methodology and sources", "No custom address analysis"],
    active: true,
    explorerVisible: true,
    pricingVisible: true,
    emailVisible: true,
    ssrVisible: true,
  },
  cleanbi_quick_look: {
    id: "cleanbi_quick_look",
    name: "CLEANBI Quick Look",
    shortName: "Quick Look",
    description: "Paid shortlist screening for one custom laundromat address.",
    priceInCents: 3900,
    currency: "usd",
    priceLabel: "$39",
    billingLabel: "One address · web result · no PDF",
    fulfillmentMode: "quick_look",
    reportType: "cleanbi_location",
    features: [
      "Paid shortlist screening",
      "Evidence-backed location signals",
      "Reduced web result",
      "No PDF generation",
    ],
    active: true,
    explorerVisible: true,
    pricingVisible: true,
    emailVisible: true,
    ssrVisible: true,
    buyerQuestion: "Should I keep this on my shortlist?",
  },
  cleanbi_full_report: {
    id: "cleanbi_full_report",
    name: "CLEANBI Full Buyer Report",
    shortName: "Full Buyer Report",
    description: "The complete custom 17-factor buyer report for one laundromat address.",
    priceInCents: 7900,
    currency: "usd",
    priceLabel: "$79",
    billingLabel: "One address · web result + PDF",
    fulfillmentMode: "full_report",
    reportType: "cleanbi_location",
    features: [
      "Full custom 17-factor buyer report",
      "Demographics and competition evidence",
      "Location risks and opportunity signals",
      "Web result plus downloadable PDF",
    ],
    active: true,
    explorerVisible: true,
    pricingVisible: true,
    emailVisible: true,
    ssrVisible: true,
    buyerQuestion: "Should I pursue this deal?",
  },
  acquisition_memo: {
    id: "acquisition_memo",
    name: "Acquisition Memo",
    shortName: "Acquisition Memo",
    description: "Deal-level underwriting and negotiation layer for a specific laundromat opportunity.",
    priceInCents: 12900,
    currency: "usd",
    priceLabel: "$129",
    billingLabel: "One deal · premium memo",
    fulfillmentMode: "acquisition_memo",
    reportType: "acquisition_memo",
    features: ["Deal underwriting", "Negotiation playbook", "Maximum offer cap", "Premium PDF"],
    active: true,
    explorerVisible: false,
    pricingVisible: true,
    emailVisible: true,
    ssrVisible: true,
  },
  buyer_bundle: {
    id: "buyer_bundle",
    name: "Buyer Bundle",
    shortName: "Buyer Bundle",
    description: "Acquisition Memo plus the SBA Lender Pack for a purchase-ready buyer.",
    priceInCents: 24900,
    currency: "usd",
    priceLabel: "$249",
    billingLabel: "One deal · memo + lender pack",
    fulfillmentMode: "buyer_bundle",
    reportType: "buyer_bundle",
    features: ["Acquisition Memo", "SBA Lender Pack", "Buyer-ready documentation"],
    active: true,
    explorerVisible: false,
    pricingVisible: true,
    emailVisible: true,
    ssrVisible: true,
  },
  pro: {
    id: "pro",
    name: "WashBizHub Pro",
    shortName: "Pro",
    description: "Repeat-use access for active laundromat buyers and operators.",
    priceInCents: 14900,
    currency: "usd",
    priceLabel: "$149/mo",
    billingLabel: "Monthly subscription",
    fulfillmentMode: "subscription",
    features: [
      "Unlimited CLEANBI access",
      "Competitor mapping",
      "Acquisition Memo allowance",
      "Buyer/operator dashboard",
    ],
    active: true,
    explorerVisible: false,
    pricingVisible: true,
    emailVisible: true,
    ssrVisible: true,
  },
};

export const CLEANBI_PRIMARY_OFFER_IDS = [
  "cleanbi_full_report",
  "cleanbi_quick_look",
] as const satisfies readonly CleanbiOfferId[];

export function getCleanbiOffer(offerId: string | null | undefined): CleanbiOffer | null {
  if (!offerId || !(offerId in CLEANBI_OFFERS)) return null;
  return CLEANBI_OFFERS[offerId as CleanbiOfferId];
}

export function isActiveCleanbiOffer(
  offerId: string | null | undefined,
): offerId is CleanbiOfferId {
  return Boolean(getCleanbiOffer(offerId)?.active);
}

export function getCleanbiExplorerOffers(): readonly CleanbiOffer[] {
  return CLEANBI_PRIMARY_OFFER_IDS
    .map((offerId) => CLEANBI_OFFERS[offerId])
    .filter((offer) => offer.active && offer.explorerVisible);
}

export function formatCleanbiPrice(offer: CleanbiOffer): string {
  return offer.priceLabel;
}