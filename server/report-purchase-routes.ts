import { Router, Request, Response } from "express";
import Stripe from "stripe";
import { db } from "./db";
import { reportPurchases, reportProducts, users, reportCreditPurchases, reportCreditUsage, acquisitionMemos } from "@shared/schema";
import { eq, and, or, desc, sql, ne } from "drizzle-orm";
import { randomBytes } from "crypto";
import bcrypt from "bcrypt";
import { sendEmail } from "./resend-client";
import { getUserId } from "./services/unified-auth";
import { buildStripeMetadata, parseUtmFromBody, getStripeConsent } from "./lib/stripe-metadata";
import { ACQUISITION_MEMO_PRICE_CENTS, LAUNDROMAT_PLAN_PRICE_CENTS } from "@shared/subscription-tiers";
import {
  CLEANBI_OFFERS,
  getCleanbiOffer,
  isActiveCleanbiOffer,
  type CleanbiOffer,
  type CleanbiOfferId,
} from "@shared/cleanbi-offers";
import {
  createCleanbiAddressFingerprint,
  describeReportAccessPurchase,
  resolveCleanbiEntitlementFromPurchase,
} from "./lib/cleanbi-gate";

/**
 * Claim an anonymous credit purchase to a real user account.
 *
 * THE BUG THIS FIXES: Anonymous buyers (no logged-in session) could complete
 * Stripe Checkout for a $49 credit pack but the credits were never granted
 * to anyone — `if (purchase.userId)` was silently skipped in both the webhook
 * and the verify endpoint. The buyer paid and got nothing. Ad-killer.
 *
 * Behavior:
 *  - If the purchase is already linked to a user, no-op.
 *  - Otherwise find-or-create a user by email, link the purchase, grant
 *    credits atomically, and email a magic link so the buyer can sign in
 *    and spend them.
 *
 * Idempotent: safe to call from both the webhook and the verify endpoint.
 * Returns the resolved userId and whether a magic link was sent.
 */
