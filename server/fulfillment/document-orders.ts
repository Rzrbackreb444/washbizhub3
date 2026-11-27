/**
 * Hand-touched document orders fulfillment — Landlord Prospectus ($299) and
 * Project Binder ($1,499). Unified because both products share the identical
 * lifecycle: pending → paid → in_review → ready → delivered.
 *
 * Called by BOTH the verify-on-redirect endpoint (fast path) AND the Stripe
 * webhook (safety net). Idempotent: re-running on an already-paid row is a
 * no-op and skips the "in queue" email. The "winner" of the race returns
 * `firstFulfillment: true` so the caller can fire side-effects once.
 *
 * IMPORTANT: these are NOT auto-shipped. On first fulfillment we record the
 * row as `paid` and send a "received, in queue" email. The actual deliverable
 * is uploaded by Nick via /admin/document-orders, which transitions status
 * to `delivered` and fires the second "your order is ready" email.
 */
import { randomBytes } from "crypto";
import Stripe from "stripe";
import { eq, and, sql } from "drizzle-orm";
import { db } from "../db";
import { documentOrders, type DocumentOrderProductType } from "@shared/schema";
import {
  LANDLORD_PROSPECTUS_PRICE_CENTS,
  LANDLORD_FOUNDER_PRICE_CENTS,
  LANDLORD_FOUNDER_TURNAROUND_DAYS,
  PROJECT_BINDER_PRICE_CENTS,
  PROJECT_BINDER_TURNAROUND_DAYS,
} from "@shared/subscription-tiers";

export interface DocumentOrderFulfillmentResult {
  accessToken: string;
  firstFulfillment: boolean;
  address: string;
  email: string | null;
  productType: DocumentOrderProductType;
}

export interface ProductConfig {
  productType: DocumentOrderProductType;
  productName: string;
  priceCents: number;
  metadataProduct: string;
  turnaroundLabel: string;
  emailBody: (address: string) => string;
  /** Stripe checkout line-item description (drives price_data). */
  checkoutDescription: string;
  /** SPA landing path (without leading slash) for success/cancel URLs. */
  landingPath: string;
  /**
   * Instant tier: the AI pipeline generates AND delivers on purchase, so we
   * skip the "in queue" email (the generator fires the "ready" email instead).
   */
  instant?: boolean;
  /**
   * Fire the AI generator on first fulfillment (paid). Instant tiers deliver
   * immediately; non-instant (founder) tiers produce a draft for review.
   */
  autoGenerate?: boolean;
};

const CONFIGS: Record<string, ProductConfig> = {
  landlord_prospectus: {
    productType: "landlord_prospectus",
    productName: "Landlord Prospectus",
    priceCents: LANDLORD_PROSPECTUS_PRICE_CENTS,
    metadataProduct: "landlord_prospectus",
    turnaroundLabel: "instant",
    checkoutDescription:
      "Instant investor-grade prospectus arguing your laundromat is the lowest-risk anchor tenant — anchor-tenant case, demographics, daypart traffic, recession resilience, lease economics. Delivered in seconds.",
    landingPath: "landlord-prospectus",
    instant: true,
    autoGenerate: true,
    emailBody: (address) =>
      `Your Landlord Prospectus for ${address} is being generated right now and will land in your inbox within a couple of minutes.`,
  },
  landlord_prospectus_founder: {
    productType: "landlord_prospectus_founder",
    productName: "Landlord Prospectus — Founder-Reviewed",
    priceCents: LANDLORD_FOUNDER_PRICE_CENTS,
    metadataProduct: "landlord_prospectus_founder",
    turnaroundLabel: `${LANDLORD_FOUNDER_TURNAROUND_DAYS} business days`,
    checkoutDescription:
      "Everything in the instant Landlord Prospectus, then personally reviewed, edited, and signed by Nick — a 3rd-generation laundromat owner — before it ships. Hand-finished, founder-signed.",
    landingPath: "landlord-prospectus",
    instant: false,
    autoGenerate: true,
    emailBody: (address) =>
      `Your Founder-Reviewed Landlord Prospectus for ${address} is in the queue. Nick personally reviews, edits, and signs every founder-reviewed prospectus before it ships — typically within ${LANDLORD_FOUNDER_TURNAROUND_DAYS} business days. ` +
      `When it's signed and ready you'll get a second email with the download link.`,
  },
  project_binder: {
    productType: "project_binder",
    productName: "Project Binder",
    priceCents: PROJECT_BINDER_PRICE_CENTS,
    metadataProduct: "project_binder",
    turnaroundLabel: `${PROJECT_BINDER_TURNAROUND_DAYS} business days`,
    checkoutDescription:
      "Founder co-authored deal package: 30-minute intake call + 1-hour revision call, branded binder PDF + editable Google Doc copy. Hand-built around your specific deal.",
    landingPath: "project-binder",
    emailBody: (address) =>
      `Your Project Binder for ${address} is in the queue. Expected delivery: ${PROJECT_BINDER_TURNAROUND_DAYS} business days. ` +
      `Within 24 hours Nick will reach out to schedule your 30-minute intake call so the binder is built around your specific deal. ` +
      `You'll receive a download link for the final PDF and an editable Google Doc copy when complete.`,
  },
};

