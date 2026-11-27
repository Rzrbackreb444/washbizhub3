/**
 * OPL Valuation routes — checkout, intake, view, PDF download.
 * Mounted at /api/opl-valuation/* in server/index.ts.
 */
import { Router, Request, Response } from "express";
import Stripe from "stripe";
import { db } from "./db";
import { oplValuations, reportPurchases, users } from "@shared/schema";
import { eq, and, sql } from "drizzle-orm";
import { z } from "zod";
import {
  OPL_SCOPING_PRICE_CENTS, OPL_SCOPING_PRICE_DOLLARS,
  OPL_VALUATION_PRICE_CENTS, OPL_VALUATION_PRICE_DOLLARS,
  OPL_LENDER_PACK_PRICE_CENTS, OPL_LENDER_PACK_PRICE_DOLLARS,
} from "@shared/subscription-tiers";
import { buildStripeMetadata, parseUtmFromBody, getStripeConsent } from "./lib/stripe-metadata";
import { createOplValuationOrder, submitOplIntake } from "./opl-valuation/generator";
import { sendOplValuationPaymentReceivedEmail } from "./email/opl-valuation-payment-received";
import { buildOplValuationPDF } from "./opl-valuation/pdf-builder";
import { getUserId } from "./services/unified-auth";
import { randomBytes } from "crypto";

const router = Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-06-20" as any });

const TIER_PRICING = {
  scoping: { priceInCents: OPL_SCOPING_PRICE_CENTS, dollars: OPL_SCOPING_PRICE_DOLLARS, name: "OPL Scoping Memo + Call", description: "30-minute scoping call + 8-page strategic memo for your commercial / OPL plant. Operator + market read, priority KPIs, comp-multiple range, and Tier B/C recommendation." },
  valuation: { priceInCents: OPL_VALUATION_PRICE_CENTS, dollars: OPL_VALUATION_PRICE_DOLLARS, name: "Full OPL Plant Valuation", description: "25-page investment-grade plant valuation. OPL_PACK 12-factor score, 5-yr DCF + sensitivities, comparable multiples, HLAC gap analysis, equipment ITV, customer-concentration risk, recommended max-offer cap." },
  lender_pack: { priceInCents: OPL_LENDER_PACK_PRICE_CENTS, dollars: OPL_LENDER_PACK_PRICE_DOLLARS, name: "OPL SBA Lender-Grade Pack", description: "Everything in the Full Valuation plus a bank-ready SBA 7(a) loan packet, signed equipment collateral schedule, 5-yr proforma + DSCR walk-through, sources & uses, sponsor bio template, lender cover memo, and a 60-min lender Q&A call." },
} as const;
type OplTier = keyof typeof TIER_PRICING;

// ─── List products ───
router.get("/api/opl-valuation/products", (_req: Request, res: Response) => {
  res.json(Object.entries(TIER_PRICING).map(([id, p]) => ({ id, ...p, priceDollars: p.dollars })));
});

// ─── Stripe checkout ───
router.post("/api/opl-valuation/checkout", async (req: Request, res: Response) => {
  try {
    const schema = z.object({
      tier: z.enum(["scoping", "valuation", "lender_pack"]),
      email: z.string().email(),
      preparedFor: z.string().max(200).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
    const { tier, email, preparedFor } = parsed.data;
    const product = TIER_PRICING[tier as OplTier];
    const userId = getUserId(req);

    const baseUrl = (() => {
      const dev = process.env.REPLIT_DEV_DOMAIN;
      if (dev) return dev.startsWith("http") ? dev : `https://${dev}`;
      return "https://washbizhub.com";
    })();

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      ...getStripeConsent(),
      line_items: [{
        price_data: {
          currency: "usd",
          product_data: { name: product.name, description: product.description, images: ["https://washbizhub.com/washbizhub-logo-square.png"] },
          unit_amount: product.priceInCents,
        },
        quantity: 1,
      }],
      mode: "payment",
      success_url: `${baseUrl}/oplbi-success?tier=${tier}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/oplbi?canceled=1`,
      customer_email: email,
      metadata: buildStripeMetadata({
        product: "opl_valuation",
        funnel: parseUtmFromBody(req.body)?.funnel || "oplbi_landing",
        userId: userId || undefined,
        utm: parseUtmFromBody(req.body),
        // CRITICAL: must use type="report_purchase" so handleReportPurchaseWebhook
        // doesn't early-return at line 1426. reportType="opl_<tier>" is what the
        // OPL block at line 1635 keys off to dispatch to handleOplCheckoutCompleted.
        extras: { type: "report_purchase", reportType: `opl_${tier}`, oplTier: tier, email, preparedFor: preparedFor || "" },
      }),
      allow_promotion_codes: true,
    });

    // Create pending purchase row so the webhook can resolve it; the actual
    // oplValuations row + intake token is created in webhook fulfillment.
    await db.insert(reportPurchases).values({
      userId: userId || null,
      email,
      reportType: `opl_${tier}`,
      reportContext: { preparedFor: preparedFor || "" } as any,
      stripeSessionId: session.id,
      amount: product.priceInCents,
      currency: "usd",
      status: "pending",
      accessToken: randomBytes(32).toString("hex"),
    });

    res.json({ sessionId: session.id, url: session.url });
  } catch (err: any) {
    console.error("[opl-valuation] checkout error:", err?.message || err);
    res.status(500).json({ error: "Checkout failed" });
  }
});

