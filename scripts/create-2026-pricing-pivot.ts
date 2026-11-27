/**
 * 2026 PRICING PIVOT — Stripe product/price creator.
 *
 * Creates the new prices that match shared/subscription-tiers.ts after the
 * May 2026 pivot:
 *   - Pro              $149/mo  + $1,490/yr
 *   - Broker / Elite   $299/mo  + $2,990/yr
 *   - Acquisition Memo $99 one-time
 *   - SBA Lender Pack  $149 one-time   (NEW product)
 *   - Doctrine Academy $499 one-time   (NEW product)
 *
 * Does NOT touch existing $79 Pro prices or $249 Memo prices — those stay
 * ACTIVE in Stripe so legacy subscribers keep their grandfather rate.
 *
 * Run:
 *   npx tsx scripts/create-2026-pricing-pivot.ts            # dry-run (default)
 *   npx tsx scripts/create-2026-pricing-pivot.ts --apply    # actually create
 *
 * After running with --apply, copy the printed env vars into your secrets.
 */
import Stripe from "stripe";

const APPLY = process.argv.includes("--apply");
const key = process.env.STRIPE_SECRET_KEY;
if (!key) { console.error("Missing STRIPE_SECRET_KEY"); process.exit(1); }
const isLive = key.startsWith("sk_live") || key.startsWith("rk_live");
const stripe = new Stripe(key, { apiVersion: "2024-12-18.acacia" as any });

type ProductSpec = {
  envVarBase: string;            // e.g. "STRIPE_MEMBERSHIP_PRO"
  name: string;
  description: string;
  metadata: Record<string, string>;
  monthly?: number;              // cents
  annual?: number;               // cents
  oneTime?: number;              // cents
};

// envVarBase intentionally REUSES the existing env var names server code already
// reads (STRIPE_MEMBERSHIP_PRO_MONTHLY_PRICE_ID etc). After clean-slate + create,
// just swap the secret values to the new IDs printed at the end and existing
// checkout flows continue to work with zero code edits.
const SPECS: ProductSpec[] = [
  {
    envVarBase: "STRIPE_MEMBERSHIP_PRO",
    name: "WashBizHub Pro",
    description: "Pro tier — unlimited CLEANBI, 5 Acquisition Memos/mo, Deal Alerts, dashboards. $149/mo or $1,490/yr.",
    metadata: { tier: "pro", category: "platform", pricing_era: "2026_pivot" },
    monthly: 14900,
    annual: 149000,
  },
  {
    envVarBase: "STRIPE_MEMBERSHIP_BUSINESS",
    name: "WashBizHub Broker / Elite",
    description: "Broker / Elite — everything in Pro plus ownership data, unlimited API, white-label PDFs, team seats. $299/mo or $2,990/yr.",
    metadata: { tier: "business", category: "platform", pricing_era: "2026_pivot" },
    monthly: 29900,
    annual: 299000,
  },
  {
    envVarBase: "STRIPE_ACQUISITION_MEMO",
    name: "Acquisition Memo",
    description: "15-section investment-grade deal memo for any US laundromat address. PDF + shareable link. $99 one-time.",
    metadata: { product: "acquisition_memo", category: "addon", pricing_era: "2026_pivot" },
    oneTime: 9900,
  },
  {
    envVarBase: "STRIPE_SBA_LENDER_PACK",
    name: "SBA Lender Pack",
    description: "Bank-ready SBA 7(a) loan packet: 5-year proforma, DSCR, sources & uses, sponsor bio, eligibility checklist, cover memo. $149 one-time.",
    metadata: { product: "sba_lender_pack", category: "addon", pricing_era: "2026_pivot" },
    oneTime: 14900,
  },
  {
    envVarBase: "STRIPE_DOCTRINE_ACADEMY",
    name: "Doctrine Academy",
    description: "12-chapter operator doctrine + acquisition workshop + underwriting templates + 1 year of WashBizHub Pro included. $499 one-time.",
    metadata: { product: "doctrine_academy", category: "addon", pricing_era: "2026_pivot", bundles: "pro_1yr" },
    oneTime: 49900,
  },
];

(async () => {
  console.log(`\n=== 2026 PRICING PIVOT ===`);
  console.log(`Stripe mode: ${isLive ? "LIVE" : "TEST"}`);
  console.log(`Mode: ${APPLY ? "APPLY (will create)" : "DRY-RUN (use --apply to create)"}\n`);

  if (APPLY && isLive) {
    console.log("⚠️  LIVE MODE — this will create real Stripe products and prices.");
    console.log("    Sleeping 5s — Ctrl+C to abort.\n");
    await new Promise(r => setTimeout(r, 5000));
  }

  const envOut: string[] = [];

  for (const spec of SPECS) {
    console.log(`\n→ ${spec.name}`);
    if (!APPLY) {
      if (spec.monthly) console.log(`   would create monthly $${(spec.monthly / 100).toFixed(2)}/mo`);
      if (spec.annual)  console.log(`   would create annual  $${(spec.annual / 100).toFixed(2)}/yr`);
      if (spec.oneTime) console.log(`   would create one-time $${(spec.oneTime / 100).toFixed(2)}`);
      continue;
    }
    try {
      const product = await stripe.products.create({
        name: spec.name,
        description: spec.description,
        metadata: spec.metadata,
      });
      console.log(`   ✅ product ${product.id}`);

      if (spec.monthly) {
        const p = await stripe.prices.create({
          product: product.id, unit_amount: spec.monthly, currency: "usd",
          recurring: { interval: "month" },
          metadata: { ...spec.metadata, billing: "monthly" },
        });
        console.log(`   ✅ monthly  ${p.id}  ($${spec.monthly / 100}/mo)`);
        envOut.push(`${spec.envVarBase}_MONTHLY_PRICE_ID=${p.id}`);
      }
      if (spec.annual) {
        const p = await stripe.prices.create({
          product: product.id, unit_amount: spec.annual, currency: "usd",
          recurring: { interval: "year" },
          metadata: { ...spec.metadata, billing: "annual" },
        });
        console.log(`   ✅ annual   ${p.id}  ($${spec.annual / 100}/yr)`);
        envOut.push(`${spec.envVarBase}_ANNUAL_PRICE_ID=${p.id}`);
      }
      if (spec.oneTime) {
        const p = await stripe.prices.create({
          product: product.id, unit_amount: spec.oneTime, currency: "usd",
          metadata: { ...spec.metadata, billing: "one_time" },
        });
        console.log(`   ✅ one-time ${p.id}  ($${spec.oneTime / 100})`);
        envOut.push(`${spec.envVarBase}_PRICE_ID=${p.id}`);
      }
    } catch (e: any) {
      console.error(`   ❌ ${e.message}`);
    }
  }

  if (APPLY && envOut.length) {
    console.log(`\n\n=== ENV VARS TO SET (paste into Replit Secrets) ===\n`);
    for (const line of envOut) console.log(line);
    console.log(`\nThen update server checkout to read these new vars instead of the legacy $79/$249 IDs.`);
    console.log(`The legacy STRIPE_MEMBERSHIP_PRO_MONTHLY_PRICE_ID / _ANNUAL_PRICE_ID stay set so existing subscribers don't break.`);
    console.log(`The /pricing-grandfather lock-in flow can read STRIPE_LEGACY_PRO_MONTHLY_PRICE_ID = <legacy $79 price id> and _ANNUAL = <legacy $799 price id>.\n`);
  } else if (!APPLY) {
    console.log(`\nDry-run complete. Re-run with --apply to actually create.\n`);
  }
})().catch(e => { console.error(e); process.exit(1); });
