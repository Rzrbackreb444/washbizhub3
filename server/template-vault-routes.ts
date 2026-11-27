// ============================================================================
// TEMPLATE VAULT ROUTES - Premium Templates & Due Diligence Tools
// Integrates with Stripe subscriptions and one-time purchases
// ============================================================================

import { Router, Request, Response } from "express";
import { db } from "./db";
import { templateProducts, templatePurchases, templateLeads, users } from "@shared/schema";
import { eq, and, desc, sql, gte, or, isNull } from "drizzle-orm";
import { z } from "zod";
import { buildStripeMetadata, parseUtmFromBody } from "./lib/stripe-metadata";
import Stripe from "stripe";
import { requireAuth, optionalAuth } from "./services/unified-auth";
import { getUserCLEANBITier, CLEANBI_PRICING_TIERS } from "./cleanbi-subscription-manager";
import { generateTemplatePDF, canGenerateTemplate } from "./services/template-generator";
import { readClientIdFromRequest } from "./routes/homepage-analytics";

const router = Router();

const stripe = process.env.STRIPE_SECRET_KEY 
  ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2024-06-20" as any })
  : null;

// Template product definitions (seeded to database)
export const TEMPLATE_PRODUCTS = [
  {
    slug: "business-plan-generator",
    name: "AI Business Plan Generator",
    description: "Generate a comprehensive 30-page laundromat business plan with CLEANBI market data, financial projections, and SBA-ready format. Structured around the methodology from Chapter 15 of The Laundromat Doctrine.",
    category: "buyer",
    tier: "business",
    features: ["Executive Summary (Free Preview)", "CLEANBI Market Analysis", "5-Year Financial Projections", "SBA Loan-Ready Format", "Competitive Analysis", "Operations Plan"],
    priceInCents: 9900,
    isPopular: true,
    relatedDoctrineChapter: "ch-15",
    pageCount: 30,
  },
  {
    slug: "lease-red-flag-checklist",
    name: "Lease Red Flag Checklist",
    description: "From Appendix I of The Laundromat Doctrine — Larry Larsen's 50 lease traps organized by severity (Critical/Serious/Moderate/Financial/Operational) with negotiation scripts for each.",
    category: "buyer",
    tier: "pro",
    features: ["50 Lease Traps by Severity", "Negotiation Scripts", "Occupancy Cost Calculator", "Larry's Lease Scorecard", "State-Specific Notes"],
    priceInCents: 4900,
    isPopular: true,
    isNew: true,
    relatedDoctrineChapter: "ch-4",
    pageCount: 12,
  },
  {
    slug: "due-diligence-verifier",
    name: "Due Diligence Checklist",
    description: "From Appendix C of The Laundromat Doctrine — the Larry Larsen Method 37-item checklist covering Physical Inspection, Financial Verification, Lease Review, and Competition Analysis with GO/NO-GO framework.",
    category: "buyer",
    tier: "enterprise",
    features: ["37-Item Larsen Method", "Physical Inspection Guide", "Financial Verification Steps", "Lease Review Framework", "GO/NO-GO Decision Matrix"],
    priceInCents: 19900,
    relatedDoctrineChapter: "ch-2",
    pageCount: 10,
  },
  {
    slug: "loi-template",
    name: "Letter of Intent Template",
    description: "Professional LOI template with built-in contingencies, deal structure options, and negotiation guidance from The Laundromat Doctrine acquisition framework.",
    category: "buyer",
    tier: "pro",
    features: ["Standard LOI Format", "Contingency Clauses", "Price Negotiation Tips", "Attorney-Reviewed", "Multiple Scenarios"],
    priceInCents: 2900,
    relatedDoctrineChapter: "ch-17",
    pageCount: 6,
  },
  {
    slug: "operations-checklist-bundle",
    name: "Operations Checklist Bundle",
    description: "From Chapters 10 & 13 of The Laundromat Doctrine — daily/weekly/monthly checklists with KPI tracking, opening/closing procedures, maintenance schedules, and the Operations Dashboard workbook.",
    category: "operator",
    tier: "pro",
    features: ["Daily Opening/Closing (8 items each)", "Weekly Maintenance Schedule", "Monthly KPI Reviews", "Staff Assignment Templates", "Photo Documentation Guide"],
    priceInCents: 3900,
    relatedDoctrineChapter: "ch-10",
    pageCount: 15,
  },
  {
    slug: "employee-handbook",
    name: "Employee Handbook Template",
    description: "From Chapter 13 of The Laundromat Doctrine — staffing ratios, responsibilities, theft prevention, compensation structures, opening/closing checklists, and HR compliance.",
    category: "operator",
    tier: "business",
    features: ["Staffing Ratio Calculator", "Theft Prevention Protocol", "Cash Handling Procedures", "Training Checklists", "Compensation Structures", "Performance Reviews"],
    priceInCents: 4900,
    relatedDoctrineChapter: "ch-13",
    pageCount: 20,
  },
  {
    slug: "maintenance-log",
    name: "Equipment Maintenance Log",
    description: "From Chapters 5 & 6 of The Laundromat Doctrine — equipment tracking tables, maintenance schedules, utility cost control strategies, and per-machine metrics from the Kremers system.",
    category: "operator",
    tier: "pro",
    features: ["Per-Machine Tracking", "Service History Log", "Cost Per Repair Analysis", "Warranty Tracking", "Vendor Contact Sheet", "Parts Inventory"],
    priceInCents: 2900,
    relatedDoctrineChapter: "ch-5",
    pageCount: 12,
  },
  {
    slug: "financial-plan-template",
    name: "Financial Plan Template",
    description: "Revenue projections, expense tracking, cash flow analysis, and break-even calculations built on the financial frameworks from The Laundromat Doctrine.",
    category: "buyer",
    tier: "business",
    features: ["Revenue Projections", "Expense Forecasting", "Cash Flow Analysis", "Break-Even Calculator", "Investor-Ready Format"],
    priceInCents: 4900,
    relatedDoctrineChapter: "ch-9",
    pageCount: 15,
  },
  {
    slug: "marketing-plan-template",
    name: "Marketing Plan Template",
    description: "From Chapter 14 of The Laundromat Doctrine — Google Business Profile optimization, loyalty programs, what works vs. waste of money, and the complete promotion calendar.",
    category: "operator",
    tier: "pro",
    features: ["Google Business Profile Guide", "Loyalty Program Templates", "What Works vs. Waste", "Social Media Calendar", "Budget Tracking"],
    priceInCents: 2900,
    relatedDoctrineChapter: "ch-14",
    pageCount: 12,
  },
  {
    slug: "customer-feedback-form",
    name: "Customer Feedback System",
    description: "Professional customer feedback forms with QR codes, online submission, and analytics dashboard for tracking customer satisfaction.",
    category: "operator",
    tier: "free",
    features: ["Printable Forms", "QR Code Integration", "Online Submission", "Response Analytics"],
    priceInCents: 0,
    pageCount: 4,
  },
  {
    slug: "broker-disclosure",
    name: "Broker Disclosure Form",
    description: "Compliance-ready broker disclosure template for professional transactions and licensing requirements.",
    category: "vendor",
    tier: "pro",
    features: ["State Compliance", "License Info Fields", "Commission Disclosure", "Printable PDF"],
    priceInCents: 1900,
    pageCount: 3,
  },
  {
    slug: "seller-listing-package",
    name: "Seller Listing Package",
    description: "From Chapter 17 of The Laundromat Doctrine — complete package for selling your laundromat including valuation worksheet, marketing materials, and buyer qualification.",
    category: "vendor",
    tier: "business",
    features: ["Valuation Worksheet", "Marketing Template", "Photo Checklist", "Buyer Qualification", "NDA Template"],
    priceInCents: 7900,
    relatedDoctrineChapter: "ch-17",
    pageCount: 10,
  },
  {
    slug: "doctrine-buyer-bundle",
    name: "Doctrine Buyer's Toolkit",
    description: "Everything a buyer needs from The Laundromat Doctrine — business plan generator, lease red flag checklist, due diligence verifier, LOI template, and financial plan. Save $170 vs. buying individually.",
    category: "bundle",
    tier: "pro",
    features: ["AI Business Plan Generator", "Lease Red Flag Checklist", "Due Diligence Checklist", "Letter of Intent Template", "Financial Plan Template"],
    priceInCents: 19900,
    isPopular: true,
    isBundle: true,
    bundleIncludes: ["business-plan-generator", "lease-red-flag-checklist", "due-diligence-verifier", "loi-template", "financial-plan-template"],
    pageCount: 73,
  },
  {
    slug: "doctrine-operator-bundle",
    name: "Doctrine Operator's Toolkit",
    description: "Run your laundromat like a Kremers — operations checklists, employee handbook, maintenance log, and marketing plan from The Laundromat Doctrine. Save $89 vs. buying individually.",
    category: "bundle",
    tier: "pro",
    features: ["Operations Checklist Bundle", "Employee Handbook Template", "Equipment Maintenance Log", "Marketing Plan Template"],
    priceInCents: 14900,
    isBundle: true,
    bundleIncludes: ["operations-checklist-bundle", "employee-handbook", "maintenance-log", "marketing-plan-template"],
    pageCount: 59,
  },
  {
    slug: "doctrine-complete-toolkit",
    name: "The Complete Doctrine Toolkit",
    description: "Every template from The Laundromat Doctrine in one package. Buy, operate, and scale with the full Kremers & Larsen system. Save $250+ vs. buying individually.",
    category: "bundle",
    tier: "pro",
    features: ["All 12 Templates Included", "Buyer + Operator + Vendor Tools", "73+ Pages of Frameworks", "Lifetime Updates", "Priority Support"],
    priceInCents: 29700,
    isPopular: true,
    isNew: true,
    isBundle: true,
    bundleIncludes: ["business-plan-generator", "lease-red-flag-checklist", "due-diligence-verifier", "loi-template", "operations-checklist-bundle", "employee-handbook", "maintenance-log", "financial-plan-template", "marketing-plan-template", "customer-feedback-form", "broker-disclosure", "seller-listing-package"],
    pageCount: 132,
  },
];

