/**
 * Public-facing routes for hand-touched document orders:
 *   POST /api/document-orders/checkout    — create Stripe checkout for either SKU
 *   GET  /api/document-orders/verify      — verify on redirect
 *   GET  /api/document-orders/mine        — list current user's orders
 *   GET  /api/document-orders/download    — secure download by access token
 *
 * Mounted via server/routes.ts. See server/fulfillment/document-orders.ts for
 * the fulfillment helper that is reused by both this verify endpoint and the
 * Stripe webhook safety net in server/index.ts.
 */
import { Router } from "express";
import { randomBytes } from "crypto";
import { z } from "zod";
import { and, desc, eq, or, sql } from "drizzle-orm";
import Stripe from "stripe";
import { db } from "../db";
import { documentOrders, DOCUMENT_ORDER_PRODUCT_TYPES } from "@shared/schema";
import {
  LANDLORD_PROSPECTUS_PRICE_CENTS,
  PROJECT_BINDER_PRICE_CENTS,
} from "@shared/subscription-tiers";
import { buildStripeMetadata, parseUtmFromBody } from "../lib/stripe-metadata";

// Simple in-memory limiter (per-IP + per-key). Mirrors what SBA pack does.
const _limiterStore = new Map<string, { count: number; resetAt: number }>();
function rateLimitMiddleware(max: number, windowMs: number, key: string) {
  return (req: any, res: any, next: any) => {
    const id = `${key}:${req.ip || "anon"}`;
    const now = Date.now();
    const entry = _limiterStore.get(id);
    if (!entry || entry.resetAt < now) {
      _limiterStore.set(id, { count: 1, resetAt: now + windowMs });
      return next();
    }
    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({ error: "Too many requests" });
    }
    next();
  };
}
import { fulfillDocumentOrderFromSession, getProductConfig } from "../fulfillment/document-orders";

const router = Router();

const STRIPE_KEY = process.env.STRIPE_SECRET_KEY;
const stripe: Stripe | null = STRIPE_KEY
  ? new Stripe(STRIPE_KEY, { apiVersion: "2025-05-28.basil" as any })
  : null;

function getBaseUrl(req: any): string {
  return process.env.BASE_URL || `https://${req.headers.host}`;
}

const checkoutBodySchema = z.object({
  productType: z.enum(DOCUMENT_ORDER_PRODUCT_TYPES),
  address: z.string().min(3).max(500),
  email: z.string().email().optional(),
  dealContext: z
    .object({
      leaseTermYears: z.number().optional(),
      askPriceDollars: z.number().optional(),
      monthlyRentDollars: z.number().optional(),
      goal: z.string().max(2000).optional(),
      extraNotes: z.string().max(4000).optional(),
    })
    .optional(),
});

router.post(
  "/api/document-orders/checkout",
  rateLimitMiddleware(10, 60000, "document-orders-checkout"),
  async (req: any, res) => {
    try {
      if (!stripe) {
        return res.status(503).json({ error: "Payment service unavailable" });
      }
      const parsed = checkoutBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res
          .status(400)
          .json({ error: parsed.error.issues[0]?.message || "Invalid request" });
      }
      const { productType, address, email, dealContext } = parsed.data;

      const config = getProductConfig(productType);
      if (!config) {
        return res.status(400).json({ error: "Unknown product type" });
      }

      const baseUrl = getBaseUrl(req);

      const accessToken = randomBytes(24).toString("hex");

      const session = await stripe.checkout.sessions.create(
        {
          payment_method_types: ["card"],
          mode: "payment",
          line_items: [
            {
              price_data: {
                currency: "usd",
                product_data: {
                  name: config.productName,
                  description: config.checkoutDescription,
                  images: ["https://washbizhub.com/washbizhub-logo-square.png"],
                },
                unit_amount: config.priceCents,
              },
              quantity: 1,
            },
          ],
          ...(email ? { customer_email: email } : {}),
          success_url: `${baseUrl}/${config.landingPath}/success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${baseUrl}/${config.landingPath}`,
          metadata: buildStripeMetadata({
            product: productType,
            funnel: parseUtmFromBody(req.body)?.funnel || `${productType}_landing`,
            userId: req.user?.id || null,
            utm: parseUtmFromBody(req.body),
            extras: { address: address.slice(0, 450) },
          }),
        },
        {
          idempotencyKey: `co-${productType}-${email || req.user?.id || req.ip || "anon"}-${address
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "")
            .slice(0, 40)}-${Math.floor(Date.now() / 300000)}`.slice(0, 200),
        },
      );

      await db
        .insert(documentOrders)
        .values({
          productType,
          userId: req.user?.id || null,
          email: email || null,
          address,
          dealContext: dealContext || null,
          stripeSessionId: session.id,
          amount: config.priceCents,
          accessToken,
        } as any)
        .onConflictDoNothing();

      // Bind to browser session for same-browser verify-on-redirect
      try {
        const sess = (req as any).session;
        if (sess) {
          const list: string[] = Array.isArray(sess.pendingDocOrderCheckouts)
            ? sess.pendingDocOrderCheckouts
            : [];
          sess.pendingDocOrderCheckouts = [session.id, ...list.filter((id: string) => id !== session.id)].slice(0, 5);
        }
      } catch (_) {}

      res.json({ url: session.url, sessionId: session.id });
    } catch (err: any) {
      console.error("[document-orders/checkout]", err?.message || err);
      res.status(500).json({ error: "Could not create checkout session" });
    }
  },
);

