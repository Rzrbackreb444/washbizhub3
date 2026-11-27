/**
 * Create CLEANBI Public API Stripe products + prices in LIVE mode.
 *
 * Idempotent: looks up products by metadata.cleanbi_api_sku first; only
 * creates what's missing. Reads tier specs from shared/cleanbi-api-tiers.ts
 * (single source of truth) so we never drift.
 *
 * Run:
 *   npx tsx scripts/create-cleanbi-api-products-2026.ts            # dry run
 *   npx tsx scripts/create-cleanbi-api-products-2026.ts --apply    # write
 *
 * After --apply: copy the printed `STRIPE_CLEANBI_API_*` env var lines into
 * Replit Secrets, then restart the workflow.
 */

import Stripe from "stripe";
import {
  CLEANBI_API_MONTHLY_TIERS,
  CLEANBI_API_CREDIT_PACKS,
} from "../shared/cleanbi-api-tiers";

const APPLY = process.argv.includes("--apply");
const stripeKey = process.env.STRIPE_SECRET_KEY;
if (!stripeKey) {
  console.error("STRIPE_SECRET_KEY missing.");
  process.exit(1);
}
const stripe = new Stripe(stripeKey, { apiVersion: "2024-06-20" as any });

async function findProductBySku(sku: string): Promise<Stripe.Product | null> {
  // Stripe doesn't support metadata search on the standard product list, so
  // we paginate. The product set we care about is tiny — fine for a one-shot
  // creation script.
  for await (const product of stripe.products.list({ active: true, limit: 100 })) {
    if (product.metadata?.cleanbi_api_sku === sku) return product;
  }
  return null;
}

async function ensureProduct(args: {
  sku: string;
  name: string;
  description: string;
}): Promise<{ product: Stripe.Product; created: boolean }> {
  const existing = await findProductBySku(args.sku);
  if (existing) return { product: existing, created: false };
  if (!APPLY) {
    return {
      product: {
        id: `(would-create-${args.sku})`,
        name: args.name,
      } as any,
      created: true,
    };
  }
  const product = await stripe.products.create({
    name: args.name,
    description: args.description,
    metadata: { cleanbi_api_sku: args.sku, product_line: "cleanbi_api" },
  });
  return { product, created: true };
}

async function ensurePrice(args: {
  product: string;
  amountUsd: number;
  recurring?: "month" | "year";
  lookupKey: string;
}): Promise<Stripe.Price | { id: string }> {
  // Reuse if same product + same amount + same recurrence already exists.
  const existing = await stripe.prices.list({
    product: args.product,
    active: true,
    limit: 100,
  });
  const match = existing.data.find(
    (p) =>
      p.unit_amount === args.amountUsd * 100 &&
      (args.recurring ? p.recurring?.interval === args.recurring : !p.recurring),
  );
  if (match) return match;
  if (!APPLY) return { id: `(would-create-price-${args.lookupKey})` };
  return await stripe.prices.create({
    product: args.product,
    currency: "usd",
    unit_amount: args.amountUsd * 100,
    ...(args.recurring ? { recurring: { interval: args.recurring } } : {}),
    lookup_key: args.lookupKey,
    metadata: { cleanbi_api_lookup_key: args.lookupKey },
  });
}

async function main() {
  console.log(`\n${APPLY ? "🟢 APPLY" : "🟡 DRY RUN"} — CLEANBI Public API products\n`);
  const envLines: string[] = [];

  // Monthly subscription tiers — both monthly + yearly price for each.
  for (const tier of Object.values(CLEANBI_API_MONTHLY_TIERS)) {
    const sku = `cleanbi_api_${tier.id}`;
    const { product, created } = await ensureProduct({
      sku,
      name: `CLEANBI API — ${tier.label}`,
      description: tier.description,
    });
    console.log(`${created ? "+" : "·"} ${product.id}  ${product.name ?? tier.label}`);

    const monthly = await ensurePrice({
      product: product.id,
      amountUsd: tier.priceMonthly,
      recurring: "month",
      lookupKey: `${sku}_monthly`,
    });
    const yearly = await ensurePrice({
      product: product.id,
      amountUsd: tier.priceYearly,
      recurring: "year",
      lookupKey: `${sku}_yearly`,
    });
    console.log(`    monthly $${tier.priceMonthly}/mo → ${monthly.id}`);
    console.log(`    yearly  $${tier.priceYearly}/yr → ${yearly.id}`);

    envLines.push(`${tier.stripeProductEnvKey}=${product.id}`);
    envLines.push(`${tier.stripePriceMonthlyEnvKey}=${monthly.id}`);
    envLines.push(`${tier.stripePriceYearlyEnvKey}=${yearly.id}`);
  }

  // Credit packs — one-time, no recurrence.
  for (const pack of Object.values(CLEANBI_API_CREDIT_PACKS)) {
    const sku = `cleanbi_api_pack_${pack.id}`;
    const { product, created } = await ensureProduct({
      sku,
      name: `CLEANBI API — ${pack.label}`,
      description: pack.description,
    });
    console.log(`${created ? "+" : "·"} ${product.id}  ${product.name ?? pack.label}`);

    const price = await ensurePrice({
      product: product.id,
      amountUsd: pack.price,
      lookupKey: `${sku}_once`,
    });
    console.log(`    one-time $${pack.price} → ${price.id}`);

    envLines.push(`${pack.stripeProductEnvKey}=${product.id}`);
    envLines.push(`${pack.stripePriceEnvKey}=${price.id}`);
  }

  console.log(`\n${APPLY ? "Copy these into Replit Secrets:" : "Would set these env vars:"}\n`);
  envLines.forEach((l) => console.log("  " + l));
  if (!APPLY) console.log("\nRe-run with --apply to actually create products.\n");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
