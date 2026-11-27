/**
 * BUYER BUNDLE ($249 = Acquisition Memo + SBA Lender Pack, save $59)
 *
 * Sells one combined Stripe checkout that fulfills BOTH deliverables on
 * payment success. The bundle is a marketing SKU — internally it just
 * triggers the same memo + SBA fulfillment paths against the same address.
 *
 * Routes:
 *   POST /api/buyer-bundle/checkout — creates Stripe session
 *   GET  /api/buyer-bundle/verify   — post-redirect verification (also runs
 *                                     fulfillment as a fast path; webhook is
 *                                     the safety net)
 *
 * Fulfillment is also wired into the main webhook (see server/index.ts) so
 * that closed-tab / dropped-network buyers still get both deliverables.
 */
import { Router, type Request, type Response } from "express";
import Stripe from "stripe";
import { randomBytes } from "crypto";
import { z } from "zod";
import { db } from "../db";
import { reportPurchases, sbaLenderPackPurchases, acquisitionMemos } from "@shared/schema";
import { eq } from "drizzle-orm";
import { buildStripeMetadata, getStripeConsent, parseUtmFromBody } from "../lib/stripe-metadata";
import { BUYER_BUNDLE_PRICE_CENTS, BUYER_BUNDLE_PRICE_DOLLARS } from "@shared/subscription-tiers";

const router = Router();

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2024-09-30.acacia" as any })
  : null;

function getBaseUrl(req: Request): string {
  return (
    process.env.BASE_URL ||
    (req.headers.host ? `https://${req.headers.host}` : "https://washbizhub.com")
  );
}

const checkoutSchema = z.object({
  address: z.string().min(3).max(500),
  email: z.string().email().max(200),
});

router.post("/api/buyer-bundle/checkout", async (req: Request, res: Response) => {
  try {
    if (!stripe) return res.status(503).json({ error: "Payment service unavailable" });
    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    }
    const { address, email } = parsed.data;
    const userId = (req as any).user?.id || null;

    // Pre-mint access tokens so both pending rows can be created up-front
    // and the success page can fetch deliverables without another round trip.
    const memoAccessToken = randomBytes(24).toString("hex");
    const baseUrl = getBaseUrl(req);

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      ...getStripeConsent(),
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `Buyer Bundle — Acquisition Memo + SBA Lender Pack`,
              description:
                "Save $59. The 15-section investment-grade Acquisition Memo plus the bank-ready SBA Lender Pack — both for the same address. Memo emailed in ~2 minutes; SBA pack ready immediately.",
              images: ["https://washbizhub.com/washbizhub-logo-square.png"],
            },
            unit_amount: BUYER_BUNDLE_PRICE_CENTS,
          },
          quantity: 1,
        },
      ],
      customer_email: email,
      success_url: `${baseUrl}/buyer-bundle/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/buyer-bundle?canceled=true`,
      allow_promotion_codes: true,
      metadata: buildStripeMetadata({
        product: "buyer_bundle",
        funnel: parseUtmFromBody(req.body)?.funnel || "buyer_bundle_landing",
        userId,
        utm: parseUtmFromBody(req.body),
        extras: {
          address: address.slice(0, 450),
          email,
          memoAccessToken,
        },
      }),
    });

    // Create pending Memo row + pending SBA row up-front.
    await db
      .insert(reportPurchases)
      .values({
        userId: userId || null,
        email,
        reportType: "acquisition_memo",
        reportContext: { address, bundle: true },
        stripeSessionId: session.id,
        amount: BUYER_BUNDLE_PRICE_CENTS,
        currency: "usd",
        status: "pending",
        accessToken: memoAccessToken,
      } as any);

    await db
      .insert(sbaLenderPackPurchases)
      .values({
        email,
        address,
        stripeSessionId: session.id,
        amount: 0, // accounted for in the bundle SKU; SBA row stays zero-priced
      } as any)
      .onConflictDoNothing();

    try {
      const { logCheckoutSessionCreated } = await import("../lib/analytics-events");
      logCheckoutSessionCreated({
        product: "buyer_bundle",
        amountCents: BUYER_BUNDLE_PRICE_CENTS,
        userId: userId || null,
        page: "/buyer-bundle",
        stripeSessionId: session.id,
        funnel: parseUtmFromBody(req.body)?.funnel || "buyer_bundle_landing",
        extraMeta: { email, address: address.slice(0, 200) },
      });
    } catch {}

    return res.json({ checkoutUrl: session.url, sessionId: session.id });
  } catch (err: any) {
    console.error("[buyer-bundle/checkout] error:", err?.message || err);
    return res.status(500).json({ error: "Could not start checkout" });
  }
});