export async function claimAnonymousCreditPurchase(
  purchaseId: string,
): Promise<{ userId: string | null; magicLinkSent: boolean; createdUser: boolean }> {
  const [purchase] = await db.select().from(reportCreditPurchases)
    .where(eq(reportCreditPurchases.id, purchaseId)).limit(1);
  if (!purchase) return { userId: null, magicLinkSent: false, createdUser: false };
  if (purchase.userId) return { userId: purchase.userId, magicLinkSent: false, createdUser: false };

  const email = (purchase.email || "").toLowerCase().trim();
  if (!email) return { userId: null, magicLinkSent: false, createdUser: false };

  // Find-or-create a user by email so we have somewhere to grant the credits.
  // Race-safe: if two concurrent claims for the same email both miss the
  // initial select, the loser hits a unique-email violation; we re-select.
  let [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  let createdUser = false;
  if (!user) {
    try {
      [user] = await db.insert(users).values({
        email,
        emailVerified: false,
      }).returning();
      createdUser = true;
    } catch (err: any) {
      // Postgres unique_violation = 23505. Re-read whoever won the insert.
      if (err?.code === "23505" || /duplicate key/i.test(String(err?.message))) {
        [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      } else {
        throw err;
      }
    }
  }
  if (!user) return { userId: null, magicLinkSent: false, createdUser: false };

  // Atomic claim+grant in a single transaction. If the credit grant fails
  // (transient DB error, etc.), the purchase row stays unclaimed so the
  // next call can retry — no "claimed but never granted" stranded state.
  // The internal optimistic UPDATE also prevents double-claim races between
  // webhook + verify endpoint.
  const { claimReportCreditPurchaseAtomic } = await import("./lib/credits");
  const claimResult = await claimReportCreditPurchaseAtomic({
    purchaseId: purchase.id,
    userId: user.id,
    amount: purchase.creditsAdded,
    email,
    eventType: "credit_pack_claim_anonymous",
    description: `${purchase.creditsAdded}-credit pack (anonymous claim ${purchase.id})`,
  });

  if (!claimResult.claimed) {
    // Either someone else won the claim race, or the grant returned a
    // non-retryable reason (e.g. duplicate already-handled). Re-read so the
    // caller gets the actual winner's userId.
    const [fresh] = await db.select().from(reportCreditPurchases)
      .where(eq(reportCreditPurchases.id, purchase.id)).limit(1);
    return { userId: fresh?.userId ?? user.id, magicLinkSent: false, createdUser };
  }

  // Email a magic-link so the buyer can sign in and actually spend the credits.
  // Uses the same token pattern as the verify-magic-link flow (15-min token, bcrypt hash).
  let magicLinkSent = false;
  try {
    const token = randomBytes(32).toString("hex");
    const tokenHash = await bcrypt.hash(token, 10);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await db.update(users).set({
      emailVerificationToken: tokenHash,
      emailVerificationExpires: expiresAt,
    }).where(eq(users.id, user.id));

    const devDomain = process.env.REPLIT_DEV_DOMAIN;
    const baseUrl = devDomain
      ? (devDomain.startsWith("http") ? devDomain : `https://${devDomain}`)
      : "https://washbizhub.com";
    const magicLink = `${baseUrl}/auth/verify?token=${token}&email=${encodeURIComponent(email)}&next=${encodeURIComponent("/cleanbi-explorer")}`;

    await sendEmail({
      to: email,
      subject: `Sign in to use your ${purchase.creditsAdded} CLEANBI credit${purchase.creditsAdded > 1 ? "s" : ""}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0A1628; color: #fff; border-radius: 12px; overflow: hidden;">
          <div style="padding: 28px; text-align: center; border-bottom: 2px solid #C8A661;">
            <h1 style="color: #C8A661; margin: 0; font-size: 22px;">Your credits are ready</h1>
          </div>
          <div style="padding: 28px;">
            <p style="font-size: 15px; line-height: 1.6; margin: 0 0 18px;">
              Thanks for your purchase. We've added <strong>${purchase.creditsAdded} report credit${purchase.creditsAdded > 1 ? "s" : ""}</strong> to a new WashBizHub account for ${email}.
            </p>
            <p style="font-size: 15px; line-height: 1.6; margin: 0 0 22px;">
              Click the button below to sign in and run your CLEANBI report. The link expires in 15 minutes.
            </p>
            <div style="text-align: center; margin: 22px 0;">
              <a href="${magicLink}" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px;">
                Sign in &amp; use my credits
              </a>
            </div>
            <p style="font-size: 12px; color: #94a3b8; text-align: center; margin-top: 22px;">
              Credits never expire. If the button doesn't work, paste this link into your browser:<br/>
              <span style="color: #94a3b8; word-break: break-all;">${magicLink}</span>
            </p>
          </div>
        </div>
      `,
    });
    magicLinkSent = true;
    console.log(`✅ [claim-anon-credits] Granted ${purchase.creditsAdded} credits + magic link → ${email}`);
  } catch (err) {
    console.error(`❌ [claim-anon-credits] Magic link email failed for ${email}:`, err);
    // Credits are still granted — buyer can sign in via Clerk (sign-in page)
    // and the auto-claim flow will attach the credits to their account on first load.
    // Don't fail the whole claim.
  }

  return { userId: user.id, magicLinkSent, createdUser };
}

/**
 * Claim an anonymous one-time report purchase (CLEANBI report, valuation,
 * acquisition memo) to a real user account — mirrors `claimAnonymousCreditPurchase`.
 *
 * Why: anonymous buyers were getting their report via the email access-link
 * but if they later signed up with the same email, the purchase record stayed
 * orphaned (`userId IS NULL`). Their account showed no purchase history.
 *
 * Race-safe: uses the same find-or-create-by-email + atomic-link pattern.
 * For acquisition memos, also links `acquisition_memos.userId` so the buyer
 * sees the memo in `/my-memos` after sign-in.
 */
export async function claimAnonymousReportPurchase(
  purchaseId: string,
): Promise<{ userId: string | null; createdUser: boolean }> {
  const [purchase] = await db.select().from(reportPurchases)
    .where(eq(reportPurchases.id, purchaseId)).limit(1);
  if (!purchase) return { userId: null, createdUser: false };
  if (purchase.userId) return { userId: purchase.userId, createdUser: false };

  const email = (purchase.email || "").toLowerCase().trim();
  if (!email) return { userId: null, createdUser: false };

  let [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  let createdUser = false;
  if (!user) {
    try {
      [user] = await db.insert(users).values({ email, emailVerified: false }).returning();
      createdUser = true;
    } catch (err: any) {
      if (err?.code === "23505" || /duplicate key/i.test(String(err?.message))) {
        [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      } else {
        throw err;
      }
    }
  }
  if (!user) return { userId: null, createdUser: false };

  // Atomically link the purchase only if still unlinked. CAS-style: only the
  // caller that flips `userId IS NULL → user.id` "wins" and runs side effects.
  // Mirrors `claimAnonymousCreditPurchase` for idempotency under webhook replay.
  const linked = await db.update(reportPurchases)
    .set({ userId: user.id })
    .where(and(
      eq(reportPurchases.id, purchase.id),
      sql`${reportPurchases.userId} IS NULL`,
    ))
    .returning({ id: reportPurchases.id });

  if (linked.length === 0) {
    // Another caller already claimed it — bail out without re-running side effects.
    const [fresh] = await db.select({ userId: reportPurchases.userId })
      .from(reportPurchases).where(eq(reportPurchases.id, purchase.id)).limit(1);
    return { userId: fresh?.userId ?? null, createdUser };
  }

  // For acquisition memos: also link the memo row so it appears in /my-memos.
  // Also IS NULL-guarded so a re-run can't clobber a different owner.
  if (purchase.reportType === "acquisition_memo" && purchase.stripeSessionId) {
    try {
      await db.update(acquisitionMemos)
        .set({ userId: user.id })
        .where(and(
          eq(acquisitionMemos.stripeSessionId, purchase.stripeSessionId),
          sql`${acquisitionMemos.userId} IS NULL`,
        ));
    } catch (err) {
      console.error(`[claim-anon-report] memo link failed for ${purchase.id}:`, err);
    }
  }

  // Same pattern for laundromat_plan: link the plan row to the new account.
  if (purchase.reportType === "laundromat_plan" && purchase.stripeSessionId) {
    try {
      const { laundromatPlans } = await import("@shared/schema");
      await db.update(laundromatPlans)
        .set({ userId: user.id })
        .where(and(
          eq(laundromatPlans.stripeSessionId, purchase.stripeSessionId),
          sql`${laundromatPlans.userId} IS NULL`,
        ));
    } catch (err) {
      console.error(`[claim-anon-report] plan link failed for ${purchase.id}:`, err);
    }
  }

  console.log(`✅ [claim-anon-report] Linked ${purchase.reportType} purchase ${purchase.id} → ${email}`);
  return { userId: user.id, createdUser };
}

const router = Router();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-06-20" as any,
});

// Report product definitions with pricing
const REPORT_PRODUCTS = {
  cleanbi: {
    name: CLEANBI_OFFERS.cleanbi_full_report.name,
    description: CLEANBI_OFFERS.cleanbi_full_report.description,
    priceInCents: CLEANBI_OFFERS.cleanbi_full_report.priceInCents,
    features: [...CLEANBI_OFFERS.cleanbi_full_report.features],
  },
  cleanbi_quick_look: {
    name: CLEANBI_OFFERS.cleanbi_quick_look.name,
    description: CLEANBI_OFFERS.cleanbi_quick_look.description,
    priceInCents: CLEANBI_OFFERS.cleanbi_quick_look.priceInCents,
    features: [...CLEANBI_OFFERS.cleanbi_quick_look.features],
  },
  valuation: {
    name: "Business Valuation Report",
    description: "Professional valuation estimate with comparable sales and financial modeling",
    priceInCents: 4900, // $49
    features: [
      "Multiple valuation methods",
      "Comparable sales analysis",
      "Cash flow projections",
      "Risk assessment",
      "Investment summary"
    ]
  },
  acquisition_memo: {
    name: "Acquisition Memo (Premium)",
    description: "15-section investment-grade memo for a specific laundromat acquisition. Instantly generated, emailed as PDF, downloadable, and shareable. Worth $1,500 from a broker — yours in 60 seconds.",
    priceInCents: ACQUISITION_MEMO_PRICE_CENTS, // sourced from shared/subscription-tiers.ts
    features: [
      "Executive Verdict (BUY / PASS / NEGOTIATE)",
      "Full 17-Factor Scorecard with per-factor commentary",
      "Demographic Deep-Dive (Census tract data)",
      "Competition Atlas with named weaknesses",
      "Financial Model + NOI projection",
      "Risk Flag Register (H/M/L)",
      "Maximum Offer Cap recommendation",
      "Negotiation Playbook (5 leverage points)",
      "90-Day Operational Plan",
      "Walk / Transit / Traffic intelligence",
      "Lease & Equipment due-diligence checklist",
      "Market Position SWOT",
      "AI Analyst Notes",
      "Methodology + Sources Appendix",
      "Premium PDF emailed instantly + downloadable + shareable",
    ],
  },
  laundromat_plan: {
    name: "New Build Plan (Engineering-Grade)",
    description: "Banker-grade $499 deliverable for a new-build laundromat. Engineering utility load (gas/electric/water/sewer), MEP narrative, state permit checklist, build-cost roll-up, 3-year projection, risk register. Emailed as a stamped-quality PDF in 60 seconds — sized for a banker, plan reviewer, or contractor.",
    priceInCents: LAUNDROMAT_PLAN_PRICE_CENTS,
    features: [
      "Engineering utility load letter (peak gas BTU/hr, electrical amperage, water GPM, sewer DFU)",
      "MEP narrative interpreting loads (gas/electric/water/sewer sizing)",
      "State-specific permit checklist with authority + cost + timeline",
      "Build cost roll-up (equipment, build-out, MEP, permits, working capital, contingency)",
      "3-year revenue projection with conservative ramp (65/90/100%)",
      "Risk register (H/M/L color-coded with mitigations)",
      "Banker summary suitable for SBA loan package",
      "Methodology + sources appendix (auditable)",
      "Premium PDF emailed instantly + downloadable + shareable"
    ]
  }
};

type ReportType = keyof typeof REPORT_PRODUCTS;

const REPORT_CHECKOUT_FULFILLMENT_MODES = new Set(["quick_look", "full_report", "acquisition_memo"]);

function resolveCheckoutOffer(
  reportType: string | undefined,
  requestedOfferId: string | undefined,
): { offer: CleanbiOffer | null; reportType: string | undefined; error?: string } {
  if (requestedOfferId) {
    if (!isActiveCleanbiOffer(requestedOfferId)) {
      return { offer: null, reportType, error: "Unknown or inactive offer" };
    }
    const offer = getCleanbiOffer(requestedOfferId as CleanbiOfferId);
    if (!offer || !REPORT_CHECKOUT_FULFILLMENT_MODES.has(offer.fulfillmentMode)) {
      return { offer: null, reportType, error: "Offer is not available through this checkout" };
    }
    const canonicalReportType =
      offer.id === "cleanbi_full_report" ? "cleanbi" :
      offer.id === "cleanbi_quick_look" ? "cleanbi_quick_look" :
      offer.id === "acquisition_memo" ? "acquisition_memo" :
      reportType;
    return {
      offer,
      reportType: canonicalReportType,
    };
  }

  if (reportType === "cleanbi") {
    return {
      offer: CLEANBI_OFFERS.cleanbi_full_report,
      reportType: "cleanbi",
    };
  }
  if (reportType === "cleanbi_quick_look") {
    return {
      offer: CLEANBI_OFFERS.cleanbi_quick_look,
      reportType: "cleanbi_quick_look",
    };
  }
  if (reportType === "acquisition_memo") {
    return {
      offer: CLEANBI_OFFERS.acquisition_memo,
      reportType,
    };
  }

  return { offer: null, reportType };
}

// Get available report products
router.get("/api/report-products", async (req: Request, res: Response) => {
  try {
    const products = Object.entries(REPORT_PRODUCTS).map(([type, product]) => ({
      type,
      ...product,
      price: product.priceInCents / 100
    }));
    res.json(products);
  } catch (error) {
    console.error("Error fetching report products:", error);
    res.status(500).json({ error: "Failed to fetch report products" });
  }
});

// Get single report product
router.get("/api/report-products/:type", async (req: Request, res: Response) => {
  try {
    const { type } = req.params;
    const product = REPORT_PRODUCTS[type as ReportType];
    
    if (!product) {
      return res.status(404).json({ error: "Report type not found" });
    }
    
    res.json({
      type,
      ...product,
      price: product.priceInCents / 100
    });
  } catch (error) {
    console.error("Error fetching report product:", error);
    res.status(500).json({ error: "Failed to fetch report product" });
  }
});

// Check if user has access to a report
router.get("/api/report-access/:reportType", async (req: Request, res: Response) => {
  try {
    const { reportType } = req.params;
    const { address, lat, lng } = req.query;
    
    let userId = (req as any).userId || null;
    let userEmail = (req as any).userEmail || null;
    
    if (!userId) {
      const sessionUserId = getUserId(req) || (req as any).session?.userId;
      if (sessionUserId) {
        userId = sessionUserId;
        const [sessionUser] = await db.select().from(users).where(eq(users.id, sessionUserId)).limit(1);
        if (sessionUser) {
          userEmail = sessionUser.email;
        }
      }
    }
    
    if (userId) {
      const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      if (user) {
        const ADMIN_EMAILS = ["nick@washbizhub.com", "thelaundromatfb@gmail.com", "rzrbackreb444@gmail.com"];
        if (ADMIN_EMAILS.includes((user.email || "").toLowerCase()) || user.isAdmin) {
          return res.json({ 
            hasAccess: true, 
            accessType: "admin",
            entitlement: "full_report",
            message: "Admin access - full reports"
          });
        }
        if (user.isPro || ["pro", "business", "enterprise"].includes(user.subscriptionTier || "")) {
          return res.json({ 
            hasAccess: true, 
            accessType: "pro_subscription",
            entitlement: "full_report",
            message: "Unlimited access with Pro membership"
          });
        }
        if (!userEmail) userEmail = user.email;
      }
    }
    
    // Check for existing purchase - MUST match user OR email
    if (userId || userEmail) {
      const userConditions = [];
      if (userId) userConditions.push(eq(reportPurchases.userId, userId));
      if (userEmail) userConditions.push(eq(reportPurchases.email, userEmail));
      const reportTypeCondition = reportType === "cleanbi"
        ? or(
          eq(reportPurchases.reportType, "cleanbi"),
          eq(reportPurchases.reportType, "cleanbi_quick_look"),
          eq(reportPurchases.reportType, "cleanbi_location"),
        )
        : eq(reportPurchases.reportType, reportType);
      
      const purchases = await db
        .select()
        .from(reportPurchases)
        .where(
          and(
            reportTypeCondition,
            eq(reportPurchases.status, "completed"),
            or(...userConditions)
          )
        );
      
      // For pay-per-play: if address provided, match against purchased address
      const addressQuery = address as string | undefined;
      const candidates = addressQuery
        ? purchases.filter(p => {
            const ctx = p.reportContext as any;
            return ctx?.address && ctx.address.toLowerCase().trim() === addressQuery.toLowerCase().trim();
          })
        : purchases;
      // If the buyer holds BOTH a Quick Look and a Full Buyer Report for this
      // address, the full one wins; a lone Quick Look stays quick_look and can
      // never be labeled as a plain "purchased" full unlock.
      const matchingPurchase =
        candidates.find(p => resolveCleanbiEntitlementFromPurchase(p) === "full_report") ||
        candidates[0];
      
      if (matchingPurchase) {
        const access = describeReportAccessPurchase(matchingPurchase, "purchased");
        return res.json({
          hasAccess: true,
          accessType: access.accessType,
          entitlement: access.entitlement,
          purchaseId: matchingPurchase.id,
          purchasedAt: matchingPurchase.purchasedAt
        });
      }
    }
    
    // Check for access token in query - must also match reportType
    const { accessToken } = req.query;
    if (accessToken) {
      const reportTypeCondition = reportType === "cleanbi"
        ? or(
          eq(reportPurchases.reportType, "cleanbi"),
          eq(reportPurchases.reportType, "cleanbi_quick_look"),
          eq(reportPurchases.reportType, "cleanbi_location"),
        )
        : eq(reportPurchases.reportType, reportType);
      const [purchase] = await db
        .select()
        .from(reportPurchases)
        .where(
          and(
            eq(reportPurchases.accessToken, accessToken as string),
              reportTypeCondition,
            eq(reportPurchases.status, "completed")
          )
        )
        .limit(1);
      
      if (purchase) {
        // Check if access has expired
        if (purchase.accessExpiresAt && new Date(purchase.accessExpiresAt) < new Date()) {
          return res.json({
            hasAccess: false,
            reason: "access_expired",
            message: "Your report access has expired"
          });
        }
        
        const access = describeReportAccessPurchase(purchase, "token");
        return res.json({
          hasAccess: true,
          accessType: access.accessType,
          entitlement: access.entitlement,
          purchaseId: purchase.id
        });
      }
    }
    
    // No access
    const product = REPORT_PRODUCTS[reportType as ReportType];
    res.json({
      hasAccess: false,
      reason: "not_purchased",
      product: product ? {
        name: product.name,
        price: product.priceInCents / 100,
        features: product.features
      } : null
    });
  } catch (error) {
    console.error("Error checking report access:", error);
    res.status(500).json({ error: "Failed to check report access" });
  }
});

// Create checkout session for report purchase
router.post("/api/report-checkout", async (req: Request, res: Response) => {
  try {
    const {
      reportType: requestedReportType,
      offerId: requestedOfferId,
      email,
      address,
      lat,
      lng,
      radius,
      sessionId: clientSessionId,
      clientId,
    } = req.body;
    const userId = (req as any).userId;

    const resolved = resolveCheckoutOffer(requestedReportType, requestedOfferId);
    if (resolved.error) {
      return res.status(400).json({ error: resolved.error });
    }
    const reportType = resolved.reportType || requestedReportType;
    const product = reportType ? REPORT_PRODUCTS[reportType as ReportType] : null;
    if (!product) {
      return res.status(400).json({ error: "Invalid report type" });
    }

    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    const offer = resolved.offer;
    const canonicalOfferId = offer?.id || (
      reportType === "cleanbi" ? "cleanbi_full_report" :
      reportType === "cleanbi_quick_look" ? "cleanbi_quick_look" :
      reportType === "acquisition_memo" ? "acquisition_memo" :
      null
    );
    const addressFingerprint = address
      ? createCleanbiAddressFingerprint(String(address))
      : null;
    const utm = parseUtmFromBody(req.body);
    const funnel = utm?.funnel || "report_direct";
    const purchaseReference = randomBytes(12).toString("hex");
    // Persist the paid-gate mode at CHECKOUT time so later events (unlock
    // via webhook, automatic refund) attribute to the mode the buyer
    // actually experienced, even if the rollout flag flips mid-flight.
    const { getCleanbiPaidGateMode } = await import("./lib/cleanbi-gate");
    const checkoutGateMode = getCleanbiPaidGateMode();
    
    // Check if user already has access (Pro or purchased)
    if (userId) {
      const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      if (user?.isPro || ["pro", "business", "enterprise"].includes(user?.subscriptionTier || "")) {
        return res.status(400).json({ 
          error: "You already have unlimited access with Pro membership",
          hasAccess: true
        });
      }
    }
    
    // Get or create Stripe customer
    let customerId: string | undefined;
    if (userId) {
      const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      if (user?.stripeCustomerId) {
        customerId = user.stripeCustomerId;
      } else {
        const customer = await stripe.customers.create({
          email,
          metadata: { userId }
        }, {
          idempotencyKey: `customer-${userId}`,
        });
        customerId = customer.id;
        await db.update(users).set({ stripeCustomerId: customer.id }).where(eq(users.id, userId));
      }
    }
    
    // Generate durable accessToken (stored in DB only, never in URLs)
    const accessToken = randomBytes(32).toString("hex");
    // Stage 1: one-time claim nonce for the success URL (separate from accessToken)
    const { createNonceValue: reportCreateNonce, storeClaimNonce: reportStoreNonce } = await import("./lib/claimNonce");
    const reportNonce = reportCreateNonce();
    
    const devDomain = process.env.REPLIT_DEV_DOMAIN;
    const baseUrl = devDomain 
      ? (devDomain.startsWith('http') ? devDomain : `https://${devDomain}`)
      : "https://washbizhub.com";
    const successUrl = reportType === 'acquisition_memo'
      ? `${baseUrl}/memo-success?session_id={CHECKOUT_SESSION_ID}&claim_nonce=${encodeURIComponent(reportNonce)}`
      : `${baseUrl}/report-success?type=${reportType}&offerId=${encodeURIComponent(canonicalOfferId || "")}&session_id={CHECKOUT_SESSION_ID}&claim_nonce=${encodeURIComponent(reportNonce)}`;
    const cancelUrl = `${baseUrl}/cleanbi-explorer?canceled=true`;
    
    // Create checkout session
    const sessionConfig: Stripe.Checkout.SessionCreateParams = {
      payment_method_types: ["card"],
      ...getStripeConsent(),
      line_items: [{
        price_data: {
          currency: "usd",
          product_data: {
            name: product.name,
            description: product.description,
          images: ['https://washbizhub.com/washbizhub-logo-square.png'],
          },
          unit_amount: product.priceInCents,
        },
        quantity: 1,
      }],
      mode: "payment",
      success_url: successUrl,
      cancel_url: cancelUrl,
      customer_email: customerId ? undefined : email,
      customer: customerId,
      metadata: buildStripeMetadata({
        product: "cleanbi_report",
        funnel,
        userId,
        utm,
        extras: {
          type: "report_purchase",
          reportType,
          offerId: canonicalOfferId,
          purchaseReference,
          gateMode: checkoutGateMode,
          clientId,
          clientSessionId,
          email,
          accessToken,
          address: address || "",
          addressFingerprint,
          lat: lat?.toString(),
          lng: lng?.toString(),
          radius: radius?.toString(),
        },
      }),
      allow_promotion_codes: true,
    };
    
    const session = await stripe.checkout.sessions.create(sessionConfig, {
      idempotencyKey: `co-report-${canonicalOfferId || reportType}-${userId || email || req.ip || 'anon'}-${addressFingerprint || 'no-address'}-${Math.floor(Date.now() / 300000)}`.slice(0, 200),
    });

    // Funnel telemetry — click → Stripe redirect.
    try {
      const { logCheckoutSessionCreated, logCleanbiEvent } = await import("./lib/analytics-events");
      // Canonical CLEANBI funnel event (offer-keyed, address fingerprinted,
      // no email) so the admin funnel can chart checkout starts by offer
      // and gate mode alongside validation/paywall/unlock/refund events.
      // Guarded to CLEANBI report types only — this generic checkout route
      // also serves non-CLEANBI products which must not contaminate the
      // CLEANBI funnel tables.
      const { isCleanbiReportType } = await import("./lib/cleanbi-funnel-attribution");
      if (isCleanbiReportType(reportType)) logCleanbiEvent({
        event: "report_checkout_started",
        offerId: canonicalOfferId,
        userId: userId || null,
        sessionId: clientSessionId || null,
        page: "/cleanbi-explorer",
        addressFingerprint,
        funnel,
        gateMode: checkoutGateMode,
        extraMeta: { reportType, stripeSessionId: session.id },
      });
      logCheckoutSessionCreated({
        product: canonicalOfferId || `report_${reportType}`,
        amountCents: product.priceInCents,
        userId: userId || null,
        sessionId: clientSessionId || null,
        page: "/cleanbi-explorer",
        stripeSessionId: session.id,
        funnel,
        extraMeta: {
          offerId: canonicalOfferId,
          reportType,
          clientId: clientId || null,
          addressFingerprint,
          purchaseReference,
        },
      });
    } catch {}

    // Stage 2: bind nonce → stripeSessionId now that we have the real session ID
    await reportStoreNonce(reportNonce, "report", session.id);
    
    // Create pending purchase record (durable accessToken in DB only)
    await db.insert(reportPurchases).values({
      userId: userId || null,
      email,
      reportType,
      reportContext: {
        ...(address ? { address, lat, lng, radius } : {}),
        offerId: canonicalOfferId,
        fulfillmentMode: offer?.fulfillmentMode || null,
        gateMode: checkoutGateMode,
        addressFingerprint,
        clientId: clientId || null,
        clientSessionId: clientSessionId || null,
        funnel,
        utm,
        purchaseReference,
      },
      stripeSessionId: session.id,
      amount: product.priceInCents,
      currency: "usd",
      status: "pending",
      accessToken,
    });

    // Bind this checkout to the current browser session for same-browser
    // ownership verification at the verify endpoint.
    try {
      const sess = (req as any).session;
      if (sess) {
        const list: string[] = Array.isArray(sess.pendingReportCheckouts) ? sess.pendingReportCheckouts : [];
        sess.pendingReportCheckouts = [session.id, ...list.filter((id: string) => id !== session.id)].slice(0, 5);
      }
    } catch (_) {}
    
    // Schedule the 1h + 24h cart-abandonment recovery emails. Fire-and-forget;
    // a queue hiccup must never block the checkout response. The worker
    // re-checks Stripe before sending, so a fast finisher won't be nagged
    // even if the cancel path is missed.
    if (email && session.url) {
      try {
        const { scheduleCartAbandonment } = await import("./queues/cart-abandonment-queue");
        const productName =
          reportType === "acquisition_memo" ? "Acquisition Memo" :
          reportType === "cleanbi_location" ? "CLEANBI Report" :
          reportType.replace(/_/g, " ");
        const priceLabel = `$${(product.priceInCents / 100).toFixed(0)}`;
        scheduleCartAbandonment({
          stripeSessionId: session.id,
          email,
          productName,
          priceLabel,
          checkoutUrl: session.url,
        }).catch(() => {});
      } catch {}
    }

    res.json({
      checkoutUrl: session.url,
      sessionId: session.id
    });
  } catch (error) {
    console.error("Error creating report checkout:", error);
    res.status(500).json({ error: "Failed to create checkout session" });
  }
});

/**
 * Builds the JSON payload returned by /api/report-checkout/verify.
 *
 * Extracted so that integration tests can import and call it directly with a
 * seeded DB row — without needing a live Stripe session or any HTTP bypass.
 * The endpoint calls this function for its res.json(), so any change to the
 * response shape (renaming a field, altering Quick Look pdfStatus logic, etc.)
 * is caught by tests that import this helper.
 */
export function buildVerifyCheckoutShape(
  purchase: { reportType: string | null; accessToken: string | null; email: string | null; reportContext: unknown },
  fresh:     { reportType: string | null; accessToken: string | null; email: string | null; reportContext: unknown } | null | undefined,
  memo: { memoSlug: string | null; memoStatus: string | null; memoShareToken: string | null } = { memoSlug: null, memoStatus: null, memoShareToken: null },
): {
  success: true;
  reportType: string | null;
  accessToken: string | null;
  email: string | null;
  reportContext: unknown;
  pdfUrl: string | null;
  pdfStatus: string;
  memoSlug: string | null;
  memoStatus: string | null;
  memoShareToken: string | null;
} {
  const purchaseReportType = fresh?.reportType ?? purchase.reportType;
  const verifyCtx = (fresh?.reportContext ?? purchase.reportContext ?? {}) as any;
  const isQuickLookPurchase =
    purchaseReportType === "cleanbi_quick_look" ||
    verifyCtx?.offerId === "cleanbi_quick_look";
  return {
    success: true,
    reportType: purchaseReportType,
    accessToken: fresh?.accessToken ?? purchase.accessToken,
    email: fresh?.email ?? purchase.email,
    reportContext: fresh?.reportContext ?? purchase.reportContext,
    pdfUrl: isQuickLookPurchase ? null : (verifyCtx?.pdfUrl ?? null),
    pdfStatus: isQuickLookPurchase ? "none" : (verifyCtx?.pdfStatus ?? "pending"),
    ...memo,
  };
}

// Verify checkout session and grant access
router.get("/api/report-checkout/verify", async (req: Request, res: Response) => {
  try {
    const { session_id } = req.query;
    
    if (!session_id) {
      return res.status(400).json({ error: "Session ID required" });
    }
    
    // Retrieve session from Stripe
    const session = await stripe.checkout.sessions.retrieve(session_id as string);
    
    if (session.payment_status !== "paid") {
      return res.status(400).json({ 
        error: "Payment not completed",
        status: session.payment_status
      });
    }
    
    // Find and update purchase record
    const [purchase] = await db
      .select()
      .from(reportPurchases)
      .where(eq(reportPurchases.stripeSessionId, session_id as string))
      .limit(1);
    
    if (!purchase) {
      return res.status(404).json({ error: "Purchase not found" });
    }

    // SECURITY: Accept same-browser session marker OR valid one-time claim nonce.
    // The durable accessToken is never accepted from the URL.
    const claimNonce = String(req.query.claim_nonce || "");
    const sess = (req as any).session;
    const ownsBySession: boolean =
      !!sess && Array.isArray(sess.pendingReportCheckouts) &&
      sess.pendingReportCheckouts.includes(session_id as string);

    // Always consume the nonce when provided — burns it on first use, same browser or not.
    let ownsByNonce = false;
    if (claimNonce) {
      const { consumeClaimNonce } = await import("./lib/claimNonce");
      const noncePayload = await consumeClaimNonce(claimNonce);
      // Nonce must exist, not be expired, bind to this session, and match endpoint type
      ownsByNonce = !!(noncePayload && noncePayload.stripeSessionId === session_id && noncePayload.type === "report");
    }

    if (!ownsBySession && !ownsByNonce) {
      return res.status(403).json({
        error: "Cannot verify this purchase from a different browser or session. Please log in at washbizhub.com/my-reports to access your purchase.",
      });
    }
    
    // Update to completed if not already
    if (purchase.status !== "completed") {
      await db
        .update(reportPurchases)
        .set({
          status: "completed",
          stripePaymentIntentId: session.payment_intent as string,
          stripeCustomerId: session.customer as string,
          purchasedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(reportPurchases.id, purchase.id));
    }
    
    // Refetch to get latest reportContext (PDF generation runs async after webhook)
    const [fresh] = await db
      .select()
      .from(reportPurchases)
      .where(eq(reportPurchases.id, purchase.id))
      .limit(1);
    
    // For acquisition_memo purchases, look up the memo row so the success page
    // can deep-link straight to /acquisition-memo/:slug instead of falling back
    // to the generic CLEANBI report URL.
    let memoSlug: string | null = null;
    let memoStatus: string | null = null;
    let memoShareToken: string | null = null;
    const purchaseReportType = fresh?.reportType ?? purchase.reportType;
    if (purchaseReportType === "acquisition_memo" || purchaseReportType === "lite_memo") {
      try {
        const { acquisitionMemos } = await import("@shared/schema");
        const [memoRow] = await db
          .select({
            slug: acquisitionMemos.slug,
            status: acquisitionMemos.status,
            shareToken: acquisitionMemos.shareToken,
          })
          .from(acquisitionMemos)
          .where(eq(acquisitionMemos.stripeSessionId, session_id as string))
          .limit(1);
        if (memoRow) {
          memoSlug = memoRow.slug;
          memoStatus = memoRow.status;
          memoShareToken = memoRow.shareToken;
        }
      } catch (e) {
        console.error("verify: memo lookup failed", e);
      }
    }

    res.json(buildVerifyCheckoutShape(purchase, fresh, { memoSlug, memoStatus, memoShareToken }));
  } catch (error) {
    console.error("Error verifying checkout:", error);
    res.status(500).json({ error: "Failed to verify checkout" });
  }
});

// PDF status by access token (for /cleanbi-explorer return-visit downloads + polling)
router.get("/api/cleanbi/report-pdf-status", async (req: Request, res: Response) => {
  try {
    const { token } = req.query;
    if (!token || typeof token !== "string") {
      return res.status(400).json({ error: "token required" });
    }
    
    const [purchase] = await db
      .select()
      .from(reportPurchases)
      .where(eq(reportPurchases.accessToken, token))
      .limit(1);
    
    if (!purchase) {
      return res.status(404).json({ error: "Not found" });
    }
    
    let row = purchase;
    let ctx = (row.reportContext || {}) as any;

    // Quick Look is web-only: no PDF pipeline ever runs for it, so never infer
    // "generating" from a completed row (that would leave pollers spinning
    // toward a bogus timeout/"failed"). Report a terminal "none" immediately.
    if (row.reportType === "cleanbi_quick_look" || ctx?.offerId === "cleanbi_quick_look") {
      return res.json({
        status: "none",
        pdfUrl: null,
        address: ctx.address || null,
        reportType: row.reportType,
        generatedAt: null,
      });
    }

    // Stale-job recovery: if a purchase has been stuck "generating" for >10 min
    // (process restart killed the IIFE, or upstream API hang), transition to "failed"
    // so the client stops polling and shows a useful fallback message.
    //
    // TOCTOU-safe: conditional WHERE guard ensures we only flip rows that are STILL
    // generating at write time. If the generator finished and wrote pdfStatus="ready"
    // between our read and write, the JSONB equality check fails and the update is
    // a no-op (so we never overwrite a successful "ready" with "failed"). After the
    // write attempt we re-read the row and respond from the fresh state.
    const initialStatus = ctx.pdfStatus || (row.status === "completed" ? "generating" : "pending");
    if (initialStatus === "generating" && row.updatedAt) {
      const ageMs = Date.now() - new Date(row.updatedAt).getTime();
      if (ageMs > 10 * 60 * 1000) {
        try {
          await db.update(reportPurchases).set({
            reportContext: { ...ctx, pdfStatus: "failed", pdfError: "Generation timed out — please contact support" } as any,
            updatedAt: new Date(),
          }).where(and(
            eq(reportPurchases.id, row.id),
            sql`(${reportPurchases.reportContext} ->> 'pdfStatus') = 'generating'`
          ));
        } catch {}
        // Re-read so we respond with the canonical post-update state
        const [refreshed] = await db.select().from(reportPurchases).where(eq(reportPurchases.id, row.id)).limit(1);
        if (refreshed) {
          row = refreshed;
          ctx = (row.reportContext || {}) as any;
        }
      }
    }
    
    const effectiveStatus = ctx.pdfStatus || (row.status === "completed" ? "generating" : "pending");
    res.json({
      status: effectiveStatus,
      pdfUrl: ctx.pdfUrl || null,
      address: ctx.address || null,
      reportType: row.reportType,
      generatedAt: ctx.pdfGeneratedAt || null,
    });
  } catch (error) {
    console.error("Error checking PDF status:", error);
    res.status(500).json({ error: "Failed to check PDF status" });
  }
});

// Get user's purchased reports
router.get("/api/my-reports", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const email = (req as any).userEmail;
    
    if (!userId && !email) {
      return res.status(401).json({ error: "Authentication required" });
    }
    
    const conditions = [];
    if (userId) conditions.push(eq(reportPurchases.userId, userId));
    
    const purchases = await db
      .select()
      .from(reportPurchases)
      .where(eq(reportPurchases.status, "completed"))
      .orderBy(reportPurchases.purchasedAt);
    
    // Filter by userId or email
    const userPurchases = purchases.filter(p => 
      (userId && p.userId === userId) || (email && p.email === email)
    );
    
    res.json(userPurchases.map(p => ({
      id: p.id,
      reportType: p.reportType,
      reportContext: p.reportContext,
      purchasedAt: p.purchasedAt,
      product: REPORT_PRODUCTS[p.reportType as ReportType]
    })));
  } catch (error) {
    console.error("Error fetching user reports:", error);
    res.status(500).json({ error: "Failed to fetch reports" });
  }
});

// ============================================================================
// UNIVERSAL CREDIT SYSTEM
// ============================================================================

const CREDIT_PACKS = {
  single: {
    name: "Single Report",
    credits: 1,
    priceInCents: 7900,
    perCreditCents: 7900,
    badge: null,
  },
  explorer: {
    name: "Explorer Pack",
    credits: 3,
    priceInCents: 9900,
    perCreditCents: 3300,
    badge: "Save $48",
  },
  investor: {
    name: "Investor Pack",
    credits: 10,
    priceInCents: 19900,
    perCreditCents: 1990,
    badge: "Best Value",
  },
} as const;

type PackType = keyof typeof CREDIT_PACKS;

const CREDIT_TOOLS = ["cleanbi", "equipment_vault", "listing_analysis"] as const;
type CreditTool = typeof CREDIT_TOOLS[number];

router.get("/api/credit-packs", (_req: Request, res: Response) => {
  const packs = Object.entries(CREDIT_PACKS).map(([id, pack]) => ({
    id,
    ...pack,
    price: pack.priceInCents / 100,
    perCredit: pack.perCreditCents / 100,
  }));
  res.json({ packs, tools: CREDIT_TOOLS });
});

router.get("/api/credit-balance", async (req: Request, res: Response) => {
  try {
    const userId = ((req as any).userId || getUserId(req) || (req as any).session?.userId);
    if (!userId) {
      return res.json({
        total: 0, breakdown: { report: 0, api: 0, aiMessages: 0 },
        aiMessagesPerMonth: 0, proUnlimited: false, tier: "free",
        credits: 0, apiCredits: 0, reportCredits: 0,
        isAuthenticated: false,
      });
    }
    const [user] = await db.select({ reportCredits: users.reportCredits, email: users.email, emailVerified: users.emailVerified }).from(users).where(eq(users.id, userId)).limit(1);
    if (!user) {
      return res.json({
        total: 0, breakdown: { report: 0, api: 0, aiMessages: 0 },
        aiMessagesPerMonth: 0, proUnlimited: false, tier: "free",
        credits: 0, apiCredits: 0, reportCredits: 0,
        isAuthenticated: true,
      });
    }

    // Auto-claim: atomically claim any completed guest credit + report purchases
    // tied to this email. Gated on emailVerified=true so an attacker can't sign
    // up with someone else's email (without proving ownership) to steal their
    // anonymous purchases. OAuth providers (Google) set emailVerified=true on
    // first signin; password/OTP flows set it true only after the verification
    // link/code is confirmed.
    // Single source of truth: route through runAutoClaim so anonymous
    // credit-pack and report purchases are claim+granted atomically per row
    // (claim assignment rolls back if grant fails — no stranded credits).
    // Same helper used by the canonical /api/credits/balance endpoint.
    const { runAutoClaim } = await import("./lib/auto-claim");
    const { buildUnifiedBalance } = await import("./lib/credits");
    const claimResult = await runAutoClaim(userId);
    const unified = await buildUnifiedBalance(userId);
    res.json({
      ...unified,
      claimed: claimResult.claimed,
      claimedReports: claimResult.claimedReports,
    });
  } catch (error) {
    console.error("Error fetching credit balance:", error);
    res.status(500).json({ error: "Failed to fetch credit balance" });
  }
});

router.post("/api/credit-checkout", async (req: Request, res: Response) => {
  try {
    const { packType, email, utm, funnel, referrer } = req.body;
    const userId = (req as any).userId || getUserId(req) || (req as any).session?.userId;

    const pack = CREDIT_PACKS[packType as PackType];
    if (!pack) {
      return res.status(400).json({ error: "Invalid credit pack" });
    }
    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    // Sanitize attribution payload — Stripe metadata values must be strings ≤500 chars.
    // We trim to keep payload small and predictable for ad reporting.
    const clean = (v: unknown, max = 200): string =>
      (typeof v === "string" ? v : "").trim().slice(0, max);
    const utmObj = (utm && typeof utm === "object") ? utm as Record<string, unknown> : {};
    const attribution = {
      funnel: clean(funnel || utmObj.funnel, 60) || "organic",
      utm_source: clean(utmObj.utm_source || utmObj.source, 80),
      utm_medium: clean(utmObj.utm_medium || utmObj.medium, 80),
      utm_campaign: clean(utmObj.utm_campaign || utmObj.campaign, 120),
      utm_term: clean(utmObj.utm_term || utmObj.term, 120),
      utm_content: clean(utmObj.utm_content || utmObj.content, 120),
      referrer: clean(referrer, 200),
    };

    let customerId: string | undefined;
    if (userId) {
      const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      if (user?.stripeCustomerId) {
        customerId = user.stripeCustomerId;
      } else {
        const customer = await stripe.customers.create({ email, metadata: { userId } }, {
          idempotencyKey: `customer-${userId}`,
        });
        customerId = customer.id;
        await db.update(users).set({ stripeCustomerId: customer.id }).where(eq(users.id, userId));
      }
    }

    const devDomain = process.env.REPLIT_DEV_DOMAIN;
    const baseUrl = devDomain
      ? (devDomain.startsWith("http") ? devDomain : `https://${devDomain}`)
      : "https://washbizhub.com";

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      ...getStripeConsent(),
      line_items: [{
        price_data: {
          currency: "usd",
          product_data: {
            name: `${pack.name} — ${pack.credits} Report Credit${pack.credits > 1 ? "s" : ""}`,
            description: `Use across CLEANBI, Equipment Vault, and Listing Analysis. Credits never expire.`,
            images: ["https://washbizhub.com/washbizhub-logo-square.png"],
          },
          unit_amount: pack.priceInCents,
        },
        quantity: 1,
      }],
      mode: "payment",
      success_url: `${baseUrl}/credits/success?session_id={CHECKOUT_SESSION_ID}&pack=${packType}`,
      cancel_url: `${baseUrl}/cleanbi-explorer?canceled=true`,
      customer_email: customerId ? undefined : email,
      customer: customerId,
      metadata: buildStripeMetadata({
        product: "cleanbi_credit_pack",
        funnel: attribution.funnel,
        userId,
        utm: {
          utm_source: attribution.utm_source,
          utm_medium: attribution.utm_medium,
          utm_campaign: attribution.utm_campaign,
          utm_term: attribution.utm_term,
          utm_content: attribution.utm_content,
          referrer: attribution.referrer,
        },
        extras: {
          type: "credit_purchase",
          packType,
          credits: pack.credits.toString(),
          email,
        },
      }),
      allow_promotion_codes: true,
    }, {
      idempotencyKey: `co-credits-${packType}-${userId || email || req.ip || 'anon'}-${Math.floor(Date.now() / 300000)}`.slice(0, 200),
    });

    await db.insert(reportCreditPurchases).values({
      userId: userId || null,
      email,
      packType,
      creditsAdded: pack.credits,
      amountCents: pack.priceInCents,
      currency: "usd",
      stripeSessionId: session.id,
      status: "pending",
    });

    // Bind this checkout to the current browser's session so that, on
    // /api/credit-checkout/verify, we can safely auto-sign-in the buyer
    // without trusting the URL session_id alone (which would be a bearer
    // credential vulnerable to leak via referrer/history/sharing).
    // Anyone clicking the success URL from a different browser will NOT
    // have this marker and must use the magic link instead.
    if (!userId) {
      try {
        const sess = (req as any).session;
        if (sess) {
          const list: string[] = Array.isArray(sess.pendingCreditCheckouts) ? sess.pendingCreditCheckouts : [];
          // Cap to prevent unbounded growth
          sess.pendingCreditCheckouts = [session.id, ...list.filter((id) => id !== session.id)].slice(0, 5);
        }
      } catch (err) {
        console.error("[credit-checkout] Failed to bind checkout to session:", err);
      }
    }

    res.json({ checkoutUrl: session.url, sessionId: session.id });
  } catch (error) {
    console.error("Error creating credit checkout:", error);
    res.status(500).json({ error: "Failed to create checkout session" });
  }
});

