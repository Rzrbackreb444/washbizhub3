/**
 * Raise Acquisition Memo $99 → $129 and SBA Lender Pack $149 → $179.
 *
 * Creates NEW Stripe products + prices in LIVE mode. The old products stay
 * ACTIVE in Stripe so any in-flight checkout session completes at the old
 * price (grandfather). After --apply, swap these two env vars to the new
 * price IDs, then update shared/subscription-tiers.ts constants in the
 * same PR so receipt/cross-sell copy matches what Stripe charges:
 *
 *   STRIPE_ACQUISITION_MEMO_PRICE_ID  → <new $129 price>
 *   STRIPE_SBA_LENDER_PACK_PRICE_ID   → <new $179 price>
 *
 * Run:
 *   npx tsx scripts/raise-memo-sba-2026-05.ts            # dry-run
 *   npx tsx scripts/raise-memo-sba-2026-05.ts --apply    # create in LIVE
 */
import Stripe from "stripe";

const APPLY = process.argv.includes("--apply");
const key = process.env.STRIPE_SECRET_KEY;
if (!key) { console.error("Missing STRIPE_SECRET_KEY"); process.exit(1); }
const isLive = key.startsWith("sk_live") || key.startsWith("rk_live");
const stripe = new Stripe(key, { apiVersion: "2024-12-18.acacia" as any });

type Spec = {
  envVar: string;
  productName: string;
  description: string;
  metadata: Record<string, string>;
  unitAmountCents: number;
};

const SPECS: Spec[] = [
  {
    envVar: "STRIPE_ACQUISITION_MEMO_PRICE_ID",
    productName: "Acquisition Memo",
    description: "15-section investment-grade deal memo for any US laundromat address. PDF + shareable link. $129 one-time.",
    metadata: { product: "acquisition_memo", category: "addon", pricing_era: "2026_05_raise", supersedes: "memo_99" },
    unitAmountCents: 12900,
  },
  {
    envVar: "STRIPE_SBA_LENDER_PACK_PRICE_ID",
    productName: "SBA Lender Pack",
    description: "Bank-ready SBA 7(a) loan packet: 5-year proforma, DSCR, sources & uses, sponsor bio, eligibility checklist, cover memo. $179 one-time.",
    metadata: { product: "sba_lender_pack", category: "addon", pricing_era: "2026_05_raise", supersedes: "sba_149" },
    unitAmountCents: 17900,
  },
];

console.log(`\n=== Raise Memo + SBA prices ===`);
console.log(`Mode: ${isLive ? "LIVE" : "TEST"}`);
console.log(`${APPLY ? "APPLY (will create products/prices)" : "DRY RUN (pass --apply to create)"}\n`);

const results: Array<{ envVar: string; priceId: string; productId: string; amount: number }> = [];

for (const spec of SPECS) {
  console.log(`--- ${spec.productName} → $${spec.unitAmountCents / 100} ---`);
  if (!APPLY) {
    console.log(`  [DRY] would create product "${spec.productName}" + one-time price ${spec.unitAmountCents} usd`);
    console.log(`  [DRY] would set env: ${spec.envVar}=<new_price_id>\n`);
    continue;
  }
  const product = await stripe.products.create({
    name: spec.productName,
    description: spec.description,
    metadata: spec.metadata,
  });
  const price = await stripe.prices.create({
    product: product.id,
    currency: "usd",
    unit_amount: spec.unitAmountCents,
    metadata: spec.metadata,
  });
  console.log(`  ✓ product: ${product.id}`);
  console.log(`  ✓ price:   ${price.id}`);
  console.log(`  → set env: ${spec.envVar}=${price.id}\n`);
  results.push({ envVar: spec.envVar, priceId: price.id, productId: product.id, amount: spec.unitAmountCents });
}

if (APPLY && results.length > 0) {
  console.log(`\n=== ENV VARS TO UPDATE ===`);
  for (const r of results) console.log(`${r.envVar}=${r.priceId}`);
  console.log(`\nAfter swapping env, update constants in shared/subscription-tiers.ts:`);
  console.log(`  ACQUISITION_MEMO_PRICE_CENTS = 12900 / DOLLARS = 129`);
  console.log(`  SBA_LENDER_PACK_PRICE_CENTS  = 17900 / DOLLARS = 179`);
  console.log(`Then run: node scripts/verify-active-prices.mjs`);
}