/**
 * Fulfill BOTH deliverables for a paid bundle session. Idempotent — re-runs
 * are safe because the inner helpers CAS-check status. Returns whether a
 * fresh fulfillment fired (for activity logging / notifications).
 */
export async function fulfillBuyerBundleFromSession(
  session: Stripe.Checkout.Session,
): Promise<{ firstFulfillment: boolean; address: string; email: string | null }> {
  if (
    session.mode !== "payment" ||
    session.metadata?.product !== "buyer_bundle" ||
    session.payment_status !== "paid"
  ) {
    throw new Error("Session is not a paid Buyer Bundle");
  }
  const address = String(session.metadata?.address || "");
  const email =
    session.customer_details?.email || (session.customer_email as string | null) || null;
  const sessionId = session.id;

  // 1) Memo — flip the pre-created row to paid + kick generation.
  const [memoRow] = await db
    .select()
    .from(reportPurchases)
    .where(eq(reportPurchases.stripeSessionId, sessionId))
    .limit(1);

  let firstFulfillment = false;
  if (memoRow && memoRow.status !== "completed" && memoRow.status !== "fulfilled" && memoRow.status !== "paid") {
    firstFulfillment = true;
    await db
      .update(reportPurchases)
      .set({ status: "paid" } as any)
      .where(eq(reportPurchases.id, memoRow.id));

    // Idempotency: only kick memo generation if no acquisitionMemos row
    // already exists for this session (handles webhook retries).
    const [existingMemo] = await db
      .select()
      .from(acquisitionMemos)
      .where(eq(acquisitionMemos.stripeSessionId, sessionId))
      .limit(1);

    if (!existingMemo) {
      void (async () => {
        try {
          const { generateAcquisitionMemo } = await import("../acquisition-memo/generator");
          await generateAcquisitionMemo({
            address,
            userId: (memoRow as any).userId || null,
            email: email || null,
            preparedFor: email || "Confidential",
            purchaseSource: "stripe",
            stripeSessionId: sessionId,
            tier: "full",
            purchasedBundle: true,
          });
          console.log(`✅ Buyer Bundle: Acquisition Memo generation kicked off for ${address}`);
        } catch (err: any) {
          console.error("[buyer-bundle] memo generation failed:", err?.message || err);
        }
      })();
    } else {
      console.log(`⏭️  Buyer Bundle: memo already exists for session ${sessionId}`);
    }
  }

  // 2) SBA Lender Pack — reuse the standard fulfillment helper. It expects
  // the session amount to equal SBA_PRICE_CENTS, which won't be true here
  // (bundle is $249), so we mint the SBA row directly instead.
  const [sbaRow] = await db
    .select()
    .from(sbaLenderPackPurchases)
    .where(eq(sbaLenderPackPurchases.stripeSessionId, sessionId))
    .limit(1);

  if (sbaRow && sbaRow.status !== "paid") {
    const sbaToken = randomBytes(24).toString("hex");
    await db
      .update(sbaLenderPackPurchases)
      .set({
        status: "paid",
        accessToken: sbaToken,
        purchasedAt: new Date(),
      } as any)
      .where(eq(sbaLenderPackPurchases.id, sbaRow.id));
  }

  return { firstFulfillment, address, email };
}

router.get("/api/buyer-bundle/verify", async (req: Request, res: Response) => {
  try {
    if (!stripe) return res.status(503).json({ error: "Payment service unavailable" });
    const sessionId = String(req.query.session_id || "");
    if (!sessionId) return res.status(400).json({ error: "Missing session_id" });

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.metadata?.product !== "buyer_bundle") {
      return res.status(400).json({ error: "Not a Buyer Bundle session" });
    }
    if (session.payment_status !== "paid") {
      return res.json({ paid: false });
    }
    const result = await fulfillBuyerBundleFromSession(session);
    return res.json({
      paid: true,
      address: result.address,
      email: result.email,
      priceDollars: BUYER_BUNDLE_PRICE_DOLLARS,
    });
  } catch (err: any) {
    console.error("[buyer-bundle/verify] error:", err?.message || err);
    return res.status(500).json({ error: "Verification failed" });
  }
});

export default router;