// ─── Resolve session_id → intake link (post-Stripe redirect) ───
router.get("/api/opl-valuation/by-session/:sessionId", async (req: Request, res: Response) => {
  try {
    const [row] = await db.select().from(oplValuations)
      .where(eq(oplValuations.stripeSessionId, req.params.sessionId)).limit(1);
    if (!row) return res.status(404).json({ error: "Order not found yet — webhook may still be processing" });
    res.json({
      slug: row.slug,
      tier: row.tier,
      status: row.status,
      intakeToken: row.intakeToken,
      email: row.email,
    });
  } catch (err: any) {
    res.status(500).json({ error: "Lookup failed" });
  }
});

// ─── Get intake form context (validates token) ───
router.get("/api/opl-valuation/intake/:token", async (req: Request, res: Response) => {
  try {
    const [row] = await db.select().from(oplValuations)
      .where(eq(oplValuations.intakeToken, req.params.token)).limit(1);
    if (!row) return res.status(404).json({ error: "Invalid intake token" });
    res.json({
      slug: row.slug,
      tier: row.tier,
      status: row.status,
      email: row.email,
      alreadySubmitted: row.status !== "awaiting_intake",
    });
  } catch (err: any) {
    res.status(500).json({ error: "Lookup failed" });
  }
});

// ─── Submit intake → triggers async generation ───
router.post("/api/opl-valuation/intake/:token", async (req: Request, res: Response) => {
  try {
    const intakeSchema = z.object({
      plantName: z.string().min(2).max(200),
      plantAddress: z.string().min(2).max(400),
      contactName: z.string().min(2).max(120),
      contactEmail: z.string().email(),
      contactPhone: z.string().max(32).default(""),
      preparedFor: z.string().max(200).default("Confidential"),
      segment: z.enum(["hospitality", "healthcare", "industrial", "mixed"]),
      annualPoundsProcessed: z.coerce.number().nonnegative(),
      annualRevenue: z.coerce.number().nonnegative(),
      ttmEbitda: z.coerce.number(),
      topCustomerPctRevenue: z.coerce.number().min(0).max(100),
      numActiveAccounts: z.coerce.number().int().nonnegative(),
      averageContractYearsRemaining: z.coerce.number().nonnegative().default(2),
      ppoh: z.coerce.number().nonnegative(),
      laborCostPerLb: z.coerce.number().nonnegative(),
      chemicalCostPerLb: z.coerce.number().nonnegative().default(0.06),
      waterGalPerLb: z.coerce.number().nonnegative(),
      waterReclaimPct: z.coerce.number().min(0).max(100).default(0),
      energyPctRevenue: z.coerce.number().min(0).max(100),
      rejectRewashPct: z.coerce.number().min(0).max(100).default(2),
      hlacAccredited: z.coerce.boolean().default(false),
      trsaHygienicallyCleanHC: z.coerce.boolean().default(false),
      steamCapacityAdequate: z.coerce.boolean().default(true),
      equipmentList: z.array(z.object({
        brand: z.string(),
        model: z.string(),
        capacityLb: z.coerce.number().nonnegative().default(0),
        yearInstalled: z.coerce.number().int().min(1970).max(new Date().getFullYear()),
        qty: z.coerce.number().int().positive(),
        type: z.enum(["washer_extractor","tunnel_washer","dryer","ironer","folder","press","other"]),
      })).default([]),
      equipmentModernizationScore: z.coerce.number().min(0).max(10).default(5),
      ownsBuilding: z.coerce.boolean().default(false),
      monthlyRent: z.coerce.number().nonnegative().default(0),
      leaseYearsRemaining: z.coerce.number().nonnegative().default(0),
      additionalNotes: z.string().max(4000).default(""),
    });
    const parsed = intakeSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid intake", details: parsed.error.flatten() });

    const result = await submitOplIntake({ intakeToken: req.params.token, intake: parsed.data });
    if (!result) return res.status(404).json({ error: "Invalid intake token" });
    res.json(result);
  } catch (err: any) {
    console.error("[opl-valuation] intake error:", err?.message || err);
    res.status(500).json({ error: "Intake submission failed" });
  }
});