router.get("/api/credit-checkout/verify", async (req: Request, res: Response) => {
  try {
    const { session_id } = req.query;
    if (!session_id) {
      return res.status(400).json({ error: "Session ID required" });
    }

    const session = await stripe.checkout.sessions.retrieve(session_id as string);
    if (session.payment_status !== "paid") {
      return res.status(400).json({ error: "Payment not completed", status: session.payment_status });
    }

    const [purchase] = await db.select().from(reportCreditPurchases)
      .where(eq(reportCreditPurchases.stripeSessionId, session_id as string)).limit(1);

    if (!purchase) {
      return res.status(404).json({ error: "Purchase not found" });
    }

    // CAS-flip status to "completed" so we never double-grant credits when
    // this verify call races with the Stripe webhook handler. Only the
    // request that actually flipped the row (returning rows nonempty) is
    // allowed to grant credits.
    const flipped = await db.update(reportCreditPurchases).set({
      status: "completed",
      stripePaymentIntentId: session.payment_intent as string,
      stripeCustomerId: session.customer as string,
      completedAt: new Date(),
    }).where(and(
      eq(reportCreditPurchases.id, purchase.id),
      ne(reportCreditPurchases.status, "completed"),
    )).returning({ id: reportCreditPurchases.id });

    if (flipped.length > 0 && purchase.userId) {
      // Routed through canonical grantIdempotent so the credit_transactions
      // ledger has a row for every grant — even on Stripe webhook/verify race.
      const { grantIdempotent } = await import("./lib/credits");
      await grantIdempotent({
        userId: purchase.userId,
        amount: purchase.creditsAdded,
        source: "stripe_purchase",
        eventId: `report_credit_purchase:${purchase.id}`,
        eventType: "credit_pack_verify",
        description: `${purchase.creditsAdded}-credit pack (verify ${purchase.id})`,
        pool: "report",
        metadata: { purchaseId: purchase.id },
      });
    }

    // Anonymous-buyer claim: if the purchase has no user yet, find-or-create
    // by email, grant credits, and email a magic link. Idempotent. Safe to
    // race with the Stripe webhook handler (CAS link inside the helper).
    let claimResult = { magicLinkSent: false, createdUser: false };
    let resolvedUserId = purchase.userId;
    if (!resolvedUserId) {
      const claim = await claimAnonymousCreditPurchase(purchase.id);
      resolvedUserId = claim.userId;
      claimResult = { magicLinkSent: claim.magicLinkSent, createdUser: claim.createdUser };
    }

    // Same-browser auto-sign-in. Runs whether the verify-call OR the webhook
    // claimed the purchase first — the deciding check is whether THIS browser
    // session originated the checkout. We never trust the URL session_id
    // alone for login; that would be a bearer credential.
    let signedIn = false;
    const sess = (req as any).session;
    const ownsCheckout: boolean = !!sess && Array.isArray(sess.pendingCreditCheckouts)
      && sess.pendingCreditCheckouts.includes(session_id as string);
    if (resolvedUserId && ownsCheckout && !sess.userId) {
      try {
        // Regenerate session ID to defend against fixation, then bind userId.
        await new Promise<void>((resolve, reject) => {
          sess.regenerate((err: any) => err ? reject(err) : resolve());
        });
        (req as any).session.userId = resolvedUserId;
        // Consume the marker so the same browser can't reuse it.
        (req as any).session.pendingCreditCheckouts = (sess.pendingCreditCheckouts || [])
          .filter((id: string) => id !== session_id);
        await new Promise<void>((resolve, reject) => {
          (req as any).session.save((err: any) => err ? reject(err) : resolve());
        });
        signedIn = true;
      } catch (err) {
        console.error("[credit-checkout/verify] Auto sign-in failed:", err);
      }
    } else if (resolvedUserId && sess?.userId === resolvedUserId) {
      signedIn = true;
    }

    let currentBalance = 0;
    if (resolvedUserId) {
      const [user] = await db.select({ reportCredits: users.reportCredits }).from(users).where(eq(users.id, resolvedUserId)).limit(1);
      currentBalance = user?.reportCredits ?? 0;
    }

    res.json({
      success: true,
      creditsAdded: purchase.creditsAdded,
      balance: currentBalance,
      packType: purchase.packType,
      email: purchase.email,
      magicLinkSent: claimResult.magicLinkSent,
      requiresSignIn: claimResult.createdUser,
      signedIn,
    });
  } catch (error) {
    console.error("Error verifying credit checkout:", error);
    res.status(500).json({ error: "Failed to verify checkout" });
  }
});