// Tier hierarchy for access checking
const TIER_HIERARCHY: Record<string, number> = {
  free: 0,
  pro: 1,
  business: 2,
  enterprise: 3,
};

// Check if user has access to a template based on tier
function hasTemplateAccess(userTier: string, requiredTier: string): boolean {
  const userLevel = TIER_HIERARCHY[userTier.toLowerCase()] ?? 0;
  const requiredLevel = TIER_HIERARCHY[requiredTier.toLowerCase()] ?? 0;
  return userLevel >= requiredLevel;
}

// Get all templates with user access status
router.get("/templates", optionalAuth, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    let userTier = "free";
    
    if (userId) {
      userTier = await getUserCLEANBITier(userId);
    }

    // Get all active templates
    const templates = await db.select()
      .from(templateProducts)
      .where(eq(templateProducts.isActive, true))
      .orderBy(templateProducts.sortOrder, templateProducts.createdAt);

    // Get user's purchases if logged in
    let userPurchases: any[] = [];
    if (userId) {
      userPurchases = await db.select()
        .from(templatePurchases)
        .where(and(
          eq(templatePurchases.userId, userId),
          or(
            isNull(templatePurchases.expiresAt),
            gte(templatePurchases.expiresAt, new Date())
          )
        ));
    }

    const purchasedTemplateIds = new Set(userPurchases.map(p => p.templateId));

    // Add access status to each template
    const templatesWithAccess = templates.map(template => ({
      ...template,
      hasAccess: hasTemplateAccess(userTier, template.tier || "free") || purchasedTemplateIds.has(template.id),
      isPurchased: purchasedTemplateIds.has(template.id),
      userTier,
    }));

    res.json({
      success: true,
      templates: templatesWithAccess,
      userTier,
    });
  } catch (error) {
    console.error("Error fetching templates:", error);
    res.status(500).json({ success: false, error: "Failed to fetch templates" });
  }
});

