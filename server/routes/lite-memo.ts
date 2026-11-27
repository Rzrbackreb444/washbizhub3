// LITE_MEMO ($49) checkout — half-price entry point to the Acquisition
// Memo product. Stripe price ID is sourced from env STRIPE_PRICE_LITE_MEMO
// (recurring would be set via dashboard); if not set, the endpoint 404s
// so the UI auto-hides the upsell.

import type { Express, Request, Response } from "express";
import Stripe from "stripe";
import { db } from "../db";
import { reportPurchases, users, acquisitionMemos } from "@shared/schema";
import { eq } from "drizzle-orm";
import { randomBytes } from "crypto";
import { LITE_MEMO_PRICE_CENTS, isLiteMemoEnabled, ACQUISITION_MEMO_PRICE_CENTS } from "@shared/subscription-tiers";
import { buildStripeMetadata, parseUtmFromBody } from "../lib/stripe-metadata";

function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return new Stripe(key, { apiVersion: "2025-08-27.basil" as any });
}

function getBaseUrl(): string {
  const dev = process.env.REPLIT_DEV_DOMAIN;
  if (dev) return dev.startsWith("http") ? dev : `https://${dev}`;
  return "https://washbizhub.com";
}

export function registerLiteMemoRoutes(app: Express): void {
  // Public config endpoint — UI calls this to know whether to render the upsell
  app.get("/api/lite-memo/config", (_req, res) => {
    res.json({
      enabled: isLiteMemoEnabled(),
      priceCents: LITE_MEMO_PRICE_CENTS,
      priceDollars: Math.round(LITE_MEMO_PRICE_CENTS / 100),
    });
  });

  app.post("/api/lite-memo/checkout", async (req: Request, res: Response) => {
    try {
      if (!isLiteMemoEnabled()) {
        return res.status(404).json({ error: "Lite Memo not currently available" });
      }
      const stripe = getStripe();
      if (!stripe) {
        return res.status(503).json({ error: "Payment provider not configured" });
      }

      const { email, address, lat, lng } = req.body || {};
      const userId = (req as any).userId || null;
      if (!email || typeof email !== "string") {
        return res.status(400).json({ error: "Email is required" });
      }
      if (!address || typeof address !== "string") {
        return res.status(400).json({ error: "Address is required" });
      }

      // Block if user already has Pro
      if (userId) {
        const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
        if (user && (user.isPro || ["pro", "business", "enterprise"].includes(user.subscriptionTier || ""))) {
          return res.status(400).json({
            error: "You already have unlimited memo access with Pro",
            hasAccess: true,
          });
        }
      }

      const accessToken = randomBytes(32).toString("hex");
      const baseUrl = getBaseUrl();
      const successUrl = `${baseUrl}/report-success?type=lite_memo&session_id={CHECKOUT_SESSION_ID}&token=${accessToken}`;
      const cancelUrl = `${baseUrl}/acquisition-memo?canceled=true`;

      // Prefer a configured Stripe price ID (so it shows up in dashboard reports
      // with the right product name); otherwise fall back to inline price_data.
      const priceId = process.env.STRIPE_PRICE_LITE_MEMO;
      const lineItem: Stripe.Checkout.SessionCreateParams.LineItem = priceId
        ? { price: priceId, quantity: 1 }
        : {
            price_data: {
              currency: "usd",
              product_data: {
                name: "Acquisition Memo Lite",
                description: "3-section memo: Verdict + Max Offer Cap + Risk Register. Upgradeable to full $129 memo.",
                images: ["https://washbizhub.com/washbizhub-logo-square.png"],
              },
              unit_amount: LITE_MEMO_PRICE_CENTS,
            },
            quantity: 1,
          };

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: [lineItem],
        mode: "payment",
        success_url: successUrl,
        cancel_url: cancelUrl,
        customer_email: email,
        metadata: buildStripeMetadata({
          product: "lite_memo",
          funnel: parseUtmFromBody(req.body)?.funnel || "acquisition_memo_landing",
          userId,
          utm: parseUtmFromBody(req.body),
          extras: {
            type: "report_purchase",
            reportType: "lite_memo",
            email,
            accessToken,
            address,
            lat: lat?.toString(),
            lng: lng?.toString(),
          },
        }),
        allow_promotion_codes: true,
      });

      // Pending row so reconcile / heal-stripe-session can fulfill if webhook flakes.
      // Schema fields verified against shared/schema.ts reportPurchases definition:
      // amount (cents), currency, reportContext (jsonb for address/lat/lng).
      await db.insert(reportPurchases).values({
        userId: userId || null,
        email,
        reportType: "lite_memo",
        amount: LITE_MEMO_PRICE_CENTS,
        currency: "usd",
        stripeSessionId: session.id,
        status: "pending",
        accessToken,
        reportContext: {
          address,
          lat: typeof lat === "number" ? lat : (lat ? Number(lat) : undefined),
          lng: typeof lng === "number" ? lng : (lng ? Number(lng) : undefined),
        },
      });

      try {
        const { logCheckoutSessionCreated } = await import("../lib/analytics-events");
        logCheckoutSessionCreated({
          product: "lite_memo",
          amountCents: LITE_MEMO_PRICE_CENTS,
          userId: userId || null,
          page: "/acquisition-memo",
          stripeSessionId: session.id,
          funnel: "lite_memo_landing",
          extraMeta: { email },
        });
      } catch {}

      res.json({ checkoutUrl: session.url, sessionId: session.id });
    } catch (err: any) {
      console.error("[lite-memo/checkout] error:", err?.message);
      res.status(500).json({ error: "Checkout failed" });
    }
  });

  // Lite → Full upgrade. Buyer already paid $49; this charges the $200
  // difference and on Stripe webhook success the memo row's tier flips to
  // "full", which reveals the remaining 11 sections in the viewer on next load.
  // The upgrade is bound to a specific memo slug so we can resolve it back in
  // the webhook without trusting client metadata for ownership.
  app.post("/api/lite-memo/:slug/upgrade", async (req: Request, res: Response) => {
    try {
      const stripe = getStripe();
      if (!stripe) return res.status(503).json({ error: "Payment provider not configured" });
      const slug = req.params.slug;
      const [memo] = await db.select().from(acquisitionMemos).where(eq(acquisitionMemos.slug, slug)).limit(1);
      if (!memo) return res.status(404).json({ error: "Memo not found" });
      if (memo.tier !== "lite") {
        return res.status(400).json({ error: "This memo is already on the full tier", alreadyFull: true });
      }

      const upgradeCents = Math.max(0, ACQUISITION_MEMO_PRICE_CENTS - LITE_MEMO_PRICE_CENTS);
      const baseUrl = getBaseUrl();
      const successUrl = `${baseUrl}/acquisition-memo/${slug}?upgraded=1`;
      const cancelUrl = `${baseUrl}/acquisition-memo/${slug}`;

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: [{
          price_data: {
            currency: "usd",
            product_data: {
              name: "Acquisition Memo — Lite to Full Upgrade",
              description: `Unlock the remaining 11 sections of your memo for ${memo.address}.`,
              images: ["https://washbizhub.com/washbizhub-logo-square.png"],
            },
            unit_amount: upgradeCents,
          },
          quantity: 1,
        }],
        mode: "payment",
        success_url: successUrl,
        cancel_url: cancelUrl,
        customer_email: memo.email || undefined,
        metadata: buildStripeMetadata({
          product: "lite_memo_upgrade",
          funnel: "acquisition_memo_viewer_upgrade",
          userId: memo.userId,
          extras: {
            type: "report_purchase",
            memoSlug: slug,
            memoId: String(memo.id),
            address: memo.address,
            upgradeKind: "lite_to_full",
          },
        }),
      });

      res.json({ checkoutUrl: session.url, sessionId: session.id });
    } catch (err: any) {
      console.error("[lite-memo/upgrade] error:", err?.message);
      res.status(500).json({ error: "Upgrade checkout failed" });
    }
  });
}
