/**
 * Creates the two hand-touched premium SKUs in Stripe:
 *   - Landlord Prospectus — $299 one-time
 *   - Project Binder      — $1,499 one-time
 *
 * Dry-run by default. Pass --apply to actually create the products + prices.
 *
 *   npx tsx scripts/create-hand-touched-skus-2026.ts          (dry run)
 *   npx tsx scripts/create-hand-touched-skus-2026.ts --apply  (creates products + prices)
 *
 * After --apply, the script prints the env vars to set in Secrets:
 *   STRIPE_LANDLORD_PROSPECTUS_PRICE_ID=price_xxx
 *   STRIPE_PROJECT_BINDER_PRICE_ID=price_xxx
 */
import Stripe from "stripe";
import {
  LANDLORD_PROSPECTUS_PRICE_CENTS,
  LANDLORD_PROSPECTUS_PRICE_DOLLARS,
  PROJECT_BINDER_PRICE_CENTS,
  PROJECT_BINDER_PRICE_DOLLARS,
} from "../shared/subscription-tiers";

const APPLY = process.argv.includes("--apply");

const STRIPE_KEY = process.env.STRIPE_SECRET_KEY;
if (!STRIPE_KEY) {
  console.error("[create-hand-touched-skus] STRIPE_SECRET_KEY missing.");
  process.exit(1);
}

const stripe = new Stripe(STRIPE_KEY, { apiVersion: "2025-05-28.basil" as any });

const SKUS = [
  {
    key: "LANDLORD_PROSPECTUS",
    productName: "Landlord Prospectus",
    description:
      "Hand-reviewed lease-negotiation packet for laundromat operators. Founder-signed cover. Demographic anchor-tenant case, daypart traffic analysis, sales-per-sqft vs typical retail, recession resilience, utility infrastructure value, lease economics. 48-hour turnaround. Reviewed by Nick, 3rd-generation laundromat owner.",
    amount: LANDLORD_PROSPECTUS_PRICE_CENTS,
    dollars: LANDLORD_PROSPECTUS_PRICE_DOLLARS,
    metadata: { type: "one_time", product: "landlord_prospectus", launch: "2026-05" },
  },
  {
    key: "PROJECT_BINDER",
    productName: "Project Binder",
    description:
      "Founder-co-authored premium deal package. Includes 30-minute intake call, 5-day turnaround, 1-hour revision call. Branded binder PDF + editable Google Doc copy. Built for serious laundromat acquisitions and lender presentations. Reviewed by Nick, WashBizHub founder, 3rd-generation laundromat owner.",
    amount: PROJECT_BINDER_PRICE_CENTS,
    dollars: PROJECT_BINDER_PRICE_DOLLARS,
    metadata: { type: "one_time", product: "project_binder", launch: "2026-05" },
  },
];

async function run() {
  const mode = APPLY ? "LIVE APPLY" : "DRY RUN (pass --apply to create)";
  console.log(`\n=== Hand-touched SKU creation — ${mode} ===\n`);

  const results: Array<{ key: string; productId: string; priceId: string }> = [];

  for (const sku of SKUS) {
    console.log(`→ ${sku.productName} — $${sku.dollars} (${sku.amount} cents)`);

    if (!APPLY) {
      console.log(`  [dry-run] would create product + price`);
      continue;
    }

    const product = await stripe.products.create({
      name: sku.productName,
      description: sku.description,
      metadata: sku.metadata,
    });
    const price = await stripe.prices.create({
      product: product.id,
      unit_amount: sku.amount,
      currency: "usd",
      metadata: sku.metadata,
    });
    console.log(`  product:  ${product.id}`);
    console.log(`  price:    ${price.id}`);
    results.push({ key: sku.key, productId: product.id, priceId: price.id });
  }

  if (APPLY) {
    console.log(`\n=== Set these in Replit Secrets ===\n`);
    for (const r of results) {
      console.log(`STRIPE_${r.key}_PRICE_ID=${r.priceId}`);
    }
    console.log(`\nThen restart workflows so the routes pick up the new env vars.\n`);
  }
}

run().catch((err) => {
  console.error("[create-hand-touched-skus] FAILED:", err?.message || err);
  process.exit(1);
});