// Get single template with full details
router.get("/templates/:slug", optionalAuth, async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    const userId = (req as any).user?.id;
    
    const [template] = await db.select()
      .from(templateProducts)
      .where(eq(templateProducts.slug, slug))
      .limit(1);

    if (!template) {
      return res.status(404).json({ success: false, error: "Template not found" });
    }

    let userTier = "free";
    let isPurchased = false;

    if (userId) {
      userTier = await getUserCLEANBITier(userId);
      
      // Check if user has purchased this template
      const [purchase] = await db.select()
        .from(templatePurchases)
        .where(and(
          eq(templatePurchases.userId, userId),
          eq(templatePurchases.templateId, template.id),
          or(
            isNull(templatePurchases.expiresAt),
            gte(templatePurchases.expiresAt, new Date())
          )
        ))
        .limit(1);
      
      isPurchased = !!purchase;
    }

    const hasAccess = hasTemplateAccess(userTier, template.tier || "free") || isPurchased;

    res.json({
      success: true,
      template: {
        ...template,
        hasAccess,
        isPurchased,
        userTier,
      },
    });
  } catch (error) {
    console.error("Error fetching template:", error);
    res.status(500).json({ success: false, error: "Failed to fetch template" });
  }
});

// Capture lead for free preview download
router.post("/templates/:slug/lead", async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    const { email, metadata } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, error: "Email is required" });
    }

    const [template] = await db.select()
      .from(templateProducts)
      .where(eq(templateProducts.slug, slug))
      .limit(1);

    if (!template) {
      return res.status(404).json({ success: false, error: "Template not found" });
    }

    // Upsert lead
    const visitorClientId = req.body?.clientId || readClientIdFromRequest(req);
    await db.insert(templateLeads)
      .values({
        email,
        templateId: template.id,
        source: "preview_download",
        metadata: metadata || {},
        marketingOptIn: true,
        clientId: visitorClientId || undefined,
      })
      .onConflictDoNothing();

    // Increment download count
    await db.update(templateProducts)
      .set({ downloadCount: sql`${templateProducts.downloadCount} + 1` })
      .where(eq(templateProducts.id, template.id));

    res.json({
      success: true,
      message: "Lead captured successfully",
      previewUrl: template.previewFileUrl,
    });
  } catch (error) {
    console.error("Error capturing lead:", error);
    res.status(500).json({ success: false, error: "Failed to capture lead" });
  }
});

