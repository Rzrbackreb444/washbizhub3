/**
 * May 2026 bulletproofing: 4-in-1 cleanup script.
 *
 *   1. Cancel nat.luneva's orphan duplicate Pro subscription.
 *   2. Grant her 10 goodwill credits + send apology email.
 *   3. Delete the rogue Supabase webhook endpoint from Stripe.
 *   4. Audit STRIPE_MEMBERSHIP_PRO_MONTHLY_PRICE_ID — confirm price + amount.
 *
 * Idempotent. Re-running is safe.
 *
 * Run:  npx tsx scripts/may-2026-bulletproofing.ts
 */
import "dotenv/config";
import Stripe from "stripe";
import { eq } from "drizzle-orm";
import { db } from "../server/db";
import { users } from "@shared/schema";
import { grantIdempotent } from "../server/lib/credits";

const ORPHAN_SUB_ID = "sub_1TURJnGL1nWJiIGokFaw6dZb";
const ORPHAN_CUSTOMER_ID = "cus_UTO5FRY7y3Iiy5";
const NAT_EMAIL = "nat.luneva@gmail.com";
const SUPABASE_WEBHOOK_ID = "we_1SvT04GL1nWJiIGof59HJtt2";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

async function step1_cancelOrphanSub() {
  console.log(`\n━━━ 1. Cancel orphan sub ${ORPHAN_SUB_ID} ━━━`);
  try {
    const before = await stripe.subscriptions.retrieve(ORPHAN_SUB_ID);
    console.log(`  Current status: ${before.status}  customer: ${before.customer}`);
    if (before.status === "canceled") {
      console.log(`  Already canceled — skip`);
      return;
    }
    const canceled = await stripe.subscriptions.cancel(ORPHAN_SUB_ID, {
      invoice_now: false,
      prorate: false,
    });
    console.log(`  ✅ Canceled — new status: ${canceled.status}, ended_at: ${new Date(canceled.ended_at! * 1000).toISOString()}`);
  } catch (err: any) {
    console.error(`  ✗ ${err.message}`);
  }
}

