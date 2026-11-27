import Stripe from "stripe";
const s = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-12-18.acacia" as any });
const KEYS = ["STRIPE_MEMBERSHIP_PRO_MONTHLY_PRICE_ID","STRIPE_MEMBERSHIP_PRO_ANNUAL_PRICE_ID","STRIPE_MEMBERSHIP_BUSINESS_MONTHLY_PRICE_ID","STRIPE_MEMBERSHIP_BUSINESS_ANNUAL_PRICE_ID","STRIPE_ACQUISITION_MEMO_PRICE_ID","STRIPE_SBA_LENDER_PACK_PRICE_ID","STRIPE_DOCTRINE_ACADEMY_PRICE_ID","STRIPE_LISTING_BASIC_PRICE_ID","STRIPE_LISTING_SHOWCASE_PRICE_ID","STRIPE_LISTING_DIAMOND_PRICE_ID","STRIPE_LEADS_PACK10_PRICE_ID","STRIPE_LEADS_UNLIMITED_MONTHLY_PRICE_ID","STRIPE_LARRY_STRATEGY_SESSION_PRICE_ID","STRIPE_CONSULTING_LARRY_RETAINER_PRICE_ID","STRIPE_SERVICE_GUY_AI_PRO_MONTHLY_PRICE_ID","STRIPE_SERVICE_GUY_AI_PRO_ANNUAL_PRICE_ID","STRIPE_POS_PRO_MONTHLY_PRICE_ID","STRIPE_POS_PRO_ANNUAL_PRICE_ID","STRIPE_TEMPLATE_DUE_DILIGENCE_PRICE_ID","STRIPE_TEMPLATE_EMPLOYEE_HANDBOOK_PRICE_ID","STRIPE_TEMPLATE_WDF_MANUAL_PRICE_ID"];
(async () => {
  let ok=0, bad=0;
  for (const k of KEYS) {
    const v = process.env[k];
    if (!v) { console.log(`❌ ${k.padEnd(50)} MISSING ENV`); bad++; continue; }
    try {
      const p = await s.prices.retrieve(v, { expand: ["product"] });
      const prod = p.product as Stripe.Product;
      const amt = p.unit_amount!=null ? `$${(p.unit_amount/100).toFixed(2)}` : "var";
      const rec = p.recurring ? `/${p.recurring.interval}` : " one-time";
      const good = p.active && prod.active;
      console.log(`${good?"✅":"❌"} ${k.padEnd(50)} ${amt}${rec.padEnd(8)}  ${prod.name}`);
      good ? ok++ : bad++;
    } catch (e:any) { console.log(`❌ ${k.padEnd(50)} ERROR ${e.message}`); bad++; }
  }
  console.log(`\n${ok} active / ${bad} broken`);
})();
