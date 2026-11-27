/**
 * One-shot heal for May 2026 audit: 2 paid CLEANBI checkouts that Stripe
 * collected but our webhook silently dropped (UPDATE-only bug — see
 * server/report-purchase-routes.ts line 1520).
 *
 *   - scaldwellauto@hotmail.com  $49  cs_live_b1FTU8s8...  (May 8, Florence KY)
 *   - deyian001@gmail.com        $49  evt_1TMVphGL1nWJiIGo...  (Apr 15, Minneapolis MN)
 *
 * For each: insert the missing reportPurchases row, claim/create a user by
 * email, grant 5 goodwill api credits, and send the "your report is ready"
 * email. Idempotent — re-running is a no-op.
 *
 * Run:  npx tsx scripts/heal-may-2026-stuck-purchases.ts
 */
import "dotenv/config";
import Stripe from "stripe";
import { eq } from "drizzle-orm";
import { randomBytes } from "crypto";
import { db } from "../server/db";
import { reportPurchases } from "@shared/schema";
import { claimAnonymousReportPurchase } from "../server/report-purchase-routes";
import { grantIdempotent } from "../server/lib/credits";

const STUCK_SESSIONS = [
  "cs_live_b1FTU8s8la6lLXbaegm7fI6bdcfrWj0Nrc6QPwEUgZfevG3DYCYGwZoTwo",
];

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

async function findSessionForEvent(eventId: string): Promise<string | null> {
  try {
    const ev = await stripe.events.retrieve(eventId);
    const obj = ev.data.object as any;
    if (obj?.id?.startsWith("cs_")) return obj.id;
  } catch {}
  return null;
}

async function healOne(sessionId: string) {
  console.log(`\n━━━ Healing ${sessionId} ━━━`);
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (session.payment_status !== "paid") {
    console.log(`  SKIP: not paid (${session.payment_status})`);
    return;
  }
  const meta = session.metadata || {};
  const buyerEmail = (session.customer_details?.email || meta.email || "").toLowerCase().trim();
  const reportType = String(meta.reportType || "cleanbi");
  const address = String(meta.address || "");
  const amountTotal = session.amount_total || 0;
  const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : null;
  const customerId = typeof session.customer === "string" ? session.customer : null;
  console.log(`  Buyer: ${buyerEmail}  Address: ${address}  Amount: $${amountTotal/100}`);

  // 1. Insert reportPurchases row if missing
  const [existing] = await db.select().from(reportPurchases)
    .where(eq(reportPurchases.stripeSessionId, sessionId)).limit(1);
  let purchaseId: number;
  let accessToken: string;
  let firstFulfillment = false;
  if (existing) {
    purchaseId = existing.id;
    accessToken = existing.accessToken || String(meta.accessToken || randomBytes(24).toString("hex"));
    if (existing.status !== "completed") {
      await db.update(reportPurchases).set({
        status: "completed",
        accessToken,
        stripePaymentIntentId: paymentIntentId || existing.stripePaymentIntentId,
        stripeCustomerId: customerId || existing.stripeCustomerId,
        purchasedAt: new Date(session.created * 1000),
        updatedAt: new Date(),
      }).where(eq(reportPurchases.id, existing.id));
      firstFulfillment = true;
      console.log(`  UPDATED existing row id=${existing.id}`);
    } else {
      console.log(`  Row id=${existing.id} already completed — skip insert`);
    }
  } else {
    accessToken = String(meta.accessToken || randomBytes(24).toString("hex"));
    const [inserted] = await db.insert(reportPurchases).values({
      email: buyerEmail || "unknown",
      reportType,
      reportContext: { address },
      stripeSessionId: sessionId,
      stripePaymentIntentId: paymentIntentId,
      stripeCustomerId: customerId,
      amount: amountTotal,
      status: "completed",
      accessToken,
      purchasedAt: new Date(session.created * 1000),
    } as any).returning({ id: reportPurchases.id });
    purchaseId = inserted.id;
    firstFulfillment = true;
    console.log(`  INSERTED new row id=${purchaseId}`);
  }

  // 2. Claim anonymous → create/link user
  const claim = await claimAnonymousReportPurchase(String(purchaseId));
  console.log(`  Claim: userId=${claim.userId} createdUser=${claim.createdUser}`);

  // 3. Grant 5 goodwill credits (idempotent on eventId)
  if (claim.userId) {
    const r = await grantIdempotent({
      userId: claim.userId,
      amount: 5,
      source: "manual",
      eventId: `heal_may2026:${sessionId}`,
      eventType: "goodwill_heal",
      description: "Goodwill credits — May 2026 webhook outage heal",
      pool: "api",
      metadata: { sessionId, reason: "webhook_dropped" },
    });
    console.log(`  Credits granted:`, r);
  }

  // 4. Send heal email (only on first fulfillment so re-runs don't spam)
  if (firstFulfillment && buyerEmail) {
    try {
      const baseUrl = "https://washbizhub.com";
      const reportUrl = `${baseUrl}/report-success?token=${encodeURIComponent(accessToken)}`;
      const { sendPaidProductReceiptEmail } = await import("../server/email/paid-product-receipt");
      await sendPaidProductReceiptEmail({
        to: buyerEmail,
        productName: "CLEANBI Location Intelligence Report",
        productSubtitle: address || "Your scored address",
        ctaLabel: "Open Your Report",
        ctaUrl: reportUrl,
        bodyText: `Your CLEANBI report${address ? ` for ${address}` : ""} is ready. We had a delivery hiccup on our end — sincere apologies for the wait. As a thank-you for your patience, we've also added 5 free report credits to your account so you can score a few more locations on us.`,
        secondaryLink: {
          title: "Score every deal you're evaluating",
          description: "Use your free credits on any address — CLEANBI grades it in 60 seconds.",
          label: "Score another address",
          url: `${baseUrl}/cleanbi-explorer`,
        },
        amountCents: amountTotal,
        source: "heal_may2026",
      });
      console.log(`  ✉️ Heal email sent`);
    } catch (mailErr: any) {
      console.error(`  Email failed:`, mailErr?.message);
    }
  }
}

(async () => {
  // scaldwellauto session id we already have
  for (const sid of STUCK_SESSIONS) {
    try { await healOne(sid); } catch (err: any) { console.error(`  ✗ ${err.message}`); }
  }
  // deyian001 — resolve session id from event id
  const deyianEvent = "evt_1TMVphGL1nWJiIGoVozDseyb";
  const deyianSession = await findSessionForEvent(deyianEvent);
  if (deyianSession) {
    try { await healOne(deyianSession); } catch (err: any) { console.error(`  ✗ ${err.message}`); }
  } else {
    console.error(`Could not resolve session for event ${deyianEvent}`);
  }
  process.exit(0);
})();