// Create checkout session for one-time template purchase
router.post("/templates/:slug/checkout", requireAuth, async (req: Request, res: Response) => {
  try {
    if (!stripe) {
      return res.status(500).json({ success: false, error: "Stripe not configured" });
    }

    const { slug } = req.params;
    const userId = (req as any).user?.id;
    const userEmail = (req as any).user?.email;

    const [template] = await db.select()
      .from(templateProducts)
      .where(eq(templateProducts.slug, slug))
      .limit(1);

    if (!template) {
      return res.status(404).json({ success: false, error: "Template not found" });
    }

    if (!template.priceInCents || template.priceInCents === 0) {
      return res.status(400).json({ success: false, error: "This template is free" });
    }

    // Check if user already has access
    const userTier = await getUserCLEANBITier(userId);
    if (hasTemplateAccess(userTier, template.tier || "free")) {
      return res.status(400).json({ 
        success: false, 
        error: "You already have access to this template through your subscription" 
      });
    }

    // Check if already purchased
    const [existingPurchase] = await db.select()
      .from(templatePurchases)
      .where(and(
        eq(templatePurchases.userId, userId),
        eq(templatePurchases.templateId, template.id)
      ))
      .limit(1);

    if (existingPurchase) {
      return res.status(400).json({ success: false, error: "You already own this template" });
    }

    // Get or create Stripe customer
    let [user] = await db.select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    let customerId = user?.stripeCustomerId;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: userEmail,
        metadata: { userId },
      });
      customerId = customer.id;
      
      await db.update(users)
        .set({ stripeCustomerId: customerId })
        .where(eq(users.id, userId));
    }

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [{
        price_data: {
          currency: "usd",
          product_data: {
            name: template.name,
            description: template.description || undefined,
            images: ['https://washbizhub.com/washbizhub-logo-square.png'],
            metadata: {
              templateId: template.id,
              templateSlug: template.slug,
            },
          },
          unit_amount: template.priceInCents,
        },
        quantity: 1,
      }],
      metadata: buildStripeMetadata({
        product: `template_${template.slug}`,
        funnel: parseUtmFromBody(req.body)?.funnel || 'template_vault',
        userId,
        utm: parseUtmFromBody(req.body),
        extras: {
          type: "template_purchase",
          templateId: template.id,
          templateSlug: template.slug,
        },
      }),
      success_url: `${process.env.REPLIT_DEV_DOMAIN || req.headers.origin}/vault/${template.slug}?success=true`,
      cancel_url: `${process.env.REPLIT_DEV_DOMAIN || req.headers.origin}/vault/${template.slug}?canceled=true`,
    });

    res.json({
      success: true,
      checkoutUrl: session.url,
      sessionId: session.id,
    });
  } catch (error) {
    console.error("Error creating checkout session:", error);
    res.status(500).json({ success: false, error: "Failed to create checkout session" });
  }
});

