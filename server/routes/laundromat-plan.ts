/**
 * /api/laundromat-plan/* — routes for the New Build Plan ($499 / 3-per-mo Pro).
 *
 *   POST  /api/laundromat-plan/generate    — Pro-tier direct generation (quota-enforced)
 *   POST  /api/laundromat-plan/checkout    — anon/non-Pro: $499 Stripe Checkout
 *   GET   /api/laundromat-plan/:slug       — viewer (auth: owner OR shareToken)
 *
 * Stripe webhook fulfillment lives in server/report-purchase-routes.ts (uses
 * `generateLaundromatPlan` directly with purchaseSource: "stripe").
 */

import { Router, type Request, type Response } from "express";
import { z } from "zod";
import Stripe from "stripe";
import { timingSafeEqual, randomBytes } from "crypto";
import { db } from "../db";
import { users, reportPurchases } from "@shared/schema";
import { eq } from "drizzle-orm";
import { getUserId } from "../services/unified-auth";
import { enforceFreeQuota } from "../lib/quota";
import { generateLaundromatPlan, getPlanBySlug, createPendingPlanRow } from "../laundromat-plan/generator";
import {
  LAUNDROMAT_PLAN_PRICE_CENTS,
  LAUNDROMAT_PLAN_PRICE_DOLLARS,
  LAUNDROMAT_PLAN_PRO_LIMIT_PER_MONTH,
} from "@shared/subscription-tiers";

const router = Router();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-06-20" as any,
});

function safeEqualStr(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

// ---------- Zod input schema (matches PlanInput; see server/laundromat-plan/types.ts) ----------

const equipmentItemSchema = z.object({
  type: z.string().min(1),
  category: z.enum(["washer", "dryer", "combo"]),
  capacity: z.string().min(1),
  capacityLb: z.number().positive(),
  quantity: z.number().int().positive().max(200),
  brand: z.string().optional(),
  costEach: z.number().nonnegative().optional(),
  heat: z.enum(["gas", "electric"]).optional(),
});

const planInputSchema = z.object({
  address: z.string().min(5).max(500),
  lat: z.number().nullable().optional(),
  lng: z.number().nullable().optional(),
  state: z.string().length(2).nullable().optional(),
  sqFt: z.number().positive().max(50000),
  propertyType: z.enum(["lease", "own"]),
  purchasePrice: z.number().nonnegative().optional(),
  marketTier: z.enum(["budget", "value", "standard", "premium", "luxury"]),
  avgVendPrice: z.number().positive().max(50),
  equipment: z.array(equipmentItemSchema).min(1).max(80),
  buildOutPerSqFt: z.number().nonnegative().max(500),
  permits: z.number().nonnegative(),
  signage: z.number().nonnegative(),
  securityDeposit: z.number().nonnegative(),
  plumbingElectrical: z.number().nonnegative(),
  monthlyOpex: z.number().nonnegative(),
  workingCapitalMonths: z.number().int().min(0).max(24),
  includeWdf: z.boolean().optional(),
  wdfLbsPerDay: z.number().nonnegative().optional(),
  wdfPricePerLb: z.number().nonnegative().optional(),
});

async function resolveProUser(req: Request): Promise<{ userId: string | null; isPro: boolean; email: string | null }> {
  const userId = getUserId(req) || (req as any).session?.userId || null;
  if (!userId) return { userId: null, isPro: false, email: null };
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return { userId, isPro: false, email: null };
  const isPro =
    !!user.isAdmin ||
    !!user.isPro ||
    ["pro", "business", "enterprise"].includes((user.subscriptionTier || "").toLowerCase());
  return { userId, isPro, email: user.email || null };
}

function getBaseUrl(req: Request): string {
  const dev = process.env.REPLIT_DEV_DOMAIN;
  if (dev) return dev.startsWith("http") ? dev : `https://${dev}`;
  const proto = (req.headers["x-forwarded-proto"] as string) || req.protocol || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  return `${proto}://${host}`;
}

// ============================================================
// POST /api/laundromat-plan/generate — Pro-only direct generation
// ============================================================
router.post("/api/laundromat-plan/generate", async (req: Request, res: Response) => {
  try {
    const parsed = planInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid request", details: parsed.error.flatten() });
    }

    const { userId, isPro, email: userEmail } = await resolveProUser(req);
    if (!userId || !isPro) {
      return res.status(402).json({
        error: "pro_required",
        message: `New Build Plans require a Pro subscription or a one-time purchase ($${LAUNDROMAT_PLAN_PRICE_DOLLARS}).`,
        purchaseUrl: "/pricing",
      });
    }

    // Pro tier monthly limit (sourced from shared/subscription-tiers.ts)
    const limited = await enforceFreeQuota({
      feature: "laundromat_plan",
      identifier: `u:${userId}`,
      period: "month",
      limit: LAUNDROMAT_PLAN_PRO_LIMIT_PER_MONTH,
    });
    if (!limited.allowed) {
      return res.status(429).json({
        error: "monthly_limit_reached",
        message: `You've used all ${LAUNDROMAT_PLAN_PRO_LIMIT_PER_MONTH} New Build Plans this month. Resets on the 1st.`,
        used: limited.used,
        limit: limited.limit,
      });
    }

    const result = await generateLaundromatPlan({
      input: parsed.data,
      userId,
      email: userEmail,
      purchaseSource: "pro",
    });
    return res.json({ ...result, viewerUrl: `/laundromat-plan/${result.slug}` });
  } catch (err: any) {
    console.error("[laundromat-plan] generate error:", err?.message || err);
    return res.status(500).json({ error: "generation_failed", message: err?.message });
  }
});