export function getProductConfig(productType: string): ProductConfig | null {
  return CONFIGS[productType] || null;
}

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

export async function fulfillDocumentOrderFromSession(
  session: Stripe.Checkout.Session,
): Promise<DocumentOrderFulfillmentResult> {
  const product = String(session.metadata?.product || "");
  const config = getProductConfig(product);
  if (!config) {
    throw new Error(`Unknown document order product: ${product}`);
  }

  if (
    session.mode !== "payment" ||
    session.currency !== "usd" ||
    session.amount_total !== config.priceCents
  ) {
    throw new Error(`Session is not a valid ${config.productName} purchase`);
  }
  if (session.payment_status !== "paid") {
    throw new Error(`${config.productName} session not yet paid (status=${session.payment_status})`);
  }

  const sessionId = session.id;
  const buyerEmail =
    session.customer_details?.email || (session.customer_email as string | null) || null;
  const address = String(session.metadata?.address || "");
  const paymentIntentId =
    typeof session.payment_intent === "string" ? session.payment_intent : null;

  // Race-safe fulfillment: atomic CAS on status='pending' for the transition,
  // and onConflictDoUpdate for the insert path so two callers racing the
  // first-fulfillment cannot both believe they won.
  const newAccessToken = randomBytes(24).toString("hex");

  // Path A: row already exists (checkout endpoint created a pending row).
  // Atomically flip pending -> paid in a single UPDATE; only the winner gets
  // a returning row, so only the winner sends the email.
  const flipped = await db
    .update(documentOrders)
    .set({
      status: "paid",
      stripePaymentIntentId: paymentIntentId,
      purchasedAt: new Date(),
      email: sql`COALESCE(${documentOrders.email}, ${buyerEmail})`,
    } as any)
    .where(
      and(
        eq(documentOrders.stripeSessionId, sessionId),
        eq(documentOrders.status, "pending"),
      ),
    )
    .returning({ id: documentOrders.id, accessToken: documentOrders.accessToken });

  let accessToken: string | null | undefined;
  let firstFulfillment = false;

  if (flipped.length > 0) {
    accessToken = flipped[0].accessToken;
    firstFulfillment = true;
  } else {
    // Either already fulfilled, or no row exists (webhook arrived before checkout-insert).
    const [existing] = await db
      .select()
      .from(documentOrders)
      .where(eq(documentOrders.stripeSessionId, sessionId))
      .limit(1);

    if (existing) {
      accessToken = existing.accessToken;
      // already paid/in_review/ready/delivered — no-op
    } else {
      // Insert with conflict guard. If two callers race the insert, only one wins.
      const inserted = await db
        .insert(documentOrders)
        .values({
          productType: config.productType,
          email: buyerEmail,
          address,
          stripeSessionId: sessionId,
          stripePaymentIntentId: paymentIntentId,
          amount: session.amount_total || config.priceCents,
          status: "paid",
          accessToken: newAccessToken,
          purchasedAt: new Date(),
        } as any)
        .onConflictDoNothing({ target: documentOrders.stripeSessionId })
        .returning({ id: documentOrders.id, accessToken: documentOrders.accessToken });

      if (inserted.length > 0) {
        accessToken = inserted[0].accessToken;
        firstFulfillment = true;
      } else {
        // Lost the race — re-read.
        const [winner] = await db
          .select()
          .from(documentOrders)
          .where(eq(documentOrders.stripeSessionId, sessionId))
          .limit(1);
        accessToken = winner?.accessToken;
      }
    }
  }

  // Send "received, in queue" email only on first transition into paid — and
  // only for non-instant tiers. Instant tiers deliver in seconds, so the
  // generator fires the single "ready" email instead (no queue email).
  if (firstFulfillment && buyerEmail && accessToken && !config.instant) {
    try {
      const baseUrl = getBaseUrl();
      const orderUrl = `${baseUrl}/my-reports`;
      const { sendPaidProductReceiptEmail } = await import("../email/paid-product-receipt");
      await sendPaidProductReceiptEmail({
        to: buyerEmail,
        productName: `${config.productName} — order received`,
        productSubtitle: address,
        ctaLabel: "View Order Status",
        ctaUrl: orderUrl,
        bodyText: config.emailBody(address),
        amountCents: session.amount_total ?? config.priceCents,
        source: config.productType,
      });
    } catch (mailErr: any) {
      console.error(`[${config.productType}] Email send failed:`, mailErr?.message || mailErr);
    }
  }

  // Fire the AI generator (fire-and-forget) on first fulfillment for
  // auto-generated tiers. The generator's own paid→drafting CAS makes this
  // idempotent, so racing webhook + verify calls cannot double-generate.
  if (firstFulfillment && config.autoGenerate) {
    void (async () => {
      try {
        const [row] = await db
          .select({ id: documentOrders.id })
          .from(documentOrders)
          .where(eq(documentOrders.stripeSessionId, sessionId))
          .limit(1);
        if (!row) return;
        const { generateLandlordProspectusForOrder } = await import("../landlord-prospectus/generator");
        await generateLandlordProspectusForOrder(row.id);
      } catch (genErr: any) {
        console.error(`[${config.productType}] generator dispatch failed:`, genErr?.message || genErr);
      }
    })();
  }

  return {
    accessToken: accessToken!,
    firstFulfillment,
    address,
    email: buyerEmail,
    productType: config.productType,
  };
}

