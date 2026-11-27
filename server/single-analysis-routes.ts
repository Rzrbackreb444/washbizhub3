/**
 * Single Analysis Purchase Routes
 * 
 * One-time purchase endpoints for individual location analyses:
 * - Demographic Reports
 * - Competition Assessments  
 * - Full CLEANBI Valuations
 * - Complete Bundle
 */

import { Router, Request, Response } from "express";
import express from "express";
import { z } from "zod";
import Stripe from "stripe";
import { storage } from "./storage";
import { requireAuth as isAuthenticated } from "./services/unified-auth";
import { generateEnhancedReport } from "./enhanced-report-generator";
import { getUserId } from "./services/unified-auth";
import { buildStripeMetadata, parseUtmFromBody, getStripeConsent } from "./lib/stripe-metadata";

const router = Router();

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2024-06-20" as any })
  : null;

// Product definitions with pricing
export const ANALYSIS_PRODUCTS = {
  demographic: {
    id: "demographic",
    name: "Demographic Report",
    description: "Comprehensive population, income, and market analysis",
    price: 2900, // $29
    stripePriceData: {
      currency: "usd",
      product_data: {
        name: "WashBizHub Demographic Report",
        description: "Population, income, age distribution, housing analysis for any US location",
        images: ["https://washbizhub.com/washbizhub-logo-square.png"],
      },
    },
  },
  competition: {
    id: "competition",
    name: "Competition Assessment",
    description: "Deep-dive competitor analysis with market gaps",
    price: 4900, // $49
    stripePriceData: {
      currency: "usd",
      product_data: {
        name: "WashBizHub Competition Assessment",
        description: "Competitor mapping, pricing analysis, and market opportunity identification",
        images: ["https://washbizhub.com/washbizhub-logo-square.png"],
      },
    },
  },
  valuation: {
    id: "valuation",
    name: "Full CLEANBI Valuation",
    description: "Complete 6-factor location intelligence report",
    price: 9900, // $99
    stripePriceData: {
      currency: "usd",
      product_data: {
        name: "WashBizHub CLEANBI Valuation",
        description: "Complete location intelligence with revenue projections and investment analysis",
        images: ["https://washbizhub.com/washbizhub-logo-square.png"],
      },
    },
  },
  bundle: {
    id: "bundle",
    name: "Complete Analysis Bundle",
    description: "All three reports at 25% discount",
    price: 12900, // $129 (saves $28)
    stripePriceData: {
      currency: "usd",
      product_data: {
        name: "WashBizHub Complete Analysis Bundle",
        description: "Demographic + Competition + CLEANBI Valuation (Save $28)",
        images: ["https://washbizhub.com/washbizhub-logo-square.png"],
      },
    },
  },
};

type ProductId = keyof typeof ANALYSIS_PRODUCTS;

const checkoutSchema = z.object({
  address: z.string().min(5, "Address is required"),
  productId: z.enum(["demographic", "competition", "valuation", "bundle"]),
  successUrl: z.string().optional(),
  cancelUrl: z.string().optional(),
});

// Get available products
router.get("/products", async (req: Request, res: Response) => {
  res.json({
    products: Object.values(ANALYSIS_PRODUCTS).map((product) => ({
      ...product,
      priceDisplay: `$${(product.price / 100).toFixed(0)}`,
    })),
  });
});

// Create checkout session
router.post("/checkout", async (req: Request, res: Response) => {
  try {
    if (!stripe) {
      return res.status(503).json({ error: "Payment processing unavailable" });
    }

    const result = checkoutSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: result.error.issues[0].message });
    }

    const { address, productId, successUrl, cancelUrl } = result.data;
    const product = ANALYSIS_PRODUCTS[productId as ProductId];

    if (!product) {
      return res.status(400).json({ error: "Invalid product" });
    }

    const userId = getUserId(req);

    // Create report record in pending state
    const report = await storage.createCleanbiReport({
      userId: userId || null,
      address,
      reportType: productId,
      status: "pending",
      price: product.price,
    });

    const baseUrl = process.env.REPLIT_DEV_DOMAIN 
      ? `https://${process.env.REPLIT_DEV_DOMAIN}` 
      : req.headers.origin || "https://washbizhub.com";

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      ...getStripeConsent(),
      line_items: [
        {
          price_data: {
            ...product.stripePriceData,
            unit_amount: product.price,
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: successUrl || `${baseUrl}/report-success?report_id=${report.id}&product=${productId}`,
      cancel_url: cancelUrl || `${baseUrl}/single-analysis?canceled=true`,
      metadata: buildStripeMetadata({
        product: `single_analysis_${productId}`,
        funnel: parseUtmFromBody(req.body)?.funnel || "single_analysis",
        userId,
        utm: parseUtmFromBody(req.body),
        extras: {
          reportId: report.id,
          address,
          productId,
          source: "single_analysis",
        },
      }),
      customer_email: (req as any).user?.claims?.email || undefined,
    });

    // Update report with Stripe session ID
    await storage.updateCleanbiReport(report.id, {
      stripeSessionId: session.id,
    });

    res.json({
      sessionId: session.id,
      url: session.url,
      reportId: report.id,
    });
  } catch (error: any) {
    console.error("Single analysis checkout error:", error);
    res.status(500).json({ error: "Failed to create checkout session" });
  }
});