// ============================================================
// POST /api/laundromat-plan/checkout — anon / one-time $499 purchase
//
// Flow (mirrors acquisition-memo so anon claim, /report-success verify,
// and webhook idempotency all keep working):
//   1. Persist the wizard payload as a `pending_payment` plan row
//      (full input lives in DB — Stripe metadata only carries the planId).
//   2. Insert a `reportPurchases` row keyed by stripeSessionId so the
//      generic claim-anon + verify endpoints work unchanged.
//   3. Create the Checkout session with `type=report_purchase` so the main
//      Stripe webhook in server/index.ts dispatches to the report fulfillment
//      hook, which then calls `buildPendingPlan(planId)`.
//   4. Send the buyer to /laundromat-plan/{slug}?t={token} — the viewer
//      handles the pending → ready transition.
// ============================================================
router.post("/api/laundromat-plan/checkout", async (req: Request, res: Response) => {
  try {
    const bodySchema = z.object({
      planInput: planInputSchema,
      email: z.string().email().optional(),
    });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid request", details: parsed.error.flatten() });
    }

    const sessionUserId = getUserId(req) || (req as any).session?.userId || null;
    const baseUrl = getBaseUrl(req);
    const buyerEmail = parsed.data.email || null;

    // 1. Persist the full plan input as a pending row. We stamp stripeSessionId
    //    after we know it (Stripe call comes next).
    const pending = await createPendingPlanRow({
      input: parsed.data.planInput,
      userId: sessionUserId,
      email: buyerEmail,
    });

    // 2. Create Stripe checkout session. success_url goes straight to the
    //    viewer (with shareToken) so anon buyers never need to log in to
    //    see their plan render.
    const successUrl = `${baseUrl}/laundromat-plan/${pending.slug}?t=${pending.shareToken}&session_id={CHECKOUT_SESSION_ID}`;
    const stripeSession = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [{
        price_data: {
          currency: "usd",
          product_data: {
            name: "New Build Plan (Engineering-Grade)",
            description: `Banker-grade laundromat build plan for ${parsed.data.planInput.address.slice(0, 100)}`,
          },
          unit_amount: LAUNDROMAT_PLAN_PRICE_CENTS,
        },
        quantity: 1,
      }],
      customer_email: buyerEmail || undefined,
      success_url: successUrl,
      cancel_url: `${baseUrl}/laundromat-planner?canceled=1`,
      metadata: {
        // `type` is the gate the main Stripe webhook in server/index.ts checks.
        type: "report_purchase",
        reportType: "laundromat_plan",
        // planId is the only handle we need — full input is on the DB row.
        planId: String(pending.id),
        slug: pending.slug,
        userId: sessionUserId || "",
        email: buyerEmail || "",
        address: parsed.data.planInput.address.slice(0, 200),
      },
    });

    // 3. Stamp the Stripe session id back on the plan row (needed for
    //    idempotency + claim-anon by-session lookups).
    const { laundromatPlans } = await import("@shared/schema");
    await db.update(laundromatPlans)
      .set({ stripeSessionId: stripeSession.id })
      .where(eq(laundromatPlans.id, pending.id));

    // 4. Insert a reportPurchases row so the existing claim-anon-on-login
    //    path (server/report-purchase-routes.ts L216) finds this purchase
    //    and links the plan row to the new account when the buyer signs up.
    const accessToken = randomBytes(24).toString("hex");
    try {
      await db.insert(reportPurchases).values({
        userId: sessionUserId || null,
        email: buyerEmail || "",
        reportType: "laundromat_plan",
        reportContext: { planId: pending.id, slug: pending.slug, address: parsed.data.planInput.address },
        stripeSessionId: stripeSession.id,
        amount: LAUNDROMAT_PLAN_PRICE_CENTS,
        currency: "usd",
        status: "pending",
        accessToken,
      });
    } catch (purchaseErr: any) {
      // Non-fatal — the plan still generates from the webhook because the
      // hook keys off planId in metadata, not the reportPurchases row.
      console.error("[laundromat-plan] reportPurchases insert failed (non-fatal):", purchaseErr?.message);
    }

    return res.json({
      url: stripeSession.url,
      sessionId: stripeSession.id,
      planId: pending.id,
      slug: pending.slug,
    });
  } catch (err: any) {
    console.error("[laundromat-plan] checkout error:", err?.message || err);
    return res.status(500).json({ error: "checkout_failed", message: err?.message });
  }
});

