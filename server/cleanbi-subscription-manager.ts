// ========================================
// CLEANBI SUBSCRIPTION & USAGE MANAGER
// Maximizes MRR/ARR through tiered pricing
// ========================================

import { db } from "./db";
import { users } from "@shared/schema";
import { cleanbiUsage } from "@shared/schema";
import { eq, and, gte, sql } from "drizzle-orm";
import Stripe from "stripe";
import { sendUsageMilestoneEmail } from "./subscription-emails";

const stripe = process.env.STRIPE_SECRET_KEY 
  ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2024-06-20" as any })
  : null;

// ========================================
// PLATFORM ADMIN EMAILS - UNLIMITED ACCESS
// ========================================

export const PLATFORM_ADMIN_EMAILS = [
  "nick@washbizhub.com",
  "thelaundromatfb@gmail.com",
  "rzrbackreb444@gmail.com"
];

/**
 * Check if an email is a platform admin with unlimited access
 */
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return PLATFORM_ADMIN_EMAILS.includes(email.toLowerCase());
}

/**
 * Get user email by ID for admin check
 */
export async function getUserEmail(userId: string): Promise<string | null> {
  try {
    const [user] = await db.select({ email: users.email })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    return user?.email || null;
  } catch {
    return null;
  }
}

// ========================================
// HELPER: Get User's CLEANBI Tier
// ========================================

/**
 * Get user's CLEANBI subscription tier.
 *
 * 2026-05 CONSOLIDATION: CLEANBI is no longer sold as a standalone
 * subscription. Tier is derived entirely from the main subscription
 * (`users.subscriptionTier`):
 *   - 'pro'                                  → CLEANBI 'PRO'
 *   - 'business' | 'broker' | 'elite' | 'enterprise'
 *                                            → CLEANBI 'ENTERPRISE'
 *   - anything else                          → CLEANBI 'FREE'
 *
 * Platform admins always get 'ENTERPRISE'. Admins comp CLEANBI access by
 * setting subscriptionTier='pro' or higher on the target user.
 */
export async function getUserCLEANBITier(userId: string): Promise<keyof typeof CLEANBI_PRICING_TIERS> {
  try {
    const [user] = await db.select({
      email: users.email,
      mainTier: users.subscriptionTier,
    })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) return 'FREE';
    if (isAdminEmail(user.email)) return 'ENTERPRISE';

    const mainTier = (user.mainTier || 'free').toLowerCase();
    if (mainTier === 'pro') return 'PRO';
    if (['business', 'broker', 'elite', 'enterprise'].includes(mainTier)) return 'ENTERPRISE';

    return 'FREE';
  } catch (error) {
    console.error('Error loading user CLEANBI tier:', error);
    return 'FREE'; // Safe default
  }
}

/**
 * Normalize tier string to CLEANBI_PRICING_TIERS key
 */
function normalizeTier(tier: string): keyof typeof CLEANBI_PRICING_TIERS {
  const tierMap: Record<string, keyof typeof CLEANBI_PRICING_TIERS> = {
    'free': 'FREE',
    'starter': 'STARTER',
    'pro': 'PRO',
    'enterprise': 'ENTERPRISE',
    'white_label': 'WHITE_LABEL',
    'api_basic': 'API_BASIC',
    'api_pro': 'API_PRO',
    'api_enterprise': 'API_ENTERPRISE'
  };
  
  return tierMap[tier.toLowerCase()] || 'FREE';
}

/**
 * Query Stripe for user's active CLEANBI subscription tier
 */
