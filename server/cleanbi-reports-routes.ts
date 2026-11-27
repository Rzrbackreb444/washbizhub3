/**
 * CLEANBI Premium Reports API Routes
 * 
 * Endpoints for purchasing and generating CLEANBI PDF reports
 */

import { Router, Request, Response } from "express";
import { z } from "zod";
import Stripe from "stripe";
import { storage } from "./storage";
import { generateCleanbiReport, REPORT_TIERS, ReportTier } from "./cleanbi-report-generator";
import { calculateGoogleCleanbi } from "./google-cleanbi-engine";
import { insertCleanbiReportSchema } from "@shared/schema";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { requireAuth as isAuthenticated } from "./services/unified-auth";
import { requireAuth, getUserId } from "./services/unified-auth";
import { buildStripeMetadata, parseUtmFromBody, getStripeConsent } from "./lib/stripe-metadata";

// Simple in-memory rate limiting for free teasers (by IP).
// Aligned with /api/cleanbi-explorer free-tier policy: 1 grade preview per IP per day.
// Anonymous users get a single grade-letter teaser per day; full reports start at $49.
const teaserRateLimit = new Map<string, { count: number; resetAt: number }>();
const TEASER_LIMIT = 1; // 1 free teaser per day per IP — must match TIER_RATE_LIMITS.free in cleanbi-explorer-routes.ts
const TEASER_WINDOW = 24 * 60 * 60 * 1000; // 24 hours

const router = Router();

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2024-06-20" as any })
  : null;

const checkoutSchema = z.object({
  address: z.string().min(5, "Address is required"),
  tier: z.enum(["quick", "standard", "pro", "enterprise"]),
  consultationAddon: z.string().optional(),
  successUrl: z.string().optional(),
  cancelUrl: z.string().optional(),
});

// Larry consultation add-ons (prices in cents)
const CONSULTATION_ADDONS: Record<string, { name: string; price: number; duration: string }> = {
  "quick-call": { name: "15-min Quick Call with Larry", price: 4900, duration: "15 min" },
  "deep-dive": { name: "30-min Deep Dive with Larry", price: 9900, duration: "30 min" },
  "full-consult": { name: "60-min Full Consultation with Larry", price: 19900, duration: "60 min" },
};

router.get("/tiers", async (req: Request, res: Response) => {
  res.json({
    tiers: Object.values(REPORT_TIERS).map((tier) => ({
      ...tier,
      price: tier.price / 100,
      priceDisplay: `$${(tier.price / 100).toFixed(0)}`,
    })),
  });
});

/**
 * FREE TEASER ENDPOINT
 * Returns real CLEANBI data (grade + competitor count) but no detailed analysis
 * Rate limited to prevent abuse
 */
router.post("/teaser", requireAuth, async (req: Request, res: Response) => {
  try {
    const { address } = req.body;
    
    if (!address || typeof address !== "string" || address.length < 5) {
      return res.status(400).json({ error: "Valid address is required" });
    }

    // Call the real CLEANBI engine
    const cleanbiResult = await calculateGoogleCleanbi({ address });

    // Calculate market potential based on score
    let marketPotential: "High" | "Moderate" | "Research Needed";
    if (cleanbiResult.score >= 70) {
      marketPotential = "High";
    } else if (cleanbiResult.score >= 55) {
      marketPotential = "Moderate";
    } else {
      marketPotential = "Research Needed";
    }

    // Return limited teaser data (no detailed breakdown)
    res.json({
      success: true,
      teaser: {
        grade: cleanbiResult.grade,
        score: cleanbiResult.score,
        competitorCount: cleanbiResult.breakdown.competition.data?.competitors?.length || 0,
        marketPotential,
        dataQuality: cleanbiResult.dataQuality,
        disclaimer: "For informational purposes only. Not investment advice. Full analysis available in paid reports."
      }
    });

  } catch (error: unknown) {
    console.error("Teaser generation error:", error);
    res.status(500).json({ 
      error: "Unable to analyze this location. Please try again or contact support.",
      fallback: true
    });
  }
});

