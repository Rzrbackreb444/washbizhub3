/**
 * CLEANBI Add-on fulfillment — shared helper.
 *
 * Same idempotent pattern as SBA Lender Pack: callable from BOTH the
 * verify-on-redirect endpoint and the Stripe webhook safety net.
 */
import { randomBytes } from "crypto";
import Stripe from "stripe";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { cleanbiAddonPurchases } from "@shared/schema";

export interface CleanbiAddonFulfillmentResult {
  accessToken: string;
  firstFulfillment: boolean;
  address: string;
  email: string | null;
  addonType: string;
}

const CLEANBI_ADDON_CATALOG: Record<string, { name: string; cents: number }> = {
  dscr: { name: "DSCR Lender Check", cents: 2900 },
  utility: { name: "Utility Cost Forecast", cents: 2900 },
  lease: { name: "Lease Risk Grader", cents: 3900 },
  equipment: { name: "Equipment Lifespan Audit", cents: 3900 },
  bundle: { name: "Full Diligence Pack", cents: 9900 },
  save_deal: { name: "Make This Deal Work Pack", cents: 9700 },
};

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

export async function fulfillCleanbiAddonFromSession(
  session: Stripe.Checkout.Session,
): Promise<CleanbiAddonFulfillmentResult> {
  const addonType = String(session.metadata?.addon_type || "");
  const addon = CLEANBI_ADDON_CATALOG[addonType];

  if (
    session.mode !== "payment" ||
    session.metadata?.product !== "cleanbi_addon" ||
    session.currency !== "usd" ||
    !addon ||
    session.amount_total !== addon.cents
  ) {
    throw new Error("Session is not a valid CLEANBI add-on purchase");
  }
  if (session.payment_status !== "paid") {
    throw new Error(`CLEANBI add-on session not yet paid (status=${session.payment_status})`);
  }

  const sessionId = session.id;
  const buyerEmail =
    session.customer_details?.email || (session.customer_email as string | null) || null;
  const address = String(session.metadata?.address || "");
  const paymentIntentId =
    typeof session.payment_intent === "string" ? session.payment_intent : null;

  const [existing] = await db
    .select()
    .from(cleanbiAddonPurchases)
    .where(eq(cleanbiAddonPurchases.stripeSessionId, sessionId))
    .limit(1);

  let accessToken = existing?.accessToken;
  let firstFulfillment = false;

  if (!existing) {
    accessToken = randomBytes(24).toString("hex");
    await db.insert(cleanbiAddonPurchases).values({
      email: buyerEmail,
      address,
      addonType,
      stripeSessionId: sessionId,
      stripePaymentIntentId: paymentIntentId,
      amount: addon.cents,
      status: "paid",
      accessToken,
      purchasedAt: new Date(),
    } as any);
    firstFulfillment = true;
  } else if (existing.status !== "paid") {
    if (!accessToken) accessToken = randomBytes(24).toString("hex");
    const updated = await db
      .update(cleanbiAddonPurchases)
      .set({
        status: "paid",
        accessToken,
        stripePaymentIntentId: paymentIntentId || existing.stripePaymentIntentId,
        purchasedAt: new Date(),
        email: existing.email || buyerEmail,
      } as any)
      .where(eq(cleanbiAddonPurchases.id, existing.id))
      .returning({ id: cleanbiAddonPurchases.id });
    firstFulfillment = updated.length > 0;
  }

  if (firstFulfillment && buyerEmail && accessToken) {
    try {
      const baseUrl = getBaseUrl();
      // Receipt email links to /my-reports (authenticated) — no bearer token in URL.
      const reportUrl = `${baseUrl}/my-reports`;
      const { sendPaidProductReceiptEmail } = await import("../email/paid-product-receipt");
      await sendPaidProductReceiptEmail({
        to: buyerEmail,
        productName: addon.name,
        productSubtitle: address,
        ctaLabel: "Open Add-on Report",
        ctaUrl: reportUrl,
        bodyText: `Your ${addon.name} for ${address} is ready. Open the report from the link above — your access token is saved on the receipt page.`,
        amountCents: addon.cents,
        source: "cleanbi_addon",
      });
    } catch (mailErr: any) {
      console.error("[cleanbi-addon] Email send failed:", mailErr?.message || mailErr);
    }
  }

  return {
    accessToken: accessToken!,
    firstFulfillment,
    address,
    email: buyerEmail,
    addonType,
  };
}
