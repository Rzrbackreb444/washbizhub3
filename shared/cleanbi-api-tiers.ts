/**
 * CLEANBI Public API — pricing tiers + credit packs.
 *
 * SINGLE SOURCE OF TRUTH for what the CLEANBI Public API costs and the
 * limits that come with each tier. Mirrors the doctrine in
 * shared/subscription-tiers.ts: Stripe price IDs live in env vars (NOT
 * here); this file owns labels, headline prices, and quota constants only.
 *
 * Two product lines:
 *   - MONTHLY SUBSCRIPTIONS — recurring, included call allowance, predictable
 *   - CREDIT PACKS          — one-time, top up a pay-as-you-go bucket
 *
 * Both modes share the `whiteLabelTenants` table (which already has
 * tier / creditBalance / dailyLimit / monthlyLimit / stripeSubscriptionId
 * columns). Subscriptions write `tier` + `stripeSubscriptionId` and set
 * dailyLimit/monthlyLimit. Credit packs only top up `creditBalance`.
 */

export const CLEANBI_API_MONTHLY_TIERS = {
  basic: {
    id: "basic" as const,
    label: "API Basic",
    priceMonthly: 99,
    priceYearly: 990, // 2 months free
    monthlyCallAllowance: 1_000,
    dailyLimit: 50,
    monthlyLimit: 1_000,
    rateLimit: 30, // requests per minute
    description: "1,000 API calls / month. Perfect for prototypes and small portfolio tools.",
    stripeProductEnvKey: "STRIPE_CLEANBI_API_BASIC_PRODUCT_ID",
    stripePriceMonthlyEnvKey: "STRIPE_CLEANBI_API_BASIC_PRICE_MONTHLY_ID",
    stripePriceYearlyEnvKey: "STRIPE_CLEANBI_API_BASIC_PRICE_YEARLY_ID",
  },
  pro: {
    id: "pro" as const,
    label: "API Pro",
    priceMonthly: 299,
    priceYearly: 2_990,
    monthlyCallAllowance: 5_000,
    dailyLimit: 250,
    monthlyLimit: 5_000,
    rateLimit: 60,
    description: "5,000 calls / month. Production tools and broker dashboards.",
    stripeProductEnvKey: "STRIPE_CLEANBI_API_PRO_PRODUCT_ID",
    stripePriceMonthlyEnvKey: "STRIPE_CLEANBI_API_PRO_PRICE_MONTHLY_ID",
    stripePriceYearlyEnvKey: "STRIPE_CLEANBI_API_PRO_PRICE_YEARLY_ID",
  },
  enterprise: {
    id: "enterprise" as const,
    label: "API Enterprise",
    priceMonthly: 499,
    priceYearly: 4_990,
    monthlyCallAllowance: 25_000,
    dailyLimit: 2_000,
    monthlyLimit: 25_000,
    rateLimit: 120,
    description: "25,000 calls / month. White-label, SLA, priority support.",
    stripeProductEnvKey: "STRIPE_CLEANBI_API_ENTERPRISE_PRODUCT_ID",
    stripePriceMonthlyEnvKey: "STRIPE_CLEANBI_API_ENTERPRISE_PRICE_MONTHLY_ID",
    stripePriceYearlyEnvKey: "STRIPE_CLEANBI_API_ENTERPRISE_PRICE_YEARLY_ID",
  },
} as const;

export const CLEANBI_API_CREDIT_PACKS = {
  starter: {
    id: "starter" as const,
    label: "100 Credits",
    price: 49,
    credits: 100,
    description: "Quick top-up. ~$0.49 per call. Never expires.",
    stripeProductEnvKey: "STRIPE_CLEANBI_API_PACK_STARTER_PRODUCT_ID",
    stripePriceEnvKey: "STRIPE_CLEANBI_API_PACK_STARTER_PRICE_ID",
  },
  growth: {
    id: "growth" as const,
    label: "500 Credits",
    price: 199,
    credits: 500,
    description: "Best value for testing. ~$0.40 per call. Never expires.",
    stripeProductEnvKey: "STRIPE_CLEANBI_API_PACK_GROWTH_PRODUCT_ID",
    stripePriceEnvKey: "STRIPE_CLEANBI_API_PACK_GROWTH_PRICE_ID",
  },
  bulk: {
    id: "bulk" as const,
    label: "2,500 Credits",
    price: 799,
    credits: 2_500,
    description: "Bulk research. ~$0.32 per call. Never expires.",
    stripeProductEnvKey: "STRIPE_CLEANBI_API_PACK_BULK_PRODUCT_ID",
    stripePriceEnvKey: "STRIPE_CLEANBI_API_PACK_BULK_PRICE_ID",
  },
} as const;

export type CleanbiApiMonthlyTierId = keyof typeof CLEANBI_API_MONTHLY_TIERS;
export type CleanbiApiCreditPackId = keyof typeof CLEANBI_API_CREDIT_PACKS;

export const CLEANBI_API_ENDPOINT_COSTS = {
  "/cleanbi/score": 1,
  "/cleanbi/analyze": 5,
  "/cleanbi/competitors": 2,
  "/cleanbi/demographics": 2,
} as const;

export function getMonthlyTier(id: string): typeof CLEANBI_API_MONTHLY_TIERS[CleanbiApiMonthlyTierId] | null {
  return (CLEANBI_API_MONTHLY_TIERS as any)[id] ?? null;
}

export function getCreditPack(id: string): typeof CLEANBI_API_CREDIT_PACKS[CleanbiApiCreditPackId] | null {
  return (CLEANBI_API_CREDIT_PACKS as any)[id] ?? null;
}
