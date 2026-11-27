/**
 * STRIPE CLEAN SLATE — archive every active product + price so we can
 * rebuild from scratch with only the 2026 pivot SKUs.
 *
 * Stripe does NOT permit hard-delete of prices/products that have ever
 * been used in a transaction. Archive (active: false) is the practical
 * equivalent: existing subscriptions keep billing on archived prices, but
 * new checkouts against them fail.
 *
 * Run order for the full 2026 pivot:
 *   1.  npx tsx scripts/stripe-clean-slate.ts                    (DRY-RUN — lists everything)
 *   2.  npx tsx scripts/stripe-clean-slate.ts --apply            (archive everything)
 *   3.  npx tsx scripts/create-2026-pricing-pivot.ts --apply     (create the 5 new products)
 *   4.  Copy printed env vars into Replit Secrets
 *   5.  Remove every legacy STRIPE_*_PRICE_ID secret that no longer
 *       maps to an active product (otherwise sitewide checkouts will 500)
 *   6.  Restart the app
 *
 * SAFETY:
 *   - Defaults to dry-run. --apply required to mutate.
 *   - In LIVE mode, sleeps 8s before mutating so you can Ctrl+C.
 *   - Skips prices already archived. Skips products already archived.
 *   - Existing subscribers on archived prices KEEP billing — that's how
 *     Stripe is designed. The grandfather $79/$249 buyers stay safe.
 *
 * EXCLUSIONS:
 *   - Pass --keep-tag <tag> to skip products whose metadata.pricing_era
 *     equals <tag>. Useful AFTER step 3 if you re-run for cleanup:
 *       npx tsx scripts/stripe-clean-slate.ts --apply --keep-tag 2026_pivot
 */
import Stripe from "stripe";

const APPLY = process.argv.includes("--apply");
const keepTagIdx = process.argv.indexOf("--keep-tag");
const KEEP_TAG = keepTagIdx >= 0 ? process.argv[keepTagIdx + 1] : null;

const key = process.env.STRIPE_SECRET_KEY;
if (!key) { console.error("Missing STRIPE_SECRET_KEY"); process.exit(1); }
const isLive = key.startsWith("sk_live") || key.startsWith("rk_live");
const stripe = new Stripe(key, { apiVersion: "2024-12-18.acacia" as any });

async function* paginateProducts() {
  let starting_after: string | undefined;
  while (true) {
    const page = await stripe.products.list({ limit: 100, active: true, starting_after });
    for (const p of page.data) yield p;
    if (!page.has_more) return;
    starting_after = page.data[page.data.length - 1]?.id;
  }
}

async function* paginatePricesFor(productId: string) {
  let starting_after: string | undefined;
  while (true) {
    const page = await stripe.prices.list({ product: productId, limit: 100, active: true, starting_after });
    for (const p of page.data) yield p;
    if (!page.has_more) return;
    starting_after = page.data[page.data.length - 1]?.id;
  }
}

(async () => {
  console.log(`\n=== STRIPE CLEAN SLATE ===`);
  console.log(`Stripe mode : ${isLive ? "LIVE 🔴" : "TEST"}`);
  console.log(`Mode        : ${APPLY ? "APPLY (will archive)" : "DRY-RUN"}`);
  if (KEEP_TAG) console.log(`Keep tag    : metadata.pricing_era === "${KEEP_TAG}"`);
  console.log("");

  if (APPLY && isLive) {
    console.log("⚠️  LIVE MODE archive — this will deactivate every active product + price.");
    console.log("    Existing subscriptions keep billing. New checkouts against archived");
    console.log("    prices will fail until env vars are repointed to the new products.");
    console.log("    Sleeping 8s — Ctrl+C now to abort.\n");
    await new Promise(r => setTimeout(r, 8000));
  }

  let productsKept = 0;
  let productsArchived = 0;
  let pricesArchived = 0;
  let errors = 0;

  for await (const product of paginateProducts()) {
    const tag = (product.metadata as any)?.pricing_era;
    if (KEEP_TAG && tag === KEEP_TAG) {
      console.log(`KEEP   product ${product.id}  ${product.name}  (pricing_era=${tag})`);
      productsKept++;
      continue;
    }

    // Archive prices first
    let pricesOnThisProduct = 0;
    for await (const price of paginatePricesFor(product.id)) {
      pricesOnThisProduct++;
      const priceTag = (price.metadata as any)?.pricing_era;
      if (KEEP_TAG && priceTag === KEEP_TAG) {
        console.log(`  KEEP   price ${price.id}  (pricing_era=${priceTag})`);
        continue;
      }
      const amt = price.unit_amount != null ? `$${(price.unit_amount / 100).toFixed(2)}` : "var";
      const recurring = price.recurring ? `/${price.recurring.interval}` : " one-time";
      const label = `${amt}${recurring}`;
      if (!APPLY) {
        console.log(`  would archive price ${price.id.padEnd(32)} ${label}`);
        continue;
      }
      try {
        await stripe.prices.update(price.id, { active: false });
        console.log(`  archived price ${price.id.padEnd(32)} ${label}`);
        pricesArchived++;
      } catch (e: any) {
        console.error(`  ❌ price ${price.id}: ${e.message}`);
        errors++;
      }
    }

    if (!APPLY) {
      console.log(`would archive product ${product.id}  ${product.name}  (${pricesOnThisProduct} prices)`);
      continue;
    }
    try {
      await stripe.products.update(product.id, { active: false });
      console.log(`archived product ${product.id}  ${product.name}`);
      productsArchived++;
    } catch (e: any) {
      console.error(`❌ product ${product.id}: ${e.message}`);
      errors++;
    }
  }

  console.log(`\n=== SUMMARY ===`);
  if (APPLY) {
    console.log(`Products archived: ${productsArchived}`);
    console.log(`Prices archived  : ${pricesArchived}`);
    if (productsKept) console.log(`Products kept    : ${productsKept} (matched --keep-tag)`);
    if (errors) console.log(`Errors           : ${errors}`);
    console.log(`\nNext: run scripts/create-2026-pricing-pivot.ts --apply to create the 5 new products.`);
  } else {
    console.log(`Dry-run complete. Re-run with --apply to actually archive.`);
  }
})().catch(e => { console.error(e); process.exit(1); });
