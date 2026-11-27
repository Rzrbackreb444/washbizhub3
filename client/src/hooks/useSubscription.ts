import { useAuth } from "./useAuth";
import {
  TIERS,
  TIER_LEVELS as SHARED_TIER_LEVELS,
  getTierPrice as sharedGetTierPrice,
  getTierDisplayName as sharedGetTierDisplayName,
  normalizeTierId,
  type TierId,
} from "@shared/subscription-tiers";

// Re-exporting `SubscriptionTier` for back-compat; new code should use `TierId`
// from `@shared/subscription-tiers`.
export type SubscriptionTier = TierId;
export type CLEANBITier = TierId;

interface FeatureAccess {
  hasAccess: boolean;
  requiredTier: SubscriptionTier;
  currentTier: SubscriptionTier;
  upgradeUrl: string;
}

const TIER_LEVELS = SHARED_TIER_LEVELS;

const FEATURE_TIERS: Record<string, SubscriptionTier> = {
  // ============================================
  // FREE TIER - PREVIEW ONLY, NO ACTIONABLE DATA
  // Browse listings, read content, see tool demos with sample data
  // ============================================
  "marketplace-browse": "free",     // Can see listings exist
  "funding-view": "free",           // Can see funding options exist
  "forum-read": "free",             // Read-only forum access
  "blog-access": "free",            // Help center & blog
  "help-center": "free",            // Educational content
  
  // ============================================
  // PRO TIER ($149/mo) - EVERYTHING INCLUDED
  // All calculators, CLEANBI, tools, courses, community
  // ============================================
  // CLEANBI & Analysis
  "cleanbi-preview": "pro",         // GATED: No free previews with real data
  "cleanbi-full": "pro",
  "cleanbi-unlimited": "pro",
  "competitor-preview": "pro",      // GATED: No free competitor data
  "competitor-full": "pro",
  "competitor-unlimited": "pro",
  
  // Calculators & Tools  
  "calculators-basic": "pro",       // GATED: No free calculator results
  "calculators-all": "pro",
  "calculators-advanced": "pro",
  "calculators-export": "pro",
  "equipment-optimizer-preview": "pro", // GATED: No free equipment data
  "equipment-optimizer-basic": "pro",
  "equipment-optimizer-full": "pro",
  
  // Premium Tools
  "service-guy-ai": "pro",          // Service diagnostics
  "design-studio": "pro",           // Floor plan design
  "website-builder": "pro",         // Website builder
  "business-plan-generator": "pro", // AI business plans
  "pos-basic": "pro",               // GATED: POS now Pro only
  "pos-orders": "pro",              // GATED: POS now Pro only
  "pos-customers": "pro",
  "pos-machines": "pro",
  "pos-routes": "pro",
  "pos-analytics": "pro",
  "pos-inventory": "pro",
  "blog-factory": "pro",            // Blog creation
  "seo-suite": "pro",               // SEO tools
  "machine_scanner": "pro",         // Machine Scanner (25 scans/month Pro, unlimited Enterprise)
  
  // Content & Learning
  "book-access": "pro",
  "courses-access": "pro",
  "templates-premium": "pro",
  "doctrine-academy": "business",
  
  // Community & Marketplace
  "forum-post": "pro",              // Posting requires Pro
  "marketplace-inquire": "pro",
  "marketplace-list": "pro",        // GATED: Listing requires Pro
  
  // Analysis & Planning
  "ai-council-trial": "pro",        // GATED: No free AI trials
  "ai-council-basic": "pro",
  "ai-council-unlimited": "pro",
  "due-diligence": "pro",
  "funding-match": "pro",
  "funding_gauge": "pro",
  "funding_chart": "pro",
  "revenue-forecaster": "pro",
  "whatif-basic": "pro",
  "whatif-unlimited": "pro",
  "priority-support": "pro",
  
  // My Laundromat Features
  "my-laundromat-financials": "pro",
  "my-laundromat-equipment": "pro",
  "my-laundromat-intel": "pro",
  "my-laundromat-compete": "pro",
  "my-laundromat-service": "pro",
  "my-laundromat-photos": "pro",
  
  // ============================================
  // BUSINESS / BROKER-ELITE TIER ($399/mo) - Multi-Unit & Portfolio
  // Monte Carlo, multi-location, white-label, team seats, API
  // ============================================
  "cleanbi-bulk": "business",
  "cleanbi-api": "business",
  "equipment-optimizer-portfolio": "business",
  "ai-council-priority": "business",
  "revenue-forecaster-seasonality": "business",
  "revenue-forecaster-multi": "business",
  "whatif-portfolio": "business",
  "marketplace-featured": "business",
  "marketplace-broker": "business",
  "funding-priority": "business",
  "funding-direct": "business",
  "calculators-white-label": "business",
  "due-diligence-bulk": "business",
  "multi-location": "business",
  "ai-consultant": "business",
  "bulk-analysis": "business",
  "white-label": "business",
  "ai-blog-generator": "business",
  "monte-carlo": "business",
  "stress-test": "business",
  "fleet-health": "business",
  "distributor-command-center": "business",
  "team-seats": "business",
  
  // My Laundromat Features (Business)
  "my-laundromat-whatif": "business",
  "my-laundromat-sell": "business",
  "my-laundromat-benchmarks": "business",
  "my-laundromat-multi-location": "business",
  
  // ============================================
  // ENTERPRISE TIER (Custom) - Large portfolios & franchise groups
  // Everything in Business + custom integrations, unlimited team, priority phone
  // ============================================
  "custom-integrations": "enterprise",
  "unlimited-team": "enterprise",
  "priority-phone-support": "enterprise",
  "custom-reporting": "enterprise",
};