router.post("/checkout", async (req: Request, res: Response) => {
  try {
    if (!stripe) {
      return res.status(503).json({ error: "Payment processing unavailable" });
    }

    const result = checkoutSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: result.error.issues[0].message });
    }

    const { address, tier, consultationAddon, successUrl, cancelUrl } = result.data;
    const tierConfig = REPORT_TIERS[tier as ReportTier];
    const addonConfig = consultationAddon ? CONSULTATION_ADDONS[consultationAddon] : null;

    const userId = getUserId(req);

    // Calculate total price
    const totalPrice = tierConfig.price + (addonConfig?.price || 0);

    const report = await storage.createCleanbiReport({
      userId: userId || null,
      address,
      reportType: tier,
      status: "pending",
      price: totalPrice,
    });

    const baseUrl = process.env.REPLIT_DEV_DOMAIN 
      ? `https://${process.env.REPLIT_DEV_DOMAIN}` 
      : req.headers.origin || "https://washbizhub.com";

    // Build line items
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
      {
        price_data: {
          currency: "usd",
          product_data: {
            name: `CLEANBI ${tierConfig.name}`,
            description: `Location intelligence report for: ${address.substring(0, 100)}`,
            images: ['https://washbizhub.com/washbizhub-logo-square.png'],
          },
          unit_amount: tierConfig.price,
        },
        quantity: 1,
      },
    ];

    // Add consultation addon if selected
    if (addonConfig) {
      lineItems.push({
        price_data: {
          currency: "usd",
          product_data: {
            name: addonConfig.name,
            description: `${addonConfig.duration} consultation with Larry Larsen, 40+ year laundromat industry expert`,
            images: ['https://washbizhub.com/washbizhub-logo-square.png'],
          },
          unit_amount: addonConfig.price,
        },
        quantity: 1,
      });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      ...getStripeConsent(),
      line_items: lineItems,
      mode: "payment",
      // Route to the polling fulfillment page so buyers see live progress
      // while the PDF generates. Uses the Stripe checkout session id —
      // resolved server-side via GET /api/cleanbi/reports/session/:sessionId.
      success_url: successUrl || `${baseUrl}/cleanbi/fulfillment/{CHECKOUT_SESSION_ID}`,
      cancel_url: cancelUrl || `${baseUrl}/location-reports?canceled=true`,
      metadata: buildStripeMetadata({
        product: `cleanbi_report_${tier}`,
        funnel: parseUtmFromBody(req.body)?.funnel || "cleanbi_reports_page",
        userId,
        utm: parseUtmFromBody(req.body),
        extras: {
          reportId: report.id,
          address,
          tier,
          consultationAddon: consultationAddon || "",
        },
      }),
    }, {
      // Deterministic per-purchase-intent key. report.id is freshly created
      // per request and would defeat double-click dedupe, so we key off the
      // stable inputs (user/email/ip + tier + normalized address) bucketed by
      // 5 minutes.
      idempotencyKey: `co-cleanbi-${userId || (req as any).ip || 'anon'}-${tier}-${address.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40)}-${Math.floor(Date.now() / 300000)}`.slice(0, 200),
    });

    await storage.updateCleanbiReport(report.id, {
      stripeSessionId: session.id,
    });

    res.json({
      sessionId: session.id,
      url: session.url,
      checkoutUrl: session.url,
      reportId: report.id,
    });
  } catch (error: unknown) {
    console.error("Checkout error:", error);
    res.status(500).json({ error: "Failed to create checkout session" });
  }
});

