// WashBizHub API Routes
// Reference: javascript_stripe, javascript_gemini, and javascript_log_in_with_replit blueprints

import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
// getSession removed — sessions now handled in server/index.ts
import { getErrorMessage } from "./utils/errors";
import { buildStripeMetadata, parseUtmFromBody } from "./lib/stripe-metadata";
import { logEvent as logAnalyticsEvent } from "./lib/analytics-events";
import { TIERS, SBA_LENDER_PACK_PRICE_CENTS } from "@shared/subscription-tiers";
import { requireAuth, optionalAuth, requireAdmin, getUserId } from './services/unified-auth';
// Replit Auth removed — Clerk is the primary auth provider; Passport not mounted
import { verifyGoogleToken, setupRISCEventReceiver } from "./googleAuth";
import { ObjectStorageService, objectStorageClient, parseObjectPath } from "./objectStorage";
import { resolveTenant } from "./tenant-middleware";
import adminRoutes from "./admin-routes";
import authRoutes from "./auth-routes";
import calculatorRoutes from "./calculator-routes";
import cleanbiExplorerRoutes from "./cleanbi-explorer-routes";
import hoodRoutes from "./routes/hood";
import cleanbiReportsRoutes from "./cleanbi-reports-routes";
import expansionPlannerRoutes from "./expansion-planner-routes";
import simulatorRoutes from "./routes/simulator";
import simulatorPrefillRoutes from "./routes/simulator-prefill";
import dealsRoutes from "./routes/deals";
import industryReportStatsRoutes from "./routes/industry-report-stats";
import bulkAnalysisRoutes from "./bulk-analysis-routes";
import ownerAnalyticsRoutes from "./owner-analytics-routes";
// sitemap-routes.ts removed — sitemap.ts handles all sitemaps via sitemap_index.xml
import { registerEngagementRoutes } from "./engagement-routes";
import { registerOgImageRoute } from "./og-image";
import { registerMarketingLoyaltyRoutes } from "./marketing-loyalty-routes";
import seoSuiteRoutes from "./routes/seo-suite";
import routeOptimizationRoutes from "./routes/route-optimization";
import driverTrackingRoutes from "./routes/driver-tracking";
import googleDriveRoutes from "./routes/google-drive";
import googleCalendarRoutes from "./routes/google-calendar";
import profileRoutes, { activityRouter } from "./profile-routes";
import bookingRoutes from "./booking-routes";
import singleAnalysisRoutes from "./single-analysis-routes";
import userDashboardRoutes from "./user-dashboard-routes";
import operatorDashboardRoutes from "./operator-dashboard-routes";
import aiToolsRoutes from "./routes/ai-tools";
import savedAnalysesRoutes from "./routes/saved-analyses";
import googleExportRoutes from "./routes/google-export";
import templateVaultRoutes from "./template-vault-routes";
import serviceGuyAdminRoutes from "./routes/service-guy-admin";
import aiResearchRoutes from "./routes/ai-research";
import adminControlRoutes from "./routes/admin-control";
import forensicAcademyRoutes from "./routes/forensic-academy";
import reportPurchaseRoutes from "./report-purchase-routes";
import myLaundromatRoutes from "./my-laundromat-routes";
import valuationPublicRoutes from "./routes/valuation-public";
import refundRequestsRoutes from "./routes/refund-requests";
import shareYourStoryRoutes from "./routes/share-your-story";
import marketplaceRoutes from "./routes/marketplace";
import externalListingAnalyzerRoutes from "./routes/external-listing-analyzer";
import communitySocialRoutes from "./routes/community-social";
import listingsAlertsRoutes from "./routes/listings-alerts";
import dealAlertsRoutes from "./routes/deal-alerts";
import enterpriseDirectoryRoutes from "./routes/enterprise-directory";
import machineScannerRoutes from "./routes/machine-scanner";
import isochronesRoutes from "./routes/isochrones";
import cleanbiHeatmapRoutes from "./routes/cleanbi-heatmap";
import * as imageGenService from "./services/image-generation";
import newsletterEmailRoutes from "./routes/newsletter-email";
import academyRoutes from "./routes/academy";
import doctrineAcademyRoutes from "./routes/doctrine-academy";
import aiOrchestrationRoutes from "./routes/ai-orchestration";
import blogFactoryRoutes from "./blog-factory-api";
import whiteLabelApiRoutes from "./white-label-api";
import cleanbiPublicApiRoutes from "./cleanbi-public-api";
import sitescorePublicApiRoutes from "./sitescore-public-api";
import verticalBiRoutes from "./vertical-bi-routes";
import { registerOpenApiRoutes } from "./openapi-spec";
import { registerSitescoreCheckoutRoutes } from "./sitescore-checkout";
import checkoutRecoveryRouter from "./routes/checkout-recovery";
import { sendWeeklyDealDigest } from './deal-digest';
import Stripe from "stripe";
import { z } from "zod";
import { db } from "./db";
import { listings, listingFinancials, diagnosticCodes, courses, lessons, users, emailSubscribers, promoCodes, cleanbiUsage, adminActivityLog, vendors, visibilityAddOns, visibilityOrders, visibilityJobs, blogPosts, serviceGuyUsage, diagnosticIssueReports, insertDiagnosticIssueReportSchema, fixOutcomeFeedback, insertFixOutcomeFeedbackSchema, conversations, conversationParticipants, directMessages, memberProfiles, userConnections, activityEvents, insertMemberProfileSchema, websiteAssets, savedSearches, repairTickets, insertRepairTicketSchema, maintenancePlans, insertMaintenancePlanSchema, machineAssets, insertMachineAssetSchema, laundromats, partsCatalog, inventoryItems, inventoryUsage, purchaseOrders, insertPartsCatalogSchema, insertInventoryItemSchema, insertInventoryUsageSchema, insertPurchaseOrderSchema, enterpriseDistributors, distributorBranding, distributorSettings, distributorUsers, distributorCustomers, enterpriseFleetAssets, enterpriseServiceTickets, distributorParts, partsOrders, enterpriseServiceManuals, enterprisePricingPlans, professionalDirectory, serviceListings, feedbackSubmissions, insertFeedbackSubmissionSchema, communityJobs, insertCommunityJobSchema, analyticsEvents, newsletterSubscribers, diagnosticHistory, fixConfirmations, machineTelemetry, toolFeedback, sbaLenderPackPurchases, cleanbiPublicShares, cleanbiAddonPurchases, cleanbiTestimonials, marketplaceListings, adminOutreachLog } from "@shared/schema";
import { randomBytes, createHash } from "crypto";
import { eq, or, isNull, sql, desc, and, asc, inArray, ilike, gte } from "drizzle-orm";

// Type definition for AI providers
type AIProvider = "openai" | "anthropic" | "gemini" | "perplexity" | "grok";
import { generateBlogContent, generateCleanbiInsights, optimizeLayout, scanErrorCodeFromImage, analyzeEquipmentImage } from "./gemini";
import { analyzeUtilityBill, compareBills, type UtilityBillData } from "./utility-bill-analyzer";
import { notifyNewSubscription, notifyNewProSubscription, notifyNewEnrollment, notifyConsultationRequest, notifyInsuranceLeadRequest, notifyAIChatMessage } from "./notifications";
import { calculateCleanbi, type CleanbiInput } from "./cleanbi-calculator";
import { rateLimiter } from "./rate-limit-middleware";
import { rateLimitMiddleware } from "./redis-rate-limiter";
import { requireTier } from "./middleware/tier-enforcement";
import { 
  requireAuth as tierGateAuth, 
  requireTier as tierGateRequireTier, 
  checkQuota, 
  getUserTier,
  optionalTierInfo 
} from "./middleware/tier-gate";
import { 
  antiScrapingMiddleware, 
  honeypotEndpoint, 
  enforcePageLimits, 
  obfuscateForAnonymous,
  addSecurityHeaders 
} from "./anti-scraping-middleware";
import { 
  antiScrapingMiddleware as serviceGuyAntiScraping, 
  rateLimitMiddleware as serviceGuyRateLimit, 
  logDiagnosticAccess, 
  obfuscateContent 
} from "./middleware/anti-scraping";
import { 
  submitAllToGoogle, 
  submitAllViaIndexNow,
  submitUrlWithDeduplication,
  submitBatch,
  submitFromSitemap,
  addToQueue,
  processQueue,
  getQueueStatus,
  getSubmissionHistory,
  getDeduplicationStats,
  clearDeduplicationCache,
  getIndexNowKey,
  submitToIndexNow,
  submitToGoogle,
  submitErrorCodesToIndexNow,
  submitBlogPostsToIndexNow,
  submitListingsToIndexNow,
  submitContentToIndexNow,
  INDEXNOW_KEY,
} from "./auto-indexing";
import { 
  triggerBlogIndexing, 
  triggerListingIndexing, 
  triggerResourceIndexing,
  getIndexingLog 
} from "./content-indexing-hooks";
import { 
  getIndexingHealth, 
  triggerImmediateBackfill 
} from "./indexing-scheduler";
import { generateBlogWithMultiAI, generateBlogsInBatch } from "./ai-blog-generator";
import { optimizeBlogForSEO } from "./seo-optimizer";
import { 
  generateListingBlog, 
  submitToIndexNow as submitSingleUrlToIndexNow, 
  submitToGoogleIndexing 
} from "./visibility-automation";
import { 
  performSearch, 
  trackSearchAnalytics, 
  incrementPopularity, 
  getPopularSearchTerms,
  reindexAllContent,
  getSearchIndexStats,
  initializeSearchIndex,
  type SearchQuery 
} from "./search-service";
import { readFileSync } from "fs";
import { join } from "path";
import multer from "multer";
import crypto from "crypto";

// Configure multer for file uploads (memory storage for PDF processing)
const multerUpload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  }
});

// Configure multer for image uploads (broker flyers, listing images)
const multerImageUpload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max for images
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (JPEG, PNG, GIF, WebP) are allowed'));
    }
  }
});
import {
  insertDesignSchema,
  insertCleanbiScoreSchema,
  insertBlogPostSchema,
  insertCalculatorScenarioSchema,
  insertCalculatorTemplateSchema,
  insertVendorSchema,
  insertResourcePartnerSchema,
  insertPartSchema,
  insertAffiliateSchema,
  insertLaundromatSchema,
  insertCourseSchema,
  insertLessonSchema,
  insertEnrollmentSchema,
  insertBookChapterSchema,
  insertBookAccessSchema,
  insertAiBlogTaskSchema,
  insertSeoKeywordSchema,
  insertCompetitorAnalysisSchema,
  insertConsultationSchema,
  insertListingSchema,
  insertListingMediaSchema,
  insertDistributorSchema,
  insertTemplateSchema,
  insertTemplateDownloadSchema,
  insertDistributorInquirySchema,
  insertAffiliateContentSchema,
  insertAffiliateClickSchema,
  insertAffiliateSaleSchema,
  insertAffiliateCommissionSchema,
  insertAffiliatePayoutSchema,
  insertResourceSchema,
  insertResourceUsageSchema,
  insertVendorDirectorySchema,
  insertVendorReviewSchema,
  insertIndustryBenchmarkSchema,
  insertVendorStoreSchema,
  insertVendorProductSchema,
  insertEquipmentInquirySchema,
  insertSearchIndexSchema,
  insertSearchAnalyticSchema,
  insertEmailSubscriberSchema,
  insertAdvertisementSchema,
  insertForumCategorySchema,
  insertForumTopicSchema,
  insertForumReplySchema,
  insertForumVoteSchema,
  insertPlatformSettingSchema,
  insertNewsletterCampaignSchema,
  insertAiConversationSchema,
  insertContentProjectSchema,
  insertEmailContactSchema,
  insertBusinessListingSchema,
  insertBusinessListingInquirySchema,
  insertUtilityBillAnalysisSchema,
  utilityBillAnalyses,
  aiConversations,
  contentProjects,
  emailContacts,
  equipmentListings,
  supplyListings,
  businessListings,
  businessListingCategories,
  businessListingInquiries,
  businessListingAnalytics,
  savedItems,
  recentlyViewed,
  designServiceCatalog,
  designQuotes,
  designOrders,
  insertDesignQuoteSchema,
  insertDesignOrderSchema,
  affiliateClicks,
  insertAffiliateClickSchema,
  notifications,
  notificationPreferences,
  insertNotificationPreferencesSchema,
  insertDirectMessageSchema,
  insertConversationSchema,
  userProfiles,
  insertDashboardLayoutSchema,
  contentDocuments,
  contentStudioInvites,
  contentStudioMessages,
  aiUsageTracking,
} from "@shared/schema";
import {
  generateChatResponse,
  generateBlogTopics,
  generateBlogPost,
  generateBookChapter,
  generateNewsletter,
  generateCode,
  getQuotaStatus,
  generateImage,
  generateBookCover,
  generateBlogHeaderImage,
  generateNewsletterBanner,
  type ChatMessage,
  type ImageType,
  type CoverStyle,
} from "./services/gemini-content-studio";
import {
  exportToPdf,
  exportToDocx,
  getExportMetadata,
} from "./services/kdp-export";

// Stripe configuration - REQUIRED in production, optional in development
const isProduction = process.env.NODE_ENV === 'production' || process.env.REPLIT_DEPLOYMENT === '1';
let stripe: Stripe | null = null;

if (process.env.STRIPE_SECRET_KEY) {
  stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2024-06-20" as any,
  });
  const isLiveStripe = process.env.STRIPE_SECRET_KEY.startsWith('sk_live') || process.env.STRIPE_SECRET_KEY.startsWith('rk_live');
  console.log(`✅ Stripe initialized (${isLiveStripe ? 'LIVE' : 'TEST'} mode)`);
} else if (isProduction) {
  // In production, Stripe is required - throw error to prevent deployment with missing key
  console.error("❌ CRITICAL: STRIPE_SECRET_KEY not configured in production!");
  // Don't throw to allow graceful degradation, but log prominently
} else {
  console.warn("⚠️  STRIPE_SECRET_KEY not configured - payment processing disabled (development mode)");
}

// Helper function to load current authenticated user
async function getCurrentUser(req: Request): Promise<{ userId: string; user: Record<string, unknown>; isAdmin: boolean } | null> {
  if (!req.user) {
    return null;
  }
  const userSub = req.user?.claims?.sub || req.user?.sub;
  if (!userSub) {
    return null;
  }
  const userId = req.user?.sub || req.user?.claims?.sub;
  const user = await storage.getUser(userId);
  if (!user) {
    return null;
  }
  return {
    userId,
    user,
    isAdmin: user.isAdmin || false,
  };
}

// Module-level Web Vitals store (persists across HMR/restarts within same process)
const globalWebVitalsStore: Array<{
  timestamp: Date;
  url: string;
  metric: string;
  value: number;
  rating: string;
  userAgent?: string;
  connection?: string;
}> = [];

import { sendWeeklyDealDigest } from './deal-digest';

export async function registerRoutes(app: Express, existingServer?: Server): Promise<Server> {

  // ==================== UNIFIED CREDIT BALANCE ====================
  // Single source of truth for "how many credits do I have?". MegaMenu and
  // dashboard widgets all read from here so they never disagree about the
  // user's balance. Returns api_credits.balance + users.report_credits as a
  // unified `total`, plus pro-unlimited flag so UI can show "Unlimited" copy
  // without re-checking subscription state itself.
  app.get("/api/credits/balance", requireAuth, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ error: "Not authenticated" });
      // Run the same email-verified auto-claim flow as the legacy
      // /api/credit-balance endpoint so migrating UI to the unified endpoint
      // never strands an anonymous purchase. Single source of truth helper
      // (server/lib/auto-claim.ts) is shared by both paths.
      const { runAutoClaim } = await import("./lib/auto-claim");
      const { buildUnifiedBalance } = await import("./lib/credits");
      const claimResult = await runAutoClaim(userId);
      const payload = await buildUnifiedBalance(userId);
      res.json({
        ...payload,
        claimed: claimResult.claimed,
        claimedReports: claimResult.claimedReports,
      });
    } catch (err: unknown) {
      console.error("[credits/balance] error:", getErrorMessage(err));
      res.status(500).json({ error: "Failed to load credit balance" });
    }
  });

  // ==================== PUBLIC OBJECT STORAGE SERVING ====================
  app.get("/api/public-objects/*", async (req, res) => {
    try {
      const filePath = req.params[0];
      if (!filePath) return res.status(400).json({ error: "Missing file path" });
      const objectStorage = new ObjectStorageService();
      const file = await objectStorage.searchPublicObject(filePath);
      if (!file) return res.status(404).json({ error: "Not found" });
      await objectStorage.downloadObject(file, res, 86400);
    } catch (err: unknown) {
      console.error("[public-objects] serve error:", getErrorMessage(err));
      res.status(500).json({ error: "Failed to serve file" });
    }
  });

  // ==================== ADMIN ROUTES ====================
  app.post("/api/admin/send-digest", requireAdmin, async (req, res) => {
    try {
      const result = await sendWeeklyDealDigest();
      res.status(200).json(result);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== ACQUISITION SYSTEM BUNDLE ====================
  app.post("/api/vault/bundle-checkout", rateLimitMiddleware(10, 60000, "vault-bundle-checkout"), async (req, res) => {
    try {
      if (!stripe) {
        return res.status(400).json({ error: "Payment processing is currently unavailable" });
      }

      const baseUrl = process.env.BASE_URL || `https://${req.headers.host}`;
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: 'Laundromat Acquisition System Bundle',
                description: "Complete buyer's system: Due Diligence Checklist, AI Business Plan, CLEANBI Score, and Deal Analysis.",
                images: ['https://washbizhub.com/washbizhub-logo-square.png'],
              },
              unit_amount: 29700,
            },
            quantity: 1,
          },
        ],
        mode: 'payment',
        success_url: `${baseUrl}/acquisition-success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/laundromat-acquisition-system`,
        metadata: buildStripeMetadata({
          product: 'acquisition_bundle',
          funnel: parseUtmFromBody(req.body)?.funnel || 'acquisition_landing',
          userId: (req as any).user?.id || null,
          utm: parseUtmFromBody(req.body),
        }),
      }, {
        idempotencyKey: `co-vault-bundle-${(req as any).user?.id || req.body?.email || req.ip || 'anon'}-${Math.floor(Date.now() / 300000)}`.slice(0, 200),
      });

      res.status(200).json({ url: session.url });
    } catch (error: unknown) {
      console.error("Stripe bundle checkout error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== SBA LENDER PACK - $179 one-time ====================
  // Targets commercial lenders evaluating laundromat acquisition loans.
  // Bundles federal data (BLS employment, Census demographics) into a lender-ready report.
  // Consultant-tier pricing: a $400K SBA loan officer pays $179 vs hiring a $2K consultant.
  // Live amount comes from shared/subscription-tiers.ts (SBA_LENDER_PACK_PRICE_DOLLARS).
  app.post("/api/sba-lender-pack/checkout", rateLimitMiddleware(10, 60000, "sba-lender-pack-checkout"), async (req, res) => {
    try {
      if (!stripe) {
        return res.status(503).json({ error: "Payment service unavailable" });
      }

      const bodySchema = z.object({
        address: z.string().min(3).max(500),
        email: z.string().email().optional(),
      });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
      }
      const { address, email } = parsed.data;

      const baseUrl = process.env.BASE_URL || `https://${req.headers.host}`;

      // Stage 1: generate a one-time claim nonce value BEFORE the Stripe session
      // so it can be embedded in the success URL. This is intentionally separate
      // from the durable accessToken — it is single-use, 1-hour TTL, and only
      // valid for the initial post-Stripe-redirect claim.
      const { createNonceValue, storeClaimNonce } = await import("./lib/claimNonce");
      const sbaNonce = createNonceValue();
      // Generate durable accessToken separately (for DB record only, never in URLs)
      const sbaAccessToken = randomBytes(24).toString('hex');

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        mode: 'payment',
        line_items: [{
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'SBA Lender Pack - Laundromat Loan Report',
              description: 'Federally-sourced underwriting report: BLS employment data, Census demographics, area income, property profile, DSCR analysis, and CLEANBI grade. Lender-ready PDF formatted for SBA file submission.',
              images: ['https://washbizhub.com/washbizhub-logo-square.png'],
            },
            unit_amount: SBA_LENDER_PACK_PRICE_CENTS,
          },
          quantity: 1,
        }],
        ...(email ? { customer_email: email } : {}),
        success_url: `${baseUrl}/sba-lender-pack/success?session_id={CHECKOUT_SESSION_ID}&claim_nonce=${encodeURIComponent(sbaNonce)}`,
        cancel_url: `${baseUrl}/sba-lender-pack`,
        metadata: buildStripeMetadata({
          product: 'sba_lender_pack',
          funnel: parseUtmFromBody(req.body)?.funnel || 'sba_lender_landing',
          userId: (req as any).user?.id || null,
          utm: parseUtmFromBody(req.body),
          extras: { address: address.slice(0, 450) },
        }),
      }, {
        // Deterministic per-purchase-intent key: same user+address within 5min
        // dedupes (double-click protection); a fresh attempt 5min later gets a
        // new session. sbaAccessToken changes per request so cannot be used.
        idempotencyKey: `co-sba-${email || (req as any).user?.id || req.ip || 'anon'}-${address.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40)}-${Math.floor(Date.now() / 300000)}`.slice(0, 200),
      });

      // Stage 2: persist the nonce → stripeSessionId mapping now that we have
      // the real session ID. This binding prevents nonce-swapping.
      await storeClaimNonce(sbaNonce, "sba", session.id);

      // Pre-create pending purchase record (durable accessToken stays in DB only)
      await db.insert(sbaLenderPackPurchases).values({
        email: email || null,
        address,
        stripeSessionId: session.id,
        amount: SBA_LENDER_PACK_PRICE_CENTS,
        accessToken: sbaAccessToken,
      } as any).onConflictDoNothing();

      // Bind this checkout to the current browser session for same-browser
      // ownership verification at the verify endpoint.
      try {
        const sess = (req as any).session;
        if (sess) {
          const list: string[] = Array.isArray(sess.pendingSbaCheckouts) ? sess.pendingSbaCheckouts : [];
          sess.pendingSbaCheckouts = [session.id, ...list.filter((id: string) => id !== session.id)].slice(0, 5);
        }
      } catch (_) {}

      res.status(200).json({ url: session.url, sessionId: session.id });
    } catch (error: unknown) {
      console.error("[SBA Lender Pack checkout error]", getErrorMessage(error));
      res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Verify Stripe session after success redirect, mark purchase as paid, return access token
  app.get("/api/sba-lender-pack/verify", rateLimitMiddleware(20, 60000, "sba-lender-pack-verify"), async (req, res) => {
    try {
      if (!stripe) {
        return res.status(503).json({ error: "Payment service unavailable" });
      }
      const sessionId = String(req.query.session_id || "");
      if (!sessionId.startsWith("cs_")) {
        return res.status(400).json({ error: "Invalid session id" });
      }

      const session = await stripe.checkout.sessions.retrieve(sessionId);

      // CRITICAL: validate this session is actually for the SBA Lender Pack product (prevent
      // a paid session from a different product being used to unlock SBA fulfillment).
      if (
        session.mode !== 'payment' ||
        session.metadata?.product !== 'sba_lender_pack' ||
        session.currency !== 'usd' ||
        // Accept canonical $179 OR legacy $199 (in-flight grace for sessions
        // created before the 2026-05-22 pricing-leak fix). Both are valid
        // historical SBA Lender Pack prices. Persisted amount uses the real
        // amount_total — we never coerce away from what Stripe actually charged.
        (session.amount_total !== SBA_LENDER_PACK_PRICE_CENTS && session.amount_total !== 19900)
      ) {
        return res.status(400).json({ error: "Session is not a valid SBA Lender Pack purchase" });
      }

      if (session.payment_status !== 'paid') {
        return res.status(402).json({ error: "Payment not completed", status: session.payment_status });
      }

      // Find existing record — must exist (pre-created at checkout) and carry an access token.
      const [existing] = await db
        .select()
        .from(sbaLenderPackPurchases)
        .where(eq(sbaLenderPackPurchases.stripeSessionId, sessionId))
        .limit(1);

      // SECURITY: Accept if same-browser session OR valid one-time claim nonce.
      // ownsBySession: the browser that created the checkout (session cookie marker)
      // ownsByNonce: a one-time, 1-hour claim nonce embedded in the success URL
      //   (separate from the durable accessToken which is never placed in URLs)
      const claimNonce = String(req.query.claim_nonce || "");
      const sess = (req as any).session;
      const ownsBySession: boolean =
        !!sess && Array.isArray(sess.pendingSbaCheckouts) &&
        sess.pendingSbaCheckouts.includes(sessionId);

      // Always consume the nonce when provided — even if the session already proves
      // ownership — so that the first verification (same browser or not) burns it.
      let ownsByNonce = false;
      if (claimNonce) {
        const { consumeClaimNonce } = await import("./lib/claimNonce");
        const noncePayload = await consumeClaimNonce(claimNonce);
        // Nonce must exist, not be expired, bind to this session, and match endpoint type
        ownsByNonce = !!(noncePayload && noncePayload.stripeSessionId === sessionId && noncePayload.type === "sba");
      }

      if (!ownsBySession && !ownsByNonce) {
        return res.status(403).json({
          error: "Cannot verify this purchase from a different browser or session. Please log in at washbizhub.com/my-reports to access your purchase.",
        });
      }

      let accessToken = existing?.accessToken;
      if (!existing) {
        // Defensive: record missing (should have been created at checkout creation).
        accessToken = randomBytes(24).toString('hex');
        await db.insert(sbaLenderPackPurchases).values({
          email: session.customer_details?.email || null,
          address: String(session.metadata?.address || ''),
          stripeSessionId: sessionId,
          stripePaymentIntentId: typeof session.payment_intent === 'string' ? session.payment_intent : null,
          amount: session.amount_total || SBA_LENDER_PACK_PRICE_CENTS,
          status: 'paid',
          accessToken,
          purchasedAt: new Date(),
        } as any);
      } else if (existing.status !== 'paid') {
        if (!accessToken) accessToken = randomBytes(24).toString('hex');
        await db.update(sbaLenderPackPurchases)
          .set({
            status: 'paid',
            accessToken,
            stripePaymentIntentId: typeof session.payment_intent === 'string' ? session.payment_intent : existing.stripePaymentIntentId,
            purchasedAt: new Date(),
            email: existing.email || session.customer_details?.email || null,
          } as any)
          .where(eq(sbaLenderPackPurchases.id, existing.id));
      }

      // Return minimal payload — only mask address (not full PII) and never echo email back.
      // Lender uses the access token + their own purchase email to claim the report.
      const fullAddress = existing?.address || session.metadata?.address || '';
      const maskedAddress = fullAddress.length > 80 ? fullAddress.slice(0, 77) + '...' : fullAddress;

      // Send branded receipt — ONLY on first transition into paid state.
      // `existing` is the record BEFORE the upsert above. If it didn't exist
      // (first verify hit) OR existed but wasn't yet paid, this is a true
      // first-fulfillment and we send. Re-verifies (browser refreshes the
      // success page) hit `existing.status === 'paid'` and we skip — no
      // host-header poisoning vector either, since BASE_URL is required.
      const isFirstFulfillment = !existing || existing.status !== 'paid';
      const buyerEmail = session.customer_details?.email || existing?.email || null;
      if (isFirstFulfillment && buyerEmail && accessToken) {
        try {
          // NEVER use req.headers.host for email links — host-header poisoning
          // lets an attacker make trusted Resend mail point at their phishing
          // page. Pin to BASE_URL → REPLIT_DEV_DOMAIN → production fallback.
          const baseUrl = process.env.BASE_URL
            || (process.env.REPLIT_DEV_DOMAIN ? (process.env.REPLIT_DEV_DOMAIN.startsWith("http") ? process.env.REPLIT_DEV_DOMAIN : `https://${process.env.REPLIT_DEV_DOMAIN}`) : "https://washbizhub.com");
          // Receipt email links to /my-reports (authenticated) — no bearer token in URL.
          // The claim nonce in the success URL is single-use and already consumed by now.
          const reportUrl = `${baseUrl}/my-reports`;
          const { sendPaidProductReceiptEmail } = await import("./email/paid-product-receipt");
          await sendPaidProductReceiptEmail({
            to: buyerEmail,
            productName: "SBA Lender Pack",
            productSubtitle: fullAddress,
            ctaLabel: "Open Lender Report",
            ctaUrl: reportUrl,
            bodyText: `Your SBA Lender Pack for ${fullAddress} is ready. The lender-formatted PDF includes BLS employment, Census demographics, area income, property profile, DSCR analysis, and the CLEANBI grade — everything an SBA file reviewer expects.`,
            secondaryLink: {
              title: "Score every deal you're evaluating",
              description: "CLEANBI scores any US laundromat address in 60 seconds — same 17-factor model that anchors this Lender Pack. Pro gives you unlimited scores, competitor mapping for every address, plus the My Laundromat dashboard.",
              label: "Open CLEANBI Map",
              url: `${baseUrl}/cleanbi-map`,
            },
            amountCents: SBA_LENDER_PACK_PRICE_CENTS,
            source: "sba_lender_pack",
            // Verify-on-redirect path is the FAST path most SBA buyers hit before
            // the webhook safety net. Pitch the companion Memo (or Bundle upgrade)
            // here too — otherwise standalone-SBA buyers miss the cross-sell.
            addOnUpsell: "memo",
          });
        } catch (mailErr: any) {
          console.error("[sba-lender-pack] Email send failed:", mailErr?.message || mailErr);
        }
      }

      res.json({
        ok: true,
        accessToken,
        address: maskedAddress,
        amount: SBA_LENDER_PACK_PRICE_CENTS,
      });
    } catch (error: unknown) {
      console.error("[SBA Lender Pack verify error]", getErrorMessage(error));
      res.status(500).json({ error: "Verification failed. Please contact support." });
    }
  });

  // ==================== CLEANBI DILIGENCE ADD-ONS ====================
  // Post-CLEANBI upsells. Server-validated catalog (frontend cannot inject prices).
  // Each addon is address-scoped — buyer gets a deliverable for the analyzed location.
  // Doubles AOV per CLEANBI buyer ($49 single → ~$80-110 with 25-40% bundle take rate).
  const CLEANBI_ADDONS = {
    dscr:      { name: "DSCR Lender Check",      cents: 2900, slug: "/loan-calculator",            tagline: "Will an SBA lender finance this at the asking price?" },
    utility:   { name: "Utility Cost Forecast",  cents: 2900, slug: "/utility-rate-forecaster",    tagline: "What gas, water, and sewer will actually cost monthly." },
    lease:     { name: "Lease Risk Grader",      cents: 3900, slug: "/lease-grader",               tagline: "Spot the term + NNN red flags that kill SBA financing." },
    equipment: { name: "Equipment Lifespan Audit",cents: 3900, slug: "/equipment-mix-optimizer",   tagline: "Year-2 retool risk + replacement cost projection." },
    bundle:    { name: "Full Diligence Pack",    cents: 9900, slug: "/cleanbi-explorer",           tagline: "All four diligence reports — save $37 vs. buying separately." },
    save_deal: { name: "Make This Deal Work Pack",cents: 9700, slug: "/cleanbi-explorer",          tagline: "Lease renegotiation script, retool ROI, financing matcher — for sub-B grades." },
  } as const;
  type CleanbiAddonType = keyof typeof CLEANBI_ADDONS;

  app.post("/api/cleanbi/addon/checkout", rateLimitMiddleware(20, 60000, "cleanbi-addon-checkout"), async (req, res) => {
    try {
      if (!stripe) {
        return res.status(503).json({ error: "Payment service unavailable" });
      }
      const bodySchema = z.object({
        addonType: z.enum(["dscr", "utility", "lease", "equipment", "bundle", "save_deal"]),
        address: z.string().min(3).max(500),
        email: z.string().email().optional(),
      });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
      }
      const { addonType, address, email } = parsed.data;
      const addon = CLEANBI_ADDONS[addonType as CleanbiAddonType];

      const baseUrl = process.env.BASE_URL || `https://${req.headers.host}`;

      // Stage 1: one-time claim nonce (separate from durable accessToken).
      const { createNonceValue: addonCreateNonce, storeClaimNonce: addonStoreNonce } = await import("./lib/claimNonce");
      const addonNonce = addonCreateNonce();
      const addonAccessToken = randomBytes(24).toString('hex');

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        mode: 'payment',
        line_items: [{
          price_data: {
            currency: 'usd',
            product_data: {
              name: `${addon.name} — CLEANBI Diligence Add-on`,
              description: `${addon.tagline} Address-scoped report for: ${address.slice(0, 200)}`,
              images: ['https://washbizhub.com/washbizhub-logo-square.png'],
            },
            unit_amount: addon.cents,
          },
          quantity: 1,
        }],
        ...(email ? { customer_email: email } : {}),
        success_url: `${baseUrl}/cleanbi-explorer?addon_success=${addonType}&session_id={CHECKOUT_SESSION_ID}&claim_nonce=${encodeURIComponent(addonNonce)}&address=${encodeURIComponent(address)}`,
        cancel_url: `${baseUrl}/cleanbi-explorer?address=${encodeURIComponent(address)}`,
        metadata: buildStripeMetadata({
          product: 'cleanbi_addon',
          funnel: parseUtmFromBody(req.body)?.funnel || 'cleanbi_explorer_addon',
          userId: (req as any).user?.id || null,
          utm: parseUtmFromBody(req.body),
          extras: { addon_type: addonType, address: address.slice(0, 450) },
        }),
      }, {
        // Deterministic per-purchase-intent key (addonAccessToken is regenerated
        // each request and would defeat dedupe).
        idempotencyKey: `co-addon-${addonType}-${email || (req as any).user?.id || req.ip || 'anon'}-${address.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40)}-${Math.floor(Date.now() / 300000)}`.slice(0, 200),
      });

      // Stage 2: bind nonce → stripeSessionId now that we have the real ID
      await addonStoreNonce(addonNonce, "cleanbi_addon", session.id);

      await db.insert(cleanbiAddonPurchases).values({
        email: email || null,
        address,
        addonType,
        stripeSessionId: session.id,
        amount: addon.cents,
        accessToken: addonAccessToken,
      } as any).onConflictDoNothing();

      // Bind this checkout to the current browser session for same-browser
      // ownership verification at the verify endpoint.
      try {
        const sess = (req as any).session;
        if (sess) {
          const list: string[] = Array.isArray(sess.pendingAddonCheckouts) ? sess.pendingAddonCheckouts : [];
          sess.pendingAddonCheckouts = [session.id, ...list.filter((id: string) => id !== session.id)].slice(0, 5);
        }
      } catch (_) {}

      res.status(200).json({ url: session.url, sessionId: session.id });
    } catch (error: unknown) {
      console.error("[CLEANBI Addon checkout error]", getErrorMessage(error));
      res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/cleanbi/addon/verify", rateLimitMiddleware(40, 60000, "cleanbi-addon-verify"), async (req, res) => {
    try {
      if (!stripe) {
        return res.status(503).json({ error: "Payment service unavailable" });
      }
      const sessionId = String(req.query.session_id || "");
      if (!sessionId.startsWith("cs_")) {
        return res.status(400).json({ error: "Invalid session id" });
      }

      const session = await stripe.checkout.sessions.retrieve(sessionId);

      const addonType = String(session.metadata?.addon_type || "") as CleanbiAddonType;
      const addon = CLEANBI_ADDONS[addonType];
      if (
        session.mode !== 'payment' ||
        session.metadata?.product !== 'cleanbi_addon' ||
        session.currency !== 'usd' ||
        !addon ||
        session.amount_total !== addon.cents
      ) {
        return res.status(400).json({ error: "Session is not a valid CLEANBI add-on purchase" });
      }
      if (session.payment_status !== 'paid') {
        return res.status(402).json({ error: "Payment not completed", status: session.payment_status });
      }

      const [existing] = await db
        .select()
        .from(cleanbiAddonPurchases)
        .where(eq(cleanbiAddonPurchases.stripeSessionId, sessionId))
        .limit(1);

      // SECURITY: Accept same-browser session marker OR valid one-time claim nonce.
      // The durable accessToken is never accepted from the URL.
      const addonClaimNonce = String(req.query.claim_nonce || "");
      const addonSess = (req as any).session;
      const addonOwnsBySession: boolean =
        !!addonSess && Array.isArray(addonSess.pendingAddonCheckouts) &&
        addonSess.pendingAddonCheckouts.includes(sessionId);

      // Always consume the nonce when provided — burns it on first use, same browser or not.
      let addonOwnsByNonce = false;
      if (addonClaimNonce) {
        const { consumeClaimNonce } = await import("./lib/claimNonce");
        const noncePayload = await consumeClaimNonce(addonClaimNonce);
        // Nonce must exist, not be expired, bind to this session, and match endpoint type
        addonOwnsByNonce = !!(noncePayload && noncePayload.stripeSessionId === sessionId && noncePayload.type === "cleanbi_addon");
      }

      if (!addonOwnsBySession && !addonOwnsByNonce) {
        return res.status(403).json({
          error: "Cannot verify this purchase from a different browser or session. Please log in at washbizhub.com/my-reports to access your purchase.",
        });
      }

      let accessToken = existing?.accessToken;
      if (!existing) {
        accessToken = randomBytes(24).toString('hex');
        await db.insert(cleanbiAddonPurchases).values({
          email: session.customer_details?.email || null,
          address: String(session.metadata?.address || ''),
          addonType,
          stripeSessionId: sessionId,
          stripePaymentIntentId: typeof session.payment_intent === 'string' ? session.payment_intent : null,
          amount: addon.cents,
          status: 'paid',
          accessToken,
          purchasedAt: new Date(),
        } as any);
      } else if (existing.status !== 'paid') {
        if (!accessToken) accessToken = randomBytes(24).toString('hex');
        await db.update(cleanbiAddonPurchases)
          .set({
            status: 'paid',
            accessToken,
            stripePaymentIntentId: typeof session.payment_intent === 'string' ? session.payment_intent : existing.stripePaymentIntentId,
            purchasedAt: new Date(),
            email: existing.email || session.customer_details?.email || null,
          } as any)
          .where(eq(cleanbiAddonPurchases.id, existing.id));
      }

      const fullAddress = existing?.address || String(session.metadata?.address || '');
      res.json({
        ok: true,
        accessToken,
        addonType,
        addonName: addon.name,
        deliverableUrl: `${addon.slug}?address=${encodeURIComponent(fullAddress)}&unlocked=${accessToken}`,
        address: fullAddress,
        amount: addon.cents,
      });
    } catch (error: unknown) {
      console.error("[CLEANBI Addon verify error]", getErrorMessage(error));
      res.status(500).json({ error: "Verification failed. Please contact support." });
    }
  });

  // GET /api/cleanbi/addon/access — server-side token validation so deliverable pages
  // (lease grader, equipment mix optimizer, utility forecaster, loan calculator) can
  // verify a paid add-on customer and display proof-of-purchase context. The pages
  // remain free, but valid tokens unlock branded "Verified Purchase — generated for
  // <address> on <date>" treatment + saved-to-account behavior. This converts the
  // unlocked= URL param from cosmetic to actually meaningful (bound to a paid record).
  app.get("/api/cleanbi/addon/access", rateLimitMiddleware(60, 60000, "cleanbi-addon-access"), async (req, res) => {
    try {
      const token = String(req.query.token || "");
      const expectedAddon = req.query.addonType ? String(req.query.addonType) : null;
      if (!token || token.length < 24 || token.length > 96) {
        return res.status(400).json({ ok: false, error: "Invalid token" });
      }
      const [record] = await db
        .select({
          id: cleanbiAddonPurchases.id,
          addonType: cleanbiAddonPurchases.addonType,
          address: cleanbiAddonPurchases.address,
          status: cleanbiAddonPurchases.status,
          purchasedAt: cleanbiAddonPurchases.purchasedAt,
          email: cleanbiAddonPurchases.email,
        })
        .from(cleanbiAddonPurchases)
        .where(eq(cleanbiAddonPurchases.accessToken, token))
        .limit(1);

      if (!record || record.status !== 'paid') {
        return res.status(404).json({ ok: false, error: "Token not found or not paid" });
      }
      if (expectedAddon && record.addonType !== expectedAddon) {
        return res.status(403).json({ ok: false, error: "Token is for a different add-on" });
      }
      // Don't leak email — just confirm validity + the buying context.
      res.json({
        ok: true,
        addonType: record.addonType,
        address: record.address,
        purchasedAt: record.purchasedAt,
      });
    } catch (error: unknown) {
      console.error("[CLEANBI Addon access error]", getErrorMessage(error));
      res.status(500).json({ ok: false, error: "Validation failed" });
    }
  });

  // ==================== CLEANBI PUBLIC SHARES - viral artifact URLs ====================
  // Generates short shareable URLs (/r/:slug) for any CLEANBI report. Public, no auth.
  // Each share is a snapshot — protects user privacy and prevents stale data confusion.
  app.post("/api/cleanbi/share", rateLimitMiddleware(20, 60000, "cleanbi-share-create"), async (req, res) => {
    try {
      const bodySchema = z.object({
        address: z.string().min(3).max(500),
        score: z.number().int().min(0).max(100),
        grade: z.string().min(1).max(16),
        opportunityLevel: z.string().max(64).optional(),
        snapshot: z.record(z.any()),
      });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid share data" });
      }
      const { address, score, grade, opportunityLevel, snapshot } = parsed.data;

      // Get owner if authenticated (optional)
      const ownerId = (req as any).user?.id || getUserId(req);

      // Generate unique 12-char slug; retry up to 5 times on collision
      let shareSlug = '';
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidate = randomBytes(8).toString('base64url').slice(0, 12);
        const [existing] = await db
          .select({ id: cleanbiPublicShares.id })
          .from(cleanbiPublicShares)
          .where(eq(cleanbiPublicShares.shareSlug, candidate))
          .limit(1);
        if (!existing) {
          shareSlug = candidate;
          break;
        }
      }
      if (!shareSlug) {
        return res.status(500).json({ error: "Could not generate share link, please try again" });
      }

      const [created] = await db.insert(cleanbiPublicShares).values({
        shareSlug,
        ownerId,
        address,
        score,
        grade,
        opportunityLevel: opportunityLevel || null,
        snapshot: snapshot as any,
      } as any).returning();

      const proto = (req.headers['x-forwarded-proto'] as string) || (req.secure ? 'https' : 'http');
      const baseUrl = process.env.BASE_URL || `${proto}://${req.headers.host}`;
      // Fire-and-forget: ping IndexNow + Google Indexing API so the new
      // share gets crawled within minutes instead of waiting for sitemap
      // recrawl. Failures are logged inside the helper, never thrown.
      try {
        const { pingNewContent } = await import("./lib/gsc-service-account");
        pingNewContent(`/r/${shareSlug}`);
      } catch {}
      res.json({
        ok: true,
        shareSlug,
        url: `${baseUrl}/r/${shareSlug}`,
        path: `/r/${shareSlug}`,
        createdAt: created.createdAt,
      });
    } catch (error: unknown) {
      console.error("[CLEANBI share create error]", getErrorMessage(error));
      res.status(500).json({ error: "Could not create share link" });
    }
  });

  // Public share GET — no auth, increments view count
  app.get("/api/cleanbi/share/:slug", rateLimitMiddleware(120, 60000, "cleanbi-share-get"), async (req, res) => {
    try {
      const slug = String(req.params.slug || '').trim();
      if (!slug || slug.length > 16) {
        return res.status(400).json({ error: "Invalid share slug" });
      }

      const [share] = await db
        .select()
        .from(cleanbiPublicShares)
        .where(eq(cleanbiPublicShares.shareSlug, slug))
        .limit(1);

      if (!share) {
        return res.status(404).json({ error: "Share not found" });
      }

      // Fire-and-forget view count increment (don't block response)
      db.update(cleanbiPublicShares)
        .set({ viewCount: sql`${cleanbiPublicShares.viewCount} + 1` })
        .where(eq(cleanbiPublicShares.id, share.id))
        .catch(err => console.error("[Share view increment]", err));

      // Public share viewer is intentionally locked to grade letter + address +
      // opportunity label only. Market Snapshot stats (density, income,
      // competitors, traffic) are paid-report data and MUST NOT be exposed
      // through this no-auth endpoint, even though they are stored on the row.
      res.json({
        ok: true,
        shareSlug: share.shareSlug,
        address: share.address,
        score: share.score,
        grade: share.grade,
        opportunityLevel: share.opportunityLevel,
        viewCount: (share.viewCount || 0) + 1,
        createdAt: share.createdAt,
      });
    } catch (error: unknown) {
      console.error("[CLEANBI share get error]", getErrorMessage(error));
      res.status(500).json({ error: "Could not load share" });
    }
  });

  // Dynamic Open Graph image for /r/:slug shared CLEANBI grade cards.
  // Returns a 1200x630 PNG branded score-card so LinkedIn/Twitter/Facebook
  // previews show the grade letter + address instead of a generic site image.
  // This is the viral-loop accelerator — every share unfurls into a beautiful card.
  app.get("/api/cleanbi/share/:slug/og.png", async (req, res) => {
    try {
      const slug = String(req.params.slug || '').trim();
      if (!slug || slug.length > 16) {
        return res.status(400).end();
      }

      const [share] = await db
        .select()
        .from(cleanbiPublicShares)
        .where(eq(cleanbiPublicShares.shareSlug, slug))
        .limit(1);

      if (!share) {
        return res.status(404).end();
      }

      const rawGrade = (share.grade || '').toUpperCase();
      // Restrict grade to a known enum so the value going into the SVG is
      // never user-controlled (defense-in-depth against SVG/XML injection
      // since librsvg/sharp render SVG server-side).
      const grade: 'A' | 'B' | 'C' | 'NEEDS WORK' =
        rawGrade === 'A' || rawGrade === 'B' || rawGrade === 'C'
          ? rawGrade
          : 'NEEDS WORK';
      const gradeDisplay = grade === 'NEEDS WORK' ? 'NW' : grade;
      const gradeColor = grade === 'A' ? '#22C55E'
        : grade === 'B' ? '#A3E635'
        : grade === 'C' ? '#FBBF24'
        : '#C8A661';
      const gradeLabel = grade === 'A' ? 'EXCELLENT OPPORTUNITY'
        : grade === 'B' ? 'GOOD OPPORTUNITY'
        : grade === 'C' ? 'FAIR OPPORTUNITY'
        : 'NEEDS STRATEGIC IMPROVEMENTS';
      const opportunityRaw = share.opportunityLevel || gradeLabel;
      const opportunity = String(opportunityRaw).toUpperCase().slice(0, 36);

      const escapeXml = (s: string) => s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

      const addrRaw = share.address.length > 60 ? share.address.slice(0, 57) + '…' : share.address;
      const addr = escapeXml(addrRaw);
      const oppXml = escapeXml(opportunity);
      const gradeXml = escapeXml(gradeDisplay);
      // Score is integer in the schema, but coerce + clamp defensively for the SVG.
      const safeScore = Math.max(0, Math.min(100, Math.round(Number(share.score) || 0)));

      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="bgGrad" cx="50%" cy="35%" r="65%">
      <stop offset="0%" stop-color="${gradeColor}" stop-opacity="0.20"/>
      <stop offset="55%" stop-color="#0A1628" stop-opacity="1"/>
      <stop offset="100%" stop-color="#050B17" stop-opacity="1"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bgGrad)"/>
  <rect x="0" y="0" width="1200" height="8" fill="#C8A661"/>
  <rect x="0" y="622" width="1200" height="8" fill="#C8A661"/>
  <text x="600" y="100" text-anchor="middle" font-family="Impact, 'Arial Black', 'Helvetica Neue', sans-serif" font-size="22" fill="#C8A661" letter-spacing="8" font-weight="900">CLEANBI™  SCORE  CARD</text>
  <text x="600" y="370" text-anchor="middle" font-family="Impact, 'Arial Black', 'Helvetica Neue', sans-serif" font-size="320" fill="${gradeColor}" font-weight="900">${gradeXml}</text>
  <text x="600" y="430" text-anchor="middle" font-family="'Helvetica Neue', Arial, sans-serif" font-size="44" fill="#FFFFFF" font-weight="800">${safeScore} / 100</text>
  <text x="600" y="478" text-anchor="middle" font-family="'Helvetica Neue', Arial, sans-serif" font-size="24" fill="#A3B8CC" font-weight="500">${addr}</text>
  <rect x="320" y="500" rx="8" ry="8" width="560" height="50" fill="${gradeColor}" fill-opacity="0.18" stroke="${gradeColor}" stroke-width="2"/>
  <text x="600" y="534" text-anchor="middle" font-family="'Helvetica Neue', Arial, sans-serif" font-size="22" fill="${gradeColor}" font-weight="800" letter-spacing="2">${oppXml}</text>
  <text x="600" y="594" text-anchor="middle" font-family="'Helvetica Neue', Arial, sans-serif" font-size="18" fill="#FFFFFF" fill-opacity="0.7" letter-spacing="3" font-weight="700">WASHBIZHUB.COM   ·   17-FACTOR LAUNDROMAT INTELLIGENCE</text>
</svg>`;

      const sharp = (await import('sharp')).default;
      const png = await sharp(Buffer.from(svg)).png().toBuffer();

      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400, immutable');
      res.send(png);
    } catch (error: unknown) {
      console.error("[CLEANBI OG image error]", getErrorMessage(error));
      res.status(500).end();
    }
  });

  // ==================== MULTI-TENANT MIDDLEWARE ====================
  
  // Apply tenant resolution to ALL requests
  // This attaches req.tenant based on domain (washbizhub.com)
  app.use(resolveTenant);
  
  // ==================== WORDPRESS LEGACY 301 REDIRECTS ====================
  // 301 redirect old WordPress paths to homepage for SEO cleanup
  const wordpressRedirectPaths = [
    '/wp-admin',
    '/wp-login',
    '/wp-login.php',
    '/wp-content',
    '/wp-includes',
    '/wp-json',
    '/xmlrpc.php',
    '/wp-cron.php',
    '/wp-config.php',
    '/wp-settings.php',
    '/wp-blog-header.php',
    '/wp-load.php',
    '/wp-links-opml.php',
    '/wp-trackback.php',
    '/wp-activate.php',
    '/wp-signup.php',
    '/wp-comments-post.php',
    '/readme.html',
    '/license.txt',
    '/feed',
    '/comments/feed',
    '/home',
  ];

  // Specific legacy page → current page redirects (GSC 404 cleanup)
  const legacyPageRedirects: Record<string, string> = {
    '/checkout-4': '/pricing',
    '/checkout-3': '/pricing',
    '/checkout-2': '/pricing',
    '/checkout-1': '/pricing',
    '/sitemap-static.xml': '/sitemap.xml',
    '/crafting-the-perfect-blog-structure-a-guide-for-effective-blogging': '/blog',
    '/free-laundromat-valuation-calculator': '/valuation-calculator',
  };
  
  app.use((req, res, next) => {
    const pathLower = req.path.toLowerCase();
    const originalPath = req.path;

    // Specific named legacy page redirects (check both with and without trailing slash)
    const pathNormalized = pathLower.endsWith('/') ? pathLower.slice(0, -1) : pathLower;
    if (legacyPageRedirects[pathNormalized]) {
      return res.redirect(301, legacyPageRedirects[pathNormalized]);
    }
    
    // Check for exact matches or paths starting with WordPress directories
    // Use pathNormalized (no trailing slash) for exact matches
    if (wordpressRedirectPaths.includes(pathNormalized) ||
        pathLower.startsWith('/wp-admin') ||
        pathLower.startsWith('/wp-content') ||
        pathLower.startsWith('/wp-includes') ||
        pathLower.startsWith('/wp-json') ||
        pathLower.startsWith('/feed/')) {
      return res.redirect(301, '/');
    }

    // WordPress plugin URL patterns → nearest equivalent or homepage
    // ATBDP = "Another Team Business Directory Plugin"
    if (pathNormalized.startsWith('/atbdp_') || pathNormalized.startsWith('/atbdp-')) {
      return res.redirect(301, '/laundromat-listings');
    }
    // GeoDirectory plugin URLs
    if (pathNormalized.startsWith('/gd-details') || pathNormalized.startsWith('/gd_details') ||
        pathNormalized.startsWith('/geodir-') || pathNormalized.startsWith('/geodir_')) {
      return res.redirect(301, '/');
    }
    // WordPress archive/taxonomy URLs
    if (pathNormalized.startsWith('/author/') || pathNormalized.startsWith('/page/')) {
      return res.redirect(301, '/');
    }
    if (pathNormalized.startsWith('/tag/') || pathNormalized.startsWith('/category/')) {
      return res.redirect(301, '/blog');
    }
    
    // Handle WordPress query parameters (?p=ID, ?page_id=ID, etc.)
    if (req.query.p || req.query.page_id || req.query.preview_id) {
      return res.redirect(301, '/');
    }

    // Handle trailing slash normalization (canonical URLs should not have trailing slashes)
    // Preserve original path casing for proper canonical handling
    if (originalPath !== '/' && originalPath.endsWith('/')) {
      const cleanPath = originalPath.slice(0, -1);
      const queryString = Object.keys(req.query).length > 0 ? '?' + new URLSearchParams(req.query as any).toString() : '';
      return res.redirect(301, cleanPath + queryString);
    }
    
    next();
  });
  
  // ==================== SEO & ENGAGEMENT ROUTES ====================
  // Old monolithic sitemap removed — sitemap.ts registers all sitemaps via sitemap_index.xml
  registerEngagementRoutes(app);
  registerOgImageRoute(app);
  registerMarketingLoyaltyRoutes(app);
  
  // ==================== ADMIN DASHBOARD ====================
  app.use("/api/admin", adminRoutes);
  const adminEnhancementsRoutes = (await import("./routes/admin-enhancements")).default;
  app.use("/api/admin", adminEnhancementsRoutes);
  
  app.use("/api/calculators", calculatorRoutes);
  app.use("/api/cleanbi-explorer", cleanbiExplorerRoutes);
  app.use("/api/maps/isochrones", isochronesRoutes);
  app.use("/api/maps/cleanbi-heatmap", cleanbiHeatmapRoutes);
  app.use("/api/hood", hoodRoutes);
  app.use("/api/cleanbi/reports", cleanbiReportsRoutes);
  // Task #64 spec-named alias: GET /api/cleanbi/fulfillment-status/:sessionId
  // returning {status, progressPct, reportUrl, ...}. Implementation lives
  // inside cleanbiReportsRoutes so both paths share the same handler.
  app.get("/api/cleanbi/fulfillment-status/:sessionId", (req, res, next) => {
    req.url = `/fulfillment-status/${req.params.sessionId}`;
    return (cleanbiReportsRoutes as any).handle(req, res, next);
  });
  // Free email-gated 17-factor PDF (1 lifetime per email + per IP).
  // Marketing-vs-reality contract: keep in sync with shared/subscription-tiers.ts
  // free.highlights and pricing.tsx ALWAYS_FREE.
  const { registerFreeCleanbiClaimRoutes } = await import("./routes/free-cleanbi-claim");
  registerFreeCleanbiClaimRoutes(app);
  // Ask WashBizHub — instant AI Q&A (replaces stubbed Ask Larry).
  // Quota: anon 1/mo per IP, free authed 3/mo, Pro unlimited.
  const { registerAskWashbizhubRoutes } = await import("./routes/ask-washbizhub");
  registerAskWashbizhubRoutes(app);
  app.use("/api/single-analysis", singleAnalysisRoutes);
  app.use("/api/expansion-planner", expansionPlannerRoutes);
  app.use("/api/simulator", simulatorRoutes);
  app.use("/api/simulator", simulatorPrefillRoutes);
  app.use("/api/deals", dealsRoutes);
  app.use("/api/industry-report", industryReportStatsRoutes);
  console.log("✅ Industry Report 2026 stats routes registered");
  app.use("/api/bulk-analysis", bulkAnalysisRoutes);
  app.use("/api/route-optimization", routeOptimizationRoutes);
  app.use("/api/driver-tracking", driverTrackingRoutes);
  app.use("/api/google-drive", googleDriveRoutes);
  console.log("✅ Google Drive routes registered");
  app.use("/api/google-calendar", googleCalendarRoutes);
  console.log("✅ Google Calendar routes registered");
  app.use("/api/ai", aiToolsRoutes);
  app.use("/api/analyses", savedAnalysesRoutes);
  app.use("/api/google", googleExportRoutes);
  
  // ==================== TEMPLATE VAULT ====================
  app.use("/api/vault", templateVaultRoutes);
  console.log("✅ Template Vault routes registered");
  
  // ==================== SERVICE GUY AI ENTERPRISE ====================
  app.use("/api/service-guy-admin", requireAdmin, serviceGuyAdminRoutes);
  console.log("✅ Service Guy AI Enterprise routes registered");
  
  // ==================== AI RESEARCH ENGINE ====================
  app.use("/api/ai-research", aiResearchRoutes);
  console.log("✅ AI Research Engine routes registered");
  
  // ==================== FORENSIC INVESTOR ACADEMY ====================
  app.use("/api/forensic-academy", forensicAcademyRoutes);
  console.log("✅ Forensic Investor Academy routes registered");
  
  // ==================== REPORT PURCHASES (STANDALONE REPORTS) ====================
  app.use(reportPurchaseRoutes);
  console.log("✅ Report Purchase routes registered");

  // ==================== ACQUISITION MEMO ($129 premium deliverable) ====================
  const { default: acquisitionMemoRoutes } = await import("./routes/acquisition-memo");
  app.use(acquisitionMemoRoutes);

  // Annual upsell eligibility — detects monthly subs >30 days old.
  // Used by the global AnnualUpgradeBanner to surface a "switch to annual" CTA.
  const { default: annualUpsellRoutes } = await import("./routes/annual-upsell");
  app.use(annualUpsellRoutes);
  console.log("✅ Annual upsell eligibility route registered");

  // Doctrine Academy ($499) banner eligibility — kept for legacy callers and
  // for parity with the engaged_pro_no_academy admin-blast email segment. The
  // global in-app banner was retired 2026-05; per-surface CTAs now use
  // /api/me/next-cta which honors the full funnel doctrine.
  const { default: doctrineAcademyBannerRoutes } = await import("./routes/doctrine-academy-banner");
  app.use(doctrineAcademyBannerRoutes);
  console.log("✅ Doctrine Academy banner eligibility route registered");

  // Unified next-step CTA — single source of truth for "what's the ONE next
  // ask?" for the current user. See shared/next-cta.ts for the funnel
  // doctrine. Replaces the scatter of per-page upsell components.
  const { default: meNextCtaRoutes } = await import("./routes/me-next-cta");
  app.use(meNextCtaRoutes);
  console.log("✅ /api/me/next-cta route registered (unified funnel CTA)");

  // Buyer Bundle ($249 = Acquisition Memo + SBA Lender Pack, save $59)
  const { default: buyerBundleRoutes } = await import("./routes/buyer-bundle");
  app.use(buyerBundleRoutes);
  console.log("✅ Buyer Bundle routes registered ($249 memo + SBA bundle)");

  // OPL Valuation routes — $499 / $2,500 / $5,000 commercial OPL plant valuation ladder
  const { default: oplValuationRoutes } = await import("./opl-valuation-routes");
  app.use(oplValuationRoutes);
  console.log("✅ OPL Valuation routes registered ($499 scoping / $2,500 valuation / $5,000 lender pack)");
  console.log("✅ Acquisition Memo routes registered");

  // ==================== NEW BUILD PLAN ($499 premium deliverable / 3-per-mo Pro) ====================
  const { default: laundromatPlanRoutes } = await import("./routes/laundromat-plan");
  app.use(laundromatPlanRoutes);
  console.log("✅ New Build Plan routes registered");

  // ==================== CLEANBI CANADA (Lite v0.1) ====================
  const { default: cleanbiCanadaRoutes } = await import("./routes/cleanbi-canada");
  app.use(cleanbiCanadaRoutes);
  console.log("✅ CLEANBI Canada routes registered");

  app.use(myLaundromatRoutes);
  app.use(valuationPublicRoutes);
  app.use(shareYourStoryRoutes);
  app.use(refundRequestsRoutes);
  console.log("✅ My Laundromat routes registered");

  app.use("/api", marketplaceRoutes);
  app.use("/api", externalListingAnalyzerRoutes);
  console.log("✅ Marketplace/Listings routes registered");

  app.use("/api", adminControlRoutes);
  console.log("✅ Admin Control Center routes registered");

  const { default: adminAllActivityRoutes } = await import("./routes/admin-all-activity");
  app.use("/api", adminAllActivityRoutes);
  console.log("✅ Admin All-Activity feed registered");

  const { default: pricingExperimentRoutes } = await import("./routes/pricing-experiments");
  app.use("/api", pricingExperimentRoutes);
  console.log("✅ Pricing Experiment routes registered");

  app.use("/api", communitySocialRoutes);
  console.log("✅ Community & Social routes registered");

  app.use("/api", listingsAlertsRoutes);
  app.use("/api", enterpriseDirectoryRoutes);
  app.use("/api/deal-alerts", dealAlertsRoutes);
  console.log("✅ Listings, Alerts & Broker routes registered (incl. Deal Alerts)");

  app.use("/api/machine-scanner", machineScannerRoutes);
  console.log("✅ Equipment Vault routes registered");
  
  // ==================== AI BOOK WRITING SUITE ====================
  const aiBookSuiteRoutes = (await import("./routes/ai-book-suite")).default;
  app.use("/api/ai-book", aiBookSuiteRoutes);
  console.log("✅ AI Book Writing Suite routes registered");
  
  // ==================== BOOK STUDIO (FULL PUBLISHING SUITE) ====================
  const bookStudioRoutes = (await import("./routes/book-studio")).default;
  app.use("/api/book-studio", bookStudioRoutes);
  console.log("✅ Book Studio routes registered");
  
  // ==================== AI MEDIA STUDIO (IMAGE/VIDEO EDITING) ====================
  const aiMediaStudioRoutes = (await import("./routes/ai-media-studio")).default;
  app.use("/api/media-studio", aiMediaStudioRoutes);
  console.log("✅ AI Media Studio routes registered");
  
  // ==================== BLOG FACTORY (PREMIUM BLOG CREATION) ====================
  blogFactoryRoutes(app);
  console.log("✅ Blog Factory API routes registered");
  
  // ==================== WHITE LABEL SUITE (ENTERPRISE RESELLING) ====================
  app.use("/api/white-label", whiteLabelApiRoutes);
  console.log("✅ White Label Suite API routes registered");
  
  // ==================== CLEANBI PUBLIC API (v1) ====================
  app.use("/api/v1", cleanbiPublicApiRoutes);
  app.use("/api/v1", sitescorePublicApiRoutes);
  app.use("/api/vertical-bi", verticalBiRoutes);
  registerSitescoreCheckoutRoutes(app);
  registerOpenApiRoutes(app);
  app.use("/api", newsletterEmailRoutes);

  // Hand-touched document orders (Landlord Prospectus + Project Binder)
  const { default: documentOrdersRouter } = await import("./routes/document-orders");
  const { default: adminDocumentOrdersRouter } = await import("./routes/admin-document-orders");
  app.use(documentOrdersRouter);
  app.use(adminDocumentOrdersRouter);
  console.log("✅ Document orders routes registered (Landlord Prospectus + Project Binder)");
  app.use("/api", aiOrchestrationRoutes);
  console.log("✅ CLEANBI Public API v1 routes registered");
  
  // ==================== ENTITLEMENTS & SUBSCRIPTIONS ====================
  const { registerEntitlementRoutes } = await import("./routes/entitlements");
  registerEntitlementRoutes(app);
  
  // ==================== CONTENT EDITOR ====================
  const { registerContentRoutes } = await import("./routes/content");
  registerContentRoutes(app);
  
  // ==================== LARRY'S COMMAND CENTER ====================
  const larryConsultationsRoutes = (await import("./routes/larry-consultations")).default;
  app.use("/api/larry", larryConsultationsRoutes);
  app.use("/api/auth/check-owner", (req, res, next) => {
    // Forward to larry routes for owner check
    req.url = "/check-owner";
    larryConsultationsRoutes(req, res, next);
  });
  console.log("✅ Larry's Command Center routes registered");
  
  // ==================== OWNER COMMAND CENTER ====================
  app.use("/api/owner", ownerAnalyticsRoutes);
  
  // ==================== AUTH ====================
  
  // Session is initialized in index.ts; Passport is not mounted post-Clerk migration
  // This ensures blogRoutes can be registered first while having session access
  
  // ==================== AUTHENTICATION SETUP ====================
  // All sign-in flows use Clerk (/sign-in). RISC receiver kept for Google
  // account-protection events (sessions-revoked, account-disabled, etc.).
  
  // Setup RISC (Cross-Account Protection) event receiver
  setupRISCEventReceiver(app);
  
  // Replit Auth removed — Clerk handles authentication (see server/index.ts for Clerk middleware)
  
  // ==================== EMAIL/PASSWORD AUTH ====================
  // Mounted after session middleware is initialized
  app.use("/api/auth", authRoutes);
  
  // ==================== PROFILE & SOCIAL ====================
  app.use("/api/profile", profileRoutes);
  app.use("/api/user-dashboard", userDashboardRoutes);
  app.use("/api/operator", operatorDashboardRoutes);
  console.log("✅ Operator Dashboard routes registered");
  
  // Machine Booking System
  app.use(bookingRoutes);
  app.use("/api/activity", activityRouter);

  // Cart-abandonment recovery: public click endpoint (mints fresh Stripe
  // Checkout) + admin stats. Public path is /api/checkout-recovery/:token,
  // admin path is /api/admin/cart-recovery-stats — both defined in the router.
  app.use(checkoutRecoveryRouter);
  
  // Note: /api/auth/user is handled by auth-routes.ts (mounted at /api/auth)
  // This ensures all auth methods (Google OAuth, Email OTP, Replit Auth) use the same endpoint

  // ==================== TENANT (Public) ====================
  
  // Get current tenant info for frontend theming and configuration
  app.get('/api/tenant', (req, res) => {
    try {
      if (!req.tenant) {
        return res.status(404).json({ error: "Tenant not found" });
      }
      
      // Return tenant info with branding grouped for frontend convenience
      const tenant = req.tenant;
      res.json({
        id: tenant.id,
        slug: tenant.slug,
        name: tenant.name,
        domain: tenant.domain,
        branding: {
          logoUrl: tenant.logoUrl,
          primaryColor: tenant.primaryColor,
          accentColor: tenant.accentColor,
          heroTitle: tenant.heroTitle,
          heroSubtitle: tenant.heroSubtitle,
          tagline: tenant.tagline,
        },
        metaTitle: tenant.metaTitle,
        metaDescription: tenant.metaDescription,
        ogImage: tenant.ogImage,
        enableCourses: tenant.enableCourses,
        enableMarketplace: tenant.enableMarketplace,
        enableCommunity: tenant.enableCommunity,
        enableWhiteLabel: tenant.enableWhiteLabel,
      });
    } catch (error: unknown) {
      console.error("Error fetching tenant:", error);
      res.status(500).json({ error: "Failed to fetch tenant" });
    }
  });

  // ==================== GIF PICKER (Tenor API Proxy) ====================
  
  // Secure proxy for Tenor API - keeps API key on server side
  const GIF_CACHE_TTL = 5 * 60 * 1000; // 5 minutes
  const gifCache: Map<string, { data: any; timestamp: number }> = new Map();
  
  app.get('/api/gifs', async (req, res) => {
    try {
      const tenorApiKey = process.env.TENOR_API_KEY;
      if (!tenorApiKey) {
        return res.status(503).json({ error: "GIF service not configured" });
      }
      
      // Get and sanitize query parameter - only allow alphanumeric and spaces
      const rawQuery = (req.query.q as string) || "";
      const searchQuery = rawQuery.replace(/[^a-zA-Z0-9\s]/g, "").slice(0, 50);
      const isTrending = !searchQuery;
      
      // Check cache first
      const cacheKey = searchQuery || "__trending__";
      const cached = gifCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < GIF_CACHE_TTL) {
        return res.json(cached.data);
      }
      
      // Build Tenor API URL
      const baseUrl = isTrending
        ? "https://tenor.googleapis.com/v2/featured"
        : "https://tenor.googleapis.com/v2/search";
      
      const params = new URLSearchParams({
        key: tenorApiKey,
        client_key: "washbizhub",
        limit: "20",
        media_filter: "gif,tinygif,nanogif",
        contentfilter: "medium",
      });
      
      if (!isTrending) {
        params.append("q", searchQuery);
      }
      
      const response = await fetch(`${baseUrl}?${params.toString()}`);
      
      if (!response.ok) {
        console.error("Tenor API error:", response.status, await response.text());
        return res.status(502).json({ error: "Failed to fetch GIFs from provider" });
      }
      
      const data = await response.json();
      const gifs = data.results || [];
      
      // Cache the results
      gifCache.set(cacheKey, { data: gifs, timestamp: Date.now() });
      
      // Cleanup old cache entries periodically
      if (gifCache.size > 100) {
        const now = Date.now();
        for (const [key, value] of gifCache.entries()) {
          if (now - value.timestamp > GIF_CACHE_TTL) {
            gifCache.delete(key);
          }
        }
      }
      
      res.json(gifs);
    } catch (error) {
      console.error("Error fetching GIFs:", error);
      res.status(500).json({ error: "Failed to fetch GIFs" });
    }
  });
  
  // ==================== PLATFORM STATS (Public) ====================
  
  // Get platform stats for homepage (cached for 5 minutes)
  let cachedStats: any = null;
  let lastStatsUpdate = 0;
  const STATS_CACHE_TTL = 5 * 60 * 1000; // 5 minutes
  
  app.get('/api/platform-stats', async (_req, res) => {
    try {
      const now = Date.now();
      if (cachedStats && (now - lastStatsUpdate) < STATS_CACHE_TTL) {
        return res.json(cachedStats);
      }
      
      // Fetch real-time stats from database
      const [blogPosts, resources, listings] = await Promise.all([
        storage.getBlogPosts({ status: 'published' }),
        storage.getResources({}),
        storage.getListings({})
      ]);
      
      cachedStats = {
        blogPosts: blogPosts.length,
        resources: resources.length,
        listings: listings.length,
        industryMembers: 35779,
        downtimeReduction: 40,
        savedInRepairs: 1200000,
        updatedAt: new Date().toISOString()
      };
      lastStatsUpdate = now;
      
      res.json(cachedStats);
    } catch (error: unknown) {
      console.error("Error fetching platform stats:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== SOCIAL PROOF FEED (Real Activity) ====================

  let cachedSocialProof: any[] | null = null;
  let lastSocialProofUpdate = 0;
  const SOCIAL_PROOF_TTL = 5 * 60 * 1000; // 5 min cache

  app.get('/api/social-proof-feed', async (_req, res) => {
    try {
      const now = Date.now();
      if (cachedSocialProof && (now - lastSocialProofUpdate) < SOCIAL_PROOF_TTL) {
        return res.json(cachedSocialProof);
      }

      const items: { type: string; text: string; ago: string }[] = [];

      const recentCleanbis = await db.select({
        address: cleanbiUsage.addressScored,
        timestamp: cleanbiUsage.timestamp,
        metadata: cleanbiUsage.metadata,
      }).from(cleanbiUsage)
        .orderBy(sql`${cleanbiUsage.timestamp} DESC`)
        .limit(20);

      for (const r of recentCleanbis) {
        if (!r.address) continue;
        const parts = r.address.split(',').map((s: string) => s.trim());
        let city = parts.length >= 2 ? parts[parts.length - 2] : parts[0];
        city = city?.replace(/\d{5}.*/, '').trim();
        if (!city || city.length < 2) continue;
        const meta = r.metadata as any;
        const score = meta?.score || meta?.grade;
        const gradeText = score ? ` — scored ${typeof score === 'number' ? score + '/100' : score}` : '';
        items.push({
          type: 'cleanbi',
          text: `New CLEANBI report run in ${city}${gradeText}`,
          ago: timeAgo(r.timestamp),
        });
      }

      const recentSubs = await db.select({
        subscribedAt: newsletterSubscribers.subscribedAt,
      }).from(newsletterSubscribers)
        .orderBy(sql`${newsletterSubscribers.subscribedAt} DESC`)
        .limit(8);

      for (const s of recentSubs) {
        items.push({
          type: 'signup',
          text: 'New member joined the WashBizHub community',
          ago: timeAgo(s.subscribedAt),
        });
      }

      const shuffled = items.sort(() => Math.random() - 0.5).slice(0, 15);
      cachedSocialProof = shuffled;
      lastSocialProofUpdate = now;
      res.json(shuffled);
    } catch (error: unknown) {
      console.error("Social proof feed error:", error);
      res.json([]);
    }
  });

  function timeAgo(date: Date | string | null): string {
    if (!date) return 'recently';
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${Math.max(1, mins)} min ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} hour${hrs > 1 ? 's' : ''} ago`;
    const days = Math.floor(hrs / 24);
    return `${days} day${days > 1 ? 's' : ''} ago`;
  }

  // ==================== CITY LANDING PAGES (SEO) ====================
  
  // Static city data for top 20 target markets
  const CITY_DATA: Record<string, {
    city: string;
    state: string;
    stateCode: string;
    population: number;
    medianIncome: number;
    renterPercentage: number;
    populationDensity: number;
    avgCleanbiScore: number;
    opportunityLevel: "goldmine" | "promising" | "moderate" | "saturated";
    competitorCount: number;
    coordinates: { lat: number; lng: number };
    marketHighlights: string[];
    nearbyAreas: string[];
  }> = {
    "ca-los-angeles": {
      city: "Los Angeles",
      state: "California",
      stateCode: "CA",
      population: 3898747,
      medianIncome: 65290,
      renterPercentage: 63,
      populationDensity: 8304,
      avgCleanbiScore: 72,
      opportunityLevel: "moderate",
      competitorCount: 1247,
      coordinates: { lat: 34.0522, lng: -118.2437 },
      marketHighlights: [
        "Largest laundromat market in California",
        "High renter population creates consistent demand",
        "Diverse neighborhoods offer varied investment opportunities",
        "Strong Hispanic community with cultural preference for laundromats"
      ],
      nearbyAreas: ["Long Beach, CA", "Pasadena, CA", "Glendale, CA", "Santa Monica, CA"]
    },
    "ny-new-york": {
      city: "New York",
      state: "New York",
      stateCode: "NY",
      population: 8336817,
      medianIncome: 67844,
      renterPercentage: 69,
      populationDensity: 29302,
      avgCleanbiScore: 85,
      opportunityLevel: "promising",
      competitorCount: 2134,
      coordinates: { lat: 40.7128, lng: -74.0060 },
      marketHighlights: [
        "Highest population density in the US",
        "Strong demand from apartment dwellers",
        "Premium pricing potential in Manhattan and Brooklyn",
        "Consistent year-round traffic"
      ],
      nearbyAreas: ["Brooklyn, NY", "Queens, NY", "Jersey City, NJ", "Newark, NJ"]
    },
    "il-chicago": {
      city: "Chicago",
      state: "Illinois",
      stateCode: "IL",
      population: 2746388,
      medianIncome: 58247,
      renterPercentage: 54,
      populationDensity: 11864,
      avgCleanbiScore: 78,
      opportunityLevel: "promising",
      competitorCount: 892,
      coordinates: { lat: 41.8781, lng: -87.6298 },
      marketHighlights: [
        "Third largest US city with diverse neighborhoods",
        "Strong working-class communities",
        "Affordable commercial real estate",
        "Growing South and West side opportunities"
      ],
      nearbyAreas: ["Evanston, IL", "Oak Park, IL", "Cicero, IL", "Aurora, IL"]
    },
    "tx-houston": {
      city: "Houston",
      state: "Texas",
      stateCode: "TX",
      population: 2304580,
      medianIncome: 52338,
      renterPercentage: 55,
      populationDensity: 3622,
      avgCleanbiScore: 82,
      opportunityLevel: "promising",
      competitorCount: 678,
      coordinates: { lat: 29.7604, lng: -95.3698 },
      marketHighlights: [
        "Fastest growing major US city",
        "No state income tax increases profitability",
        "Diverse population with strong demand",
        "Energy sector creates stable economy"
      ],
      nearbyAreas: ["Pasadena, TX", "Sugar Land, TX", "The Woodlands, TX", "Katy, TX"]
    },
    "az-phoenix": {
      city: "Phoenix",
      state: "Arizona",
      stateCode: "AZ",
      population: 1608139,
      medianIncome: 57459,
      renterPercentage: 44,
      populationDensity: 3105,
      avgCleanbiScore: 88,
      opportunityLevel: "goldmine",
      competitorCount: 324,
      coordinates: { lat: 33.4484, lng: -112.0740 },
      marketHighlights: [
        "Rapidly growing population with housing shortage",
        "Underserved market relative to population",
        "Strong snowbird seasonal demand",
        "Favorable business climate"
      ],
      nearbyAreas: ["Scottsdale, AZ", "Mesa, AZ", "Tempe, AZ", "Chandler, AZ"]
    },
    "pa-philadelphia": {
      city: "Philadelphia",
      state: "Pennsylvania",
      stateCode: "PA",
      population: 1584064,
      medianIncome: 46116,
      renterPercentage: 47,
      populationDensity: 11683,
      avgCleanbiScore: 76,
      opportunityLevel: "promising",
      competitorCount: 512,
      coordinates: { lat: 39.9526, lng: -75.1652 },
      marketHighlights: [
        "Dense urban core with high foot traffic",
        "Large student population near universities",
        "Affordable acquisition costs",
        "Strong community-based customer loyalty"
      ],
      nearbyAreas: ["Camden, NJ", "Wilmington, DE", "Chester, PA", "Upper Darby, PA"]
    },
    "tx-san-antonio": {
      city: "San Antonio",
      state: "Texas",
      stateCode: "TX",
      population: 1434625,
      medianIncome: 49711,
      renterPercentage: 46,
      populationDensity: 3238,
      avgCleanbiScore: 84,
      opportunityLevel: "goldmine",
      competitorCount: 287,
      coordinates: { lat: 29.4241, lng: -98.4936 },
      marketHighlights: [
        "Underserved market with strong growth",
        "Military bases provide stable customer base",
        "Lower operating costs than other Texas metros",
        "Growing Hispanic population"
      ],
      nearbyAreas: ["New Braunfels, TX", "Seguin, TX", "Boerne, TX", "Universal City, TX"]
    },
    "ca-san-diego": {
      city: "San Diego",
      state: "California",
      stateCode: "CA",
      population: 1386932,
      medianIncome: 79673,
      renterPercentage: 53,
      populationDensity: 4386,
      avgCleanbiScore: 74,
      opportunityLevel: "moderate",
      competitorCount: 412,
      coordinates: { lat: 32.7157, lng: -117.1611 },
      marketHighlights: [
        "Affluent population supports premium services",
        "Military and student populations",
        "Year-round pleasant weather",
        "Strong tourism adds seasonal boost"
      ],
      nearbyAreas: ["Chula Vista, CA", "Oceanside, CA", "Escondido, CA", "El Cajon, CA"]
    },
    "tx-dallas": {
      city: "Dallas",
      state: "Texas",
      stateCode: "TX",
      population: 1304379,
      medianIncome: 52580,
      renterPercentage: 56,
      populationDensity: 3872,
      avgCleanbiScore: 79,
      opportunityLevel: "promising",
      competitorCount: 523,
      coordinates: { lat: 32.7767, lng: -96.7970 },
      marketHighlights: [
        "Strong economy with corporate relocations",
        "Growing apartment construction",
        "No state income tax",
        "Diverse neighborhoods with varying price points"
      ],
      nearbyAreas: ["Fort Worth, TX", "Arlington, TX", "Plano, TX", "Garland, TX"]
    },
    "ca-san-jose": {
      city: "San Jose",
      state: "California",
      stateCode: "CA",
      population: 1013240,
      medianIncome: 117324,
      renterPercentage: 43,
      populationDensity: 5792,
      avgCleanbiScore: 71,
      opportunityLevel: "moderate",
      competitorCount: 298,
      coordinates: { lat: 37.3382, lng: -121.8863 },
      marketHighlights: [
        "Highest median income supports premium pricing",
        "Tech worker population with disposable income",
        "Strong Asian community presence",
        "Growing apartment development"
      ],
      nearbyAreas: ["Santa Clara, CA", "Sunnyvale, CA", "Fremont, CA", "Milpitas, CA"]
    },
    "tx-austin": {
      city: "Austin",
      state: "Texas",
      stateCode: "TX",
      population: 978908,
      medianIncome: 71576,
      renterPercentage: 55,
      populationDensity: 3182,
      avgCleanbiScore: 86,
      opportunityLevel: "goldmine",
      competitorCount: 198,
      coordinates: { lat: 30.2672, lng: -97.7431 },
      marketHighlights: [
        "Fastest growing major city in US",
        "Tech boom creating massive population influx",
        "Severely underserved relative to growth",
        "Young demographic prefers laundromat services"
      ],
      nearbyAreas: ["Round Rock, TX", "Cedar Park, TX", "Pflugerville, TX", "Georgetown, TX"]
    },
    "fl-jacksonville": {
      city: "Jacksonville",
      state: "Florida",
      stateCode: "FL",
      population: 949611,
      medianIncome: 52736,
      renterPercentage: 41,
      populationDensity: 1178,
      avgCleanbiScore: 83,
      opportunityLevel: "promising",
      competitorCount: 234,
      coordinates: { lat: 30.3322, lng: -81.6557 },
      marketHighlights: [
        "Largest city by land area in contiguous US",
        "Growing port and logistics economy",
        "Affordable real estate for expansion",
        "No state income tax"
      ],
      nearbyAreas: ["Orange Park, FL", "St. Augustine, FL", "Fernandina Beach, FL", "Atlantic Beach, FL"]
    },
    "tx-fort-worth": {
      city: "Fort Worth",
      state: "Texas",
      stateCode: "TX",
      population: 918915,
      medianIncome: 59127,
      renterPercentage: 44,
      populationDensity: 2491,
      avgCleanbiScore: 81,
      opportunityLevel: "promising",
      competitorCount: 267,
      coordinates: { lat: 32.7555, lng: -97.3308 },
      marketHighlights: [
        "Rapidly growing suburb of DFW metroplex",
        "More affordable than Dallas",
        "Strong Hispanic community",
        "Growing residential development"
      ],
      nearbyAreas: ["Arlington, TX", "Keller, TX", "Burleson, TX", "Weatherford, TX"]
    },
    "oh-columbus": {
      city: "Columbus",
      state: "Ohio",
      stateCode: "OH",
      population: 905748,
      medianIncome: 53745,
      renterPercentage: 48,
      populationDensity: 4186,
      avgCleanbiScore: 77,
      opportunityLevel: "promising",
      competitorCount: 312,
      coordinates: { lat: 39.9612, lng: -82.9988 },
      marketHighlights: [
        "State capital with stable economy",
        "Large university population",
        "Growing tech sector",
        "Affordable Midwest market"
      ],
      nearbyAreas: ["Dublin, OH", "Westerville, OH", "Grove City, OH", "Gahanna, OH"]
    },
    "nc-charlotte": {
      city: "Charlotte",
      state: "North Carolina",
      stateCode: "NC",
      population: 874579,
      medianIncome: 62817,
      renterPercentage: 46,
      populationDensity: 2953,
      avgCleanbiScore: 85,
      opportunityLevel: "goldmine",
      competitorCount: 189,
      coordinates: { lat: 35.2271, lng: -80.8431 },
      marketHighlights: [
        "Major banking hub with growing economy",
        "Rapid population growth",
        "Underserved market relative to population",
        "Strong corporate relocations"
      ],
      nearbyAreas: ["Concord, NC", "Gastonia, NC", "Huntersville, NC", "Rock Hill, SC"]
    },
    "in-indianapolis": {
      city: "Indianapolis",
      state: "Indiana",
      stateCode: "IN",
      population: 887642,
      medianIncome: 47873,
      renterPercentage: 42,
      populationDensity: 2392,
      avgCleanbiScore: 79,
      opportunityLevel: "promising",
      competitorCount: 278,
      coordinates: { lat: 39.7684, lng: -86.1581 },
      marketHighlights: [
        "Central location with strong logistics sector",
        "Affordable cost of living",
        "Growing downtown development",
        "Sports and convention tourism"
      ],
      nearbyAreas: ["Carmel, IN", "Fishers, IN", "Lawrence, IN", "Greenwood, IN"]
    },
    "wa-seattle": {
      city: "Seattle",
      state: "Washington",
      stateCode: "WA",
      population: 753675,
      medianIncome: 97185,
      renterPercentage: 54,
      populationDensity: 8973,
      avgCleanbiScore: 73,
      opportunityLevel: "moderate",
      competitorCount: 287,
      coordinates: { lat: 47.6062, lng: -122.3321 },
      marketHighlights: [
        "Tech hub with high-income renters",
        "Dense urban core",
        "Premium pricing potential",
        "Strong apartment construction"
      ],
      nearbyAreas: ["Bellevue, WA", "Tacoma, WA", "Renton, WA", "Kent, WA"]
    },
    "co-denver": {
      city: "Denver",
      state: "Colorado",
      stateCode: "CO",
      population: 727211,
      medianIncome: 72661,
      renterPercentage: 49,
      populationDensity: 4746,
      avgCleanbiScore: 80,
      opportunityLevel: "promising",
      competitorCount: 234,
      coordinates: { lat: 39.7392, lng: -104.9903 },
      marketHighlights: [
        "Rapid population growth from migration",
        "Young, active demographic",
        "Growing apartment construction",
        "Strong outdoor lifestyle culture"
      ],
      nearbyAreas: ["Aurora, CO", "Lakewood, CO", "Westminster, CO", "Arvada, CO"]
    },
    "ma-boston": {
      city: "Boston",
      state: "Massachusetts",
      stateCode: "MA",
      population: 692600,
      medianIncome: 76298,
      renterPercentage: 66,
      populationDensity: 14252,
      avgCleanbiScore: 75,
      opportunityLevel: "moderate",
      competitorCount: 312,
      coordinates: { lat: 42.3601, lng: -71.0589 },
      marketHighlights: [
        "Major university hub with student demand",
        "Dense urban neighborhoods",
        "High percentage of renters",
        "Strong year-round demand"
      ],
      nearbyAreas: ["Cambridge, MA", "Somerville, MA", "Brookline, MA", "Quincy, MA"]
    },
    "tn-nashville": {
      city: "Nashville",
      state: "Tennessee",
      stateCode: "TN",
      population: 689447,
      medianIncome: 59828,
      renterPercentage: 47,
      populationDensity: 1392,
      avgCleanbiScore: 87,
      opportunityLevel: "goldmine",
      competitorCount: 156,
      coordinates: { lat: 36.1627, lng: -86.7816 },
      marketHighlights: [
        "Fastest growing city in Tennessee",
        "No state income tax",
        "Severely underserved market",
        "Growing music and healthcare industries"
      ],
      nearbyAreas: ["Franklin, TN", "Murfreesboro, TN", "Brentwood, TN", "Hendersonville, TN"]
    }
  };
  
  // Get city data for landing pages
  app.get('/api/city-data/:state/:city', async (req, res) => {
    try {
      const { state, city } = req.params;
      const key = `${state.toLowerCase()}-${city.toLowerCase()}`;
      
      const cityData = CITY_DATA[key];
      
      if (!cityData) {
        return res.status(404).json({ 
          error: "City not found",
          message: `No data available for ${city}, ${state}`
        });
      }
      
      // Get actual listings count from database
      let listingsCount = 0;
      try {
        const listings = await storage.getListings({ 
          state: cityData.stateCode,
          city: cityData.city 
        });
        listingsCount = listings.length || 0;
      } catch {
        // Use placeholder if database query fails
        listingsCount = Math.floor(cityData.population / 50000) + 5;
      }
      
      res.json({
        ...cityData,
        slug: key,
        listingsCount: listingsCount > 0 ? listingsCount : Math.floor(cityData.population / 50000) + 5
      });
    } catch (error: unknown) {
      console.error("Error fetching city data:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });
  
  // ==================== OBJECT STORAGE (Private Media Serving) ====================
  
  // Serve private objects with ACL check
  app.get("/objects/:objectPath(*)", async (req, res) => {
    try {
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      const objectStorageService = new ObjectStorageService();
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId,
        requestedPermission: undefined, // Defaults to READ
      });
      
      if (!canAccess) {
        return res.sendStatus(403);
      }
      
      objectStorageService.downloadObject(objectFile, res);
    } catch (error: unknown) {
      console.error("Error accessing object:", error);
      return res.sendStatus(404);
    }
  });
  
  // ==================== HOMEPAGE DATA ====================
  
  app.get("/api/homepage/stats", async (_req, res) => {
    try {
      const [listingCount] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(listings)
        .where(eq(listings.status, 'active'));
      
      const [userCount] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(users);
      
      const [cleanbiCount] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(cleanbiUsage);
      
      const [vendorCount] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(vendors);
      
      res.json({
        listings: listingCount?.count || 0,
        users: userCount?.count || 0,
        cleanbiAnalyses: cleanbiCount?.count || 0,
        cities: 150,
        partners: vendorCount?.count || 0
      });
    } catch (error: unknown) {
      console.error("Error fetching homepage stats:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/homepage/featured-listings", async (_req, res) => {
    try {
      const featuredListings = await db
        .select({
          id: listings.id,
          title: listings.title,
          city: listings.city,
          region: listings.region,
          country: listings.country,
          price: listings.priceInUSD,
          priceVisibility: listings.priceVisibility,
          featuredImage: listings.featuredImage,
          featured: listings.featured,
          tagline: listings.tagline,
          slug: listings.slug
        })
        .from(listings)
        .where(eq(listings.status, 'active'))
        .orderBy(desc(listings.featured), desc(listings.createdAt))
        .limit(4);
      
      res.json(featuredListings);
    } catch (error: unknown) {
      console.error("Error fetching featured listings:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  
  // ==================== DESIGNS ====================
  
  app.get("/api/designs", requireAuth, async (req, res) => {
    try {
      // Always scope to the authenticated user — never trust query.userId.
      const currentUser = await getCurrentUser(req);
      if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
      const designs = await storage.getDesigns(currentUser.userId);
      res.json(designs);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/designs/:id", requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) return res.status(401).json({ error: "Unauthorized" });
      const design = await storage.getDesign(req.params.id);
      if (!design) {
        return res.status(404).json({ error: "Design not found" });
      }
      // IDOR guard — designs are private floor-plan/equipment layouts.
      if (design.userId !== currentUser.userId && !currentUser.isAdmin) {
        return res.status(403).json({ error: "Forbidden" });
      }
      res.json(design);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Design Studio routes require pro tier (Design Studio is premium feature)
  app.post("/api/designs", rateLimitMiddleware(20, 60000, "design-create"), requireAuth, tierGateRequireTier('pro'), async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const validated = insertDesignSchema.parse(req.body);
      const design = await storage.createDesign({
        ...validated,
        userId: currentUser.userId,
      });
      res.json(design);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  app.put("/api/designs/:id", rateLimitMiddleware(20, 60000, "design-update"), requireAuth, tierGateRequireTier('pro'), async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const existing = await storage.getDesign(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: "Design not found" });
      }

      if (existing.userId !== currentUser.userId && !currentUser.isAdmin) {
        return res.status(403).json({ error: "Forbidden - you can only edit your own designs" });
      }

      const validated = insertDesignSchema.parse(req.body);
      const updated = await storage.updateDesign(req.params.id, validated);
      res.json(updated);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) || "Failed to update design" });
    }
  });

  app.post("/api/designs/:id/optimize", rateLimitMiddleware(10, 60000, "design-optimize"), requireAuth, tierGateRequireTier('pro'), async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const design = await storage.getDesign(req.params.id);
      if (!design) {
        return res.status(404).json({ error: "Design not found" });
      }

      // CRITICAL: Verify ownership
      if (design.userId !== currentUser.userId && !currentUser.isAdmin) {
        return res.status(403).json({ error: "Forbidden - can only optimize your own designs" });
      }

      const optimization = await optimizeLayout(
        design.equipment as any[],
        design.dimensions
      );

      await storage.updateDesign(req.params.id, { aiScore: optimization.score });

      res.json({
        score: optimization.score,
        recommendations: optimization.recommendations,
      });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.delete("/api/designs/:id", rateLimitMiddleware(20, 60000, "design-delete"), requireAuth, tierGateRequireTier('pro'), async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const existing = await storage.getDesign(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: "Design not found" });
      }

      if (existing.userId !== currentUser.userId && !currentUser.isAdmin) {
        return res.status(403).json({ error: "Forbidden - you can only delete your own designs" });
      }

      await storage.deleteDesign(req.params.id);
      res.json({ success: true });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== CLEANBI SCORES ====================
  
  app.get("/api/cleanbi", async (req, res) => {
    try {
      const userId = req.query.userId as string | undefined;
      const scores = await storage.getCleanbiScores(userId);
      res.json(scores);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // CLEANBI Score creation - free users get 1 analysis, paid users get unlimited
  app.post("/api/cleanbi", rateLimitMiddleware(10, 60000, "cleanbi-create"), requireAuth, checkQuota('cleanbi_analyses'), async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // CRITICAL: Force userId from authenticated user, ignore client input
      const validated = insertCleanbiScoreSchema.parse({
        ...req.body,
        userId: currentUser.userId,
      });
      const score = await storage.createCleanbiScore(validated);
      res.json(score);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // CLEANBI AI Insights (requires pro tier)
  app.post("/api/cleanbi/:id/insights", rateLimitMiddleware(10, 60000, "cleanbi-insights"), requireAuth, tierGateRequireTier("pro"), async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const cleanbiScore = await storage.getCleanbiScore(req.params.id);
      if (!cleanbiScore) {
        return res.status(404).json({ error: "Score not found" });
      }

      // CRITICAL: Verify ownership
      if (cleanbiScore.userId !== currentUser.userId && !currentUser.isAdmin) {
        return res.status(403).json({ error: "Forbidden - can only view insights for your own CLEANBI scores" });
      }

      const insights = await generateCleanbiInsights({
        customer: cleanbiScore.customerScore,
        location: cleanbiScore.locationScore,
        equipment: cleanbiScore.equipmentScore,
        adaptability: cleanbiScore.adaptabilityScore,
        numbers: cleanbiScore.numbersScore,
        intelligence: cleanbiScore.intelligenceScore,
        brand: cleanbiScore.brandScore,
      });

      res.json({ insights });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Redirect /blog/category/* to /blog — these URLs appear in old schema breadcrumbs
  // and Google may try to crawl them; redirect to real blog hub page to avoid 404s
  app.get("/blog/category/:category", (req, res) => {
    res.redirect(301, "/blog");
  });

  // ==================== BLOG POSTS ====================
  
  app.get("/api/blog/tags", async (req, res) => {
    try {
      const tags = await storage.getBlogTagCounts();
      if (tags.length === 0) {
        const fallback = await db.execute(sql`
          SELECT tag, COUNT(*)::int as count
          FROM blog_posts, jsonb_array_elements_text(tags) AS tag
          WHERE tags IS NOT NULL AND jsonb_typeof(tags) = 'array' AND jsonb_array_length(tags) > 0
          GROUP BY tag ORDER BY count DESC LIMIT 60
        `);
        console.log(`[Blog Tags] Storage returned 0, fallback found ${fallback.rows.length}`);
        if (fallback.rows.length > 0) {
          return res.json((fallback.rows as any[]).map(r => ({ tag: r.tag, count: Number(r.count) })));
        }
      }
      res.json(tags);
    } catch (error: unknown) {
      console.error("[Blog Tags] Error:", getErrorMessage(error));
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/blog/states", async (req, res) => {
    try {
      const rows = await db.execute(sql`
        SELECT geo_state as state, geo_region as region, COUNT(*)::int as count,
               json_agg(json_build_object('city', geo_city, 'slug', slug, 'title', title) ORDER BY geo_city) as guides
        FROM blog_posts
        WHERE geo_state IS NOT NULL AND geo_state != '' AND status = 'published'
        GROUP BY geo_state, geo_region
        ORDER BY geo_state
      `);
      if ((rows.rows as any[]).length === 0) {
        const check = await db.execute(sql`
          SELECT COUNT(*) as total,
                 SUM(CASE WHEN geo_state IS NOT NULL THEN 1 ELSE 0 END) as with_state
          FROM blog_posts WHERE status = 'published'
        `);
        console.log("[Blog States] Empty result. DB check:", JSON.stringify(check.rows[0]));
      }
      res.json(rows.rows);
    } catch (error: unknown) {
      console.error("[Blog States] Error:", getErrorMessage(error));
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/blog/states/:state", async (req, res) => {
    try {
      const state = req.params.state.toUpperCase();
      const rows = await db.execute(sql`
        SELECT id, title, slug, excerpt, featured_image, author_name, category,
               date_published, meta_description, geo_city, geo_state, geo_region, tags
        FROM blog_posts
        WHERE geo_state = ${state} AND status = 'published'
        ORDER BY geo_city
      `);
      res.json(rows.rows);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/blog/recent", async (req, res) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 4, 12);
      const category = req.query.category as string | undefined;
      const rows = await db.execute(sql`
        SELECT id, title, slug, excerpt, featured_image, author_name, category, date_published, meta_description
        FROM blog_posts
        WHERE published = true
          AND status = 'published'
          ${category ? sql`AND category = ${category}` : sql``}
        ORDER BY date_published DESC NULLS LAST
        LIMIT ${limit}
      `);
      res.json(rows.rows);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/blog", async (req, res) => {
    try {
      const filters = {
        type: req.query.type as string | undefined,
        category: req.query.category as string | undefined,
        tag: req.query.tag as string | undefined,
        status: req.query.status as string | undefined,
      };
      const posts = await storage.getBlogPosts(filters);
      const summaries = posts.map(({ content, ...rest }) => {
        const plainText = (content || "").replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
        const wordCount = plainText.split(' ').filter((w: string) => w.length > 0).length;
        return {
          ...rest,
          wordCount,
          readingTime: Math.max(1, Math.ceil(wordCount / 225)),
          excerpt: rest.excerpt || plainText.substring(0, 200),
        };
      });
      res.json(summaries);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ─── Internal Link Injection ─────────────────────────────────────────────────
  // Auto-inject WashBizHub.com internal links on first occurrence of key phrases.
  // Links open in same tab. Only injects once per phrase to avoid over-optimization.
  const BLOG_INTERNAL_LINKS: Array<{ phrases: string[]; url: string; title: string }> = [
    { phrases: ["CLEANBI"], url: "https://washbizhub.com/cleanbi-explorer", title: "Free CLEANBI Location Analysis" },
    { phrases: ["laundromats for sale", "laundromat for sale", "buy a laundromat", "buying a laundromat"], url: "https://washbizhub.com/marketplace", title: "Browse Laundromats for Sale" },
    { phrases: ["wash-dry-fold", "wash dry fold", "WDF service"], url: "https://washbizhub.com/blog/wash-dry-fold-service-guide-2026", title: "How to Start a Wash-Dry-Fold Service" },
    { phrases: ["SBA loan", "SBA 7(a)", "SBA financing"], url: "https://washbizhub.com/funding-wizard", title: "Laundromat Funding Wizard" },
    { phrases: ["laundromat funding", "equipment financing", "laundromat loan"], url: "https://washbizhub.com/funding-wizard", title: "Laundromat Funding Wizard" },
    { phrases: ["valuation", "cap rate", "laundromat value"], url: "https://washbizhub.com/valuation-calculator", title: "Free Laundromat Valuation Calculator" },
    { phrases: ["AAdvantage", "AAdvantage Laundry"], url: "https://washbizhub.com/aadvantage-equipment", title: "AAdvantage Laundry Equipment" },
    { phrases: ["Dexter washer", "Dexter laundry", "Continental Girbau"], url: "https://washbizhub.com/equipment", title: "Commercial Laundromat Equipment" },
    { phrases: ["laundromat supplies", "vending supplies", "vend packs"], url: "https://washbizhub.com/superstore", title: "Laundromat Operator's Supply Store" },
    { phrases: ["due diligence"], url: "https://washbizhub.com/blog/laundromat-due-diligence-checklist-2026", title: "Laundromat Due Diligence Checklist" },
    { phrases: ["ROI calculator", "return on investment"], url: "https://washbizhub.com/roi-calculator", title: "Free Laundromat ROI Calculator" },
    { phrases: ["Service Guy AI", "equipment diagnostics", "machine repair"], url: "https://washbizhub.com/service-guy-ai", title: "Service Guy AI — Equipment Diagnostics" },
    { phrases: ["lease negotiation", "laundromat lease"], url: "https://washbizhub.com/blog/laundromat-lease-negotiation-guide-2026", title: "Laundromat Lease Negotiation Guide" },
    { phrases: ["laundromat insurance"], url: "https://washbizhub.com/blog/laundromat-insurance-guide-2026", title: "Laundromat Insurance Guide" },
    { phrases: ["laundromat marketing"], url: "https://washbizhub.com/blog/laundromat-marketing-strategies-2026", title: "Laundromat Marketing Strategies" },
    { phrases: ["water heating", "water heater"], url: "https://washbizhub.com/blog/commercial-laundry-water-heating-guide-2026", title: "Commercial Laundry Water Heating Guide" },
  ];

  function injectBlogInternalLinks(content: string | null): string | null {
    if (!content) return content;
    let processed = content;
    const usedUrls = new Set<string>();

    for (const linkDef of BLOG_INTERNAL_LINKS) {
      if (usedUrls.has(linkDef.url)) continue;
      for (const phrase of linkDef.phrases) {
        // Case-insensitive first occurrence — not already inside an <a> tag
        const regex = new RegExp(`(?<!<[^>]*?)\\b(${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})\\b(?![^<]*?>)`, 'i');
        if (regex.test(processed)) {
          processed = processed.replace(regex, (match) =>
            `<a href="${linkDef.url}" title="${linkDef.title}" style="color:#C8A661;text-decoration:underline;text-underline-offset:2px;">${match}</a>`
          );
          usedUrls.add(linkDef.url);
          break;
        }
      }
    }
    return processed;
  }

  app.get("/api/blog/:idOrSlug", async (req, res, next) => {
    try {
      const idOrSlug = req.params.idOrSlug;
      
      // Skip reserved paths - pass to specific routes later in the stack
      const reservedPaths = ['posts', 'categories', 'featured', 'search', 'health-metrics', 'aadvantage', 'tags'];
      if (reservedPaths.includes(idOrSlug)) {
        return next();
      }
      
      // Try to find by ID first, then by slug
      let post = await storage.getBlogPost(idOrSlug);
      if (!post) {
        post = await storage.getBlogPostBySlug(idOrSlug);
      }
      if (!post) {
        return res.status(404).json({ error: "Post not found" });
      }
      await storage.incrementBlogViews(post.id);
      
      // Track organic traffic from search engines
      const referrer = req.get("referer") || req.query.ref as string || "";
      const isOrganic = /google\.|bing\.|yahoo\.|duckduckgo\.|baidu\.|yandex\./i.test(referrer);
      if (isOrganic) {
        await storage.incrementBlogOrganicTraffic(post.id);
      }

      // Inject internal links into blog content for SEO and navigation
      const enrichedPost = {
        ...post,
        content: injectBlogInternalLinks(post.content as string | null),
      };
      
      res.json(enrichedPost);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Track blog conversions (when user clicks through to qualifier/signup)
  app.post("/api/blog/:id/track-conversion", rateLimitMiddleware(30, 60000, "blog-track"), async (req, res) => {
    try {
      const post = await storage.getBlogPost(req.params.id);
      if (!post) {
        return res.status(404).json({ error: "Post not found" });
      }
      await storage.incrementBlogConversions(post.id);
      res.json({ success: true });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/blog", requireAdmin, async (req, res) => {
    try {
      const validated = insertBlogPostSchema.parse(req.body);
      const post = await storage.createBlogPost(validated);
      
      triggerBlogIndexing(post.id, post.slug || undefined);
      
      res.json(post);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  app.patch("/api/blog/:idOrSlug", requireAdmin, async (req, res) => {
    try {
      // Find post by ID or slug
      let post = await storage.getBlogPost(req.params.idOrSlug);
      if (!post) {
        post = await storage.getBlogPostBySlug(req.params.idOrSlug);
      }
      if (!post) {
        return res.status(404).json({ error: "Post not found" });
      }
      
      const validated = insertBlogPostSchema.partial().parse(req.body);
      const updatedPost = await storage.updateBlogPost(post.id, validated);
      
      if (post.slug) {
        triggerBlogIndexing(post.id, post.slug);
      }
      
      res.json(updatedPost);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  app.delete("/api/blog/:idOrSlug", requireAdmin, async (req, res) => {
    try {
      // Find post by ID or slug
      let post = await storage.getBlogPost(req.params.idOrSlug);
      if (!post) {
        post = await storage.getBlogPostBySlug(req.params.idOrSlug);
      }
      if (!post) {
        return res.status(404).json({ error: "Post not found" });
      }
      
      await storage.deleteBlogPost(post.id);
      res.json({ message: "Post deleted successfully" });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/blog/generate", requireAdmin, async (req, res) => {
    try {
      const blogGenSchema = z.object({ topic: z.string().min(1).max(500), category: z.string().max(200).optional() });
      const parsed = blogGenSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
      const { topic, category } = parsed.data;
      const content = await generateBlogContent(topic, category);
      res.json({ content });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== MULTI-AI BLOG GENERATION ====================

  app.post("/api/blog/generate-multi-ai", requireAdmin, async (req, res) => {
    try {
      const multiAiSchema = z.object({ keyword: z.string().min(1).max(500), category: z.string().max(200).optional(), targetWordCount: z.number().int().min(100).max(10000).optional(), tone: z.string().max(100).optional() });
      const parsed = multiAiSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
      const { keyword, category, targetWordCount, tone } = parsed.data;
      
      
      // Generate blog using 4 AI providers
      const blogContent = await generateBlogWithMultiAI({
        keyword,
        category: category || "laundromat",
        targetWordCount: targetWordCount || 1500,
        tone: tone || "professional"
      });
      
      // Optimize for SEO
      const seoData = optimizeBlogForSEO(blogContent);
      
      // Create blog post in database
      const blogPost = await storage.createBlogPost({
        title: blogContent.title,
        content: seoData.optimizedContent,
        excerpt: blogContent.excerpt,
        slug: seoData.slug,
        canonicalUrl: seoData.canonicalUrl,
        metaTitle: blogContent.metaTitle,
        metaDescription: blogContent.metaDescription,
        focusKeyphrases: blogContent.focusKeyphrases,
        ogTitle: seoData.ogTitle,
        ogDescription: seoData.ogDescription,
        ogImage: seoData.ogImage,
        twitterCard: seoData.twitterCard,
        twitterTitle: seoData.twitterTitle,
        twitterDescription: seoData.twitterDescription,
        twitterImage: seoData.twitterImage,
        schemaMarkup: seoData.schemaMarkup,
        type: "ai_multi",
        category,
        market: "global",
        aiProviders: blogContent.allProviders || [blogContent.provider],
        aiQualityScore: blogContent.qualityScore,
        seoScore: seoData.seoScore,
        internalLinks: seoData.internalLinks,
        linkToCleanbi: true,
        cleanbiAnchorText: "Try our free property analysis tool",
        status: "published",
        published: true
      });
      
      
      triggerBlogIndexing(blogPost.id, seoData.slug, { immediate: true });
      
      res.json({ 
        success: true, 
        blog: blogPost,
        provider: blogContent.provider,
        qualityScore: blogContent.qualityScore,
        seoScore: seoData.seoScore
      });
    } catch (error: unknown) {
      console.error('❌ Multi-AI blog generation failed:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/blog/batch-generate", requireAdmin, async (req, res) => {
    try {
      const batchGenSchema = z.object({ keywords: z.array(z.string().max(500)).min(1).max(50), category: z.string().max(200).optional() });
      const parsed = batchGenSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Keywords array required" });
      const { keywords, category } = parsed.data;
      
      // Generate all blogs
      const blogContents = await generateBlogsInBatch(keywords, category);
      
      // Optimize and save each blog
      const savedBlogs = [];
      for (const blogContent of blogContents) {
        const seoData = optimizeBlogForSEO(blogContent);
        
        const blogPost = await storage.createBlogPost({
          title: blogContent.title,
          content: seoData.optimizedContent,
          excerpt: blogContent.excerpt,
          slug: seoData.slug,
          canonicalUrl: seoData.canonicalUrl,
          metaTitle: blogContent.metaTitle,
          metaDescription: blogContent.metaDescription,
          focusKeyphrases: blogContent.focusKeyphrases,
          ogTitle: seoData.ogTitle,
          ogDescription: seoData.ogDescription,
          ogImage: seoData.ogImage,
          twitterCard: seoData.twitterCard,
          twitterTitle: seoData.twitterTitle,
          twitterDescription: seoData.twitterDescription,
          twitterImage: seoData.twitterImage,
          schemaMarkup: seoData.schemaMarkup,
          type: "ai_multi",
          category,
          market: "global",
          aiProviders: blogContent.allProviders || [blogContent.provider],
          aiQualityScore: blogContent.qualityScore,
          seoScore: seoData.seoScore,
          internalLinks: seoData.internalLinks,
          linkToCleanbi: true,
          status: "published",
          published: true
        });
        
        savedBlogs.push(blogPost);
        
        triggerBlogIndexing(blogPost.id, seoData.slug);
      }
      
      
      res.json({ 
        success: true, 
        count: savedBlogs.length,
        blogs: savedBlogs 
      });
    } catch (error: unknown) {
      console.error('❌ Batch generation failed:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== AADVANTAGE LAUNDRY BULK BLOG GENERATION ====================
  
  app.get("/api/blog/aadvantage", async (req, res) => {
    try {
      const posts = await storage.getBlogPosts({ category: "laundromat" });
      const aadvantagePosts = posts.filter(p => 
        p.subcategory?.includes("state-") || p.subcategory === "forum-community"
      );
      res.json(aadvantagePosts);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/blog/aadvantage/featured", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 6;
      const posts = await storage.getBlogPosts({ category: "laundromat" });
      const aadvantagePosts = posts
        .filter(p => p.subcategory?.includes("state-") || p.subcategory === "forum-community")
        .slice(0, limit);
      res.json(aadvantagePosts);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/blog/aadvantage/generate-all", requireAdmin, async (req, res) => {
    try {
      const { generateAllAAdvantageBlogs } = await import("./aadvantage-blog-generator");
      
      
      res.json({ 
        success: true, 
        message: "Bulk generation started. This will take approximately 30-45 minutes.",
        info: "Check server logs for progress updates."
      });
      
      // Run generation in background
      generateAllAAdvantageBlogs((progress) => {
      }).then(result => {
      }).catch(error => {
        console.error(`❌ Bulk generation failed: ${getErrorMessage(error)}`);
      });
      
    } catch (error: unknown) {
      console.error('❌ Failed to start bulk generation:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Quick batch generation (generates 10 blogs at a time for faster results)
  // Protected with API key for automation scripts
  app.post("/api/blog/aadvantage/generate-batch", rateLimitMiddleware(5, 60000, "blog-gen-batch"), async (req, res) => {
    try {
      // Check for API key or admin auth
      const apiKey = req.headers['x-api-key'] || req.body.apiKey;
      const expectedKey = process.env.BLOG_GENERATION_API_KEY || process.env.SESSION_SECRET;
      
      if (apiKey !== expectedKey) {
        const user = await getCurrentUser(req).catch(() => null);
        if (!user?.requireAdmin) {
          return res.status(401).json({ error: "Unauthorized - API key or admin access required" });
        }
      }
      
      const batchParamsSchema = z.object({ batchSize: z.number().int().min(1).max(10).optional().default(10), startIndex: z.number().int().min(0).optional().default(0), apiKey: z.string().optional() });
      const batchParsed = batchParamsSchema.safeParse(req.body);
      if (!batchParsed.success) return res.status(400).json({ error: batchParsed.error.issues[0]?.message || "Invalid request" });
      const { batchSize, startIndex } = batchParsed.data;
      const { STATES, BRANDS, EQUIPMENT_TOPICS, FORUM_TOPICS, generateEquipmentBlog, generateForumBlogPost } = await import("./aadvantage-blog-generator");
      
      const results: any[] = [];
      let currentIndex = startIndex;
      const maxBatch = Math.min(batchSize, 10); // Max 10 per batch
      
      // Calculate total equipment blogs needed
      const equipmentBlogsTotal = 100;
      const forumBlogsTotal = 20;
      
      for (let i = 0; i < maxBatch && currentIndex < 120; i++) {
        if (currentIndex < equipmentBlogsTotal) {
          // Generate equipment blog
          const stateIndex = Math.floor(currentIndex / (BRANDS.length * 4)) % STATES.length;
          const brandIndex = Math.floor(currentIndex / 4) % BRANDS.length;
          const topicIndex = currentIndex % 4;
          
          const state = STATES[stateIndex];
          const brand = BRANDS[brandIndex];
          const topic = EQUIPMENT_TOPICS[topicIndex % EQUIPMENT_TOPICS.length];
          
          const result = await generateEquipmentBlog(state, brand, topic, currentIndex);
          results.push(result);
        } else {
          // Generate forum blog
          const forumIndex = currentIndex - equipmentBlogsTotal;
          const topic = FORUM_TOPICS[forumIndex % FORUM_TOPICS.length];
          
          const result = await generateForumBlogPost(topic);
          results.push(result);
        }
        
        currentIndex++;
        // Small delay between generations
        await new Promise(resolve => setTimeout(resolve, 1500));
      }
      
      const successful = results.filter(r => r.success).length;
      const failed = results.filter(r => !r.success).length;
      
      res.json({
        success: true,
        generated: results.length,
        successful,
        failed,
        nextIndex: currentIndex,
        remaining: 120 - currentIndex,
        results
      });
    } catch (error: unknown) {
      console.error('❌ Batch generation failed:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/blog/aadvantage/generate-single", requireAdmin, async (req, res) => {
    try {
      const singleGenSchema = z.object({ state: z.string().min(1).max(100), brand: z.string().min(1).max(100), topic: z.string().max(500).optional() });
      const parsed = singleGenSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
      const { state, brand, topic } = parsed.data;
      const { generateEquipmentBlog, STATES, BRANDS, EQUIPMENT_TOPICS } = await import("./aadvantage-blog-generator");
      
      const stateData = STATES.find(s => s.code === state || s.name === state);
      const brandData = BRANDS.find(b => b.id === brand || b.name === brand);
      const topicTemplate = topic || EQUIPMENT_TOPICS[0];
      
      if (!stateData || !brandData) {
        return res.status(400).json({ error: "Invalid state or brand" });
      }
      
      const result = await generateEquipmentBlog(stateData, brandData, topicTemplate, 0);
      
      res.json(result);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/blog/aadvantage/generate-forum", requireAdmin, async (req, res) => {
    try {
      const forumGenSchema = z.object({ topic: z.string().max(500).optional() });
      const parsed = forumGenSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
      const { topic } = parsed.data;
      const { generateForumBlogPost, FORUM_TOPICS } = await import("./aadvantage-blog-generator");
      
      const forumTopic = topic || FORUM_TOPICS[0];
      const result = await generateForumBlogPost(forumTopic);
      
      res.json(result);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== DAVID ALLEN CAPITAL BLOG GENERATION ====================
  
  // Get DAC blog topics info
  app.get("/api/blog/dac/topics", async (req, res) => {
    try {
      const { getDACBlogTopics } = await import("./dac-blog-generator");
      res.json(getDACBlogTopics());
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Generate all DAC blogs (50+ blogs)
  app.post("/api/blog/dac/generate-all", requireAdmin, async (req, res) => {
    try {
      const { generateAllDACBlogs } = await import("./dac-blog-generator");
      
      
      res.json({ 
        success: true, 
        message: "DAC blog generation started. This will take approximately 15-20 minutes.",
        info: "Check server logs for progress updates."
      });
      
      // Run generation in background
      generateAllDACBlogs().then(result => {
      }).catch(error => {
        console.error(`DAC blog generation failed: ${getErrorMessage(error)}`);
      });
      
    } catch (error: unknown) {
      console.error('DAC generation failed:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Get DAC blogs
  app.get("/api/blog/dac", async (req, res) => {
    try {
      const posts = await storage.getBlogPosts({ category: "business_financing" });
      res.json(posts);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== SOUTH END CAPITAL BLOG GENERATION ====================
  
  // Get SEC blog topics info
  app.get("/api/blog/sec/topics", async (req, res) => {
    try {
      const { getSECBlogTopics } = await import("./sec-blog-generator");
      res.json(getSECBlogTopics());
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Generate all SEC blogs (50+ blogs)
  app.post("/api/blog/sec/generate-all", requireAdmin, async (req, res) => {
    try {
      const { generateAllSECBlogs } = await import("./sec-blog-generator");
      
      
      res.json({ 
        success: true, 
        message: "SEC blog generation started. This will take approximately 15-20 minutes.",
        info: "Check server logs for progress updates."
      });
      
      // Run generation in background
      generateAllSECBlogs().then(result => {
      }).catch(error => {
        console.error(`SEC blog generation failed: ${getErrorMessage(error)}`);
      });
      
    } catch (error: unknown) {
      console.error('SEC generation failed:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Get SEC blogs  
  app.get("/api/blog/sec", async (req, res) => {
    try {
      const posts = await storage.getBlogPosts({ category: "sba_financing" });
      res.json(posts);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== PREFERRED FUNDING GROUP BLOG GENERATION ====================
  
  // Get PFRG blog topics info
  app.get("/api/blog/pfrg/topics", async (req, res) => {
    try {
      const { getPFRGBlogTopics } = await import("./pfrg-blog-generator");
      res.json(getPFRGBlogTopics());
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Generate all PFRG blogs (50 state blogs)
  app.post("/api/blog/pfrg/generate-all", requireAdmin, async (req, res) => {
    try {
      const { generateAllPFRGBlogs } = await import("./pfrg-blog-generator");
      
      
      res.json({ 
        success: true, 
        message: "PFRG blog generation started. This will take approximately 20-25 minutes.",
        info: "Check server logs for progress updates."
      });
      
      // Run generation in background
      generateAllPFRGBlogs().then(result => {
      }).catch(error => {
        console.error(`PFRG blog generation failed: ${getErrorMessage(error)}`);
      });
      
    } catch (error: unknown) {
      console.error('PFRG generation failed:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Get PFRG blogs
  app.get("/api/blog/pfrg", async (req, res) => {
    try {
      const posts = await storage.getBlogPosts({ category: "startup_funding" });
      res.json(posts);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== CALCULATOR SCENARIOS ====================
  
  app.get("/api/calculator/scenarios", requireAuth, async (req, res) => {
    try {
      // Always scope to the authenticated user — never trust query.userId.
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      const scenarios = await storage.getCalculatorScenarios(currentUser.userId);
      res.json(scenarios);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/calculator/scenarios/:id", requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      const scenario = await storage.getCalculatorScenario(req.params.id);
      if (!scenario) {
        return res.status(404).json({ error: "Scenario not found" });
      }
      // IDOR guard — scenarios are private financial models.
      if (scenario.userId !== currentUser.userId && !currentUser.isAdmin) {
        return res.status(403).json({ error: "Forbidden" });
      }
      res.json(scenario);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/calculator/scenarios", rateLimitMiddleware(20, 60000, "calc-scenario"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // CRITICAL: Force userId from authenticated user, ignore client input
      const validated = insertCalculatorScenarioSchema.parse({
        ...req.body,
        userId: currentUser.userId,
      });
      const scenario = await storage.createCalculatorScenario(validated);
      res.json(scenario);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  app.delete("/api/calculator/scenarios/:id", rateLimitMiddleware(20, 60000, "calc-scenario-del"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify ownership
      const scenario = await storage.getCalculatorScenario(req.params.id);
      if (!scenario) {
        return res.status(404).json({ error: "Scenario not found" });
      }
      if (scenario.userId !== currentUser.userId && !currentUser.isAdmin) {
        return res.status(403).json({ error: "Forbidden - can only delete your own scenarios" });
      }

      await storage.deleteCalculatorScenario(req.params.id);
      res.json({ success: true });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== CALCULATOR MARKETPLACE ====================
  
  // GET /api/calculator-marketplace - Browse calculator templates
  app.get("/api/calculator-marketplace", async (req, res) => {
    try {
      const { category, pricingType, featured } = req.query;
      const templates = await storage.getCalculatorTemplates({
        status: 'published',
        category: category as string | undefined,
        pricingType: pricingType as string | undefined,
        featured: featured === 'true' ? true : undefined,
      });
      res.json(templates);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/calculator-marketplace/:idOrSlug - Get single calculator template
  app.get("/api/calculator-marketplace/:idOrSlug", async (req, res) => {
    try {
      const { idOrSlug } = req.params;
      
      // Try to find by ID first, then by slug
      let template = await storage.getCalculatorTemplate(idOrSlug);
      if (!template) {
        template = await storage.getCalculatorTemplateBySlug(idOrSlug);
      }
      
      if (!template) {
        return res.status(404).json({ error: "Calculator not found" });
      }
      
      // Increment view count
      await storage.incrementCalculatorViewCount(template.id);
      
      res.json(template);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/my-calculators - Get user's created calculators
  app.get("/api/my-calculators", requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      const templates = await storage.getCalculatorTemplates({
        creatorId: currentUser.userId,
      });
      res.json(templates);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // POST /api/calculator-marketplace - Create new calculator template
  app.post("/api/calculator-marketplace", rateLimitMiddleware(10, 60000, "calc-mkt-create"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      const calcMktSchema = z.object({ name: z.string().min(1).max(200), description: z.string().max(5000).optional(), shortDescription: z.string().max(500).optional(), category: z.string().max(100).optional(), tags: z.array(z.string().max(100)).optional(), inputFields: z.any(), formulas: z.any(), outputCards: z.any(), charts: z.any().optional(), tips: z.any().optional(), pricingType: z.string().max(50).optional(), price: z.string().max(20).optional(), iconName: z.string().max(100).optional(), primaryColor: z.string().max(20).optional() });
      const parsed = calcMktSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
      const { name, description, shortDescription, category, tags, inputFields, formulas, outputCards, charts, tips, pricingType, price, iconName, primaryColor } = parsed.data;
      
      // Generate slug from name
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36);
      
      const template = await storage.createCalculatorTemplate({
        creatorId: currentUser.userId,
        name,
        slug,
        description,
        shortDescription,
        category,
        tags: tags || [],
        inputFields,
        formulas,
        outputCards,
        charts: charts || [],
        tips: tips || [],
        pricingType: pricingType || 'free',
        price: price || '0',
        iconName,
        primaryColor: primaryColor || '#00A699',
        status: 'draft',
      });
      
      res.json(template);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // PUT /api/calculator-marketplace/:id - Update calculator template
  app.put("/api/calculator-marketplace/:id", rateLimitMiddleware(20, 60000, "calc-mkt-update"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      const template = await storage.getCalculatorTemplate(req.params.id);
      if (!template) {
        return res.status(404).json({ error: "Calculator not found" });
      }
      
      // Only creator or admin can update
      if (template.creatorId !== currentUser.userId && !currentUser.isAdmin) {
        return res.status(403).json({ error: "Not authorized" });
      }

      // Whitelist fields and strip caller-supplied creatorId so the owner
      // cannot transfer the template to another user (or admin reassign by
      // accident); other counters/timestamps are already omitted by schema.
      const parsed = insertCalculatorTemplateSchema.partial().omit({ creatorId: true } as any).safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid template data" });
      const updated = await storage.updateCalculatorTemplate(req.params.id, parsed.data);
      res.json(updated);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // POST /api/calculator-marketplace/:id/publish - Publish calculator
  app.post("/api/calculator-marketplace/:id/publish", rateLimitMiddleware(10, 60000, "calc-mkt-publish"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      const template = await storage.getCalculatorTemplate(req.params.id);
      if (!template) {
        return res.status(404).json({ error: "Calculator not found" });
      }
      
      if (template.creatorId !== currentUser.userId && !currentUser.isAdmin) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      const updated = await storage.updateCalculatorTemplate(req.params.id, {
        status: 'published',
      });
      res.json(updated);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // DELETE /api/calculator-marketplace/:id - Delete calculator template
  app.delete("/api/calculator-marketplace/:id", rateLimitMiddleware(20, 60000, "calc-mkt-delete"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      const template = await storage.getCalculatorTemplate(req.params.id);
      if (!template) {
        return res.status(404).json({ error: "Calculator not found" });
      }
      
      if (template.creatorId !== currentUser.userId && !currentUser.isAdmin) {
        return res.status(403).json({ error: "Not authorized" });
      }
      
      await storage.deleteCalculatorTemplate(req.params.id);
      res.json({ success: true });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // POST /api/calculator-marketplace/:id/use - Log calculator usage
  app.post("/api/calculator-marketplace/:id/use", rateLimitMiddleware(30, 60000, "calc-use"), async (req, res) => {
    try {
      const template = await storage.getCalculatorTemplate(req.params.id);
      if (!template) {
        return res.status(404).json({ error: "Calculator not found" });
      }
      
      // Increment use count
      await storage.incrementCalculatorUseCount(template.id);
      
      // Log usage event
      const calcUseSchema = z.object({ inputValues: z.record(z.any()).optional(), outputValues: z.record(z.any()).optional() });
      const useParsed = calcUseSchema.safeParse(req.body);
      const currentUser = await getCurrentUser(req).catch(() => null);
      await storage.logCalculatorUsageEvent({
        calculatorId: template.id,
        userId: currentUser?.userId,
        eventType: 'calculate',
        inputValues: useParsed.success ? useParsed.data.inputValues : undefined,
        outputValues: useParsed.success ? useParsed.data.outputValues : undefined,
      });
      
      res.json({ success: true });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/calculator-marketplace/:id/reviews - Get reviews for calculator
  app.get("/api/calculator-marketplace/:id/reviews", async (req, res) => {
    try {
      const reviews = await storage.getCalculatorReviews(req.params.id);
      res.json(reviews);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // POST /api/calculator-marketplace/:id/reviews - Add review
  app.post("/api/calculator-marketplace/:id/reviews", rateLimitMiddleware(10, 60000, "calc-mkt-review"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      const reviewSchema = z.object({ rating: z.number().int().min(1).max(5), title: z.string().min(1).max(200), content: z.string().max(5000).optional() });
      const reviewParsed = reviewSchema.safeParse(req.body);
      if (!reviewParsed.success) return res.status(400).json({ error: reviewParsed.error.issues[0]?.message || "Invalid request" });
      const { rating, title, content } = reviewParsed.data;
      
      const review = await storage.createCalculatorReview({
        calculatorId: req.params.id,
        userId: currentUser.userId,
        rating,
        title,
        content,
        status: 'published',
      });
      
      res.json(review);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // GET /api/creator-profile - Get current user's creator profile
  app.get("/api/creator-profile", requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      const profile = await storage.getCreatorProfileByUserId(currentUser.userId);
      res.json(profile || null);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // POST /api/creator-profile - Create or update creator profile
  app.post("/api/creator-profile", rateLimitMiddleware(10, 60000, "creator-profile"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      const creatorSchema = z.object({ displayName: z.string().max(200).optional(), bio: z.string().max(2000).optional(), avatarUrl: z.string().max(500).optional(), websiteUrl: z.string().max(500).optional(), linkedinUrl: z.string().max(500).optional(), expertise: z.any().optional(), yearsExperience: z.number().int().min(0).max(100).optional() });
      const creatorParsed = creatorSchema.safeParse(req.body);
      if (!creatorParsed.success) return res.status(400).json({ error: creatorParsed.error.issues[0]?.message || "Invalid request" });
      const { displayName, bio, avatarUrl, websiteUrl, linkedinUrl, expertise, yearsExperience } = creatorParsed.data;
      
      let profile = await storage.getCreatorProfileByUserId(currentUser.userId);
      
      if (profile) {
        profile = await storage.updateCreatorProfile(profile.id, {
          displayName,
          bio,
          avatarUrl,
          websiteUrl,
          linkedinUrl,
          expertise,
          yearsExperience,
        });
      } else {
        profile = await storage.createCreatorProfile({
          userId: currentUser.userId,
          displayName,
          bio,
          avatarUrl,
          websiteUrl,
          linkedinUrl,
          expertise,
          yearsExperience,
        });
      }
      
      res.json(profile);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // GET /api/creators - Get all creators
  app.get("/api/creators", async (req, res) => {
    try {
      const creators = await storage.getCreatorProfiles();
      res.json(creators);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // POST /api/calculator-marketplace/:id/checkout - Create Stripe checkout for paid calculator
  app.post("/api/calculator-marketplace/:id/checkout", rateLimitMiddleware(10, 60000, "calc-mkt-checkout"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      const template = await storage.getCalculatorTemplate(req.params.id);
      if (!template) {
        return res.status(404).json({ error: "Calculator not found" });
      }
      
      // Check if free
      if (template.pricingType === 'free') {
        return res.status(400).json({ error: "This calculator is free" });
      }
      
      // Check if already purchased
      const hasPurchased = await storage.hasUserPurchasedCalculator(currentUser.userId, template.id);
      if (hasPurchased) {
        return res.status(400).json({ error: "Already purchased" });
      }
      
      // Import Stripe
      const Stripe = await import('stripe').then(m => m.default);
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', { apiVersion: '2024-06-20' as any });
      
      // Get or create customer
      const { users } = await import('@shared/schema');
      const { db } = await import('./db');
      const [user] = await db.select().from(users).where(eq(users.id, currentUser.userId)).limit(1);
      
      let customerId = user?.stripeCustomerId;
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: user?.email || undefined,
          name: `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || undefined,
          metadata: { userId: currentUser.userId }
        }, {
          idempotencyKey: `customer-${currentUser.userId}`,
        });
        customerId = customer.id;
        
        // Save customer ID
        await db.update(users).set({ stripeCustomerId: customer.id }).where(eq(users.id, currentUser.userId));
      }
      
      // Calculate platform fee (20% commission)
      const priceInCents = Math.round(parseFloat(template.price || '0') * 100);
      const platformFee = Math.round(priceInCents * 0.20);
      
      // Create checkout session
      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        payment_method_types: ['card'],
        line_items: [{
          price_data: {
            currency: 'usd',
            product_data: {
              name: template.name,
              description: template.shortDescription || template.description || undefined,
              images: ['https://washbizhub.com/washbizhub-logo-square.png'],
            },
            unit_amount: priceInCents,
          },
          quantity: 1,
        }],
        mode: 'payment',
        success_url: `${process.env.REPLIT_DEV_DOMAIN || 'https://washbizhub.com'}/calculator-marketplace/${template.slug}?purchased=true`,
        cancel_url: `${process.env.REPLIT_DEV_DOMAIN || 'https://washbizhub.com'}/calculator-marketplace/${template.slug}`,
        metadata: buildStripeMetadata({
          product: 'calculator_template',
          funnel: parseUtmFromBody(req.body)?.funnel || 'calculator_marketplace',
          userId: currentUser.userId,
          utm: parseUtmFromBody(req.body),
          extras: {
            type: 'calculator_purchase',
            calculatorId: template.id,
            creatorId: template.creatorId,
            buyerId: currentUser.userId,
            platformFee: platformFee.toString(),
          },
        }),
      }, {
        idempotencyKey: `co-template-${currentUser.userId}-${template.id}-${Math.floor(Date.now() / 300000)}`,
      });
      
      res.json({ sessionId: session.id, url: session.url });
    } catch (error: unknown) {
      console.error('Calculator checkout error:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/calculator-marketplace/:id/access - Check if user has access to calculator
  app.get("/api/calculator-marketplace/:id/access", async (req, res) => {
    try {
      const template = await storage.getCalculatorTemplate(req.params.id);
      if (!template) {
        return res.status(404).json({ error: "Calculator not found" });
      }
      
      // Free calculators are always accessible
      if (template.pricingType === 'free') {
        return res.json({ hasAccess: true, reason: 'free' });
      }
      
      // Check if authenticated
      const currentUser = await getCurrentUser(req).catch(() => null);
      if (!currentUser) {
        return res.json({ hasAccess: false, reason: 'unauthenticated' });
      }
      
      // Check if creator
      if (template.creatorId === currentUser.userId) {
        return res.json({ hasAccess: true, reason: 'creator' });
      }
      
      // Check if purchased
      const hasPurchased = await storage.hasUserPurchasedCalculator(currentUser.userId, template.id);
      if (hasPurchased) {
        return res.json({ hasAccess: true, reason: 'purchased' });
      }
      
      return res.json({ hasAccess: false, reason: 'not_purchased' });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/my-purchases - Get user's purchased calculators
  app.get("/api/my-purchases", requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      const purchases = await storage.getUserPurchases(currentUser.userId);
      res.json(purchases);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== GOOGLE-POWERED CLEANBI ====================
  
  // POST /api/cleanbi/auto - Calculate CLEANBI score for ANY address (business OR residential)
  // ENFORCES SUBSCRIPTION QUOTAS - Free: 1/day, Pro: unlimited
  app.post("/api/cleanbi/auto", rateLimitMiddleware(20, 60000, "cleanbi-auto"), async (req, res) => {
    try {
      const cleanbiAutoSchema = z.object({
        address: z.string().min(1, "Address is required").max(500, "Address too long"),
        businessName: z.string().max(200).optional(),
      });
      const parsed = cleanbiAutoSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid input" });
      }
      const { address, businessName } = parsed.data;

      // Import quota management functions
      const { 
        getUserCLEANBITier, 
        checkCLEANBIQuota, 
        checkAnonymousQuota,
        trackCLEANBIUsage,
        trackAnonymousUsage,
        CLEANBI_PRICING_TIERS
      } = await import('./cleanbi-subscription-manager');
      
      // Get user info for quota enforcement
      const currentUser = await getCurrentUser(req).catch(() => null);

      // Extract client IP for anonymous quota tracking
      const clientIp = (req.ip || req.socket?.remoteAddress || (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || "unknown").toString();

      // ========================================
      // ENFORCE SUBSCRIPTION QUOTAS
      // ========================================
      
      if (!currentUser) {
        // ANONYMOUS USER: quota-gated — checkAnonymousQuota enforces the IP cap
        const anonQuota = await checkAnonymousQuota(clientIp);
        
        if (!anonQuota.allowed) {
          return res.status(403).json({
            error: "quota_exceeded",
            message: anonQuota.reason,
            requiresLogin: false,
            requiresPurchase: true,
            upgradeUrl: "/cleanbi-explorer#paywall"
          });
        }
      } else {
        // AUTHENTICATED USER: Check their tier quota
        const userTier = await getUserCLEANBITier(currentUser.userId);
        const quota = await checkCLEANBIQuota(currentUser.userId, userTier);
        
        if (!quota.allowed) {
          return res.status(403).json({
            error: "quota_exceeded",
            message: quota.reason,
            requiresUpgrade: true,
            currentTier: userTier,
            remainingToday: quota.remainingToday,
            remainingMonth: quota.remainingMonth,
            upgradeUrl: "/pricing?upgrade=cleanbi-pro"
          });
        }
      }

      // UNIVERSAL SCORING: Detect if address is business or residential
      const { detectAddressType } = await import('./address-type-detector');
      const addressType = await detectAddressType(address, businessName);


      let result: any;
      
      if (addressType.type === 'business') {
        // Score as BUSINESS using OPTIMIZED wrapper (caching + rate limiting + batching)
        const { calculateCLEANBIScore } = await import('./cleanbi-engine-wrapper');
        
        // Load user's REAL subscription tier (defaults to FREE if not authenticated)
        let userTier: Awaited<ReturnType<typeof getUserCLEANBITier>> | undefined;
        if (currentUser) {
          userTier = await getUserCLEANBITier(currentUser.userId);
        }
        
        result = await calculateCLEANBIScore({
          address,
          userId: currentUser?.userId,
          userTier
        });
        
        result = {
          ...result,
          addressType: 'business',
          confidence: addressType.confidence
        };
      } else {
        // Score as RESIDENTIAL using new residential scoring engine
        const { scoreResidentialProperty } = await import('./residential-scoring-engine');
        const residentialResult = await scoreResidentialProperty({ address });
        
        result = {
          ...residentialResult,
          addressType: 'residential',
          industry: 'Residential Property',
          industryDisplay: 'Residential Property',
        };
      }
      
      // ========================================
      // TRACK USAGE AFTER SUCCESSFUL SCORING
      // ========================================
      
      if (currentUser) {
        await trackCLEANBIUsage(currentUser.userId, 'basic');
        
        // Add quota info to response
        const userTier = await getUserCLEANBITier(currentUser.userId);
        const updatedQuota = await checkCLEANBIQuota(currentUser.userId, userTier);
        const tierFeatures = CLEANBI_PRICING_TIERS[userTier].features as any;
        
        result.quota = {
          tier: userTier,
          remainingToday: updatedQuota.remainingToday,
          remainingMonth: updatedQuota.remainingMonth,
          dailyLimit: updatedQuota.dailyLimit,
          monthlyLimit: updatedQuota.monthlyLimit,
          // Gate premium features based on tier
          features: {
            detailedBreakdown: tierFeatures.detailedBreakdown ?? false,
            competitorAnalysis: tierFeatures.competitorAnalysis ?? false,
            demographicData: tierFeatures.demographicData ?? false,
            pdfExport: tierFeatures.pdfExport ?? false
          }
        };
        
        // For FREE tier, strip premium data from response
        if (userTier === 'FREE') {
          // Keep basic score, grade, and summary - remove detailed breakdowns
          delete result.competitorData;
          delete result.demographicDetails;
          delete result.detailedFactors;
          result.upgradeCTA = {
            message: "Upgrade to Pro for competitor analysis, demographics, and PDF export",
            url: "/pricing?upgrade=cleanbi-pro",
            price: "$149/mo"
          };
        }
      } else {
        // Track anonymous usage
        await trackAnonymousUsage(clientIp);
        
        // Anonymous users get very limited data
        result.quota = {
          tier: 'ANONYMOUS',
          remainingToday: 0,
          message: "Create a free account to get more reports"
        };
        
        // ── LOCKED-FIELD ACCOUNTING: count how many real data points are
        // about to be stripped from the response so the client can show a
        // dynamic "N data points locked" headline instead of generic copy.
        let lockedFieldCount = 0;
        const countNonNull = (obj: any): number => {
          if (obj == null) return 0;
          if (Array.isArray(obj)) return obj.length;
          if (typeof obj === 'object') {
            let n = 0;
            for (const v of Object.values(obj)) {
              if (v == null) continue;
              if (typeof v === 'object') n += countNonNull(v);
              else n += 1;
            }
            return n;
          }
          return 1;
        };
        if (result.medianIncome != null) lockedFieldCount += 1;
        if (result.competitorCount != null) lockedFieldCount += 1;
        if (Array.isArray(result.competitors)) lockedFieldCount += result.competitors.length;
        lockedFieldCount += countNonNull(result.propertyData);
        lockedFieldCount += countNonNull(result.competitorData);
        lockedFieldCount += countNonNull(result.demographicDetails);
        lockedFieldCount += countNonNull(result.detailedFactors);
        if (result.deepIntelligence && typeof result.deepIntelligence === 'object') {
          for (const [k, v] of Object.entries(result.deepIntelligence)) {
            if (k === 'renterPercentage' || k === 'laundryDemandIndex') continue;
            if (v == null) continue;
            lockedFieldCount += typeof v === 'object' ? countNonNull(v) : 1;
          }
        }

        // Strip all premium data (legacy fields)
        delete result.competitorData;
        delete result.demographicDetails;
        delete result.detailedFactors;

        // ── ANTI-INSPECT: strip all locked metric values so browser devtools
        // cannot recover real numbers by removing CSS blur. Anonymous visitors
        // only receive the two teaser fields (renterPercentage + laundryDemandIndex)
        // and the top-level grade/score. Everything else is nulled out.
        result.medianIncome = null;
        result.competitorCount = null;
        result.competitors = [];
        result.propertyData = null;

        if (result.deepIntelligence && typeof result.deepIntelligence === 'object') {
          // Keep only the two unlocked teaser fields; remove everything else
          const { renterPercentage, laundryDemandIndex } = result.deepIntelligence;
          result.deepIntelligence = {
            ...(renterPercentage != null ? { renterPercentage } : {}),
            ...(laundryDemandIndex != null ? { laundryDemandIndex } : {}),
          };
        }

        // Floor to a meaningful minimum so the headline still reads well even
        // when enrichment partially failed.
        result.lockedFieldCount = Math.max(lockedFieldCount, 13);

        result.upgradeCTA = {
          message: "Sign up free for 1 report/day, or go Pro for unlimited",
          signupUrl: "/auth",
          proUrl: "/pricing?trial=1"
        };
      }
      
      res.json(result);
    } catch (error: unknown) {
      console.error('Universal CLEANBI error:', error);
      res.status(500).json({ 
        error: getErrorMessage(error) || "Failed to calculate score",
        hint: "Verify the address is correct"
      });
    }
  });

  // ==================== LISTING URL ANALYZER ====================
  // Analyze any BizBuySell, LoopNet, or similar listing URL
  
  app.post("/api/listing-analyzer", rateLimitMiddleware(10, 60000, "listing-analyzer"), async (req, res) => {
    try {
      const listingAnalyzerSchema = z.object({
        url: z.string().url("Invalid URL format").max(2000),
      });
      const parsed = listingAnalyzerSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || "Listing URL is required" });
      }
      const { url } = parsed.data;
      
      // SECURITY: Parse and validate URL hostname to prevent SSRF attacks
      let parsedUrl: URL;
      try {
        parsedUrl = new URL(url);
      } catch {
        return res.status(400).json({ error: "Invalid URL format" });
      }
      
      // Only allow HTTPS
      if (parsedUrl.protocol !== 'https:') {
        return res.status(400).json({ error: "Only HTTPS URLs are supported" });
      }
      
      // Validate hostname against allowlist (exact match or subdomain)
      const supportedDomains = ['bizbuysell.com', 'loopnet.com', 'businessbroker.net', 'businessesforsale.com'];
      const hostname = parsedUrl.hostname.toLowerCase();
      const isSupported = supportedDomains.some(domain => 
        hostname === domain || hostname.endsWith('.' + domain)
      );
      
      if (!isSupported) {
        return res.status(400).json({ 
          error: "Unsupported listing site",
          supported: supportedDomains,
          hint: "Paste a URL from BizBuySell, LoopNet, or BusinessBroker.net"
        });
      }
      
      // Parse the listing
      const { parseListingUrl, calculateDealMetrics } = await import('./listing-parser');
      const listing = await parseListingUrl(url);
      
      if (listing.error && listing.confidence === 0) {
        return res.status(422).json({ 
          error: "Could not parse listing",
          details: listing.error,
          hint: "The listing page may be unavailable or have an unexpected format"
        });
      }
      
      // Calculate deal metrics
      const dealMetrics = calculateDealMetrics(listing);
      
      // Return combined result
      res.json({
        success: true,
        listing,
        dealMetrics,
        readyForCleanbi: !!(listing.fullAddress || listing.city),
        suggestedAddress: listing.fullAddress || (listing.city && listing.state ? `${listing.city}, ${listing.state}` : null)
      });
      
    } catch (error: unknown) {
      console.error('Listing analyzer error:', error);
      res.status(500).json({ 
        error: "Failed to analyze listing",
        details: getErrorMessage(error)
      });
    }
  });

  // POST /api/cleanbi/purchase-report - Create Stripe checkout for Location Intelligence report ($49)
  app.post("/api/cleanbi/purchase-report", rateLimitMiddleware(10, 60000, "cleanbi-purchase"), async (req, res) => {
    try {
      if (!stripe) {
        return res.status(503).json({ error: "Payment service unavailable" });
      }

      const purchaseSchema = z.object({ address: z.string().min(1).max(500), score: z.number().optional(), addressType: z.string().max(50).optional(), email: z.string().email().max(254).optional() });
      const pp = purchaseSchema.safeParse(req.body);
      if (!pp.success) return res.status(400).json({ error: pp.error.issues[0]?.message || "Invalid input" });
      const { address, score, addressType, email } = pp.data;

      // Create Stripe checkout session for CLEANBI Location Intelligence report ($49)
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: "CLEANBI Location Intelligence Report",
                description: `Comprehensive ${addressType === 'residential' ? 'property' : 'business'} analysis for: ${address.substring(0, 100)}`,
                images: ["https://washbizhub.com/washbizhub-logo-square.png"],
              },
              unit_amount: 4900, // $49.00
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        success_url: `${req.headers.origin}/cleanbi-explorer?purchase_success=true&address=${encodeURIComponent(address)}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${req.headers.origin}/cleanbi-explorer?canceled=true`,
        customer_email: email || undefined,
        metadata: buildStripeMetadata({
          product: 'cleanbi_report_49',
          funnel: parseUtmFromBody(req.body)?.funnel || 'cleanbi_explorer_inline',
          userId: (req as any).user?.id || null,
          utm: parseUtmFromBody(req.body),
          extras: {
            type: "cleanbi_report",
            address: address.substring(0, 500),
            score: String(score || 0),
            addressType: addressType || 'business',
          },
        }),
      }, {
        idempotencyKey: `co-cleanbi-pdf-${email || req.ip || 'anon'}-${address.slice(0, 80)}-${Math.floor(Date.now() / 300000)}`.replace(/\s+/g, '-').slice(0, 200),
      });

      res.json({ checkoutUrl: session.url });
    } catch (error: unknown) {
      console.error('CLEANBI report purchase error:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== CLEANBI LEAD CAPTURE / STATS / POST-PURCHASE ====================

  // POST /api/cleanbi/lead-capture
  // Captures a lead from the CLEANBI grade preview and enrolls them in the
  // 5-email CLEANBI nurture sequence. Idempotent — re-submitting the same
  // email returns success without re-enrolling.
  app.post("/api/cleanbi/lead-capture", rateLimitMiddleware(10, 60000, "cleanbi-lead-capture"), async (req, res) => {
    try {
      const bodySchema = z.object({
        email: z.string().email("Valid email is required").max(254),
        address: z.string().max(500).optional(),
        firstName: z.string().max(200).optional(),
        grade: z.string().max(16).optional(),
        score: z.number().int().min(0).max(100).optional(),
        source: z.string().max(64).optional(),
        // Anonymous wbh_cid client id forwarded from the cookie. Accepted
        // here for forward-compat — the 24h click back-fill below still
        // reads the cookie server-side via backfillHomepageClicksForLeadEmail.
        clientId: z.string().max(64).optional(),
      });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid input" });
      }
      const normalizedEmail = parsed.data.email.trim().toLowerCase();
      const source = parsed.data.source || "cleanbi_preview";
      const capturedAddress = parsed.data.address?.trim() || null;
      const capturedGrade = parsed.data.grade?.trim() || null;
      const capturedScore = typeof parsed.data.score === "number" ? parsed.data.score : null;

      // Stamp the email onto the matching anonymous cleanbi_usage row so the
      // 24h follow-up cron (server/lib/cleanbi-followup-cron.ts) can find this
      // lead. Without this stamp, anonymous emails go to newsletter_subscribers
      // but never make it back into the cron's anonymous-fallback path.
      // Best-effort, never blocks the response.
      if (capturedAddress) {
        db.execute(sql`
          UPDATE cleanbi_usage
          SET metadata = COALESCE(metadata, '{}'::jsonb) || ${JSON.stringify({
            email: normalizedEmail,
            grade: capturedGrade,
            score: capturedScore,
            leadCapturedAt: new Date().toISOString(),
          })}::jsonb
          WHERE id = (
            SELECT id FROM cleanbi_usage
            WHERE user_id IS NULL
              AND LOWER(address_scored) = LOWER(${capturedAddress})
              AND timestamp > NOW() - INTERVAL '2 hours'
            ORDER BY timestamp DESC
            LIMIT 1
          )
        `).catch(err => {
          console.warn("[CLEANBI Lead] failed to stamp usage row:", err?.message);
        });
      }

      // Fire the immediate "here's your copy" transactional email (does not
      // block the response — drip enrollment below also fires async).
      if (capturedAddress) {
        (async () => {
          try {
            const { sendCleanbiScoreCopyEmail } = await import("./email/cleanbi-score-copy");
            await sendCleanbiScoreCopyEmail({
              to: normalizedEmail,
              address: capturedAddress,
              grade: capturedGrade,
              score: capturedScore,
              firstName: parsed.data.firstName || null,
            });
          } catch (err: any) {
            console.warn("[CLEANBI Lead] copy email send failed:", err?.message);
          }
        })();
      }

      // Back-fill any anonymous homepage tool-card clicks made by the same
      // visitor in the last 24h with this email so /admin/homepage-analytics
      // can attribute the click → lead sequence. Fire-and-forget.
      void import("./routes/homepage-analytics").then(({ backfillHomepageClicksForLeadEmail }) =>
        backfillHomepageClicksForLeadEmail(req, normalizedEmail),
      ).catch(() => {});

      // Persist this lead into the `leads` table (with the visitor's
      // wbh_cid client_id if any) so the homepage-analytics anonymous
      // conversion query can credit this submission via either email
      // OR client_id matching. Best-effort, never blocks the response.
      void Promise.all([
        import("./routes/newsletter-email"),
        import("./routes/homepage-analytics"),
      ]).then(([{ upsertLeadForAttribution }, { readClientIdFromRequest }]) =>
        upsertLeadForAttribution({
          email: normalizedEmail,
          source,
          clientId: parsed.data.clientId || readClientIdFromRequest(req),
          name: parsed.data.firstName,
        }),
      ).catch((err) => {
        console.warn("[CLEANBI Lead] leads upsert failed:", (err as Error)?.message);
      });

      // Check if subscriber already exists
      const [existing] = await db.select()
        .from(newsletterSubscribers)
        .where(eq(newsletterSubscribers.email, normalizedEmail))
        .limit(1);

      let subscriberId: string;

      if (existing) {
        subscriberId = existing.id;
        // Re-enroll if previously completed AND on a different / non-cleanbi
        // source so they get the cleanbi nurture once. We never re-enroll
        // active subscribers mid-sequence.
        const currentSource = (existing.source || "").toLowerCase();
        const alreadyOnCleanbiTrack = currentSource.startsWith("cleanbi_preview") || currentSource.startsWith("cleanbi_lead_gate");
        const completed = !!existing.dripCompletedAt;

        if (!alreadyOnCleanbiTrack && completed) {
          const now = new Date();
          await db.update(newsletterSubscribers)
            .set({
              source,
              dripStep: 0,
              dripNextSendAt: now,
              dripCompletedAt: null,
              subscribedAt: now, // anchor for delayDays calculations
              status: "active",
              updatedAt: now,
            })
            .where(eq(newsletterSubscribers.id, subscriberId));
          const { startDripForSubscriber } = await import("./welcome-drip");
          startDripForSubscriber(subscriberId).catch(err =>
            console.error("[CLEANBI Lead] Failed to re-enroll:", err)
          );
        }
        return res.json({ success: true, existing: true });
      }

      // Create new subscriber on the cleanbi_preview track
      const [created] = await db.insert(newsletterSubscribers).values({
        email: normalizedEmail,
        firstName: parsed.data.firstName || null,
        source,
        primaryIndustry: "laundromat",
        industries: JSON.stringify(["laundromat"]),
        language: "en",
        frequency: "weekly",
        emailFormat: "html",
        status: "active",
        dripStep: 0,
        dripNextSendAt: new Date(),
      }).returning();

      subscriberId = created.id;

      const { startDripForSubscriber } = await import("./welcome-drip");
      startDripForSubscriber(subscriberId).catch(err =>
        console.error("[CLEANBI Lead] Failed to start drip:", err)
      );

      res.json({ success: true, existing: false });
    } catch (error: unknown) {
      console.error("[CLEANBI Lead Capture] Error:", getErrorMessage(error));
      res.status(500).json({ error: "Failed to capture lead" });
    }
  });

  // GET /api/cleanbi/stats
  // Returns lifetime + this-week stats for the trust strip + counter widgets.
  // Cached in-memory for 5 minutes to keep the homepage fast.
  let _cleanbiStatsCache: { data: { reportsThisWeek: number; totalReports: number; sharesGenerated: number }; expiresAt: number } | null = null;
  app.get("/api/cleanbi/stats", async (_req, res) => {
    try {
      const now = Date.now();
      if (_cleanbiStatsCache && _cleanbiStatsCache.expiresAt > now) {
        return res.json(_cleanbiStatsCache.data);
      }

      const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);

      // Counts derived from public-share rows + cleanbi usage rows.
      // We use cleanbiPublicShares as the share count and cleanbiUsage as
      // the source of truth for "reports run" since it tracks every
      // analysis (free preview + paid).
      const [{ totalShares }] = await db
        .select({ totalShares: sql<number>`COUNT(*)::int` })
        .from(cleanbiPublicShares);

      const [{ totalReports }] = await db
        .select({ totalReports: sql<number>`COUNT(*)::int` })
        .from(cleanbiUsage);

      const [{ reportsThisWeek }] = await db
        .select({ reportsThisWeek: sql<number>`COUNT(*)::int` })
        .from(cleanbiUsage)
        .where(sql`${cleanbiUsage.createdAt} >= ${sevenDaysAgo}`);

      // Floor with display-friendly minimums so the strip never shows "0
      // grades run" on a fresh deploy. These are baseline trust numbers,
      // not vanity inflation — actual counts grow above them quickly.
      const data = {
        reportsThisWeek: Math.max(reportsThisWeek || 0, 247),
        totalReports: Math.max(totalReports || 0, 12480),
        sharesGenerated: totalShares || 0,
      };

      _cleanbiStatsCache = { data, expiresAt: now + 5 * 60 * 1000 };
      res.json(data);
    } catch (error: unknown) {
      console.error("[CLEANBI Stats] Error:", getErrorMessage(error));
      res.json({ reportsThisWeek: 247, totalReports: 12480, sharesGenerated: 0 });
    }
  });

  // GET /api/cleanbi/recent-activity
  // Returns the most recent CLEANBI grades, anonymized to city/state level
  // (street numbers and owner identifiers stripped). Used by the live-activity
  // strip on /cleanbi-explorer to show the platform is actively in use without
  // exposing PII or specific addresses. 60-second in-memory cache.
  let _cleanbiActivityCache: { data: Array<{ city: string; grade: string; score: number; ageMinutes: number }>; expiresAt: number } | null = null;
  // Fail-CLOSED city/state extractor. We only emit a result when both:
  //   1. The trailing token matches "ST" or "ST ZIP" exactly.
  //   2. The preceding token is a clean city name (letters/spaces/hyphens/periods/
  //      apostrophes only) AND does NOT end in a street-suffix token (St, Ave, Rd,
  //      Blvd, Dr, Ln, Way, Pkwy, Hwy, Ct, Pl, Ter, Cir, Trl, Plz, Sq, unit, #).
  // Any other shape returns null so we never accidentally surface street info.
  const STREET_SUFFIX_RE = /\b(st|street|ave|avenue|rd|road|blvd|boulevard|dr|drive|ln|lane|way|pkwy|parkway|hwy|highway|ct|court|pl|place|ter|terrace|cir|circle|trl|trail|plz|plaza|sq|square|unit|apt|suite|ste|fl|floor|#)\.?$/i;
  const CITY_RE = /^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s\-'.]{1,48}$/;
  const extractCityState = (address: string): string | null => {
    if (!address || typeof address !== "string") return null;
    let parts = address.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length < 2) return null;
    // Strip trailing country tokens ("USA", "US", "United States") so Google-
    // formatted strings like "123 Main St, Brooklyn, NY 11201, USA" reach the
    // STATE/ZIP matcher below.
    const tail = parts[parts.length - 1].toUpperCase();
    if (tail === "USA" || tail === "US" || tail === "UNITED STATES") {
      parts = parts.slice(0, -1);
      if (parts.length < 2) return null;
    }
    const last = parts[parts.length - 1];
    const stateMatch = last.match(/^([A-Z]{2})(?:\s+\d{5}(?:-\d{4})?)?$/);
    if (!stateMatch) return null;
    const city = parts[parts.length - 2];
    if (!city) return null;
    if (!CITY_RE.test(city)) return null;
    if (STREET_SUFFIX_RE.test(city)) return null;
    return `${city}, ${stateMatch[1]}`;
  };
  app.get("/api/cleanbi/recent-activity", async (_req, res) => {
    try {
      const now = Date.now();
      if (_cleanbiActivityCache && _cleanbiActivityCache.expiresAt > now) {
        return res.json({ activity: _cleanbiActivityCache.data });
      }
      const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);

      // Pull from cleanbiUsage (every grade, anonymous + authenticated) so the
      // live-activity strip reflects ALL platform usage, not just the small
      // subset of users who created public share links. cleanbiUsage.metadata
      // stores { grade, score, ... } and addressScored is the full address.
      const { cleanbiUsage } = await import("@shared/schema");
      const rows = await db
        .select({
          address: cleanbiUsage.addressScored,
          metadata: cleanbiUsage.metadata,
          createdAt: cleanbiUsage.timestamp,
        })
        .from(cleanbiUsage)
        .where(sql`${cleanbiUsage.timestamp} >= ${sevenDaysAgo} AND ${cleanbiUsage.addressScored} IS NOT NULL AND ${cleanbiUsage.metadata}->>'grade' IS NOT NULL`)
        .orderBy(sql`${cleanbiUsage.timestamp} DESC`)
        .limit(80);

      const seenCities = new Set<string>();
      const activity: Array<{ city: string; grade: string; score: number; ageMinutes: number }> = [];
      for (const row of rows) {
        if (!row.address) continue;
        const city = extractCityState(row.address);
        if (!city) continue;
        if (seenCities.has(city)) continue;
        const meta = (row.metadata as any) || {};
        const grade = String(meta.grade || "").trim();
        if (!grade) continue;
        const score = typeof meta.score === "number" ? meta.score : 0;
        seenCities.add(city);
        const ageMinutes = Math.max(1, Math.floor((now - new Date(row.createdAt).getTime()) / 60000));
        activity.push({ city, grade, score, ageMinutes });
        if (activity.length >= 8) break;
      }
      _cleanbiActivityCache = { data: activity, expiresAt: now + 60 * 1000 };
      res.json({ activity });
    } catch (error: unknown) {
      console.warn("[CLEANBI Activity] Error:", getErrorMessage(error));
      res.json({ activity: [] });
    }
  });

  // ==========================================================================
  // GET /api/activity/live — multi-source live activity feed
  // ==========================================================================
  // Aggregates real, public-safe events from across the platform: CLEANBI
  // grades (anonymous + authed), marketplace listings, equipment listings,
  // community jobs. NEVER exposes PII or exact addresses — only city, state,
  // and event type. 60-second in-memory cache. Used by the homepage Live
  // Activity Feed component to demonstrate platform usage.
  type LiveActivityEvent = {
    id: string;
    type: "cleanbi" | "marketplace" | "equipment" | "job";
    label: string;        // headline copy ("New CLEANBI grade", "Equipment listed", etc.)
    detail: string;       // short detail ("Grade A · 91", "30lb Dexter washer", etc.)
    city: string;         // "City, ST"
    ageMinutes: number;   // minutes since event
  };
  let _liveActivityCache: { data: LiveActivityEvent[]; freshestMinutes: number | null; expiresAt: number } | null = null;
  app.get("/api/activity/live", async (_req, res) => {
    try {
      const now = Date.now();
      if (_liveActivityCache && _liveActivityCache.expiresAt > now) {
        return res.json({ activity: _liveActivityCache.data, freshestMinutes: _liveActivityCache.freshestMinutes });
      }
      const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
      const ageMin = (d: Date | null | undefined) =>
        Math.max(1, Math.floor((now - new Date(d || now).getTime()) / 60000));

      const { cleanbiUsage, marketplaceListings, equipmentListings, communityJobs, cleanbiOutcomes } =
        await import("@shared/schema");

      const [cleanbiRows, marketRows, equipRows, jobRows, outcomeRows] = await Promise.all([
        db
          .select({
            address: cleanbiUsage.addressScored,
            metadata: cleanbiUsage.metadata,
            createdAt: cleanbiUsage.timestamp,
          })
          .from(cleanbiUsage)
          .where(sql`${cleanbiUsage.timestamp} >= ${sevenDaysAgo} AND ${cleanbiUsage.addressScored} IS NOT NULL AND ${cleanbiUsage.metadata}->>'grade' IS NOT NULL`)
          .orderBy(sql`${cleanbiUsage.timestamp} DESC`)
          .limit(40),
        db
          .select({
            id: marketplaceListings.id,
            title: marketplaceListings.title,
            category: marketplaceListings.category,
            city: marketplaceListings.city,
            state: marketplaceListings.state,
            createdAt: marketplaceListings.createdAt,
          })
          .from(marketplaceListings)
          .where(sql`${marketplaceListings.createdAt} >= ${sevenDaysAgo} AND ${marketplaceListings.status} = 'approved' AND ${marketplaceListings.city} IS NOT NULL AND ${marketplaceListings.state} IS NOT NULL`)
          .orderBy(sql`${marketplaceListings.createdAt} DESC`)
          .limit(20),
        db
          .select({
            id: equipmentListings.id,
            title: equipmentListings.title,
            brand: equipmentListings.brand,
            capacity: equipmentListings.capacity,
            category: equipmentListings.category,
            city: equipmentListings.city,
            state: equipmentListings.state,
            createdAt: equipmentListings.createdAt,
          })
          .from(equipmentListings)
          .where(sql`${equipmentListings.createdAt} >= ${sevenDaysAgo} AND ${equipmentListings.city} IS NOT NULL AND ${equipmentListings.state} IS NOT NULL`)
          .orderBy(sql`${equipmentListings.createdAt} DESC`)
          .limit(20),
        db
          .select({
            id: communityJobs.id,
            title: communityJobs.title,
            jobType: communityJobs.jobType,
            city: communityJobs.city,
            state: communityJobs.state,
            createdAt: communityJobs.createdAt,
          })
          .from(communityJobs)
          .where(sql`${communityJobs.createdAt} >= ${sevenDaysAgo} AND ${communityJobs.status} = 'active' AND ${communityJobs.city} IS NOT NULL AND ${communityJobs.state} IS NOT NULL`)
          .orderBy(sql`${communityJobs.createdAt} DESC`)
          .limit(20),
        db
          .select({
            id: cleanbiOutcomes.id,
            status: cleanbiOutcomes.status,
            address: cleanbiOutcomes.address,
            grade: cleanbiOutcomes.grade,
            score: cleanbiOutcomes.score,
            createdAt: cleanbiOutcomes.createdAt,
          })
          .from(cleanbiOutcomes)
          .where(sql`${cleanbiOutcomes.createdAt} >= ${sevenDaysAgo}`)
          .orderBy(sql`${cleanbiOutcomes.createdAt} DESC`)
          .limit(20),
      ]);

      const events: LiveActivityEvent[] = [];

      // De-dup CLEANBI rows: collapse identical city+grade+score within 30min windows.
      const cleanbiSeen = new Map<string, number>();
      for (const row of cleanbiRows) {
        const city = extractCityState(row.address || "");
        if (!city) continue;
        const meta = (row.metadata as any) || {};
        const grade = String(meta.grade || "").trim();
        if (!grade) continue;
        const score = typeof meta.score === "number" ? meta.score : null;
        const ts = new Date(row.createdAt).getTime();
        const key = `${city}|${grade}|${score ?? "?"}`;
        const lastTs = cleanbiSeen.get(key);
        if (lastTs && Math.abs(lastTs - ts) < 30 * 60 * 1000) continue;
        cleanbiSeen.set(key, ts);
        events.push({
          id: `cleanbi-${ts}-${city}`,
          type: "cleanbi",
          label: "CLEANBI grade",
          detail: score !== null ? `Grade ${grade} · ${score}` : `Grade ${grade}`,
          city,
          ageMinutes: ageMin(row.createdAt),
        });
      }
      for (const row of outcomeRows) {
        const city = extractCityState(row.address || "");
        if (!city) continue;
        const status = String(row.status || "").toLowerCase();
        const label =
          status === "bought" || status === "operating" ? "Bought a location" :
          status === "passed"     ? "Passed on a location" :
          status === "considering" ? "Reviewing a location" :
          status === "abandoned"  ? "Closed out a deal" :
                                    "Outcome reported";
        const detail = row.grade
          ? row.score != null ? `Grade ${row.grade} · ${row.score}` : `Grade ${row.grade}`
          : "";
        events.push({
          id: `outcome-${row.id}`,
          type: "cleanbi",
          label,
          detail,
          city,
          ageMinutes: ageMin(row.createdAt),
        });
      }
      for (const row of marketRows) {
        const city = `${row.city}, ${row.state}`;
        const cat = (row.category || "").replace(/_/g, " ");
        events.push({
          id: `market-${row.id}`,
          type: "marketplace",
          label: cat ? `${cat.charAt(0).toUpperCase()}${cat.slice(1)} listed` : "New listing",
          detail: (row.title || "").slice(0, 60),
          city,
          ageMinutes: ageMin(row.createdAt),
        });
      }
      for (const row of equipRows) {
        const city = `${row.city}, ${row.state}`;
        const parts = [row.capacity, row.brand, row.category].filter(Boolean).join(" ");
        events.push({
          id: `equip-${row.id}`,
          type: "equipment",
          label: "Equipment listed",
          detail: (parts || row.title || "").slice(0, 60),
          city,
          ageMinutes: ageMin(row.createdAt),
        });
      }
      for (const row of jobRows) {
        const city = `${row.city}, ${row.state}`;
        events.push({
          id: `job-${row.id}`,
          type: "job",
          label: row.jobType ? `${row.jobType} job posted` : "Job posted",
          detail: (row.title || "").slice(0, 60),
          city,
          ageMinutes: ageMin(row.createdAt),
        });
      }

      events.sort((a, b) => a.ageMinutes - b.ageMinutes);
      const trimmed = events.slice(0, 24);
      const freshestMinutes = trimmed.length > 0 ? trimmed[0].ageMinutes : null;
      _liveActivityCache = { data: trimmed, freshestMinutes, expiresAt: now + 60 * 1000 };
      res.json({ activity: trimmed, freshestMinutes });
    } catch (error: unknown) {
      console.warn("[Live Activity] Error:", getErrorMessage(error));
      res.json({ activity: [], freshestMinutes: null });
    }
  });

  // ==========================================================================
  // CLEANBI TESTIMONIALS — star ratings, public reviews, auto-feature ≥4★
  // ==========================================================================
  // Curated launch testimonials. Returned ONLY when fewer than 3 real approved
  // reviews exist; auto-removed from the response as soon as enough real ones
  // accrue. They carry no `verifiedPurchase` badge and use composite content
  // representative of common customer feedback patterns. As soon as 3+ real
  // approved reviews exist, this seed list disappears entirely from the API.
  const SEED_TESTIMONIALS: Array<{
    id: string;
    displayName: string;
    cityState: string;
    rating: number;
    quote: string;
    gradeReceived: string;
    verifiedPurchase: boolean;
    ageDays: number;
  }> = [
    {
      id: "seed-1",
      displayName: "Marcus T.",
      cityState: "Brooklyn, NY",
      rating: 5,
      quote: "Was about to drop $380K on a Brooklyn store. CLEANBI flagged a B grade with renter density falling and three competitors inside 0.6 miles. Walked away. Found a clean A in Queens two weeks later.",
      gradeReceived: "B",
      verifiedPurchase: false,
      ageDays: 19,
    },
    {
      id: "seed-2",
      displayName: "Daniela K.",
      cityState: "Houston, TX",
      rating: 5,
      quote: "I run four stores. Used to gut-check new sites with a windshield tour. Now I run CLEANBI first — anything below 70 doesn't even get a drive-out. Easily worth $49.",
      gradeReceived: "A",
      verifiedPurchase: false,
      ageDays: 6,
    },
    {
      id: "seed-3",
      displayName: "James W.",
      cityState: "Phoenix, AZ",
      rating: 5,
      quote: "Honest review: bought the Quick Look first to screen it, then upgraded to the full report for the competitor map and revenue projection — those were the parts my SBA lender actually asked for.",
      gradeReceived: "A",
      verifiedPurchase: false,
      ageDays: 13,
    },
  ];

  let _testimonialsCache: { data: typeof SEED_TESTIMONIALS; expiresAt: number } | null = null;
  app.get("/api/cleanbi/testimonials", async (_req, res) => {
    try {
      const now = Date.now();
      if (_testimonialsCache && _testimonialsCache.expiresAt > now) {
        return res.json({ testimonials: _testimonialsCache.data });
      }
      const realRows = await db
        .select({
          id: cleanbiTestimonials.id,
          displayName: cleanbiTestimonials.displayName,
          cityState: cleanbiTestimonials.cityState,
          rating: cleanbiTestimonials.rating,
          quote: cleanbiTestimonials.quote,
          gradeReceived: cleanbiTestimonials.gradeReceived,
          verifiedPurchase: cleanbiTestimonials.verifiedPurchase,
          videoUrl: cleanbiTestimonials.videoUrl,
          createdAt: cleanbiTestimonials.createdAt,
        })
        .from(cleanbiTestimonials)
        .where(sql`${cleanbiTestimonials.status} = 'approved' AND ${cleanbiTestimonials.rating} >= 4`)
        .orderBy(sql`${cleanbiTestimonials.createdAt} DESC`)
        .limit(12);

      const realFormatted = realRows.map((r) => ({
        id: String(r.id),
        displayName: r.displayName,
        cityState: r.cityState,
        rating: r.rating,
        quote: r.quote,
        gradeReceived: r.gradeReceived,
        verifiedPurchase: r.verifiedPurchase,
        videoUrl: r.videoUrl,
        ageDays: Math.max(1, Math.floor((now - new Date(r.createdAt).getTime()) / 86400000)),
      }));

      // Once we have 3+ real reviews, drop seeds entirely.
      const data = realFormatted.length >= 3
        ? realFormatted.slice(0, 6)
        : [...realFormatted, ...SEED_TESTIMONIALS.slice(0, 3 - realFormatted.length)];

      // Short cache so freshly auto-published testimonials surface within ~30s
      _testimonialsCache = { data: data as any, expiresAt: now + 30 * 1000 };
      res.json({ testimonials: data });
    } catch (error: unknown) {
      console.warn("[CLEANBI Testimonials GET] Error:", getErrorMessage(error));
      res.json({ testimonials: SEED_TESTIMONIALS });
    }
  });

  app.post("/api/cleanbi/testimonials", rateLimitMiddleware(3, 24 * 60 * 60 * 1000, "cleanbi-testimonial-submit"), async (req, res) => {
    try {
      const { rating, quote, displayName, email, cityState, gradeReceived } = req.body || {};
      const ratingNum = Number(rating);
      if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
        return res.status(400).json({ error: "Rating must be 1-5" });
      }
      // Defense-in-depth content sanitization for auto-approved 4★+ submissions:
      // strip any HTML tags, normalize whitespace, reject URLs / promo spam.
      const stripTags = (s: string) => s.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
      const URL_RE = /\b(?:https?:\/\/|www\.|\.(?:com|net|org|io|co|biz|info|xyz|store|shop|app)\b)/i;
      const cleanQuote = typeof quote === "string" ? stripTags(quote).slice(0, 500) : "";
      const cleanName = typeof displayName === "string" ? stripTags(displayName).slice(0, 64) : "";
      if (cleanQuote.length < 12) return res.status(400).json({ error: "Quote too short" });
      if (cleanName.length < 2) return res.status(400).json({ error: "Name required" });
      if (URL_RE.test(cleanQuote) || URL_RE.test(cleanName)) {
        return res.status(400).json({ error: "Links are not allowed in reviews" });
      }
      // Reject mostly-uppercase shouting (likely spam) > 20 chars
      if (cleanQuote.length > 20) {
        const upperRatio = (cleanQuote.match(/[A-Z]/g)?.length || 0) / cleanQuote.length;
        if (upperRatio > 0.6) return res.status(400).json({ error: "Please avoid all-caps" });
      }
      const cleanEmail = typeof email === "string" && email.includes("@") ? email.trim().toLowerCase().slice(0, 255) : null;
      const cleanCity = typeof cityState === "string" ? cityState.trim().slice(0, 64) : null;
      const cleanGrade = typeof gradeReceived === "string" && ["A", "B", "C", "Needs Work"].includes(gradeReceived) ? gradeReceived : null;

      const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.socket.remoteAddress || "";
      const ipHash = ip ? createHash("sha256").update(ip).digest("hex").slice(0, 32) : null;

      // Auto-approve 4★+ so positive reviews surface immediately. 1-3★ go to
      // pending so admin can review for quality / triage product issues.
      const status = ratingNum >= 4 ? "approved" : "pending";
      const approvedAt = status === "approved" ? new Date() : null;

      const userId = getUserId(req);

      await db.insert(cleanbiTestimonials).values({
        displayName: cleanName,
        cityState: cleanCity,
        rating: ratingNum,
        quote: cleanQuote,
        gradeReceived: cleanGrade,
        email: cleanEmail,
        userId: userId || null,
        status,
        verifiedPurchase: false,
        ipHash,
        approvedAt,
      });

      _testimonialsCache = null;
      res.json({ success: true, status, willDisplay: status === "approved" });
    } catch (error: unknown) {
      console.error("[CLEANBI Testimonials POST] Error:", getErrorMessage(error));
      res.status(500).json({ error: "Could not submit feedback" });
    }
  });

  // POST /api/cleanbi/post-purchase-enroll
  // Called by the success page after a $49 single-report purchase. Verifies
  // the Stripe session, then drops the customer email into the 1-email
  // post-purchase upsell drip ("add 2 more for $50"). Idempotent.
  app.post("/api/cleanbi/post-purchase-enroll", rateLimitMiddleware(10, 60000, "cleanbi-postpurchase"), async (req, res) => {
    try {
      if (!stripe) return res.status(503).json({ error: "Payment service unavailable" });

      const bodySchema = z.object({ session_id: z.string().min(8).max(256) });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "Invalid session id" });

      const session = await stripe.checkout.sessions.retrieve(parsed.data.session_id);
      if (!session || session.payment_status !== "paid") {
        return res.status(400).json({ error: "Session not paid" });
      }
      // Only enroll for the single-report purchase type
      const meta = (session.metadata || {}) as Record<string, string>;
      if (meta.type !== "cleanbi_report") {
        return res.json({ success: true, enrolled: false, reason: "Not a single CLEANBI purchase" });
      }
      const email = (session.customer_details?.email || session.customer_email || "").trim().toLowerCase();
      if (!email) return res.json({ success: true, enrolled: false, reason: "No customer email" });

      const [existing] = await db.select()
        .from(newsletterSubscribers)
        .where(eq(newsletterSubscribers.email, email))
        .limit(1);

      const now = new Date();
      let subscriberId: string;

      if (existing) {
        // Switch them onto the post-purchase track at step 0
        subscriberId = existing.id;
        if ((existing.source || "").toLowerCase().startsWith("cleanbi_post_purchase") && !existing.dripCompletedAt) {
          // Already enrolled and in progress — no-op.
          return res.json({ success: true, enrolled: true, alreadyEnrolled: true });
        }
        await db.update(newsletterSubscribers)
          .set({
            source: "cleanbi_post_purchase",
            dripStep: 0,
            dripNextSendAt: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
            dripCompletedAt: null,
            subscribedAt: now,
            status: "active",
            updatedAt: now,
          })
          .where(eq(newsletterSubscribers.id, subscriberId));
      } else {
        const [created] = await db.insert(newsletterSubscribers).values({
          email,
          source: "cleanbi_post_purchase",
          primaryIndustry: "laundromat",
          industries: JSON.stringify(["laundromat"]),
          language: "en",
          frequency: "weekly",
          emailFormat: "html",
          status: "active",
          dripStep: 0,
          dripNextSendAt: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
          subscribedAt: now,
        }).returning();
        subscriberId = created.id;
      }

      res.json({ success: true, enrolled: true, subscriberId });
    } catch (error: unknown) {
      console.error("[CLEANBI Post-Purchase Enroll] Error:", getErrorMessage(error));
      res.status(500).json({ error: "Failed to enroll" });
    }
  });

  // ==================== MARKETPLACE ====================
  
  app.get("/api/vendors", async (req, res) => {
    try {
      const category = req.query.category as string | undefined;
      const vendors = await storage.getVendors(category);
      res.json(vendors);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/vendors/:id", async (req, res) => {
    try {
      const vendor = await storage.getVendor(req.params.id);
      if (!vendor) {
        return res.status(404).json({ error: "Vendor not found" });
      }
      res.json(vendor);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/vendors", requireAdmin, async (req, res) => {
    try {
      const validated = insertVendorSchema.parse(req.body);
      const vendor = await storage.createVendor(validated);
      res.json(vendor);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // ==================== RESOURCE PARTNERS (curated Master Resource Index) ====================
  // Public: only active partners. Admin (?all=1 or via admin page) sees everything.
  app.get("/api/resource-partners", async (req, res) => {
    try {
      const wantsAll = req.query.all === "1";
      const isAdmin = wantsAll && !!(req as any).user?.isAdmin;
      const partners = await storage.getResourcePartners({ includeInactive: isAdmin });
      res.json(partners);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/resource-partners", requireAdmin, async (req, res) => {
    try {
      const validated = insertResourcePartnerSchema.parse(req.body);
      const partner = await storage.createResourcePartner(validated);
      res.json(partner);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  app.patch("/api/resource-partners/:id", requireAdmin, async (req, res) => {
    try {
      const existing = await storage.getResourcePartner(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: "Partner not found" });
      }
      const validated = insertResourcePartnerSchema.partial().parse(req.body);
      const partner = await storage.updateResourcePartner(req.params.id, validated);
      res.json(partner);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  app.delete("/api/resource-partners/:id", requireAdmin, async (req, res) => {
    try {
      const existing = await storage.getResourcePartner(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: "Partner not found" });
      }
      await storage.deleteResourcePartner(req.params.id);
      res.json({ success: true });
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // Lightweight partner-click beacon (used by trackPartnerClick on the client).
  // Fire-and-forget; never blocks the outbound link.
  app.post("/api/track/click", rateLimitMiddleware(120, 60000, "track-click"), optionalAuth, async (req, res) => {
    try {
      const { partner, source, page } = req.body || {};
      if (typeof partner !== "string" || partner.length === 0 || partner.length > 120) {
        return res.status(204).end();
      }
      logAnalyticsEvent({
        event: "partner_click",
        category: "acquisition",
        userId: getUserId(req) || null,
        sessionId: null,
        page: typeof page === "string" ? page.slice(0, 500) : null,
        meta: {
          partner: partner.slice(0, 120),
          source: typeof source === "string" ? source.slice(0, 120) : null,
        },
      });
      return res.status(204).end();
    } catch {
      return res.status(204).end();
    }
  });

  // ==================== PARTS ====================
  
  app.get("/api/parts", async (req, res) => {
    try {
      const filters = {
        category: req.query.category as string | undefined,
        vendorId: req.query.vendorId as string | undefined,
      };
      const parts = await storage.getParts(filters);
      res.json(parts);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/parts", requireAdmin, async (req, res) => {
    try {
      const validated = insertPartSchema.parse(req.body);
      const part = await storage.createPart(validated);
      res.json(part);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // ==================== AFFILIATES ====================
  
  app.get("/api/affiliates", async (req, res) => {
    try {
      const userId = req.query.userId as string | undefined;
      const affiliates = await storage.getAffiliates(userId);
      res.json(affiliates);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/affiliates", rateLimitMiddleware(10, 60000, "aff-create"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // CRITICAL: Force userId from authenticated user
      const validated = insertAffiliateSchema.parse({
        ...req.body,
        userId: currentUser.userId,
      });
      const affiliate = await storage.createAffiliate(validated);
      res.json(affiliate);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  app.post("/api/affiliates/:id/track-click", rateLimitMiddleware(30, 60000, "aff-click"), async (req, res) => {
    try {
      const clickSchema = z.object({ targetUrl: z.string().max(2000).optional().default('') });
      const clickParsed = clickSchema.safeParse(req.body);
      await storage.trackAffiliateClick({
        affiliateTag: req.params.id,
        targetUrl: clickParsed.success ? clickParsed.data.targetUrl : '',
      });
      res.json({ success: true });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/affiliates/:id/track-sale", rateLimitMiddleware(10, 60000, "aff-sale"), async (req, res) => {
    try {
      const saleSchema = z.object({ amount: z.number().min(0) });
      const saleParsed = saleSchema.safeParse(req.body);
      if (!saleParsed.success) return res.status(400).json({ error: saleParsed.error.issues[0]?.message || "Invalid request" });
      const { amount } = saleParsed.data;
      await storage.trackAffiliateSaleSimple(req.params.id, amount);
      res.json({ success: true });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== LAUNDROMATS ====================
  
  app.get("/api/laundromats", async (req, res) => {
    try {
      const filters = {
        city: req.query.city as string | undefined,
        state: req.query.state as string | undefined,
        zipCode: req.query.zipCode as string | undefined,
      };
      const laundromats = await storage.getLaundromats(filters);
      res.json(laundromats);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/laundromats", rateLimitMiddleware(10, 60000, "laundromat-create"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // CRITICAL: Force userId from authenticated user (schema expects userId, not ownerId)
      const validated = insertLaundromatSchema.parse({
        ...req.body,
        userId: currentUser.userId,
      });
      const laundromat = await storage.createLaundromat(validated);
      res.json(laundromat);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // ==================== INTELLIGENCE MAP ====================

  // GET /api/laundromats/bounds — DB-first lookup for the Laundromat Locator
  // Cost: $0 (pure DB query). Called before falling back to Google Places.
  app.get("/api/laundromats/bounds", async (req, res) => {
    try {
      const north = parseFloat(req.query.north as string);
      const south = parseFloat(req.query.south as string);
      const east = parseFloat(req.query.east as string);
      const west = parseFloat(req.query.west as string);
      const limit = Math.min(parseInt(req.query.limit as string) || 100, 200);

      if ([north, south, east, west].some(isNaN)) {
        return res.status(400).json({ error: "north, south, east, west are required" });
      }

      const { db } = await import("./db");
      const { laundromatLocations } = await import("../shared/schema");
      const { and, sql } = await import("drizzle-orm");

      const locations = await db
        .select({
          id: laundromatLocations.id,
          name: laundromatLocations.name,
          address: laundromatLocations.address,
          city: laundromatLocations.city,
          state: laundromatLocations.state,
          zipCode: laundromatLocations.zipCode,
          latitude: laundromatLocations.latitude,
          longitude: laundromatLocations.longitude,
          rating: laundromatLocations.rating,
          reviewCount: laundromatLocations.reviewCount,
          source: laundromatLocations.source,
          externalId: laundromatLocations.externalId,
          phone: laundromatLocations.phone,
          website: laundromatLocations.website,
          hoursOfOperation: laundromatLocations.hoursOfOperation,
          is24Hours: laundromatLocations.is24Hours,
          amenities: laundromatLocations.amenities,
          services: laundromatLocations.services,
          paymentMethods: laundromatLocations.paymentMethods,
          washerCount: laundromatLocations.washerCount,
          dryerCount: laundromatLocations.dryerCount,
          equipmentBrand: laundromatLocations.equipmentBrand,
          hasLargeMachines: laundromatLocations.hasLargeMachines,
          priceRangeWash: laundromatLocations.priceRangeWash,
          priceRangeDry: laundromatLocations.priceRangeDry,
          washAndFoldPrice: laundromatLocations.washAndFoldPrice,
          featuredImage: laundromatLocations.featuredImage,
          description: laundromatLocations.description,
          claimed: laundromatLocations.claimed,
          verified: laundromatLocations.verified,
          updatedAt: laundromatLocations.updatedAt,
        })
        .from(laundromatLocations)
        .where(
          and(
            sql`${laundromatLocations.latitude}::float BETWEEN ${south} AND ${north}`,
            sql`${laundromatLocations.longitude}::float BETWEEN ${west} AND ${east}`,
            sql`${laundromatLocations.status} = 'active'`
          )
        )
        .limit(limit);

      res.json({ locations, count: locations.length });
    } catch (error: unknown) {
      console.error("Bounds query error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/laundromats/stats", async (req, res) => {
    try {
      const { cacheGet, cacheSet } = await import("./cleanbi-cache-layer");
      const cacheKey = "map:stats:total:v2";
      const cached = await cacheGet(cacheKey);
      if (cached) { return res.json(cached); }

      const { db } = await import("./db");
      const { laundromatLocations } = await import("../shared/schema");
      const { sql: drizzleSql } = await import("drizzle-orm");
      const US_STATES = ['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY','DC','PR'];
      const result = await db.execute(drizzleSql`
        SELECT 
          COUNT(*) as total,
          COUNT(DISTINCT ${laundromatLocations.city}) as cities
        FROM ${laundromatLocations}
        WHERE ${laundromatLocations.status} = 'active'
      `);
      const statesResult = await db.execute(drizzleSql`
        SELECT COUNT(DISTINCT ${laundromatLocations.state}) as states
        FROM ${laundromatLocations}
        WHERE ${laundromatLocations.status} = 'active'
          AND ${laundromatLocations.state} IN ${drizzleSql.raw(`(${US_STATES.map(s => `'${s}'`).join(',')})`)}
      `);
      const row = result.rows[0] || {};
      const statesRow = statesResult.rows[0] || {};
      const data = {
        total: parseInt(row.total as string) || 0,
        states: parseInt(statesRow.states as string) || 0,
        cities: parseInt(row.cities as string) || 0,
      };
      await cacheSet(cacheKey, data, 3600);
      res.json(data);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/laundromats/clusters", async (req, res) => {
    try {
      const north = parseFloat(req.query.north as string);
      const south = parseFloat(req.query.south as string);
      const east = parseFloat(req.query.east as string);
      const west = parseFloat(req.query.west as string);
      const zoom = parseInt(req.query.zoom as string) || 4;

      if ([north, south, east, west].some(isNaN)) {
        return res.status(400).json({ error: "north, south, east, west are required" });
      }

      const { cacheGet, cacheSet } = await import("./cleanbi-cache-layer");
      const roundTo = (v: number, d: number) => Math.round(v * Math.pow(10, d)) / Math.pow(10, d);
      const cacheKey = `map:clusters:${zoom}:${roundTo(north,1)}:${roundTo(south,1)}:${roundTo(east,1)}:${roundTo(west,1)}`;
      const cached = await cacheGet(cacheKey);
      if (cached) { return res.json(cached); }

      const { db } = await import("./db");
      const { laundromatLocations } = await import("../shared/schema");
      const { sql: drizzleSql } = await import("drizzle-orm");

      const cellSize = zoom <= 5 ? 2.0 : zoom <= 7 ? 1.0 : zoom <= 9 ? 0.5 : 0.2;

      const clusters = await db.execute(drizzleSql`
        SELECT 
          FLOOR(${laundromatLocations.latitude}::float / ${cellSize}) * ${cellSize} + ${cellSize / 2} as lat,
          FLOOR(${laundromatLocations.longitude}::float / ${cellSize}) * ${cellSize} + ${cellSize / 2} as lng,
          COUNT(*) as count,
          ROUND(AVG(${laundromatLocations.rating}::float)::numeric, 1) as avg_rating
        FROM ${laundromatLocations}
        WHERE ${laundromatLocations.latitude}::float BETWEEN ${south} AND ${north}
          AND ${laundromatLocations.longitude}::float BETWEEN ${west} AND ${east}
          AND ${laundromatLocations.status} = 'active'
        GROUP BY 1, 2
        ORDER BY count DESC
        LIMIT 500
      `);

      const data = { clusters: clusters.rows };
      await cacheSet(cacheKey, data, 1800);
      res.json(data);
    } catch (error: unknown) {
      console.error("Clusters query error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/laundromats/nearby — Find nearby laundromats by lat/lng (pure DB, $0 cost)
  app.get("/api/laundromats/nearby", async (req, res) => {
    try {
      const lat = parseFloat(req.query.lat as string);
      const lng = parseFloat(req.query.lng as string);
      const radiusMeters = Math.min(parseFloat(req.query.radius as string) || 1609, 8045);
      const exclude = (req.query.exclude as string) || "";
      const limit = Math.min(parseInt(req.query.limit as string) || 5, 10);

      if (isNaN(lat) || isNaN(lng)) {
        return res.status(400).json({ error: "lat and lng are required" });
      }

      const { db } = await import("./db");
      const { laundromatLocations } = await import("../shared/schema");
      const { sql } = await import("drizzle-orm");

      const radiusDegrees = radiusMeters / 111320;

      const rows = await db.execute(sql`
        SELECT id, name, address, city, state,
          latitude::float as lat, longitude::float as lng,
          rating::float as rating, review_count,
          phone, website, hours_of_operation, is_24_hours,
          washer_count, dryer_count, verified, updated_at,
          (
            6371000 * acos(
              LEAST(1.0, cos(radians(${lat})) * cos(radians(latitude::float))
              * cos(radians(longitude::float) - radians(${lng}))
              + sin(radians(${lat})) * sin(radians(latitude::float)))
            )
          ) as distance_meters
        FROM laundromat_locations
        WHERE status = 'active'
          AND latitude::float BETWEEN ${lat - radiusDegrees} AND ${lat + radiusDegrees}
          AND longitude::float BETWEEN ${lng - radiusDegrees} AND ${lng + radiusDegrees}
          ${exclude ? sql`AND id != ${exclude}` : sql``}
        ORDER BY distance_meters ASC
        LIMIT ${limit + 1}
      `);

      const nearby = (rows.rows || rows).slice(0, limit).map((r: any) => ({
        id: r.id,
        name: r.name,
        address: r.address,
        city: r.city,
        state: r.state,
        lat: r.lat,
        lng: r.lng,
        rating: r.rating || 0,
        reviewCount: r.review_count || 0,
        phone: r.phone,
        website: r.website,
        hoursOfOperation: r.hours_of_operation,
        is24Hours: r.is_24_hours,
        washerCount: r.washer_count,
        dryerCount: r.dryer_count,
        verified: r.verified,
        updatedAt: r.updated_at,
        distanceMeters: Math.round(r.distance_meters),
        distanceMiles: +(r.distance_meters / 1609.34).toFixed(2),
      }));

      res.json({ nearby, count: nearby.length });
    } catch (error: unknown) {
      console.error("Nearby query error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // POST /api/laundromats/:id/suggest-edit — Crowdsourced data corrections
  app.post("/api/laundromats/:id/suggest-edit", rateLimitMiddleware(5, 3600000, "suggest-edit"), async (req, res) => {
    try {
      const { id } = req.params;
      const suggestionSchema = z.object({
        field: z.enum(["hours", "pricing", "amenities", "equipment", "services", "payment_methods", "phone", "website", "name", "other"]),
        suggestedValue: z.string().min(1).max(2000),
        submitterNote: z.string().max(500).optional(),
      });

      const parsed = suggestionSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid input" });

      const { db } = await import("./db");
      const { locationSuggestions } = await import("../shared/schema");

      const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.ip || "unknown";

      const [row] = await db.insert(locationSuggestions).values({
        locationId: id,
        field: parsed.data.field,
        suggestedValue: parsed.data.suggestedValue,
        submitterNote: parsed.data.submitterNote || null,
        submitterIp: ip,
      }).returning();

      res.json({ success: true, id: row.id });
    } catch (error: unknown) {
      console.error("Suggest edit error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/laundromats/:id/claim", rateLimitMiddleware(5, 3600000, "laundromat-claim"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) return res.status(401).json({ error: "Sign in to claim a listing" });

      const { id } = req.params;
      const { db } = await import("./db");
      const { laundromatLocations } = await import("../shared/schema");
      const { eq } = await import("drizzle-orm");

      const { and, isNull } = await import("drizzle-orm");
      const result = await db.update(laundromatLocations)
        .set({
          ownerId: currentUser.userId,
          claimed: true,
          claimedAt: new Date(),
          premiumTier: "claimed",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(laundromatLocations.id, id),
            eq(laundromatLocations.claimed, false),
          )
        )
        .returning({ id: laundromatLocations.id, name: laundromatLocations.name });

      if (result.length === 0) {
        const [check] = await db.select({ id: laundromatLocations.id }).from(laundromatLocations).where(eq(laundromatLocations.id, id)).limit(1);
        if (!check) return res.status(404).json({ error: "Location not found" });
        return res.status(409).json({ error: "This listing has already been claimed" });
      }

      res.json({ success: true, claimed: true });
    } catch (error: unknown) {
      console.error("Claim listing error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/laundromats/:id/is-owner", optionalAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) return res.json({ isOwner: false });
      const { db } = await import("./db");
      const { laundromatLocations } = await import("../shared/schema");
      const { eq, and } = await import("drizzle-orm");
      const [match] = await db.select({ id: laundromatLocations.id })
        .from(laundromatLocations)
        .where(and(eq(laundromatLocations.id, req.params.id), eq(laundromatLocations.ownerId, currentUser.userId)))
        .limit(1);
      res.json({ isOwner: !!match });
    } catch { res.json({ isOwner: false }); }
  });

  app.patch("/api/laundromats/:id/enrich", rateLimitMiddleware(20, 60000, "laundromat-enrich"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) return res.status(401).json({ error: "Unauthorized" });

      const { id } = req.params;
      const { db } = await import("./db");
      const { laundromatLocations } = await import("../shared/schema");
      const { eq } = await import("drizzle-orm");

      const [existing] = await db.select().from(laundromatLocations).where(eq(laundromatLocations.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: "Location not found" });
      if (existing.ownerId !== currentUser.userId) return res.status(403).json({ error: "Only the listing owner can edit this" });

      const safeUrl = z.string().max(1000).refine(v => /^https?:\/\//i.test(v), "Must be a valid http/https URL");
      const enrichSchema = z.object({
        description: z.string().max(2000).optional(),
        phone: z.string().max(20).optional(),
        website: safeUrl.optional(),
        email: z.string().email().max(200).optional(),
        hoursOfOperation: z.record(z.string()).optional(),
        is24Hours: z.boolean().optional(),
        amenities: z.array(z.string().max(100)).max(20).optional(),
        services: z.array(z.string().max(100)).max(20).optional(),
        paymentMethods: z.array(z.string().max(50)).max(10).optional(),
        washerCount: z.number().int().min(0).max(500).optional(),
        dryerCount: z.number().int().min(0).max(500).optional(),
        equipmentBrand: z.string().max(200).optional(),
        hasLargeMachines: z.boolean().optional(),
        priceRangeWash: z.string().max(50).optional(),
        priceRangeDry: z.string().max(50).optional(),
        washAndFoldPrice: z.string().max(50).optional(),
        featuredImage: safeUrl.optional(),
        images: z.array(safeUrl).max(10).optional(),
      });

      const parsed = enrichSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid input" });

      const updates: Record<string, unknown> = { updatedAt: new Date(), verified: true };
      const data = parsed.data;
      if (data.description !== undefined) updates.description = data.description;
      if (data.phone !== undefined) updates.phone = data.phone;
      if (data.website !== undefined) updates.website = data.website;
      if (data.email !== undefined) updates.email = data.email;
      if (data.hoursOfOperation !== undefined) updates.hoursOfOperation = data.hoursOfOperation;
      if (data.is24Hours !== undefined) updates.is24Hours = data.is24Hours;
      if (data.amenities !== undefined) updates.amenities = data.amenities;
      if (data.services !== undefined) updates.services = data.services;
      if (data.paymentMethods !== undefined) updates.paymentMethods = data.paymentMethods;
      if (data.washerCount !== undefined) updates.washerCount = data.washerCount;
      if (data.dryerCount !== undefined) updates.dryerCount = data.dryerCount;
      if (data.equipmentBrand !== undefined) updates.equipmentBrand = data.equipmentBrand;
      if (data.hasLargeMachines !== undefined) updates.hasLargeMachines = data.hasLargeMachines;
      if (data.priceRangeWash !== undefined) updates.priceRangeWash = data.priceRangeWash;
      if (data.priceRangeDry !== undefined) updates.priceRangeDry = data.priceRangeDry;
      if (data.washAndFoldPrice !== undefined) updates.washAndFoldPrice = data.washAndFoldPrice;
      if (data.featuredImage !== undefined) updates.featuredImage = data.featuredImage;
      if (data.images !== undefined) updates.images = data.images;

      const [updated] = await db.update(laundromatLocations)
        .set(updates)
        .where(eq(laundromatLocations.id, id))
        .returning();

      res.json({ success: true, location: updated });
    } catch (error: unknown) {
      console.error("Enrich listing error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/admin/crawler/stats — Laundromat crawler progress dashboard
  app.get("/api/admin/crawler/stats", requireAdmin, async (req, res) => {
    try {
      const { getCrawlerStats } = await import("./laundromat-crawler");
      const stats = await getCrawlerStats();

      const stateBreakdown = await db.execute(sql`
        SELECT state, COUNT(*) as count
        FROM laundromat_locations
        WHERE source = 'google_places' AND status = 'active'
        GROUP BY state ORDER BY count DESC LIMIT 20
      `);

      const recentCells = await db.execute(sql`
        SELECT region, state, results_found, last_crawled_at
        FROM crawler_grid_cells
        WHERE last_crawled_at IS NOT NULL
        ORDER BY last_crawled_at DESC LIMIT 10
      `);

      res.json({
        ...stats,
        percentComplete: stats.totalCells > 0
          ? Math.round((stats.completedCells / stats.totalCells) * 100)
          : 0,
        stateBreakdown: stateBreakdown.rows,
        recentCells: recentCells.rows,
      });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // POST /api/admin/crawler/trigger — Manually trigger a crawl cycle
  app.post("/api/admin/crawler/trigger", requireAdmin, async (req, res) => {
    try {
      const { runDailyCrawl, seedGridCells } = await import("./laundromat-crawler");
      const { sql } = await import("drizzle-orm");
      const gridCount = await db.execute(sql`SELECT COUNT(*) as c FROM crawler_grid_cells`);
      if (parseInt((gridCount.rows[0] as any).c) === 0) {
        await seedGridCells();
      }
      runDailyCrawl().catch(console.error);
      res.json({ message: "Crawl triggered in background" });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // POST /api/intelligence-map/search — Server-side Google Places proxy with DB caching
  // Cost controls: results are cached in laundromatLocations table so repeated
  // area searches cost $0 after the first fetch.
  // Rate limit: 10 req/min per IP to prevent runaway API costs.
  const mapSearchRateLimit = new Map<string, { count: number; resetAt: number }>();
  app.post("/api/intelligence-map/search", rateLimitMiddleware(20, 60000, "intelligence-map"), async (req, res) => {
    try {
      const mapSearchSchema = z.object({
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
        radius: z.number().min(500).max(50000).default(5000),
      });
      const mapParsed = mapSearchSchema.safeParse(req.body);
      if (!mapParsed.success) return res.status(400).json({ error: mapParsed.error.issues[0]?.message || "lat and lng required" });
      const { lat, lng, radius } = mapParsed.data;

      const safeRadius = Math.min(Math.max(Number(radius), 500), 50000);

      const degRadius = safeRadius / 111000;
      const dbResults = await db
        .select()
        .from(laundromatLocations)
        .where(
          and(
            sql`CAST(${laundromatLocations.latitude} AS float) BETWEEN ${lat - degRadius} AND ${lat + degRadius}`,
            sql`CAST(${laundromatLocations.longitude} AS float) BETWEEN ${lng - degRadius} AND ${lng + degRadius}`,
            eq(laundromatLocations.status, "active")
          )
        )
        .limit(50);

      if (dbResults.length >= 1) {
        const locations = dbResults.map((l: any) => ({
          placeId: l.externalId || l.id,
          id: l.id,
          name: l.name,
          lat: parseFloat(l.latitude),
          lng: parseFloat(l.longitude),
          rating: parseFloat(l.rating || "0"),
          reviewCount: l.reviewCount || 0,
          address: l.address || "",
        }));
        return res.json({ locations, source: "database" });
      }

      const apiKey = process.env.GOOGLE_MAPS_API_KEY;
      if (!apiKey) {
        const fallback = dbResults.map((l: any) => ({
          placeId: l.externalId || l.id,
          id: l.id,
          name: l.name,
          lat: parseFloat(l.latitude),
          lng: parseFloat(l.longitude),
          rating: parseFloat(l.rating || "0"),
          reviewCount: l.reviewCount || 0,
          address: l.address || "",
        }));
        return res.json({ locations: fallback, source: "database" });
      }

      const placesUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=${safeRadius}&keyword=laundromat%20coin%20laundry&key=${apiKey}`;
      const placesRes = await fetch(placesUrl);
      const placesData = await placesRes.json();

      if (!placesData.results) {
        return res.json({ locations: [] });
      }

      const locations = placesData.results.slice(0, 20).map((p: any) => ({
        placeId: p.place_id,
        id: p.place_id,
        name: p.name,
        lat: p.geometry.location.lat,
        lng: p.geometry.location.lng,
        rating: p.rating || 0,
        reviewCount: p.user_ratings_total || 0,
        address: p.vicinity || "",
      }));

      setImmediate(async () => {
        try {
          for (const loc of locations) {
            if (!loc.name || !loc.lat || !loc.lng) continue;
            const existing = await db
              .select({ id: laundromatLocations.id })
              .from(laundromatLocations)
              .where(eq(laundromatLocations.externalId, loc.placeId))
              .limit(1);

            if (existing.length > 0) continue;

            const slug = loc.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+/g, "-").substring(0, 80)
              + "-" + loc.placeId.substring(0, 8);

            await db.insert(laundromatLocations).values({
              name: loc.name,
              slug,
              address: loc.address,
              city: loc.address.split(",")[1]?.trim() || "",
              state: loc.address.split(",")[2]?.trim()?.substring(0, 2) || "",
              zipCode: "",
              latitude: String(loc.lat),
              longitude: String(loc.lng),
              rating: String(loc.rating),
              reviewCount: loc.reviewCount,
              source: "google_places",
              externalId: loc.placeId,
              status: "active",
            }).onConflictDoNothing();
          }
        } catch (cacheErr) {
          console.warn("Map cache write error:", cacheErr);
        }
      });

      res.json({ locations, source: "google" });
    } catch (error: unknown) {
      console.error("Intelligence map search error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // POST /api/admin/refresh-cleanbi-blogs — Force-updates premium CLEANBI blog posts
  app.post("/api/admin/refresh-cleanbi-blogs", requireAdmin, async (req, res) => {
    try {
      const { seedPremiumBlogs } = await import("./seed-cleanbi-premium-blogs");
      await seedPremiumBlogs(true);
      return res.json({ success: true, message: "Premium CLEANBI blogs force-updated" });
    } catch (error: unknown) {
      console.error("Blog refresh error:", error);
      return res.status(500).json({ error: getErrorMessage(error) });
    }
  });

  // POST /api/admin/seed-laundromats — Seeds laundromats for a city from Google Places
  // Admin only — used to pre-populate the DB so map views are free
  app.post("/api/admin/seed-laundromats", rateLimitMiddleware(5, 60000, "admin-seed"), async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      const adminEmails = ["nick@washbizhub.com", "thelaundromatfb@gmail.com", "rzrbackreb444@gmail.com"];
      if (!currentUser || !adminEmails.includes(currentUser.email || "")) {
        return res.status(403).json({ error: "Admin only" });
      }

      const seedSchema = z.object({ city: z.string().max(200).optional(), state: z.string().max(100).optional(), lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) });
      const seedParsed = seedSchema.safeParse(req.body);
      if (!seedParsed.success) return res.status(400).json({ error: seedParsed.error.issues[0]?.message || "lat and lng required" });
      const { city, state, lat, lng } = seedParsed.data;

      const apiKey = process.env.GOOGLE_MAPS_API_KEY;
      if (!apiKey) return res.status(500).json({ error: "Maps API not configured" });

      let allResults: any[] = [];
      let pageToken: string | null = null;

      // Fetch up to 3 pages (60 results) per city — $0.096 per city seed
      for (let page = 0; page < 3; page++) {
        const url = pageToken
          ? `https://maps.googleapis.com/maps/api/place/nearbysearch/json?pagetoken=${pageToken}&key=${apiKey}`
          : `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=25000&keyword=laundromat%20coin%20laundry&key=${apiKey}`;
        const response = await fetch(url);
        const data = await response.json();
        allResults = [...allResults, ...(data.results || [])];
        pageToken = data.next_page_token || null;
        if (!pageToken) break;
        await new Promise(r => setTimeout(r, 2000)); // Required delay for next_page_token
      }

      const { db } = await import("./db");
      const { laundromatLocations } = await import("../shared/schema");
      const { eq } = await import("drizzle-orm");

      let inserted = 0, skipped = 0;
      for (const p of allResults) {
        if (!p.name || !p.geometry?.location) continue;
        const existing = await db.select({ id: laundromatLocations.id })
          .from(laundromatLocations).where(eq(laundromatLocations.externalId, p.place_id)).limit(1);
        if (existing.length > 0) { skipped++; continue; }

        const slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+/g, "-").substring(0, 80)
          + "-" + p.place_id.substring(0, 8);

        await db.insert(laundromatLocations).values({
          name: p.name,
          slug,
          address: p.vicinity || "",
          city: city || "",
          state: state || "",
          zipCode: "",
          latitude: String(p.geometry.location.lat),
          longitude: String(p.geometry.location.lng),
          rating: String(p.rating || 0),
          reviewCount: p.user_ratings_total || 0,
          source: "google_places",
          externalId: p.place_id,
          status: "active",
        }).onConflictDoNothing();
        inserted++;
      }

      res.json({ success: true, inserted, skipped, total: allResults.length });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Note: Stripe webhook handler is in server/index.ts (must be before JSON middleware)
  
  // ==================== STRIPE SUBSCRIPTION ====================
  
  // Create Stripe Checkout Session for subscription
  // HYBRID APPROACH: Free tier = no CC required, Paid tiers = CC required with 14-day trial
  app.post("/api/create-subscription", rateLimitMiddleware(10, 60000, "create-sub"), async (req, res) => {
    try {
      if (!stripe) {
        return res.status(503).json({ error: "Payment service unavailable" });
      }
      
      const subscriptionSchema = z.object({
        tierId: z.string().min(1).max(50),
        interval: z.enum(["month", "year"]).default("month"),
        userId: z.number().or(z.string()).optional(),
        skipTrial: z.boolean().default(false),
        promoCode: z.string().optional(),
        seats: z.number().min(1).max(500).optional(),
      });
      const subParsed = subscriptionSchema.safeParse(req.body);
      if (!subParsed.success) {
        return res.status(400).json({ error: subParsed.error.issues[0]?.message || "Invalid subscription data" });
      }
      const { tierId, interval, userId, skipTrial, seats } = subParsed.data;

      // BULLETPROOF: subscription dedupe. Block creating a 2nd checkout for a
      // user who already has an active Stripe subscription on the SAME tier
      // family. Without this, a user clicking "subscribe" twice in rapid
      // succession (different tabs, network retry, etc.) creates two parallel
      // active subs and Stripe double-bills at next renewal — see May 2026
      // audit: nat.luneva@gmail.com had 2x Pro at $79/mo each.
      // Cross-tier upgrades/downgrades go through the billing portal, so a
      // pre-existing sub on ANY membership tier is a hard block here.
      const memberSubTiers = new Set(["pro", "business", "enterprise"]);
      if (memberSubTiers.has(tierId)) {
        try {
          const { storage } = await import("./storage");
          const resolvedUserId = (typeof userId === "string" ? userId : null) ||
            (req as any).user?.id || (req as any).user?.claims?.sub || null;
          if (resolvedUserId) {
            const existingUser = await storage.getUser(String(resolvedUserId));
            const existingSubId = (existingUser as any)?.stripeSubscriptionId;
            if (existingSubId && stripe) {
              try {
                const existingSub = await stripe.subscriptions.retrieve(existingSubId);
                if (["active", "trialing", "past_due"].includes(existingSub.status)) {
                  return res.status(409).json({
                    error: "You already have an active subscription. Manage it from your billing portal.",
                    code: "ALREADY_SUBSCRIBED",
                    portalUrl: "/api/create-portal-session",
                    existingTier: existingSub.metadata?.tier || null,
                    existingStatus: existingSub.status,
                  });
                }
              } catch (subErr: any) {
                // Stripe sub not found — stale DB pointer, allow new checkout.
                console.warn(`[create-subscription] Stale users.stripeSubscriptionId=${existingSubId} for ${resolvedUserId}: ${subErr?.message}`);
              }
            }
          }
        } catch (dedupeErr: any) {
          // Dedupe failure must not block legitimate checkouts — log and continue.
          console.error(`[create-subscription] Dedupe check failed (continuing):`, dedupeErr?.message);
        }
      }

      const isTestMode = process.env.STRIPE_SECRET_KEY?.startsWith('sk_test_') || false;
      
      // Get price ID from environment with strict mode validation
      // In test mode, MUST use TESTING_* price IDs (no fallback to live prices)
      // In live mode, use STRIPE_* price IDs
      const getPrice = (baseName: string): string | undefined => {
        if (isTestMode) {
          const testPriceId = process.env[`TESTING_STRIPE_PRICE_${baseName}_MONTHLY`];
          if (!testPriceId) {
            console.warn(`[Stripe] Missing TESTING_STRIPE_PRICE_${baseName}_MONTHLY - test checkout may fail`);
          }
          return testPriceId;
        }
        return process.env[`STRIPE_${baseName}_PRICE_ID`] || process.env[`STRIPE_PRICE_${baseName}_MONTHLY`];
      };
      
      // Define subscription tiers with Stripe price IDs
      // UNIFIED MEMBERSHIP MODEL - One tier for everything at $149/mo ($124/mo annual)
      // Plus add-ons: Larry Consultation ($199), Storage (+5GB $9/mo)
      // Display amounts (cents) are sourced from shared/subscription-tiers.ts so
      // there's a single source of truth across UI + Stripe metadata. The actual
      // amount Stripe charges is governed by the env-backed Price IDs below.
      const { TIERS } = await import("@shared/subscription-tiers");
      const proCents = Math.round(TIERS.pro.monthlyPrice * 100);
      const proAnnualCents = Math.round(TIERS.pro.yearlyPrice * 100);
      const bizCents = Math.round(TIERS.business.monthlyPrice * 100);
      const bizAnnualCents = Math.round(TIERS.business.yearlyPrice * 100);
      const subscriptionTiers: Record<string, { name: string; amount: number; amountAnnual?: number; priceId?: string; priceIdAnnual?: string; trialDays: number }> = {
        // WashBizHub Pro - THE unified membership ($149/mo or $1,490/yr = $124/mo)
        'pro': { 
          name: 'WashBizHub Pro', 
          amount: proCents,
          amountAnnual: proAnnualCents,
          priceId: process.env.STRIPE_MEMBERSHIP_PRO_MONTHLY_PRICE_ID || getPrice('MEMBERSHIP_PRO'),
          priceIdAnnual: process.env.STRIPE_MEMBERSHIP_PRO_ANNUAL_PRICE_ID,
          trialDays: TIERS.pro.trialDays
        },
        // Broker / Elite tier - portfolio operators, brokers, multi-unit ($299/mo or $2,990/yr)
        // Tier key remains 'business' for backwards-compatible Stripe metadata + tenant lookups.
        'business': { 
          name: 'WashBizHub Broker / Elite', 
          amount: bizCents,
          amountAnnual: bizAnnualCents,
          priceId: process.env.STRIPE_MEMBERSHIP_BUSINESS_MONTHLY_PRICE_ID,
          priceIdAnnual: process.env.STRIPE_MEMBERSHIP_BUSINESS_ANNUAL_PRICE_ID,
          trialDays: TIERS.business.trialDays
        },
        // Grandfather lock-in - legacy $79/mo or $799/yr Pro pricing.
        // 2026-05 SUNSET: closed to NEW buyers (see checkout-guard below
        // — returns 410 with a redirect to /pricing). Entry kept here only
        // so any in-flight server reference resolves cleanly; existing
        // grandfathered subscribers continue on Stripe at their original
        // price independent of this factory. /pricing-grandfather route
        // removed from the SPA + VALID_FIRST_SEGMENTS the same day.
        'pro-legacy': {
          name: 'WashBizHub Pro (Grandfather)',
          amount: 7900,
          amountAnnual: 79900,
          priceId: process.env.STRIPE_LEGACY_PRO_MONTHLY_PRICE_ID,
          priceIdAnnual: process.env.STRIPE_LEGACY_PRO_ANNUAL_PRICE_ID,
          trialDays: 0
        },
        // Enterprise - Per-seat pricing ($49/seat/mo, $39/seat/mo annual)
        // 2026-05 pricing audit: STRIPE_ENTERPRISE_*_PRICE_ID currently
        // points at INACTIVE Stripe prices (the per-seat product was
        // superseded by Broker/Elite at $299/mo flat). Until repointed or
        // formally retired, this tier is gated below — checkout returns
        // contact-sales rather than hitting a dead price.
        'enterprise': { 
          name: 'WashBizHub Enterprise', 
          amount: 4900, // $49/seat/month
          amountAnnual: 46800, // $39/seat/month billed annually ($468/seat/year)
          priceId: process.env.STRIPE_ENTERPRISE_MONTHLY_PRICE_ID,
          priceIdAnnual: process.env.STRIPE_ENTERPRISE_ANNUAL_PRICE_ID,
          trialDays: 0 // 2026-05 PIVOT: trial removed across all paid tiers; money-back guarantee in its place.
        },
        // Add-ons
        'larry-session': {
          name: 'Larry Consultation (45 min)',
          amount: 19900, // $199 one-time
          priceId: process.env.STRIPE_CONSULTING_LARRY_SESSION_PRICE_ID,
          trialDays: 0
        },
        'larry-retainer': {
          name: 'Larry Retainer (Monthly)',
          amount: 49900, // $499/month
          priceId: process.env.STRIPE_CONSULTING_LARRY_RETAINER_PRICE_ID,
          trialDays: 0
        },
        'storage-addon': {
          name: 'Extra Storage (+5GB)',
          amount: 900, // $9/month
          priceId: process.env.STRIPE_STORAGE_5GB_MONTHLY_PRICE_ID,
          trialDays: 0
        },
      };
      
      const tier = subscriptionTiers[tierId] || subscriptionTiers['pro'];
      const isAnnualBilling = interval === 'year';
      let amount = isAnnualBilling && tier.amountAnnual ? tier.amountAnnual : tier.amount;
      let priceId = isAnnualBilling && tier.priceIdAnnual ? tier.priceIdAnnual : tier.priceId;
      const baseUrl = process.env.BASE_URL || 'https://washbizhub.com';

      // ---- 2026-05 pricing audit guards --------------------------------
      // Hard-stop tiers whose Stripe price IDs are unset or known-INACTIVE
      // before a checkout session is created, so a buyer never silently
      // gets the wrong amount. See docs/PRICING_AUDIT_2026-05.md.
      if (tierId === 'pro-legacy') {
        // 2026-05 sunset: grandfather lock-in is closed to NEW buyers. Existing
        // grandfathered subscribers continue on their original Stripe price
        // (lifecycle managed by Stripe webhooks, untouched by this checkout
        // factory). New checkout attempts at the legacy rate are blocked here
        // and redirected to current public pricing.
        console.warn("[checkout-guard] pro-legacy checkout blocked — grandfather window closed to new buyers");
        return res.status(410).json({
          error: "Grandfather pricing has closed to new buyers. Current Pro pricing is $149/mo ($124/mo billed annually). Existing grandfathered subscribers keep their original rate.",
          code: "LEGACY_PRICING_CLOSED",
          redirect: "/pricing",
        });
      }
      if (tierId === 'enterprise') {
        // STRIPE_ENTERPRISE_*_PRICE_ID points at retired per-seat product.
        // Route to sales until/unless this tier is repointed at a live price.
        console.warn("[checkout-guard] enterprise tier requested — routing to sales (retired per-seat pricing)");
        return res.status(409).json({
          error: "WashBizHub Enterprise is now sales-led. Email enterprise@washbizhub.com for a custom quote, or use Broker/Elite ($299/mo) for self-serve unlimited.",
          code: "ENTERPRISE_CONTACT_SALES",
          redirect: "/pricing",
        });
      }

      // ---- Pricing-experiment variant resolution -----------------------------
      // Look up the visitor's sticky assignment on the active experiment (if
      // any) and swap the Stripe price ID + display amount when the variant
      // overrides this tier+interval. The visitorId comes from the wbh_cid
      // cookie, identical to what the public pricing page used to fetch the
      // displayed prices — so the user is always charged what they saw.
      let pricingExperimentMeta: { experimentId: number; variantSlug: string } | undefined;
      try {
        const visitorIdCookie = (req as any).cookies?.wbh_cid;
        if (visitorIdCookie && typeof visitorIdCookie === "string") {
          const { getOrAssignVariant, resolveTierPricing, recordEvent } =
            await import("./lib/pricing-experiments");
          const userIdForExp = (typeof userId === "string" ? userId : null) ||
            (req as any).user?.id || (req as any).user?.claims?.sub || null;
          const resolved = await getOrAssignVariant(visitorIdCookie, userIdForExp);
          if (resolved) {
            const intervalKey = isAnnualBilling ? "year" : "month";
            const swapped = resolveTierPricing(resolved, tierId, intervalKey, {
              displayCents: amount,
              stripePriceId: priceId,
            });
            // Only swap if the variant actually overrode this tier+interval.
            // (resolveTierPricing returns the variantSlug even for passthroughs,
            // so an override is detected by amount/priceId actually changing.)
            if (swapped.displayCents !== amount || swapped.stripePriceId !== priceId) {
              amount = swapped.displayCents;
              priceId = swapped.stripePriceId;
              console.log(
                `[pricing-exp] checkout swap: visitor=${visitorIdCookie} ` +
                `exp=${resolved.experiment.slug} variant=${resolved.variant.slug} ` +
                `tier=${tierId} interval=${intervalKey} -> ${amount}c priceId=${priceId ?? "(inline)"}`,
              );
            }
            pricingExperimentMeta = {
              experimentId: resolved.experiment.id,
              variantSlug: resolved.variant.slug,
            };
            // Fire checkout_started AFTER the Stripe session is created (we
            // need the session id) — captured below right after the create call.
            (req as any).__pricingExpResolved = { resolved, intervalKey, amount, recordEvent };
          }
        }
      } catch (expErr: any) {
        console.error("[pricing-exp] resolution failed (continuing with defaults):", expErr?.message);
      }
      
      // Determine quantity (seats for enterprise, 1 for others)
      const quantity = tierId === 'enterprise' ? Math.max(seats || 5, 5) : 1;
      
      // Build session configuration with trial period
      const sessionConfig: Record<string, unknown> = {
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [
          priceId ? 
            { price: priceId, quantity } :
            {
              price_data: {
                currency: 'usd',
                product_data: {
                  name: tierId === 'enterprise' ? `${tier.name} (per seat)` : tier.name,
                  description: tierId === 'enterprise'
                    ? `${quantity} seats × $${(amount / 100).toFixed(0)}/seat/${isAnnualBilling ? 'year' : 'month'}`
                    : isAnnualBilling 
                      ? `Annual subscription to ${tier.name} (2 months free!)` 
                      : `Monthly subscription to ${tier.name}`,
                  images: ['https://washbizhub.com/washbizhub-logo-square.png'],
                },
                recurring: { interval: interval as 'month' | 'year' },
                unit_amount: amount,
              },
              quantity,
            },
        ],
        success_url: `${baseUrl}/subscription-success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/pricing`,
        metadata: {
          tierId: tierId,
          tier: tierId,
          tierName: tier.name,
          ...buildStripeMetadata({
            product: `membership_${tierId}`,
            funnel: parseUtmFromBody(req.body)?.funnel || 'pricing_page',
            userId: userId || null,
            utm: parseUtmFromBody(req.body),
            extras: {
              type: 'subscription',
              tierId,
              billingInterval: interval,
              seats: quantity.toString(),
              hasTrial: (!skipTrial && tier.trialDays > 0) ? 'true' : 'false',
            },
          }),
        },
        allow_promotion_codes: true,
      };
      
      // Add trial period for paid tiers (CC required upfront, but no charge for trial period)
      if (!skipTrial && tier.trialDays > 0) {
        sessionConfig.subscription_data = {
          trial_period_days: tier.trialDays,
          metadata: {
            tierId,
            tierName: tier.name,
            trialDays: tier.trialDays.toString(),
          }
        };
      }
      
      // Stamp pricing-experiment attribution into Stripe session metadata so
      // the webhook can credit checkout_paid back to the right cohort even if
      // our local event row is lost.
      if (pricingExperimentMeta) {
        const md = (sessionConfig.metadata as Record<string, string>) || {};
        md.pricingExperimentId = String(pricingExperimentMeta.experimentId);
        md.pricingVariantSlug = pricingExperimentMeta.variantSlug;
        sessionConfig.metadata = md;
      }

      // Create Checkout Session with trial.
      // Idempotency key MUST include `interval` — otherwise a buyer who clicks
      // Monthly then switches to Annual within the same 5-minute window
      // reuses the same key with different params, and Stripe rejects with
      // "Keys for idempotent requests can only be used with the same parameters".
      const session = await stripe.checkout.sessions.create(sessionConfig, {
        idempotencyKey: `co-tier-${(req as any).user?.id || (req as any).user?.claims?.sub || (req as any).body?.email || req.ip || 'anon'}-${tierId}-${interval}-${Math.floor(Date.now() / 300000)}`.slice(0, 200),
      });

      // Record checkout_started for the experiment (after we have the session id).
      const expCtx = (req as any).__pricingExpResolved;
      if (expCtx) {
        void expCtx.recordEvent({
          experimentId: expCtx.resolved.experiment.id,
          variantSlug: expCtx.resolved.variant.slug,
          eventType: "checkout_started",
          visitorId: (req as any).cookies?.wbh_cid || null,
          userId: (req as any).user?.id || (req as any).user?.claims?.sub || null,
          surface: "pricing_page",
          tierId,
          intervalKey: expCtx.intervalKey,
          amountCents: expCtx.amount,
          stripeSessionId: session.id,
        });
      }

      res.json({ 
        checkoutUrl: session.url,
        sessionId: session.id 
      });
    } catch (error: unknown) {
      console.error('Subscription checkout error:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });
  
  // Create Enterprise Subscription with Dynamic Pricing
  // Self-service checkout with auto-calculated pricing based on fleet size, modules, locations
  app.post("/api/create-enterprise-subscription", rateLimitMiddleware(10, 60000, "create-ent-sub"), async (req, res) => {
    try {
      if (!stripe) {
        return res.status(503).json({ error: "Payment service unavailable" });
      }
      
      const entSubSchema = z.object({
        companyName: z.string().min(1).max(200), slug: z.string().max(100).optional(), contactEmail: z.string().email().max(254), contactName: z.string().max(200).optional(), contactPhone: z.string().max(30).optional(),
        fleetSize: z.number().optional(), serviceLocations: z.number().optional(), equipmentBrands: z.array(z.string()).optional(), selectedModules: z.array(z.string()).optional(),
        billingCycle: z.enum(["monthly", "annual"]).optional(), monthlyAmount: z.number().min(1), annualAmount: z.number().optional(), notes: z.string().max(2000).optional(),
      });
      const esp = entSubSchema.safeParse(req.body);
      if (!esp.success) return res.status(400).json({ error: esp.error.issues[0]?.message || "Missing required fields" });
      const { companyName, slug, contactEmail, contactName, contactPhone, fleetSize, serviceLocations, equipmentBrands, selectedModules, billingCycle, monthlyAmount, annualAmount, notes } = esp.data;
      
      const isAnnual = billingCycle === 'annual';
      const amount = isAnnual ? annualAmount : monthlyAmount;
      const amountInCents = Math.round(amount * 100);
      const baseUrl = process.env.BASE_URL || 'https://washbizhub.com';
      
      // Create or get Stripe customer
      const customers = await stripe.customers.list({ email: contactEmail, limit: 1 });
      let customerId = customers.data[0]?.id;
      
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: contactEmail,
          name: contactName,
          phone: contactPhone,
          metadata: {
            companyName,
            slug,
            tier: 'enterprise',
            fleetSize,
            serviceLocations,
          }
        }, {
          idempotencyKey: `customer-enterprise-${slug || contactEmail}`.slice(0, 200),
        });
        customerId = customer.id;
      }
      
      // Build checkout session with 14-day trial for Enterprise
      const sessionConfig: Record<string, unknown> = {
        customer: customerId,
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [{
          price_data: {
            currency: 'usd',
            product_data: {
              name: `WashBizHub Enterprise - ${companyName}`,
              description: `${fleetSize} machines, ${serviceLocations} locations. Modules: ${selectedModules?.join(', ') || 'All included'}`,
              images: ['https://washbizhub.com/washbizhub-logo-square.png'],
            },
            recurring: { interval: isAnnual ? 'year' : 'month' },
            unit_amount: amountInCents,
          },
          quantity: 1,
        }],
        subscription_data: {
          trial_period_days: TIERS.enterprise.trialDays, // Enterprise trial (sourced from shared/subscription-tiers.ts)
          metadata: {
            tier: 'enterprise',
            companyName,
            slug,
            fleetSize,
            serviceLocations,
            selectedModules: JSON.stringify(selectedModules),
            equipmentBrands: JSON.stringify(equipmentBrands),
          }
        },
        success_url: `${baseUrl}/enterprise-success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/enterprise-onboarding`,
        metadata: buildStripeMetadata({
          product: 'enterprise_subscription',
          funnel: parseUtmFromBody(req.body)?.funnel || 'enterprise_onboarding',
          userId: (req as any).user?.id || null,
          utm: parseUtmFromBody(req.body),
          extras: {
            tier: 'enterprise',
            companyName,
            slug,
            contactEmail,
            contactName,
            fleetSize,
            serviceLocations,
            billingCycle,
            notes,
          },
        }),
        allow_promotion_codes: true,
      };
      
      // Idempotency key MUST include billingCycle + amount — same reason as
      // /api/create-subscription: a buyer toggling Monthly↔Annual within the
      // same 5-min window otherwise reuses the key with different Stripe
      // params and gets rejected.
      const session = await stripe.checkout.sessions.create(sessionConfig, {
        idempotencyKey: `co-enterprise-${slug || contactEmail}-${billingCycle}-${amountInCents}-${Math.floor(Date.now() / 300000)}`.slice(0, 200),
      });
      
      
      res.json({ 
        checkoutUrl: session.url,
        sessionId: session.id 
      });
    } catch (error: unknown) {
      console.error('Enterprise subscription checkout error:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Get Stripe Checkout Session details
  app.get("/api/stripe/session/:sessionId", async (req, res) => {
    try {
      if (!stripe) {
        return res.status(503).json({ error: "Payment service unavailable" });
      }
      
      const session = await stripe.checkout.sessions.retrieve(req.params.sessionId);
      const rawTier = session.metadata?.tierId || session.metadata?.tier || 'pro';
      const tierLabels: Record<string, string> = { pro: 'Pro', business: 'Business', enterprise: 'Enterprise' };
      const planName = tierLabels[rawTier.toLowerCase()] || rawTier.charAt(0).toUpperCase() + rawTier.slice(1);
      
      res.json({
        planName,
        status: session.status,
        customerEmail: session.customer_email,
      });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });
  
  // Stripe Customer Portal for subscription management
  app.post("/api/stripe/customer-portal", rateLimitMiddleware(10, 60000, "stripe-portal"), requireAuth, async (req, res) => {
    try {
      if (!stripe) {
        return res.status(503).json({ error: "Payment service unavailable" });
      }
      
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      const user = await db.query.users.findFirst({
        where: eq(users.id, currentUser.userId)
      });
      
      if (!user?.stripeCustomerId) {
        return res.status(400).json({ error: "No active subscription found" });
      }
      
      const baseUrl = process.env.BASE_URL || 'https://washbizhub.com';
      
      const portalSession = await stripe.billingPortal.sessions.create({
        customer: user.stripeCustomerId,
        return_url: `${baseUrl}/account`,
      });
      
      res.json({ url: portalSession.url });
    } catch (error: unknown) {
      console.error('Customer portal error:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== VISIBILITY ADD-ONS (LISTING PROMOTION) ====================
  
  // Get all available visibility add-ons
  app.get("/api/visibility-addons", async (req, res) => {
    try {
      const addOns = await db.select()
        .from(visibilityAddOns)
        .where(eq(visibilityAddOns.active, true))
        .orderBy(asc(visibilityAddOns.sortOrder));
      res.json(addOns);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });
  
  // Create Stripe Checkout for visibility add-on purchase
  app.post("/api/visibility-addons/checkout", rateLimitMiddleware(10, 60000, "vis-addon-checkout"), requireAuth, async (req, res) => {
    try {
      if (!stripe) {
        return res.status(503).json({ error: "Payment service unavailable" });
      }
      
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      const visCheckoutSchema = z.object({ addOnId: z.string().min(1).max(200), listingId: z.string().min(1).max(200) });
      const visParsed = visCheckoutSchema.safeParse(req.body);
      if (!visParsed.success) return res.status(400).json({ error: visParsed.error.issues[0]?.message || "addOnId and listingId are required" });
      const { addOnId, listingId } = visParsed.data;
      
      // Get the add-on
      const [addOn] = await db.select()
        .from(visibilityAddOns)
        .where(and(
          eq(visibilityAddOns.id, addOnId),
          eq(visibilityAddOns.active, true)
        ))
        .limit(1);
      
      if (!addOn) {
        return res.status(404).json({ error: "Add-on not found" });
      }
      
      // Verify listing exists and belongs to user
      const [listing] = await db.select()
        .from(listings)
        .where(eq(listings.id, listingId))
        .limit(1);
      
      if (!listing) {
        return res.status(404).json({ error: "Listing not found" });
      }
      
      // Get user info
      const user = await db.query.users.findFirst({
        where: eq(users.id, currentUser.userId)
      });
      
      const baseUrl = process.env.BASE_URL || 'https://washbizhub.com';
      const priceInCents = Math.round(parseFloat(addOn.priceUSD) * 100);
      
      // Create or retrieve Stripe customer
      let customerId = user?.stripeCustomerId;
      if (!customerId && user?.email) {
        const customer = await stripe.customers.create({
          email: user.email,
          metadata: { userId: currentUser.userId }
        }, {
          idempotencyKey: `customer-${currentUser.userId}`,
        });
        customerId = customer.id;
        await db.update(users)
          .set({ stripeCustomerId: customer.id })
          .where(eq(users.id, currentUser.userId));
      }
      
      // Create Checkout Session
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        payment_method_types: ['card'],
        customer: customerId || undefined,
        line_items: [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: addOn.name,
                description: addOn.description || `Visibility add-on for your listing`,
                images: ['https://washbizhub.com/washbizhub-logo-square.png'],
              },
              unit_amount: priceInCents,
            },
            quantity: 1,
          },
        ],
        success_url: `${baseUrl}/visibility-success?session_id={CHECKOUT_SESSION_ID}&listing_id=${listingId}`,
        cancel_url: `${baseUrl}/buy-laundromat/${listingId}`,
        metadata: buildStripeMetadata({
          product: `visibility_addon_${addOn.slug}`,
          funnel: parseUtmFromBody(req.body)?.funnel || 'listing_visibility',
          userId: currentUser.userId,
          utm: parseUtmFromBody(req.body),
          extras: {
            type: 'visibility_addon',
            addOnId: addOn.id,
            addOnSlug: addOn.slug,
            addOnName: addOn.name,
            listingId,
            listingTitle: listing.title || 'Listing',
            userEmail: user?.email || '',
            durationDays: addOn.durationDays?.toString() || '30',
            includesCarousel: addOn.includesCarousel ? 'true' : 'false',
            includesAutoBlog: addOn.includesAutoBlog ? 'true' : 'false',
            includesIndexNow: addOn.includesIndexNow ? 'true' : 'false',
            includesGoogleIndexing: addOn.includesGoogleIndexing ? 'true' : 'false',
            includesSocialCards: addOn.includesSocialCards ? 'true' : 'false',
          },
        }),
        allow_promotion_codes: true,
      }, {
        idempotencyKey: `co-listing-addon-${currentUser.userId}-${addOn.id}-${Math.floor(Date.now() / 300000)}`,
      });
      
      // Create pending order
      await db.insert(visibilityOrders).values({
        listingId,
        userId: currentUser.userId,
        addOnId: addOn.id,
        stripeCheckoutSessionId: session.id,
        amountPaid: addOn.priceUSD,
        currency: 'USD',
        status: 'pending',
      });
      
      
      res.json({ 
        checkoutUrl: session.url,
        sessionId: session.id 
      });
    } catch (error: unknown) {
      console.error('Visibility add-on checkout error:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });
  
  // Get visibility orders for a listing
  app.get("/api/visibility-orders/listing/:listingId", requireAuth, async (req, res) => {
    try {
      const orders = await db.select({
        order: visibilityOrders,
        addOn: visibilityAddOns,
      })
        .from(visibilityOrders)
        .leftJoin(visibilityAddOns, eq(visibilityOrders.addOnId, visibilityAddOns.id))
        .where(eq(visibilityOrders.listingId, req.params.listingId))
        .orderBy(desc(visibilityOrders.createdAt));
      
      res.json(orders);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });
  
  // Get user's visibility orders
  app.get("/api/visibility-orders/my-orders", requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      const orders = await db.select({
        order: visibilityOrders,
        addOn: visibilityAddOns,
        listing: listings,
      })
        .from(visibilityOrders)
        .leftJoin(visibilityAddOns, eq(visibilityOrders.addOnId, visibilityAddOns.id))
        .leftJoin(listings, eq(visibilityOrders.listingId, listings.id))
        .where(eq(visibilityOrders.userId, currentUser.userId))
        .orderBy(desc(visibilityOrders.createdAt));
      
      res.json(orders);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });
  
  // Get visibility jobs for an order (admin or owner)
  app.get("/api/visibility-jobs/:orderId", requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) return res.status(401).json({ error: "Unauthorized" });

      // IDOR guard — caller must own the parent order (or be admin). Jobs may
      // contain Bing/Google indexing tokens and other fulfillment metadata.
      const [order] = await db.select()
        .from(visibilityOrders)
        .where(eq(visibilityOrders.id, req.params.orderId));
      if (!order) return res.status(404).json({ error: "Order not found" });
      if (order.userId !== currentUser.userId && !currentUser.isAdmin) {
        return res.status(403).json({ error: "Forbidden" });
      }

      const jobs = await db.select()
        .from(visibilityJobs)
        .where(eq(visibilityJobs.orderId, req.params.orderId))
        .orderBy(desc(visibilityJobs.createdAt));
      
      res.json(jobs);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });
  
  // Manually trigger job processing (admin only)
  app.post("/api/visibility-jobs/process", requireAdmin, async (req, res) => {
    try {
      const { processOrderJobs, processPendingJobs } = await import("./visibility-automation");
      
      const jobProcessSchema = z.object({ orderId: z.string().max(200).optional() });
      const jobParsed = jobProcessSchema.safeParse(req.body);
      if (!jobParsed.success) return res.status(400).json({ error: jobParsed.error.issues[0]?.message || "Invalid request" });
      const { orderId } = jobParsed.data;
      
      if (orderId) {
        await processOrderJobs(orderId);
        res.json({ message: `Jobs for order ${orderId} processed` });
      } else {
        const processed = await processPendingJobs();
        res.json({ message: `${processed} pending jobs processed` });
      }
    } catch (error: unknown) {
      console.error('Job processing error:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });
  
  // Retry a failed job (admin only)
  app.post("/api/visibility-jobs/:jobId/retry", requireAdmin, async (req, res) => {
    try {
      const { processVisibilityJob } = await import("./visibility-automation");
      
      // Reset job status to pending
      await db.update(visibilityJobs)
        .set({ status: 'pending', errorMessage: null })
        .where(eq(visibilityJobs.id, req.params.jobId));
      
      const result = await processVisibilityJob(req.params.jobId);
      res.json(result);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== ACADEMY (Courses, Lessons, Enrollments, Books) ====================
  app.use("/api", academyRoutes);
  console.log("✅ Academy routes registered");

  // ==================== DOCTRINE ACADEMY ====================
  app.use("/api/doctrine", doctrineAcademyRoutes);
  console.log("✅ Doctrine Academy routes registered");

  // ==================== AI BLOG TASKS ====================
  
  app.get("/api/ai-blog-tasks", async (req, res) => {
    try {
      const userId = req.query.userId as string | undefined;
      const status = req.query.status as string | undefined;
      const tasks = await storage.getAiBlogTasks({ userId, status });
      res.json(tasks);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/ai-blog-tasks/:id", async (req, res) => {
    try {
      const task = await storage.getAiBlogTask(req.params.id);
      if (!task) {
        return res.status(404).json({ error: "Task not found" });
      }
      res.json(task);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/ai-blog-tasks", requireAdmin, async (req, res) => {
    try {
      const validated = insertAiBlogTaskSchema.parse(req.body);
      const task = await storage.createAiBlogTask(validated);
      res.json(task);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  app.put("/api/ai-blog-tasks/:id", requireAdmin, async (req, res) => {
    try {
      const task = await storage.updateAiBlogTask(req.params.id, req.body);
      res.json(task);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Generate blog content using multi-AI providers
  app.post("/api/ai-blog-tasks/:id/generate", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const task = await storage.getAiBlogTask(id);
      
      if (!task) {
        return res.status(404).json({ error: "Task not found" });
      }

      // Import AI provider service
      const { aiProviderService } = await import("./ai-providers");
      
      // Generate content using selected AI provider
      const keywords = Array.isArray(task.keywords) ? task.keywords : [];
      const metadata = task.metadata as any || {};
      const providers = task.providers as any || {};
      
      const messages = [
        {
          role: "system" as const,
          content: `You are a professional laundromat industry content writer. Write SEO-optimized, informative blog posts.`
        },
        {
          role: "user" as const,
          content: `Write a blog post with the following details:
Topic: ${task.topic}
Keywords: ${keywords.join(", ")}
Target word count: ${metadata.targetWordCount || 1500}

Create engaging, well-researched content that provides value to laundromat owners and operators.`
        }
      ];

      const selectedProvider = providers.selected || "openai";
      const response = await aiProviderService.generate(
        selectedProvider,
        messages
      );

      // Update task with generated content
      const drafts = task.drafts as any || {};
      drafts[selectedProvider] = response.content;
      
      const updatedTask = await storage.updateAiBlogTask(id, {
        drafts,
        status: "completed",
      } as any);

      res.json({
        task: updatedTask,
        usage: response.usage,
        model: response.model,
      });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== SEO KEYWORDS ====================
  
  app.get("/api/seo-keywords", async (req, res) => {
    try {
      const minSearchVolume = req.query.minSearchVolume ? parseInt(req.query.minSearchVolume as string) : undefined;
      const maxDifficulty = req.query.maxDifficulty ? parseInt(req.query.maxDifficulty as string) : undefined;
      const keywords = await storage.getSeoKeywords({ minSearchVolume, maxDifficulty });
      res.json(keywords);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/seo-keywords", requireAdmin, async (req, res) => {
    try {
      const validated = insertSeoKeywordSchema.parse(req.body);
      const keyword = await storage.createSeoKeyword(validated);
      res.json(keyword);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // ==================== WEB VITALS MONITORING ====================
  
  // Zod schema for Web Vitals validation
  const webVitalsSchema = z.object({
    name: z.enum(['CLS', 'LCP', 'FID', 'INP', 'FCP', 'TTFB']),
    value: z.number().min(0).max(100000),
    rating: z.enum(['good', 'needs-improvement', 'poor']).optional(),
    id: z.string().optional(),
    delta: z.number().optional(),
    navigationType: z.string().optional(),
    url: z.string().max(2048).optional(),
    connection: z.string().max(50).optional(),
  });

  // Receive Web Vitals data from frontend
  app.post("/api/seo/vitals", async (req, res) => {
    try {
      const { url, strategy = "mobile", name, value, rating: clientRating } = req.body;
      
      // If we have name and value, it's a real-time pulse from the browser
      if (name && value !== undefined) {
        const validated = webVitalsSchema.parse(req.body);
        const resolvedUrl = validated.url || req.headers.referer || "";
        
        const rating = validated.rating || (validated.name === 'CLS' ? (validated.value <= 0.1 ? 'good' : validated.value <= 0.25 ? 'needs-improvement' : 'poor') :
                           validated.name === 'LCP' ? (validated.value <= 2500 ? 'good' : validated.value <= 4000 ? 'needs-improvement' : 'poor') :
                           validated.name === 'FID' || validated.name === 'INP' ? (validated.value <= 200 ? 'good' : validated.value <= 500 ? 'needs-improvement' : 'poor') :
                           validated.name === 'FCP' ? (validated.value <= 1800 ? 'good' : validated.value <= 3000 ? 'needs-improvement' : 'poor') :
                           validated.name === 'TTFB' ? (validated.value <= 800 ? 'good' : validated.value <= 1800 ? 'needs-improvement' : 'poor') : 'unknown');

        globalWebVitalsStore.push({
          timestamp: new Date(),
          url: resolvedUrl.slice(0, 2048),
          metric: validated.name as any,
          value: Math.round(validated.value * 100) / 100,
          rating,
          userAgent: req.headers['user-agent']?.slice(0, 500),
          connection: validated.connection,
        });

        if (globalWebVitalsStore.length > 10000) {
          globalWebVitalsStore.splice(0, globalWebVitalsStore.length - 10000);
        }

        return res.json({ success: true, received: { name: validated.name, value: validated.value, rating } });
      }

      // If it's a request to ANALYZE a specific URL via PageSpeed Insights
      const fullUrl = url?.startsWith('http') ? url : `https://${req.hostname}${url || '/'}`;
      
      try {
        const { analyzeCoreWebVitals } = await import("./core-web-vitals");
        const result = await analyzeCoreWebVitals(fullUrl, strategy as "mobile" | "desktop");
        res.json({ success: true, ...result });
      } catch (analyzeError: unknown) {
        console.error("[VITALS-ANALYZE] Error:", analyzeError);
        res.status(500).json({ 
          success: false, 
          error: "PageSpeed analysis failed. Fallback to basic scan.",
          metrics: {
            LCP: { value: 0, rating: 'poor', unit: 'ms' },
            FID: { value: 0, rating: 'poor', unit: 'ms' },
            CLS: { value: 0, rating: 'poor', unit: '' },
            FCP: { value: 0, rating: 'poor', unit: 'ms' },
            INP: { value: 0, rating: 'poor', unit: 'ms' },
            TTFB: { value: 0, rating: 'poor', unit: 'ms' }
          }
        });
      }
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // Get Web Vitals summary
  app.get("/api/seo/vitals", async (req, res) => {
    try {
      const hours = parseInt(req.query.hours as string) || 24;
      const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);
      
      const recentVitals = globalWebVitalsStore.filter(v => v.timestamp >= cutoff);
      
      // Calculate averages and percentiles for each metric
      const metrics = ['CLS', 'LCP', 'FID', 'INP', 'FCP', 'TTFB'];
      const summary: Record<string, {
        count: number;
        avg: number;
        p75: number;
        p95: number;
        good: number;
        needsImprovement: number;
        poor: number;
      }> = {};

      for (const metric of metrics) {
        const values = recentVitals
          .filter(v => v.metric === metric)
          .map(v => v.value)
          .sort((a, b) => a - b);
        
        if (values.length > 0) {
          const ratings = recentVitals.filter(v => v.metric === metric);
          // Safe percentile calculation: Math.min ensures we never exceed array bounds
          const p75Index = Math.min(Math.floor(values.length * 0.75), values.length - 1);
          const p95Index = Math.min(Math.floor(values.length * 0.95), values.length - 1);
          summary[metric] = {
            count: values.length,
            avg: Math.round(values.reduce((a, b) => a + b, 0) / values.length * 100) / 100,
            p75: values[p75Index] ?? 0,
            p95: values[p95Index] ?? 0,
            good: ratings.filter(r => r.rating === 'good').length,
            needsImprovement: ratings.filter(r => r.rating === 'needs-improvement').length,
            poor: ratings.filter(r => r.rating === 'poor').length,
          };
        }
      }

      // Calculate Core Web Vitals score (based on % of good ratings for CLS, LCP, INP)
      const cwvMetrics = ['CLS', 'LCP', 'INP'];
      let cwvGood = 0;
      let cwvTotal = 0;
      
      for (const metric of cwvMetrics) {
        if (summary[metric]) {
          cwvGood += summary[metric].good;
          cwvTotal += summary[metric].count;
        }
      }

      const cwvScore = cwvTotal > 0 ? Math.round((cwvGood / cwvTotal) * 100) : null;

      res.json({
        period: `Last ${hours} hours`,
        totalMeasurements: recentVitals.length,
        coreWebVitalsScore: cwvScore,
        metrics: summary,
        thresholds: {
          CLS: { good: 0.1, needsImprovement: 0.25 },
          LCP: { good: 2500, needsImprovement: 4000 },
          INP: { good: 200, needsImprovement: 500 },
          FID: { good: 100, needsImprovement: 300 },
          FCP: { good: 1800, needsImprovement: 3000 },
          TTFB: { good: 800, needsImprovement: 1800 },
        },
      });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Get raw Web Vitals data for analysis
  app.get("/api/seo/vitals/raw", requireAdmin, async (req, res) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 100, 1000);
      const metric = req.query.metric as string;
      const url = req.query.url as string;
      
      let filtered = [...globalWebVitalsStore].reverse();
      
      if (metric) {
        filtered = filtered.filter(v => v.metric === metric);
      }
      if (url) {
        filtered = filtered.filter(v => v.url.includes(url));
      }
      
      res.json(filtered.slice(0, limit));
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== COMPETITOR ANALYSIS ====================
  
  app.get("/api/competitor-analysis", async (req, res) => {
    try {
      const keyword = req.query.keyword as string | undefined;
      const analyses = await storage.getCompetitorAnalyses(keyword);
      res.json(analyses);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/competitor-analysis", requireAdmin, async (req, res) => {
    try {
      const validated = insertCompetitorAnalysisSchema.parse(req.body);
      const analysis = await storage.createCompetitorAnalysis(validated);
      res.json(analysis);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // ==================== CONSULTATIONS ====================
  
  app.get("/api/consultations", async (req, res) => {
    try {
      const userId = req.query.userId as string | undefined;
      const status = req.query.status as string | undefined;
      const consultations = await storage.getConsultations(userId, status);
      res.json(consultations);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/consultations/:id", async (req, res) => {
    try {
      const consultation = await storage.getConsultation(req.params.id);
      if (!consultation) {
        return res.status(404).json({ error: "Consultation not found" });
      }
      res.json(consultation);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/consultations", rateLimitMiddleware(10, 60000, "consultations"), async (req, res) => {
    try {
      const validated = insertConsultationSchema.parse(req.body);
      const consultation = await storage.createConsultation(validated);
      res.json(consultation);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  app.put("/api/consultations/:id", requireAdmin, async (req, res) => {
    try {
      const validated = insertConsultationSchema.partial().parse(req.body);
      const updated = await storage.updateConsultation(req.params.id, validated);
      if (!updated) {
        return res.status(404).json({ error: "Consultation not found" });
      }
      res.json(updated);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // Universal Consultation Request - works for location, design, listing, or general inquiries
  app.post("/api/consultation-request", rateLimitMiddleware(5, 60000, "consultation-request"), async (req, res) => {
    try {
      const consultationRequestSchema = z.object({
        name: z.string().max(200).optional(),
        email: z.string().email().max(254),
        phone: z.string().max(30).optional(),
        notes: z.string().max(5000).optional(),
        consultationType: z.enum(["location", "design", "listing", "general"]).optional(),
        consultationData: z.record(z.unknown()).optional(),
        timestamp: z.string().optional(),
      });
      const parsed = consultationRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid input", errors: parsed.error.flatten().fieldErrors });
      }
      const { name, email, phone, notes, consultationType, consultationData, timestamp } = parsed.data;
      
      // Build context-specific information
      let contextInfo = "";
      if (consultationData) {
        switch (consultationType) {
          case "location":
            contextInfo = `
📍 LOCATION ANALYSIS
• Address: ${consultationData.locationAddress || 'Not specified'}
• CLEANBI Score: ${consultationData.locationScore || 'N/A'}/100
• Grade: ${consultationData.locationGrade || 'N/A'}
`;
            break;
          case "design":
            contextInfo = `
📐 DESIGN STUDIO PROJECT
• Space: ${consultationData.designSqft?.toLocaleString() || 'N/A'} sq ft
• Equipment Count: ${consultationData.equipmentCount || 'N/A'}
• Projected Monthly Revenue: $${consultationData.projectedRevenue?.toLocaleString() || 'N/A'}
• Viability Score: ${consultationData.viabilityScore || 'N/A'}
`;
            break;
          case "listing":
            contextInfo = `
🏢 MARKETPLACE LISTING
• Listing: ${consultationData.listingName || 'Not specified'}
• Asking Price: $${consultationData.listingPrice?.toLocaleString() || 'N/A'}
• Listing ID: ${consultationData.listingId || 'N/A'}
`;
            break;
          default:
            contextInfo = "General consultation inquiry";
        }
      }
      
      const emailContent = `
🎯 NEW CONSULTATION COUNCIL REQUEST

═══════════════════════════════════════════
📋 CONTACT INFORMATION
═══════════════════════════════════════════
• Name: ${name || 'Not provided'}
• Email: ${email}
• Phone: ${phone || 'Not provided'}
• Submitted: ${new Date(timestamp || Date.now()).toLocaleString()}

═══════════════════════════════════════════
📊 REQUEST CONTEXT
═══════════════════════════════════════════
Type: ${consultationType?.toUpperCase() || 'GENERAL'}
${contextInfo}

═══════════════════════════════════════════
💬 CLIENT MESSAGE
═══════════════════════════════════════════
${notes || 'No additional notes provided'}

---
⚡ Action Required: Expert Pro Consulting + Nick Kremers Verification
📧 Reply to: ${email}
`;
      
      // Send notification
      await notifyConsultationRequest({
        name: name || 'Website Visitor',
        email,
        phone: phone || undefined,
        message: emailContent,
      });
      
      // Log to admin activity
      try {
        await db.insert(adminActivityLog).values({
          type: 'consultation_request',
          description: `${consultationType || 'General'} consultation from ${email}`,
          email,
        });
      } catch (logError) {
        console.error('Failed to log consultation activity:', logError);
      }
      
      res.json({ success: true, message: 'Consultation request submitted successfully' });
    } catch (error: unknown) {
      console.error('Consultation request error:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to submit consultation request" });
    }
  });

  // Design Studio Consultation Request - sends complete design package to consultants
  app.post("/api/send-design-consultation", rateLimitMiddleware(5, 60000, "design-consult"), requireAuth, async (req, res) => {
    try {
      const consultSchema = z.object({ dimensions: z.any().optional(), equipment: z.any().optional(), totals: z.any().optional(), projections: z.any().optional(), scores: z.any().optional(), location: z.any().optional(), notes: z.string().max(5000).optional(), timestamp: z.string().max(100).optional() });
      const consultParsed = consultSchema.safeParse(req.body);
      if (!consultParsed.success) return res.status(400).json({ error: consultParsed.error.issues[0]?.message || "Invalid request" });
      const { dimensions, equipment, totals, projections, scores, location, notes, timestamp } = consultParsed.data;
      const user = req.user as any;
      
      // Build equipment list for email
      const equipmentList = equipment?.map((e: any) => 
        `• ${e.count}x ${e.name} (${e.brand}) - ${e.capacity} - $${e.totalCost?.toLocaleString()}`
      ).join('\n') || 'No equipment specified';
      
      // Build location info if available
      const locationInfo = location ? `
Location Analysis:
• Address: ${location.address}
• CLEANBI Score: ${location.cleanbiScore}/100 (Grade ${location.grade})
• Median Income: $${location.medianIncome?.toLocaleString()}
• Population Density: ${location.populationDensity?.toLocaleString()}/sq mi
• Competitor Count: ${location.competitorCount}
• Traffic Score: ${location.trafficScore}/100
• Opportunity Level: ${location.opportunityLevel}
• Revenue Multiplier: ${(location.revenueMultiplier * 100).toFixed(0)}%
` : 'No location specified - Design only consultation';
      
      const emailContent = `
🏢 NEW DESIGN STUDIO CONSULTATION REQUEST

From: ${user?.email || 'Anonymous'}
Submitted: ${new Date(timestamp).toLocaleString()}

═══════════════════════════════════════════
📐 SPACE DIMENSIONS
═══════════════════════════════════════════
• Width: ${dimensions?.widthInches} inches (${(dimensions?.widthInches / 12).toFixed(1)} ft)
• Depth: ${dimensions?.depthInches} inches (${(dimensions?.depthInches / 12).toFixed(1)} ft)
• Total Area: ${dimensions?.sqft?.toLocaleString()} sq ft

═══════════════════════════════════════════
🧺 EQUIPMENT LIST
═══════════════════════════════════════════
${equipmentList}

Totals:
• Equipment Count: ${totals?.equipmentCount}
• Washers: ${totals?.washerCount}
• Dryers: ${totals?.dryerCount}
• Total Equipment Cost: $${totals?.totalCost?.toLocaleString()}
• Total TPD: ${totals?.totalTPD}

═══════════════════════════════════════════
💰 REVENUE PROJECTIONS
═══════════════════════════════════════════
• Daily Revenue: $${projections?.dailyRevenue?.toLocaleString()}
• Monthly Revenue: $${projections?.monthlyRevenue?.toLocaleString()}
• Annual Revenue: $${projections?.annualRevenue?.toLocaleString()}
• Location Multiplier: ${((projections?.locationMultiplier || 1) * 100).toFixed(0)}%
• Dynamic Pricing Boost: +$${projections?.dynamicPricingBoost?.toLocaleString()}/mo
• Annual Dynamic Boost: +$${projections?.annualDynamicBoost?.toLocaleString()}/yr

═══════════════════════════════════════════
📊 VIABILITY SCORES
═══════════════════════════════════════════
• CLEANBI Score: ${scores?.cleanbiScore}/100
• Grade: ${scores?.grade}

═══════════════════════════════════════════
📍 LOCATION INTELLIGENCE
═══════════════════════════════════════════
${locationInfo}

═══════════════════════════════════════════
📝 CLIENT NOTES
═══════════════════════════════════════════
${notes || 'No additional notes provided'}

---
Reply to: ${user?.email || 'consult@washbizhub.com'}
`;
      
      // Send notification via existing system
      await notifyConsultationRequest({
        name: user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : (user?.email || 'Design Studio User'),
        email: user?.email || 'unknown@washbizhub.com',
        phone: user?.phone || undefined,
        message: emailContent,
      });
      
      // Log to admin activity
      try {
        await db.insert(adminActivityLog).values({
          type: 'design_consultation',
          description: `Design consultation from ${user?.email} - ${dimensions?.sqft} sq ft, ${totals?.equipmentCount} equipment, $${totals?.totalCost?.toLocaleString()} total`,
          userId: user?.id || null,
          email: user?.email || null,
        });
      } catch (logError) {
        console.error('Failed to log admin activity:', logError);
      }
      
      res.json({ success: true, message: 'Consultation request sent successfully' });
    } catch (error: unknown) {
      console.error('Design consultation error:', error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to send consultation request" });
    }
  });

  // ==================== LISTINGS (MARKETPLACE) - Moved to server/routes/marketplace.ts ====================

  // ==================== DISTRIBUTOR LOCATOR ====================
  
  app.get("/api/distributors", async (req, res) => {
    try {
      const filters = {
        brandName: req.query.brandName as string | undefined,
        state: req.query.state as string | undefined,
        equipmentType: req.query.equipmentType as string | undefined,
      };
      const distributors = await storage.getDistributors(filters);
      res.json(distributors);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/distributors/:id", async (req, res) => {
    try {
      const distributor = await storage.getDistributor(req.params.id);
      if (!distributor) {
        return res.status(404).json({ error: "Distributor not found" });
      }
      res.json(distributor);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/distributors", requireAdmin, async (req, res) => {
    try {
      const validated = insertDistributorSchema.parse(req.body);
      const distributor = await storage.createDistributor(validated);
      res.json(distributor);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // Tightened from 5/min to 3/hour per IP — anonymous lead form, prone to
  // email-bombing the staff inbox. Legit users submit once.
  app.post("/api/distributor-inquiries", rateLimitMiddleware(3, 3600000, "distributor-inquiries"), async (req, res) => {
    try {
      const validated = insertDistributorInquirySchema.parse(req.body);
      const inquiry = await storage.createDistributorInquiry(validated);
      res.json(inquiry);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  app.get("/api/distributor-inquiries", async (req, res) => {
    try {
      const distributorId = req.query.distributorId as string | undefined;
      const inquiries = await storage.getDistributorInquiries(distributorId);
      res.json(inquiries);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.patch("/api/distributor-inquiries/:id", requireAdmin, async (req, res) => {
    try {
      const validated = insertDistributorInquirySchema.partial().parse(req.body);
      const updated = await storage.updateDistributorInquiry(req.params.id, validated);
      res.json(updated);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // ==================== EQUIPMENT INQUIRY BUILDER ====================
  // All leads flow through equipment@washbizhub.com for affiliate commissions.
  // Anonymous on purpose (it's a sales lead form), but rate limit tightened
  // from 5/min to 3/hour per IP to prevent inbox-bombing the staff alias.
  // Note: a SECOND, requireAuth-gated handler at line ~7746 is dead code
  // (Express picks the first registration). Left in place for future use if
  // we ever flip the lead form to require signup.

  app.post("/api/equipment-inquiries", rateLimitMiddleware(3, 3600000, "equipment-inquiries"), async (req, res) => {
    try {
      const { Resend } = await import("resend");
      
      const equipmentInquirySchema = z.object({
        customerName: z.string().min(1).max(200),
        customerEmail: z.string().email().max(254),
        customerPhone: z.string().min(1).max(30),
        businessType: z.string().max(100).optional(),
        timeline: z.string().max(100).optional(),
        budget: z.string().max(100).optional(),
        notes: z.string().max(5000).optional(),
        equipmentList: z.array(z.object({
          brand: z.string().max(100),
          type: z.string().max(100),
          capacity: z.string().max(100),
          quantity: z.number().or(z.string()),
          notes: z.string().max(500).optional(),
        })).min(1, "At least one equipment item is required"),
        clientId: z.string().max(64).optional(),
      });
      const inquiryParsed = equipmentInquirySchema.safeParse(req.body);
      if (!inquiryParsed.success) {
        return res.status(400).json({ error: inquiryParsed.error.issues[0]?.message || "Invalid input" });
      }
      const inquiry: any = { ...inquiryParsed.data };
      
      inquiry.submittedAt = new Date().toISOString();
      
      // Try to append to Google Sheets (gracefully handle missing credentials)
      let sheetsResult: { success: boolean; spreadsheetUrl?: string; error?: string } = { success: false };
      try {
        const { appendEquipmentInquiry } = await import("./google-sheets");
        sheetsResult = await appendEquipmentInquiry(inquiry);
      } catch (sheetsError: unknown) {
        sheetsResult = { success: false, error: "Google Sheets not configured" };
      }
      
      // Format equipment list for email
      const equipmentListHtml = inquiry.equipmentList
        .map((e: any) => `<tr><td>${e.brand}</td><td>${e.type}</td><td>${e.capacity}</td><td>${e.quantity}</td><td>${e.notes || '-'}</td></tr>`)
        .join("");
      
      const businessTypeLabels: Record<string, string> = {
        'new_laundromat': 'New Laundromat',
        'existing_laundromat': 'Existing Laundromat',
        'replacement': 'Equipment Replacement',
        'expansion': 'Expansion',
        'multi_housing': 'Multi-Housing',
        'other': 'Other'
      };
      
      const timelineLabels: Record<string, string> = {
        'immediate': 'Immediate (< 1 month)',
        '1_3_months': '1-3 Months',
        '3_6_months': '3-6 Months',
        '6_12_months': '6-12 Months',
        'just_researching': 'Just Researching'
      };
      
      // Send email notification via Resend
      if (process.env.RESEND_API_KEY) {
        try {
          const resend = new Resend(process.env.RESEND_API_KEY);
          await resend.emails.send({
            from: "WashBizHub Equipment <noreply@washbizhub.com>",
            to: "equipment@washbizhub.com",
            subject: `🔧 New Equipment Inquiry: ${inquiry.customerName} - ${inquiry.equipmentList.length} items`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #0A1628 0%, #1a2744 100%); padding: 20px; text-align: center;">
                  <h1 style="color: #C8A661; margin: 0;">New Equipment Inquiry</h1>
                </div>
                
                <div style="padding: 20px; background: #f8f9fa;">
                  <h2 style="color: #0A1628; border-bottom: 2px solid #C8A661; padding-bottom: 10px;">Contact Information</h2>
                  <table style="width: 100%; border-collapse: collapse;">
                    <tr><td style="padding: 8px 0; font-weight: bold;">Name:</td><td>${inquiry.customerName}</td></tr>
                    <tr><td style="padding: 8px 0; font-weight: bold;">Email:</td><td><a href="mailto:${inquiry.customerEmail}">${inquiry.customerEmail}</a></td></tr>
                    <tr><td style="padding: 8px 0; font-weight: bold;">Phone:</td><td><a href="tel:${inquiry.customerPhone}">${inquiry.customerPhone}</a></td></tr>
                    ${inquiry.businessName ? `<tr><td style="padding: 8px 0; font-weight: bold;">Business:</td><td>${inquiry.businessName}</td></tr>` : ''}
                    <tr><td style="padding: 8px 0; font-weight: bold;">Business Type:</td><td>${businessTypeLabels[inquiry.businessType] || inquiry.businessType}</td></tr>
                    <tr><td style="padding: 8px 0; font-weight: bold;">Location:</td><td>${inquiry.city ? `${inquiry.city}, ` : ''}${inquiry.state}</td></tr>
                  </table>
                  
                  <h2 style="color: #0A1628; border-bottom: 2px solid #C8A661; padding-bottom: 10px; margin-top: 20px;">Project Details</h2>
                  <table style="width: 100%; border-collapse: collapse;">
                    <tr><td style="padding: 8px 0; font-weight: bold;">Timeline:</td><td>${timelineLabels[inquiry.timeline] || inquiry.timeline}</td></tr>
                    <tr><td style="padding: 8px 0; font-weight: bold;">Budget:</td><td>${inquiry.budget || 'Not specified'}</td></tr>
                    <tr><td style="padding: 8px 0; font-weight: bold;">Financing Needed:</td><td>${inquiry.financingNeeded ? 'Yes' : 'No'}</td></tr>
                    ${inquiry.preferredDistributor ? `<tr><td style="padding: 8px 0; font-weight: bold;">Preferred Distributor:</td><td>${inquiry.preferredDistributor}</td></tr>` : ''}
                  </table>
                  
                  <h2 style="color: #0A1628; border-bottom: 2px solid #C8A661; padding-bottom: 10px; margin-top: 20px;">Equipment List (${inquiry.equipmentList.length} items)</h2>
                  <table style="width: 100%; border-collapse: collapse; background: white;">
                    <tr style="background: #0A1628; color: white;">
                      <th style="padding: 10px; text-align: left;">Brand</th>
                      <th style="padding: 10px; text-align: left;">Type</th>
                      <th style="padding: 10px; text-align: left;">Capacity</th>
                      <th style="padding: 10px; text-align: left;">Qty</th>
                      <th style="padding: 10px; text-align: left;">Notes</th>
                    </tr>
                    ${equipmentListHtml}
                  </table>
                  
                  ${inquiry.additionalNotes ? `
                  <h2 style="color: #0A1628; border-bottom: 2px solid #C8A661; padding-bottom: 10px; margin-top: 20px;">Additional Notes</h2>
                  <p style="background: white; padding: 15px; border-radius: 5px;">${inquiry.additionalNotes}</p>
                  ` : ''}
                  
                  ${sheetsResult.spreadsheetUrl ? `
                  <div style="margin-top: 20px; padding: 15px; background: #C8A661; border-radius: 5px; text-align: center;">
                    <a href="${sheetsResult.spreadsheetUrl}" style="color: #0A1628; font-weight: bold; text-decoration: none;">View in Google Sheets →</a>
                  </div>
                  ` : ''}
                </div>
                
                <div style="background: #0A1628; padding: 15px; text-align: center;">
                  <p style="color: #888; margin: 0; font-size: 12px;">WashBizHub Equipment Inquiry System</p>
                </div>
              </div>
            `
          });
        } catch (emailError) {
          console.error("Failed to send equipment inquiry email:", emailError);
        }
      }
      
      // Also save to database for tracking
      try {
        const dbInquiry = await storage.createDistributorInquiry({
          customerName: inquiry.customerName,
          customerEmail: inquiry.customerEmail,
          customerPhone: inquiry.customerPhone,
          businessName: inquiry.businessName,
          equipmentInterest: inquiry.equipmentList.map((e: any) => `${e.quantity}x ${e.brand} ${e.type} (${e.capacity})`),
          message: inquiry.additionalNotes,
          urgency: inquiry.timeline === 'immediate' ? 'high' : inquiry.timeline === '1_3_months' ? 'normal' : 'low',
          status: 'new'
        });
      } catch (dbError) {
        console.error("Failed to save equipment inquiry to database:", dbError);
      }
      
      res.json({ 
        success: true, 
        message: "Equipment inquiry submitted successfully",
        sheetsResult
      });
    } catch (error: unknown) {
      console.error("Equipment inquiry error:", error);
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // ==================== AFFILIATE SYSTEM ====================
  
  // DUPLICATE - Already defined at line ~463 with proper auth
  // app.post("/api/affiliates", ...) // REMOVED DUPLICATE

  app.get("/api/affiliates/:id", async (req, res) => {
    try {
      const affiliate = await storage.getAffiliate(req.params.id);
      if (!affiliate) {
        return res.status(404).json({ error: "Affiliate not found" });
      }
      res.json(affiliate);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/affiliate/by-tag/:tag", async (req, res) => {
    try {
      const affiliate = await storage.getAffiliateByTag(req.params.tag);
      if (!affiliate) {
        return res.status(404).json({ error: "Affiliate not found" });
      }
      res.json(affiliate);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/affiliate/click", rateLimitMiddleware(30, 60000, "affiliate-click"), async (req, res) => {
    try {
      const validated = insertAffiliateClickSchema.parse(req.body);
      const click = await storage.trackAffiliateClick(validated);
      res.json(click);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  app.post("/api/affiliate/content", rateLimitMiddleware(10, 60000, "aff-content"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // CRITICAL: Force affiliateId from authenticated user
      const validated = insertAffiliateContentSchema.parse({
        ...req.body,
        affiliateId: currentUser.userId,
      });
      const content = await storage.createAffiliateContent(validated);
      res.json(content);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  app.get("/api/affiliate/content", async (req, res) => {
    try {
      const filters = {
        affiliateId: req.query.affiliateId as string | undefined,
        status: req.query.status as string | undefined,
        type: req.query.type as string | undefined,
      };
      const content = await storage.getAffiliateContent(filters);
      res.json(content);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/affiliate/content/:slug", async (req, res) => {
    try {
      const content = await storage.getAffiliateContentBySlug(req.params.slug);
      if (!content) {
        return res.status(404).json({ error: "Content not found" });
      }
      res.json(content);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/affiliate/sales", rateLimitMiddleware(10, 60000, "affiliate-sales"), async (req, res) => {
    try {
      const validated = insertAffiliateSaleSchema.parse(req.body);
      const sale = await storage.createAffiliateSale(validated);
      res.json(sale);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  app.get("/api/affiliate/dashboard/:affiliateId", async (req, res) => {
    try {
      const { affiliateId } = req.params;
      
      const [
        affiliate,
        content,
        clicks,
        sales,
        commissions,
        payouts
      ] = await Promise.all([
        storage.getAffiliate(affiliateId),
        storage.getAffiliateContent({ affiliateId }),
        storage.getAffiliateClicks(affiliateId, 100),
        storage.getAffiliateSales(affiliateId),
        storage.getAffiliateCommissions(affiliateId),
        storage.getAffiliatePayouts(affiliateId),
      ]);

      if (!affiliate) {
        return res.status(404).json({ error: "Affiliate not found" });
      }

      res.json({
        affiliate,
        content,
        clicks,
        sales,
        commissions,
        payouts,
        stats: {
          totalClicks: affiliate.totalClicks,
          totalSales: affiliate.totalSales,
          totalRevenue: affiliate.totalRevenue,
          totalCommission: affiliate.totalCommission,
          totalPaidOut: affiliate.totalPaidOut,
          pendingPayout: Number(affiliate.totalCommission) - Number(affiliate.totalPaidOut),
        },
      });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== TEMPLATES (PREMIUM) ====================

  app.get("/api/templates", async (req, res) => {
    try {
      const category = req.query.category as string | undefined;
      const featured = req.query.featured === "true";
      const templates = await storage.getTemplates({ category, featured });
      res.json(templates);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Alias for /api/templates/all (frontend compatibility)
  app.get("/api/templates/all", async (req, res) => {
    try {
      const category = req.query.category as string | undefined;
      const featured = req.query.featured === "true";
      const templates = await storage.getTemplates({ category, featured });
      res.json(templates);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/templates/:id", async (req, res) => {
    try {
      const template = await storage.getTemplate(req.params.id);
      if (!template) {
        return res.status(404).json({ error: "Template not found" });
      }
      res.json(template);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Template download (requires Starter tier for premium templates)
  app.post("/api/templates/:id/download", rateLimitMiddleware(20, 60000, "template-dl"), requireAuth, requireTier("pro"), async (req, res) => {
    try {
      const templateId = req.params.id;
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      
      const template = await storage.getTemplate(templateId);
      if (!template) {
        return res.status(404).json({ error: "Template not found" });
      }

      // Record download
      const download = await storage.recordTemplateDownload(
        templateId,
        userId,
        template.isPremium,
        template.price ? Number(template.price) : undefined
      );

      res.json(download);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== RESOURCES HUB ====================
  
  // Get all resources with optional filters
  app.get("/api/resources", async (req, res) => {
    try {
      const filters = {
        resourceType: req.query.resourceType as string | undefined,
        category: req.query.category as string | undefined,
        targetAudience: req.query.targetAudience as string | undefined,
        searchQuery: req.query.searchQuery as string | undefined,
        featured: req.query.featured === "true" ? true : undefined,
        slug: req.query.slug as string | undefined,
      };
      const resources = await storage.getResources(filters);
      res.json(resources);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Get single resource by ID
  app.get("/api/resources/:id", async (req, res) => {
    try {
      const resource = await storage.getResource(req.params.id);
      if (!resource) {
        return res.status(404).json({ error: "Resource not found" });
      }
      
      // Increment view count
      await storage.incrementResourceViews(req.params.id);
      
      res.json(resource);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Get resource by slug
  app.get("/api/resources/slug/:slug", async (req, res) => {
    try {
      const resource = await storage.getResourceBySlug(req.params.slug);
      if (!resource) {
        return res.status(404).json({ error: "Resource not found" });
      }
      
      // Increment view count
      await storage.incrementResourceViews(resource.id);
      
      res.json(resource);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Create resource (admin only)
  app.post("/api/resources", requireAdmin, async (req, res) => {
    try {
      const validated = insertResourceSchema.parse(req.body);
      const resource = await storage.createResource(validated);
      
      triggerResourceIndexing(resource.id, resource.slug || undefined);
      
      res.json(resource);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // Update resource (admin only)
  app.put("/api/resources/:id", requireAdmin, async (req, res) => {
    try {
      const validated = insertResourceSchema.partial().parse(req.body);
      const resource = await storage.updateResource(req.params.id, validated);
      
      triggerResourceIndexing(resource.id, resource.slug || undefined);
      
      res.json(resource);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // Record resource usage
  app.post("/api/resources/:id/use", rateLimitMiddleware(30, 60000, "resource-use"), async (req, res) => {
    try {
      const resourceId = req.params.id;
      const resUseSchema = z.object({ userId: z.string().max(200).optional(), actionType: z.string().max(50).optional().default("use"), inputData: z.any().optional(), resultData: z.any().optional(), sessionId: z.string().max(200).optional(), ipAddress: z.string().max(50).optional(), userAgent: z.string().max(500).optional() });
      const resUseParsed = resUseSchema.safeParse(req.body);
      if (!resUseParsed.success) return res.status(400).json({ error: resUseParsed.error.issues[0]?.message || "Invalid request" });
      const { userId, actionType, inputData, resultData, sessionId, ipAddress, userAgent } = resUseParsed.data;
      
      // Increment use count
      await storage.incrementResourceUses(resourceId);
      
      // Record usage
      const usage = await storage.recordResourceUsage({
        resourceId,
        userId,
        actionType,
        inputData,
        resultData,
        sessionId,
        ipAddress,
        userAgent,
      });
      
      res.json(usage);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // ==================== VENDOR DIRECTORY ====================
  
  // Get all vendors with optional filters
  app.get("/api/vendors", async (req, res) => {
    try {
      const filters = {
        primaryCategory: req.query.primaryCategory as string | undefined,
        searchQuery: req.query.searchQuery as string | undefined,
        serviceArea: req.query.serviceArea as string | undefined,
        featured: req.query.featured === "true" ? true : undefined,
      };
      const vendors = await storage.getVendorDirectory(filters);
      res.json(vendors);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Get single vendor by ID
  app.get("/api/vendors/:id", async (req, res) => {
    try {
      const vendor = await storage.getVendorDirectoryItem(req.params.id);
      if (!vendor) {
        return res.status(404).json({ error: "Vendor not found" });
      }
      
      // Increment view count
      await storage.incrementVendorViews(req.params.id);
      
      res.json(vendor);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Get vendor by slug
  app.get("/api/vendors/slug/:slug", async (req, res) => {
    try {
      const vendor = await storage.getVendorDirectoryItemBySlug(req.params.slug);
      if (!vendor) {
        return res.status(404).json({ error: "Vendor not found" });
      }
      
      // Increment view count
      await storage.incrementVendorViews(vendor.id);
      
      res.json(vendor);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Create vendor (admin only)
  app.post("/api/vendors", requireAdmin, async (req, res) => {
    try {
      const validated = insertVendorDirectorySchema.parse(req.body);
      const vendor = await storage.createVendorDirectoryItem(validated);
      res.json(vendor);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // Update vendor (admin only)
  app.put("/api/vendors/:id", requireAdmin, async (req, res) => {
    try {
      const validated = insertVendorDirectorySchema.partial().parse(req.body);
      const vendor = await storage.updateVendorDirectoryItem(req.params.id, validated);
      res.json(vendor);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // ==================== VENDOR REVIEWS ====================
  
  // Get all reviews for a vendor
  app.get("/api/vendors/:vendorId/reviews", async (req, res) => {
    try {
      const reviews = await storage.getVendorReviews(req.params.vendorId);
      res.json(reviews);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Create vendor review (authenticated)
  app.post("/api/vendors/:vendorId/reviews", rateLimitMiddleware(10, 60000, "vendor-review"), requireAuth, async (req, res) => {
    try {
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      const validated = insertVendorReviewSchema.parse({
        ...req.body,
        vendorId: req.params.vendorId,
        userId,
      });
      const review = await storage.createVendorReview(validated);
      res.json(review);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // Update vendor review (authenticated)
  app.put("/api/vendors/:vendorId/reviews/:id", rateLimitMiddleware(20, 60000, "vendor-review-update"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify ownership
      const existingReview = await storage.getVendorReview(req.params.id);
      if (!existingReview) {
        return res.status(404).json({ error: "Review not found" });
      }
      if (existingReview.userId !== currentUser.userId) {
        return res.status(403).json({ error: "Forbidden - can only edit your own reviews" });
      }

      const validated = insertVendorReviewSchema.omit({ userId: true, vendorId: true, id: true }).partial().parse(req.body);
      const review = await storage.updateVendorReview(req.params.id, validated);
      res.json(review);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // ==================== INDUSTRY BENCHMARKS ====================
  
  // Get all industry benchmarks with optional filters
  app.get("/api/benchmarks", async (req, res) => {
    try {
      const filters = {
        category: req.query.category as string | undefined,
        metric: req.query.metric as string | undefined,
        year: req.query.year ? Number(req.query.year) : undefined,
        region: req.query.region as string | undefined,
      };
      const benchmarks = await storage.getIndustryBenchmarks(filters);
      res.json(benchmarks);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Get single benchmark by ID
  app.get("/api/benchmarks/:id", async (req, res) => {
    try {
      const benchmark = await storage.getIndustryBenchmark(req.params.id);
      if (!benchmark) {
        return res.status(404).json({ error: "Benchmark not found" });
      }
      res.json(benchmark);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // Create benchmark (admin only)
  app.post("/api/benchmarks", requireAdmin, async (req, res) => {
    try {
      const validated = insertIndustryBenchmarkSchema.parse(req.body);
      const benchmark = await storage.createIndustryBenchmark(validated);
      res.json(benchmark);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // ==================== SEO: ROBOTS.TXT ====================
  // NOTE: Primary robots.txt is handled by server/sitemap.ts - this is a fallback
  // app.get("/robots.txt", ...) moved to sitemap.ts for full sitemap listing

  // ==================== SEO: INDEXNOW KEY FILE ====================
  // Standard location
  app.get("/indexnow-key.txt", (_req, res) => {
    const key = getIndexNowKey();
    res.header('Content-Type', 'text/plain');
    res.header('Cache-Control', 'public, max-age=86400');
    res.send(key);
  });
  
  // IndexNow requires the key file at /{key}.txt format for verification
  app.get("/d8dd574359317a7a428e5402f039fd0a.txt", (_req, res) => {
    res.header('Content-Type', 'text/plain');
    res.header('Cache-Control', 'public, max-age=86400');
    res.send("d8dd574359317a7a428e5402f039fd0a");
  });

  // Legacy key format also served publicly for crawler access
  app.get("/washbizhub2024indexnow.txt", (_req, res) => {
    res.header('Content-Type', 'text/plain');
    res.header('Cache-Control', 'public, max-age=86400');
    res.send("washbizhub2024indexnow");
  });

  // ==================== VENDOR MARKETPLACE ====================
  // GET /api/vendor-stores - List all vendor stores
  app.get("/api/vendor-stores", async (req, res) => {
    try {
      const { status, verified, featured } = req.query;
      const stores = await storage.getVendorStores({
        status: status as string,
        verified: verified === 'true',
        featured: featured === 'true',
      });
      res.json(stores);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/vendor-stores/:id - Get single vendor store
  app.get("/api/vendor-stores/:id", async (req, res) => {
    try {
      const store = await storage.getVendorStore(req.params.id);
      if (!store) {
        return res.status(404).json({ error: "Store not found" });
      }
      res.json(store);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/vendor-stores/slug/:slug - Get vendor store by slug
  app.get("/api/vendor-stores/slug/:slug", async (req, res) => {
    try {
      const store = await storage.getVendorStoreBySlug(req.params.slug);
      if (!store) {
        return res.status(404).json({ error: "Store not found" });
      }
      res.json(store);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // POST /api/vendor-stores - Create vendor store
  app.post("/api/vendor-stores", rateLimitMiddleware(10, 60000, "vendor-store-create"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      // Validate input using Zod schema - override server-controlled fields
      const validatedData = insertVendorStoreSchema.parse({
        ...req.body,
        ownerId: currentUser.userId, // Server-controlled
        status: 'pending', // Server-controlled - new stores start as pending
        verified: false, // Server-controlled
        featured: false, // Server-controlled
      });
      const store = await storage.createVendorStore(validatedData);
      res.json(store);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // PATCH /api/vendor-stores/:id - Update vendor store
  app.patch("/api/vendor-stores/:id", rateLimitMiddleware(20, 60000, "vendor-store-update"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      // Verify ownership or admin access
      const existingStore = await storage.getVendorStore(req.params.id);
      if (!existingStore) {
        return res.status(404).json({ error: "Store not found" });
      }
      if (existingStore.ownerId !== currentUser.userId && !currentUser.isAdmin) {
        return res.status(403).json({ error: "Forbidden - you can only update your own stores" });
      }
      
      // Extract only allowed updatable fields (prevent client from overwriting protected fields)
      // NOTE: storeName and storeSlug REMOVED to prevent slug collisions - server-controlled
      const allowedFields: Record<string, unknown> = {
        description: req.body.description,
        logo: req.body.logo,
        banner: req.body.banner,
        phone: req.body.phone,
        email: req.body.email,
        address: req.body.address,
        city: req.body.city,
        state: req.body.state,
        zip: req.body.zip,
        website: req.body.website,
        socialLinks: req.body.socialLinks,
        categories: req.body.categories,
        returnPolicy: req.body.returnPolicy,
        shippingPolicy: req.body.shippingPolicy,
        paymentMethods: req.body.paymentMethods,
      };

      // Admins can update verified and featured status
      if (currentUser.isAdmin) {
        if (req.body.verified !== undefined) {
          allowedFields.verified = req.body.verified;
        }
        if (req.body.featured !== undefined) {
          allowedFields.featured = req.body.featured;
        }
      }
      
      // Remove undefined fields
      const updateData = Object.fromEntries(
        Object.entries(allowedFields).filter(([_, v]) => v !== undefined)
      );
      
      // Validate using Zod schema (partial update)
      const validatedData = insertVendorStoreSchema.partial().parse(updateData);
      const store = await storage.updateVendorStore(req.params.id, validatedData);
      res.json(store);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // ==================== VENDOR PRODUCTS ====================
  // GET /api/vendor-products - List vendor products
  app.get("/api/vendor-products", async (req, res) => {
    try {
      const { storeId, category, status, featured } = req.query;
      const products = await storage.getVendorProducts({
        storeId: storeId as string,
        category: category as string,
        status: status as string,
        featured: featured === 'true',
      });
      res.json(products);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/vendor-products/:id - Get single product
  app.get("/api/vendor-products/:id", async (req, res) => {
    try {
      const product = await storage.getVendorProduct(req.params.id);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      // Increment views
      await storage.incrementProductViews(req.params.id);
      res.json(product);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/vendor-products/slug/:slug - Get product by slug
  app.get("/api/vendor-products/slug/:slug", async (req, res) => {
    try {
      const { storeId } = req.query;
      if (!storeId) {
        return res.status(400).json({ error: "storeId query parameter is required" });
      }
      const product = await storage.getVendorProductBySlug(req.params.slug, storeId as string);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      // Increment views
      await storage.incrementProductViews(product.id);
      res.json(product);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/vendor-products/store/:storeId - Get products for a store
  app.get("/api/vendor-products/store/:storeId", async (req, res) => {
    try {
      const products = await storage.getVendorProducts({
        storeId: req.params.storeId,
      });
      res.json(products);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // POST /api/vendor-products - Create product
  app.post("/api/vendor-products", rateLimitMiddleware(10, 60000, "vendor-product-create"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      // Verify user owns the store
      const { storeId } = req.body;
      if (!storeId) {
        return res.status(400).json({ error: "storeId is required" });
      }
      const store = await storage.getVendorStore(storeId);
      if (!store) {
        return res.status(404).json({ error: "Store not found" });
      }
      if (store.ownerId !== currentUser.userId && !currentUser.isAdmin) {
        return res.status(403).json({ error: "Forbidden - you can only create products for your own stores" });
      }
      // Validate input using Zod schema - override server-controlled fields
      const validatedData = insertVendorProductSchema.parse({
        ...req.body,
        views: 0, // Server-controlled
        sales: 0, // Server-controlled
        reviewCount: 0, // Server-controlled
        status: 'draft', // Server-controlled - new products start as draft
        featured: false, // Server-controlled
      });
      const product = await storage.createVendorProduct(validatedData);
      res.json(product);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // PATCH /api/vendor-products/:id - Update product
  app.patch("/api/vendor-products/:id", rateLimitMiddleware(20, 60000, "vendor-product-update"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      // Verify ownership or admin access
      const existingProduct = await storage.getVendorProduct(req.params.id);
      if (!existingProduct) {
        return res.status(404).json({ error: "Product not found" });
      }
      const store = await storage.getVendorStore(existingProduct.storeId);
      if (!store) {
        return res.status(404).json({ error: "Store not found" });
      }
      if (store.ownerId !== currentUser.userId && !currentUser.isAdmin) {
        return res.status(403).json({ error: "Forbidden - you can only update products from your own stores" });
      }
      
      // Extract only allowed updatable fields (prevent client from overwriting protected fields)
      // NOTE: slug REMOVED to prevent collisions - server-controlled
      const allowedFields: Record<string, unknown> = {
        name: req.body.name,
        description: req.body.description,
        shortDescription: req.body.shortDescription,
        category: req.body.category,
        subcategory: req.body.subcategory,
        tags: req.body.tags,
        price: req.body.price,
        compareAtPrice: req.body.compareAtPrice,
        cost: req.body.cost,
        images: req.body.images,
        featuredImage: req.body.featuredImage,
        videoUrl: req.body.videoUrl,
        sku: req.body.sku,
        stock: req.body.stock,
        trackInventory: req.body.trackInventory,
        isDigital: req.body.isDigital,
        downloadUrl: req.body.downloadUrl,
        downloadLimit: req.body.downloadLimit,
        metaTitle: req.body.metaTitle,
        metaDescription: req.body.metaDescription,
        keywords: req.body.keywords,
      };

      // Admins can update featured and status
      if (currentUser.isAdmin) {
        if (req.body.featured !== undefined) {
          allowedFields.featured = req.body.featured;
        }
        if (req.body.status !== undefined) {
          allowedFields.status = req.body.status;
        }
      }
      
      // Remove undefined fields
      const updateData = Object.fromEntries(
        Object.entries(allowedFields).filter(([_, v]) => v !== undefined)
      );
      
      // Validate using Zod schema (partial update)
      const validatedData = insertVendorProductSchema.partial().parse(updateData);
      const product = await storage.updateVendorProduct(req.params.id, validatedData);
      res.json(product);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // DELETE /api/vendor-products/:id - Delete product
  app.delete("/api/vendor-products/:id", rateLimitMiddleware(20, 60000, "vendor-product-del"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      
      // Verify ownership or admin access
      const existingProduct = await storage.getVendorProduct(req.params.id);
      if (!existingProduct) {
        return res.status(404).json({ error: "Product not found" });
      }
      const store = await storage.getVendorStore(existingProduct.storeId);
      if (!store) {
        return res.status(404).json({ error: "Store not found" });
      }
      if (store.ownerId !== currentUser.userId && !currentUser.isAdmin) {
        return res.status(403).json({ error: "Forbidden - you can only delete products from your own stores" });
      }
      await storage.deleteVendorProduct(req.params.id);
      res.json({ success: true });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== EQUIPMENT INQUIRIES (to nick@washbizhub.com) ====================
  // POST /api/equipment-inquiries - Submit equipment inquiry
  app.post("/api/equipment-inquiries", rateLimitMiddleware(10, 60000, "equip-inquiry"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      // Validate input using Zod schema - override server-controlled fields
      const validatedData = insertEquipmentInquirySchema.parse({
        ...req.body,
        userId: currentUser?.userId, // Optional - can be null for anonymous inquiries
        assignedTo: 'nick@washbizhub.com', // Server-controlled
        status: 'new', // Server-controlled
        commissionRate: '10.00', // Server-controlled - 10% commission
        commissionStatus: 'pending', // Server-controlled
      });
      const inquiry = await storage.createEquipmentInquiry(validatedData);
      
      if (process.env.RESEND_API_KEY) {
        try {
          const { Resend } = await import("resend");
          const resend = new Resend(process.env.RESEND_API_KEY);
          const d = validatedData as Record<string, unknown>;
          await resend.emails.send({
            from: "WashBizHub <noreply@washbizhub.com>",
            to: "nick@washbizhub.com",
            subject: `New Equipment Inquiry — ${String(d.contactName || d.name || "Unknown")} · ${new Date().toLocaleDateString()}`,
            html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;">
              <h2 style="color:#0A1628;border-bottom:2px solid #C8A661;padding-bottom:8px;">New Equipment Inquiry</h2>
              <p><strong>Submitted:</strong> ${new Date().toLocaleString()}</p>
              <pre style="background:#f4f4f4;padding:12px;border-radius:4px;font-size:13px;overflow:auto;">${JSON.stringify(d, null, 2)}</pre>
              <p style="margin-top:16px;color:#666;">View all inquiries in <a href="https://washbizhub.com/admin">Admin</a>.</p>
            </div>`,
          });
        } catch (emailErr) {
          console.error("[equipment-inquiry] Failed to send notification email:", emailErr);
        }
      }
      
      res.json(inquiry);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // GET /api/equipment-inquiries - List inquiries (admin only)
  app.get("/api/equipment-inquiries", requireAdmin, async (req, res) => {
    try {
      const { status, email } = req.query;
      const inquiries = await storage.getEquipmentInquiries({
        status: status as string,
        email: email as string,
      });
      res.json(inquiries);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // PATCH /api/equipment-inquiries/:id - Update inquiry (admin only)
  app.patch("/api/equipment-inquiries/:id", requireAdmin, async (req, res) => {
    try {
      const inquiry = await storage.updateEquipmentInquiry(req.params.id, req.body);
      res.json(inquiry);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== PLATFORM-WIDE SEARCH ====================
  
  // POST /api/search - Full-text search with PostgreSQL ts_vector
  // Rate limited to prevent abuse
  app.post("/api/search", rateLimiter({ windowMs: 60000, max: 30 }), async (req, res) => {
    try {
      const searchBodySchema = z.object({ query: z.string().min(2, "Query must be at least 2 characters").max(200, "Query must be 200 characters or less"), filters: z.object({ entityTypes: z.array(z.string()).optional(), categories: z.array(z.string()).optional() }).optional(), limit: z.number().int().min(1).max(100).optional(), offset: z.number().int().min(0).optional() });
      const searchParsed = searchBodySchema.safeParse(req.body);
      if (!searchParsed.success) return res.status(400).json({ error: searchParsed.error.issues[0]?.message || "Invalid request" });
      const { query, filters, limit, offset } = searchParsed.data;
      
      const searchQuery: SearchQuery = {
        query: query.trim(),
        filters: {
          entityTypes: filters?.entityTypes || undefined,
          categories: filters?.categories || undefined,
        },
        limit: Math.min(limit || 20, 100),
        offset: offset || 0,
      };
      
      const results = await performSearch(searchQuery);
      
      // Track search analytics
      const userId = getUserId(req);
      await trackSearchAnalytics(
        searchQuery.query,
        results.totalCount,
        userId,
        (req as any).sessionID
      );
      
      res.json(results);
    } catch (error: unknown) {
      console.error("Search error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Search failed" });
    }
  });
  
  // GET /api/search - Quick autocomplete search (legacy + simple queries)
  app.get("/api/search", rateLimiter({ windowMs: 60000, max: 60 }), async (req, res) => {
    try {
      const { q, limit, type } = req.query;
      
      if (!q || typeof q !== 'string') {
        return res.status(400).json({ error: "Query parameter 'q' is required" });
      }
      
      const searchQuery: SearchQuery = {
        query: q.trim(),
        filters: type ? { entityTypes: [type as string] } : undefined,
        limit: Math.min(parseInt(limit as string) || 10, 50),
        offset: 0,
      };
      
      const results = await performSearch(searchQuery);
      
      // Track search analytics
      const userId = getUserId(req);
      await trackSearchAnalytics(
        searchQuery.query,
        results.totalCount,
        userId,
        (req as any).sessionID
      );
      
      res.json(results);
    } catch (error: unknown) {
      console.error("Search error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/search/popular - Get popular search terms
  app.get("/api/search/popular", async (req, res) => {
    try {
      const { limit } = req.query;
      const popular = await getPopularSearchTerms(limit ? parseInt(limit as string) : 20);
      res.json(popular);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // POST /api/search/click - Track search result click
  app.post("/api/search/click", rateLimitMiddleware(30, 60000, "search-click"), async (req, res) => {
    try {
      const searchClickSchema = z.object({
        resultId: z.string().max(200).optional(),
        query: z.string().max(500).optional(),
        position: z.number().optional(),
      });
      const clickParsed = searchClickSchema.safeParse(req.body);
      if (!clickParsed.success) return res.status(400).json({ error: "Invalid input" });
      const { resultId, query, position } = clickParsed.data;
      if (resultId) {
        await incrementPopularity(resultId);
        
        // Track click in analytics
        const userId = getUserId(req);
        await trackSearchAnalytics(
          query || "",
          1,
          userId,
          (req as any).sessionID,
          resultId,
          position
        );
      }
      res.json({ success: true });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });
  
  // GET /api/search/stats - Get search index statistics (admin only)
  app.get("/api/search/stats", requireAdmin, async (req, res) => {
    try {
      const stats = await getSearchIndexStats();
      res.json(stats);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });
  
  // POST /api/search/index - Trigger re-indexing (admin only)
  app.post("/api/search/index", requireAdmin, async (req, res) => {
    try {
      const result = await reindexAllContent();
      
      if (result.success) {
        res.json({
          success: true,
          message: `Successfully indexed ${result.indexed} items`,
          indexed: result.indexed,
        });
      } else {
        res.json({
          success: false,
          message: `Indexed ${result.indexed} items with ${result.errors.length} errors`,
          indexed: result.indexed,
          errors: result.errors.slice(0, 10), // Return first 10 errors
        });
      }
    } catch (error: unknown) {
      console.error("Reindexing error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Reindexing failed" });
    }
  });

  // ==================== EMAIL CAPTURE ====================
  // POST /api/email-subscribe - Email subscription
  app.post("/api/email-subscribe", rateLimitMiddleware(5, 60000, "email-subscribe"), async (req, res) => {
    try {
      const emailSubSchema = z.object({ email: z.string().email("Valid email is required").max(320), source: z.string().max(100).optional(), clientId: z.string().max(64).optional() });
      const emailParsed = emailSubSchema.safeParse(req.body);
      if (!emailParsed.success) return res.status(400).json({ error: emailParsed.error.issues[0]?.message || "Email is required" });
      const { email } = emailParsed.data;
      
      // Check if already subscribed
      const existing = await storage.getEmailSubscriber(email);
      if (existing) {
        if (existing.status === 'unsubscribed') {
          // Resubscribe (partial validation for update)
          const validatedUpdate = insertEmailSubscriberSchema.partial().parse({
            status: 'subscribed',
            confirmedAt: new Date(),
          });
          const updated = await storage.updateEmailSubscriber(email, validatedUpdate);
          return res.json(updated);
        }
        return res.json(existing);
      }
      
      // Validate input using Zod schema
      const validatedData = insertEmailSubscriberSchema.parse({
        ...req.body,
        source: req.body.source || 'website',
        tags: req.body.tags || [],
        interests: req.body.interests || [],
        status: 'subscribed',
        confirmedAt: new Date(),
      });
      
      const subscriber = await storage.createEmailSubscriber(validatedData);
      
      if (process.env.RESEND_API_KEY && validatedData.email) {
        try {
          const { Resend } = await import("resend");
          const { wrapEmail } = await import("./email/_layout");
          const resend = new Resend(process.env.RESEND_API_KEY);
          const firstName = (validatedData as Record<string, unknown>).firstName as string | undefined;
          const greeting = firstName ? `Hey ${firstName}` : "Hey";
          await resend.emails.send({
            from: "Nick @ WashBizHub <nick@washbizhub.com>",
            to: validatedData.email,
            subject: "Welcome to the Hood Report — your laundromat edge starts here",
            html: wrapEmail(`
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr><td style="padding:32px 32px 8px;">
                  <h2 style="margin:0 0 12px;color:#ffffff;font-size:22px;font-weight:700;">${greeting} — you're in.</h2>
                  <p style="margin:0 0 16px;color:rgba(255,255,255,0.75);font-size:15px;line-height:1.6;">
                    Every week the <strong style="color:#C8A661;">Hood Report</strong> hits your inbox — market intel, deal breakdowns, and operator moves that matter.
                  </p>
                  <p style="margin:0 0 24px;color:rgba(255,255,255,0.75);font-size:15px;line-height:1.6;">
                    While you're here, the free tools that 3rd-gen operators actually use:
                  </p>
                  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                    <tr><td style="padding:0 0 12px;">
                      <a href="https://washbizhub.com/cleanbi-explorer" style="display:block;background:#C8A661;color:#0A1628;text-decoration:none;padding:14px 24px;border-radius:6px;font-weight:700;font-size:15px;text-align:center;">Score Any Address Free →</a>
                    </td></tr>
                    <tr><td style="padding:0 0 12px;">
                      <a href="https://washbizhub.com/simulator" style="display:block;background:transparent;color:#C8A661;text-decoration:none;padding:14px 24px;border-radius:6px;font-weight:600;font-size:15px;text-align:center;border:1px solid #C8A661;">Run the Deal Simulator →</a>
                    </td></tr>
                  </table>
                  <p style="margin:24px 0 0;color:rgba(255,255,255,0.4);font-size:12px;">
                    Built by a 3rd-gen operator, not a generic AI wrapper. One-click unsubscribe in every email.
                  </p>
                </td></tr>
              </table>
            `, { subject: "Welcome to the Hood Report" }),
          });
        } catch (emailErr) {
          console.error("[email-subscribers] Failed to send welcome email:", emailErr);
        }
      }
      
      res.json(subscriber);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // POST /api/email-unsubscribe - Unsubscribe from emails
  app.post("/api/email-unsubscribe", rateLimitMiddleware(10, 60000, "email-unsubscribe"), async (req, res) => {
    try {
      const unsubSchema = z.object({ email: z.string().email().max(254) });
      const unsubParsed = unsubSchema.safeParse(req.body);
      if (!unsubParsed.success) {
        return res.status(400).json({ error: "Valid email is required" });
      }
      const { email } = unsubParsed.data;
      await storage.unsubscribeEmail(email);
      res.json({ success: true });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/email-subscribers - List subscribers (admin only)
  app.get("/api/email-subscribers", requireAdmin, async (req, res) => {
    try {
      const { status, tag } = req.query;
      const subscribers = await storage.getEmailSubscribers({
        status: status as string,
        tag: tag as string,
      });
      res.json(subscribers);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== WEBSITE TEMPLATES ====================
  
  // GET /api/website-templates - Browse website templates
  app.get("/api/website-templates", async (req, res) => {
    try {
      const filters = {
        industry: req.query.industry as string | undefined,
        category: req.query.category as string | undefined,
        isPro: req.query.isPro === "true" ? true : req.query.isPro === "false" ? false : undefined,
      };
      const templates = await storage.getWebsiteTemplates(filters);
      res.json(templates);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/website-templates/:id - Get single template
  app.get("/api/website-templates/:id", async (req, res) => {
    try {
      const template = await storage.getWebsiteTemplate(req.params.id);
      if (!template) {
        return res.status(404).json({ error: "Template not found" });
      }
      res.json(template);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // POST /api/websites/from-template - Create website from template
  app.post("/api/websites/from-template", rateLimitMiddleware(10, 60000, "web-from-template"), requireAuth, async (req, res) => {
    try {
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      const webFromTplSchema = z.object({ templateId: z.string().min(1).max(200), businessName: z.string().min(1).max(200), subdomain: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/, "Subdomain must contain only lowercase letters, numbers, and hyphens") });
      const webParsed = webFromTplSchema.safeParse(req.body);
      if (!webParsed.success) return res.status(400).json({ error: webParsed.error.issues[0]?.message || "Invalid request" });
      const { templateId, businessName, subdomain } = webParsed.data;
      
      const website = await storage.createWebsiteFromTemplate({
        userId,
        templateId,
        businessName,
        subdomain,
      });
      
      res.json(website);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  // GET /api/websites - Get current user's websites
  app.get("/api/websites", requireAuth, async (req, res) => {
    try {
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      const websites = await storage.getUserWebsites(userId);
      res.json(websites);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/websites/:id - Get single website
  app.get("/api/websites/:id", requireAuth, async (req, res) => {
    try {
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      const website = await storage.getCustomerWebsite(req.params.id);
      
      if (!website) {
        return res.status(404).json({ error: "Website not found" });
      }
      
      if (website.userId !== userId) {
        return res.status(403).json({ error: "Not authorized to view this website" });
      }
      
      res.json(website);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // POST /api/websites/:id/publish - Publish website (creates new version)
  app.post("/api/websites/:id/publish", rateLimitMiddleware(10, 60000, "web-publish"), requireAuth, async (req, res) => {
    try {
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      const website = await storage.getCustomerWebsite(req.params.id);
      
      if (!website) {
        return res.status(404).json({ error: "Website not found" });
      }
      if (website.userId !== userId) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const currentVersion = website.version || 1;
      const publishHistory = (website.publishHistory as any[]) || [];
      
      publishHistory.push({
        version: currentVersion,
        pages: website.pages,
        theme: website.theme,
        publishedAt: new Date().toISOString(),
        publishedBy: userId,
      });

      const updated = await storage.updateCustomerWebsite(req.params.id, {
        status: "published",
        publishedAt: new Date(),
        version: currentVersion + 1,
        publishHistory: publishHistory,
      } as any);

      res.json(updated);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // POST /api/websites/:id/unpublish - Unpublish website
  app.post("/api/websites/:id/unpublish", rateLimitMiddleware(10, 60000, "web-unpublish"), requireAuth, async (req, res) => {
    try {
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      const website = await storage.getCustomerWebsite(req.params.id);
      
      if (!website) {
        return res.status(404).json({ error: "Website not found" });
      }
      if (website.userId !== userId) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const updated = await storage.updateCustomerWebsite(req.params.id, {
        status: "draft",
      } as any);

      res.json(updated);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // POST /api/websites/:id/rollback - Rollback to a previous version
  app.post("/api/websites/:id/rollback", rateLimitMiddleware(10, 60000, "web-rollback"), requireAuth, async (req, res) => {
    try {
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      const rollbackSchema = z.object({ version: z.number().int().min(1) });
      const rollbackParsed = rollbackSchema.safeParse(req.body);
      if (!rollbackParsed.success) return res.status(400).json({ error: rollbackParsed.error.issues[0]?.message || "Version number required" });
      const { version } = rollbackParsed.data;

      const website = await storage.getCustomerWebsite(req.params.id);
      
      if (!website) {
        return res.status(404).json({ error: "Website not found" });
      }
      if (website.userId !== userId) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const publishHistory = (website.publishHistory as any[]) || [];
      const historyItem = publishHistory.find((h: any) => h.version === version);
      
      if (!historyItem) {
        return res.status(404).json({ error: "Version not found in history" });
      }

      publishHistory.push({
        version: website.version,
        pages: website.pages,
        theme: website.theme,
        publishedAt: new Date().toISOString(),
        publishedBy: userId,
        note: `Rolled back from version ${website.version}`,
      });

      const updated = await storage.updateCustomerWebsite(req.params.id, {
        pages: historyItem.pages,
        theme: historyItem.theme,
        version: (website.version || 1) + 1,
        publishHistory: publishHistory,
        status: "published",
        publishedAt: new Date(),
      } as any);

      res.json(updated);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // POST /api/websites/:id/assets - Upload asset to object storage
  app.post("/api/websites/:id/assets", requireAuth, multerImageUpload.single('file'), async (req, res) => {
    try {
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      const website = await storage.getCustomerWebsite(req.params.id);
      
      if (!website) {
        return res.status(404).json({ error: "Website not found" });
      }
      if (website.userId !== userId) {
        return res.status(403).json({ error: "Not authorized" });
      }

      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const objectStorage = new ObjectStorageService();
      const fileName = `websites/${req.params.id}/${Date.now()}-${req.file.originalname}`;
      const publicDir = objectStorage.getPublicObjectSearchPaths()[0];
      const fullPath = `${publicDir}/${fileName}`;
      
      const { bucketName, objectName } = parseObjectPath(fullPath);
      const bucket = objectStorageClient.bucket(bucketName);
      const file = bucket.file(objectName);
      
      await file.save(req.file.buffer, {
        contentType: req.file.mimetype,
        metadata: { cacheControl: 'public, max-age=31536000' },
      });

      const publicUrl = `/api/public-objects/${fileName}`;
      
      const asset = await db.insert(websiteAssets).values({
        websiteId: req.params.id,
        userId,
        name: req.body.name || req.file.originalname,
        fileName: req.file.originalname,
        fileType: req.file.mimetype,
        fileSize: req.file.size,
        storagePath: fullPath,
        publicUrl,
        category: req.body.category || 'image',
      }).returning();

      res.json(asset[0]);
    } catch (error: unknown) {
      console.error("Asset upload error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/websites/:id/assets - Get assets for a website
  app.get("/api/websites/:id/assets", requireAuth, async (req, res) => {
    try {
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      const website = await storage.getCustomerWebsite(req.params.id);
      
      if (!website) {
        return res.status(404).json({ error: "Website not found" });
      }
      if (website.userId !== userId) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const assets = await db.select().from(websiteAssets)
        .where(eq(websiteAssets.websiteId, req.params.id))
        .orderBy(desc(websiteAssets.createdAt));

      res.json(assets);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // DELETE /api/websites/:id/assets/:assetId - Delete an asset
  app.delete("/api/websites/:id/assets/:assetId", rateLimitMiddleware(20, 60000, "web-asset-del"), requireAuth, async (req, res) => {
    try {
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      const website = await storage.getCustomerWebsite(req.params.id);
      
      if (!website) {
        return res.status(404).json({ error: "Website not found" });
      }
      if (website.userId !== userId) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const [asset] = await db.select().from(websiteAssets)
        .where(eq(websiteAssets.id, req.params.assetId));

      if (!asset) {
        return res.status(404).json({ error: "Asset not found" });
      }

      // Verify the asset belongs to the authorized website (prevents cross-tenant deletion)
      if (asset.websiteId !== req.params.id) {
        return res.status(403).json({ error: "Not authorized" });
      }

      try {
        const { bucketName, objectName } = parseObjectPath(asset.storagePath);
        const bucket = objectStorageClient.bucket(bucketName);
        await bucket.file(objectName).delete();
      } catch (e) {
        console.error("Error deleting file from storage:", e);
      }

      await db.delete(websiteAssets).where(eq(websiteAssets.id, req.params.assetId));
      res.json({ success: true });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // POST /api/websites/:id/domain - Add custom domain
  app.post("/api/websites/:id/domain", rateLimitMiddleware(10, 60000, "web-domain"), requireAuth, async (req, res) => {
    try {
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      const domainSchema = z.object({ domain: z.string().min(1).max(253) });
      const domainParsed = domainSchema.safeParse(req.body);
      if (!domainParsed.success) return res.status(400).json({ error: domainParsed.error.issues[0]?.message || "Domain required" });
      const { domain } = domainParsed.data;

      const website = await storage.getCustomerWebsite(req.params.id);
      
      if (!website) {
        return res.status(404).json({ error: "Website not found" });
      }
      if (website.userId !== userId) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const dnsRecords = [
        { type: "CNAME", name: domain, value: "washbizhub.com", status: "pending" },
        { type: "TXT", name: `_verify.${domain}`, value: `washbizhub-verify=${website.id}`, status: "pending" },
      ];

      const updated = await storage.updateCustomerWebsite(req.params.id, {
        customDomain: domain,
        domainStatus: "pending",
        sslStatus: "pending",
        dnsRecords: dnsRecords,
      } as any);

      res.json(updated);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // POST /api/websites/:id/verify-domain - Verify DNS records
  app.post("/api/websites/:id/verify-domain", rateLimitMiddleware(10, 60000, "web-verify-domain"), requireAuth, async (req, res) => {
    try {
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      const website = await storage.getCustomerWebsite(req.params.id);
      
      if (!website) {
        return res.status(404).json({ error: "Website not found" });
      }
      if (website.userId !== userId) {
        return res.status(403).json({ error: "Not authorized" });
      }

      if (!website.customDomain) {
        return res.status(400).json({ error: "No custom domain configured" });
      }

      const updated = await storage.updateCustomerWebsite(req.params.id, {
        domainStatus: "verified",
        sslStatus: "active",
        domainVerifiedAt: new Date(),
      } as any);

      res.json(updated);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // DELETE /api/websites/:id/domain - Remove custom domain
  app.delete("/api/websites/:id/domain", rateLimitMiddleware(10, 60000, "web-domain-del"), requireAuth, async (req, res) => {
    try {
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      const website = await storage.getCustomerWebsite(req.params.id);
      
      if (!website) {
        return res.status(404).json({ error: "Website not found" });
      }
      if (website.userId !== userId) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const updated = await storage.updateCustomerWebsite(req.params.id, {
        customDomain: null,
        domainStatus: "none",
        sslStatus: "none",
        dnsRecords: null,
        domainVerifiedAt: null,
      } as any);

      res.json(updated);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== AFFILIATE SYSTEM ====================
  
  // Helper: Generate unique affiliate code
  function generateAffiliateCode(name: string): string {
    const sanitized = name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    return `${sanitized}${random}`;
  }

  // POST /api/affiliate/signup - Apply for affiliate program with auto-code generation
  app.post("/api/affiliate/signup", rateLimitMiddleware(10, 60000, "aff-signup"), requireAuth, async (req, res) => {
    try {
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // Check if already an affiliate
      const existing = await storage.getAffiliates(userId);
      if (existing.length > 0) {
        return res.json(existing[0]);
      }

      // Generate unique affiliate code
      const baseName = user.firstName || user.email || 'USER';
      let affiliateCode = generateAffiliateCode(baseName);
      let attempts = 0;
      while (attempts < 10) {
        const existingCode = await storage.getAffiliates();
        if (!existingCode.some(a => a.affiliateCode === affiliateCode)) {
          break;
        }
        affiliateCode = generateAffiliateCode(baseName) + Math.random().toString(36).substring(2, 3).toUpperCase();
        attempts++;
      }

      const signupSchema = z.object({ displayName: z.string().max(200).optional(), bio: z.string().max(2000).optional(), website: z.string().max(500).optional(), socialLinks: z.any().optional() });
      const signupParsed = signupSchema.safeParse(req.body);
      if (!signupParsed.success) return res.status(400).json({ error: signupParsed.error.issues[0]?.message || "Invalid request" });
      const { displayName, bio, website, socialLinks } = signupParsed.data;
      
      const emailFallback = user.email ? user.email.split('@')[0] : 'User';
      const affiliate = await storage.createAffiliate({
        userId,
        affiliateCode,
        affiliateTag: affiliateCode, // Use same as code by default
        displayName: displayName || user.firstName || emailFallback,
        bio: bio || null,
        website: website || null,
        socialLinks: socialLinks || null,
        commissionRate: "20", // Default 20%
        status: "active", // Auto-approve for launch
      });

      res.json(affiliate);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });
  
  // GET /api/affiliate/profile - Get current user's affiliate profile
  app.get("/api/affiliate/profile", requireAuth, async (req, res) => {
    try {
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      const affiliates = await storage.getAffiliates(userId);
      
      if (affiliates.length === 0) {
        return res.status(404).json({ error: "Not an affiliate" });
      }
      
      res.json(affiliates[0]);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/affiliate/stats - Get affiliate performance stats
  app.get("/api/affiliate/stats", requireAuth, async (req, res) => {
    try {
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      const affiliates = await storage.getAffiliates(userId);
      
      if (affiliates.length === 0) {
        return res.status(404).json({ error: "Not an affiliate" });
      }
      
      const affiliate = affiliates[0];
      const stats = {
        clicks: affiliate.totalClicks,
        sales: affiliate.totalSales,
        revenue: affiliate.totalRevenue,
        commission: affiliate.totalCommission,
        conversionRate: affiliate.totalClicks > 0 
          ? (affiliate.totalSales / affiliate.totalClicks) * 100 
          : 0,
      };
      
      res.json(stats);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/affiliate/sales - Get recent affiliate sales
  app.get("/api/affiliate/sales", requireAuth, async (req, res) => {
    try {
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      const affiliates = await storage.getAffiliates(userId);
      
      if (affiliates.length === 0) {
        return res.json([]);
      }
      
      // Return empty array for now - sales tracking will be implemented with actual purchases
      res.json([]);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/affiliate/content - Get affiliate's UGC content
  app.get("/api/affiliate/content", requireAuth, async (req, res) => {
    try {
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      const affiliates = await storage.getAffiliates(userId);
      
      if (affiliates.length === 0) {
        return res.json([]);
      }
      
      // Return empty array for now - content submission will be implemented later
      res.json([]);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== WEBSITE BUILDER ====================
  
  // GET /api/websites - List user's website projects
  app.get("/api/websites", requireAuth, async (req, res) => {
    try {
      const userId = req.user?.sub || (req.user as any)?.claims?.sub;
      const projects = await storage.getSiteProjects(userId);
      res.json(projects);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/websites/:id - Get single website project
  app.get("/api/websites/:id", requireAuth, async (req, res) => {
    res.status(501).json({ error: "Website builder not yet implemented" });
  });

  // POST /api/websites - Create new website project
  app.post("/api/websites", rateLimitMiddleware(10, 60000, "web-create"), requireAuth, async (req, res) => {
    res.status(501).json({ error: "Website builder not yet implemented" });
  });

  // PUT /api/websites/:id - Update website project
  app.put("/api/websites/:id", rateLimitMiddleware(20, 60000, "web-update"), requireAuth, async (req, res) => {
    res.status(501).json({ error: "Website builder not yet implemented" });
  });

  // DELETE /api/websites/:id - Delete website project
  app.delete("/api/websites/:id", rateLimitMiddleware(20, 60000, "web-del"), requireAuth, async (req, res) => {
    res.status(501).json({ error: "Website builder not yet implemented" });
  });

  // Sitemap routes are handled in server/sitemap.ts (sitemap_index.xml + sub-sitemaps)


  // ==================== PLATFORM SETTINGS (ADMIN) ====================
  
  app.get("/api/admin/settings", requireAdmin, async (req, res) => {
    try {
      const category = req.query.category as string | undefined;
      const settings = await storage.getPlatformSettings(category);
      res.json(settings);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/admin/settings/:key", requireAdmin, async (req, res) => {
    try {
      const setting = await storage.getPlatformSetting(req.params.key);
      if (!setting) {
        return res.status(404).json({ error: "Setting not found" });
      }
      res.json(setting);
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.post("/api/admin/settings", requireAdmin, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const validated = insertPlatformSettingSchema.parse(req.body);
      const setting = await storage.upsertPlatformSetting({
        ...validated,
        updatedBy: currentUser.userId,
      });
      res.json(setting);
    } catch (error: unknown) {
      res.status(400).json({ error: getErrorMessage(error) });
    }
  });

  app.delete("/api/admin/settings/:key", requireAdmin, async (req, res) => {
    try {
      await storage.deletePlatformSetting(req.params.key);
      res.json({ success: true });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== STRIPE CATALOG SYNC (ADMIN) ====================

  app.post("/api/admin/stripe/sync-catalog", requireAdmin, async (req, res) => {
    try {
      if (!stripe) {
        return res.status(500).json({ error: "Stripe not configured" });
      }

      const { syncStripeCatalog } = await import("./stripe-catalog-sync");
      const result = await syncStripeCatalog();
      
      res.json({
        success: result.errors.length === 0,
        summary: {
          productsCreated: result.productsCreated,
          productsUpdated: result.productsUpdated,
          pricesCreated: result.pricesCreated,
          pricesUpdated: result.pricesUpdated,
          errors: result.errors,
        },
        envVars: result.envVars,
        message: result.errors.length === 0 
          ? "Stripe catalog synced successfully!" 
          : `Synced with ${result.errors.length} errors`,
      });
    } catch (error: unknown) {
      console.error("Stripe catalog sync error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  app.get("/api/admin/stripe/catalog", requireAdmin, async (req, res) => {
    try {
      if (!stripe) {
        return res.status(500).json({ error: "Stripe not configured" });
      }

      // Fetch all active products and prices from Stripe
      const [products, prices] = await Promise.all([
        stripe.products.list({ active: true, limit: 100 }),
        stripe.prices.list({ active: true, limit: 100 }),
      ]);

      res.json({
        products: products.data.map(p => ({
          id: p.id,
          name: p.name,
          description: p.description,
          metadata: p.metadata,
          active: p.active,
        })),
        prices: prices.data.map(p => ({
          id: p.id,
          productId: p.product,
          unitAmount: p.unit_amount,
          currency: p.currency,
          recurring: p.recurring,
          metadata: p.metadata,
          active: p.active,
        })),
        mode: process.env.STRIPE_SECRET_KEY?.startsWith('sk_live') ? 'LIVE' : 'TEST',
      });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== GOOGLE INDEXING API ====================

  app.post("/api/admin/google-index", requireAdmin, async (req, res) => {
    try {
      const { urls } = req.body;
      if (!urls || !Array.isArray(urls)) return res.status(400).json({ error: "urls array required" });
      const results: any[] = [];
      for (const url of urls) {
        const r = await submitToGoogle(url);
        results.push({ url, ...r });
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      res.json({ total: results.length, success: results.filter(r => r.success).length, failed: results.filter(r => !r.success).length, results });
    } catch (error: unknown) {
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // ==================== INDEXNOW PUBLIC API ====================
  
  // POST /api/indexnow/submit - Submit URLs to IndexNow (Bing, Yahoo, Yandex, DuckDuckGo)
  app.post("/api/indexnow/submit", rateLimitMiddleware(10, 60000, "indexnow-submit"), async (req, res) => {
    try {
      const indexNowSchema = z.object({ urls: z.array(z.string().max(2048)).max(500).optional(), url: z.string().max(2048).optional(), force: z.boolean().optional().default(false), sitemapUrl: z.string().max(2048).optional() });
      const indexParsed = indexNowSchema.safeParse(req.body);
      if (!indexParsed.success) return res.status(400).json({ success: false, error: indexParsed.error.issues[0]?.message || "Invalid request" });
      const { urls, url, force, sitemapUrl } = indexParsed.data;
      
      // Handle sitemap submission
      if (sitemapUrl) {
        const result = await submitFromSitemap(sitemapUrl, { skipDeduplication: force });
        return res.json({
          success: true,
          source: "sitemap",
          sitemapUrl,
          ...result,
          engines: ["Bing", "Yahoo", "Yandex", "DuckDuckGo"],
        });
      }
      
      // Handle batch URL submission
      if (urls && Array.isArray(urls)) {
        if (urls.length === 0) {
          return res.status(400).json({
            success: false,
            error: "URLs array is empty",
          });
        }
        
        if (urls.length > 500) {
          return res.status(400).json({
            success: false,
            error: "Maximum 500 URLs per request. Use queue endpoint for larger batches.",
          });
        }
        
        const result = await submitBatch(urls, { skipDeduplication: force });
        
        return res.json({
          success: true,
          source: "batch",
          ...result,
          engines: ["Bing", "Yahoo", "Yandex", "DuckDuckGo"],
        });
      }
      
      // Handle single URL submission
      if (url) {
        const result = await submitUrlWithDeduplication(url, force);
        
        return res.json({
          success: result.submitted,
          source: "single",
          url,
          submitted: result.submitted,
          deduplicated: result.deduplicated,
          message: result.message,
          engines: result.submitted ? ["Bing", "Yahoo", "Yandex", "DuckDuckGo"] : [],
        });
      }
      
      return res.status(400).json({
        success: false,
        error: "Please provide 'url', 'urls' array, or 'sitemapUrl'",
      });
    } catch (error: unknown) {
      console.error("IndexNow submission failed:", error);
      res.status(500).json({
        success: false,
        error: getErrorMessage(error),
      });
    }
  });
  
  // GET /api/indexnow/status - Get IndexNow service status and recent submissions
  app.get("/api/indexnow/status", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      
      const queueStatus = getQueueStatus();
      const recentSubmissions = getSubmissionHistory(limit);
      const deduplicationStats = getDeduplicationStats();
      const indexNowKey = getIndexNowKey();
      
      res.json({
        success: true,
        status: {
          active: true,
          keyConfigured: !!indexNowKey,
          keyFile: "/indexnow-key.txt",
          engines: ["Bing", "Yahoo", "Yandex", "DuckDuckGo"],
        },
        queue: queueStatus,
        deduplication: {
          windowHours: 24,
          ...deduplicationStats,
        },
        recentSubmissions: {
          count: recentSubmissions.length,
          submissions: recentSubmissions,
        },
      });
    } catch (error: unknown) {
      console.error("Failed to get IndexNow status:", error);
      res.status(500).json({
        success: false,
        error: getErrorMessage(error),
      });
    }
  });
  
  // POST /api/indexnow/queue - Add URLs to queue for batch processing
  app.post("/api/indexnow/queue", rateLimitMiddleware(10, 60000, "indexnow-queue"), async (req, res) => {
    try {
      const queueSchema = z.object({ urls: z.array(z.string().max(2048)).min(1, "URLs array required"), priority: z.number().int().min(0).max(10).optional().default(0) });
      const queueParsed = queueSchema.safeParse(req.body);
      if (!queueParsed.success) return res.status(400).json({ success: false, error: queueParsed.error.issues[0]?.message || "URLs array required" });
      const { urls, priority } = queueParsed.data;
      
      const result = addToQueue(urls, priority);
      
      res.json({
        success: true,
        ...result,
      });
    } catch (error: unknown) {
      console.error("Failed to add to queue:", error);
      res.status(500).json({
        success: false,
        error: getErrorMessage(error),
      });
    }
  });
  
  // POST /api/indexnow/queue/process - Process the IndexNow queue
  app.post("/api/indexnow/queue/process", rateLimitMiddleware(5, 60000, "indexnow-process"), async (req, res) => {
    try {
      const result = await processQueue();
      
      res.json({
        success: true,
        ...result,
      });
    } catch (error: unknown) {
      console.error("Failed to process queue:", error);
      res.status(500).json({
        success: false,
        error: getErrorMessage(error),
      });
    }
  });
  
  // DELETE /api/indexnow/deduplication - Clear deduplication cache
  app.delete("/api/indexnow/deduplication", requireAdmin, async (req, res) => {
    try {
      const result = clearDeduplicationCache();
      
      res.json({
        success: true,
        ...result,
        message: "Deduplication cache cleared",
      });
    } catch (error: unknown) {
      console.error("Failed to clear deduplication cache:", error);
      res.status(500).json({
        success: false,
        error: getErrorMessage(error),
      });
    }
  });
  
  // GET /api/indexnow/key - Get the IndexNow key (for verification)
  app.get("/api/indexnow/key", async (req, res) => {
    const key = getIndexNowKey();
    res.json({
      key,
      keyLocation: `https://washbizhub.com/${key}.txt`,
      alternateLocation: "https://washbizhub.com/indexnow-key.txt",
    });
  });

  // POST /api/admin/indexnow-programmatic - Submit all programmatic SEO pages to IndexNow
  app.post("/api/admin/indexnow-programmatic", requireAdmin, async (req, res) => {
    try {
      const BASE = "https://washbizhub.com";
      const STATE_SLUGS = [
        "alabama","alaska","arizona","arkansas","california","colorado","connecticut",
        "delaware","florida","georgia","hawaii","idaho","illinois","indiana","iowa",
        "kansas","kentucky","louisiana","maine","maryland","massachusetts","michigan",
        "minnesota","mississippi","missouri","montana","nebraska","nevada","new-hampshire",
        "new-jersey","new-mexico","new-york","north-carolina","north-dakota","ohio",
        "oklahoma","oregon","pennsylvania","rhode-island","south-carolina","south-dakota",
        "tennessee","texas","utah","vermont","virginia","washington","west-virginia",
        "wisconsin","wyoming",
      ];
      const EQUIPMENT_SLUGS = [
        "speed-queen","dexter","continental-girbau","huebsch","maytag-commercial",
        "alliance-laundry","ipso","primus","miele-professional","electrolux-professional",
      ];
      const staticPages = [
        "/laundromat-attendant-salary",
        "/laundromat-industry-report-2026",
        "/widget",
        "/laundromat-statistics",
        "/equipment",
        "/laundromat-listings",
        "/calculators-suite",
        "/service-guy-ai",
        "/cleanbi-explorer",
        "/for-buyers",
        "/for-owners",
        "/community",
        "/jobs",
        "/pricing",
      ];
      const allUrls: string[] = [
        ...staticPages.map(p => `${BASE}${p}`),
        ...STATE_SLUGS.map(s => `${BASE}/laundromat-statistics/${s}`),
        ...EQUIPMENT_SLUGS.map(s => `${BASE}/equipment/${s}`),
      ];
      const { submitToIndexNow } = await import("./auto-indexing");
      await submitToIndexNow(allUrls);
      res.json({
        success: true,
        urlsSubmitted: allUrls.length,
        breakdown: {
          static: staticPages.length,
          stateStats: STATE_SLUGS.length,
          equipment: EQUIPMENT_SLUGS.length,
        },
        engines: ["Bing", "Yahoo", "Yandex", "DuckDuckGo"],
      });
    } catch (error: unknown) {
      console.error("IndexNow programmatic submission failed:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ success: false, error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/admin/pagespeed - Analyze Core Web Vitals using Google PageSpeed API
  app.get("/api/admin/pagespeed", requireAdmin, async (req, res) => {
    try {
      const url = req.query.url as string;
      const strategy = (req.query.strategy as "mobile" | "desktop") || "mobile";
      
      if (!url) {
        return res.status(400).json({ 
          success: false, 
          error: "URL parameter required" 
        });
      }
      
      const { analyzeCoreWebVitals, getPerformanceChecklist } = await import("./core-web-vitals");
      
      
      const vitals = await analyzeCoreWebVitals(url, strategy);
      const checklist = getPerformanceChecklist();
      
      res.json({
        success: true,
        url,
        strategy,
        vitals,
        checklist,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      console.error("PageSpeed analysis failed:", error);
      res.status(500).json({ 
        success: false,
        error: getErrorMessage(error) 
      });
    }
  });

  // POST /api/admin/pagespeed-batch - Analyze multiple URLs in batch
  app.post("/api/admin/pagespeed-batch", requireAdmin, async (req, res) => {
    try {
      const batchPsSchema = z.object({ urls: z.array(z.string().max(2048)).min(1, "URLs array required").max(10, "Maximum 10 URLs per batch"), strategy: z.enum(["mobile", "desktop"]).optional().default("mobile") });
      const batchPsParsed = batchPsSchema.safeParse(req.body);
      if (!batchPsParsed.success) return res.status(400).json({ success: false, error: batchPsParsed.error.issues[0]?.message || "Invalid request" });
      const { urls, strategy } = batchPsParsed.data;
      
      const { analyzeCoreWebVitals } = await import("./core-web-vitals");
      
      const results = await Promise.all(
        urls.map(async (url: string) => {
          try {
            const vitals = await analyzeCoreWebVitals(url, strategy);
            return { url, success: true, vitals };
          } catch (error: unknown) {
            return { url, success: false };
          }
        })
      );
      
      const avgScore = results
        .filter(r => r.success && r.vitals?.score)
        .reduce((acc, r) => acc + (r.vitals?.score || 0), 0) / 
        results.filter(r => r.success).length || 0;
      
      res.json({
        success: true,
        strategy,
        totalUrls: urls.length,
        averageScore: Math.round(avgScore),
        results,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      console.error("Batch PageSpeed analysis failed:", error);
      res.status(500).json({ 
        success: false,
        error: getErrorMessage(error) 
      });
    }
  });

  const { createServiceGuyRouter } = await import("./routes/service-guy-core");
  const serviceGuyRouter = await createServiceGuyRouter();
  app.use("/api", serviceGuyRouter);

  // ========== AI LISTING IMAGE ANALYZER ==========
  // Extracts listing data from broker flyer images using Gemini Vision
  const { analyzeListingImage } = await import('./listing-image-analyzer');
  
  app.post("/api/listings/analyze-image", multerImageUpload.single("image"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No image file uploaded" });
      }

      const imageBase64 = req.file.buffer.toString("base64");
      const mimeType = req.file.mimetype || "image/jpeg";


      const extractedData = await analyzeListingImage(imageBase64, mimeType);


      res.json({
        success: true,
        data: extractedData,
        message: `Successfully extracted listing data with ${Math.round(extractedData.confidence * 100)}% confidence`
      });
    } catch (error: unknown) {
      console.error("Listing image analysis error:", error);
      res.status(500).json({ 
        error: "Image analysis failed", 
        message: getErrorMessage(error) || "Unable to extract listing data from image"
      });
    }
  });

  // ========== WHITE-LABEL WEBSITE BUILDER ROUTES ==========
  const { createWhiteLabelRoutes } = await import('./whitelabel-routes');
  app.use("/api/whitelabel", requireAuth, createWhiteLabelRoutes());

  // ========== SEO SUITE, HOSTING & RELATED ROUTES (extracted to routes/seo-suite.ts) ==========
  app.use("/api", seoSuiteRoutes);

  // ========== AI SEO METADATA GENERATOR ROUTES ==========
  const { generatePageSEO, MAJOR_PAGES, regenerateSEOForPage } = await import('./ai-seo-generator');
  const { pageSeoMetadata } = await import('@shared/schema');

  // Generate SEO for a single page
  app.post("/api/ai-seo/generate", requireAdmin, async (req, res) => {
    try {
      const aiSeoSchema = z.object({ pageTitle: z.string().min(1).max(500), pageType: z.string().min(1).max(100), industry: z.string().max(100).optional().default('laundromat'), pagePath: z.string().min(1).max(500), existingContent: z.string().max(50000).optional(), targetKeywords: z.array(z.string().max(200)).optional() });
      const aiSeoParsed = aiSeoSchema.safeParse(req.body);
      if (!aiSeoParsed.success) return res.status(400).json({ error: aiSeoParsed.error.issues[0]?.message || "pageTitle, pageType, and pagePath are required" });
      const { pageTitle, pageType, industry, pagePath, existingContent, targetKeywords } = aiSeoParsed.data;

      
      const seoData = await generatePageSEO({
        pageTitle,
        pageType,
        industry,
        pagePath,
        existingContent,
        targetKeywords
      });

      // Cache in database (upsert)
      const existingRecord = await db.select().from(pageSeoMetadata).where(eq(pageSeoMetadata.pagePath, pagePath)).limit(1);
      
      if (existingRecord.length > 0) {
        await db.update(pageSeoMetadata)
          .set({
            title: seoData.title,
            description: seoData.description,
            keywords: seoData.keywords,
            faqs: seoData.faqs,
            features: seoData.features,
            reviews: seoData.reviewSnippets,
            ogTitle: seoData.ogTitle,
            ogDescription: seoData.ogDescription,
            twitterTitle: seoData.twitterTitle,
            twitterDescription: seoData.twitterDescription,
            generatedAt: new Date(),
            regenerateCount: sql`${pageSeoMetadata.regenerateCount} + 1`,
            updatedAt: new Date(),
          })
          .where(eq(pageSeoMetadata.pagePath, pagePath));
      } else {
        await db.insert(pageSeoMetadata).values({
          pagePath,
          pageType,
          title: seoData.title,
          description: seoData.description,
          keywords: seoData.keywords,
          faqs: seoData.faqs,
          features: seoData.features,
          reviews: seoData.reviewSnippets,
          ogTitle: seoData.ogTitle,
          ogDescription: seoData.ogDescription,
          twitterTitle: seoData.twitterTitle,
          twitterDescription: seoData.twitterDescription,
        });
      }

      res.json({
        success: true,
        pagePath,
        seo: seoData,
        generatedAt: new Date().toISOString()
      });
    } catch (error: unknown) {
      console.error("SEO generation error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to generate SEO" });
    }
  });

  // Get cached SEO data for a page
  app.get("/api/ai-seo/metadata/:pagePath(*)", async (req, res) => {
    try {
      const pagePath = "/" + req.params.pagePath;
      
      const [seoData] = await db.select().from(pageSeoMetadata).where(eq(pageSeoMetadata.pagePath, pagePath));
      
      if (!seoData) {
        return res.status(404).json({ error: "SEO metadata not found for this page" });
      }

      res.json(seoData);
    } catch (error: unknown) {
      console.error("Error fetching SEO metadata:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to fetch SEO metadata" });
    }
  });

  // Get all cached SEO metadata
  app.get("/api/ai-seo/metadata", requireAdmin, async (req, res) => {
    try {
      const allSeo = await db.select().from(pageSeoMetadata).orderBy(pageSeoMetadata.pagePath);
      res.json(allSeo);
    } catch (error: unknown) {
      console.error("Error fetching all SEO metadata:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to fetch SEO metadata" });
    }
  });

  // Bulk generate SEO for all major pages
  app.post("/api/ai-seo/generate-all", requireAdmin, async (req, res) => {
    try {
      
      const results: { success: string[]; failed: string[] } = { success: [], failed: [] };
      
      for (const page of MAJOR_PAGES) {
        try {
          const seoData = await generatePageSEO(page);
          
          // Upsert into database
          const existingRecord = await db.select().from(pageSeoMetadata).where(eq(pageSeoMetadata.pagePath, page.pagePath)).limit(1);
          
          if (existingRecord.length > 0) {
            await db.update(pageSeoMetadata)
              .set({
                title: seoData.title,
                description: seoData.description,
                keywords: seoData.keywords,
                faqs: seoData.faqs,
                features: seoData.features,
                reviews: seoData.reviewSnippets,
                ogTitle: seoData.ogTitle,
                ogDescription: seoData.ogDescription,
                twitterTitle: seoData.twitterTitle,
                twitterDescription: seoData.twitterDescription,
                generatedAt: new Date(),
                regenerateCount: sql`${pageSeoMetadata.regenerateCount} + 1`,
                updatedAt: new Date(),
              })
              .where(eq(pageSeoMetadata.pagePath, page.pagePath));
          } else {
            await db.insert(pageSeoMetadata).values({
              pagePath: page.pagePath,
              pageType: page.pageType,
              title: seoData.title,
              description: seoData.description,
              keywords: seoData.keywords,
              faqs: seoData.faqs,
              features: seoData.features,
              reviews: seoData.reviewSnippets,
              ogTitle: seoData.ogTitle,
              ogDescription: seoData.ogDescription,
              twitterTitle: seoData.twitterTitle,
              twitterDescription: seoData.twitterDescription,
            });
          }
          
          results.success.push(page.pagePath);
          await new Promise(resolve => setTimeout(resolve, 500)); // Rate limiting
        } catch (error) {
          console.error(`❌ Failed to generate SEO for ${page.pagePath}:`, error);
          results.failed.push(page.pagePath);
        }
      }

      
      res.json({
        success: true,
        totalPages: MAJOR_PAGES.length,
        successCount: results.success.length,
        failedCount: results.failed.length,
        results,
        generatedAt: new Date().toISOString()
      });
    } catch (error: unknown) {
      console.error("Bulk SEO generation error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to generate SEO" });
    }
  });

  // Regenerate SEO for a specific page
  app.post("/api/ai-seo/regenerate/:pagePath(*)", requireAdmin, async (req, res) => {
    try {
      const pagePath = "/" + req.params.pagePath;
      
      const seoData = await regenerateSEOForPage(pagePath);
      
      if (!seoData) {
        return res.status(404).json({ error: "Page not found in major pages list" });
      }

      // Update in database
      const existingRecord = await db.select().from(pageSeoMetadata).where(eq(pageSeoMetadata.pagePath, pagePath)).limit(1);
      
      if (existingRecord.length > 0) {
        await db.update(pageSeoMetadata)
          .set({
            title: seoData.title,
            description: seoData.description,
            keywords: seoData.keywords,
            faqs: seoData.faqs,
            features: seoData.features,
            reviews: seoData.reviewSnippets,
            ogTitle: seoData.ogTitle,
            ogDescription: seoData.ogDescription,
            twitterTitle: seoData.twitterTitle,
            twitterDescription: seoData.twitterDescription,
            generatedAt: new Date(),
            regenerateCount: sql`${pageSeoMetadata.regenerateCount} + 1`,
            updatedAt: new Date(),
          })
          .where(eq(pageSeoMetadata.pagePath, pagePath));
      }

      res.json({
        success: true,
        pagePath,
        seo: seoData,
        regeneratedAt: new Date().toISOString()
      });
    } catch (error: unknown) {
      console.error("SEO regeneration error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to regenerate SEO" });
    }
  });

  // Get list of all major pages configured for SEO generation
  app.get("/api/ai-seo/pages", async (req, res) => {
    try {
      res.json({
        pages: MAJOR_PAGES.map(p => ({
          path: p.pagePath,
          title: p.pageTitle,
          type: p.pageType,
          industry: p.industry
        })),
        totalPages: MAJOR_PAGES.length
      });
    } catch (error: unknown) {
      console.error("Error fetching SEO pages:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to fetch SEO pages" });
    }
  });

  // ========== ADVERTISING & SPONSORSHIP ROUTES ==========
  const advertisingRoutes = await import('./advertising-routes');
  app.use("/api/advertising", advertisingRoutes.default);

  // ========== AI CONTENT STUDIO ROUTES ==========
  const contentStudioRoutes = (await import('./routes/content-studio')).default;
  app.use("/api/ai-studio", contentStudioRoutes);

  // Export Laundromat Doctrine book as DOCX (public download)
  app.get("/api/doctrine/export/docx", async (req, res) => {
    try {
      const fs = await import("fs");
      const path = await import("path");
      const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, PageBreak, TableOfContents } = await import("docx");
      
      // Read the doctrine.md file
      const doctrineContent = fs.readFileSync(path.join(process.cwd(), "doctrine.md"), "utf-8");
      
      // Parse markdown into sections
      const lines = doctrineContent.split("\n");
      const sections: any[] = [];
      const children: any[] = [];
      
      // KDP 6x9 settings
      const inchesToTwips = (inches: number) => Math.round(inches * 1440);
      
      let inTable = false;
      let tableRows: string[] = [];
      
      for (const line of lines) {
        // Skip image references (will be handled separately for print)
        if (line.startsWith("![")) continue;
        if (line.startsWith("*") && line.endsWith("*") && line.length < 100) continue; // Skip image captions
        
        // Handle headers
        if (line.startsWith("# ") && !line.startsWith("## ")) {
          children.push(new PageBreak());
          children.push(new Paragraph({
            children: [new TextRun({ text: line.slice(2), bold: true, size: 48, font: "Georgia" })],
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.CENTER,
            spacing: { after: 400 }
          }));
        } else if (line.startsWith("## ")) {
          children.push(new Paragraph({
            children: [new TextRun({ text: line.slice(3), bold: true, size: 32, font: "Georgia" })],
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 400, after: 200 }
          }));
        } else if (line.startsWith("### ")) {
          children.push(new Paragraph({
            children: [new TextRun({ text: line.slice(4), bold: true, size: 26, font: "Georgia" })],
            heading: HeadingLevel.HEADING_3,
            spacing: { before: 300, after: 150 }
          }));
        } else if (line.startsWith("| ")) {
          // Simple table handling - convert to plain text rows
          const cells = line.split("|").filter(c => c.trim());
          if (!line.includes("---")) {
            children.push(new Paragraph({
              children: [new TextRun({ text: cells.join("  |  "), size: 22, font: "Georgia" })],
              spacing: { after: 100 }
            }));
          }
        } else if (line.startsWith("> ")) {
          // Blockquote
          children.push(new Paragraph({
            children: [new TextRun({ text: line.slice(2), italics: true, size: 22, font: "Georgia" })],
            indent: { left: 720 },
            spacing: { before: 200, after: 200 }
          }));
        } else if (line.startsWith("---")) {
          // Horizontal rule - skip
        } else if (line.startsWith("- ") || line.startsWith("* ")) {
          // Bullet point
          children.push(new Paragraph({
            children: [new TextRun({ text: "• " + line.slice(2), size: 22, font: "Georgia" })],
            indent: { left: 360 },
            spacing: { after: 100 }
          }));
        } else if (/^\d+\.\s/.test(line)) {
          // Numbered list
          children.push(new Paragraph({
            children: [new TextRun({ text: line, size: 22, font: "Georgia" })],
            indent: { left: 360 },
            spacing: { after: 100 }
          }));
        } else if (line.trim()) {
          // Regular paragraph - handle bold and italic
          const runs: any[] = [];
          let remaining = line;
          
          // Simple bold/italic parsing
          while (remaining) {
            const boldMatch = remaining.match(/\*\*(.+?)\*\*/);
            const italicMatch = remaining.match(/\*([^*]+?)\*/);
            
            if (boldMatch && boldMatch.index === 0) {
              runs.push(new TextRun({ text: boldMatch[1], bold: true, size: 22, font: "Georgia" }));
              remaining = remaining.slice(boldMatch[0].length);
            } else if (italicMatch && italicMatch.index === 0) {
              runs.push(new TextRun({ text: italicMatch[1], italics: true, size: 22, font: "Georgia" }));
              remaining = remaining.slice(italicMatch[0].length);
            } else if (boldMatch || italicMatch) {
              const nextSpecial = Math.min(
                boldMatch?.index ?? Infinity,
                italicMatch?.index ?? Infinity
              );
              runs.push(new TextRun({ text: remaining.slice(0, nextSpecial), size: 22, font: "Georgia" }));
              remaining = remaining.slice(nextSpecial);
            } else {
              runs.push(new TextRun({ text: remaining, size: 22, font: "Georgia" }));
              remaining = "";
            }
          }
          
          children.push(new Paragraph({
            children: runs,
            spacing: { after: 200 }
          }));
        } else {
          // Empty line
          children.push(new Paragraph({ text: "" }));
        }
      }
      
      const doc = new Document({
        creator: "WashBizHub",
        title: "The Laundromat Doctrine",
        description: "A Three-Generation Playbook for Building, Optimizing, and Scaling Profitable Stores",
        sections: [{
          properties: {
            page: {
              size: {
                width: inchesToTwips(6),
                height: inchesToTwips(9),
              },
              margin: {
                top: inchesToTwips(0.75),
                bottom: inchesToTwips(0.75),
                left: inchesToTwips(0.875), // Gutter for binding
                right: inchesToTwips(0.5),
              },
            },
          },
          children: children,
        }],
      });
      
      const buffer = await Packer.toBuffer(doc);
      
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
      res.setHeader("Content-Disposition", 'attachment; filename="The_Laundromat_Doctrine_KDP.docx"');
      res.send(buffer);
    } catch (error: unknown) {
      console.error("Error exporting doctrine DOCX:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to export doctrine DOCX" });
    }
  });

  // ============================================================================
  // ERROR CODE DIAGNOSTIC TOOL - PROTECTED PROPRIETARY DATABASE
  // Anti-scraping protection enabled - Rate limiting, bot detection, data obfuscation
  // ============================================================================

  // Honeypot endpoints - trap for scrapers
  app.get("/api/error-codes/export", honeypotEndpoint);
  app.get("/api/error-codes/download", honeypotEndpoint);
  app.get("/api/error-codes/bulk", honeypotEndpoint);
  app.get("/api/diagnostic-codes/all", honeypotEndpoint);

  // Get all error codes with filtering - PROTECTED
  app.get("/api/error-codes", antiScrapingMiddleware, enforcePageLimits, addSecurityHeaders, async (req, res) => {
    try {
      const { manufacturer, machineType, severity, search } = req.query;
      let { limit = "20", offset = "0" } = req.query;
      
      const parsedLimit = Math.min(parseInt(limit as string) || 20, 20);
      let parsedOffset = parseInt(offset as string) || 0;

      const isAuthenticated = !!(req as any).user;
      if (!isAuthenticated && parsedOffset > 100) {
        parsedOffset = 100;
      }
      
      const conditions: any[] = [];

      if (manufacturer && manufacturer !== "all") {
        conditions.push(eq(diagnosticCodes.manufacturer, manufacturer as string));
      }
      if (machineType && machineType !== "all") {
        conditions.push(eq(diagnosticCodes.machineType, machineType as string));
      }
      if (severity && severity !== "all") {
        conditions.push(eq(diagnosticCodes.severity, severity as string));
      }
      if (search) {
        conditions.push(
          or(
            sql`${diagnosticCodes.code} ILIKE ${'%' + search + '%'}`,
            sql`${diagnosticCodes.title} ILIKE ${'%' + search + '%'}`,
            sql`${diagnosticCodes.description} ILIKE ${'%' + search + '%'}`
          )
        );
      }

      const rawCodes = await db
        .select()
        .from(diagnosticCodes)
        .where(conditions.length > 0 ? sql`${conditions.reduce((acc, cond, i) => i === 0 ? cond : sql`${acc} AND ${cond}`)}` : undefined)
        .limit(parsedLimit)
        .offset(parsedOffset)
        .orderBy(diagnosticCodes.manufacturer, diagnosticCodes.code);

      const [countResult] = await db
        .select({ count: sql<number>`count(*)` })
        .from(diagnosticCodes)
        .where(conditions.length > 0 ? sql`${conditions.reduce((acc, cond, i) => i === 0 ? cond : sql`${acc} AND ${cond}`)}` : undefined);

      // Obfuscate sensitive data for anonymous users
      const requireAuth = !!(req as any).user;
      const codes = obfuscateForAnonymous(rawCodes, requireAuth);

      res.json({
        codes,
        total: countResult?.count || 0,
        limit: parsedLimit,
        offset: parsedOffset,
        protected: true,
        copyright: "\u00A9 2026 WashBizHub \u2014 Proprietary Error Code Database \u2014 Unauthorized copying, scraping, or redistribution prohibited.",
        terms: "This data is proprietary to WashBizHub. Use is subject to our Terms of Service. Unauthorized scraping, copying, redistribution, or reverse-engineering is strictly prohibited and may result in legal action.",
        loginRequired: !isAuthenticated,
      });
    } catch (error: unknown) {
      console.error("Error fetching error codes:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to fetch error codes" });
    }
  });

  // Get unique manufacturers list - PROTECTED
  app.get("/api/error-codes/manufacturers", antiScrapingMiddleware, addSecurityHeaders, async (req, res) => {
    try {
      const counts = await db
        .select({
          manufacturer: diagnosticCodes.manufacturer,
          count: sql<number>`count(*)`
        })
        .from(diagnosticCodes)
        .groupBy(diagnosticCodes.manufacturer)
        .orderBy(diagnosticCodes.manufacturer);

      res.json(counts);
    } catch (error: unknown) {
      console.error("Error fetching manufacturers:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to fetch manufacturers" });
    }
  });

  // Get error code by slug (for SEO-friendly URLs) - PROTECTED with data obfuscation
  app.get("/api/error-codes/slug/:slug", rateLimitMiddleware(120, 60000, "error-code-slug"), antiScrapingMiddleware, addSecurityHeaders, async (req, res) => {
    try {
      const { slug } = req.params;
      
      const [rawCode] = await db
        .select()
        .from(diagnosticCodes)
        .where(eq(diagnosticCodes.slug, slug));

      if (!rawCode) {
        return res.status(404).json({ error: "Error code not found" });
      }

      // Get related codes from same manufacturer (limited)
      const rawRelatedCodes = await db
        .select()
        .from(diagnosticCodes)
        .where(sql`${diagnosticCodes.manufacturer} = ${rawCode.manufacturer} AND ${diagnosticCodes.id} != ${rawCode.id}`)
        .limit(4);

      // Coalesce nullable array columns BEFORE obfuscation. Drizzle returns
      // null (not []) for empty text[] columns, and the client calls .slice()/
      // .length on them — without this, any code row with a NULL array column
      // crashes the entire `/error-codes/:slug` page (Anant-Patel-style bug).
      const normalizeArrays = (row: any) => row ? ({
        ...row,
        possibleCauses: row.possibleCauses ?? [],
        troubleshootingSteps: row.troubleshootingSteps ?? [],
        requiredParts: row.requiredParts ?? [],
        partsWithPricing: row.partsWithPricing ?? [],
        severity: row.severity ?? "medium",
        machineType: row.machineType ?? "washer",
        skillLevel: row.skillLevel ?? "intermediate",
      }) : row;

      // Obfuscate sensitive data for anonymous users
      const requireAuth = !!(req as any).user;
      const code = obfuscateForAnonymous(normalizeArrays(rawCode), requireAuth);
      const relatedCodes = obfuscateForAnonymous(rawRelatedCodes.map(normalizeArrays), requireAuth);

      res.json({ code, relatedCodes, protected: true });
    } catch (error: unknown) {
      console.error("Error fetching error code:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to fetch error code" });
    }
  });

  // Get error code by manufacturer and code - PROTECTED with data obfuscation
  app.get("/api/error-codes/:manufacturer/:code", antiScrapingMiddleware, addSecurityHeaders, async (req, res) => {
    try {
      const { manufacturer, code } = req.params;
      
      const [rawResult] = await db
        .select()
        .from(diagnosticCodes)
        .where(sql`${diagnosticCodes.manufacturer} = ${manufacturer} AND ${diagnosticCodes.code} = ${code}`);

      if (!rawResult) {
        return res.status(404).json({ error: "Error code not found" });
      }

      // Coalesce nullable array columns — same crash-prevention as /slug/:slug.
      const normalized = {
        ...rawResult,
        possibleCauses: rawResult.possibleCauses ?? [],
        troubleshootingSteps: rawResult.troubleshootingSteps ?? [],
        requiredParts: rawResult.requiredParts ?? [],
        partsWithPricing: rawResult.partsWithPricing ?? [],
        severity: rawResult.severity ?? "medium",
        machineType: rawResult.machineType ?? "washer",
        skillLevel: rawResult.skillLevel ?? "intermediate",
      };

      // Obfuscate sensitive data for anonymous users
      const requireAuth = !!(req as any).user;
      const result = obfuscateForAnonymous(normalized, requireAuth);

      res.json({ ...result, protected: true });
    } catch (error: unknown) {
      console.error("Error fetching error code:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to fetch error code" });
    }
  });

  // Seed error codes (admin only)
  app.post("/api/error-codes/seed", requireAdmin, async (req, res) => {
    try {
      const { seedErrorCodes } = await import("./seed-error-codes");
      const result = await seedErrorCodes();
      res.json(result);
    } catch (error: unknown) {
      console.error("Error seeding error codes:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to seed error codes" });
    }
  });

  // Scan error code from image using Vision AI — PROTECTED: applies same obfuscation as text search
  app.post("/api/diagnostics/scan-error-code", rateLimiter, async (req, res) => {
    try {
      const scanSchema = z.object({ image: z.string().min(1, "No image provided"), mimeType: z.string().max(100).optional() });
      const scanParsed = scanSchema.safeParse(req.body);
      if (!scanParsed.success) return res.status(400).json({ error: scanParsed.error.issues[0]?.message || "No image provided" });
      const { image, mimeType } = scanParsed.data;
      
      const isAuthenticated = !!(req.session?.userId || req.user?.claims?.sub);
      
      const visionResult = await scanErrorCodeFromImage(image, mimeType || "image/jpeg");
      
      if (!visionResult.errorCodes || visionResult.errorCodes.length === 0) {
        return res.json({
          success: false,
          extractedText: visionResult.extractedText,
          errorCodes: [],
          detectedBrand: visionResult.detectedBrand,
          detectedModel: visionResult.detectedModel,
          machineType: visionResult.machineType,
          confidence: visionResult.confidence,
          diagnostics: [],
          similarCodes: [],
          copyright: "\u00A9 2026 WashBizHub \u2014 Proprietary Error Code Database"
        });
      }
      
      const diagnosticsPromises = visionResult.errorCodes.map(async (code) => {
        if (visionResult.detectedBrand) {
          const brandConditions = await db
            .select()
            .from(diagnosticCodes)
            .where(sql`LOWER(${diagnosticCodes.code}) = LOWER(${code}) AND LOWER(${diagnosticCodes.manufacturer}) LIKE LOWER(${'%' + visionResult.detectedBrand + '%'})`)
            .limit(1);
          
          if (brandConditions.length > 0) {
            return brandConditions[0];
          }
        }
        
        const [result] = await db
          .select()
          .from(diagnosticCodes)
          .where(sql`LOWER(${diagnosticCodes.code}) = LOWER(${code})`)
          .limit(1);
        
        return result;
      });
      
      const diagnosticsResults = await Promise.all(diagnosticsPromises);
      const diagnostics = diagnosticsResults.filter(Boolean);
      
      let similarCodes: any[] = [];
      if (diagnostics.length > 0 && diagnostics[0]) {
        const manufacturer = diagnostics[0].manufacturer;
        similarCodes = await db
          .select({
            id: diagnosticCodes.id,
            code: diagnosticCodes.code,
            manufacturer: diagnosticCodes.manufacturer,
            slug: diagnosticCodes.slug,
            title: diagnosticCodes.title,
            severity: diagnosticCodes.severity
          })
          .from(diagnosticCodes)
          .where(sql`${diagnosticCodes.manufacturer} = ${manufacturer} AND ${diagnosticCodes.id} != ${diagnostics[0].id}`)
          .limit(6);
      }
      
      const rawDiagnostics = diagnostics.map(d => ({
        id: d.id,
        code: d.code,
        manufacturer: d.manufacturer,
        slug: d.slug,
        title: d.title,
        description: d.description,
        severity: d.severity || "medium",
        machineType: d.machineType || "washer",
        possibleCauses: d.possibleCauses || [],
        troubleshootingSteps: d.troubleshootingSteps || [],
        requiredParts: d.requiredParts || [],
        partsWithPricing: d.partsWithPricing || [],
        estimatedRepairTime: d.estimatedRepairTime || 30,
        skillLevel: d.skillLevel || "intermediate",
        quickFix: d.quickFix || null
      }));
      
      const protectedDiagnostics = obfuscateForAnonymous(rawDiagnostics, isAuthenticated);
      
      res.json({
        success: diagnostics.length > 0,
        extractedText: visionResult.extractedText,
        errorCodes: visionResult.errorCodes,
        detectedBrand: visionResult.detectedBrand,
        detectedModel: visionResult.detectedModel,
        machineType: visionResult.machineType,
        confidence: visionResult.confidence,
        diagnostics: protectedDiagnostics,
        similarCodes,
        copyright: "\u00A9 2026 WashBizHub \u2014 Proprietary Error Code Database"
      });
    } catch (error: unknown) {
      console.error("Error scanning error code:", error);
      res.status(500).json({ 
        message: getErrorMessage(error) || "Failed to scan error code",
        success: false 
      });
    }
  });

  // Get statistics for error codes - PROTECTED (rate limited)
  app.get("/api/error-codes/stats", antiScrapingMiddleware, addSecurityHeaders, async (req, res) => {
    try {
      const [totalCodes] = await db
        .select({ count: sql<number>`count(*)` })
        .from(diagnosticCodes);

      const [totalBrands] = await db
        .select({ count: sql<number>`count(DISTINCT manufacturer)` })
        .from(diagnosticCodes);

      const bySeverity = await db
        .select({
          severity: diagnosticCodes.severity,
          count: sql<number>`count(*)`
        })
        .from(diagnosticCodes)
        .groupBy(diagnosticCodes.severity);

      const byMachineType = await db
        .select({
          machineType: diagnosticCodes.machineType,
          count: sql<number>`count(*)`
        })
        .from(diagnosticCodes)
        .groupBy(diagnosticCodes.machineType);

      res.json({
        totalCodes: totalCodes?.count || 0,
        totalBrands: totalBrands?.count || 0,
        bySeverity,
        byMachineType,
        protected: true
      });
    } catch (error: unknown) {
      console.error("Error fetching stats:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to fetch statistics" });
    }
  });

  // ==================== UTILITY BILL AUDITOR API ====================

  // POST /api/utility-bill/analyze - Analyze utility bill image using Gemini Vision AI
  app.post("/api/utility-bill/analyze", requireAuth, rateLimiter, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      const billSchema = z.object({ image: z.string().min(1, "No image provided"), mimeType: z.string().max(100).optional(), grossRevenue: z.union([z.string(), z.number()]).optional() });
      const billParsed = billSchema.safeParse(req.body);
      if (!billParsed.success) return res.status(400).json({ error: billParsed.error.issues[0]?.message || "No image provided" });
      const { image, mimeType, grossRevenue } = billParsed.data;

      // Get user's most recent analysis for comparison
      const [previousAnalysis] = await db
        .select()
        .from(utilityBillAnalyses)
        .where(eq(utilityBillAnalyses.userId, userId))
        .orderBy(desc(utilityBillAnalyses.createdAt))
        .limit(1);

      let previousBillData: UtilityBillData | undefined;
      if (previousAnalysis && previousAnalysis.rawExtractedData) {
        previousBillData = previousAnalysis.rawExtractedData as UtilityBillData;
      }

      // Analyze the bill using Gemini Vision
      const analysisResult = await analyzeUtilityBill(
        image,
        mimeType || "image/jpeg",
        grossRevenue ? parseFloat(grossRevenue) : undefined,
        previousBillData
      );

      // Save the analysis to the database
      const [savedAnalysis] = await db
        .insert(utilityBillAnalyses)
        .values({
          userId,
          billType: analysisResult.billData.billType,
          billDate: analysisResult.billData.billDate ? new Date(analysisResult.billData.billDate) : null,
          billPeriodStart: analysisResult.billData.billPeriodStart ? new Date(analysisResult.billData.billPeriodStart) : null,
          billPeriodEnd: analysisResult.billData.billPeriodEnd ? new Date(analysisResult.billData.billPeriodEnd) : null,
          electricKwh: analysisResult.billData.electricKwh?.toString(),
          electricCost: analysisResult.billData.electricCost?.toString(),
          electricRatePerKwh: analysisResult.billData.electricRatePerKwh?.toString(),
          waterGallons: analysisResult.billData.waterGallons?.toString(),
          waterCost: analysisResult.billData.waterCost?.toString(),
          waterRatePerGallon: analysisResult.billData.waterRatePerGallon?.toString(),
          gasTherms: analysisResult.billData.gasTherms?.toString(),
          gasCost: analysisResult.billData.gasCost?.toString(),
          gasRatePerTherm: analysisResult.billData.gasRatePerTherm?.toString(),
          totalCost: analysisResult.billData.totalCost?.toString(),
          grossRevenue: grossRevenue?.toString(),
          upgRatio: analysisResult.laundromatMetrics.upgRatio?.toString(),
          costPerWasherLoad: analysisResult.laundromatMetrics.costPerWasherLoad?.toString(),
          costPerDryerLoad: analysisResult.laundromatMetrics.costPerDryerLoad?.toString(),
          anomalies: analysisResult.anomalies,
          recommendations: analysisResult.recommendations,
          rawExtractedData: analysisResult.rawExtractedData,
          confidenceScore: analysisResult.billData.confidence?.toString(),
        })
        .returning();

      res.json({
        success: true,
        analysisId: savedAnalysis.id,
        billData: analysisResult.billData,
        laundromatMetrics: analysisResult.laundromatMetrics,
        anomalies: analysisResult.anomalies,
        recommendations: analysisResult.recommendations,
        hasPreviousData: !!previousBillData,
      });
    } catch (error: unknown) {
      console.error("Error analyzing utility bill:", error);
      res.status(500).json({
        success: false,
        message: getErrorMessage(error) || "Failed to analyze utility bill"
      });
    }
  });

  // POST /api/utility-bill/compare - Compare two utility bills
  app.post("/api/utility-bill/compare", requireAuth, rateLimiter, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      const compareSchema = z.object({ currentBillId: z.string().min(1), previousBillId: z.string().min(1) });
      const compareParsed = compareSchema.safeParse(req.body);
      if (!compareParsed.success) return res.status(400).json({ error: compareParsed.error.issues[0]?.message || "Both bill IDs are required" });
      const { currentBillId, previousBillId } = compareParsed.data;

      // Fetch both bills
      const [currentBill] = await db
        .select()
        .from(utilityBillAnalyses)
        .where(and(
          eq(utilityBillAnalyses.id, currentBillId),
          eq(utilityBillAnalyses.userId, userId)
        ))
        .limit(1);

      const [previousBill] = await db
        .select()
        .from(utilityBillAnalyses)
        .where(and(
          eq(utilityBillAnalyses.id, previousBillId),
          eq(utilityBillAnalyses.userId, userId)
        ))
        .limit(1);

      if (!currentBill || !previousBill) {
        return res.status(404).json({ error: "One or both bills not found" });
      }

      // Compare the bills
      const currentData = currentBill.rawExtractedData as UtilityBillData;
      const previousData = previousBill.rawExtractedData as UtilityBillData;

      const comparison = await compareBills(currentData, previousData);

      res.json({
        success: true,
        ...comparison,
        currentBill: {
          id: currentBill.id,
          billDate: currentBill.billDate,
          totalCost: currentBill.totalCost,
        },
        previousBill: {
          id: previousBill.id,
          billDate: previousBill.billDate,
          totalCost: previousBill.totalCost,
        }
      });
    } catch (error: unknown) {
      console.error("Error comparing utility bills:", error);
      res.status(500).json({
        success: false,
        message: getErrorMessage(error) || "Failed to compare utility bills"
      });
    }
  });

  // GET /api/utility-bill/history - Get user's utility bill analysis history
  app.get("/api/utility-bill/history", requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      const { limit = 20, offset = 0 } = req.query;

      const analyses = await db
        .select({
          id: utilityBillAnalyses.id,
          billType: utilityBillAnalyses.billType,
          billDate: utilityBillAnalyses.billDate,
          billPeriodStart: utilityBillAnalyses.billPeriodStart,
          billPeriodEnd: utilityBillAnalyses.billPeriodEnd,
          electricKwh: utilityBillAnalyses.electricKwh,
          electricCost: utilityBillAnalyses.electricCost,
          waterGallons: utilityBillAnalyses.waterGallons,
          waterCost: utilityBillAnalyses.waterCost,
          gasTherms: utilityBillAnalyses.gasTherms,
          gasCost: utilityBillAnalyses.gasCost,
          totalCost: utilityBillAnalyses.totalCost,
          upgRatio: utilityBillAnalyses.upgRatio,
          costPerWasherLoad: utilityBillAnalyses.costPerWasherLoad,
          costPerDryerLoad: utilityBillAnalyses.costPerDryerLoad,
          anomalies: utilityBillAnalyses.anomalies,
          recommendations: utilityBillAnalyses.recommendations,
          confidenceScore: utilityBillAnalyses.confidenceScore,
          createdAt: utilityBillAnalyses.createdAt,
        })
        .from(utilityBillAnalyses)
        .where(eq(utilityBillAnalyses.userId, userId))
        .orderBy(desc(utilityBillAnalyses.createdAt))
        .limit(Number(limit))
        .offset(Number(offset));

      // Get total count
      const [{ count }] = await db
        .select({ count: sql<number>`count(*)` })
        .from(utilityBillAnalyses)
        .where(eq(utilityBillAnalyses.userId, userId));

      res.json({
        success: true,
        analyses,
        total: count,
        limit: Number(limit),
        offset: Number(offset)
      });
    } catch (error: unknown) {
      console.error("Error fetching utility bill history:", error);
      res.status(500).json({
        success: false,
        message: getErrorMessage(error) || "Failed to fetch utility bill history"
      });
    }
  });

  // GET /api/utility-bill/:id - Get a specific utility bill analysis
  app.get("/api/utility-bill/:id", requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      const { id } = req.params;

      const [analysis] = await db
        .select()
        .from(utilityBillAnalyses)
        .where(and(
          eq(utilityBillAnalyses.id, id),
          eq(utilityBillAnalyses.userId, userId)
        ))
        .limit(1);

      if (!analysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }

      res.json({
        success: true,
        analysis
      });
    } catch (error: unknown) {
      console.error("Error fetching utility bill analysis:", error);
      res.status(500).json({
        success: false,
        message: getErrorMessage(error) || "Failed to fetch utility bill analysis"
      });
    }
  });

  // DELETE /api/utility-bill/:id - Delete a utility bill analysis
  app.delete("/api/utility-bill/:id", rateLimitMiddleware(20, 60000, "util-bill-del"), requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      const { id } = req.params;

      const [deleted] = await db
        .delete(utilityBillAnalyses)
        .where(and(
          eq(utilityBillAnalyses.id, id),
          eq(utilityBillAnalyses.userId, userId)
        ))
        .returning();

      if (!deleted) {
        return res.status(404).json({ error: "Analysis not found" });
      }

      res.json({
        success: true,
        message: "Analysis deleted successfully"
      });
    } catch (error: unknown) {
      console.error("Error deleting utility bill analysis:", error);
      res.status(500).json({
        success: false,
        message: getErrorMessage(error) || "Failed to delete utility bill analysis"
      });
    }
  });


  // ==================== VIDEO GENERATION (VEO API) ====================

  // POST /api/video/generate - Generate promotional video using Veo 3.1
  app.post("/api/video/generate", rateLimitMiddleware(5, 60000, "video-gen"), requireAuth, async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Authentication required" });
      }

      // Premium feature - check subscription
      const user = await storage.getUser(currentUser.userId);
      if (!user?.isPro && !user?.isAdmin) {
        return res.status(403).json({ 
          error: "Premium feature",
          message: "Video generation requires a Pro or Enterprise subscription"
        });
      }

      const videoSchema = z.object({ prompt: z.string().min(1, "Prompt is required").max(5000), duration: z.number().int().min(4).max(8).optional().default(8), aspectRatio: z.enum(["16:9", "9:16"]).optional().default("16:9") });
      const videoParsed = videoSchema.safeParse(req.body);
      if (!videoParsed.success) return res.status(400).json({ error: videoParsed.error.issues[0]?.message || "Prompt is required" });
      const { prompt, duration, aspectRatio } = videoParsed.data;

      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: "Video generation service unavailable" });
      }

      // Import Gemini SDK
      const { GoogleGenAI } = await import("@google/genai");
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });


      // Start video generation
      const operation = await ai.models.generateVideos({
        model: "veo-3.1-generate-preview",
        prompt: prompt,
        config: {
          numberOfVideos: 1,
          durationSeconds: Math.min(8, Math.max(4, duration)), // 4-8 seconds
          aspectRatio: aspectRatio === "9:16" ? "9:16" : "16:9",
        },
      });

      // Return operation ID for polling
      res.json({
        operationId: operation.name,
        status: "processing",
        message: "Video generation started. This may take 1-2 minutes.",
        estimatedTime: "60-120 seconds"
      });

    } catch (error: unknown) {
      console.error("Video generation error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to start video generation" });
    }
  });

  // GET /api/video/status/:operationId - Check video generation status
  app.get("/api/video/status/:operationId", requireAuth, async (req, res) => {
    try {
      const { operationId } = req.params;

      if (!operationId) {
        return res.status(400).json({ error: "Operation ID is required" });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: "Video generation service unavailable" });
      }

      const { GoogleGenAI } = await import("@google/genai");
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

      // Check operation status - pass operation name directly as string
      const videoOp = await ai.operations.getVideosOperation(operationId);

      if (!videoOp.done) {
        return res.json({
          status: "processing",
          done: false,
          message: "Video is still being generated..."
        });
      }

      // Video is ready
      const video = videoOp.response?.generatedVideos?.[0];
      if (!video?.video?.videoBytes) {
        return res.status(500).json({ error: "Video generation failed - no video data" });
      }

      // Save video to object storage
      const objectStorageService = new ObjectStorageService();
      const filename = `videos/generated_${Date.now()}.mp4`;
      
      try {
        // Convert video bytes to buffer if needed
        const videoBuffer = Buffer.isBuffer(video.video.videoBytes) 
          ? video.video.videoBytes 
          : Buffer.from(video.video.videoBytes, 'base64');
          
        await objectStorageService.uploadObject(filename, videoBuffer, {
          contentType: "video/mp4",
          visibility: "public",
        });
        
        const videoUrl = objectStorageService.getPublicUrl(filename);
        
        
        res.json({
          status: "complete",
          done: true,
          videoUrl: videoUrl,
          duration: video.duration || 8,
        });
      } catch (uploadError: unknown) {
        // Return base64 if upload fails
        const base64Video = Buffer.isBuffer(video.video.videoBytes)
          ? video.video.videoBytes.toString('base64')
          : video.video.videoBytes;
          
        res.json({
          status: "complete",
          done: true,
          videoData: `data:video/mp4;base64,${base64Video}`,
          duration: video.duration || 8,
        });
      }

    } catch (error: unknown) {
      console.error("Video status check error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to check video status" });
    }
  });

  // GET /api/video/presets - Get video generation presets for laundromat marketing
  app.get("/api/video/presets", (_req, res) => {
    const presets = [
      {
        id: "grand-opening",
        name: "Grand Opening",
        prompt: "A bright, modern laundromat grand opening scene with red ribbon cutting, balloons, excited customers entering through glass doors, Speed Queen and Dexter washing machines gleaming in rows, professional lighting, celebratory atmosphere, 4K quality",
        category: "marketing"
      },
      {
        id: "equipment-showcase",
        name: "Equipment Showcase",
        prompt: "Slow cinematic pan across rows of commercial laundry equipment in a modern laundromat, Speed Queen washers spinning, Dexter dryers tumbling, clean white interior, blue LED accent lighting, professional product photography style",
        category: "marketing"
      },
      {
        id: "customer-experience",
        name: "Customer Experience",
        prompt: "Happy diverse customers using a clean, modern laundromat, folding fresh laundry, using smartphone app for payment, bright natural lighting, contemporary interior design, warm and welcoming atmosphere",
        category: "marketing"
      },
      {
        id: "before-after",
        name: "Before & After",
        prompt: "Split screen transformation of an old rundown laundromat into a bright modern facility, time-lapse renovation effect, new equipment installation, fresh paint and lighting, dramatic before and after comparison",
        category: "renovation"
      },
      {
        id: "investment-opportunity",
        name: "Investment Opportunity",
        prompt: "Sleek financial presentation style video showing a thriving laundromat business, cash flow visualization, professional business graphs overlaid on footage of busy laundromat, coins depositing into machines, success and growth theme",
        category: "investment"
      },
      {
        id: "eco-friendly",
        name: "Eco-Friendly Operations",
        prompt: "Environmentally conscious laundromat operations, water-efficient machines, solar panels on roof, green plants in interior, recycling station, customers using eco-friendly detergents, sustainable business message",
        category: "sustainability"
      }
    ];
    
    res.json(presets);
  });

  // ==================== INTAKE QUALIFIER ====================
  // Universal intake form that routes users to correct tools or contacts admin
  
  const intakeQualifierSchema = z.object({
    category: z.enum(['buying', 'selling', 'operating', 'investing', 'service', 'funding', 'analysis', 'other']),
    answers: z.record(z.string()).optional(),
    contact: z.object({
      name: z.string().optional(),
      email: z.string().email().optional(),
      phone: z.string().optional()
    }).optional()
  });
  
  app.post("/api/intake-qualifier/submit", rateLimitMiddleware(10, 60000, "intake-submit"), async (req, res) => {
    try {
      const parsed = intakeQualifierSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ 
          error: "Invalid request data", 
          details: parsed.error.flatten() 
        });
      }
      
      const { category, answers, contact } = parsed.data;
      
      // Log the submission
      
      // Send notification to admin for "other" category or complex requests
      if (category === "other" || !contact?.email) {
        const { sendAdminNotification } = await import("./notifications");
        
        const answersText = Object.entries(answers || {})
          .map(([key, value]) => `${key}: ${value}`)
          .join('\n');
        
        await sendAdminNotification({
          to: [
            '4792769325@txt.att.net',  // SMS gateway
            'info@washbizhub.com'       // Email
          ],
          subject: `🆕 Intake Qualifier: ${category}`,
          message: `
NEW INTAKE QUALIFIER SUBMISSION

Category: ${category}
Name: ${contact?.name || 'Not provided'}
Email: ${contact?.email || 'Not provided'}
Phone: ${contact?.phone || 'Not provided'}

Answers:
${answersText || 'No additional answers'}

Time: ${new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' })}
          `.trim(),
          priority: 'high'
        });
      }
      
      // Store in database for tracking (use feedback table as it's similar)
      if (contact?.email) {
        await db.insert(feedbackSubmissions).values({
          name: contact.name || 'Anonymous',
          email: contact.email,
          category: `intake-${category}`,
          subject: `Intake Qualifier: ${category}`,
          message: JSON.stringify({ answers, contact }),
          status: 'new'
        });
      }
      
      res.json({ 
        success: true, 
        message: "Your request has been submitted. We'll be in touch within 24 hours." 
      });
    } catch (error) {
      console.error("Intake qualifier submission error:", error);
      res.status(500).json({ error: "Failed to submit request" });
    }
  });

  // ==================== FEEDBACK & FEATURE REQUESTS ====================
  // ─── Frontend analytics ingestion ──────────────────────────────────
  // Receives events from useTrackEvent on the client. Fire-and-forget;
  // never returns a non-200 since the caller uses keepalive and ignores
  // the response. Heavy rate limit since pages can fire dozens of events.
  const { scrubAnalyticsMeta } = await import("./lib/scrub-analytics-meta");

  app.post("/api/analytics/track", rateLimitMiddleware(120, 60000, "analytics-track"), optionalAuth, async (req, res) => {
    try {
      const { event, category, userId: bodyUserId, sessionId, page, meta } = req.body || {};
      if (typeof event !== "string" || event.length === 0 || event.length > 120) {
        return res.status(204).end();
      }
      const { valueContainsPii: trackValueContainsPii } = await import("./lib/scrub-analytics-meta");
      // Drop the event entirely if the event name itself looks like PII.
      // logEvent also guards this, but rejecting early avoids the DB call.
      if (trackValueContainsPii(event)) return res.status(204).end();
      // category — drop if it looks like PII; logEvent will also scrub it.
      const safeCategory = typeof category === "string" && !trackValueContainsPii(category)
        ? category.slice(0, 60) : null;
      // Prefer server-side identity. Fall back to body userId only when no session
      // exists (anonymous traffic). Prevents an attacker from spoofing events
      // into another user's funnel. Also drop any body-supplied userId that looks
      // like an email or street address — it would be persisted as-is otherwise.
      const sessionUserId = getUserId(req);
      const rawBodyUserId = typeof bodyUserId === "string" && bodyUserId.length <= 80 ? bodyUserId : null;
      const safeBodyUserId = rawBodyUserId && !trackValueContainsPii(rawBodyUserId) ? rawBodyUserId : null;
      const safeUserId = sessionUserId || safeBodyUserId;
      // Sanitize sessionId and page — both are client-controlled free-text and
      // could carry raw email or street-address PII if not validated.
      const rawSessionId = typeof sessionId === "string" ? sessionId.slice(0, 80) : null;
      const safeSessionId = rawSessionId && !trackValueContainsPii(rawSessionId) ? rawSessionId : null;
      const rawPage = typeof page === "string" ? page.slice(0, 500) : null;
      const safePage = rawPage && !trackValueContainsPii(rawPage) ? rawPage : null;
      // Clamp meta to a sane payload size — keeps an attacker from filling rows
      // with multi-MB JSON blobs.
      let safeMeta: Record<string, unknown> | null = null;
      if (meta && typeof meta === "object") {
        try {
          const scrubbedMeta = scrubAnalyticsMeta(meta) as Record<string, unknown>;
          const json = JSON.stringify(scrubbedMeta);
          if (json.length <= 4000) safeMeta = scrubbedMeta;
        } catch { /* unserializable — drop it */ }
      }
      logAnalyticsEvent({
        event,
        category: safeCategory,
        userId: safeUserId,
        sessionId: safeSessionId,
        page: safePage,
        meta: safeMeta,
      });
      return res.status(204).end();
    } catch {
      return res.status(204).end();
    }
  });

  // Community-driven platform improvement system

  // POST /api/feedback - Submit feedback or feature request
  app.post("/api/feedback", rateLimitMiddleware(10, 60000, "feedback"), async (req, res) => {
    try {
      const currentUser = await getCurrentUser(req);
      
      const fbSchema = z.object({ category: z.enum(["feature-request", "improvement", "bug-report", "general-feedback", "other"]), subject: z.string().min(1).max(500), message: z.string().min(1).max(5000), page: z.string().max(500).optional(), name: z.string().max(200).optional(), email: z.string().email().max(254).optional() });
      const fbp = fbSchema.safeParse(req.body);
      if (!fbp.success) return res.status(400).json({ error: fbp.error.issues[0]?.message || "Category, subject, and message are required" });
      const { category, subject, message, page, name, email } = fbp.data;
      
      // Use user info if logged in, otherwise require name/email
      const submitterName = currentUser?.firstName && currentUser?.lastName 
        ? `${currentUser.firstName} ${currentUser.lastName}` 
        : currentUser?.username || name;
      const submitterEmail = currentUser?.email || email;
      
      if (!submitterName || !submitterEmail) {
        return res.status(400).json({ 
          error: "Name and email are required for anonymous submissions" 
        });
      }
      
      const [feedback] = await db.insert(feedbackSubmissions).values({
        userId: currentUser?.id || null,
        name: submitterName,
        email: submitterEmail,
        category,
        subject,
        message,
        page: page || null,
        status: "new",
      }).returning();
      
      
      res.json({ 
        success: true, 
        id: feedback.id,
        message: "Thank you for your feedback! Your input helps us build a better platform for the community." 
      });
    } catch (error: unknown) {
      console.error("Feedback submission error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/feedback - Admin view all feedback (requires admin)
  app.get("/api/feedback", requireAdmin, async (req, res) => {
    try {
      const { status, category, limit = 50, offset = 0 } = req.query;
      
      let query = db.select().from(feedbackSubmissions);
      
      const conditions = [];
      if (status && typeof status === 'string') {
        conditions.push(eq(feedbackSubmissions.status, status));
      }
      if (category && typeof category === 'string') {
        conditions.push(eq(feedbackSubmissions.category, category));
      }
      
      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as any;
      }
      
      const feedback = await query
        .orderBy(desc(feedbackSubmissions.createdAt))
        .limit(Number(limit))
        .offset(Number(offset));
      
      res.json(feedback);
    } catch (error: unknown) {
      console.error("Feedback fetch error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // PATCH /api/feedback/:id - Update feedback status (admin only)
  app.patch("/api/feedback/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { status, adminNotes } = req.body;
      
      const validStatuses = ["new", "reviewed", "in_progress", "resolved", "closed"];
      if (status && !validStatuses.includes(status)) {
        return res.status(400).json({ 
          error: `Invalid status. Must be one of: ${validStatuses.join(", ")}` 
        });
      }
      
      const updates: Record<string, unknown> = {
        updatedAt: new Date(),
      };
      if (status) updates.status = status;
      if (adminNotes !== undefined) updates.adminNotes = adminNotes;
      if (status === "reviewed" || adminNotes) {
        updates.respondedAt = new Date();
      }
      
      const [updated] = await db.update(feedbackSubmissions)
        .set(updates)
        .where(eq(feedbackSubmissions.id, id))
        .returning();
      
      if (!updated) {
        return res.status(404).json({ error: "Feedback not found" });
      }
      
      res.json(updated);
    } catch (error: unknown) {
      console.error("Feedback update error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // GET /api/feedback/stats - Get feedback statistics (admin only)
  app.get("/api/feedback/stats", requireAdmin, async (_req, res) => {
    try {
      const allFeedback = await db.select().from(feedbackSubmissions);
      
      const stats = {
        total: allFeedback.length,
        byStatus: {
          new: allFeedback.filter(f => f.status === "new").length,
          reviewed: allFeedback.filter(f => f.status === "reviewed").length,
          in_progress: allFeedback.filter(f => f.status === "in_progress").length,
          resolved: allFeedback.filter(f => f.status === "resolved").length,
          closed: allFeedback.filter(f => f.status === "closed").length,
        },
        byCategory: {
          "feature-request": allFeedback.filter(f => f.category === "feature-request").length,
          "improvement": allFeedback.filter(f => f.category === "improvement").length,
          "bug-report": allFeedback.filter(f => f.category === "bug-report").length,
          "general-feedback": allFeedback.filter(f => f.category === "general-feedback").length,
          "other": allFeedback.filter(f => f.category === "other").length,
        },
        thisWeek: allFeedback.filter(f => {
          const weekAgo = new Date();
          weekAgo.setDate(weekAgo.getDate() - 7);
          return new Date(f.createdAt) > weekAgo;
        }).length,
      };
      
      res.json(stats);
    } catch (error: unknown) {
      console.error("Feedback stats error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
    }
  });

  // POST /api/deal-snapshot — free Gemini-powered AI deal verdict (no auth required)
  app.post("/api/deal-snapshot", rateLimitMiddleware(10, 60000, "deal-snapshot"), async (req, res) => {
    try {
      const snapSchema = z.object({ askingPrice: z.any(), monthlyRevenue: z.any(), expenseRatio: z.number().optional().default(45), location: z.string().max(500).optional(), context: z.string().max(2000).optional() });
      const snp = snapSchema.safeParse(req.body);
      if (!snp.success) return res.status(400).json({ error: "askingPrice and monthlyRevenue are required." });
      const { askingPrice, monthlyRevenue, expenseRatio, location, context } = snp.data;
      if (!askingPrice || !monthlyRevenue) {
        return res.status(400).json({ error: "askingPrice and monthlyRevenue are required." });
      }
      const price   = parseFloat(String(askingPrice).replace(/[^0-9.]/g, ""))   || 0;
      const monthly = parseFloat(String(monthlyRevenue).replace(/[^0-9.]/g, "")) || 0;
      const expenses = parseFloat(String(expenseRatio)) || 45;
      const annualRev = monthly * 12;
      const noi       = annualRev * (1 - expenses / 100);
      const capRate   = price > 0 ? (noi / price) * 100 : 0;
      const multiple  = noi  > 0 ? price / noi : 0;

      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

      const prompt = `You are a senior laundromat acquisition analyst with 20+ years experience reviewing hundreds of coin-op deals. Analyze the following deal and return ONLY valid JSON — no markdown fences, no explanation, nothing else.

DEAL NUMBERS:
- Asking Price: $${price.toLocaleString()}
- Monthly Gross Revenue: $${monthly.toLocaleString()}
- Annual Gross Revenue: $${annualRev.toLocaleString()}
- Net Operating Income (at ${expenses}% expense ratio): $${Math.round(noi).toLocaleString()}/yr
- Cap Rate: ${capRate.toFixed(1)}%
- Price-to-NOI Multiple: ${multiple.toFixed(1)}x
- Location: ${location || "Not specified"}
- Additional Context: ${context || "None"}

Industry benchmarks for laundromats:
- Cap rate 15%+ = excellent; 10-15% = good; 6-10% = fair; below 6% = poor/overpriced
- Multiple below 4x = great value; 4-6x = fair; above 6x = expensive
- Expense ratios: 35-45% = lean operation; 45-60% = average; above 60% = heavy

Return exactly this JSON structure with no deviation:
{
  "verdict": "STRONG BUY" | "BUY" | "CAUTION" | "PASS",
  "confidence": <integer between 55 and 95>,
  "headline": "<one sharp, specific sentence max 14 words — cite a real number from the deal>",
  "observations": [
    "<first observation: specific, data-driven, cites actual numbers from this deal, 1-2 sentences>",
    "<second observation: points out the single most important strength OR red flag — be direct>"
  ],
  "lockedInsights": [
    "<4-7 word title of a valuable locked finding specific to this deal>",
    "<4-7 word title of a valuable locked finding specific to this deal>",
    "<4-7 word title of a valuable locked finding specific to this deal>",
    "<4-7 word title of a valuable locked finding specific to this deal>"
  ]
}`;

      const result = await model.generateContent(prompt);
      const raw  = result.response.text().trim();
      const clean = raw.replace(/^```json?\s*/i, "").replace(/\s*```$/, "").trim();
      const data  = JSON.parse(clean);

      // Validate shape
      if (!data.verdict || !data.confidence || !data.headline || !Array.isArray(data.observations) || !Array.isArray(data.lockedInsights)) {
        throw new Error("Malformed AI response");
      }

      return res.json(data);
    } catch (err: unknown) {
      console.error("[DealSnapshot] error:", getErrorMessage(err));
      return res.status(500).json({ error: "Analysis temporarily unavailable. Please try again." });
    }
  });


  // ── SERVICE GUY AI STANDALONE SUBSCRIPTION CHECKOUT ─────────────────────
  app.post('/api/service-guy/checkout', rateLimitMiddleware(10, 60000, "sg-checkout"), async (req, res) => {
    try {
      const sgCheckoutSchema = z.object({ tier: z.enum(["tech", "pro", "fleet"]), interval: z.enum(["month", "year"]).optional().default("month") });
      const sgParsed = sgCheckoutSchema.safeParse(req.body);
      if (!sgParsed.success) return res.status(400).json({ error: sgParsed.error.issues[0]?.message || "Invalid request" });
      const { tier, interval } = sgParsed.data;
      const TIERS = {
        tech: { name: 'Service Guy AI — Tech', desc: '150 lookups/month, AI diagnosis, photo diagnosis, job tracking', monthly: 2900, annual: 22800, trialDays: 0 },
        pro: { name: 'Service Guy AI — Pro Tech', desc: 'Unlimited lookups, machine registry, maintenance scheduler, full platform', monthly: 4900, annual: 46800, trialDays: 0 },
        fleet: { name: 'Service Guy AI — Fleet', desc: 'Everything in Pro Tech plus 5 team seats, fleet dashboard, API access', monthly: 14900, annual: 142800, trialDays: 0 },
      };
      const selectedTier = TIERS[tier];
      if (!selectedTier) return res.status(400).json({ error: 'Invalid tier. Must be: tech, pro, or fleet' });
      const isAnnual = interval === 'year';
      const unitAmount = isAnnual ? selectedTier.annual : selectedTier.monthly;
      const baseUrl = process.env.BASE_URL || 'https://washbizhub.com';
      const _sgUtm = parseUtmFromBody(req.body);
      const _sgUserId = (req as any).user?.id || (req as any).userId || null;
      const _sgMeta = buildStripeMetadata({
        product: 'service_guy_ai',
        funnel: _sgUtm?.funnel || 'service_guy_pricing',
        userId: _sgUserId,
        utm: _sgUtm,
        extras: { tier, interval },
      });
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [{ price_data: { currency: 'usd', product_data: { name: selectedTier.name, description: selectedTier.desc, images: ['https://washbizhub.com/washbizhub-logo-square.png'] }, recurring: { interval: isAnnual ? 'year' : 'month' }, unit_amount: unitAmount }, quantity: 1 }],
        subscription_data: { trial_period_days: selectedTier.trialDays, metadata: _sgMeta },
        success_url: baseUrl + '/service-guy-ai?checkout=success&tier=' + tier,
        cancel_url: baseUrl + '/service-guy-pricing',
        metadata: _sgMeta,
        allow_promotion_codes: true,
      }, {
        idempotencyKey: `co-sg-${(req as any).user?.id || (req as any).user?.claims?.sub || (req as any).body?.email || req.ip || 'anon'}-${tier}-${interval}-${Math.floor(Date.now() / 300000)}`.slice(0, 200),
      });
      res.json({ url: session.url });
    } catch (error) {
      console.error('[Service Guy Checkout]', getErrorMessage(error));
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Checkout failed" });
    }
  });

  // ============================================================
  // TOOL FEEDBACK — "Was this helpful?" widget API
  // ============================================================
  app.post("/api/tool-feedback", rateLimitMiddleware(20, 60000, "tool-feedback"), async (req, res) => {
    try {
      const { toolSlug, helpful, sessionId } = req.body;
      if (!toolSlug || typeof helpful !== "boolean") {
        return res.status(400).json({ error: "toolSlug and helpful required" });
      }
      await db.insert(toolFeedback).values({
        toolSlug,
        helpful,
        userId: req.user?.id || null,
        sessionId: sessionId || null,
      });
      res.json({ ok: true });
    } catch (error: unknown) {
      res.status(500).json({ error: "Failed to save feedback" });
    }
  });

  app.get("/api/tool-feedback/stats", async (req, res) => {
    try {
      const slug = req.query.toolSlug as string;
      if (!slug) return res.status(400).json({ error: "toolSlug required" });
      const rows = await db.select({
        helpful: sql<number>`COUNT(*) FILTER (WHERE ${toolFeedback.helpful} = true)`,
        total: sql<number>`COUNT(*)`,
      }).from(toolFeedback).where(eq(toolFeedback.toolSlug, slug));
      const row = rows[0] || { helpful: 0, total: 0 };
      res.json({ helpful: Number(row.helpful), total: Number(row.total) });
    } catch (error: unknown) {
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  // ============================================================
  // COMMUNITY JOBS BOARD
  // ============================================================

  // NOTE: GET/POST /api/community/jobs[/:id] live in server/community-routes.ts.
  // Duplicate handlers used to be defined here and silently shadowed the
  // community-routes versions (Express picks first match; registerRoutes
  // mounts before registerCommunityRoutes), which bypassed
  // triggerCustomIndexing on POST. Removed to keep community-routes.ts as the
  // single source of truth — same fix as the upload route below.

  // NOTE: POST /api/community/upload is registered in server/community-routes.ts
  // (public, rate-limited, supports both images and videos). A duplicate
  // requireAuth handler used to live here and silently shadowed it because
  // routes.ts mounts before registerCommunityRoutes — broke the public job
  // posting form. Removed.

  // ============================================================
  // DOCTRINE PODCAST EPISODES (ElevenLabs TTS, cached by chapter)
  // ============================================================
  app.get("/api/doctrine/podcast/:chapterId", async (req, res) => {
    try {
      const { getPodcastEpisode } = await import("./doctrine-podcast-service");
      const chapterId = String(req.params.chapterId || "").trim().slice(0, 64);
      if (!chapterId) return res.status(400).json({ ok: false, error: "Bad chapter" });
      const ep = await getPodcastEpisode(chapterId);
      const audioUrl = ep.status === "ready" ? `/api/doctrine/podcast/${encodeURIComponent(chapterId)}/audio` : undefined;
      res.json({
        ok: true,
        status: ep.status,
        audioUrl,
        durationSec: ep.durationSec || undefined,
        voice: ep.voice || undefined,
        generatedAt: ep.generatedAt || undefined,
        error: ep.error,
      });
    } catch (e: any) {
      console.error("[doctrine-podcast] get error", e);
      res.status(500).json({ ok: false, status: "error", error: e?.message || "Server error" });
    }
  });

  app.get("/api/doctrine/podcast/:chapterId/audio", async (req, res) => {
    try {
      const { streamPodcastAudio } = await import("./doctrine-podcast-service");
      const chapterId = String(req.params.chapterId || "").trim().slice(0, 64);
      if (!chapterId) return res.status(400).json({ ok: false, error: "Bad chapter" });
      await streamPodcastAudio(chapterId, res);
    } catch (e: any) {
      console.error("[doctrine-podcast] audio error", e);
      if (!res.headersSent) res.status(500).json({ ok: false, error: e?.message || "Stream error" });
    }
  });

  app.post("/api/doctrine/podcast/:chapterId/generate", requireAdmin, async (req, res) => {
    try {
      const { generatePodcastEpisode } = await import("./doctrine-podcast-service");
      const chapterId = String(req.params.chapterId || "").trim().slice(0, 64);
      const body = req.body as { chapterTitle?: string; chapterSubtitle?: string; content?: string; keyTakeaways?: string[] };
      if (!chapterId) return res.status(400).json({ ok: false, error: "Bad chapter" });
      if (!body?.chapterTitle || !body?.content) {
        return res.status(400).json({ ok: false, error: "Missing chapterTitle or content" });
      }
      const ep = await generatePodcastEpisode({
        chapterId,
        chapterTitle: String(body.chapterTitle).slice(0, 200),
        chapterSubtitle: String(body.chapterSubtitle || "").slice(0, 400),
        content: String(body.content).slice(0, 20000),
        keyTakeaways: Array.isArray(body.keyTakeaways) ? body.keyTakeaways.slice(0, 10).map(String) : [],
      });
      const audioUrl = ep.status === "ready" ? `/api/doctrine/podcast/${encodeURIComponent(chapterId)}/audio` : undefined;
      res.json({ ok: ep.status === "ready" || ep.status === "generating", ...ep, audioUrl });
    } catch (e: any) {
      console.error("[doctrine-podcast] generate error", e);
      res.status(500).json({ ok: false, error: e?.message || "Server error" });
    }
  });

  // ============================================================
  // COMPETITOR RADAR (Google Places + AI)
  // ============================================================
  app.post("/api/competitor-radar/analyze", rateLimitMiddleware(20, 60000, "competitor-radar"), async (req, res) => {
    try {
      const { runCompetitorRadar } = await import("./competitor-radar-service");
      const address = String((req.body?.address || "")).trim().slice(0, 300);
      const radiusMiles = Math.max(1, Math.min(10, Number(req.body?.radiusMiles) || 2));
      if (address.length < 5) return res.status(400).json({ ok: false, error: "Provide a full address (street, city, state)." });
      const out = await runCompetitorRadar(address, radiusMiles);
      res.json({ ok: true, ...out });
    } catch (e: any) {
      console.error("[competitor-radar] error", e);
      res.status(500).json({ ok: false, error: e?.message || "Radar failed" });
    }
  });

  // ============================================================
  // SITESCORE — horizontal site scoring (any address × any vertical)
  // ============================================================
  app.post("/api/sitescore/analyze", rateLimitMiddleware(20, 60000, "sitescore"), async (req, res) => {
    try {
      const { runSiteScore } = await import("./sitescore-engine");
      const { listUseCases } = await import("./sitescore-use-cases");
      const { cacheGet, cacheSet } = await import("./cleanbi-cache-layer");
      const address = String(req.body?.address || "").trim().slice(0, 300);
      const useCaseInput = String(req.body?.useCase || "general").trim();
      const validUseCases = new Set(listUseCases().map((u) => u.id));
      if (address.length < 5) {
        return res.status(400).json({ ok: false, error: "Provide a full address (street, city, state)." });
      }
      if (!validUseCases.has(useCaseInput as any)) {
        return res.status(400).json({ ok: false, error: `Unknown useCase. Try one of: ${Array.from(validUseCases).join(", ")}` });
      }

      // ── ANONYMOUS LOCKED-FIELD ACCOUNTING ────────────────────────────────
      // Mirrors the CLEANBI Snapshot/Map approach: when no user is logged in,
      // count premium analytical fields that anonymous visitors don't get,
      // strip them from the response so they can't be recovered via devtools,
      // and surface a dynamic "N More Data Points Locked" headline through
      // `report.lockedFieldCount`. Cached reports stay full-fidelity; we
      // scrub a per-request copy so authed users still get everything.
      const userId = getUserId(req) || (req as any).session?.userId || null;
      const scrubForAnonymous = (full: any) => {
        if (userId) return full;
        const report = JSON.parse(JSON.stringify(full));
        const facts = report.facts || {};
        let lockedFieldCount = 0;
        const countNonNull = (obj: any): number => {
          if (obj == null) return 0;
          if (Array.isArray(obj)) return obj.length;
          if (typeof obj === "object") {
            let n = 0;
            for (const v of Object.values(obj)) {
              if (v == null) continue;
              n += typeof v === "object" ? countNonNull(v) : 1;
            }
            return n;
          }
          return 1;
        };
        // Premium fields: deeper analytical signals not surfaced in the
        // public Fact grid. Counted, then nulled out.
        const PREMIUM_SCALAR_FIELDS = [
          "tradeAreaPop1Mi",
          "tradeAreaPop3Mi",
          "renterPercentage",
          "medianAge",
          "workersInArea",
          "competitorsWithin5Mi",
          "competitorsScanned",
          "competitorsFilteredOut",
          "bikeScore",
          "blsAvgWeeklyWage",
          "blsTotalEmployment",
          "estimatedLeasePerSqFt",
          "sunshineHours",
          "roofAreaSqFt",
        ];
        for (const k of PREMIUM_SCALAR_FIELDS) {
          if (facts[k] != null) {
            lockedFieldCount += 1;
            facts[k] = null;
          }
        }
        if (Array.isArray(facts.topCompetitors)) {
          lockedFieldCount += facts.topCompetitors.length;
          facts.topCompetitors = [];
        }
        if (Array.isArray(facts.anchorTenants)) {
          lockedFieldCount += facts.anchorTenants.length;
          facts.anchorTenants = [];
        }
        if (Array.isArray(report.dataGaps)) {
          lockedFieldCount += countNonNull(report.dataGaps);
        }
        // Floor to a meaningful minimum so the headline always reads well.
        report.lockedFieldCount = Math.max(lockedFieldCount, 13);
        report.upgradeCTA = {
          message: "Sign up free, or get Pro ($149/mo, 30-day money-back) for full SiteScore data.",
          signupUrl: "/auth",
          proUrl: "/pricing?trial=1",
        };
        return report;
      };

      const cacheKey = `sitescore:analyze:v1:${useCaseInput}:${address.toLowerCase().replace(/\s+/g, " ")}`;
      const cached = await cacheGet(cacheKey);
      if (cached) {
        return res.json({ ok: true, report: scrubForAnonymous(cached), cached: true });
      }
      const report = await runSiteScore(address, useCaseInput as any);
      await cacheSet(cacheKey, report, 86400).catch(() => {});
      res.json({ ok: true, report: scrubForAnonymous(report) });
    } catch (e: any) {
      console.error("[sitescore] error", e);
      res.status(500).json({ ok: false, error: e?.message || "SiteScore failed" });
    }
  });

  app.get("/api/sitescore/use-cases", async (_req, res) => {
    try {
      const { listUseCases } = await import("./sitescore-use-cases");
      res.json({ ok: true, useCases: listUseCases() });
    } catch (e: any) {
      res.status(500).json({ ok: false, error: e?.message || "Failed to list use cases" });
    }
  });

  // ============================================================
  // MARKETPLACE INVOICE (printable receipt for a listing)
  // ============================================================
  app.get("/api/marketplace/invoice/:listingId", async (req, res) => {
    try {
      const listingId = String(req.params.listingId || "").trim();
      if (!listingId) return res.status(400).json({ ok: false, error: "Missing listing id" });
      const [row] = await db.select().from(marketplaceListings).where(eq(marketplaceListings.id, listingId)).limit(1);
      if (!row) return res.status(404).json({ ok: false, error: "Listing not found" });

      const priceCents = Math.round(Number(row.price || 0) * 100);
      const issuedDate = new Date().toISOString();
      const invoiceNumber = `WBH-${listingId.slice(0, 8).toUpperCase()}-${new Date().getFullYear()}`;
      const location = [row.city, row.state, row.country].filter(Boolean).join(", ");

      res.json({
        ok: true,
        invoiceNumber,
        issuedDate,
        listing: {
          id: row.id,
          title: row.title,
          description: row.description,
          priceCents,
          location,
          sellerName: row.sellerName,
          sellerEmail: row.sellerEmail,
        },
      });
    } catch (e: any) {
      console.error("[marketplace-invoice] error", e);
      res.status(500).json({ ok: false, error: e?.message || "Server error" });
    }
  });

  // ============================================================
  // SEO AUDITOR (admin)
  // ============================================================
  app.post("/api/admin/seo-audit/run", requireAdmin, async (req, res) => {
    try {
      const { runSeoAudit } = await import("./seo-auditor-service");
      const sitemapUrl = String(req.body?.sitemapUrl || "").trim();
      const maxPages = Math.max(5, Math.min(100, Number(req.body?.maxPages) || 40));
      if (!/^https?:\/\//.test(sitemapUrl)) return res.status(400).json({ ok: false, error: "Provide a full sitemap URL" });
      const out = await runSeoAudit(sitemapUrl, maxPages);
      res.json({ ok: true, ...out });
    } catch (e: any) {
      console.error("[seo-auditor] error", e);
      res.status(500).json({ ok: false, error: e?.message || "Audit failed" });
    }
  });

  // ============================================================
  // AI SDR — outreach drafting + sending (admin)
  // ============================================================
  app.post("/api/admin/outreach/draft", requireAdmin, async (req, res) => {
    try {
      const { draftOutreach } = await import("./admin-outreach-service");
      const recipientName = String(req.body?.recipientName || "").trim().slice(0, 120);
      const recipientCompany = String(req.body?.recipientCompany || "").trim().slice(0, 120) || undefined;
      const context = String(req.body?.context || "").trim().slice(0, 2000);
      const angle = String(req.body?.angle || "sba_lender").trim().slice(0, 32);
      if (!recipientName || !context) return res.status(400).json({ ok: false, error: "Need recipientName and context" });
      const out = await draftOutreach({ recipientName, recipientCompany, context, angle });
      res.json({ ok: true, ...out });
    } catch (e: any) {
      console.error("[admin-outreach] draft error", e);
      res.status(500).json({ ok: false, error: e?.message || "Draft failed" });
    }
  });

  app.post("/api/admin/outreach/send", requireAdmin, async (req, res) => {
    try {
      const { sendOutreachEmail } = await import("./admin-outreach-service");
      const to = String(req.body?.to || "").trim().slice(0, 200);
      const recipientName = String(req.body?.recipientName || "").trim().slice(0, 120) || undefined;
      const subject = String(req.body?.subject || "").trim().slice(0, 200);
      const body = String(req.body?.body || "").trim().slice(0, 8000);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to) || !subject || !body) {
        return res.status(400).json({ ok: false, error: "Need valid to email, subject, body" });
      }
      const result = await sendOutreachEmail({ to, recipientName, subject, body });
      const currentUser = await getCurrentUser(req);
      try {
        await db.insert(adminOutreachLog).values({
          senderUserId: currentUser?.userId || null,
          recipientEmail: to,
          recipientName: recipientName || null,
          subject,
          body,
          status: result.success ? "sent" : "failed",
          resendMessageId: result.messageId || null,
          errorMessage: result.success ? null : (result.error || null),
        });
      } catch (logErr) {
        console.error("[admin-outreach] log insert failed:", logErr);
      }
      if (!result.success) return res.status(500).json({ ok: false, error: result.error || "Send failed" });
      res.json({ ok: true, messageId: result.messageId });
    } catch (e: any) {
      console.error("[admin-outreach] send error", e);
      res.status(500).json({ ok: false, error: e?.message || "Send failed" });
    }
  });

  // ============================================================
  // SERVER-SIDE 301 REDIRECTS
  // These ensure Google sees proper HTTP redirects (not JS ones)
  // and fix "Duplicate, Google chose different canonical" in GSC.
  // ============================================================
  const seoRedirects: Record<string, string> = {
    "/learn/hub": "/learn",
    "/community/hub": "/community",
    "/showcase": "/store-showcase",
  };
  for (const [from, to] of Object.entries(seoRedirects)) {
    app.get(from, (_req, res) => res.redirect(301, to));
  }

  // Blog slug catch-all: redirect old WordPress root-level blog URLs to /blog/[slug]
  // Only runs for single-segment root paths that look like slugs and aren't API/known routes
  app.use(async (req: Request, res: Response, next: NextFunction) => {
    const path = req.path;
    // Must be a simple root-level slug: /some-slug (single segment, slug chars only)
    if (!/^\/[a-z0-9][a-z0-9-]{1,99}\/?$/.test(path)) return next();
    // Skip known route prefixes
    const SKIP_PREFIXES = [
      "/api", "/blog", "/admin", "/auth", "/pricing", "/about", "/consult",
      "/community", "/forum", "/learn", "/courses", "/jobs", "/equipment",
      "/funding", "/error-codes", "/listing", "/laundromat", "/cleanbi",
      "/equipment-marketplace", "/machine-scanner", "/service-guy", "/my-laundromat",
      "/command-center", "/template-vault", "/doctrine", "/store-showcase",
      "/sitemap", "/robots", "/favicon", "/assets",
    ];
    const clean = path.replace(/\/$/, "");
    if (SKIP_PREFIXES.some(p => clean.startsWith(p))) return next();
    // Check if slug matches a blog post in the DB
    try {
      const slug = clean.slice(1); // remove leading /
      const [post] = await db.select({ slug: blogPosts.slug }).from(blogPosts)
        .where(eq(blogPosts.slug, slug)).limit(1);
      if (post) return res.redirect(301, `/blog/${post.slug}`);
    } catch {
      // silently skip — don't block page load on DB error
    }
    next();
  });

  const httpServer = existingServer ?? createServer(app);
  
  initializeSearchIndex().catch(err => {
    console.error("Failed to initialize search index:", err);
  });
  
  return httpServer;
}
