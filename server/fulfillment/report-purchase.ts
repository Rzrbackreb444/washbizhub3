/**
 * Report-purchase fulfillment from a Stripe Checkout Session — shared helper.
 *
 * Used by:
 *   1. POST /api/admin/heal-stripe-session  (manual admin button)
 *   2. runStripeReconcile() 15-min cron      (automatic catch-net)
 *
 * Race-safe + idempotent end-to-end:
 *  - INSERT path is no-op if a row already exists for this session_id.
 *  - UPDATE path uses a conditional WHERE so two concurrent callers can't both
 *    flip the row + send the receipt twice. Only the winner gets
 *    `firstFulfillment = true` and is responsible for side effects.
 *
 * Memo NOTE: This handles the report_purchases row only. The
 * acquisition_memos row is created by the dedicated memo pipeline as soon as
 * the report_purchases row is marked completed; we intentionally do NOT
 * regenerate a memo from scratch here (Gemini call required, expensive).
 */
import { randomBytes } from "crypto";
import Stripe from "stripe";
import { and, eq, sql } from "drizzle-orm";
import { db } from "../db";
import { reportPurchases } from "@shared/schema";

export interface ReportPurchaseHealResult {
  firstFulfillment: boolean;
  reportType: string;
  email: string | null;
  accessToken: string;
  address: string;
}

export async function fulfillReportPurchaseFromSession(
  session: Stripe.Checkout.Session,
): Promise<ReportPurchaseHealResult> {
  const metadata = session.metadata || {};
  const reportType = String(metadata.reportType || "cleanbi_location");
  const address = String(metadata.address || "");
  const offerId = metadata.offerId ? String(metadata.offerId) : null;
  const addressFingerprint = metadata.addressFingerprint
    ? String(metadata.addressFingerprint)
    : null;
  const buyerEmail = session.customer_details?.email || metadata.email || null;
  const amountTotal = session.amount_total || 0;
  const paymentIntentId =
    typeof session.payment_intent === "string" ? session.payment_intent : null;

  const [existing] = await db
    .select()
    .from(reportPurchases)
    .where(eq(reportPurchases.stripeSessionId, session.id))
    .limit(1);

  let accessToken = existing?.accessToken;
  let firstFulfillment = false;

  if (!existing) {
    accessToken = String(metadata.accessToken || randomBytes(24).toString("hex"));
    // Atomic winner-detection: onConflictDoNothing + .returning() will return
    // a row ONLY when this caller actually performed the insert. A concurrent
    // caller (webhook + cron racing on the same session) hits the unique
    // constraint, gets DoNothing, and returns []. This is the canonical
    // postgres "ON CONFLICT DO NOTHING RETURNING" pattern and survives even
    // when both callers supplied the same accessToken via Stripe metadata.
    const inserted = await db
      .insert(reportPurchases)
      .values({
        email: buyerEmail || "unknown",
        reportType,
        reportContext: {
          address,
          offerId,
          addressFingerprint,
          purchaseReference: metadata.purchaseReference ? String(metadata.purchaseReference) : null,
          fulfillmentMode: metadata.fulfillmentMode ? String(metadata.fulfillmentMode) : null,
        } as any,
        stripeSessionId: session.id,
        stripePaymentIntentId: paymentIntentId,
        amount: amountTotal,
        status: "completed",
        accessToken,
        purchasedAt: new Date(session.created ? session.created * 1000 : Date.now()),
      } as any)
      .onConflictDoNothing({ target: reportPurchases.stripeSessionId })
      .returning({ id: reportPurchases.id, accessToken: reportPurchases.accessToken });
    if (inserted.length > 0) {
      firstFulfillment = true;
      accessToken = inserted[0].accessToken;
    } else {
      // Lost the race — re-read so we return the canonical accessToken the
      // winner persisted (used for the success-page URL even though we won't
      // re-send the receipt).
      const [confirm] = await db
        .select({ accessToken: reportPurchases.accessToken })
        .from(reportPurchases)
        .where(eq(reportPurchases.stripeSessionId, session.id))
        .limit(1);
      if (confirm) accessToken = confirm.accessToken;
      firstFulfillment = false;
    }
  } else if (existing.status !== "paid" && existing.status !== "completed") {
    if (!accessToken) accessToken = String(metadata.accessToken || randomBytes(24).toString("hex"));
    const updated = await db
      .update(reportPurchases)
      .set({
        status: "completed",
        accessToken,
        stripePaymentIntentId: paymentIntentId || existing.stripePaymentIntentId,
        purchasedAt: new Date(session.created ? session.created * 1000 : Date.now()),
        email: existing.email || buyerEmail || existing.email,
      } as any)
      .where(
        and(
          eq(reportPurchases.id, existing.id),
          sql`${reportPurchases.status} NOT IN ('paid','completed')`,
        ),
      )
      .returning({ id: reportPurchases.id });
    firstFulfillment = updated.length > 0;
  }

  return {
    firstFulfillment,
        reportType,
    email: buyerEmail,
    accessToken: accessToken || "",
    address,
  };
}