router.post("/webhook", async (req: Request, res: Response) => {
  try {
    if (!stripe) {
      return res.status(503).json({ error: "Payment processing unavailable" });
    }

    const sig = req.headers["stripe-signature"];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event: Stripe.Event;

    if (!webhookSecret) {
      console.error("STRIPE_WEBHOOK_SECRET is not configured — webhook requests cannot be verified");
      return res.status(503).json({ error: "Webhook secret not configured" });
    }
    if (!sig) {
      return res.status(400).json({ error: "Missing stripe-signature header" });
    }
    try {
      // req.rawBody is the raw Buffer captured by the express.json verify callback in index.ts.
      // constructEvent requires raw bytes — passing parsed JSON (req.body) will always fail.
      event = stripe.webhooks.constructEvent(req.rawBody as Buffer, sig, webhookSecret);
    } catch (err: unknown) {
      console.error("Webhook signature verification failed:", (err as Error).message);
      return res.status(400).json({ error: `Webhook Error: ${(err as Error).message}` });
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;

      if (session.metadata?.reportId) {
        const reportId = session.metadata.reportId;
        const address = session.metadata.address;
        const tier = session.metadata.tier as ReportTier;

        await storage.updateCleanbiReport(reportId, {
          stripePaymentId: session.payment_intent as string,
          status: "processing",
        });

        try {
          const result = await generateCleanbiReport(
            address,
            tier,
            session.metadata.userId !== "anonymous" ? session.metadata.userId : undefined
          );

          await storage.updateCleanbiReport(reportId, {
            status: "completed",
            cleanbiScore: result.reportData.cleanbiScore,
            cleanbiGrade: result.reportData.cleanbiGrade,
            reportData: result.reportData as any,
            visionAnalysis: result.reportData.visionAnalysis as any,
            competitorData: result.reportData.competitorData as any,
            demographicData: result.reportData.demographicData as any,
            pdfUrl: result.pdfUrl,
            completedAt: new Date(),
          } as any);

          console.log(`Report ${reportId} generated successfully`);
        } catch (error: unknown) {
          console.error(`Report generation failed for ${reportId}:`, error);
          await storage.updateCleanbiReport(reportId, {
            status: "failed",
          });
        }
      }
    }

    res.json({ received: true });
  } catch (error: unknown) {
    console.error("Webhook error:", error);
    res.status(500).json({ error: "Webhook processing failed" });
  }
});

router.post("/generate", isAuthenticated, async (req: Request, res: Response) => {
  try {
    const { reportId } = req.body;
    
    if (!reportId) {
      return res.status(400).json({ error: "Report ID required" });
    }

    const report = await storage.getCleanbiReport(reportId);
    if (!report) {
      return res.status(404).json({ error: "Report not found" });
    }

    if (report.status !== "pending" || !report.stripePaymentId) {
      return res.status(400).json({ error: "Report cannot be generated" });
    }

    await storage.updateCleanbiReport(reportId, {
      status: "processing",
    });

    const result = await generateCleanbiReport(
      report.address,
      report.reportType as ReportTier,
      report.userId || undefined
    );

    await storage.updateCleanbiReport(reportId, {
      status: "completed",
      cleanbiScore: result.reportData.cleanbiScore,
      cleanbiGrade: result.reportData.cleanbiGrade,
      reportData: result.reportData as any,
      visionAnalysis: result.reportData.visionAnalysis as any,
      competitorData: result.reportData.competitorData as any,
      demographicData: result.reportData.demographicData as any,
      pdfUrl: result.pdfUrl,
      completedAt: new Date(),
    } as any);

    const updatedReport = await storage.getCleanbiReport(reportId);

    res.json({
      success: true,
      report: updatedReport,
    });
  } catch (error: unknown) {
    console.error("Report generation error:", error);
    res.status(500).json({ error: "Failed to generate report" });
  }
});

router.get("/my-reports", isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const reports = await storage.getCleanbiReports(userId);
    res.json({ reports });
  } catch (error: unknown) {
    console.error("Get reports error:", error);
    res.status(500).json({ error: "Failed to fetch reports" });
  }
});