// ─── Read deliverable (gated by share token OR ownership) ───
router.get("/api/opl-valuation/:slug", async (req: Request, res: Response) => {
  try {
    const [row] = await db.select().from(oplValuations).where(eq(oplValuations.slug, req.params.slug)).limit(1);
    if (!row) return res.status(404).json({ error: "Not found" });
    const userId = getUserId(req);
    const shareToken = String(req.query.t || "");
    const isOwner = userId && row.userId === userId;
    const isAdmin = await (async () => {
      if (!userId) return false;
      const [u] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      return !!u?.isAdmin;
    })();
    const tokenOk = row.shareToken && shareToken && row.shareToken === shareToken;
    if (!isOwner && !isAdmin && !tokenOk) {
      return res.status(403).json({ error: "Access required", needsShareToken: true });
    }
    res.json({
      slug: row.slug,
      tier: row.tier,
      status: row.status,
      plantName: row.plantName,
      plantAddress: row.plantAddress,
      oplScore: row.oplScore,
      grade: row.grade,
      estimatedValueLow: row.estimatedValueLow,
      estimatedValueMid: row.estimatedValueMid,
      estimatedValueHigh: row.estimatedValueHigh,
      sections: row.sections,
      generatedAt: row.generatedAt,
    });
  } catch (err: any) {
    res.status(500).json({ error: "Lookup failed" });
  }
});

// ─── Download PDF (regenerates from sections; same gate as read) ───
router.get("/api/opl-valuation/:slug/pdf", async (req: Request, res: Response) => {
  try {
    const [row] = await db.select().from(oplValuations).where(eq(oplValuations.slug, req.params.slug)).limit(1);
    if (!row) return res.status(404).end("Not found");
    if (row.status !== "ready" || !row.sections) return res.status(404).end("Report not ready");
    const userId = getUserId(req);
    const shareToken = String(req.query.t || "");
    const isOwner = userId && row.userId === userId;
    const tokenOk = row.shareToken && shareToken && row.shareToken === shareToken;
    if (!isOwner && !tokenOk) {
      const isAdmin = userId && (await db.select().from(users).where(eq(users.id, userId)).limit(1))[0]?.isAdmin;
      if (!isAdmin) return res.status(403).end("Access required");
    }
    const buf = buildOplValuationPDF(row.sections as any);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="WashBizHub-OPL-${row.tier}-${row.slug}.pdf"`);
    res.end(buf);
  } catch (err: any) {
    console.error("[opl-valuation] pdf error:", err?.message || err);
    res.status(500).end("PDF generation failed");
  }
});

/**
 * Webhook hook called from server/report-purchase-routes.ts handleReportPurchaseWebhook
 * when a checkout.session.completed for an opl_* report_type comes through.
 * Creates the oplValuations row + sends the intake form email.
 */
export async function handleOplCheckoutCompleted(args: {
  email: string;
  reportType: string;          // opl_scoping | opl_valuation | opl_lender_pack
  userId: string | null;
  stripeSessionId: string;
  preparedFor?: string;
}): Promise<void> {
  const tier = args.reportType.replace(/^opl_/, "") as OplTier;
  if (!TIER_PRICING[tier]) {
    console.error(`[opl-valuation] unknown tier in webhook: ${args.reportType}`);
    return;
  }

  // Idempotency — if a row already exists for this stripeSessionId, skip.
  const [existing] = await db.select().from(oplValuations)
    .where(eq(oplValuations.stripeSessionId, args.stripeSessionId)).limit(1);
  if (existing) {
    console.log(`[opl-valuation] webhook already fulfilled session=${args.stripeSessionId} slug=${existing.slug}`);
    return;
  }

  const order = await createOplValuationOrder({
    email: args.email,
    tier,
    userId: args.userId,
    stripeSessionId: args.stripeSessionId,
    preparedFor: args.preparedFor || "Confidential",
  });

  await sendOplValuationPaymentReceivedEmail({
    to: args.email,
    tier,
    intakeToken: order.intakeToken,
    slug: order.slug,
    amountDollars: TIER_PRICING[tier].dollars,
  });

  // Admin notify
  try {
    const { sendEmail } = await import("./resend-client");
    await sendEmail({
      to: "info@washbizhub.com",
      subject: `[OPLBI ${tier.toUpperCase()}] $${TIER_PRICING[tier].dollars} order from ${args.email}`,
      html: `<p>${args.email} purchased OPL ${tier} ($${TIER_PRICING[tier].dollars}). Awaiting intake.</p><p>Intake link: <a href="https://washbizhub.com/oplbi-intake?token=${order.intakeToken}&slug=${order.slug}">/oplbi-intake?token=…</a></p>`,
      source: "opl_valuation_admin_order",
    });
  } catch {}

  console.log(`[opl-valuation] order created session=${args.stripeSessionId} slug=${order.slug} tier=${tier}`);
}

export default router;