async function getStripeSubscriptionTier(stripeCustomerId: string): Promise<keyof typeof CLEANBI_PRICING_TIERS | null> {
  if (!stripe) return null;
  
  try {
    // Query all valid subscription statuses (not just "active")
    const allSubs = await Promise.all([
      stripe.subscriptions.list({ customer: stripeCustomerId, status: 'active', limit: 5 }),
      stripe.subscriptions.list({ customer: stripeCustomerId, status: 'trialing', limit: 5 }),
      stripe.subscriptions.list({ customer: stripeCustomerId, status: 'past_due', limit: 5 })
    ]);
    
    const subscriptions = {
      data: [...allSubs[0].data, ...allSubs[1].data, ...allSubs[2].data]
    };
    
    // Find CLEANBI subscription by metadata
    for (const sub of subscriptions.data) {
      if (sub.metadata.tierId) {
        return normalizeTier(sub.metadata.tierId);
      }
      
      // Fallback: Check price IDs
      for (const item of sub.items.data) {
        const priceId = item.price.id;
        
        // Match against known CLEANBI price IDs
        for (const [tierKey, tierConfig] of Object.entries(CLEANBI_PRICING_TIERS)) {
          if (priceId === tierConfig.stripePriceId || 
              ('annualStripePriceId' in tierConfig && priceId === tierConfig.annualStripePriceId)) {
            return tierKey as keyof typeof CLEANBI_PRICING_TIERS;
          }
        }
      }
    }
    
    return null;
  } catch (error) {
    console.error('Error querying Stripe subscriptions:', error);
    return null;
  }
}

// ========================================
// PRICING TIERS
// ========================================