export function useSubscription() {
  const { user, isLoading } = useAuth();

  const isAdmin = user?.isAdmin === true;
  // Normalize stored tier so legacy values ("starter", "cleanbi_pro", etc.)
  // map to canonical TierIds and don't collapse to level 0.
  const effectiveTier: SubscriptionTier = isAdmin
    ? "enterprise"
    : normalizeTierId(user?.subscriptionTier as string | undefined);
  const currentTier = effectiveTier;
  const isPro = isAdmin || user?.isPro || ["pro", "business", "enterprise"].includes(currentTier);
  const isAllAccess = isAdmin || ["business", "enterprise"].includes(currentTier);
  const isBusiness = isAdmin || ["business", "enterprise"].includes(currentTier);
  const isEnterprise = isAdmin || currentTier === "enterprise";

  // Trial is active if trialEndDate exists and is in the future
  const trialEndsAt = user?.trialEndDate ? new Date(user.trialEndDate) : null;
  const isTrial = trialEndsAt ? trialEndsAt.getTime() > Date.now() : false;
  const trialDaysRemaining = trialEndsAt && isTrial
    ? Math.max(0, Math.ceil((trialEndsAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 0;

  function hasFeatureAccess(featureKey: string): FeatureAccess {
    const requiredTier = FEATURE_TIERS[featureKey] || "free";
    const currentLevel = TIER_LEVELS[currentTier] || 0;
    const requiredLevel = TIER_LEVELS[requiredTier] || 0;

    return {
      hasAccess: isAdmin || currentLevel >= requiredLevel,
      requiredTier,
      currentTier,
      upgradeUrl: `/pricing`,
    };
  }

  function canAccessTier(tier: SubscriptionTier): boolean {
    if (isAdmin) return true;
    const currentLevel = TIER_LEVELS[currentTier] || 0;
    const requiredLevel = TIER_LEVELS[tier] || 0;
    return currentLevel >= requiredLevel;
  }

  function canAccess(feature: string): boolean {
    if (isAdmin) return true;
    return hasFeatureAccess(feature).hasAccess;
  }

  function getFeatureTier(featureKey: string): SubscriptionTier {
    return FEATURE_TIERS[featureKey] || "free";
  }

  return {
    tier: currentTier,
    isPro,
    isAllAccess,
    isBusiness,
    isEnterprise,
    isTrial,
    trialDaysRemaining,
    trialEndsAt,
    isLoading,
    hasFeatureAccess,
    canAccessTier,
    canAccess,
    getFeatureTier,
    isFreeTier: currentTier === "free",
    isProTier: currentTier === "pro",
    isBusinessTier: ["business", "enterprise"].includes(currentTier),
    isEnterpriseTier: currentTier === "enterprise",
    tierLevel: TIER_LEVELS[currentTier] || 0,
  };
}

// Both delegate to shared/subscription-tiers (single source of truth).
// Pro = $149/mo ($1,490/yr), Broker / Elite = $399/mo ($3,990/yr), Enterprise = contact sales.
// Previously hard-coded $49 for Pro here (wrong — fixed Nov 2026).
export const getTierDisplayName = sharedGetTierDisplayName;
export const getTierPrice = sharedGetTierPrice;
// Re-export TIERS so consumers can pull yearly price / trial days too.
export { TIERS };

export function getTierColor(tier: SubscriptionTier | string): string {
  const colors: Record<string, string> = {
    free: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100",
    pro: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
    business: "bg-[#C8A661]/10 text-[#C8A661] dark:bg-[#C8A661]/20 dark:text-[#d4a030]",
    enterprise: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  };
  return colors[tier] || colors.free;
}