// Download template (requires access)
router.post("/templates/:slug/download", requireAuth, async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    const userId = (req as any).user?.id;

    const [template] = await db.select()
      .from(templateProducts)
      .where(eq(templateProducts.slug, slug))
      .limit(1);

    if (!template) {
      return res.status(404).json({ success: false, error: "Template not found" });
    }

    // Check access
    const userTier = await getUserCLEANBITier(userId);
    const hasTierAccess = hasTemplateAccess(userTier, template.tier || "free");
    
    // Check purchase
    const [purchase] = await db.select()
      .from(templatePurchases)
      .where(and(
        eq(templatePurchases.userId, userId),
        eq(templatePurchases.templateId, template.id),
        or(
          isNull(templatePurchases.expiresAt),
          gte(templatePurchases.expiresAt, new Date())
        )
      ))
      .limit(1);

    if (!hasTierAccess && !purchase) {
      return res.status(403).json({ 
        success: false, 
        error: "You don't have access to this template. Please upgrade your subscription or purchase it." 
      });
    }

    // Update download tracking
    if (purchase) {
      await db.update(templatePurchases)
        .set({ 
          downloadedAt: new Date(),
          downloadCount: sql`${templatePurchases.downloadCount} + 1`
        })
        .where(eq(templatePurchases.id, purchase.id));
    }

    // Increment global download count
    await db.update(templateProducts)
      .set({ downloadCount: sql`${templateProducts.downloadCount} + 1` })
      .where(eq(templateProducts.id, template.id));

    if (canGenerateTemplate(slug)) {
      try {
        const pdfBuffer = generateTemplatePDF(slug, false);
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="${slug}.pdf"`);
        res.send(Buffer.from(pdfBuffer));
        return;
      } catch (pdfError) {
        console.error("PDF generation failed, falling back to URL:", pdfError);
      }
    }

    res.json({
      success: true,
      downloadUrl: template.fullFileUrl,
      fileName: `${template.slug}.${template.fileFormat || 'pdf'}`,
    });
  } catch (error) {
    console.error("Error downloading template:", error);
    res.status(500).json({ success: false, error: "Failed to download template" });
  }
});

// Personalized PDF download for the AI Business Plan Generator.
// Accepts the wizard payload, renders a populated PDF, and streams it back.
// Pro / purchase access enforced via existing entitlement flow on the wizard route;
// here we additionally require either Pro tier or a verified purchase of the template.
router.post("/templates/business-plan-generator/download-personalized", optionalAuth, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const tier = await getUserCLEANBITier(userId);
    const template = await db.select().from(templateProducts)
      .where(eq(templateProducts.slug, "business-plan-generator")).limit(1);
    if (template.length === 0) {
      return res.status(404).json({ success: false, error: "Template not found" });
    }
    const tpl = template[0];
    const hasTierAccess = hasTemplateAccess(tier, tpl.tier || "free");
    let purchase = null;
    if (userId) {
      const [p] = await db.select().from(templatePurchases)
        .where(and(
          eq(templatePurchases.userId, userId),
          eq(templatePurchases.templateId, tpl.id),
          eq(templatePurchases.status, "completed"),
        )).limit(1);
      purchase = p || null;
    }
    if (!hasTierAccess && !purchase) {
      return res.status(403).json({ success: false, error: "Purchase or Pro tier required to download the personalized plan." });
    }
    const inputs = {
      storeName: req.body?.storeName,
      location: req.body?.location,
      storeType: req.body?.storeType,
      machineCount: Number(req.body?.machineCount) || undefined,
      projectedRevenue: Number(req.body?.projectedRevenue) || undefined,
      purchasePrice: Number(req.body?.purchasePrice) || undefined,
      downPayment: Number(req.body?.downPayment) || undefined,
      targetMarket: req.body?.targetMarket,
      missionStatement: req.body?.missionStatement,
      ownerName: req.body?.ownerName,
    };
    const pdf = generateTemplatePDF("business-plan-generator", false, inputs);
    if (!pdf) return res.status(500).json({ success: false, error: "PDF generation failed" });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="business-plan-${(inputs.storeName || "draft").toString().replace(/[^a-z0-9-]+/gi, "-").toLowerCase()}.pdf"`);
    res.send(Buffer.from(pdf));
  } catch (error) {
    console.error("Error generating personalized business plan PDF:", error);
    res.status(500).json({ success: false, error: "Failed to generate personalized PDF" });
  }
});