// 2026-05 CONSOLIDATION
// ─────────────────────
// CLEANBI is no longer sold as a standalone subscription product. The Stripe
// audit (scripts/investigate-cleanbi-stripe.ts) confirmed 0 active CLEANBI
// products and 0 active subs across all 6 env-mapped CLEANBI price IDs, so
// the standalone /cleanbi/subscribe purchase path was removed and tier
// entitlement now derives from the MAIN `users.subscriptionTier`:
//   main 'pro'                     → CLEANBI 'PRO'
//   main 'business'/'broker'/...   → CLEANBI 'ENTERPRISE'
//   else                           → CLEANBI 'FREE'
// See getUserCLEANBITier() above.
//
// This constant is RETAINED because it's the feature-flag/quota source of
// truth used across the app (template-vault-routes, cleanbi-engine-wrapper,
// routes.ts, frontend useUsageQuota hook). The `stripeProductId` /
// `stripePriceId` / `annualStripePriceId` fields are vestigial and set to
// null — nothing reads them now that the standalone subscription path is
// gone.
export const CLEANBI_PRICING_TIERS = {
  // ========================================
  // FREE TIER: 1 analysis total (lifetime) - show value, then convert
  // ========================================
  FREE: {
    id: 'free',
    name: 'Free',
    price: 0,
    interval: 'month',
    features: {
      reportsTotal: 1, // 1 FREE ANALYSIS TOTAL (lifetime) - show value, then upgrade
      reportsPerDay: -1, // No daily limit - just total
      reportsPerMonth: -1, // No monthly limit - just total
      basicScore: true, // Show score only - no breakdown
      detailedBreakdown: false, // Requires Starter+
      competitorAnalysis: false, // Requires Starter+
      demographicData: false, // Requires Starter+
      pdfExport: false, // Requires Starter+
      savedReports: false, // Requires Starter+
      emailAlerts: false, // Requires Starter+
      apiAccess: false,
      prioritySupport: false,
      whiteLabel: false,
      bulkReports: false,
      ownershipData: false,
      motivatedSellerScore: false
    },
    stripeProductId: null,
    stripePriceId: null
  },
  
  // ========================================
  // PRO TIER (legacy "starter" key): $149/mo - Unlimited reports
  // ========================================
  STARTER: {
    id: 'starter',
    name: 'Pro',
    price: 149,
    interval: 'month',
    features: {
      reportsPerDay: -1, // Unlimited per day
      reportsPerMonth: -1, // Unlimited per month
      basicScore: true,
      detailedBreakdown: true, // Full 6-factor breakdown
      competitorAnalysis: true, // Nearby competitor mapping
      demographicData: true, // Census data
      pdfExport: true, // Download reports
      savedReports: true, // Save to dashboard (100 max)
      emailAlerts: true, // Get notified of score changes
      aerialView: true, // 3D flyover
      walkScore: true, // Walk & Transit scores
      solarAnalysis: true, // Solar potential
      propertyValue: true, // Property value estimates
      apiAccess: false, // Pro+ only
      prioritySupport: true,
      whiteLabel: false,
      bulkReports: false,
      ownershipData: false,
      motivatedSellerScore: false
    },
    stripeProductId: null,
    stripePriceId: null,
    annualPrice: 1490, // $124/mo billed annually (display only — consolidated into main Pro)
    annualStripePriceId: null
  },
  
  // ========================================
  // PRO TIER: $149/mo - Unlimited + all tools
  // ========================================
  PRO: {
    id: 'pro',
    name: 'Pro',
    price: 149,
    interval: 'month',
    features: {
      reportsPerDay: -1, // Unlimited per day
      reportsPerMonth: -1, // Unlimited per month
      basicScore: true,
      detailedBreakdown: true,
      competitorAnalysis: true,
      demographicData: true,
      pdfExport: true,
      savedReports: true, // Unlimited
      emailAlerts: true,
      aerialView: true,
      walkScore: true,
      solarAnalysis: true,
      propertyValue: true,
      roiCalculator: true, // Pro+ only
      monteCarloSimulation: true, // Pro+ only
      utilityRateAnalysis: true, // Pro+ only
      catchmentMaps: true, // Drive-time catchment
      revenueProjections: true, // Pro+ only
      apiAccess: true, // 500 calls/month
      apiCallsPerMonth: 500,
      prioritySupport: true,
      phoneSupport: true, // Pro+ only
      whiteLabel: false,
      bulkReports: true,
      ownershipData: false,
      motivatedSellerScore: false
    },
    stripeProductId: null,
    stripePriceId: null,
    annualPrice: 1490, // $124/mo billed annually (display only — consolidated into main Pro)
    annualStripePriceId: null
  },
  
  // ========================================
  // BUSINESS TIER: $149/mo - Full access + API + portfolio
  // ========================================
  ENTERPRISE: {
    id: 'enterprise',
    name: 'Business',
    price: 149,
    interval: 'month',
    features: {
      reportsPerDay: -1, // Unlimited
      reportsPerMonth: -1, // Unlimited
      basicScore: true,
      detailedBreakdown: true,
      competitorAnalysis: true,
      demographicData: true,
      pdfExport: true,
      savedReports: true,
      emailAlerts: true,
      aerialView: true,
      walkScore: true,
      solarAnalysis: true,
      propertyValue: true,
      roiCalculator: true,
      monteCarloSimulation: true,
      utilityRateAnalysis: true,
      catchmentMaps: true,
      revenueProjections: true,
      apiAccess: true,
      apiCallsPerMonth: -1, // Unlimited API calls
      prioritySupport: true,
      phoneSupport: true,
      slackSupport: true, // Enterprise only
      dedicatedAccountManager: true, // Enterprise only
      whiteLabel: true, // Custom branding
      bulkReports: true,
      ownershipData: true, // Enterprise only - ownership & lien data
      motivatedSellerScore: true, // Enterprise only - distressed seller detection
      propertyTaxRecords: true, // Enterprise only
      teamCollaboration: true // Enterprise only - unlimited team members
    },
    stripeProductId: null,
    stripePriceId: null,
    annualPrice: 6990, // display only — consolidated into Broker/Elite
    annualStripePriceId: null
  },
  
  // ========================================
  // WHITE LABEL TIER: Legacy/Custom pricing
  // ========================================
  WHITE_LABEL: {
    id: 'white_label',
    name: 'White Label',
    price: 999,
    interval: 'month',
    features: {
      reportsPerDay: -1,
      reportsPerMonth: -1,
      basicScore: true,
      detailedBreakdown: true,
      pdfExport: true,
      apiAccess: true,
      apiCallsPerMonth: -1,
      prioritySupport: true,
      whiteLabel: true,
      bulkReports: true,
      ownershipData: true,
      motivatedSellerScore: true
    },
    stripeProductId: 'prod_cleanbi_whitelabel',
    stripePriceId: 'price_cleanbi_whitelabel_monthly',
    annualPrice: 9990,
    annualStripePriceId: 'price_cleanbi_whitelabel_annual'
  },
  
  // API-only tiers for developers
  API_BASIC: {
    id: 'api_basic',
    name: 'API Basic',
    price: 99,
    interval: 'month',
    features: {
      apiCallsPerMonth: 1000,
      rateLimitPerMinute: 10,
      webhookSupport: false,
      dedicatedSupport: false
    },
    stripeProductId: 'prod_cleanbi_api_basic',
    stripePriceId: 'price_cleanbi_api_basic'
  },
  
  API_PRO: {
    id: 'api_pro',
    name: 'API Pro',
    price: 299,
    interval: 'month',
    features: {
      apiCallsPerMonth: 5000,
      rateLimitPerMinute: 30,
      webhookSupport: true,
      dedicatedSupport: false
    },
    stripeProductId: 'prod_cleanbi_api_pro',
    stripePriceId: 'price_cleanbi_api_pro'
  },
  
  API_ENTERPRISE: {
    id: 'api_enterprise',
    name: 'API Enterprise',
    price: 499,
    interval: 'month',
    features: {
      apiCallsPerMonth: -1, // Unlimited
      rateLimitPerMinute: 100,
      webhookSupport: true,
      dedicatedSupport: true
    },
    stripeProductId: 'prod_cleanbi_api_enterprise',
    stripePriceId: 'price_cleanbi_api_enterprise'
  }
};