// Webhook handler for payment completion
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
    } catch (err: any) {
      console.error("Webhook signature verification failed:", err.message);
      return res.status(400).json({ error: `Webhook Error: ${err.message}` });
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      
      if (session.metadata?.source === "single_analysis" && session.metadata?.reportId) {
        const reportId = session.metadata.reportId;
        const productId = session.metadata.productId as ProductId;
        const address = session.metadata.address;
        const buyerEmail = session.customer_email || session.customer_details?.email || null;
        const productName = ANALYSIS_PRODUCTS[productId]?.name || "WashBizHub Analysis";
        const amountCents = session.amount_total || ANALYSIS_PRODUCTS[productId]?.price || 0;

        // Idempotency: Stripe webhooks can replay (network blips, dashboard
        // resends, container restarts wiping the in-memory event dedupe).
        // Only fire generation + email on the FIRST transition out of the
        // pre-paid state. If the report is already processing/completed/failed
        // we've already kicked it off and emailed.
        const existing = await storage.getCleanbiReport(reportId);
        if (existing && (existing.status === "processing" || existing.status === "completed" || existing.status === "failed") && existing.paymentStatus === "paid") {
          console.log(`[single-analysis] webhook replay ignored — report ${reportId} already in state ${existing.status}/${existing.paymentStatus}`);
          return res.json({ received: true });
        }

        // Update report status to processing
        await storage.updateCleanbiReport(reportId, {
          status: "processing",
          paymentStatus: "paid",
        });

        // Trigger report generation (async). On success → email the buyer.
        // If generation fails we MUST mark the report as failed — otherwise the
        // user paid but the report is stuck in "processing" forever with no
        // signal anywhere. The previous `.catch(console.error)` only logged to
        // stdout; status stayed wrong.
        generateEnhancedReport(reportId, productId, address)
          .then(async () => {
            // Send branded "your report is ready" receipt via Resend.
            if (!buyerEmail) return;
            try {
              const report = await storage.getCleanbiReport(reportId);
              const baseUrl = process.env.REPLIT_DEV_DOMAIN
                ? (process.env.REPLIT_DEV_DOMAIN.startsWith("http") ? process.env.REPLIT_DEV_DOMAIN : `https://${process.env.REPLIT_DEV_DOMAIN}`)
                : "https://washbizhub.com";
              // Frontend route is /single-analysis (single page reads ?reportId
              // query param to load the specific report). No /single-analysis/report/:id route exists.
              const reportUrl = `${baseUrl}/single-analysis?reportId=${reportId}`;
              const { sendPaidProductReceiptEmail } = await import("./email/paid-product-receipt");
              await sendPaidProductReceiptEmail({
                to: buyerEmail,
                productName,
                productSubtitle: address,
                ctaLabel: "Open Report",
                ctaUrl: reportUrl,
                bodyText: `Your ${productName} for ${address} is generated and ready. Open it to download the PDF, view the data, and export to Sheets.`,
                secondaryLink: {
                  title: "Map every laundromat nearby",
                  description: "CLEANBI Map scores every existing store and open site near this address — see who you're competing with before you make an offer.",
                  label: "Open CLEANBI Map",
                  url: `${baseUrl}/cleanbi-map`,
                },
                amountCents,
                source: `single_analysis_${productId}`,
              });
            } catch (mailErr: any) {
              console.error(
                `[single-analysis] Email send failed for ${reportId}:`,
                mailErr?.message || mailErr,
              );
            }
          })
          .catch(async (err) => {
            console.error(
              `[single-analysis] Report generation failed for ${reportId}:`,
              err?.message || err,
            );
            try {
              await storage.updateCleanbiReport(reportId, { status: "failed" });
            } catch (dbErr) {
              console.error(
                `[single-analysis] Also failed to mark report ${reportId} as failed:`,
                dbErr,
              );
            }
          });
      }
    }

    res.json({ received: true });
  } catch (error: any) {
    console.error("Webhook error:", error);
    res.status(500).json({ error: "Webhook processing failed" });
  }
});

// Get report status and download link.
// Owners get the full payload (incl. address + download/sheets/slides links).
// Non-owners get a minimal status payload — enough for a Stripe-success page
// to poll while the webhook resolves the buyer to a user, but not enough to
// enumerate other people's reports by guessing UUIDs.
router.get("/report/:reportId", async (req: Request, res: Response) => {
  try {
    const { reportId } = req.params;
    const report = await storage.getCleanbiReport(reportId);

    if (!report) {
      return res.status(404).json({ error: "Report not found" });
    }

    const userId = getUserId(req);
    const isOwner = !!report.userId && report.userId === userId;

    if (isOwner) {
      return res.json({
        id: report.id,
        status: report.status,
        reportType: report.reportType,
        address: report.address,
        downloadUrl: report.pdfUrl,
        googleSheetsUrl: report.googleSheetsUrl,
        googleSlidesUrl: report.googleSlidesUrl,
        createdAt: report.createdAt,
      });
    }

    // Non-owner / anonymous: status only.
    res.json({
      id: report.id,
      status: report.status,
      reportType: report.reportType,
      createdAt: report.createdAt,
    });
  } catch (error: any) {
    console.error("Get report error:", error);
    res.status(500).json({ error: "Failed to get report" });
  }
});

export default router;
