import Stripe from "stripe";

const key = process.env.STRIPE_SECRET_KEY;
if (!key) { console.error("No STRIPE_SECRET_KEY"); process.exit(1); }
const stripe = new Stripe(key, { apiVersion: "2024-12-18.acacia" as any });

(async () => {
  // Idempotency — search for existing product first
  const existing = await stripe.products.search({
    query: `metadata['wbh_product']:'lite_memo'`,
  }).catch(() => ({ data: [] as any[] }));

  let product = existing.data[0];
  if (product) {
    console.log("Existing product:", product.id);
  } else {
    product = await stripe.products.create({
      name: "Acquisition Memo Lite",
      description: "Three-section verdict from the WashBizHub Acquisition Memo: BUY/PASS/NEGOTIATE recommendation, maximum offer cap, and risk register. Upgradeable to the full $249 14-section memo within 14 days for the difference.",
      metadata: { wbh_product: "lite_memo" },
    });
    console.log("Created product:", product.id);
  }

  // Look for existing $49 USD one-time price on this product
  const prices = await stripe.prices.list({ product: product.id, active: true, limit: 100 });
  let price = prices.data.find(p => p.unit_amount === 4900 && p.currency === "usd" && !p.recurring);
  if (price) {
    console.log("Existing price:", price.id);
  } else {
    price = await stripe.prices.create({
      product: product.id,
      unit_amount: 4900,
      currency: "usd",
      metadata: { wbh_product: "lite_memo" },
    });
    console.log("Created price:", price.id);
  }

  console.log("\n=== STRIPE_PRICE_LITE_MEMO=" + price.id + " ===");
})().catch(e => { console.error(e); process.exit(1); });