router.get(
  "/api/document-orders/verify",
  rateLimitMiddleware(20, 60000, "document-orders-verify"),
  async (req: any, res) => {
    try {
      if (!stripe) {
        return res.status(503).json({ error: "Payment service unavailable" });
      }
      const sessionId = String(req.query.session_id || "");
      if (!sessionId.startsWith("cs_")) {
        return res.status(400).json({ error: "Invalid session id" });
      }

      const session = await stripe.checkout.sessions.retrieve(sessionId);
      const product = String(session.metadata?.product || "");
      const config = getProductConfig(product);
      if (!config) {
        return res.status(400).json({ error: "Session is not a valid document order" });
      }

      const ACCEPTED_PRICES = new Set<number>([config.priceCents]);
      if (
        session.mode !== "payment" ||
        session.currency !== "usd" ||
        !ACCEPTED_PRICES.has(session.amount_total ?? -1)
      ) {
        return res
          .status(400)
          .json({ error: `Session is not a valid ${config.productName} purchase` });
      }

      if (session.payment_status !== "paid") {
        return res
          .status(402)
          .json({ error: "Payment not completed", status: session.payment_status });
      }

      // Ownership: either same-browser pending-checkout marker, OR logged-in
      // user who owns the row (by userId or verified email). Reject otherwise
      // so a leaked session_id cannot trigger fulfillment or leak metadata.
      const sess = (req as any).session;
      const ownsBySession: boolean =
        !!sess &&
        Array.isArray(sess.pendingDocOrderCheckouts) &&
        sess.pendingDocOrderCheckouts.includes(sessionId);

      let ownsByUser = false;
      if (!ownsBySession && req.user?.id) {
        const [row] = await db
          .select({ userId: documentOrders.userId, email: documentOrders.email })
          .from(documentOrders)
          .where(eq(documentOrders.stripeSessionId, sessionId))
          .limit(1);
        if (row) {
          if (row.userId && row.userId === req.user.id) ownsByUser = true;
          else if (
            req.user.email &&
            row.email &&
            row.email.toLowerCase() === String(req.user.email).toLowerCase()
          )
            ownsByUser = true;
        }
      }

      if (!ownsBySession && !ownsByUser) {
        return res.status(403).json({ error: "Not your session" });
      }

      const result = await fulfillDocumentOrderFromSession(session);

      return res.json({
        ok: true,
        productType: result.productType,
        productName: config.productName,
        address: result.address,
        turnaround: config.turnaroundLabel,
      });
    } catch (err: any) {
      console.error("[document-orders/verify]", err?.message || err);
      res.status(500).json({ error: err?.message || "Verify failed" });
    }
  },
);

router.get("/api/document-orders/mine", async (req: any, res) => {
  try {
    const sessionUser = req.user || (req.session as any)?.user;
    if (!sessionUser?.id && !sessionUser?.email) {
      return res.json({ orders: [] });
    }

    const conditions = [];
    if (sessionUser.id) conditions.push(eq(documentOrders.userId, sessionUser.id));
    if (sessionUser.email)
      conditions.push(sql`LOWER(${documentOrders.email}) = LOWER(${sessionUser.email})`);

    const rows = await db
      .select({
        id: documentOrders.id,
        productType: documentOrders.productType,
        address: documentOrders.address,
        status: documentOrders.status,
        amount: documentOrders.amount,
        purchasedAt: documentOrders.purchasedAt,
        deliveredAt: documentOrders.deliveredAt,
        accessToken: documentOrders.accessToken,
        hasPdf: sql<boolean>`${documentOrders.finalPdfUrl} IS NOT NULL`,
      })
      .from(documentOrders)
      .where(or(...conditions))
      .orderBy(desc(documentOrders.createdAt))
      .limit(50);

    res.json({ orders: rows });
  } catch (err: any) {
    console.error("[document-orders/mine]", err?.message || err);
    res.status(500).json({ error: "Could not load orders" });
  }
});

router.get("/api/document-orders/download", async (req: any, res) => {
  try {
    const token = String(req.query.token || "");
    if (!token || token.length < 16) {
      return res.status(400).json({ error: "Invalid token" });
    }

    const [order] = await db
      .select()
      .from(documentOrders)
      .where(eq(documentOrders.accessToken, token))
      .limit(1);

    if (!order || order.status !== "delivered" || !order.finalPdfUrl) {
      return res.status(404).json({ error: "Document not ready or not found" });
    }

    return res.redirect(order.finalPdfUrl);
  } catch (err: any) {
    console.error("[document-orders/download]", err?.message || err);
    res.status(500).json({ error: "Download failed" });
  }
});

export default router;