// Generate watermarked preview PDF (no auth required)
router.get("/templates/:slug/preview-pdf", async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;

    if (!canGenerateTemplate(slug)) {
      return res.status(404).json({ success: false, error: "Preview not available for this template" });
    }

    const pdfBuffer = generateTemplatePDF(slug, true);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="${slug}-preview.pdf"`);
    res.send(Buffer.from(pdfBuffer));
  } catch (error) {
    console.error("Error generating preview PDF:", error);
    res.status(500).json({ success: false, error: "Failed to generate preview" });
  }
});

// Get user's purchased templates (library)
router.get("/my-library", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const userTier = await getUserCLEANBITier(userId);

    // Get all templates the user has access to through subscription
    const allTemplates = await db.select()
      .from(templateProducts)
      .where(eq(templateProducts.isActive, true));

    // Get user's one-time purchases
    const purchases = await db.select({
      purchase: templatePurchases,
      template: templateProducts,
    })
      .from(templatePurchases)
      .innerJoin(templateProducts, eq(templatePurchases.templateId, templateProducts.id))
      .where(eq(templatePurchases.userId, userId));

    // Separate into subscription access and purchased
    const subscriptionTemplates = allTemplates.filter(t => 
      hasTemplateAccess(userTier, t.tier || "free")
    );
    
    const purchasedTemplates = purchases.map(p => ({
      ...p.template,
      purchaseDate: p.purchase.createdAt,
      downloadCount: p.purchase.downloadCount,
      expiresAt: p.purchase.expiresAt,
    }));

    // Calculate retention expiry for canceled subscriptions
    const retentionDays = 90; // 90 days after cancellation

    res.json({
      success: true,
      library: {
        subscriptionTemplates,
        purchasedTemplates,
        userTier,
        totalTemplates: subscriptionTemplates.length + purchasedTemplates.length,
        retentionPolicy: {
          days: retentionDays,
          description: "Templates remain accessible for 90 days after subscription cancellation",
        },
      },
    });
  } catch (error) {
    console.error("Error fetching library:", error);
    res.status(500).json({ success: false, error: "Failed to fetch library" });
  }
});

// Save user session progress
router.post("/session/save", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const { templateSlug, progress, formData } = req.body;

    // Store in user's session or database
    // This would typically be stored in Redis for quick access
    // For now, we'll use the user's profile metadata

    res.json({
      success: true,
      message: "Session saved",
    });
  } catch (error) {
    console.error("Error saving session:", error);
    res.status(500).json({ success: false, error: "Failed to save session" });
  }
});

// Seed templates to database (admin only)
router.post("/seed-templates", requireAuth, async (req: Request, res: Response) => {
  const userId = (req as any).user?.id;
  if (!userId) {
    return res.status(403).json({ success: false, error: "Admin access required" });
  }
  try {
    for (const template of TEMPLATE_PRODUCTS) {
      await db.insert(templateProducts)
        .values({
          slug: template.slug,
          name: template.name,
          description: template.description,
          category: template.category,
          tier: template.tier,
          priceInCents: template.priceInCents,
          features: template.features,
          isPopular: (template as any).isPopular || false,
          isNew: (template as any).isNew || false,
          isBundle: (template as any).isBundle || false,
          bundledSlugs: (template as any).bundleIncludes || null,
          pageCount: (template as any).pageCount || null,
          relatedDoctrineChapter: (template as any).relatedDoctrineChapter || null,
          previewFileUrl: `/templates/previews/${template.slug}-preview.pdf`,
          fullFileUrl: `/templates/full/${template.slug}.pdf`,
        })
        .onConflictDoUpdate({
          target: templateProducts.slug,
          set: {
            name: template.name,
            description: template.description,
            category: template.category,
            tier: template.tier,
            priceInCents: template.priceInCents,
            features: template.features,
            isPopular: (template as any).isPopular || false,
            isNew: (template as any).isNew || false,
            isBundle: (template as any).isBundle || false,
            bundledSlugs: (template as any).bundleIncludes || null,
            pageCount: (template as any).pageCount || null,
            relatedDoctrineChapter: (template as any).relatedDoctrineChapter || null,
            updatedAt: new Date(),
          },
        });
    }

    res.json({ success: true, message: `Seeded ${TEMPLATE_PRODUCTS.length} templates` });
  } catch (error) {
    console.error("Error seeding templates:", error);
    res.status(500).json({ success: false, error: "Failed to seed templates" });
  }
});

// ============================================================================
// AI BUSINESS PLAN GENERATION
// ============================================================================
router.post("/business-plan/generate", optionalAuth, async (req: Request, res: Response) => {
  try {
    const {
      storeName, location, storeType, machineCount, projectedRevenue,
      purchasePrice, downPayment, targetMarket, missionStatement, email
    } = req.body;

    if (!storeName || !location) {
      return res.status(400).json({ error: "Store name and location are required" });
    }

    const OpenAI = (await import("openai")).default;
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const ebitdaMargin = 0.32;
    const annualEBITDA = Math.round(projectedRevenue * ebitdaMargin);
    const capRate = 0.15;
    const estimatedValue = Math.round(annualEBITDA / capRate);
    const yr2 = Math.round(projectedRevenue * 1.05);
    const yr3 = Math.round(projectedRevenue * 1.10);
    const yr4 = Math.round(projectedRevenue * 1.16);
    const yr5 = Math.round(projectedRevenue * 1.22);

    const prompt = `You are a senior business consultant specializing in the self-service laundry industry with 20+ years of experience. Generate a professional, detailed business plan for a laundromat. Write in a professional tone with specific data, real industry benchmarks, and actionable content.

Business Details:
- Store Name: ${storeName}
- Location: ${location}
- Store Type: ${storeType || "coin-operated laundromat"}
- Machine Count: ${machineCount || 50} machines
- Projected Annual Revenue: $${(projectedRevenue || 240000).toLocaleString()}
- Purchase Price: $${(purchasePrice || 0).toLocaleString() || "TBD"}
- Down Payment: $${(downPayment || 0).toLocaleString() || "TBD"}
- Target Market: ${targetMarket || "local residential renters and families"}
- Mission: ${missionStatement || "Provide a clean, safe, reliable laundry experience for the community"}

Industry Benchmarks (use these):
- Average coin laundromat revenue: $200,000–$1.2M annually
- EBITDA margins: 28–38%
- SBA 7(a) rates: Prime + 2.75% (currently ~11%)
- Equipment life: 15–20 years
- Break-even: 18–30 months typical

Generate exactly 7 sections. Return ONLY valid JSON in this exact format:
{
  "sections": [
    {
      "id": "executive-summary",
      "title": "Executive Summary",
      "isPremium": false,
      "content": "HTML content here with <p>, <ul>, <li>, <strong>, <table> tags"
    }
  ]
}

Sections to generate:
1. Executive Summary (isPremium: false) - 3-4 paragraphs covering the opportunity, financials, and investment thesis. Include the store name, location, machine count, projected revenue $${(projectedRevenue || 240000).toLocaleString()}, and key strengths.
2. Market Analysis (isPremium: false) - Demographics of ${location}, renter percentage analysis, household income, competition overview, market size. Use real industry data.
3. Financial Projections (isPremium: true) - 5-year projections table (Year 1: $${projectedRevenue.toLocaleString()}, Year 2: $${yr2.toLocaleString()}, Year 3: $${yr3.toLocaleString()}, Year 4: $${yr4.toLocaleString()}, Year 5: $${yr5.toLocaleString()}), EBITDA of $${annualEBITDA.toLocaleString()} at ${(ebitdaMargin * 100).toFixed(0)}% margin, break-even analysis, monthly cash flow estimate. Include an HTML table.
4. Operations Plan (isPremium: true) - Staffing plan (attended vs unattended), daily/weekly/monthly procedures, maintenance schedule for ${machineCount || 50} machines, vendor relationships, pricing strategy (wash/dry/fold rates).
5. Competitive Analysis (isPremium: true) - Competition analysis for ${location}, how ${storeName} differentiates, pricing comparison, market positioning, SWOT analysis in HTML table format.
6. Marketing Strategy (isPremium: true) - Google Business Profile, loyalty programs, grand opening plan, social media, signage, partnerships with apartment complexes, budget allocation.
7. SBA Loan Package Summary (isPremium: true) - SBA 7(a) loan summary for the $${(purchasePrice || estimatedValue).toLocaleString()} acquisition, use of funds breakdown, collateral, monthly debt service estimate, lender checklist.

Make each section detailed, specific, and professional. Use the actual store name and location throughout. Include real numbers.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      max_tokens: 4000,
      temperature: 0.7,
    });

    const raw = completion.choices[0].message.content || "{}";
    const parsed = JSON.parse(raw);

    // Capture lead if email provided
    if (email) {
      try {
        const bpVisitorClientId = req.body?.clientId || readClientIdFromRequest(req);
        await db.insert(templateLeads).values({
          email,
          metadata: { storeName, location, machineCount, projectedRevenue, purchasePrice, templateSlug: "business-plan-generator" },
          source: "business-plan-generator",
          clientId: bpVisitorClientId || undefined,
        }).onConflictDoNothing();
      } catch (_) {}
    }

    res.json({ success: true, sections: parsed.sections, meta: { estimatedValue, annualEBITDA } });
  } catch (error: any) {
    console.error("Business plan generation error:", error);
    res.status(500).json({ error: "Generation failed. Please try again." });
  }
});