// ========================================
// USAGE TRACKING
// ========================================

export async function trackCLEANBIUsage(userId: string, reportType: 'basic' | 'detailed' | 'api') {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  
  await db.insert(cleanbiUsage).values({
    userId,
    reportType,
    timestamp: now,
    month: monthStart.toISOString().slice(0, 7) // YYYY-MM
  });
  
  // Check if this was the user's 1st free analysis (triggers milestone email)
  const FREE_TIER_LIMIT = 1;
  try {
    const totalUsage = await getUserUsageTotal(userId);
    if (totalUsage === FREE_TIER_LIMIT) {
      // User just hit the free tier limit - send milestone email
      const [user] = await db.select({ 
        email: users.email, 
        firstName: users.firstName,
        cleanbiTier: users.cleanbiTier,
        subscriptionTier: users.subscriptionTier 
      })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);
      
      // Only send to FREE tier users (not paid subscribers)
      if (user && (!user.cleanbiTier || user.cleanbiTier === 'FREE') && 
          (!user.subscriptionTier || user.subscriptionTier === 'free')) {
        sendUsageMilestoneEmail({
          email: user.email,
          firstName: user.firstName || undefined,
          usageCount: totalUsage,
          limit: FREE_TIER_LIMIT,
        }).catch(err => console.error("Failed to send milestone email:", err));
      }
    }
  } catch (err) {
    console.error("Error checking milestone email:", err);
    // Don't fail the main tracking function
  }
}

export async function getUserUsageThisMonth(userId: string): Promise<{
  total: number;
  byType: Record<string, number>;
}> {
  const now = new Date();
  const currentMonth = now.toISOString().slice(0, 7); // YYYY-MM format
  
  // Use indexed query on (userId, month) for performance
  const usage = await db
    .select({
      reportType: cleanbiUsage.reportType,
      count: sql<number>`count(*)::int`
    })
    .from(cleanbiUsage)
    .where(
      and(
        eq(cleanbiUsage.userId, userId),
        eq(cleanbiUsage.month, currentMonth)
      )
    )
    .groupBy(cleanbiUsage.reportType);
  
  const total = usage.reduce((sum, item) => sum + item.count, 0);
  const byType = Object.fromEntries(
    usage.map(item => [item.reportType, item.count])
  );
  
  return { total, byType };
}

// ========================================
// QUOTA CHECKING
// ========================================

