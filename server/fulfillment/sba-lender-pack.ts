/**
 * SBA Lender Pack fulfillment — shared helper.
 *
 * Called by BOTH the verify-on-redirect endpoint (fast path) AND the
 * Stripe webhook (safety net). Idempotent: re-running on an already-paid
 * row is a no-op and skips the email send. The "winner" of the race
 * returns `firstFulfillment: true` so the caller can fire side-effects
 * (activity log, admin notification) exactly once.
 */
import { randomBytes } from "crypto";
import Stripe from "stripe";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { sbaLenderPackPurchases } from "@shared/schema";
import { SBA_LENDER_PACK_PRICE_CENTS } from "@shared/subscription-tiers";

export interface FulfillmentResult {
  accessToken: string;
  firstFulfillment: boolean;
  address: string;
  email: string | null;
}

// Canonical price = $179. Legacy $199 (19900) is accepted on the validation
// guard below so in-flight checkout sessions created before the 2026-05-22
// pricing-leak fix can still complete fulfillment cleanly. Persisted amount
// always uses the session's true amount_total (never the constant fallback).
const SBA_LEGACY_PRICE_CENTS_199 = 19900;
const ACCEPTED_SBA_PRICES = new Set<number>([
  SBA_LENDER_PACK_PRICE_CENTS,
  SBA_LEGACY_PRICE_CENTS_199,
]);

function getBaseUrl(): string {
  return (
    process.env.BASE_URL ||
    (process.env.REPLIT_DEV_DOMAIN
      ? process.env.REPLIT_DEV_DOMAIN.startsWith("http")
        ? process.env.REPLIT_DEV_DOMAIN
        : `https://${process.env.REPLIT_DEV_DOMAIN}`
      : "https://washbizhub.com")
  );
}

export async function fulfillSbaLenderPackFromSession(
  session: Stripe.Checkout.Session,
): Promise<FulfillmentResult> {
  if (
    session.mode !== "payment" ||
    session.metadata?.product !== "sba_lender_pack" ||
    session.currency !== "usd" ||
    !ACCEPTED_SBA_PRICES.has(session.amount_total ?? -1)
  ) {
    throw new Error("Session is not a valid SBA Lender Pack purchase");
  }
  if (session.payment_status !== "paid") {
    throw new Error(`SBA session not yet paid (status=${session.payment_status})`);
  }

  const sessionId = session.id;
  const buyerEmail =
    session.customer_details?.email || (session.customer_email as string | null) || null;
  const address = String(session.metadata?.address || "");
  const paymentIntentId =
    typeof session.payment_intent === "string" ? session.payment_intent : null;

  const [existing] = await db
    .select()
    .from(sbaLenderPackPurchases)
    .where(eq(sbaLenderPackPurchases.stripeSessionId, sessionId))
    .limit(1);

  let accessToken = existing?.accessToken;
  let firstFulfillment = false;

  if (!existing) {
    accessToken = randomBytes(24).toString("hex");
    await db
      .insert(sbaLenderPackPurchases)
      .values({
        email: buyerEmail,
        address,
        stripeSessionId: sessionId,
        stripePaymentIntentId: paymentIntentId,
        amount: session.amount_total || SBA_LENDER_PACK_PRICE_CENTS,
        status: "paid",
        accessToken,
        purchasedAt: new Date(),
      } as any);
    firstFulfillment = true;
  } else if (existing.status !== "paid") {
    if (!accessToken) accessToken = randomBytes(24).toString("hex");
    const updated = await db
      .update(sbaLenderPackPurchases)
      .set({
        status: "paid",
        accessToken,
        stripePaymentIntentId: paymentIntentId || existing.stripePaymentIntentId,
        purchasedAt: new Date(),
        email: existing.email || buyerEmail,
      } as any)
      .where(eq(sbaLenderPackPurchases.id, existing.id))
      .returning({ id: sbaLenderPackPurchases.id });
    firstFulfillment = updated.length > 0;
  }

  // Send branded receipt only on first transition into paid.
  if (firstFulfillment && buyerEmail && accessToken) {
    try {
      const baseUrl = getBaseUrl();
      // Receipt email links to /my-reports (authenticated) — no bearer token in URL.
      // The one-time claim nonce in the success URL was already consumed at redirect.
      const reportUrl = `${baseUrl}/my-reports`;
      const { sendPaidProductReceiptEmail } = await import("../email/paid-product-receipt");
      await sendPaidProductReceiptEmail({
        to: buyerEmail,
        productName: "SBA Lender Pack",
        productSubtitle: address,
        ctaLabel: "Open Lender Report",
        ctaUrl: reportUrl,
        bodyText: `Your SBA Lender Pack for ${address} is ready. The lender-formatted PDF includes BLS employment, Census demographics, area income, property profile, DSCR analysis, and the CLEANBI grade — everything an SBA file reviewer expects.`,
        secondaryLink: {
          title: "Score every deal you're evaluating",
          description:
            "CLEANBI scores any US laundromat address in 60 seconds — same 17-factor model that anchors this Lender Pack. Pro gives you unlimited scores, competitor mapping for every address, plus the My Laundromat dashboard.",
          label: "Open CLEANBI Map",
          url: `${baseUrl}/cleanbi-map`,
        },
        amountCents: session.amount_total ?? SBA_LENDER_PACK_PRICE_CENTS,
        source: "sba_lender_pack",
        addOnUpsell: "memo",
      });
    } catch (mailErr: any) {
      console.error("[sba-lender-pack] Email send failed:", mailErr?.message || mailErr);
    }

    // Optional SMS — fires only for opted-in users with a phone on file.
    // Resolved by buyer email since SBA Pack purchases include anonymous
    // Stripe-only buyers who don't yet have a session userId.
    try {
      const { sendSbaPackReadySms } = await import("../services/sms-notifications");
      await sendSbaPackReadySms({ email: buyerEmail, address });
    } catch (smsErr: any) {
      console.error("[sba-lender-pack] SMS send failed:", smsErr?.message || smsErr);
    }
  }

  // Thread this purchase into the buyer's persistent deal pipeline. Best-effort:
  // only possible when the checkout carried a userId (anonymous Stripe-only
  // buyers have no deal to attach to). Non-destructive — stage only advances.
  if (firstFulfillment && address) {
    const buyerUserId = session.metadata?.userId || session.client_reference_id || null;
    if (buyerUserId) {
      try {
        const { upsertDealByAddress } = await import("../deals/deal-store");
        await upsertDealByAddress({
          userId: String(buyerUserId),
          address,
          stage: "sba",
          hasSbaPack: true,
        });
      } catch (dealErr: any) {
        console.error("[sba-lender-pack] Deal linkage failed:", dealErr?.message || dealErr);
      }
    }
  }

  return {
    accessToken: accessToken!,
    firstFulfillment,
    address,
    email: buyerEmail,
  };
}