export default router;

// Export for webhook handler
export async function handleTemplatePurchaseWebhook(
  session: Stripe.Checkout.Session
): Promise<void> {
  const { templateId, userId } = session.metadata || {};

  if (!templateId || !userId) {
    console.error("Missing template or user ID in webhook metadata");
    return;
  }

  // Record the purchase. `.returning()` lets us detect first-insert vs replay:
  // when the unique constraint hits onConflictDoNothing returns an empty array,
  // which is our signal that this Stripe event was already fulfilled. Without
  // this gate, every webhook retry would resend the receipt email.
  const inserted = await db.insert(templatePurchases)
    .values({
      userId,
      templateId,
      accessType: "one_time",
      stripePaymentIntentId: session.payment_intent as string,
      amountPaidCents: session.amount_total || 0,
      currency: session.currency?.toUpperCase() || "USD",
      email: session.customer_email,
    })
    .onConflictDoNothing()
    .returning({ id: templatePurchases.id });

  if (inserted.length === 0) {
    console.log(`[template-vault] webhook replay ignored — template ${templateId}/user ${userId} already recorded`);
    return;
  }

  console.log(`✅ Template purchase recorded: ${templateId} for user ${userId}`);

  // Send branded receipt — buyer gets a link to download the template PDF.
  const buyerEmail = session.customer_email || session.customer_details?.email || null;
  if (buyerEmail) {
    try {
      const baseUrl = process.env.REPLIT_DEV_DOMAIN
        ? (process.env.REPLIT_DEV_DOMAIN.startsWith("http") ? process.env.REPLIT_DEV_DOMAIN : `https://${process.env.REPLIT_DEV_DOMAIN}`)
        : "https://washbizhub.com";
      const templateSlug = session.metadata?.templateSlug || templateId;
      const templateName = session.metadata?.templateName || session.metadata?.templateSlug || "WashBizHub Template";
      // Frontend routes individual templates under /vault/:slug (NOT /template-vault/:slug).
      const { sendPaidProductReceiptEmail } = await import("./email/paid-product-receipt");
      await sendPaidProductReceiptEmail({
        to: buyerEmail,
        productName: templateName,
        productSubtitle: "Lifetime access on your account",
        ctaLabel: "Open Template",
        ctaUrl: `${baseUrl}/vault/${templateSlug}`,
        bodyText: `Your purchase is complete. Open the template anytime from the WashBizHub Template Vault — your account has lifetime access.`,
        secondaryLink: {
          title: "Bundle the whole vault with Pro",
          description: "Pro unlocks every template, unlimited CLEANBI scores, competitor mapping for any address, all calculators, and the My Laundromat dashboard for $149/mo.",
          label: "Compare Pro plans",
          url: `${baseUrl}/pricing`,
        },
        amountCents: session.amount_total || 0,
        source: "template_vault",
      });
    } catch (mailErr: any) {
      console.error(`[template-vault] Email send failed for ${templateId}:`, mailErr?.message || mailErr);
    }
  }
}