export async function checkCLEANBIQuota(userId: string, tier: keyof typeof CLEANBI_PRICING_TIERS): Promise<{
  allowed: boolean;
  remainingToday: number;
  remainingMonth: number;
  remainingTotal: number;
  dailyLimit: number;
  monthlyLimit: number;
  totalLimit: number;
  requiresUpgrade: boolean;
  reason?: string;
}> {
  // ADMIN CHECK: Platform admins get UNLIMITED access
  const userEmail = await getUserEmail(userId);
  if (isAdminEmail(userEmail)) {
    return {
      allowed: true,
      remainingToday: -1,
      remainingMonth: -1,
      remainingTotal: -1,
      dailyLimit: -1,
      monthlyLimit: -1,
      totalLimit: -1,
      requiresUpgrade: false,
      reason: "Platform Admin - Unlimited Access"
    };
  }
  
  const tierConfig = CLEANBI_PRICING_TIERS[tier];
  const features = tierConfig.features as any;
  
  // Get limits
  const totalLimit = features.reportsTotal ?? -1; // Lifetime total (FREE tier = 1)
  const dailyLimit = features.reportsPerDay ?? -1;
  const monthlyLimit = features.reportsPerMonth ?? features.apiCallsPerMonth ?? -1;
  
  // FREE tier: Check TOTAL LIFETIME limit (1 analysis total)
  if (tier === 'FREE' && totalLimit !== -1) {
    const totalUsage = await getUserUsageTotal(userId);
    const remaining = Math.max(0, totalLimit - totalUsage);
    
    if (totalUsage >= totalLimit) {
      return {
        allowed: false,
        remainingToday: 0,
        remainingMonth: 0,
        remainingTotal: 0,
        dailyLimit: -1,
        monthlyLimit: -1,
        totalLimit,
        requiresUpgrade: true,
        reason: `You've used all ${totalLimit} free analyses. Upgrade to Pro for unlimited access!`
      };
    }
    
    return {
      allowed: true,
      remainingToday: remaining, // For display compatibility
      remainingMonth: remaining,
      remainingTotal: remaining,
      dailyLimit: totalLimit, // For display compatibility (shows as "X remaining")
      monthlyLimit: -1,
      totalLimit,
      requiresUpgrade: false
    };
  }
  
  // Paid plans: Unlimited (Pro, Enterprise)
  if (dailyLimit === -1 && monthlyLimit === -1) {
    return {
      allowed: true,
      remainingToday: -1,
      remainingMonth: -1,
      remainingTotal: -1,
      dailyLimit: -1,
      monthlyLimit: -1,
      totalLimit: -1,
      requiresUpgrade: false
    };
  }
  
  // Get usage stats for paid tiers with monthly limits
  const monthlyUsage = await getUserUsageThisMonth(userId);
  const dailyUsage = await getUserUsageToday(userId);
  
  // Check daily limit first (if applicable)
  if (dailyLimit !== -1 && dailyUsage >= dailyLimit) {
    return {
      allowed: false,
      remainingToday: 0,
      remainingMonth: Math.max(0, monthlyLimit - monthlyUsage.total),
      remainingTotal: -1,
      dailyLimit,
      monthlyLimit,
      totalLimit: -1,
      requiresUpgrade: true,
      reason: `Analysis limit reached (${dailyLimit} analyses). Upgrade for more reports.`
    };
  }
  
  // Check monthly limit
  if (monthlyLimit !== -1 && monthlyUsage.total >= monthlyLimit) {
    return {
      allowed: false,
      remainingToday: 0,
      remainingMonth: 0,
      remainingTotal: -1,
      dailyLimit,
      monthlyLimit,
      totalLimit: -1,
      requiresUpgrade: true,
      reason: `Monthly limit reached (${monthlyLimit}/month). Upgrade for more reports.`
    };
  }
  
  return {
    allowed: true,
    remainingToday: dailyLimit === -1 ? -1 : Math.max(0, dailyLimit - dailyUsage),
    remainingMonth: monthlyLimit === -1 ? -1 : Math.max(0, monthlyLimit - monthlyUsage.total),
    remainingTotal: -1,
    dailyLimit,
    monthlyLimit,
    totalLimit: -1,
    requiresUpgrade: false
  };
}

// Get usage for today only
export async function getUserUsageToday(userId: string): Promise<number> {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  const result = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(cleanbiUsage)
    .where(
      and(
        eq(cleanbiUsage.userId, userId),
        gte(cleanbiUsage.timestamp, todayStart)
      )
    );
  
  return result[0]?.count || 0;
}

// Get TOTAL LIFETIME usage for a user (for free tier limit)
export async function getUserUsageTotal(userId: string): Promise<number> {
  const result = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(cleanbiUsage)
    .where(eq(cleanbiUsage.userId, userId));
  
  return result[0]?.count || 0;
}

// Check quota for anonymous users by IP.
// Policy: No free custom analysis of any kind. Custom analysis requires a paid offer.
// Anonymous users must purchase (Quick Look $39 or Full Buyer Report $79) or sign in to Pro.
export async function checkAnonymousQuota(_ipAddress: string): Promise<{
  allowed: boolean;
  remaining: number;
  requiresLogin: boolean;
  reason?: string;
}> {
  return {
    allowed: false,
    remaining: 0,
    requiresLogin: false, // purchase required, not just login
    reason: "Custom analysis requires a paid report — Quick Look $39 or Full Buyer Report $79"
  };
}

