/**
 * Heal-from-Stripe-session admin endpoint.
 *
 * POST /api/admin/heal-stripe-session { sessionId }
 *
 * Built specifically for the "Stripe charged the customer but our webhook
 * never landed" failure mode (see: Anant Patel, ch_3TOrO5GL1nWJiIGo0KxECUxB,
 * $49 on 2026-04-22). Pulls the Checkout Session from Stripe, validates it,
 * routes to the correct fulfillment helper based on metadata.product / .type,
 * which inserts the missing DB row and sends the buyer's receipt email.
 *
 * Idempotent: re-running on a session that's already healed is a no-op
 * (the underlying helpers all check for existing rows first).
 *
 * Origin-header CSRF check on top of requireAdmin, mirroring
 * /api/admin/stripe-reconcile.
 */
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import Stripe from "stripe";
import { eq, and, sql } from "drizzle-orm";
import { db } from "../db";
import {
  reportPurchases,
  acquisitionMemos,
} from "@shared/schema";
import { randomBytes } from "crypto";
import { requireAdmin } from "../services/unified-auth";
import { fulfillSbaLenderPackFromSession } from "../fulfillment/sba-lender-pack";
import { fulfillCleanbiAddonFromSession } from "../fulfillment/cleanbi-addon";

const router = Router();

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

function checkOrigin(req: Request): boolean {
  const origin = req.headers.origin || "";
  const referer = req.headers.referer || "";
  const host = req.headers.host || "";
  if (!host) return false;
  // Allow same-origin requests (origin matches host) OR no origin (curl).
  if (!origin && !referer) return true;
  const ok = (s: string) => s.includes(host) || s.includes("washbizhub.com");
  return (origin ? ok(origin) : ok(referer));
}

router.post("/admin/heal-stripe-session", requireAdmin, async (req: Request, res: Response) => {
  if (!stripe) return res.status(503).json({ error: "Stripe not configured" });
  if (!checkOrigin(req)) return res.status(403).json({ error: "Origin check failed" });

  const parsed = z.object({ sessionId: z.string().regex(/^cs_[a-zA-Z0-9_]+$/, "Invalid session id") }).safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid input" });
  }
  const { sessionId } = parsed.data;

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== "paid") {
      return res.status(400).json({ error: `Session not paid (status=${session.payment_status})` });
    }

    const metadata = session.metadata || {};
    const product = String(metadata.product || metadata.type || "");
    const buyerEmail = session.customer_details?.email || metadata.email || null;
    const amountTotal = session.amount_total || 0;

    // ─── SBA Lender Pack ───
    if (product === "sba_lender_pack") {
      const r = await fulfillSbaLenderPackFromSession(session);
      return res.json({
        ok: true,
        product: "sba_lender_pack",
        firstFulfillment: r.firstFulfillment,
        accessToken: r.accessToken,
        email: r.email,
        address: r.address,
      });
    }

    // ─── CLEANBI add-on ───
    if (product === "cleanbi_addon") {
      const r = await fulfillCleanbiAddonFromSession(session);
      return res.json({
        ok: true,
        product: "cleanbi_addon",
        firstFulfillment: r.firstFulfillment,
        accessToken: r.accessToken,
        email: r.email,
        address: r.address,
        addonType: r.addonType,
      });
    }

    // ─── Generic CLEANBI / report_purchase ─── (Anant's exact case)
    if (product === "cleanbi_report" || product === "report_purchase" || metadata.reportType) {
      const reportType = String(metadata.reportType || "cleanbi_location");
      const address = String(metadata.address || "");
      const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : null;

      // Idempotent: existing row by stripe_session_id?
      const [existing] = await db
        .select()
        .from(reportPurchases)
        .where(eq(reportPurchases.stripeSessionId, sessionId))
        .limit(1);

      let accessToken = existing?.accessToken;
      let firstFulfillment = false;

      if (!existing) {
        accessToken = String(metadata.accessToken || randomBytes(24).toString("hex"));
        await db.insert(reportPurchases).values({
          email: buyerEmail || "unknown",
          reportType,
          reportContext: { address },
          stripeSessionId: sessionId,
          stripePaymentIntentId: paymentIntentId,
          amount: amountTotal,
          status: "completed",
          accessToken,
          purchasedAt: new Date(session.created ? session.created * 1000 : Date.now()),
        } as any);
        firstFulfillment = true;
      } else if (existing.status !== "paid" && existing.status !== "completed") {
        if (!accessToken) accessToken = String(metadata.accessToken || randomBytes(24).toString("hex"));
        const updated = await db
          .update(reportPurchases)
          .set({
            status: "paid",
            accessToken,
            stripePaymentIntentId: paymentIntentId || existing.stripePaymentIntentId,
            purchasedAt: new Date(session.created ? session.created * 1000 : Date.now()),
            email: existing.email || buyerEmail || existing.email,
          } as any)
          .where(and(eq(reportPurchases.id, existing.id), sql`${reportPurchases.status} != 'paid'`))
          .returning({ id: reportPurchases.id });
        firstFulfillment = updated.length > 0;
      }

      // Send receipt email on first heal
      if (firstFulfillment && buyerEmail && accessToken) {
        try {
          const baseUrl = process.env.BASE_URL || "https://washbizhub.com";
          const reportUrl = `${baseUrl}/report-success?token=${encodeURIComponent(accessToken)}`;
          const { sendPaidProductReceiptEmail } = await import("../email/paid-product-receipt");
          await sendPaidProductReceiptEmail({
            to: buyerEmail,
            productName: "CLEANBI Location Intelligence Report",
            productSubtitle: address || "Your scored address",
            ctaLabel: "Open Your Report",
            ctaUrl: reportUrl,
            bodyText: `Your CLEANBI report${address ? ` for ${address}` : ""} is ready. We had a temporary delay landing this in your account — apologies for the wait. Open the link above to see your full 17-factor score, demographics, competitor map, and PDF.`,
            secondaryLink: {
              title: "Score every deal you're evaluating",
              description: "CLEANBI grades any US laundromat address in 60 seconds. Pro unlocks unlimited scoring + competitor mapping + the My Laundromat dashboard.",
              label: "Score another address",
              url: `${baseUrl}/cleanbi-explorer`,
            },
            amountCents: amountTotal,
            source: "heal_stripe",
          });
        } catch (mailErr: any) {
          console.error("[heal-stripe] email send failed:", mailErr?.message);
        }
      }

      return res.json({
        ok: true,
        product: "cleanbi_report",
        firstFulfillment,
        accessToken,
        email: buyerEmail,
        address,
      });
    }

    // ─── Acquisition memo (heal path — webhook normally creates these) ───
    if (product === "acquisition_memo") {
      // Memos are generated async by their own pipeline. Heal here just
      // surfaces what already exists; we don't recreate the memo row from
      // scratch (Gemini call required). Tell the admin to use the memo
      // re-send endpoint instead.
      return res.status(409).json({
        error: "Acquisition memo heal not supported — use POST /api/acquisition-memo/:slug/email instead, or re-send via /my-memos.",
      });
    }

    return res.status(400).json({
      error: `Unknown product type "${product}". Supported: sba_lender_pack, cleanbi_addon, cleanbi_report, report_purchase.`,
      sessionMetadata: metadata,
    });
  } catch (err: any) {
    console.error("[heal-stripe] failed:", err?.message || err);
    return res.status(500).json({ error: err?.message || "Heal failed" });
  }
});

export default router;