router.post("/api/credit-spend", async (req: Request, res: Response) => {
  try {
    const { toolType, context } = req.body;
    const userId = (req as any).userId || getUserId(req) || (req as any).session?.userId;

    if (!userId) {
      return res.status(401).json({ error: "Authentication required to spend credits" });
    }
    if (!CREDIT_TOOLS.includes(toolType as CreditTool)) {
      return res.status(400).json({ error: "Invalid tool type" });
    }

    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Route the spend through the canonical atomic-spend helper so the
    // credit_transactions ledger has a row per debit (one audit trail across
    // api/report pools) and the Pro bypass is centralized in one place.
    const { spendAtomic, refund } = await import("./lib/credits");
    const spend = await spendAtomic({
      userId,
      amount: 1,
      kind: "other",
      description: `credit-spend: ${toolType}`,
      pool: "report",
      metadata: { toolType, ...(context || {}) },
    });

    if (spend.ok && spend.bypassed) {
      return res.json({ success: true, accessType: "pro_subscription", creditsRemaining: user.reportCredits });
    }
    if (!spend.ok) {
      return res.status(402).json({ error: "Insufficient credits", credits: spend.balanceAfter });
    }

    const newBalance = spend.balanceAfter;
    const spendTransactionId = spend.transactionId;

    // Wrap ALL post-debit synchronous work so that any failure (usage-row
    // insert, purchase-row insert) refunds the credit instead of swallowing
    // the user's money. Async PDF generation has its own refund path below.
    let creditAccessToken: string | null = null;
    let inserted: { id: string } | undefined;
    try {
      await db.insert(reportCreditUsage).values({
        userId,
        email: user.email || "",
        toolType,
        toolContext: context || null,
        creditsUsed: 1,
        balanceAfter: newBalance,
      });

      if (toolType === "cleanbi" && context?.address) {
        creditAccessToken = randomBytes(32).toString("hex");
        const [row] = await db.insert(reportPurchases).values({
          userId,
          email: user.email || "",
          reportType: "cleanbi",
          reportContext: { address: context.address, pdfStatus: "generating" } as any,
          stripeSessionId: `credit_${Date.now()}_${randomBytes(8).toString("hex")}`,
          amount: 0,
          currency: "usd",
          status: "completed",
          accessToken: creditAccessToken,
        }).returning();
        inserted = row;
        await db.update(reportPurchases).set({ purchasedAt: new Date(), updatedAt: new Date() })
          .where(eq(reportPurchases.accessToken, creditAccessToken));
      }
    } catch (postDebitErr: any) {
      console.error(`[credit-spend] post-debit setup failed for user ${userId}:`, postDebitErr?.message || postDebitErr);
      try {
        await refund(spendTransactionId, `post_debit_failure: ${String(postDebitErr?.message || "unknown").slice(0, 100)}`);
        console.log(`💰 [credit-spend] Refunded credit for post-debit failure — tx ${spendTransactionId}`);
      } catch (refundErr: any) {
        console.error(`[credit-spend] refund failed for tx ${spendTransactionId}:`, refundErr?.message || refundErr);
      }
      return res.status(500).json({ error: "Failed to record credit usage. Credit refunded." });
    }

    if (toolType === "cleanbi" && context?.address && creditAccessToken) {
      // (rest of cleanbi PDF flow below operates on `inserted` and `creditAccessToken`)
      
      // Fire async PDF generation — same pattern as Stripe webhook path. Non-blocking,
      // never throws. Without this, credit-redeemed buyers (the PRIMARY $49 funnel)
      // would never get their downloadable PDF — undermining the entire fix.
      if (inserted?.id) {
        const purchaseId = inserted.id;
        const addr = context.address;
        void (async () => {
          try {
            const { generateCleanbiReport } = await import("./cleanbi-report-generator");
            console.log(`🛠️ [credit-spend] Starting PDF generation for purchase ${purchaseId} — ${addr}`);
            const result = await generateCleanbiReport(addr, "standard", userId);
            const [latest] = await db.select().from(reportPurchases).where(eq(reportPurchases.id, purchaseId)).limit(1);
            const latestContext = (latest?.reportContext || {}) as any;
            await db.update(reportPurchases).set({
              reportContext: {
                ...latestContext,
                pdfUrl: result.pdfUrl,
                pdfStatus: "ready",
                pdfGeneratedAt: new Date().toISOString(),
              } as any,
              updatedAt: new Date(),
            }).where(eq(reportPurchases.id, purchaseId));
            console.log(`✅ [credit-spend] PDF ready for purchase ${purchaseId}: ${result.pdfUrl}`);

            // Email the buyer the PDF link so they don't have to babysit the
            // page polling loop. Non-blocking; failures are logged but never
            // throw — DB state is the source of truth, email is a delivery
            // nicety. Without this, a buyer who closes the tab never knows
            // the report is ready.
            try {
              const { sendCleanbiPdfReadyEmail } = await import("./email/cleanbi-pdf-ready");
              if (user.email) {
                await sendCleanbiPdfReadyEmail({
                  to: user.email,
                  address: addr,
                  pdfUrl: result.pdfUrl,
                  source: "credit_redeem",
                });
              }
            } catch {}
          } catch (genErr: any) {
            console.error(`❌ [credit-spend] PDF generation failed for purchase ${purchaseId}:`, genErr?.message || genErr);
            try {
              const [latest] = await db.select().from(reportPurchases).where(eq(reportPurchases.id, purchaseId)).limit(1);
              const latestContext = (latest?.reportContext || {}) as any;
              await db.update(reportPurchases).set({
                reportContext: {
                  ...latestContext,
                  pdfStatus: "failed",
                  pdfError: String(genErr?.message || "Generation failed").slice(0, 200),
                } as any,
                updatedAt: new Date(),
              }).where(eq(reportPurchases.id, purchaseId));
            } catch {}
            // Refund-on-failure: PDF generation is the actual paid deliverable
            // for a credit-spent CLEANBI report. If it fails, restore the
            // credit so the user can retry. Routed through the canonical
            // refund() helper which is idempotent on the original transaction.
            if (spendTransactionId) {
              try {
                await refund(spendTransactionId, `cleanbi_pdf_generation_failed: ${String(genErr?.message || "unknown").slice(0, 100)}`);
                console.log(`💰 [credit-spend] Refunded credit for failed PDF gen — purchase ${purchaseId}, tx ${spendTransactionId}`);
              } catch (refundErr: any) {
                console.error(`[credit-spend] refund-on-failure failed for tx ${spendTransactionId}:`, refundErr?.message || refundErr);
              }
            }
          }
        })();
      }
    }

    res.json({
      success: true,
      accessType: "credit",
      creditsRemaining: newBalance,
      accessToken: creditAccessToken,
    });
  } catch (error) {
    console.error("Error spending credit:", error);
    res.status(500).json({ error: "Failed to spend credit" });
  }
});