/**
 * Sends the "your order is ready" email after admin uploads the final PDF
 * and marks the order as `delivered`. Called from
 * server/routes/admin-document-orders.ts.
 */
export async function sendOrderReadyEmail(
  order: { productType: string; email: string | null; address: string | null; accessToken: string | null; amount: number },
): Promise<void> {
  if (!order.email || !order.accessToken) return;
  const config = getProductConfig(order.productType);
  if (!config) return;

  const baseUrl = getBaseUrl();
  const downloadUrl = `${baseUrl}/api/document-orders/download?token=${encodeURIComponent(order.accessToken)}`;

  try {
    const { sendPaidProductReceiptEmail } = await import("../email/paid-product-receipt");
    await sendPaidProductReceiptEmail({
      to: order.email,
      productName: `${config.productName} — ready to download`,
      productSubtitle: order.address || undefined,
      ctaLabel: "Download Your PDF",
      ctaUrl: downloadUrl,
      bodyText:
        `Your ${config.productName} for ${order.address || "your deal"} is complete and signed. ` +
        `The download link below stays active in your account — bookmark /my-reports for future access. ` +
        `Reply to this email if anything needs a revision; the price includes one round of changes.`,
      amountCents: order.amount,
      source: `${order.productType}_delivered`,
    });
  } catch (err: any) {
    console.error(`[${order.productType}] ready-email failed:`, err?.message || err);
  }
}