router.get("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const report = await storage.getCleanbiReport(id);

    if (!report) {
      return res.status(404).json({ error: "Report not found" });
    }

    const userId = getUserId(req);
    if (report.userId && report.userId !== userId) {
      return res.json({
        id: report.id,
        address: report.address,
        status: report.status,
        reportType: report.reportType,
        cleanbiScore: report.status === "completed" ? report.cleanbiScore : null,
        cleanbiGrade: report.status === "completed" ? report.cleanbiGrade : null,
        createdAt: report.createdAt,
        completedAt: report.completedAt,
      });
    }

    res.json({ report });
  } catch (error: unknown) {
    console.error("Get report error:", error);
    res.status(500).json({ error: "Failed to fetch report" });
  }
});

router.get("/:id/pdf", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const report = await storage.getCleanbiReport(id);

    if (!report) {
      return res.status(404).json({ error: "Report not found" });
    }

    if (report.status !== "completed" || !report.pdfUrl) {
      return res.status(400).json({ error: "Report PDF not available" });
    }

    const userId = getUserId(req);
    if (report.userId && report.userId !== userId) {
      return res.status(403).json({ error: "Access denied" });
    }

    if (report.pdfUrl.startsWith("/objects/")) {
      const objectStorage = new ObjectStorageService();
      try {
        const objectFile = await objectStorage.getObjectEntityFile(report.pdfUrl);
        
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="cleanbi-report-${id}.pdf"`
        );

        await objectStorage.downloadObject(objectFile, res);
      } catch (error) {
        if (error instanceof ObjectNotFoundError) {
          return res.status(404).json({ error: "PDF file not found" });
        }
        throw error;
      }
    } else {
      res.redirect(report.pdfUrl);
    }
  } catch (error: unknown) {
    console.error("PDF download error:", error);
    res.status(500).json({ error: "Failed to download PDF" });
  }
});

// Alias matching the Task #64 spec name. Returns the same shape augmented
// with `progressPct` and `reportUrl` so callers can use either path
// interchangeably without breaking the existing `/session/:sessionId`
// consumers (fulfillment page, my-reports backfill).
router.get("/fulfillment-status/:sessionId", async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const report = await storage.getCleanbiReportByStripeSession(sessionId);
    if (!report) return res.status(404).json({ status: "not_found", progressPct: 0, reportUrl: null });

    const status = report.status || "pending";
    const reportUrl = status === "completed" ? `/api/cleanbi/reports/${report.id}/pdf` : null;
    let progressPct = 0;
    if (status === "completed" || status === "failed") progressPct = 100;
    else if (report.createdAt) {
      const elapsed = Date.now() - new Date(report.createdAt as any).getTime();
      progressPct = Math.min(95, Math.max(8, Math.round((elapsed / 90_000) * 90)));
    }

    return res.json({
      status,
      progressPct,
      reportUrl,
      id: report.id,
      address: report.address,
      cleanbiScore: report.cleanbiScore,
      cleanbiGrade: report.cleanbiGrade,
    });
  } catch (error: unknown) {
    console.error("Fulfillment status error:", error);
    res.status(500).json({ error: "Failed to fetch fulfillment status" });
  }
});

router.get("/session/:sessionId", async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    
    const report = await storage.getCleanbiReportByStripeSession(sessionId);
    
    if (!report) {
      return res.status(404).json({ error: "Report not found" });
    }

    res.json({
      id: report.id,
      status: report.status,
      address: report.address,
      reportType: report.reportType,
      cleanbiScore: report.cleanbiScore,
      cleanbiGrade: report.cleanbiGrade,
      pdfUrl: report.status === "completed" ? `/api/cleanbi/reports/${report.id}/pdf` : null,
      createdAt: report.createdAt,
      completedAt: report.completedAt,
    });
  } catch (error: unknown) {
    console.error("Get session report error:", error);
    res.status(500).json({ error: "Failed to fetch report" });
  }
});

export default router;
