import Stripe from "stripe";
import { and, eq, sql } from "drizzle-orm";
import { db } from "../db";
import { reportPurchases } from "@shared/schema";
import { logCleanbiEvent } from "./analytics-events";
import { refundGateMode } from "./cleanbi-funnel-attribution";
import { sendEmail } from "../resend-client";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-06-20" as any,
});

export async function refundCleanbiPurchase(args: {
  purchaseId: number;
  reason: string;
}): Promise<{ refunded: boolean; alreadyRefunded?: boolean; refundId?: string }> {
  const [purchase] = await db
    .select()
    .from(reportPurchases)
    .where(eq(reportPurchases.id, args.purchaseId))
    .limit(1);

  if (!purchase) throw new Error(`CLEANBI purchase ${args.purchaseId} not found`);
  const context = (purchase.reportContext || {}) as Record<string, any>;
  if (context.refundStatus === "succeeded" || purchase.status === "refunded") {
    return { refunded: false, alreadyRefunded: true, refundId: context.refundId };
  }
  if (!purchase.stripePaymentIntentId) {
    throw new Error(`CLEANBI purchase ${args.purchaseId} has no payment intent`);
  }

  const marked = await db
    .update(reportPurchases)
    .set({
      status: "refunding",
      reportContext: {
        ...context,
        refundStatus: "processing",
        refundReason: args.reason.slice(0, 240),
      } as any,
      updatedAt: new Date(),
    })
    .where(and(
      eq(reportPurchases.id, purchase.id),
      sql`${reportPurchases.status} IN ('paid', 'completed', 'refunding')`,
    ))
    .returning({ id: reportPurchases.id });

  if (marked.length === 0) {
    const [latest] = await db
      .select({ status: reportPurchases.status, reportContext: reportPurchases.reportContext })
      .from(reportPurchases)
      .where(eq(reportPurchases.id, purchase.id))
      .limit(1);
    const latestContext = (latest?.reportContext || {}) as Record<string, any>;
    if (latest?.status === "refunded" || latestContext.refundStatus === "succeeded") {
      return { refunded: false, alreadyRefunded: true, refundId: latestContext.refundId };
    }
    throw new Error(`CLEANBI purchase ${args.purchaseId} is not refundable in status ${latest?.status}`);
  }

  try {
    const refund = await stripe.refunds.create(
      {
        payment_intent: purchase.stripePaymentIntentId,
        metadata: {
          purchaseId: String(purchase.id),
          offerId: String(context.offerId || ""),
          reason: args.reason.slice(0, 240),
        },
      },
      { idempotencyKey: `cleanbi-refund-${purchase.id}` },
    );

    await db
      .update(reportPurchases)
      .set({
        status: "refunded",
        reportContext: {
          ...context,
          refundStatus: "succeeded",
          refundId: refund.id,
          refundReason: args.reason.slice(0, 240),
          refundedAt: new Date().toISOString(),
        } as any,
        updatedAt: new Date(),
      })
      .where(eq(reportPurchases.id, purchase.id));

    logCleanbiEvent({
      event: "report_refund_issued",
      offerId: context.offerId || null,
      userId: purchase.userId || null,
      page: "/api/report-checkout",
      addressFingerprint: context.addressFingerprint || null,
      // Mode persisted at checkout time — never the current env, which
      // could misattribute refunds after a rollout flip. Legacy purchases
      // without a recorded mode report "unknown".
      gateMode: refundGateMode(context),
      extraMeta: {
        purchaseId: purchase.id,
        reason: args.reason.slice(0, 240),
        refundId: refund.id,
      },
    });

    // Ops alert — automatic refunds are a launch-critical signal (a data
    // outage can refund every purchase); notify the admin on each one.
    const adminAlert = process.env.ADMIN_ALERT_EMAIL || "info@washbizhub.com";
    void sendEmail({
      to: adminAlert,
      subject: `⚠️ CLEANBI auto-refund issued (purchase #${purchase.id})`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#0f172a">
          <h2 style="color:#b45309">CLEANBI automatic refund</h2>
          <p><strong>Purchase:</strong> #${purchase.id} (${String(context.offerId || purchase.reportType)})</p>
          <p><strong>Reason:</strong> ${args.reason.slice(0, 240)}</p>
          <p><strong>Stripe refund:</strong> ${refund.id}</p>
          <p>Check the funnel dashboard refund column — repeated auto-refunds usually mean a data-source outage.</p>
        </div>
      `,
      source: "cleanbi-auto-refund-ops",
    }).catch((emailError: any) => {
      console.error("[cleanbi-refund] admin alert failed:", emailError?.message || emailError);
    });

    if (purchase.email) {
      void sendEmail({
        to: purchase.email,
        subject: "Your CLEANBI payment was refunded",
        html: `
          <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#0f172a">
            <h2 style="color:#047857">CLEANBI payment refunded</h2>
            <p>We couldn't produce a reliable buyer report for the address you submitted, so your payment was refunded automatically.</p>
            <p>Stripe refund reference: <code>${refund.id}</code></p>
            <p>Funds typically appear on the original payment method within 5–10 business days. You can try another supported U.S. address any time at <a href="https://washbizhub.com/cleanbi-explorer">CLEANBI Explorer</a>.</p>
          </div>
        `,
        source: "cleanbi-auto-refund",
      }).catch((emailError: any) => {
        console.error("[cleanbi-refund] buyer notification failed:", emailError?.message || emailError);
      });
    }

    return { refunded: true, refundId: refund.id };
  } catch (error) {
    await db
      .update(reportPurchases)
      .set({
        status: "completed",
        reportContext: {
          ...context,
          refundStatus: "failed",
          refundError: String((error as any)?.message || "Stripe refund failed").slice(0, 240),
        } as any,
        updatedAt: new Date(),
      })
      .where(eq(reportPurchases.id, purchase.id));
    throw error;
  }
}