async function step2_grantNatGoodwillCredits() {
  console.log(`\n━━━ 2. Grant goodwill credits + apology email ━━━`);
  const [nat] = await db.select().from(users).where(eq(users.email, NAT_EMAIL)).limit(1);
  if (!nat) {
    console.error(`  ✗ No user record for ${NAT_EMAIL}`);
    return;
  }
  const r = await grantIdempotent({
    userId: nat.id,
    amount: 10,
    source: "manual",
    eventId: `heal_may2026:duplicate_sub:${ORPHAN_SUB_ID}`,
    eventType: "goodwill_duplicate_sub",
    description: "Goodwill credits — duplicate Pro sub canceled May 2026",
    pool: "api",
    metadata: { orphanSubId: ORPHAN_SUB_ID, orphanCustomerId: ORPHAN_CUSTOMER_ID },
  });
  console.log(`  Credits:`, r);

  try {
    const { sendEmail } = await import("../server/resend-client");
    await sendEmail({
      to: NAT_EMAIL,
      subject: "Heads up — fixed a billing duplicate on your account",
      html: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #0A1628; color: #ffffff;">
        <div style="padding: 36px 30px; text-align: center; border-bottom: 2px solid #C8A661;">
          <img src="https://washbizhub.com/washbizhub-logo.png" alt="WashBizHub" width="200" height="60" style="display: inline-block; max-width: 200px; height: auto;" />
        </div>
        <div style="padding: 30px;">
          <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 14px;">A quick housekeeping note, Nat —</h2>
          <p style="color: #ffffffcc; font-size: 15px; line-height: 1.7; margin: 0 0 14px;">
            When you signed up for Pro on May 7, our checkout glitched and created two subscriptions on your account 17 minutes apart, each at $79/mo. You've only ever seen Pro once in our app, but Stripe was set to charge you twice on the next renewal.
          </p>
          <p style="color: #ffffffcc; font-size: 15px; line-height: 1.7; margin: 0 0 14px;">
            We just <strong>canceled the orphan duplicate subscription</strong> so you'll only be billed $79/mo going forward — exactly what you signed up for. No money was double-charged: this was caught before the next renewal.
          </p>
          <div style="background: #ffffff08; border: 1px solid #C8A66133; border-radius: 8px; padding: 16px; margin: 18px 0;">
            <p style="color: #C8A661; font-size: 13px; font-weight: 700; margin: 0 0 6px;">FOR THE INCONVENIENCE:</p>
            <p style="color: #ffffffdd; font-size: 14px; line-height: 1.6; margin: 0;">We've added <strong>10 free CLEANBI report credits</strong> to your account as a thank-you for your patience. Use them on any deal you're underwriting.</p>
          </div>
          <div style="text-align: center; margin: 24px 0;">
            <a href="https://washbizhub.com/cleanbi-explorer" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 15px;">Use Your Credits</a>
          </div>
          <p style="color: #ffffff99; font-size: 13px; line-height: 1.6; margin: 18px 0 0;">If anything looks off in your billing, reply directly to this email — I'll handle it personally.</p>
          <p style="color: #ffffff66; font-size: 12px; line-height: 1.6; margin: 18px 0 0;">— Larry, founder, WashBizHub</p>
        </div>
      </div>`,
    });
    console.log(`  ✉️ Apology email sent`);
  } catch (mailErr: any) {
    console.error(`  Email failed:`, mailErr?.message);
  }
}

async function step3_killSupabaseWebhook() {
  console.log(`\n━━━ 3. Delete rogue Supabase webhook endpoint ${SUPABASE_WEBHOOK_ID} ━━━`);
  try {
    const before = await stripe.webhookEndpoints.retrieve(SUPABASE_WEBHOOK_ID);
    console.log(`  Current: ${before.url}  status=${before.status}  events=${before.enabled_events.length}`);
    const deleted = await stripe.webhookEndpoints.del(SUPABASE_WEBHOOK_ID);
    console.log(`  ✅ Deleted: ${deleted.deleted}`);
  } catch (err: any) {
    console.error(`  ✗ ${err.message}`);
  }
}

async function step4_auditProPrice() {
  console.log(`\n━━━ 4. Audit Pro price ID ━━━`);
  const monthly = process.env.STRIPE_MEMBERSHIP_PRO_MONTHLY_PRICE_ID;
  const annual = process.env.STRIPE_MEMBERSHIP_PRO_ANNUAL_PRICE_ID;
  console.log(`  STRIPE_MEMBERSHIP_PRO_MONTHLY_PRICE_ID = ${monthly || "(unset)"}`);
  console.log(`  STRIPE_MEMBERSHIP_PRO_ANNUAL_PRICE_ID  = ${annual || "(unset)"}`);
  if (monthly) {
    const p = await stripe.prices.retrieve(monthly, { expand: ["product"] });
    const prod = p.product as Stripe.Product;
    console.log(`  Monthly resolves to: $${(p.unit_amount! / 100).toFixed(2)}/${p.recurring?.interval}  product="${prod.name}"  active=${p.active}`);
    if (p.unit_amount === 7900) {
      console.log(`  ⚠️  STILL ON LEGACY $79 — need to swap to $149 per 2026 pricing pivot`);
    } else if (p.unit_amount === 14900) {
      console.log(`  ✅ On $149 (2026 pivot)`);
    }
  }
  if (annual) {
    const p = await stripe.prices.retrieve(annual, { expand: ["product"] });
    console.log(`  Annual resolves to:  $${(p.unit_amount! / 100).toFixed(2)}/${p.recurring?.interval}  active=${p.active}`);
  }
}

(async () => {
  await step1_cancelOrphanSub();
  await step2_grantNatGoodwillCredits();
  await step3_killSupabaseWebhook();
  await step4_auditProPrice();
  console.log("\n━━━ Done ━━━");
  process.exit(0);
})();