router.get("/api/credit-history", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId || getUserId(req) || (req as any).session?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const [purchases, usage] = await Promise.all([
      db.select().from(reportCreditPurchases)
        .where(and(eq(reportCreditPurchases.userId, userId), eq(reportCreditPurchases.status, "completed")))
        .orderBy(desc(reportCreditPurchases.createdAt)).limit(20),
      db.select().from(reportCreditUsage)
        .where(eq(reportCreditUsage.userId, userId))
        .orderBy(desc(reportCreditUsage.createdAt)).limit(50),
    ]);

    res.json({ purchases, usage });
  } catch (error) {
    console.error("Error fetching credit history:", error);
    res.status(500).json({ error: "Failed to fetch credit history" });
  }
});

// Webhook handler for Stripe events (report purchases + credit purchases)
export async function handleReportPurchaseWebhook(event: Stripe.Event) {
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    
    if (session.metadata?.type === "credit_purchase") {
      try {
        const [purchase] = await db.select().from(reportCreditPurchases)
          .where(eq(reportCreditPurchases.stripeSessionId, session.id)).limit(1);
        
        if (purchase) {
          // CAS-flip status. Only the caller that actually transitioned the
          // row from non-completed → completed grants credits. This prevents
          // a double-grant when the Stripe webhook and `/verify` race.
          const flipped = await db.update(reportCreditPurchases).set({
            status: "completed",
            stripePaymentIntentId: session.payment_intent as string,
            stripeCustomerId: session.customer as string,
            completedAt: new Date(),
          }).where(and(
            eq(reportCreditPurchases.id, purchase.id),
            ne(reportCreditPurchases.status, "completed"),
          )).returning({ id: reportCreditPurchases.id });

          if (flipped.length > 0 && purchase.userId) {
            // Canonical grantIdempotent — webhook can replay safely; ledger row written.
            const { grantIdempotent } = await import("./lib/credits");
            await grantIdempotent({
              userId: purchase.userId,
              amount: purchase.creditsAdded,
              source: "stripe_purchase",
              eventId: `report_credit_purchase:${purchase.id}`,
              eventType: "credit_pack_webhook",
              description: `${purchase.creditsAdded}-credit pack (webhook ${purchase.id})`,
              pool: "report",
              metadata: { purchaseId: purchase.id },
            });
          } else if (flipped.length > 0 && !purchase.userId) {
            // Anonymous buyer: find-or-create user by email, grant credits,
            // send magic link. Without this, the $49 buyer pays and gets
            // nothing because nobody owns the credits.
            try {
              await claimAnonymousCreditPurchase(purchase.id);
            } catch (err) {
              console.error("[webhook] Anonymous credit claim failed:", err);
            }
          }

          const buyerEmail = session.metadata.email;
          const credits = parseInt(session.metadata.credits || "0");
          const packName = CREDIT_PACKS[session.metadata.packType as PackType]?.name || "Credit Pack";
          
          // Only send the confirmation email when WE flipped the row.
          // A replay (Stripe webhook redelivery, server restart bypassing
          // in-memory event idempotency) must not re-email the buyer.
          if (flipped.length > 0 && buyerEmail) {
            try {
              const devDomain = process.env.REPLIT_DEV_DOMAIN;
              const baseUrl = devDomain
                ? (devDomain.startsWith("http") ? devDomain : `https://${devDomain}`)
                : "https://washbizhub.com";
              
              await sendEmail({
                to: buyerEmail,
                subject: `${credits} Report Credits Added — WashBizHub`,
                html: `
                  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0A1628; color: #ffffff; border-radius: 12px; overflow: hidden;">
                    <div style="padding: 32px; text-align: center; border-bottom: 2px solid #C8A661;">
                      <h1 style="color: #C8A661; margin: 0 0 8px; font-size: 24px;">${credits} Credits Added</h1>
                      <p style="color: #94a3b8; margin: 0; font-size: 14px;">${packName} Purchase Confirmed</p>
                    </div>
                    <div style="padding: 32px;">
                      <div style="background: rgba(200,166,97,0.1); border: 1px solid rgba(200,166,97,0.3); border-radius: 8px; padding: 20px; margin-bottom: 24px; text-align: center;">
                        <p style="margin: 0; font-size: 14px; color: #94a3b8;">Your credit balance</p>
                        <p style="margin: 8px 0 0; font-size: 36px; font-weight: bold; color: #C8A661;">${credits}</p>
                        <p style="margin: 4px 0 0; font-size: 12px; color: #94a3b8;">report credits available</p>
                      </div>
                      <p style="color: #94a3b8; font-size: 14px; margin-bottom: 16px;">Use your credits across any premium tool:</p>
                      <ul style="color: #ffffff; font-size: 13px; padding-left: 20px; margin-bottom: 24px;">
                        <li style="margin-bottom: 8px;">CLEANBI Location Intelligence Reports</li>
                        <li style="margin-bottom: 8px;">Equipment Vault Appraisals</li>
                        <li style="margin-bottom: 8px;">Listing Analysis Reports</li>
                      </ul>
                      <div style="text-align: center;">
                        <a href="${baseUrl}/cleanbi-explorer" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px;">
                          Start Using Your Credits
                        </a>
                      </div>
                      <p style="color: #94a3b8; font-size: 12px; text-align: center; margin-top: 20px;">
                        Credits never expire. Use them whenever you're ready.
                      </p>
                    </div>
                    <div style="padding: 16px 32px; background: rgba(200,166,97,0.05); border-top: 1px solid rgba(200,166,97,0.2); text-align: center;">
                      <p style="margin: 0; font-size: 12px; color: #64748b;">Questions? Reply to this email or contact info@washbizhub.com</p>
                    </div>
                  </div>
                `,
              });
              console.log(`✅ Credit purchase confirmation sent to ${buyerEmail}: ${credits} credits`);
            } catch (emailErr) {
              console.error("Failed to send credit purchase email:", emailErr);
            }
          }
        }
        console.log(`Credit purchase completed: ${session.metadata.packType} (${session.metadata.credits} credits) for ${session.metadata.email}`);
      } catch (error) {
        console.error("Error processing credit purchase webhook:", error);
      }
      return;
    }
    
    if (session.metadata?.type !== "report_purchase") {
      return;
    }
    
    try {
      // ========== Lite → Full memo upgrade ==========
      // The lite-memo upgrade flow doesn't insert a reportPurchases row (it
      // only updates the existing memo). Detect it FIRST and short-circuit so
      // we don't run downstream report-purchase logic that doesn't apply.
      // We trust metadata.product because the upgrade endpoint sets it
      // server-side, and we re-resolve the memo from metadata.memoSlug rather
      // than trusting any client-supplied identifier.
      if (session.metadata.product === "lite_memo_upgrade" || session.metadata.upgradeKind === "lite_to_full") {
        const upgradeSlug = session.metadata.memoSlug || "";
        if (!upgradeSlug) {
          // No slug = we cannot bind payment to a memo. Throw FATAL so Stripe
          // retries and so the failure is loud in monitoring (paid customer in
          // limbo). The "FATAL_WEBHOOK:" prefix bypasses the outer catch's
          // silent log so the error reaches the express webhook handler →
          // 5xx response → Stripe retry.
          const e: any = new Error(`FATAL_WEBHOOK: Lite→Full upgrade missing memoSlug (session ${session.id})`);
          e.fatalWebhook = true;
          throw e;
        }
        const { acquisitionMemos: am } = await import("@shared/schema");
        // Use .returning() so we can verify exactly one row was updated. If 0,
        // the memo doesn't exist (slug drift) — throw FATAL so Stripe retries
        // and ops gets paged instead of silently pocketing $200.
        const updated = await db
          .update(am)
          .set({ tier: "full" })
          .where(eq(am.slug, upgradeSlug))
          .returning({ id: am.id });
        if (updated.length !== 1) {
          const e: any = new Error(`FATAL_WEBHOOK: Lite→Full upgrade affected ${updated.length} rows for slug=${upgradeSlug} (session ${session.id})`);
          e.fatalWebhook = true;
          throw e;
        }
        console.log(`✅ Lite→Full memo upgrade complete: ${upgradeSlug} (session ${session.id})`);
        return;
      }

      // BULLETPROOF: insert-or-update. The original UPDATE-only path silently
      // dropped fulfillment when checkout was created via a funnel that did
      // NOT pre-insert a pending reportPurchases row (e.g. report_direct on
      // anonymous CLEANBI purchases — see May 2026 audit: scaldwellauto +
      // deyian001 lost reports). stripe_checkout_session_id is UNIQUE so
      // ON CONFLICT DO UPDATE is race-safe with parallel webhook retries.
      const updated = await db
        .update(reportPurchases)
        .set({
          status: "completed",
          stripePaymentIntentId: session.payment_intent as string,
          stripeCustomerId: session.customer as string,
          purchasedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(reportPurchases.stripeSessionId, session.id))
        .returning({ id: reportPurchases.id });

      if (updated.length === 0) {
        // No pending row existed — checkout creator forgot to insert one.
        // Insert from session metadata so the buyer is never stranded.
        const { randomBytes } = await import("crypto");
        const buyerEmail = (session.customer_details?.email || session.metadata?.email || "unknown").toLowerCase().trim();
        const accessToken = String(session.metadata?.accessToken || randomBytes(24).toString("hex"));
        const address = String(session.metadata?.address || "");
        try {
          await db.insert(reportPurchases).values({
            email: buyerEmail,
            reportType: String(session.metadata?.reportType || "cleanbi"),
            // Preserve funnel/attribution metadata from checkout so later
            // steps (auto-refund gate-mode attribution, offer-keyed funnel
            // counts) don't degrade to "unknown" on this recovery path.
            reportContext: (await import("./lib/cleanbi-funnel-attribution"))
              .buildRecoveryReportContext(session.metadata as any, address),
            stripeSessionId: session.id,
            stripePaymentIntentId: session.payment_intent as string,
            stripeCustomerId: session.customer as string,
            amount: session.amount_total || 0,
            status: "completed",
            accessToken,
            purchasedAt: new Date(),
          } as any);
          console.warn(`⚠️ Webhook INSERT-on-missing-pending: session=${session.id} email=${buyerEmail} reportType=${session.metadata?.reportType} — investigate checkout creator`);
        } catch (insErr: any) {
          // Race with another webhook retry that just inserted — safe to ignore.
          if (insErr?.code !== "23505" && !/duplicate key|unique constraint/i.test(String(insErr?.message))) {
            throw insErr;
          }
        }
      }

      console.log(`Report purchase completed: ${session.metadata.reportType} for ${session.metadata.email}`);

      // Canonical CLEANBI funnel event: paid report unlocked. Offer-keyed,
      // no email/address in analytics — the fingerprint from checkout
      // metadata is the only address-derived value.
      try {
        const { logCleanbiEvent } = await import("./lib/analytics-events");
        // Guarded to CLEANBI report types only (see checkout counterpart).
        const { isCleanbiReportType } = await import("./lib/cleanbi-funnel-attribution");
        if (isCleanbiReportType(session.metadata?.reportType)) logCleanbiEvent({
          event: "report_unlocked",
          offerId: session.metadata?.offerId || session.metadata?.reportType || null,
          userId: session.metadata?.userId && session.metadata.userId !== "anonymous"
            ? session.metadata.userId
            : null,
          sessionId: session.metadata?.clientSessionId || null,
          page: "/report-success",
          addressFingerprint: session.metadata?.addressFingerprint || null,
          funnel: session.metadata?.funnel || null,
          // Mode persisted at checkout time (never the current env) so a
          // rollout flip mid-flight can't misattribute the event.
          gateMode: session.metadata?.gateMode || null,
          extraMeta: {
            stripeSessionId: session.id,
            amountCents: session.amount_total ?? null,
          },
        });
      } catch {}

      // Anonymous buyer (no userId at checkout time): find-or-create user by
      // email and link the purchase so it shows up in their account if they
      // later sign in. Idempotent. Memo userId is linked too.
      try {
        const [purchaseRow] = await db.select({ id: reportPurchases.id, userId: reportPurchases.userId })
          .from(reportPurchases)
          .where(eq(reportPurchases.stripeSessionId, session.id))
          .limit(1);
        if (purchaseRow && !purchaseRow.userId) {
          await claimAnonymousReportPurchase(purchaseRow.id);
        }
      } catch (claimErr) {
        console.error("[webhook] Anonymous report claim failed:", claimErr);
      }

      const buyerEmail = session.metadata.email;
      const reportType = session.metadata.reportType;
      const offerId = session.metadata.offerId || null;
      const address = session.metadata.address || "";
      const token = session.metadata.accessToken || "";

      const isPaidCleanbiOffer =
        offerId === "cleanbi_full_report" ||
        offerId === "cleanbi_quick_look" ||
        reportType === "cleanbi" ||
        reportType === "cleanbi_quick_look";

      // A paid CLEANBI checkout without an address cannot produce the
      // deliverable. Refund it automatically instead of creating an
      // inaccessible completed purchase.
      if (isPaidCleanbiOffer && !address.trim()) {
        try {
          const [purchaseRecord] = await db
            .select({ id: reportPurchases.id })
            .from(reportPurchases)
            .where(eq(reportPurchases.stripeSessionId, session.id))
            .limit(1);
          if (!purchaseRecord) {
            const fatal: any = new Error(`FATAL_WEBHOOK: CLEANBI purchase row missing for refund (session ${session.id})`);
            fatal.fatalWebhook = true;
            throw fatal;
          }
          const { refundCleanbiPurchase } = await import("./lib/cleanbi-refund");
          await refundCleanbiPurchase({
            purchaseId: purchaseRecord.id,
            reason: "Address was not supplied, so CLEANBI could not analyze the location.",
          });
          console.warn(`↩️ Refunded CLEANBI purchase ${purchaseRecord.id}: missing address`);
          return;
        } catch (refundErr: any) {
          const fatal: any = new Error(`FATAL_WEBHOOK: automatic CLEANBI refund failed: ${refundErr?.message || refundErr}`);
          fatal.fatalWebhook = true;
          throw fatal;
        }
      }
      
      // Skip the generic "CLEANBI Report Ready" email for acquisition memos
      // (full + lite) — those get a tailored email with the PDF attached from
      // the generator (server/email/acquisition-memo-ready.ts). Sending both
      // confuses buyers and the CLEANBI access link doesn't unlock the memo.
      if (buyerEmail && token && reportType !== "acquisition_memo" && reportType !== "lite_memo") {
        const isQuickLookReport = offerId === "cleanbi_quick_look" || reportType === "cleanbi_quick_look";
        // Carry offerId for Quick Look so the explorer knows this is a web-only
        // deliverable and skips PDF polling entirely.
        const devDomain = process.env.REPLIT_DEV_DOMAIN;
        const baseUrl = devDomain
          ? (devDomain.startsWith("http") ? devDomain : `https://${devDomain}`)
          : "https://washbizhub.com";
        const { buildCleanbiAccessUrl } = await import("./fulfillment/access-url");
        const accessUrl = buildCleanbiAccessUrl({
          token,
          address: address || undefined,
          isQuickLook: isQuickLookReport,
          baseUrl,
        });
        const scoreAnotherUrl = `${baseUrl}/cleanbi-explorer`;
        const reportLabel = isQuickLookReport
          ? "CLEANBI Quick Look"
          : "CLEANBI Full Buyer Report";
        
        try {
          await sendEmail({
            to: buyerEmail,
            subject: `Your CLEANBI Report is Ready — WashBizHub`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0A1628; color: #ffffff; border-radius: 12px; overflow: hidden;">
                <div style="padding: 32px; text-align: center; border-bottom: 2px solid #C8A661;">
                   <h1 style="color: #C8A661; margin: 0 0 8px; font-size: 24px;">Your ${reportLabel} is Ready</h1>
                   <p style="color: #94a3b8; margin: 0; font-size: 14px;">${reportLabel}</p>
                </div>
                <div style="padding: 32px;">
                  ${address ? `<div style="background: rgba(200,166,97,0.1); border: 1px solid rgba(200,166,97,0.3); border-radius: 8px; padding: 16px; margin-bottom: 24px;">
                    <p style="margin: 0; font-size: 14px; color: #94a3b8;">Location analyzed:</p>
                    <p style="margin: 4px 0 0; font-size: 16px; font-weight: bold; color: #ffffff;">${address}</p>
                  </div>` : ""}
                  <div style="text-align: center; margin: 24px 0;">
                    <a href="${accessUrl}" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px;">
                       Access Your ${reportLabel}
                    </a>
                  </div>
                  <p style="color: #94a3b8; font-size: 13px; text-align: center; margin-top: 24px;">
                     ${isQuickLookReport
                       ? "Your focused web result is available immediately."
                       : "Includes a downloadable PDF (typically ready within 1–2 minutes — refresh your report page)."}
                  </p>
                  <p style="color: #94a3b8; font-size: 13px; text-align: center; margin-top: 8px;">
                    This link is unique to your purchase. Bookmark it to access your report anytime.
                  </p>
                  <div style="margin-top: 32px; padding-top: 24px; border-top: 1px solid rgba(200,166,97,0.15); text-align: center;">
                    <p style="color: #94a3b8; font-size: 13px; margin: 0 0 12px;">Considering another location?</p>
                    <a href="${scoreAnotherUrl}" style="display: inline-block; color: #C8A661; text-decoration: none; font-weight: 600; font-size: 14px; border: 1px solid rgba(200,166,97,0.4); padding: 10px 24px; border-radius: 8px;">
                      Score Another Address →
                    </a>
                  </div>
                </div>
                <div style="padding: 16px 32px; background: rgba(200,166,97,0.05); border-top: 1px solid rgba(200,166,97,0.2); text-align: center;">
                  <p style="margin: 0; font-size: 12px; color: #64748b;">
                    Questions? Reply to this email or contact info@washbizhub.com
                  </p>
                </div>
              </div>
            `,
          });
          console.log(`✅ Buyer confirmation email sent to ${buyerEmail}`);
        } catch (emailErr) {
          console.error(`Failed to send buyer confirmation email:`, emailErr);
        }
      }
      
      // ========== Acquisition Memo ($129 full / $49 lite) — generate + email PDF ==========
      // Both flows share the same generator. The `tier` field on the memo row
      // tells the viewer + email template how to render. Lite buyers get the
      // exact same data internally (cheap, since AI generation cost is fixed)
      // but the viewer hides 11 of the 15 sections behind a $200 upgrade CTA.
      if ((reportType === "acquisition_memo" || reportType === "lite_memo") && address) {
        const memoTier: "full" | "lite" = reportType === "lite_memo" ? "lite" : "full";
        // Idempotency guard: only generate if no memo already exists for this Stripe session.
        try {
          const { acquisitionMemos } = await import("@shared/schema");
          const existingMemo = await db
            .select({ id: acquisitionMemos.id, status: acquisitionMemos.status })
            .from(acquisitionMemos)
            .where(eq(acquisitionMemos.stripeSessionId, session.id))
            .limit(1);
          if (existingMemo.length > 0) {
            console.log(`⏭️  ${memoTier === "lite" ? "Lite " : ""}Acquisition Memo already exists for session ${session.id} (status=${existingMemo[0].status}) — skipping duplicate webhook`);
          } else {
            void (async () => {
              try {
                const { generateAcquisitionMemo } = await import("./acquisition-memo/generator");
                await generateAcquisitionMemo({
                  address,
                  userId: session.metadata?.userId || null,
                  email: buyerEmail || null,
                  preparedFor: session.metadata?.preparedFor || buyerEmail || "Confidential",
                  purchaseSource: "stripe",
                  stripeSessionId: session.id,
                  tier: memoTier,
                });
                console.log(`✅ ${memoTier === "lite" ? "Lite " : ""}Acquisition Memo generation kicked off for ${address}`);
              } catch (memoErr: any) {
                console.error(`❌ ${memoTier === "lite" ? "Lite " : ""}Acquisition Memo generation failed:`, memoErr?.message || memoErr);
              }
            })();
          }
        } catch (idemErr: any) {
          console.error(`❌ Acquisition Memo idempotency check failed:`, idemErr?.message);
        }
      }

      // ========== New Build Plan ($499 one-time) — generate + email PDF ==========
      // The /api/laundromat-plan/checkout endpoint creates a `pending_payment`
      // plan row BEFORE Stripe checkout (full PlanInput on the row), so all
      // we get in metadata is the planId. The build helper is idempotent —
      // it CAS-checks status and skips if already generating/ready.
      const planIdMeta = session.metadata?.planId;
      if (reportType === "laundromat_plan" && planIdMeta) {
        const planId = parseInt(planIdMeta, 10);
        if (!Number.isFinite(planId)) {
          console.error(`❌ New Build Plan: invalid planId metadata "${planIdMeta}" for session ${session.id}`);
        } else {
          try {
            const { buildPendingPlan } = await import("./laundromat-plan/generator");
            // Don't await — build runs async (AI + PDF can take 30-60s, Stripe
            // webhook timeout is 30s). Errors inside buildPendingPlan get
            // logged + persisted to row.errorMessage by its internal catch.
            void buildPendingPlan({
              planId,
              stripeSessionId: session.id,
              email: buyerEmail || null,
              userId: session.metadata?.userId || null,
            }).then((r) => {
              console.log(`✅ New Build Plan ${planId} → ${r.status} (slug=${r.slug})`);
            }).catch((planErr: any) => {
              console.error(`❌ New Build Plan ${planId} kickoff failed:`, planErr?.message || planErr);
            });
          } catch (importErr: any) {
            console.error(`❌ New Build Plan generator import failed:`, importErr?.message);
          }
        }
      }

      // ========== OPL Valuation ($499 / $2,500 / $5,000) — create order + email intake link ==========
      // Unlike acquisition_memo (auto-generated from address) OPL plants need
      // a buyer-completed intake form. Webhook just creates the order shell
      // and emails the unguessable intake link; report build runs only when
      // intake is submitted.
      if (reportType === "opl_scoping" || reportType === "opl_valuation" || reportType === "opl_lender_pack") {
        try {
          const { handleOplCheckoutCompleted } = await import("./opl-valuation-routes");
          const meta = (session.metadata || {}) as any;
          const [oplPurchase] = await db.select().from(reportPurchases)
            .where(eq(reportPurchases.stripeSessionId, session.id)).limit(1);
          const ctx = (oplPurchase?.reportContext || {}) as any;
          // buildStripeMetadata writes the literal string "anonymous" for
          // anonymous buyers — treat that as null so we never persist it as
          // an opl_valuations.user_id (which would orphan the row from the
          // real account that anonymous-claim links the purchase to).
          const metaUserId = meta.userId && meta.userId !== "anonymous" ? meta.userId : null;
          await handleOplCheckoutCompleted({
            email: buyerEmail || meta.email || oplPurchase?.email || "",
            reportType,
            userId: oplPurchase?.userId || metaUserId,
            stripeSessionId: session.id,
            preparedFor: meta.preparedFor || ctx.preparedFor || buyerEmail || "Confidential",
          });
        } catch (oplErr: any) {
          console.error(`❌ OPL Valuation webhook fulfillment failed:`, oplErr?.message || oplErr);
        }
      }

      // Fire async PDF generation - DON'T await (Stripe webhook timeout = 30s, generation can take 60s+)
      if (reportType === "cleanbi" && address) {
        try {
          const [purchaseRecord] = await db
            .select()
            .from(reportPurchases)
            .where(eq(reportPurchases.stripeSessionId, session.id))
            .limit(1);
          
          if (purchaseRecord?.id) {
            const purchaseId = purchaseRecord.id;
            const existingContext = (purchaseRecord.reportContext || {}) as any;
            
            // Mark as generating
            await db.update(reportPurchases).set({
              reportContext: { ...existingContext, pdfStatus: "generating" } as any,
              updatedAt: new Date(),
            }).where(eq(reportPurchases.id, purchaseId));
            
            // Fire and forget — log results but never throw
            void (async () => {
              try {
                const { generateCleanbiReport } = await import("./cleanbi-report-generator");
                const userId = session.metadata?.userId || undefined;
                console.log(`🛠️ Starting PDF generation for purchase ${purchaseId} — ${address}`);
                 const result = await generateCleanbiReport(
                   address,
                   offerId === "cleanbi_quick_look" || reportType === "cleanbi_quick_look" ? "quick" : "standard",
                   userId,
                 );
                
                const [latest] = await db.select().from(reportPurchases).where(eq(reportPurchases.id, purchaseId)).limit(1);
                const latestContext = (latest?.reportContext || {}) as any;
                
                await db.update(reportPurchases).set({
                  reportContext: {
                    ...latestContext,
                    pdfUrl: result.pdfUrl,
                    pdfStatus: "ready",
                    pdfGeneratedAt: new Date().toISOString(),
                  } as any,
                  updatedAt: new Date(),
                }).where(eq(reportPurchases.id, purchaseId));
                
                console.log(`✅ PDF ready for purchase ${purchaseId}: ${result.pdfUrl}`);

                // Stripe-direct $49 path — email the PDF link to the buyer.
                // Same rationale as the credit-redeem path: non-blocking,
                // failure-tolerant, prevents tab-close losses.
                try {
                  const { sendCleanbiPdfReadyEmail } = await import("./email/cleanbi-pdf-ready");
                  const buyerEmail = (session.customer_email || session.metadata?.email || "").trim();
                  if (buyerEmail) {
                    await sendCleanbiPdfReadyEmail({
                      to: buyerEmail,
                      address,
                      pdfUrl: result.pdfUrl,
                      source: "stripe_direct",
                    });
                  }
                } catch {}
              } catch (genErr: any) {
                console.error(`❌ PDF generation failed for purchase ${purchaseId}:`, genErr?.message || genErr);
                try {
                  const [latest] = await db.select().from(reportPurchases).where(eq(reportPurchases.id, purchaseId)).limit(1);
                  const latestContext = (latest?.reportContext || {}) as any;
                  await db.update(reportPurchases).set({
                    reportContext: {
                      ...latestContext,
                      pdfStatus: "failed",
                      pdfError: String(genErr?.message || "Generation failed").slice(0, 200),
                    } as any,
                    updatedAt: new Date(),
                  }).where(eq(reportPurchases.id, purchaseId));
                } catch {}
                try {
                  const { refundCleanbiPurchase } = await import("./lib/cleanbi-refund");
                  await refundCleanbiPurchase({
                    purchaseId,
                    reason: `CLEANBI report generation failed: ${String(genErr?.message || "unknown").slice(0, 180)}`,
                  });
                } catch (refundErr: any) {
                  console.error(`❌ Automatic CLEANBI refund failed for purchase ${purchaseId}:`, refundErr?.message || refundErr);
                }
              }
            })();
          }
        } catch (pdfTriggerErr: any) {
          console.error("Failed to trigger async PDF generation:", pdfTriggerErr?.message || pdfTriggerErr);
        }
      }
      
    } catch (error: any) {
      console.error("Error processing report purchase webhook:", error);
      // Rethrow FATAL errors (e.g. lite→full upgrade with bad/missing slug,
      // upgrade query touching ≠1 rows) so the express webhook handler
      // returns 5xx and Stripe retries. Without this, a paid $200 upgrade
      // could silently fail to flip the tier and the customer is stranded.
      if (error?.fatalWebhook || /FATAL_WEBHOOK/.test(String(error?.message || ""))) {
        throw error;
      }
    }
  }
  
  if (event.type === "payment_intent.payment_failed") {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    
    try {
      // Update purchase status to failed
      await db
        .update(reportPurchases)
        .set({
          status: "failed",
          updatedAt: new Date(),
        })
        .where(eq(reportPurchases.stripePaymentIntentId, paymentIntent.id));
    } catch (error) {
      console.error("Error processing payment failed webhook:", error);
    }
  }
}

export default router;
