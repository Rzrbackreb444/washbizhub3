/**
 * 2026-06 PRICING PIVOT — raise the two recurring subscription tiers.
 *
 *   WashBizHub Pro:          $149/mo → $199/mo   ($1,490/yr → $1,990/yr)
 *   WashBizHub Broker/Elite: $299/mo → $399/mo   ($2,990/yr → $3,990/yr)
 *
 * Creates NEW Stripe products + recurring prices in LIVE mode. The OLD prices
 * stay ACTIVE in Stripe so existing subscribers keep their grandfathered rate
 * and any in-flight checkout completes cleanly. After --apply, swap these env
 * vars to the new price IDs (via Replit Secrets), then confirm the SoT in
 * shared/subscription-tiers.ts already matches ($199/$399 — done in this PR):
 *
 *   STRIPE_MEMBERSHIP_PRO_MONTHLY_PRICE_ID       → <new $199/mo price>
 *   STRIPE_MEMBERSHIP_PRO_ANNUAL_PRICE_ID        → <new $1,990/yr price>
 *   STRIPE_MEMBERSHIP_BUSINESS_MONTHLY_PRICE_ID  → <new $399/mo price>
 *   STRIPE_MEMBERSHIP_BUSINESS_ANNUAL_PRICE_ID   → <new $3,990/yr price>
 *
 * NOTE: Academy ($999), Consultation ($399), CLEANBI report ($79) and the
 * Landlord Prospectus ($299) all use inline `price_data` (no fixed price ID),
 * so they need NO Stripe object here — the SoT/code constants drive them.
 *
 * Run:
 *   npx tsx scripts/create-2026-06-pricing-pivot.ts            # dry-run
 *   npx tsx scripts/create-2026-06-pricing-pivot.ts --apply    # create in LIVE
 */
import Stripe from "stripe";

const APPLY = process.argv.includes("--apply");
const key = process.env.STRIPE_SECRET_KEY;
if (!key) { console.error("Missing STRIPE_SECRET_KEY"); process.exit(1); }
const isLive = key.startsWith("sk_live") || key.startsWith("rk_live");
const stripe = new Stripe(key, { apiVersion: "2024-12-18.acacia" as any });

type PriceSpec = {
  envVar: string;
  interval: "month" | "year";
  unitAmountCents: number;
};

type ProductSpec = {
  productName: string;
  description: string;
  metadata: Record<string, string>;
  prices: PriceSpec[];
};

const SPECS: ProductSpec[] = [
  {
    productName: "WashBizHub Pro",
    description: "Unlimited CLEANBI, 5 Acquisition Memos/mo, Deal Alerts, competitor maps, full PDFs, My Laundromat dashboard. $199/mo or $1,990/yr.",
    metadata: { tier: "pro", category: "subscription", pricing_era: "2026_06_pivot", supersedes: "pro_149" },
    prices: [
      { envVar: "STRIPE_MEMBERSHIP_PRO_MONTHLY_PRICE_ID", interval: "month", unitAmountCents: 19900 },
      { envVar: "STRIPE_MEMBERSHIP_PRO_ANNUAL_PRICE_ID", interval: "year", unitAmountCents: 199000 },
    ],
  },
  {
    productName: "WashBizHub Broker / Elite",
    description: "Everything in Pro plus portfolio/broker tooling for multi-unit operators. $399/mo or $3,990/yr.",
    metadata: { tier: "business", category: "subscription", pricing_era: "2026_06_pivot", supersedes: "business_299" },
    prices: [
      { envVar: "STRIPE_MEMBERSHIP_BUSINESS_MONTHLY_PRICE_ID", interval: "month", unitAmountCents: 39900 },
      { envVar: "STRIPE_MEMBERSHIP_BUSINESS_ANNUAL_PRICE_ID", interval: "year", unitAmountCents: 399000 },
    ],
  },
];

console.log(`\n=== 2026-06 Pricing Pivot (Pro + Broker/Elite) ===`);
console.log(`Mode: ${isLive ? "LIVE" : "TEST"}`);
console.log(`${APPLY ? "APPLY (will create products/prices)" : "DRY RUN (pass --apply to create)"}\n`);

const results: Array<{ envVar: string; priceId: string }> = [];

for (const spec of SPECS) {
  console.log(`--- ${spec.productName} ---`);
  if (!APPLY) {
    for (const p of spec.prices) {
      console.log(`  [DRY] would create ${p.interval}ly price ${p.unitAmountCents} usd → ${p.envVar}`);
    }
    console.log("");
    continue;
  }
  const product = await stripe.products.create({
    name: spec.productName,
    description: spec.description,
    metadata: spec.metadata,
  });
  console.log(`  ✓ product: ${product.id}`);
  for (const p of spec.prices) {
    const price = await stripe.prices.create({
      product: product.id,
      currency: "usd",
      unit_amount: p.unitAmountCents,
      recurring: { interval: p.interval },
      metadata: { ...spec.metadata, interval: p.interval },
    });
    console.log(`  ✓ ${p.interval}ly price: ${price.id} ($${p.unitAmountCents / 100})`);
    console.log(`    → set env: ${p.envVar}=${price.id}`);
    results.push({ envVar: p.envVar, priceId: price.id });
  }
  console.log("");
}

if (APPLY && results.length > 0) {
  console.log(`\n=== ENV VARS TO UPDATE (Replit Secrets) ===`);
  for (const r of results) console.log(`${r.envVar}=${r.priceId}`);
  console.log(`\nOld prices remain ACTIVE for grandfathered subscribers + in-flight checkouts.`);
  console.log(`Then run: npx tsx scripts/audit-stripe-products.ts`);
}