// Track anonymous usage by IP
export async function trackAnonymousUsage(ipAddress: string): Promise<void> {
  const { rateLimitLog } = await import('@shared/schema');
  
  const now = new Date();
  const windowStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  await db.insert(rateLimitLog).values({
    ipAddress,
    endpoint: 'cleanbi_anonymous',
    requestCount: 1,
    windowStart,
    expiresAt: new Date(windowStart.getTime() + 24 * 60 * 60 * 1000) // 24 hours
  }).onConflictDoUpdate({
    target: [rateLimitLog.ipAddress, rateLimitLog.endpoint, rateLimitLog.windowStart],
    set: { requestCount: sql`${rateLimitLog.requestCount} + 1` }
  });
}

// ========================================
// SUBSCRIPTION MANAGEMENT
// ========================================

// REMOVED 2026-05: createCLEANBISubscription / upgradeCLEANBISubscription.
// Standalone CLEANBI subscriptions are no longer sold — entitlement derives
// from the main subscription tier via getUserCLEANBITier(). Buyers upgrade
// through the main Pro/Broker/Elite checkout flow.

// ========================================
// MRR/ARR CALCULATIONS
// ========================================

export async function calculateMRR(): Promise<{
  total: number;
  byTier: Record<string, { count: number; mrr: number }>;
}> {
  if (!stripe) {
    return { total: 0, byTier: {} };
  }
  
  const subscriptions = await stripe.subscriptions.list({
    status: 'active',
    limit: 100 // TODO: Paginate for large customer base
  });
  
  let totalMRR = 0;
  const byTier: Record<string, { count: number; mrr: number }> = {};
  
  for (const sub of subscriptions.data) {
    const tierId = sub.metadata.tierId;
    const amount = sub.items.data[0].price.unit_amount || 0;
    const interval = sub.items.data[0].price.recurring?.interval || 'month';
    
    // Normalize to monthly
    const monthlyAmount = interval === 'year' ? amount / 12 : amount;
    const mrr = monthlyAmount / 100; // Convert cents to dollars
    
    totalMRR += mrr;
    
    if (!byTier[tierId]) {
      byTier[tierId] = { count: 0, mrr: 0 };
    }
    
    byTier[tierId].count++;
    byTier[tierId].mrr += mrr;
  }
  
  return { total: totalMRR, byTier };
}

export async function calculateARR(): Promise<number> {
  const { total: mrr } = await calculateMRR();
  return mrr * 12;
}

// ========================================
// EMAIL CAPTURE FOR FREE REPORTS
// ========================================

export async function captureCLEANBILead(email: string, address: string, score: number) {
  // Store in cleanbi_usage as anonymous lead (userId NULL — owner analytics splits on this)
  await db.insert(cleanbiUsage).values({
    userId: null, // anonymous lead; will be linked at signup via metadata.email
    reportType: 'basic',
    timestamp: new Date(),
    month: new Date().toISOString().slice(0, 7),
    metadata: {
      email,
      address,
      score,
      leadSource: 'cleanbi_free_report',
      capturedAt: new Date().toISOString(),
      anonymous: true
    }
  });
  
  // TODO: Send to email marketing (Resend/SendGrid)
  // Welcome email + nurture sequence to paid plan
}

// ========================================
// OVERAGE BILLING
// ========================================

export async function calculateOverageCharges(userId: string, tier: keyof typeof CLEANBI_PRICING_TIERS): Promise<{
  overage: number;
  charge: number;
}> {
  const usage = await getUserUsageThisMonth(userId);
  const tierConfig = CLEANBI_PRICING_TIERS[tier];
  
  // Check if this is an API tier or report tier
  const features = tierConfig.features as any;
  const monthlyLimit = features.reportsPerMonth ?? features.apiCallsPerMonth ?? 0;
  
  if (monthlyLimit === -1) {
    return { overage: 0, charge: 0 };
  }
  
  const limit = monthlyLimit;
  const overage = Math.max(0, usage.total - limit);
  
  // Charge $2 per report over limit
  const chargePerReport = 2.00;
  const charge = overage * chargePerReport;
  
  return { overage, charge };
}