// ============================================================
// GET /api/laundromat-plan/:slug — viewer payload
// Auth: owner (logged-in matches userId) OR shareToken in ?t= query OR isShowcase
// ============================================================
router.get("/api/laundromat-plan/:slug", async (req: Request, res: Response) => {
  try {
    const slug = (req.params.slug || "").trim();
    if (!slug) return res.status(400).json({ error: "missing_slug" });
    const plan = await getPlanBySlug(slug);
    if (!plan) return res.status(404).json({ error: "not_found" });

    const userId = getUserId(req) || (req as any).session?.userId || null;
    const tokenParam = (req.query.t as string | undefined) || undefined;
    const isOwner = !!userId && plan.userId === userId;
    const tokenOk = safeEqualStr(plan.shareToken, tokenParam);
    const showcase = !!plan.isShowcase;

    if (!isOwner && !tokenOk && !showcase) {
      return res.status(403).json({ error: "forbidden", message: "This plan is private. Use the share link from your email." });
    }

    return res.json({
      id: plan.id,
      slug: plan.slug,
      address: plan.address,
      status: plan.status,
      input: plan.input,
      computed: plan.computed,
      sections: plan.sections,
      pdfUrl: plan.pdfUrl,
      isShowcase: plan.isShowcase,
      generatedAt: plan.generatedAt,
      createdAt: plan.createdAt,
      errorMessage: plan.errorMessage,
    });
  } catch (err: any) {
    console.error("[laundromat-plan] fetch error:", err?.message || err);
    return res.status(500).json({ error: "fetch_failed", message: err?.message });
  }
});

export default router;
