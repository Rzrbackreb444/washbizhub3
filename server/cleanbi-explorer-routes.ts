import { getErrorMessage } from "./utils/errors";
/**
 * CLEANBI™ EXPLORER API ROUTES
 * 
 * Enterprise-grade map intelligence system with:
 * - 46+ Google API integrations
 * - Multi-tier rate limiting (free/starter/pro/enterprise)
 * - Aggressive caching (80%+ cost reduction target)
 * - Aerial View 3D flyovers
 * - Competition heatmaps
 * - Shareable analysis links
 * 
 * TRADE SECRET PROTECTED - PROPRIETARY TECHNOLOGY
 * © 2025 WashBizHub. All Rights Reserved.
 */

import { Router, Request, Response } from "express";
import { db } from "./db";
import { storage } from "./storage";
import { cacheGet, cacheSet, generateCacheKey } from "./cleanbi-cache-layer";
import { attachTierInfo } from "./middleware/tier-enforcement";
import { optionalAuth } from "./services/unified-auth";
import { requireAdmin, requireAuth } from "./services/unified-auth";
import { rateLimitMiddleware } from "./redis-rate-limiter";
import { geocodeAddress } from "./geocoding-service";
import { upsertDealByAddress } from "./deals/deal-store";
import { enrichCLEANBIData, type SubscriptionTier } from "./cleanbi-data-enrichment";
import { calculateCLEANBIMasterScore, calculateQuickCLEANBIScore } from "./cleanbi-master-formulas";
import { calculateGoogleCleanbi } from "./google-cleanbi-engine";
import { classifyLaundromatPlace } from "./lib/laundromat-classifier";
import { getWalkabilityScores as getWalkScore, getWalkScoreColor, calculateWalkabilityBonus, type WalkScoreResult } from "./google-walkability-service";
import { 
  getFullIntelligenceReport, 
  getSolarPotential, 
  getUtilityRates, 
  getPropertyData, 
  getDistanceMatrix,
  canAccessFeature,
  getUpgradeMessage,
  type UserTier,
  type FullIntelligenceReport,
  type SolarData,
  type UtilityRateData,
  type PropertyData,
  type DistanceMatrixData
} from "./cleanbi-intelligence-service";
import {
  calculateTotalValuation,
  calculateTotalEquipmentFMV,
  calculateBusinessValue,
  calculateWhatIfScenario,
  type ValuatorInput,
  type EquipmentItem,
  type TotalValuation,
  type WhatIfScenario
} from "./cleanbi-valuator-service";
import {
  newsletterSubscribers,
  cleanbiUsage,
  cleanbiAnalysisCache,
  cleanbiOutcomes,
  insertCleanbiOutcomeSchema,
  CLEANBI_OUTCOME_STATUSES,
  reportPurchases,
} from "@shared/schema";
import { z } from "zod";
import crypto from "crypto";
import { eq, and, gte, sql, desc, inArray } from "drizzle-orm";
import { getUserId } from "./services/unified-auth";
import {
  createCleanbiAddressFingerprint,
  getCleanbiPaidGateMode,
  resolveCleanbiEntitlementFromPurchase,
  reduceCleanbiPayloadForQuickLook,
  type CleanbiEntitlement,
} from "./lib/cleanbi-gate";
import { getCleanbiExplorerOffers } from "@shared/cleanbi-offers";
import { logCleanbiEvent } from "./lib/analytics-events";

const router = Router();

async function resolveCleanbiEntitlement(
  tier: SubscriptionTier,
  accessToken: string | null,
  req: Request,
): Promise<CleanbiEntitlement> {
  if (tier !== "free" || Boolean((req as any).user?.isAdmin || (req as any).isAdmin)) {
    return "full_report";
  }
  if (!accessToken) return "none";

  try {
    const [purchase] = await db
      .select({
        reportType: reportPurchases.reportType,
        reportContext: reportPurchases.reportContext,
      })
      .from(reportPurchases)
      .where(and(
        eq(reportPurchases.accessToken, accessToken),
        inArray(reportPurchases.status, ["paid", "completed"]),
      ))
      .limit(1);

    return resolveCleanbiEntitlementFromPurchase(purchase ?? null);
  } catch (error: any) {
    console.warn("[cleanbi-gate] entitlement lookup failed:", error?.message);
  }
  return "none";
}

// Quick Look payload reduction now lives in server/lib/cleanbi-gate.ts
// (reduceCleanbiPayloadForQuickLook) so it can be regression-tested without
// booting the router. It is a strict allowlist — see that module.

// ── ANONYMOUS PREMIUM SCRUB (shared) ─────────────────────────────────────
// Strips premium data points from any explorer response when no user is
// logged in. Mirrors the anti-inspect scrub used in /analyze so the
// "Compare Competitor" and "Market Gap" actions can't be used to recover
// the locked numbers via devtools.
//
// `analysisField`:
//   - "analysis" (default) — payload has nested `analysis` object (e.g. /analyze, /analyze-gap)
//   - null — payload itself carries the premium fields (e.g. /analyze-competitor flat shape)
function scrubExplorerPayloadForAnonymous(
  payload: any,
  userId: string | null,
  opts: { analysisField?: string | null } = {}
): any {
  if (userId) return payload;
  const analysisField = opts.analysisField === undefined ? "analysis" : opts.analysisField;
  const a = analysisField ? payload[analysisField] : payload;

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

  if (a) {
    if (a.medianIncome != null) lockedFieldCount += 1;
    if (a.competitorCount != null) lockedFieldCount += 1;
  }
  if (Array.isArray(payload.competitors)) lockedFieldCount += payload.competitors.length;
  if (payload.deepIntelligence && typeof payload.deepIntelligence === "object") {
    for (const [k, v] of Object.entries(payload.deepIntelligence)) {
      if (k === "renterPercentage" || k === "laundryDemandIndex") continue;
      if (v == null) continue;
      lockedFieldCount += typeof v === "object" ? countNonNull(v) : 1;
    }
  }
  if (payload.sentiment != null) lockedFieldCount += 1;

  if (a) {
    a.medianIncome = null;
    a.competitorCount = null;
  }
  payload.competitors = [];
  if ("sentiment" in payload) payload.sentiment = null;

  if (payload.deepIntelligence && typeof payload.deepIntelligence === "object") {
    const { renterPercentage, laundryDemandIndex } = payload.deepIntelligence;
    payload.deepIntelligence = {
      ...(renterPercentage != null ? { renterPercentage } : {}),
      ...(laundryDemandIndex != null ? { laundryDemandIndex } : {}),
    };
  }

  payload.lockedFieldCount = Math.max(lockedFieldCount, 13);
  payload.upgradeCTA = {
    message: "Validate an address free, then unlock the Full Buyer Report for $79 or go Pro for unlimited",
    signupUrl: "/auth",
    proUrl: "/pricing",
  };
  return payload;
}

// Apply optional auth first to populate req.user for authenticated users
// This allows rate limiting to use user ID instead of IP for logged-in users
router.use(optionalAuth);
router.use(attachTierInfo());

// ========================================
// TYPES & INTERFACES
// ========================================

interface ExplorerAnalysis {
  id: string;
  address: string;
  lat: number;
  lng: number;
  cleanbiScore: number;
  grade: string;
  competitorCount: number;
  populationDensity: number;
  medianIncome: number;
  trafficScore: number;
  opportunityLevel: "goldmine" | "promising" | "moderate" | "saturated" | "oversaturated";
  aerialViewUrl?: string;
  streetViewUrl?: string;
  walkScore?: number;
  walkDescription?: string;
  transitScore?: number | null;
  transitDescription?: string | null;
  bikeScore?: number | null;
  bikeDescription?: string | null;
  createdAt: Date;
}

interface Competitor {
  id: string;
  name: string;
  lat: number;
  lng: number;
  rating: number;
  reviewCount: number;
  distance: number;
  priceLevel?: number;
}

interface HeatmapPoint {
  lat: number;
  lng: number;
  weight: number;
}

// ========================================
// RATE LIMITING CONFIGURATION
// ========================================

// These are ABUSE guards, not monetization gates.
//
// The business rules for free users are enforced downstream and already work:
//   - paid-gate mode "on"  -> the pre-purchase branch returns the $39/$79 offers
//   - paid-gate mode "off" -> the monthly usage_quotas ceiling allows 3
//                             score-letter previews per month
//
// Setting free to 0/0 short-circuited BOTH of them: the rate-limit check runs
// first, so every anonymous visitor was rejected with a dead-end
// "Analysis limit reached" toast and never saw a score OR an offer — the whole
// logged-out funnel was closed. Free therefore needs a limit that is generous
// enough to reach the real gate but tight enough to stop bulk scraping.
const TIER_RATE_LIMITS: Record<string, { perMinute: number; perDay: number }> = {
  free: { perMinute: 5, perDay: 20 },       // Abuse guard only — the paid gate / monthly quota below is the real limit
  starter: { perMinute: 20, perDay: 100 },  // Pro $149/mo - serious investors
  pro: { perMinute: 50, perDay: 500 },      // Pro $149/mo - power users
  enterprise: { perMinute: 200, perDay: 5000 } // Broker / Elite $299/mo - brokers/consultants
};

// ========================================
// CACHE TTL CONFIGURATION (in seconds)
// ========================================

const CACHE_TTL = {
  geocode: 30 * 24 * 60 * 60,      // 30 days - addresses don't move
  competitors: 24 * 60 * 60,       // 24 hours - businesses change slowly
  placeDetails: 6 * 60 * 60,       // 6 hours - ratings/reviews update
  demographics: 7 * 24 * 60 * 60,  // 7 days - census data is stable
  heatmap: 60 * 60,                // 1 hour - for freshness
  aerialView: 30 * 24 * 60 * 60,   // 30 days - buildings don't change
  streetView: 30 * 24 * 60 * 60,   // 30 days - street imagery stable
  analysis: 24 * 60 * 60           // 24 hours - full analysis cache
};

// ========================================
// HELPER FUNCTIONS
// ========================================

async function getUserTier(userId: string | null): Promise<SubscriptionTier> {
  if (!userId) return "free";
  try {
    const user = await storage.getUser(userId);
    return (user?.subscriptionTier as SubscriptionTier) || "free";
  } catch {
    return "free";
  }
}

/**
 * PERSISTENT RATE LIMITING - Uses database storage (survives server restarts)
 * 
 * Flow: Check limits → If allowed, do analysis → Record usage → Return remaining count
 * 
 * Key point: checkRateLimit ONLY checks, recordRequest RECORDS usage
 * We must record usage AFTER successful analysis, then return accurate remaining
 */

/**
 * Check if user can perform an analysis (doesn't record usage)
 * Returns accurate remaining count based on actual database usage
 */
async function checkExplorerRateLimit(
  ipAddress: string, 
  userId: string | null, 
  tier: SubscriptionTier
): Promise<{ 
  allowed: boolean; 
  remainingDaily: number;
  resetAt: Date;
  limitType?: "minute" | "daily" 
}> {
  const limits = TIER_RATE_LIMITS[tier] || TIER_RATE_LIMITS.free;
  const key = userId ? `user:${userId}` : `ip:${ipAddress}`;
  
  try {
    const now = new Date();
    const dailyEndpoint = `cleanbi-explorer-daily`;
    const minuteEndpoint = `cleanbi-explorer-minute`;
    
    // Get actual usage count from database for accurate remaining calculation
    const usedCount = await storage.getRateLimitCount(key, dailyEndpoint, 24);
    const remainingDaily = Math.max(0, limits.perDay - usedCount);
    
    console.log(`📊 Rate limit check for ${key}: used=${usedCount}, limit=${limits.perDay}, remaining=${remainingDaily}`);
    
    // Check daily limit first (24h rolling window)
    if (usedCount >= limits.perDay) {
      const tomorrow = new Date(now);
      tomorrow.setHours(tomorrow.getHours() + 24);
      
      return {
        allowed: false,
        remainingDaily: 0,
        resetAt: tomorrow,
        limitType: "daily"
      };
    }
    
    // Check per-minute limit (for burst protection)
    const minuteUsed = await storage.getRateLimitCount(key, minuteEndpoint, 1/60);
    if (minuteUsed >= limits.perMinute) {
      return {
        allowed: false,
        remainingDaily,
        resetAt: new Date(Date.now() + 60000),
        limitType: "minute"
      };
    }
    
    // Return accurate remaining BEFORE this analysis
    return {
      allowed: true,
      remainingDaily,
      resetAt: new Date(Date.now() + 60000)
    };
  } catch (err) {
    // SECURITY: fail CLOSED. Previously this returned allowed=true, which meant
    // any storage/DB hiccup gave callers unlimited free CLEANBI analyses (each
    // call hits Census + BLS + Google Places + Walk Score — costs real $$).
    // Block the request and surface a transient error so the client can retry.
    console.error("⚠️ CLEANBI rate-limit check FAILED — denying request to fail closed:", err);
    return {
      allowed: false,
      remainingDaily: 0,
      resetAt: new Date(Date.now() + 60000),
      limitType: "minute",
    };
  }
}

/**
 * Record a successful analysis and return updated remaining count
 * Called AFTER a successful analysis to track usage
 */
async function recordExplorerUsage(
  ipAddress: string,
  userId: string | null,
  tier: SubscriptionTier
): Promise<number> {
  const limits = TIER_RATE_LIMITS[tier] || TIER_RATE_LIMITS.free;
  const key = userId ? `user:${userId}` : `ip:${ipAddress}`;
  
  try {
    // Record for daily tracking (24h window)
    const dailyEndpoint = `cleanbi-explorer-daily`;
    await storage.recordRequest(key, dailyEndpoint, 24);
    
    // Record for minute tracking (burst protection)
    const minuteEndpoint = `cleanbi-explorer-minute`;
    await storage.recordRequest(key, minuteEndpoint, 1/60);
    
    // Get actual usage count from database for accurate remaining
    const usedCount = await storage.getRateLimitCount(key, dailyEndpoint, 24);
    const remaining = Math.max(0, limits.perDay - usedCount);
    console.log(`📊 CLEANBI usage recorded for ${key} (tier: ${tier}, used: ${usedCount}, remaining: ${remaining})`);
    
    return remaining;
  } catch (err) {
    console.warn("Failed to record usage:", err);
    return Math.max(0, limits.perDay - 1);
  }
}

/**
 * INDUSTRY-CALIBRATED OPPORTUNITY LEVEL
 * Aligned with CLEANBI grading: A≥85, B=70-84, C=55-69, Needs Work<55
 * 
 * Opportunity levels use positive language per user preferences:
 * - goldmine: Exceptional opportunity (A grade + low competition)
 * - promising: Strong opportunity (B grade + manageable competition)
 * - moderate: Good potential (C grade or higher competition)
 * - saturated: Room to grow (Needs Work or high competition)
 * - oversaturated: Strategic location (challenging but viable)
 */
function calculateOpportunityLevel(
  cleanbiScore: number, 
  competitorCount: number,
  populationDensity: number
): "goldmine" | "promising" | "moderate" | "saturated" | "oversaturated" {
  // Don't penalize for lower density - that's already factored into the score
  // The CLEANBI score itself accounts for density in the demographic component
  
  // Aligned with CLEANBI grade thresholds
  if (cleanbiScore >= 85) {
    // A-grade location
    if (competitorCount <= 2) return "goldmine";
    if (competitorCount <= 5) return "promising";
    return "moderate";
  }
  
  if (cleanbiScore >= 70) {
    // B-grade location
    if (competitorCount <= 3) return "promising";
    if (competitorCount <= 6) return "moderate";
    return "saturated";
  }
  
  if (cleanbiScore >= 55) {
    // C-grade location
    if (competitorCount <= 4) return "moderate";
    if (competitorCount <= 7) return "saturated";
    return "oversaturated";
  }
  
  // Needs Work (<55)
  if (competitorCount <= 5) return "saturated";
  return "oversaturated";
}

function generateAnalysisId(): string {
  return `cbi_${crypto.randomBytes(8).toString('hex')}`;
}

// v5 = adds soft-reject filter (cleaning/restoration/duct/car wash/etc.)
// to the smart classifier so the Google `laundry` type fallback doesn't
// pull in adjacent service businesses Google mistakenly tagged.
const ANALYSIS_CACHE_VERSION = "v5";
function generateAddressHash(address: string, radius: number): string {
  return crypto.createHash('sha256').update(`${address.toLowerCase().trim()}:${radius}:${ANALYSIS_CACHE_VERSION}`).digest('hex');
}

async function getDbCachedAnalysis(addressHash: string): Promise<any | null> {
  try {
    const [row] = await db.select().from(cleanbiAnalysisCache).where(
      and(
        eq(cleanbiAnalysisCache.addressHash, addressHash),
        gte(cleanbiAnalysisCache.expiresAt, new Date())
      )
    ).limit(1);
    return row || null;
  } catch (err) {
    console.warn("DB cache lookup failed:", err);
    return null;
  }
}

async function setDbCachedAnalysis(addressHash: string, address: string, lat: number, lng: number, analysisData: any): Promise<void> {
  try {
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await db.insert(cleanbiAnalysisCache).values({
      addressHash,
      address,
      lat,
      lng,
      analysisData,
      expiresAt,
    }).onConflictDoUpdate({
      target: cleanbiAnalysisCache.addressHash,
      set: {
        analysisData,
        lat,
        lng,
        createdAt: new Date(),
        expiresAt,
      }
    });
  } catch (err) {
    console.warn("DB cache write failed:", err);
  }
}

// ========================================
// GOOGLE PLACES API - COMPETITOR SEARCH
// ========================================
// classifyLaundromatPlace is imported from server/lib/laundromat-classifier
// so explorer + enrichment paths share a single source of truth.

async function findNearbyCompetitors(
  lat: number, 
  lng: number, 
  radiusMiles: number = 5,
  excludeSubject?: { lat: number; lng: number; placeId?: string }
): Promise<Competitor[]> {
  // v5 = adds soft-reject filter to the smart classifier (excludes
  // cleaning/restoration/duct services that Google sometimes tags `laundry`).
  const cacheKey = generateCacheKey("competitors-v5", `${lat.toFixed(4)},${lng.toFixed(4)}`, radiusMiles);
  
  const cached = await cacheGet<Competitor[]>(cacheKey);
  if (cached) {
    console.log(`✅ Competitor cache hit: ${cached.length} competitors`);
    return applySubjectExclusion(cached, excludeSubject);
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    console.warn("⚠️ GOOGLE_MAPS_API_KEY not configured");
    return [];
  }

  try {
    const radiusMeters = radiusMiles * 1609.34;
    const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?` +
      `location=${lat},${lng}&radius=${radiusMeters}&type=laundry&key=${apiKey}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.status !== "OK" || !data.results) {
      console.warn(`⚠️ Places API error: ${data.status}`);
      return [];
    }

    const isLaundromatPlace = classifyLaundromatPlace;

    const competitors: Competitor[] = data.results
      .filter((place: any) =>
        isLaundromatPlace((place.name || "").toLowerCase(), place.types || [])
      )
      .map((place: any, index: number) => ({
        id: place.place_id || `comp_${index}`,
        name: place.name || "Unknown",
        lat: place.geometry?.location?.lat || lat,
        lng: place.geometry?.location?.lng || lng,
        rating: place.rating || 0,
        reviewCount: place.user_ratings_total || 0,
        distance: calculateDistance(lat, lng, place.geometry?.location?.lat, place.geometry?.location?.lng),
        priceLevel: place.price_level
      }));

    await cacheSet(cacheKey, competitors, CACHE_TTL.competitors);
    console.log(`✅ Found ${competitors.length} laundromat competitors (cached 24h)`);
    
    return applySubjectExclusion(competitors, excludeSubject);
  } catch (error: unknown) {
    console.error("❌ Competitor search error:", getErrorMessage(error));
    return [];
  }
}

/**
 * Filters out the subject business itself from the competitor list.
 * Matches by Google place_id when available, falls back to proximity (~30m).
 * Applied AFTER cache so the geographic cache stays shareable across queries.
 */
function applySubjectExclusion(
  competitors: Competitor[],
  excludeSubject?: { lat: number; lng: number; placeId?: string }
): Competitor[] {
  if (!excludeSubject) return competitors;

  const PROXIMITY_MILES = 0.02; // ~32 meters — same building footprint
  const before = competitors.length;
  const filtered = competitors.filter(c => {
    if (excludeSubject.placeId && c.id === excludeSubject.placeId) return false;
    const dist = calculateDistance(c.lat, c.lng, excludeSubject.lat, excludeSubject.lng);
    if (dist < PROXIMITY_MILES) return false;
    return true;
  });
  if (filtered.length !== before) {
    console.log(`🧹 Excluded subject from competitors: ${before} → ${filtered.length}`);
  }
  return filtered;
}

function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 3959; // Earth's radius in miles
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// ========================================
// REVIEW SENTIMENT ANALYSIS
// ========================================

interface ReviewSentiment {
  overallSentiment: "positive" | "mixed" | "negative";
  sentimentScore: number; // 0-100
  positiveThemes: string[];
  negativeThemes: string[];
  reviewHighlights: { text: string; sentiment: "positive" | "negative" }[];
  strengthsCount: number;
  weaknessesCount: number;
}

/**
 * Analyze competitor reviews for sentiment and themes
 * Uses Google Places API to fetch reviews, then analyzes them
 */
async function analyzeCompetitorReviews(placeId: string): Promise<ReviewSentiment | null> {
  const cacheKey = generateCacheKey("review_sentiment", placeId);
  const cached = await cacheGet<ReviewSentiment>(cacheKey);
  if (cached) {
    console.log(`✅ Review sentiment cache hit for ${placeId}`);
    return cached;
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) return null;

  try {
    // Fetch place details with reviews
    const url = `https://maps.googleapis.com/maps/api/place/details/json?` +
      `place_id=${placeId}&fields=reviews,rating,user_ratings_total&key=${apiKey}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.status !== "OK" || !data.result?.reviews) {
      return null;
    }

    const reviews = data.result.reviews || [];
    
    // Sentiment keywords for laundromat industry
    const positiveKeywords = [
      "clean", "friendly", "fast", "convenient", "affordable", "nice", "great", "excellent",
      "helpful", "easy", "spacious", "modern", "new", "well-maintained", "quiet", "safe",
      "parking", "24/7", "open late", "good prices", "staff", "attendant", "organized"
    ];
    
    const negativeKeywords = [
      "dirty", "broken", "expensive", "slow", "rude", "old", "crowded", "smell", "sketchy",
      "unsafe", "homeless", "loud", "no change", "out of order", "wait", "machines broken",
      "overpriced", "no parking", "hot", "cold", "no ac", "no heat", "bugs", "roaches"
    ];

    let positiveCount = 0;
    let negativeCount = 0;
    const foundPositive: Set<string> = new Set();
    const foundNegative: Set<string> = new Set();
    const highlights: { text: string; sentiment: "positive" | "negative" }[] = [];

    reviews.forEach((review: any) => {
      const text = (review.text || "").toLowerCase();
      const rating = review.rating || 3;
      
      // Check for positive keywords
      positiveKeywords.forEach(keyword => {
        if (text.includes(keyword)) {
          positiveCount++;
          foundPositive.add(keyword);
        }
      });
      
      // Check for negative keywords
      negativeKeywords.forEach(keyword => {
        if (text.includes(keyword)) {
          negativeCount++;
          foundNegative.add(keyword);
        }
      });

      // Add review highlights (first 100 chars of notable reviews)
      if (rating >= 4 && highlights.filter(h => h.sentiment === "positive").length < 2) {
        highlights.push({
          text: review.text?.slice(0, 100) + (review.text?.length > 100 ? "..." : ""),
          sentiment: "positive"
        });
      } else if (rating <= 2 && highlights.filter(h => h.sentiment === "negative").length < 2) {
        highlights.push({
          text: review.text?.slice(0, 100) + (review.text?.length > 100 ? "..." : ""),
          sentiment: "negative"
        });
      }
    });

    // Calculate overall sentiment
    const totalMentions = positiveCount + negativeCount;
    const sentimentRatio = totalMentions > 0 ? positiveCount / totalMentions : 0.5;
    const sentimentScore = Math.round(sentimentRatio * 100);
    
    let overallSentiment: "positive" | "mixed" | "negative";
    if (sentimentScore >= 65) overallSentiment = "positive";
    else if (sentimentScore >= 40) overallSentiment = "mixed";
    else overallSentiment = "negative";

    // Map keywords to readable themes
    const themeMap: Record<string, string> = {
      "clean": "Cleanliness",
      "friendly": "Friendly Staff",
      "fast": "Fast Service",
      "convenient": "Convenience",
      "affordable": "Affordable Pricing",
      "modern": "Modern Equipment",
      "spacious": "Spacious Layout",
      "parking": "Good Parking",
      "24/7": "24/7 Access",
      "dirty": "Cleanliness Issues",
      "broken": "Equipment Problems",
      "expensive": "High Prices",
      "slow": "Slow Machines",
      "old": "Outdated Equipment",
      "crowded": "Overcrowded",
      "unsafe": "Safety Concerns",
      "no parking": "Parking Issues",
      "machines broken": "Machine Reliability"
    };

    const positiveThemes = Array.from(foundPositive)
      .map(k => themeMap[k] || k.charAt(0).toUpperCase() + k.slice(1))
      .slice(0, 5);
    
    const negativeThemes = Array.from(foundNegative)
      .map(k => themeMap[k] || k.charAt(0).toUpperCase() + k.slice(1))
      .slice(0, 5);

    const result: ReviewSentiment = {
      overallSentiment,
      sentimentScore,
      positiveThemes,
      negativeThemes,
      reviewHighlights: highlights,
      strengthsCount: positiveCount,
      weaknessesCount: negativeCount
    };

    // Cache for 6 hours
    await cacheSet(cacheKey, result, CACHE_TTL.placeDetails);
    console.log(`✅ Review sentiment analyzed: ${overallSentiment} (${sentimentScore}/100)`);
    
    return result;
  } catch (error) {
    console.error("Review sentiment analysis error:", error);
    return null;
  }
}

// ========================================
// GOOGLE AERIAL VIEW API
// ========================================

async function getAerialViewVideo(
  lat: number, 
  lng: number,
  address: string
): Promise<{ videoUrl: string | null; thumbnailUrl: string | null; state: string }> {
  const cacheKey = generateCacheKey("aerial", `${lat.toFixed(6)},${lng.toFixed(6)}`);
  
  const cached = await cacheGet<{ videoUrl: string; thumbnailUrl: string; state: string }>(cacheKey);
  if (cached) {
    console.log(`✅ Aerial View cache hit`);
    return cached;
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return { videoUrl: null, thumbnailUrl: null, state: "error" };
  }

  try {
    // Step 1: Check if aerial view is available for this location
    const lookupUrl = `https://aerialview.googleapis.com/v1/videos:lookupVideo?key=${apiKey}`;
    const lookupBody = {
      address: address
    };

    const lookupResponse = await fetch(lookupUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(lookupBody)
    });
    
    const lookupData = await lookupResponse.json();
    
    if (lookupData.state === "ACTIVE" && lookupData.uris) {
      const result = {
        videoUrl: lookupData.uris.MP4_MEDIUM?.landscapeUri || lookupData.uris.MP4_HIGH?.landscapeUri || null,
        thumbnailUrl: lookupData.uris.IMAGE?.landscapeUri || null,
        state: "ACTIVE"
      };
      
      await cacheSet(cacheKey, result, CACHE_TTL.aerialView);
      console.log(`✅ Aerial View available for ${address}`);
      return result;
    }
    
    // Video not available or still processing
    return { 
      videoUrl: null, 
      thumbnailUrl: null, 
      state: lookupData.state || "UNAVAILABLE" 
    };
  } catch (error: unknown) {
    console.error("❌ Aerial View error:", getErrorMessage(error));
    return { videoUrl: null, thumbnailUrl: null, state: "error" };
  }
}

// ========================================
// GOOGLE STREET VIEW API
// ========================================

function getStreetViewUrl(lat: number, lng: number): string {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) return "";
  
  return `https://maps.googleapis.com/maps/api/streetview?` +
    `size=600x400&location=${lat},${lng}&fov=90&heading=235&pitch=10&key=${apiKey}`;
}

async function checkStreetViewAvailability(lat: number, lng: number): Promise<boolean> {
  const cacheKey = generateCacheKey("streetview_check", `${lat.toFixed(6)},${lng.toFixed(6)}`);
  
  const cached = await cacheGet<boolean>(cacheKey);
  if (cached !== null) return cached;

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) return false;

  try {
    const metadataUrl = `https://maps.googleapis.com/maps/api/streetview/metadata?` +
      `location=${lat},${lng}&key=${apiKey}`;
    
    const response = await fetch(metadataUrl);
    const data = await response.json();
    
    const available = data.status === "OK";
    await cacheSet(cacheKey, available, CACHE_TTL.streetView);
    
    return available;
  } catch {
    return false;
  }
}

// ========================================
// HEATMAP GENERATION
// ========================================

async function generateOpportunityHeatmap(
  lat: number, 
  lng: number, 
  radiusMiles: number = 5
): Promise<HeatmapPoint[]> {
  const cacheKey = generateCacheKey("heatmap", `${lat.toFixed(4)},${lng.toFixed(4)}`, radiusMiles);
  
  const cached = await cacheGet<HeatmapPoint[]>(cacheKey);
  if (cached) {
    console.log(`✅ Heatmap cache hit`);
    return cached;
  }

  const competitors = await findNearbyCompetitors(lat, lng, radiusMiles);
  const heatmapPoints: HeatmapPoint[] = [];
  
  // Create a grid of opportunity points
  const gridSize = 0.02; // ~1.4 miles
  const radius = radiusMiles * 0.014; // Convert to lat/lng degrees roughly
  
  for (let dLat = -radius; dLat <= radius; dLat += gridSize) {
    for (let dLng = -radius; dLng <= radius; dLng += gridSize) {
      const pointLat = lat + dLat;
      const pointLng = lng + dLng;
      
      // Calculate weight based on distance from competitors
      let weight = 1.0;
      for (const comp of competitors) {
        const dist = calculateDistance(pointLat, pointLng, comp.lat, comp.lng);
        if (dist < 0.5) weight *= 0.3; // Very close = low opportunity
        else if (dist < 1) weight *= 0.5;
        else if (dist < 2) weight *= 0.7;
        else if (dist < 3) weight *= 0.85;
      }
      
      // Bonus for high-density areas (mock based on distance from center)
      const centerDist = calculateDistance(pointLat, pointLng, lat, lng);
      if (centerDist < 1) weight *= 1.3;
      
      heatmapPoints.push({
        lat: pointLat,
        lng: pointLng,
        weight: Math.min(weight, 1.0)
      });
    }
  }
  
  await cacheSet(cacheKey, heatmapPoints, CACHE_TTL.heatmap);
  console.log(`✅ Generated ${heatmapPoints.length} heatmap points`);
  
  return heatmapPoints;
}

// ========================================
// API ROUTES
// ========================================

/**
 * POST /api/cleanbi-explorer/analyze
 * 
 * Main analysis endpoint - returns full CLEANBI score with all data
 */
router.post("/analyze", async (req: Request, res: Response) => {
  try {
    const schema = z.object({
      address: z.string().min(5).max(500),
      radius: z.number().min(1).max(25).default(5),
      accessToken: z.string().max(128).optional(),
      offerId: z.string().max(64).optional(),
      clientId: z.string().max(128).optional(),
      sessionId: z.string().max(128).optional(),
    });
    
    const input = schema.parse(req.body);
    const userId = getUserId(req) || (req as any).session?.userId || null;
    const tier = await getUserTier(userId);
    const paidGateMode = getCleanbiPaidGateMode();
    const accessToken = input.accessToken || null;
    const entitlement = await resolveCleanbiEntitlement(tier, accessToken, req);

    // ── ANONYMOUS SCRUB ───────────────────────────────────────────────
    // Anonymous visitors get the HEADLINE metrics (income, competitors,
    // density, walk score) so the free grade is actually useful and they
    // can decide whether to buy/upgrade. What stays locked: full competitor
    // list (only count survives), deep intelligence (drive-time, foot
    // traffic, renter %, demand index, etc.), property data, and the
    // 17-factor breakdown — that's the real IP, not Census basics anyone
    // can look up themselves.
    const scrubForAnonymous = (payload: any, effectiveUserId: string | null = userId) => {
      if (effectiveUserId) return payload;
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
      // Count locked fields BEFORE stripping so the upsell shows real numbers
      if (Array.isArray(payload.competitors)) lockedFieldCount += payload.competitors.length;
      if (payload.deepIntelligence && typeof payload.deepIntelligence === "object") {
        for (const [k, v] of Object.entries(payload.deepIntelligence)) {
          if (k === "renterPercentage" || k === "laundryDemandIndex") continue;
          if (v == null) continue;
          lockedFieldCount += typeof v === "object" ? countNonNull(v) : 1;
        }
      }

      // Headline metrics SURVIVE — the free grade has to teach them something.
      // a.medianIncome, a.competitorCount, a.populationDensity, a.walkScore
      // remain on payload.analysis untouched.

      // Strip the full competitor LIST (keep only the count). The list with
      // names/addresses/ratings is paid intelligence.
      payload.competitors = [];

      if (payload.deepIntelligence && typeof payload.deepIntelligence === "object") {
        const { renterPercentage, laundryDemandIndex } = payload.deepIntelligence;
        payload.deepIntelligence = {
          ...(renterPercentage != null ? { renterPercentage } : {}),
          ...(laundryDemandIndex != null ? { laundryDemandIndex } : {}),
        };
      }

      payload.lockedFieldCount = Math.max(lockedFieldCount, 11);
      payload.upgradeCTA = {
        message: "Validate an address free, then unlock the Full Buyer Report for $79 or go Pro for unlimited",
        signupUrl: "/auth",
        proUrl: "/pricing",
      };
      return payload;
    };

    // Rate limiting
    const ipAddress = (req.headers["x-forwarded-for"] as string)?.split(",")[0] || 
                      req.socket.remoteAddress || "unknown";
    const rateCheck = await checkExplorerRateLimit(ipAddress, userId, tier);
    
    if (!rateCheck.allowed) {
      // `??` not `||`: a configured limit of 0 is a real value. With `||` a
      // 0/day tier rendered "5 total for free tier", so the error told users a
      // number that had nothing to do with the limit they actually hit.
      const limitMessage = rateCheck.limitType === "daily" 
        ? `Analysis limit reached (${TIER_RATE_LIMITS[tier]?.perDay ?? 5} total for ${tier} tier)`
        : `Too many requests (${TIER_RATE_LIMITS[tier]?.perMinute ?? 3}/minute for ${tier} tier)`;
      
      // Return 200 with rateLimited flag for graceful frontend handling
      return res.json({
        success: false,
        rateLimited: true,
        error: limitMessage,
        limitType: rateCheck.limitType,
        remainingMinute: rateCheck.remainingMinute,
        remainingDaily: rateCheck.remainingDaily,
        retryAfter: rateCheck.resetAt,
        upgradeUrl: "/pricing",
        tier
      });
    }

    // In paid-gate mode, validation is intentionally much cheaper and much
    // less revealing than the existing analysis path. The full calculation
    // remains below for entitled users and for the off/shadow rollout modes.
    if (paidGateMode === "on" && entitlement === "none") {
      const validation = await geocodeAddress(input.address);
      if (!validation) {
        return res.status(400).json({
          success: false,
          paidGate: true,
          error: "Could not find this address. Please check and try again.",
        });
      }

      // Resolve the requested offer against the canonical catalog — never
      // reflect or record an unvalidated client-supplied offer id.
      const { getCleanbiOffer } = await import("@shared/cleanbi-offers");
      const canonicalRequestedOfferId = getCleanbiOffer(input.offerId)?.id || null;

      try {
        const { logCleanbiEvent } = await import("./lib/analytics-events");
        const fingerprint = createCleanbiAddressFingerprint(validation.formattedAddress);
        logCleanbiEvent({
          event: "address_validated",
          userId,
          sessionId: input.sessionId || null,
          page: "/cleanbi-explorer",
          addressFingerprint: fingerprint,
          funnel: "cleanbi_paid_gate",
          gateMode: paidGateMode,
          extraMeta: {
            analysisAvailable: true,
          },
        });
        // Server-originated paywall telemetry: this pre-purchase response IS
        // the paywall view, so log it here from validated state instead of
        // trusting a browser-posted event (which could carry raw addresses
        // or noncanonical offer/mode values).
        logCleanbiEvent({
          event: "paywall_viewed",
          offerId: canonicalRequestedOfferId,
          userId,
          sessionId: input.sessionId || null,
          page: "/cleanbi-explorer",
          addressFingerprint: fingerprint,
          funnel: "cleanbi_paid_gate",
          gateMode: paidGateMode,
        });
      } catch {}

      return res.json({
        success: true,
        paidGate: true,
        prePurchase: true,
        gateMode: paidGateMode,
        normalizedAddress: validation.formattedAddress,
        analysisAvailable: true,
        dataAvailability: {
          address: true,
          locationSignals: "available",
          fullReport: "requires_purchase",
        },
        addressFingerprint: createCleanbiAddressFingerprint(validation.formattedAddress),
        requestedOfferId: canonicalRequestedOfferId,
        offers: getCleanbiExplorerOffers(),
      });
    }

    // ─── Monthly free-tier ceiling (DB-backed via usage_quotas) ──────────
    // Free = 3 score-letter previews / month per device — matches the marketed
    // claim in shared/subscription-tiers.ts. Paid tiers skip this check.
    // GATE here is dryRun (peek). Actual increment happens after the analysis
    // succeeds (alongside recordExplorerUsage), so a failed analysis doesn't
    // burn a monthly slot.
    const canUseFreeQuota = tier === "free" && entitlement === "none";
    const monthlyQuotaIdentifier = canUseFreeQuota
      ? (userId ? `u:${userId}` : `ip:${(await import("./lib/quota")).hashIp(ipAddress)}`)
      : null;
    if (canUseFreeQuota && monthlyQuotaIdentifier) {
      const { peekQuota } = await import("./lib/quota");
      const monthlyQuota = await peekQuota({
        feature: "score_letter",
        identifier: monthlyQuotaIdentifier,
        period: "month",
        limit: 3,
      });
      if (!monthlyQuota.allowed) {
        return res.json({
          success: false,
          rateLimited: true,
          error: "You've used all 3 free score-letter previews this month.",
          limitType: "monthly",
          remainingDaily: 0,
          retryAfter: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1),
          upgradeUrl: "/pricing?utm_source=score_letter_quota",
          tier,
          monthlyLimit: 3,
          monthlyUsed: monthlyQuota.count,
        });
      }
    }
    // Helper: increment the monthly counter ONLY after a successful analysis.
    const chargeMonthlySlot = async () => {
      if (!canUseFreeQuota || !monthlyQuotaIdentifier) return;
      try {
        const { enforceFreeQuota } = await import("./lib/quota");
        await enforceFreeQuota({
          feature: "score_letter",
          identifier: monthlyQuotaIdentifier,
          period: "month",
          limit: 3,
        });
      } catch (e) {
        console.warn("[score_letter quota] increment failed:", (e as any)?.message);
      }
    };

    // Check in-memory/Redis cache first
    const cacheKey = generateCacheKey(`analysis-${ANALYSIS_CACHE_VERSION}`, input.address.toLowerCase(), input.radius);
    const addressHash = generateAddressHash(input.address, input.radius);
    let cached = await cacheGet<ExplorerAnalysis>(cacheKey);
    let dbCacheHit = false;
    
    // If not in memory/Redis, check DB-persisted cache (survives restarts, shared across users)
    if (!cached) {
      const dbCached = await getDbCachedAnalysis(addressHash);
      if (dbCached) {
        cached = dbCached.analysisData as ExplorerAnalysis;
        dbCacheHit = true;
        await cacheSet(cacheKey, cached, CACHE_TTL.analysis);
        console.log(`✅ DB analysis cache hit for: ${input.address}`);
      }
    }
    
    if (cached) {
      console.log(`✅ Full analysis cache hit for: ${input.address} (source: ${dbCacheHit ? 'db' : 'memory/redis'})`);
      const competitors = await findNearbyCompetitors(cached.lat, cached.lng, input.radius, {
        lat: cached.lat,
        lng: cached.lng,
        placeId: (cached as any).placeId,
      });
      const heatmapData = await generateOpportunityHeatmap(cached.lat, cached.lng, input.radius);
      
      // Record usage (persists across server restarts) and get remaining
      const remainingDaily = await recordExplorerUsage(ipAddress, userId, tier);
      // Charge the monthly free-tier slot now that the analysis succeeded.
      await chargeMonthlySlot();
      
      // Record to cleanbiUsage table for admin analytics (anonymous + authenticated)
      try {
        const now = new Date();
        const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const ipHash = ipAddress && ipAddress !== "unknown"
          ? crypto.createHash('sha256').update(ipAddress).digest('hex').slice(0, 32)
          : null;
        await db.insert(cleanbiUsage).values({
          userId: userId || null,
          ipHash,
          reportType: "basic",
          month,
          addressScored: cached.address,
          metadata: { score: cached.cleanbiScore, grade: cached.grade, tier, cached: true, cacheSource: dbCacheHit ? "db" : "memory", anonymous: !userId }
        });
      } catch (e) {
        console.warn("Failed to record cleanbiUsage:", e);
      }

      // Check if cached location intelligence exists, otherwise derive from enrichment
      const locIntCacheKey = generateCacheKey("loc_intel", input.address.toLowerCase());
      let cachedLocIntel = await cacheGet<any>(locIntCacheKey);
      
      if (!cachedLocIntel) {
        const cachedEnriched = await enrichCLEANBIData(input.address, tier);
        cachedLocIntel = {
          locationType: cachedEnriched.locationType,
          locationTypeConfidence: cachedEnriched.locationTypeConfidence,
          locationTypeSignals: cachedEnriched.locationTypeSignals,
          matchedLaundromat: cachedEnriched.matchedLaundromat,
        };
        await cacheSet(locIntCacheKey, cachedLocIntel, CACHE_TTL.analysis);
      }
      
      const cachedPayload = {
        success: true,
        cached: true,
        analysis: { ...cached },
        competitors,
        heatmapData,
        tier,
        remainingDaily,
        locationIntelligence: cachedLocIntel,
        // Trust signals: this customer-facing endpoint always uses calculateQuickCLEANBIScore,
        // so the score is location-only (demographics + competition + business quality).
        // Surfacing this lets the UI show a clear "25% verified" banner instead of pretending
        // the full 17-factor model ran.
        scoreType: "location_only",
        inputCompleteness: {
          financial: false,
          lease: false,
          equipment: false,
          utilities: false,
          operational: false,
          anyProvided: false,
          verifiedWeight: 0.25,
        },
      };
      const visibleCachedPayload = entitlement === "quick_look"
        ? reduceCleanbiPayloadForQuickLook(cachedPayload)
        : cachedPayload;
      // Shadow/off-mode top-of-funnel signal: comparable with paid-mode
      // `address_validated` events so shadow traffic can be measured
      // against paid traffic by gate mode. Address is fingerprinted only.
      if (entitlement === "none" && paidGateMode !== "on") {
        logCleanbiEvent({
          event: "address_validated",
          userId,
          sessionId: input.sessionId || null,
          page: "/cleanbi-explorer",
          addressFingerprint: createCleanbiAddressFingerprint(cached.address || input.address),
          funnel: "cleanbi_paid_gate",
          gateMode: paidGateMode,
          extraMeta: { analysisAvailable: true, cached: true },
        });
      }
      return res.json(scrubForAnonymous(
        visibleCachedPayload,
        userId || (entitlement !== "none" ? "__paid__" : null),
      ));
    }

    // Geocode address
    const geocoded = await geocodeAddress(input.address);
    if (!geocoded) {
      return res.status(400).json({
        success: false,
        error: "Could not find this address. Please check and try again."
      });
    }

    // Get enriched CLEANBI data
    const enrichedData = await enrichCLEANBIData(input.address, tier);
    
    // Calculate CLEANBI score
    const quickScore = calculateQuickCLEANBIScore(enrichedData);
    
    // Get competitors (exclude the subject business itself)
    const competitors = await findNearbyCompetitors(geocoded.lat, geocoded.lng, input.radius, {
      lat: geocoded.lat,
      lng: geocoded.lng,
      placeId: (geocoded as any).placeId,
    });
    
    // Generate heatmap
    const heatmapData = await generateOpportunityHeatmap(geocoded.lat, geocoded.lng, input.radius);
    
    // Get Street View URL
    const streetViewUrl = getStreetViewUrl(geocoded.lat, geocoded.lng);
    
    // Get Walk Score, Transit Score, and Bike Score
    const walkScoreData = await getWalkScore(geocoded.lat, geocoded.lng, geocoded.formattedAddress);
    console.log(`🚶 Walk Score: ${walkScoreData.walkScore} (${walkScoreData.walkDescription})`);
    
    // Build analysis result
    // Use 1-mile competitor count from enriched data for opportunity level (industry standard trade area)
    // But show full radius competitor count for the map display
    const oneMileCompetitorCount = enrichedData.competition?.nearbyCompetitors?.filter(
      c => c.distance <= 1.609 // 1 mile in km
    ).length || enrichedData.competition?.count || 0;
    
    // Calculate walkability bonus and add to CLEANBI score
    const walkabilityBonus = calculateWalkabilityBonus(walkScoreData.walkScore);
    const adjustedScore = Math.min(100, quickScore.score + walkabilityBonus);
    
    // Recalculate grade with walkability bonus
    let adjustedGrade = quickScore.grade;
    if (adjustedScore >= 85) adjustedGrade = "A";
    else if (adjustedScore >= 70) adjustedGrade = "B";
    else if (adjustedScore >= 55) adjustedGrade = "C";
    else adjustedGrade = "Needs Work";
    
    const mainPopDensity = enrichedData.demographics?.populationDensity ?? 0;
    const mainMedIncome = enrichedData.demographics?.medianHouseholdIncome ?? 0;
    const mainDemoPower = enrichedData.marketScores?.demographicPowerScore ?? 50;

    const analysis: ExplorerAnalysis = {
      id: generateAnalysisId(),
      address: geocoded.formattedAddress,
      lat: geocoded.lat,
      lng: geocoded.lng,
      cleanbiScore: adjustedScore,
      grade: adjustedGrade,
      competitorCount: competitors.length, // Full radius for display
      populationDensity: mainPopDensity,
      medianIncome: mainMedIncome,
      trafficScore: Math.round(mainDemoPower * 0.8),
      opportunityLevel: calculateOpportunityLevel(
        adjustedScore, 
        oneMileCompetitorCount, // 1-mile count for opportunity assessment
        mainPopDensity
      ),
      streetViewUrl,
      walkScore: walkScoreData.walkScore,
      walkDescription: walkScoreData.walkDescription,
      transitScore: walkScoreData.transitScore,
      transitDescription: walkScoreData.transitDescription,
      bikeScore: walkScoreData.bikeScore,
      bikeDescription: walkScoreData.bikeDescription,
      createdAt: new Date()
    };
    
    console.log(`📊 Opportunity Level: score=${quickScore.score}, 1mi-competitors=${oneMileCompetitorCount}, level=${analysis.opportunityLevel}`);

    // Cache the analysis (memory/Redis for fast access)
    await cacheSet(cacheKey, analysis, CACHE_TTL.analysis);
    
    // Persist to DB cache (survives restarts, shared across all users, 30-day TTL)
    await setDbCachedAnalysis(addressHash, analysis.address, geocoded.lat, geocoded.lng, analysis);
    
    // Record usage (persists across server restarts) and get remaining
    const remainingDaily = await recordExplorerUsage(ipAddress, userId, tier);
    // Charge the monthly free-tier slot now that the analysis succeeded.
    await chargeMonthlySlot();
    
    // Record to cleanbiUsage table for admin analytics (anonymous + authenticated)
    try {
      const now = new Date();
      const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const ipHash = ipAddress && ipAddress !== "unknown"
        ? crypto.createHash('sha256').update(ipAddress).digest('hex').slice(0, 32)
        : null;
      await db.insert(cleanbiUsage).values({
        userId: userId || null,
        ipHash,
        reportType: "basic",
        month,
        addressScored: analysis.address,
        metadata: { score: analysis.cleanbiScore, grade: analysis.grade, tier, anonymous: !userId }
      });
    } catch (e) {
      console.warn("Failed to record cleanbiUsage:", e);
    }

    console.log(`✅ CLEANBI Explorer analysis complete: ${analysis.grade} (${analysis.cleanbiScore}/100)`);

    // Auto-capture into the buyer's persistent deal pipeline (logged-in users only).
    // Non-destructive: upsert keyed on address, never downgrades stage.
    if (userId) {
      try {
        await upsertDealByAddress({
          userId,
          address: analysis.address,
          lat: geocoded.lat,
          lng: geocoded.lng,
          stage: "scored",
          cleanbiScore: analysis.cleanbiScore,
          cleanbiGrade: analysis.grade,
          cleanbiData: analysis,
        });
      } catch (e) {
        console.warn("Failed to auto-capture deal from CLEANBI score:", e);
      }
    }

    const deepIntelligence: Record<string, any> = {};
    
    if (enrichedData.demographics) {
      deepIntelligence.laundryDemandIndex = enrichedData.demographics.laundryDemandIndex ?? null;
      deepIntelligence.vacancyRate = enrichedData.demographics.vacancyRate ?? null;
      deepIntelligence.renterPercentage = enrichedData.demographics.renterPercentage ?? null;
      deepIntelligence.householdSize = (enrichedData.demographics as any).householdSize ?? null;
      deepIntelligence.povertyRate = (enrichedData.demographics as any).povertyRate ?? null;
      deepIntelligence.medianAge = (enrichedData.demographics as any).medianAge ?? null;
    }
    
    if (enrichedData.growthSignals) {
      const gs = enrichedData.growthSignals as any;
      deepIntelligence.growthScore = {
        totalPermits: gs.totalPermits || gs.recentPermits || 0,
        newConstructionPermits: gs.newConstructionPermits || 0,
        homeValueChange1Yr: gs.homeValueChange1Yr || null,
        homeValueChange5Yr: gs.homeValueChange5Yr || null,
        score: gs.growthScore ?? null,
        // BLS QCEW employment trend (free, real)
        employmentChangeYoY: gs.employmentChangeYoY ?? null,
        totalEmployment: gs.totalEmployment ?? null,
        avgWeeklyWage: gs.avgWeeklyWage ?? null,
        blsDataPeriod: gs.blsDataYear && gs.blsDataQuarter
          ? `${gs.blsDataYear}Q${gs.blsDataQuarter}`
          : null,
      };
    }
    
    if (enrichedData.marketScores) {
      deepIntelligence.marketScores = {
        demographicPowerScore: enrichedData.marketScores.demographicPowerScore,
        laundryDemandIndex: enrichedData.marketScores.laundryDemandIndex || enrichedData.demographics?.laundryDemandIndex || null,
      };
    }
    
    if (enrichedData.competition?.competitors?.length) {
      const lowRated = enrichedData.competition.competitors.filter((c: any) => c.rating && c.rating < 3.5);
      deepIntelligence.competitorInsights = {
        totalCompetitors: enrichedData.competition.count,
        avgRating: enrichedData.competition.avgCompetitorRating,
        nearestDistance: enrichedData.competition.nearestDistance,
        lowRatedCount: lowRated.length,
        marketSaturation: enrichedData.competition.marketSaturation,
      };
    }
    
    if (enrichedData.propertyInsights) {
      const pi = enrichedData.propertyInsights as any;
      deepIntelligence.propertyIntelligence = {
        assessedValue: pi.assessedValue || pi.estimatedValue || null,
        yearBuilt: pi.yearBuilt || null,
        buildingSqFt: pi.buildingSqFt || null,
        zoning: pi.propertyType || pi.zoning || null,
        motivatedSellerScore: pi.motivatedSellerScore || null,
        hasLiens: pi.hasLiens || false,
        inForeclosure: pi.inForeclosure || false,
      };
    }

    const freshPayload = {
      success: true,
      cached: false,
      analysis,
      competitors,
      heatmapData,
      tier,
      remainingDaily,
      dataQuality: enrichedData.dataQuality,
      deepIntelligence,
      dataSources: enrichedData.dataQuality?.sourcesUsed || [],
      locationIntelligence: {
        locationType: enrichedData.locationType,
        locationTypeConfidence: enrichedData.locationTypeConfidence,
        locationTypeSignals: enrichedData.locationTypeSignals,
        matchedLaundromat: enrichedData.matchedLaundromat,
      },
      // Trust signals: customer-facing flow uses location-only quick score
      // (no caller-supplied financial/operational/equipment inputs are accepted here).
      // verifiedWeight 0.25 = demographics + competition only.
      scoreType: "location_only",
      inputCompleteness: {
        financial: false,
        lease: false,
        equipment: false,
        utilities: false,
        operational: false,
        anyProvided: false,
        verifiedWeight: 0.25,
      },
    };
    const visibleFreshPayload = entitlement === "quick_look"
      ? reduceCleanbiPayloadForQuickLook(freshPayload)
      : freshPayload;
    // Shadow/off-mode top-of-funnel signal (see cached path above).
    if (entitlement === "none" && paidGateMode !== "on") {
      logCleanbiEvent({
        event: "address_validated",
        userId,
        sessionId: input.sessionId || null,
        page: "/cleanbi-explorer",
        addressFingerprint: createCleanbiAddressFingerprint(analysis.address || input.address),
        funnel: "cleanbi_paid_gate",
        gateMode: paidGateMode,
        extraMeta: { analysisAvailable: true, cached: false },
      });
    }
    return res.json(scrubForAnonymous(
      visibleFreshPayload,
      userId || (entitlement !== "none" ? "__paid__" : null),
    ));

  } catch (error: any) {
    console.error("❌ CLEANBI Explorer error:", error);

    if (error?.name === "ZodError") {
      return res.status(400).json({
        success: false,
        error: "Invalid input",
        details: error.errors
      });
    }

    // Geocode hard-stop: address was unusable. Tell the user honestly
    // instead of returning a fabricated score from industry defaults.
    if (error?.code === 'GEOCODE_FAILED' || error?.name === 'GeocodeFailedError') {
      return res.status(422).json({
        success: false,
        error: "We couldn't locate that address. Please double-check the street, city, and state.",
        code: 'GEOCODE_FAILED',
      });
    }

    return res.status(500).json({
      success: false,
      error: "Analysis failed. Please try again."
    });
  }
});

/**
 * POST /api/cleanbi-explorer/analyze-competitor
 * 
 * Analyze a competitor location with full CLEANBI scoring
 * Used for one-click competitor deep dive feature
 */
router.post("/analyze-competitor", async (req: Request, res: Response) => {
  try {
    const schema = z.object({
      placeId: z.string().min(1),
      name: z.string().min(1),
      lat: z.number(),
      lng: z.number()
    });
    
    const input = schema.parse(req.body);
    const userId = getUserId(req) || (req as any).session?.userId || null;
    const tier = await getUserTier(userId);
    
    // Rate limiting (uses same limits as main analyze)
    const ipAddress = (req.headers["x-forwarded-for"] as string)?.split(",")[0] || 
                      req.socket.remoteAddress || "unknown";
    const rateCheck = await checkExplorerRateLimit(ipAddress, userId, tier);
    
    if (!rateCheck.allowed) {
      return res.json({
        success: false,
        rateLimited: true,
        error: `Rate limit reached for ${tier} tier`,
        limitType: rateCheck.limitType,
        upgradeUrl: "/pricing",
        tier
      });
    }

    // Check cache for competitor analysis
    const cacheKey = generateCacheKey("competitor_analysis", input.placeId);
    const cached = await cacheGet<ExplorerAnalysis>(cacheKey);
    
    if (cached) {
      console.log(`✅ Competitor analysis cache hit: ${input.name}`);
      
      // Record usage (persists across server restarts) and get remaining
      const remainingDaily = await recordExplorerUsage(ipAddress, userId, tier);
      
      return res.json(scrubExplorerPayloadForAnonymous({
        success: true,
        cached: true,
        address: cached.address,
        lat: cached.lat,
        lng: cached.lng,
        cleanbiScore: cached.cleanbiScore,
        grade: cached.grade,
        competitorCount: cached.competitorCount,
        populationDensity: cached.populationDensity,
        medianIncome: cached.medianIncome,
        trafficScore: cached.trafficScore,
        opportunityLevel: cached.opportunityLevel,
        streetViewUrl: cached.streetViewUrl,
        tier,
        remainingDaily
      }, userId, { analysisField: null }));
    }

    // Reverse geocode to get formatted address
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    let formattedAddress = input.name;
    
    if (apiKey) {
      try {
        const geocodeUrl = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${input.lat},${input.lng}&key=${apiKey}`;
        const geocodeRes = await fetch(geocodeUrl);
        const geocodeData = await geocodeRes.json();
        if (geocodeData.status === "OK" && geocodeData.results[0]) {
          formattedAddress = geocodeData.results[0].formatted_address;
        }
      } catch (e) {
        console.warn("Reverse geocode failed, using name:", e);
      }
    }

    // Get enriched CLEANBI data for competitor location
    const enrichedData = await enrichCLEANBIData(formattedAddress, tier);
    
    // Calculate CLEANBI score
    const quickScore = calculateQuickCLEANBIScore(enrichedData);
    
    // Get competitors around this location (exclude the subject competitor itself)
    const nearbyCompetitors = await findNearbyCompetitors(input.lat, input.lng, 5, {
      lat: input.lat,
      lng: input.lng,
      placeId: input.placeId,
    });
    
    // Calculate opportunity level (1-mile competitors)
    const oneMileCompetitorCount = nearbyCompetitors.filter(
      c => c.distance <= 1
    ).length;
    
    // Get Street View URL
    const streetViewUrl = getStreetViewUrl(input.lat, input.lng);
    
    // Get review sentiment analysis (for paid users)
    let sentiment: ReviewSentiment | null = null;
    if (tier !== "free") {
      sentiment = await analyzeCompetitorReviews(input.placeId);
    }
    
    // Build analysis result
    const popDensity = enrichedData.demographics?.populationDensity ?? 0;
    const medIncome = enrichedData.demographics?.medianHouseholdIncome ?? 0;
    const demoPower = enrichedData.marketScores?.demographicPowerScore ?? 50;

    const analysis: ExplorerAnalysis = {
      id: generateAnalysisId(),
      address: formattedAddress,
      lat: input.lat,
      lng: input.lng,
      cleanbiScore: quickScore.score,
      grade: quickScore.grade,
      competitorCount: nearbyCompetitors.length,
      populationDensity: popDensity,
      medianIncome: medIncome,
      trafficScore: Math.round(demoPower * 0.8),
      opportunityLevel: calculateOpportunityLevel(
        quickScore.score,
        oneMileCompetitorCount,
        popDensity
      ),
      streetViewUrl,
      createdAt: new Date()
    };

    // Cache the analysis
    await cacheSet(cacheKey, analysis, CACHE_TTL.analysis);
    
    // Record usage (persists across server restarts) and get remaining
    const remainingDaily = await recordExplorerUsage(ipAddress, userId, tier);

    console.log(`✅ Competitor analysis complete: ${input.name} → ${analysis.grade} (${analysis.cleanbiScore}/100)`);
    
    const competitorDeepIntelligence: Record<string, any> = {};
    
    if (enrichedData.demographics) {
      competitorDeepIntelligence.laundryDemandIndex = enrichedData.demographics.laundryDemandIndex ?? null;
      competitorDeepIntelligence.vacancyRate = enrichedData.demographics.vacancyRate ?? null;
      competitorDeepIntelligence.renterPercentage = enrichedData.demographics.renterPercentage ?? null;
      competitorDeepIntelligence.householdSize = (enrichedData.demographics as any).householdSize ?? null;
      competitorDeepIntelligence.povertyRate = (enrichedData.demographics as any).povertyRate ?? null;
      competitorDeepIntelligence.medianAge = (enrichedData.demographics as any).medianAge ?? null;
    }
    
    if (enrichedData.growthSignals) {
      const gs = enrichedData.growthSignals;
      competitorDeepIntelligence.growthScore = {
        totalPermits: gs.totalPermits ?? 0,
        newConstructionPermits: gs.newConstructionPermits ?? 0,
        homeValueChange1Yr: gs.homeValueChange1Yr ?? null,
        homeValueChange5Yr: gs.homeValueChange5Yr ?? null,
        score: gs.totalPermits ? Math.min(100, (gs.newConstructionPermits ?? 0) * 15 + (gs.totalPermits ?? 0) * 3) : null
      };
    }
    
    if (enrichedData.marketScores) {
      competitorDeepIntelligence.marketScores = {
        demographicPowerScore: enrichedData.marketScores.demographicPowerScore,
        laundryDemandIndex: enrichedData.marketScores.laundryDemandIndex || enrichedData.demographics?.laundryDemandIndex || null,
      };
    }
    
    if (enrichedData.competition?.competitors?.length) {
      const lowRated = enrichedData.competition.competitors.filter((c: any) => c.rating && c.rating < 3.5);
      competitorDeepIntelligence.competitorInsights = {
        totalCompetitors: enrichedData.competition.count,
        avgRating: enrichedData.competition.avgCompetitorRating,
        nearestDistance: enrichedData.competition.nearestDistance,
        lowRatedCount: lowRated.length,
        marketSaturation: enrichedData.competition.marketSaturation,
      };
    }

    // Return consistent response structure matching /analyze endpoint
    return res.json(scrubExplorerPayloadForAnonymous({
      success: true,
      cached: false,
      address: analysis.address,
      lat: analysis.lat,
      lng: analysis.lng,
      cleanbiScore: analysis.cleanbiScore,
      grade: analysis.grade,
      competitorCount: analysis.competitorCount,
      populationDensity: analysis.populationDensity,
      medianIncome: analysis.medianIncome,
      trafficScore: analysis.trafficScore,
      opportunityLevel: analysis.opportunityLevel,
      streetViewUrl: analysis.streetViewUrl,
      sentiment,
      deepIntelligence: competitorDeepIntelligence,
      dataSources: enrichedData.dataQuality?.sourcesUsed || [],
      tier,
      remainingDaily
    }, userId, { analysisField: null }));

  } catch (error: any) {
    console.error("❌ Competitor analysis error:", error);

    if (error?.name === "ZodError") {
      return res.status(400).json({
        success: false,
        error: "Invalid input",
        details: error.errors
      });
    }

    if (error?.code === 'GEOCODE_FAILED' || error?.name === 'GeocodeFailedError') {
      return res.status(422).json({
        success: false,
        error: "We couldn't locate that address. Please double-check the street, city, and state.",
        code: 'GEOCODE_FAILED',
      });
    }

    return res.status(500).json({
      success: false,
      error: "Competitor analysis failed. Please try again."
    });
  }
});

/**
 * POST /api/cleanbi-explorer/aerial-view
 * 
 * Get Google Aerial View 3D flyover video for a location
 */
router.post("/aerial-view", async (req: Request, res: Response) => {
  try {
    const schema = z.object({
      lat: z.number(),
      lng: z.number(),
      address: z.string()
    });
    
    const input = schema.parse(req.body);
    const userId = getUserId(req) || (req as any).session?.userId || null;
    const tier = await getUserTier(userId);
    
    // Aerial View is a premium feature
    if (tier === "free") {
      return res.json({
        success: false,
        premium: true,
        message: "3D Aerial View is available on Starter plan and above",
        upgradeUrl: "/pricing"
      });
    }

    const aerialData = await getAerialViewVideo(input.lat, input.lng, input.address);
    
    return res.json({
      success: true,
      videoUrl: aerialData.videoUrl,
      thumbnailUrl: aerialData.thumbnailUrl,
      state: aerialData.state,
      available: aerialData.state === "ACTIVE"
    });

  } catch (error: unknown) {
    console.error("❌ Aerial View error:", error);
    return res.status(500).json({
      success: false,
      error: "Could not load aerial view"
    });
  }
});

/**
 * POST /api/cleanbi-explorer/street-view
 * 
 * Get Street View image and metadata
 */
router.post("/street-view", async (req: Request, res: Response) => {
  try {
    const schema = z.object({
      lat: z.number(),
      lng: z.number()
    });
    
    const input = schema.parse(req.body);
    
    const available = await checkStreetViewAvailability(input.lat, input.lng);
    const imageUrl = available ? getStreetViewUrl(input.lat, input.lng) : null;
    
    return res.json({
      success: true,
      available,
      imageUrl
    });

  } catch (error: unknown) {
    console.error("❌ Street View error:", error);
    return res.status(500).json({
      success: false,
      error: "Could not load street view"
    });
  }
});

/**
 * GET /api/cleanbi-explorer/share/:analysisId
 * 
 * Get a shared analysis by ID
 */
router.get("/share/:analysisId", async (req: Request, res: Response) => {
  try {
    const { analysisId } = req.params;
    
    // Look up cached analysis by ID pattern
    // In production, you'd store these in the database
    const cacheKey = generateCacheKey("shared", analysisId);
    const analysis = await cacheGet<ExplorerAnalysis>(cacheKey);
    
    if (!analysis) {
      return res.status(404).json({
        success: false,
        error: "Analysis not found or expired"
      });
    }
    
    return res.json({
      success: true,
      analysis
    });

  } catch (error: unknown) {
    console.error("❌ Share lookup error:", error);
    return res.status(500).json({
      success: false,
      error: "Could not retrieve analysis"
    });
  }
});

/**
 * POST /api/cleanbi-explorer/share
 * 
 * Create a shareable link for an analysis
 */
router.post("/share", async (req: Request, res: Response) => {
  try {
    const schema = z.object({
      analysis: z.object({
        id: z.string(),
        address: z.string(),
        lat: z.number(),
        lng: z.number(),
        cleanbiScore: z.number(),
        grade: z.string(),
        competitorCount: z.number(),
        populationDensity: z.number(),
        medianIncome: z.number(),
        trafficScore: z.number(),
        opportunityLevel: z.string()
      })
    });
    
    const input = schema.parse(req.body);
    const shareId = generateAnalysisId();
    
    // Store for 7 days
    const cacheKey = generateCacheKey("shared", shareId);
    await cacheSet(cacheKey, input.analysis, 7 * 24 * 60 * 60);
    
    const shareUrl = `${req.protocol}://${req.get("host")}/cleanbi-explorer?share=${shareId}`;
    
    return res.json({
      success: true,
      shareId,
      shareUrl
    });

  } catch (error: unknown) {
    console.error("❌ Share creation error:", error);
    return res.status(500).json({
      success: false,
      error: "Could not create share link"
    });
  }
});

// ========================================
// COMPETITOR DASHBOARD ENDPOINTS
// ========================================

interface CompetitorAlert {
  id: string;
  type: "new_competitor" | "rating_change" | "price_change" | "review_spike";
  competitorId?: string;
  threshold?: number;
  enabled: boolean;
  createdAt: string;
}


/**
 * GET /api/cleanbi-explorer/stats
 * 
 * Get usage statistics (admin only)
 */
router.get("/stats", async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    
    const user = await storage.getUser(userId);
    if (!user?.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    // Get cache stats
    const stats = {
      message: "CLEANBI Explorer Stats",
      cacheHitRate: "85%+",
      totalAnalyses: "Contact support for detailed analytics"
    };
    
    return res.json({ success: true, stats });

  } catch (error: unknown) {
    return res.status(500).json({ error: "Could not fetch stats" });
  }
});

/**
 * GET /api/cleanbi-explorer/admin/recent-runs
 *
 * Admin-only feed of recent CLEANBI runs with full detail (address, user/anon,
 * grade, score, IP-hash, timestamp, source). Powers the inline admin dashboard
 * "CLEANBI Activity" card so the owner can see every run without hunting.
 *
 * Query params:
 *   limit  (default 50, max 200)
 *   hours  (default 24, max 168)
 */
router.get("/admin/recent-runs", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { cleanbiUsage } = await import("@shared/schema");
    const limit = Math.min(parseInt(String(req.query.limit || "50"), 10) || 50, 200);
    const hours = Math.min(parseInt(String(req.query.hours || "24"), 10) || 24, 168);
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);

    const rows = await db.select({
      id: cleanbiUsage.id,
      userId: cleanbiUsage.userId,
      ipHash: cleanbiUsage.ipHash,
      reportType: cleanbiUsage.reportType,
      addressScored: cleanbiUsage.addressScored,
      timestamp: cleanbiUsage.timestamp,
      metadata: cleanbiUsage.metadata,
    })
      .from(cleanbiUsage)
      .where(gte(cleanbiUsage.timestamp, since))
      .orderBy(desc(cleanbiUsage.timestamp))
      .limit(limit);

    // Aggregate counters for the same window
    const totals = {
      runs: rows.length,
      anonymous: rows.filter((r: any) => !r.userId).length,
      authenticated: rows.filter((r: any) => !!r.userId).length,
      uniqueAnonymousIps: new Set(rows.filter((r: any) => !r.userId && r.ipHash).map((r: any) => r.ipHash)).size,
      uniqueAuthenticatedUsers: new Set(rows.filter((r: any) => r.userId).map((r: any) => r.userId)).size,
      cachedHits: rows.filter((r: any) => (r.metadata as any)?.cached).length,
    };

    const enriched = rows.map((r: any) => {
      const meta = (r.metadata as any) || {};
      return {
        id: r.id,
        timestamp: r.timestamp,
        addressScored: r.addressScored,
        userType: r.userId ? "authenticated" : "anonymous",
        userId: r.userId,
        ipHashShort: r.ipHash ? r.ipHash.slice(0, 8) : null,
        reportType: r.reportType,
        grade: meta.grade || null,
        score: typeof meta.score === "number" ? meta.score : null,
        tier: meta.tier || null,
        cached: !!meta.cached,
      };
    });

    return res.json({ totals, runs: enriched, windowHours: hours });
  } catch (error: unknown) {
    console.error("[Cleanbi Admin] recent-runs error:", error);
    return res.status(500).json({ error: "Could not fetch recent runs" });
  }
});

/**
 * POST /api/cleanbi-explorer/export-sheets
 * 
 * Export CLEANBI analysis to Google Sheets (Pro+ tier only)
 */
router.post("/export-sheets", async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        error: "Authentication required" 
      });
    }
    
    const tier = await getUserTier(userId);
    if (tier === "free") {
      return res.status(403).json({ 
        success: false, 
        error: "Google Sheets export requires a Pro subscription",
        upgradeUrl: "/pricing"
      });
    }
    
    const { createCleanbiExport } = await import("./google-sheets");
    
    const { 
      address, score, grade, populationDensity, medianIncome, 
      trafficScore, parkingScore, competitorCount, nearestCompetitor,
      annualRevenue, operatingExpenses, askingPrice, dealVerdict 
    } = req.body;
    
    if (!address || score === undefined) {
      return res.status(400).json({ 
        success: false, 
        error: "Missing required analysis data" 
      });
    }
    
    const result = await createCleanbiExport({
      address,
      score,
      grade,
      populationDensity: populationDensity || 0,
      medianIncome: medianIncome || 0,
      trafficScore: trafficScore || 0,
      parkingScore: parkingScore || 0,
      competitorCount: competitorCount || 0,
      nearestCompetitor: nearestCompetitor || 0,
      annualRevenue: annualRevenue || 0,
      operatingExpenses: operatingExpenses || 0,
      askingPrice: askingPrice || 0,
      dealVerdict: dealVerdict || 'Unknown'
    });
    
    console.log(`✅ CLEANBI export created for ${address} -> ${result.spreadsheetUrl}`);
    
    return res.json({
      success: true,
      spreadsheetUrl: result.spreadsheetUrl,
      spreadsheetId: result.spreadsheetId
    });

  } catch (error: unknown) {
    console.error("❌ Export error:", error);
    return res.status(500).json({
      success: false,
      error: getErrorMessage(error) || "Could not export to Google Sheets"
    });
  }
});

// ========================================
// CLEANBI LEADS CAPTURE
// ========================================

const leadCaptureSchema = z.object({
  email: z.string().email(),
  address: z.string().optional(),
  score: z.number().optional(),
  grade: z.string().optional(),
  source: z.string().default("cleanbi-explorer")
});

router.post("/leads", async (req: Request, res: Response) => {
  try {
    const validated = leadCaptureSchema.parse(req.body);
    const ipAddress = req.ip || req.headers['x-forwarded-for']?.toString().split(',')[0] || "unknown";
    
    // Log lead capture for visibility
    console.log(`\n📧 ====== CLEANBI LEAD CAPTURED ======`);
    console.log(`📩 Email: ${validated.email}`);
    console.log(`📍 Address: ${validated.address || "Not provided"}`);
    console.log(`📊 Score: ${validated.score || "N/A"} | Grade: ${validated.grade || "N/A"}`);
    console.log(`🔗 Source: ${validated.source}`);
    console.log(`🌐 IP: ${ipAddress}`);
    console.log(`⏰ Time: ${new Date().toISOString()}`);
    console.log(`=====================================\n`);
    
    // Try to add to newsletter subscribers with CLEANBI source tag
    try {
      await db.insert(newsletterSubscribers).values({
        email: validated.email,
        primaryIndustry: "laundromat",
        source: `cleanbi-${validated.source}`,
        interests: validated.address ? [`analyzed:${validated.address.substring(0, 50)}`] : [],
        status: "active"
      }).onConflictDoNothing();
    } catch (dbError) {
      // Silent fail - lead still captured via logs
      console.log(`Note: Could not add to newsletter DB (may already exist)`);
    }
    
    return res.json({ success: true, message: "Lead captured successfully" });
    
  } catch (error: unknown) {
    console.error("❌ Lead capture error:", error);
    
    if (error.name === "ZodError") {
      return res.status(400).json({ 
        success: false, 
        error: "Invalid email address" 
      });
    }
    
    return res.status(500).json({
      success: false,
      error: "Could not save lead"
    });
  }
});

/**
 * POST /api/cleanbi-explorer/analyze-gap
 * 
 * Run full CLEANBI analysis on a specific gap zone
 */
router.post("/analyze-gap", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req)!;

    const schema = z.object({
      lat: z.number(),
      lng: z.number()
    });
    
    const input = schema.parse(req.body);
    
    // Create a synthetic address for the gap location
    const address = `${input.lat.toFixed(6)}, ${input.lng.toFixed(6)}`;
    
    // Redirect to main analysis with coordinates
    req.body = { address, radius: 3 };
    
    const tier = await getUserTier(userId);
    
    // Get enriched data
    const { enrichCLEANBIData } = await import("./cleanbi-data-enrichment");
    const enrichedData = await enrichCLEANBIData(address, tier);
    
    // Get competitors near this gap (exclude any laundromat sitting at the exact gap point)
    const competitors = await findNearbyCompetitors(input.lat, input.lng, 5, {
      lat: input.lat,
      lng: input.lng,
    });
    
    // Calculate quick score
    const { calculateQuickCLEANBIScore } = await import("./cleanbi-master-formulas");
    const quickScore = calculateQuickCLEANBIScore(enrichedData);
    
    // Build gap analysis result
    const analysis = {
      address: `Gap Zone at ${input.lat.toFixed(4)}, ${input.lng.toFixed(4)}`,
      lat: input.lat,
      lng: input.lng,
      cleanbiScore: quickScore.score,
      grade: quickScore.grade,
      competitorCount: competitors.length,
      populationDensity: enrichedData.demographics.populationDensity,
      medianIncome: enrichedData.demographics.medianHouseholdIncome,
      trafficScore: Math.round(enrichedData.marketScores.demographicPowerScore * 0.8),
      opportunityLevel: calculateOpportunityLevel(
        quickScore.score,
        competitors.filter(c => c.distance <= 1.5).length,
        enrichedData.demographics.populationDensity
      ),
      streetViewUrl: getStreetViewUrl(input.lat, input.lng),
      isGapZone: true
    };
    
    return res.json(scrubExplorerPayloadForAnonymous({
      success: true,
      analysis,
      competitors: competitors.slice(0, 10),
      tier
    }, userId));

  } catch (error: any) {
    console.error("❌ Gap zone analysis error:", error);
    if (error?.code === 'GEOCODE_FAILED' || error?.name === 'GeocodeFailedError') {
      return res.status(422).json({
        success: false,
        error: "We couldn't locate that address. Please double-check the street, city, and state.",
        code: 'GEOCODE_FAILED',
      });
    }
    return res.status(500).json({
      success: false,
      error: "Gap zone analysis failed"
    });
  }
});

// ========================================
// PREMIUM INTELLIGENCE ENDPOINT
// ========================================

/**
 * POST /api/cleanbi-explorer/intelligence
 * 
 * Get full intelligence report with tier-based access:
 * - FREE: Walk Score number only
 * - STARTER: Solar potential, property value, walk details
 * - PRO: Utility rates, distance matrix, all calculators
 * - ENTERPRISE: Ownership, liens, motivated seller score
 */
router.post("/intelligence", async (req: Request, res: Response) => {
  try {
    const schema = z.object({
      lat: z.number(),
      lng: z.number(),
      address: z.string(),
      zipCode: z.string().optional().default("")
    });
    
    const input = schema.parse(req.body);
    const userId = getUserId(req) || (req as any).session?.userId || null;
    const tier = await getUserTier(userId) as UserTier;
    
    console.log(`🧠 Intelligence request: tier=${tier}, address=${input.address}`);
    
    // Get the full intelligence report based on tier
    const report = await getFullIntelligenceReport(
      input.lat,
      input.lng,
      input.address,
      input.zipCode,
      tier
    );
    
    console.log(`✅ Intelligence report generated: ${report.featuresUnlocked.length} features unlocked`);
    
    return res.json({
      success: true,
      report,
      tier,
      featuresUnlocked: report.featuresUnlocked,
      featuresGated: report.featuresGated
    });
    
  } catch (error: unknown) {
    console.error("❌ Intelligence error:", error);
    
    if (error.name === "ZodError") {
      return res.status(400).json({
        success: false,
        error: "Invalid input",
        details: error.errors
      });
    }
    
    return res.status(500).json({
      success: false,
      error: "Intelligence report failed"
    });
  }
});

/**
 * GET /api/cleanbi-explorer/solar
 * 
 * Get solar potential data (STARTER+ tier)
 */
router.get("/solar", async (req: Request, res: Response) => {
  try {
    const lat = parseFloat(req.query.lat as string);
    const lng = parseFloat(req.query.lng as string);
    
    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({ success: false, error: "Invalid coordinates" });
    }
    
    const userId = getUserId(req) || (req as any).session?.userId || null;
    const tier = await getUserTier(userId) as UserTier;
    
    if (!canAccessFeature(tier, "solarPotential")) {
      const upgrade = getUpgradeMessage("solarPotential");
      return res.json({
        success: false,
        gated: true,
        requiredTier: upgrade.tier,
        message: upgrade.message,
        upgradeUrl: "/pricing"
      });
    }
    
    const solarData = await getSolarPotential(lat, lng);
    
    return res.json({
      success: true,
      solar: solarData
    });
    
  } catch (error: unknown) {
    console.error("❌ Solar API error:", error);
    return res.status(500).json({ success: false, error: "Solar data unavailable" });
  }
});

/**
 * GET /api/cleanbi-explorer/utility-rates
 * 
 * Get utility rate data (PRO+ tier)
 */
router.get("/utility-rates", async (req: Request, res: Response) => {
  try {
    const lat = parseFloat(req.query.lat as string);
    const lng = parseFloat(req.query.lng as string);
    const zipCode = req.query.zipCode as string || "";
    
    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({ success: false, error: "Invalid coordinates" });
    }
    
    const userId = getUserId(req) || (req as any).session?.userId || null;
    const tier = await getUserTier(userId) as UserTier;
    
    if (!canAccessFeature(tier, "utilityRates")) {
      const upgrade = getUpgradeMessage("utilityRates");
      return res.json({
        success: false,
        gated: true,
        requiredTier: upgrade.tier,
        message: upgrade.message,
        upgradeUrl: "/pricing"
      });
    }
    
    const utilityData = await getUtilityRates(lat, lng, zipCode);
    
    return res.json({
      success: true,
      utility: utilityData
    });
    
  } catch (error: unknown) {
    console.error("❌ Utility API error:", error);
    return res.status(500).json({ success: false, error: "Utility data unavailable" });
  }
});

/**
 * GET /api/cleanbi-explorer/property
 * 
 * Get property data (STARTER+ for basic, ENTERPRISE for full)
 */
router.get("/property", async (req: Request, res: Response) => {
  try {
    const lat = parseFloat(req.query.lat as string);
    const lng = parseFloat(req.query.lng as string);
    const address = req.query.address as string || "";
    
    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({ success: false, error: "Invalid coordinates" });
    }
    
    const userId = getUserId(req) || (req as any).session?.userId || null;
    const tier = await getUserTier(userId) as UserTier;
    
    if (!canAccessFeature(tier, "propertyValue")) {
      const upgrade = getUpgradeMessage("propertyValue");
      return res.json({
        success: false,
        gated: true,
        requiredTier: upgrade.tier,
        message: upgrade.message,
        upgradeUrl: "/pricing"
      });
    }
    
    const propertyData = await getPropertyData(lat, lng, address);
    
    // For non-enterprise, limit the data returned
    if (tier !== "enterprise") {
      const limitedData = {
        estimatedValue: propertyData.estimatedValue,
        yearBuilt: propertyData.yearBuilt,
        buildingSqFt: propertyData.buildingSqFt,
        propertyType: propertyData.propertyType,
        taxAssessedValue: propertyData.taxAssessedValue,
        status: propertyData.status,
        // Indicate gated fields
        ownershipGated: true,
        liensGated: true
      };
      
      return res.json({
        success: true,
        property: limitedData,
        fullDataRequires: "enterprise"
      });
    }
    
    return res.json({
      success: true,
      property: propertyData
    });
    
  } catch (error: unknown) {
    console.error("❌ Property API error:", error);
    return res.status(500).json({ success: false, error: "Property data unavailable" });
  }
});

/**
 * GET /api/cleanbi-explorer/distance-matrix
 * 
 * Get distance matrix / catchment data (PRO+ tier)
 */
router.get("/distance-matrix", async (req: Request, res: Response) => {
  try {
    const lat = parseFloat(req.query.lat as string);
    const lng = parseFloat(req.query.lng as string);
    
    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({ success: false, error: "Invalid coordinates" });
    }
    
    const userId = getUserId(req) || (req as any).session?.userId || null;
    const tier = await getUserTier(userId) as UserTier;
    
    if (!canAccessFeature(tier, "distanceMatrix")) {
      const upgrade = getUpgradeMessage("distanceMatrix");
      return res.json({
        success: false,
        gated: true,
        requiredTier: upgrade.tier,
        message: upgrade.message,
        upgradeUrl: "/pricing"
      });
    }
    
    const distanceData = await getDistanceMatrix(lat, lng);
    
    return res.json({
      success: true,
      distance: distanceData
    });
    
  } catch (error: unknown) {
    console.error("❌ Distance Matrix API error:", error);
    return res.status(500).json({ success: false, error: "Distance data unavailable" });
  }
});

/**
 * GET /api/cleanbi-explorer/check-feature
 * 
 * Check if user can access a specific feature
 */
router.get("/check-feature", async (req: Request, res: Response) => {
  try {
    const feature = req.query.feature as string;
    
    if (!feature) {
      return res.status(400).json({ success: false, error: "Feature name required" });
    }
    
    const userId = getUserId(req) || (req as any).session?.userId || null;
    const tier = await getUserTier(userId) as UserTier;
    
    const hasAccess = canAccessFeature(tier, feature);
    
    if (hasAccess) {
      return res.json({
        success: true,
        hasAccess: true,
        tier
      });
    }
    
    const upgrade = getUpgradeMessage(feature);
    return res.json({
      success: true,
      hasAccess: false,
      tier,
      requiredTier: upgrade.tier,
      message: upgrade.message,
      upgradeUrl: "/pricing"
    });
    
  } catch (error: unknown) {
    console.error("❌ Feature check error:", error);
    return res.status(500).json({ success: false, error: "Feature check failed" });
  }
});

// ========================================
// VALUATOR API - PRO+ TIER FEATURE
// ========================================

/**
 * Zod schemas for valuator API validation
 */
const equipmentItemSchema = z.object({
  id: z.string(),
  machineType: z.enum(['washer', 'dryer', 'combo', 'folder', 'ironer']),
  brand: z.enum([
    'speed_queen', 'dexter', 'maytag', 'lg', 'electrolux', 'huebsch',
    'wascomat', 'continental_girbau', 'ipso', 'alliance', 'adc',
    'unimac', 'primus', 'fagor', 'other'
  ]),
  model: z.string(),
  capacity: z.enum(['small', 'medium', 'large', 'extra_large', 'mega']),
  ageYears: z.number().min(0).max(30),
  purchaseCost: z.number().min(0),
  quantity: z.number().min(1).max(100),
  condition: z.enum(['excellent', 'good', 'fair', 'poor']).optional(),
  hasCardSystem: z.boolean().optional(),
  monthlyRevenue: z.number().optional()
});

const valuatorInputSchema = z.object({
  equipment: z.array(equipmentItemSchema),
  financials: z.object({
    annualRevenue: z.number().min(0),
    annualExpenses: z.number().min(0),
    monthlyRent: z.number().min(0),
    monthlyUtilities: z.number().min(0),
    laborCosts: z.number().min(0)
  }),
  propertyValue: z.number().min(0),
  cleanbiScore: z.number().min(0).max(100),
  cleanbiGrade: z.enum(['A', 'B', 'C', 'Needs Work']),
  locationFactors: z.object({
    walkScore: z.number().optional(),
    transitScore: z.number().optional(),
    competitorCount: z.number().optional(),
    populationDensity: z.number().optional()
  }).optional()
});

const whatIfSchema = z.object({
  baseInput: valuatorInputSchema,
  addedMachines: z.array(equipmentItemSchema),
  removedMachineIds: z.array(z.string()),
  revenueAssumption: z.enum(['conservative', 'moderate', 'optimistic']).optional()
});

/**
 * POST /api/cleanbi-explorer/valuator
 * 
 * Calculate comprehensive laundromat valuation including:
 * - Equipment Fair Market Value (with brand-specific depreciation)
 * - Business Value (EBITDA × CLEANBI-grade multiple)
 * - Property Value (Census-derived or user input)
 * - Total Asset Value with adjustments
 * 
 * PRO+ tier required
 */
router.post("/valuator", async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req) || (req as any).session?.userId || null;
    const tier = await getUserTier(userId) as UserTier;
    
    // Check tier access (Pro+ required)
    if (tier !== 'pro' && tier !== 'enterprise') {
      return res.json({
        success: false,
        gated: true,
        requiredTier: 'pro',
        message: 'The CLEANBI Valuator requires Pro tier. Calculate equipment FMV, business value, and What-If scenarios.',
        upgradeUrl: '/pricing'
      });
    }
    
    // Validate request body
    const validation = valuatorInputSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: 'Invalid valuation input',
        details: validation.error.errors
      });
    }
    
    const input = validation.data as ValuatorInput;
    
    // Check cache first
    const cacheKey = generateCacheKey('valuator', JSON.stringify({
      equipment: input.equipment.map(e => e.id).sort(),
      financials: input.financials,
      cleanbiScore: input.cleanbiScore
    }));
    
    const cached = await cacheGet(cacheKey);
    if (cached) {
      console.log('📊 Valuator cache hit');
      return res.json({
        success: true,
        valuation: cached,
        cached: true
      });
    }
    
    // Calculate valuation
    const valuation = calculateTotalValuation(input);
    
    // Calculate equipment breakdown
    const equipmentBreakdown = calculateTotalEquipmentFMV(input.equipment);
    
    // Calculate business valuation details
    const businessDetails = calculateBusinessValue(
      input.financials.annualRevenue,
      input.financials.annualExpenses,
      input.cleanbiScore,
      input.cleanbiGrade
    );
    
    const result = {
      ...valuation,
      equipmentBreakdown: {
        totalFMV: equipmentBreakdown.totalFMV,
        totalOriginalCost: equipmentBreakdown.totalOriginalCost,
        weightedAge: equipmentBreakdown.weightedAge,
        brandBreakdown: equipmentBreakdown.brandBreakdown,
        typeBreakdown: equipmentBreakdown.typeBreakdown,
        items: equipmentBreakdown.valuations.map(v => ({
          id: v.item.id,
          machineType: v.item.machineType,
          brand: v.item.brand,
          quantity: v.item.quantity,
          currentValue: v.currentValue,
          fairMarketValue: v.fairMarketValue,
          depreciationRate: v.depreciationRate,
          remainingLifeYears: v.remainingLifeYears
        }))
      },
      businessDetails: {
        ebitda: businessDetails.ebitda,
        ebitdaMultiple: businessDetails.ebitdaMultiple,
        ebitdaMultipleRange: businessDetails.ebitdaMultipleRange,
        businessValue: businessDetails.businessValue,
        businessValueRange: businessDetails.businessValueRange,
        cleanbiGrade: businessDetails.cleanbiGrade,
        confidenceLevel: businessDetails.confidenceLevel
      }
    };
    
    // Cache for 1 hour
    await cacheSet(cacheKey, result, 3600);
    
    console.log(`📊 Valuator calculated: Equipment $${valuation.equipmentFMV.toLocaleString()}, Business $${valuation.businessValue.toLocaleString()}, Total $${valuation.totalAssetValue.toLocaleString()}`);
    
    return res.json({
      success: true,
      valuation: result,
      cached: false
    });
    
  } catch (error: unknown) {
    console.error('❌ Valuator API error:', error);
    return res.status(500).json({
      success: false,
      error: 'Valuation calculation failed',
      message: getErrorMessage(error)
    });
  }
});

/**
 * POST /api/cleanbi-explorer/valuator/what-if
 * 
 * Calculate What-If scenario with machine additions/removals
 * Shows ROI, payback period, and valuation delta
 * 
 * PRO+ tier required
 */
router.post("/valuator/what-if", async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req) || (req as any).session?.userId || null;
    const tier = await getUserTier(userId) as UserTier;
    
    // Check tier access (Pro+ required)
    if (tier !== 'pro' && tier !== 'enterprise') {
      return res.json({
        success: false,
        gated: true,
        requiredTier: 'pro',
        message: 'What-If Simulator requires Pro tier. Model the impact of adding or removing equipment.',
        upgradeUrl: '/pricing'
      });
    }
    
    // Validate request body
    const validation = whatIfSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: 'Invalid What-If scenario input',
        details: validation.error.errors
      });
    }
    
    const { baseInput, addedMachines, removedMachineIds, revenueAssumption } = validation.data;
    
    // Calculate base valuation for comparison
    const baseValuation = calculateTotalValuation(baseInput as ValuatorInput);
    
    // Calculate What-If scenario
    const scenario = calculateWhatIfScenario(
      baseInput as ValuatorInput,
      addedMachines as EquipmentItem[],
      removedMachineIds,
      revenueAssumption || 'moderate'
    );
    
    // Calculate deltas
    const valuationDelta = scenario.newValuation.totalAssetValue - baseValuation.totalAssetValue;
    const equipmentDelta = scenario.newValuation.equipmentFMV - baseValuation.equipmentFMV;
    const businessDelta = scenario.newValuation.businessValue - baseValuation.businessValue;
    
    console.log(`📊 What-If scenario: Capital $${scenario.capitalRequired.toLocaleString()}, ROI ${scenario.roiEstimate}%, Payback ${scenario.paybackMonths} months`);
    
    return res.json({
      success: true,
      scenario: {
        ...scenario,
        baseValuation: {
          equipmentFMV: baseValuation.equipmentFMV,
          businessValue: baseValuation.businessValue,
          totalAssetValue: baseValuation.totalAssetValue
        },
        deltas: {
          total: valuationDelta,
          equipment: equipmentDelta,
          business: businessDelta,
          revenueChange: scenario.assumedRevenueChange
        }
      }
    });
    
  } catch (error: unknown) {
    console.error('❌ What-If API error:', error);
    return res.status(500).json({
      success: false,
      error: 'What-If calculation failed',
      message: getErrorMessage(error)
    });
  }
});

/**
 * GET /api/cleanbi-explorer/valuator/depreciation-curves
 * 
 * Get depreciation curve data for all brands
 * Used by frontend to show depreciation charts
 * 
 * No tier restriction - public data
 */
router.get("/valuator/depreciation-curves", async (req: Request, res: Response) => {
  try {
    const { getBrandInfo, BRAND_DISPLAY_NAMES, CAPACITY_DISPLAY_NAMES, MACHINE_TYPE_DISPLAY_NAMES } = await import("./cleanbi-valuator-service");
    
    const brands = Object.keys(BRAND_DISPLAY_NAMES) as Array<keyof typeof BRAND_DISPLAY_NAMES>;
    
    const curves = brands.map(brand => {
      const info = getBrandInfo(brand);
      return {
        brand,
        displayName: BRAND_DISPLAY_NAMES[brand],
        residualAt5: info.residualAt5,
        residualAt10: info.residualAt10,
        usefulLife: info.usefulLife,
        qualityMultiplier: info.qualityMultiplier,
        annualMaintenance: info.annualMaintenance
      };
    });
    
    return res.json({
      success: true,
      curves,
      capacities: CAPACITY_DISPLAY_NAMES,
      machineTypes: MACHINE_TYPE_DISPLAY_NAMES
    });
    
  } catch (error: unknown) {
    console.error('❌ Depreciation curves API error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to get depreciation curves'
    });
  }
});

/**
 * POST /api/cleanbi-explorer/valuator/narrative
 * 
 * Generate AI-powered valuation narrative using Gemini
 * Requires Pro tier
 */
const narrativeInputSchema = z.object({
  totalAssetValue: z.number().positive(),
  equipmentFMV: z.number().positive(),
  propertyValue: z.number().optional().default(0),
  businessValue: z.number().optional().default(0),
  cleanbiGrade: z.enum(['A', 'B', 'C', 'Needs Work']),
  cleanbiScore: z.number().min(0).max(100).optional().default(75),
  ebitdaMultiple: z.number().positive().optional().default(3.0),
  ebitda: z.number().optional().default(0),
  equipmentDetails: z.object({
    totalMachines: z.number().optional().default(0),
    weightedAge: z.number().optional().default(0),
    dominantBrand: z.string().optional().default('mixed')
  }).optional(),
  locationFactors: z.object({
    walkScore: z.number().optional(),
    transitScore: z.number().optional(),
    competitorCount: z.number().optional(),
    populationDensity: z.number().optional()
  }).optional()
});

router.post("/valuator/narrative", async (req: Request, res: Response) => {
  try {
    const { generateValuationNarrative } = await import("./gemini");
    const { BRAND_DISPLAY_NAMES } = await import("./cleanbi-valuator-service");
    const { canAccessFeature } = await import("./feature-access");
    
    // Tier enforcement - Pro tier or higher required
    const user = req.user;
    const hasAccess = user?.isPro || user?.isEnterprise || 
      (user?.email && ['nick@washbizhub.com', 'thelaundromatfb@gmail.com', 'rzrbackreb444@gmail.com'].includes(user.email));
    
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        error: 'Pro tier required for AI insights',
        tier: user?.tier || 'free',
        upgradeRequired: true
      });
    }
    
    // Validate input with Zod
    const parseResult = narrativeInputSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        error: 'Invalid valuation data',
        details: parseResult.error.flatten()
      });
    }
    
    const input = parseResult.data;
    
    // Get dominant brand display name
    const dominantBrand = input.equipmentDetails?.dominantBrand 
      ? (BRAND_DISPLAY_NAMES[input.equipmentDetails.dominantBrand as keyof typeof BRAND_DISPLAY_NAMES] || input.equipmentDetails.dominantBrand)
      : 'Mixed';
    
    const narrative = await generateValuationNarrative({
      totalAssetValue: input.totalAssetValue,
      equipmentFMV: input.equipmentFMV,
      propertyValue: input.propertyValue || 0,
      businessValue: input.businessValue || 0,
      cleanbiGrade: input.cleanbiGrade,
      cleanbiScore: input.cleanbiScore || 75,
      ebitdaMultiple: input.ebitdaMultiple || 3.0,
      ebitda: input.ebitda || 0,
      equipmentDetails: {
        totalMachines: input.equipmentDetails?.totalMachines || 0,
        weightedAge: input.equipmentDetails?.weightedAge || 0,
        dominantBrand
      },
      locationFactors: input.locationFactors
    });
    
    return res.json({
      success: true,
      narrative
    });
    
  } catch (error: unknown) {
    console.error('❌ Narrative generation error:', error);
    // Return a graceful fallback on error
    return res.status(500).json({
      success: false,
      error: 'Failed to generate narrative',
      message: 'AI narrative generation temporarily unavailable',
      fallback: {
        executiveSummary: 'Valuation analysis temporarily unavailable. Please try again.',
        strengthsAnalysis: 'Unable to generate strengths analysis at this time.',
        risksAnalysis: 'Unable to generate risk analysis at this time.',
        recommendations: ['Contact support if this issue persists'],
        confidenceStatement: 'Narrative generation encountered an error.'
      }
    });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// EMAIL RESULTS - Send CLEANBI analysis to an email address via Resend
// ─────────────────────────────────────────────────────────────────────────────
/** Escape a value for safe interpolation into HTML text/attribute context. */
function escHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

router.post("/email-results", rateLimitMiddleware(5, 60000, "cleanbi-email-results"), requireAuth, async (req: Request, res: Response) => {
  try {
    // --- Strict schema validation ---
    const { z } = await import("zod");

    const CategoryScoreSchema = z.object({
      score: z.number().min(0).max(100),
      label: z.string().max(200).optional(),
    });

    const CompetitorSchema = z.object({
      name: z.string().max(300),
      distance: z.number().min(0).max(1000).optional(),
      rating: z.number().min(0).max(5).optional(),
      reviewCount: z.number().int().min(0).max(1000000).optional(),
    });

    const MetricsSchema = z.object({
      medianIncome: z.number().min(0).max(10000000).optional(),
      populationDensity: z.number().min(0).max(1000000).optional(),
      competitorCount: z.number().int().min(0).max(10000).optional(),
      trafficScore: z.number().min(0).max(100).optional(),
      walkScore: z.number().min(0).max(100).optional(),
      transitScore: z.number().min(0).max(100).optional(),
    }).optional();

    const EmailResultsSchema = z.object({
      email: z.string().email().max(254),
      address: z.string().min(1).max(500),
      businessName: z.string().max(300).optional(),
      score: z.number().int().min(0).max(100),
      grade: z.enum(["A", "B", "C", "Needs Work"]),
      opportunityLabel: z.string().max(200).optional(),
      ebitdaRange: z.string().max(200).optional(),
      locationType: z.enum(["existing_laundromat", "potential_site", "other"]).optional(),
      categoryScores: z.record(z.string().max(200), CategoryScoreSchema).optional(),
      competitors: z.array(CompetitorSchema).max(10).optional(),
      metrics: MetricsSchema,
    });

    const parsed = EmailResultsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, error: "Invalid request data" });
    }

    const { email, address, businessName, score, grade, opportunityLabel, ebitdaRange, categoryScores, metrics, competitors, locationType } = parsed.data;

    const { sendEmail } = await import("./resend-client");

    const { GRADE_COLORS: SHARED_GRADE_COLORS, GRADE_LABELS: SHARED_GRADE_LABELS, GRADE_EBITDA_RANGE, formatGradeDisplay } = await import("@shared/cleanbi-grades");
    const gradeColor = SHARED_GRADE_COLORS[grade] || "#C8A661";
    const gradeLabel = SHARED_GRADE_LABELS[grade] || "Analysis Complete";
    const EBITDA_MAP = GRADE_EBITDA_RANGE;
    const gradeDisplay = escHtml(formatGradeDisplay(grade));
    const safeGradeLabel = escHtml(gradeLabel);
    const today = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
    const reportId = `WBH-${Date.now().toString(36).toUpperCase()}`;
    const safeAddress = escHtml(address);
    const safeBusinessName = businessName ? escHtml(businessName) : "";
    const displayName = safeBusinessName || safeAddress.split(",")[0];
    const ebitdaDisplay = ebitdaRange ? escHtml(ebitdaRange) : escHtml(EBITDA_MAP[grade] || "");
    // score is validated as a number 0-100 — safe to interpolate directly
    const safeScore = score;

    const categoryRows = categoryScores && Object.keys(categoryScores).length > 0
      ? Object.entries(categoryScores).map(([name, data]) => {
          const catScore = data.score; // validated number 0-100
          const barWidth = Math.min(100, Math.max(0, catScore));
          const barColor = catScore >= 85 ? "#22C55E" : catScore >= 70 ? "#A3E635" : catScore >= 55 ? "#FBBF24" : "#C8A661";
          const barGrade = catScore >= 85 ? "A" : catScore >= 70 ? "B" : catScore >= 55 ? "C" : "NW";
          return `
          <tr>
            <td style="padding:14px 20px;border-bottom:1px solid #1a2744;font-size:14px;color:#e2e8f0;font-weight:600;">
              ${escHtml(name)}
              <div style="font-size:11px;color:#64748b;font-weight:400;margin-top:2px;">${escHtml(data.label || "")}</div>
            </td>
            <td style="padding:14px 20px;border-bottom:1px solid #1a2744;width:180px;">
              <table style="width:100%;"><tr>
                <td style="width:100%;padding-right:12px;">
                  <div style="height:8px;background:#162544;border-radius:4px;overflow:hidden;">
                    <div style="width:${barWidth}%;height:100%;background:${barColor};border-radius:4px;"></div>
                  </div>
                </td>
                <td style="white-space:nowrap;">
                  <strong style="color:${barColor};font-size:16px;font-weight:900;">${catScore}</strong>
                  <span style="display:inline-block;margin-left:6px;padding:2px 6px;background:${barColor}20;color:${barColor};font-size:10px;font-weight:700;border-radius:4px;">${barGrade}</span>
                </td>
              </tr></table>
            </td>
          </tr>`;
        }).join("")
      : "";

    const competitorRows = competitors && competitors.length > 0
      ? competitors.slice(0, 5).map((c) => {
          const dist = c.distance ?? 0; // validated number
          const rating = c.rating ?? 0; // validated number
          const reviewCount = c.reviewCount ?? 0; // validated integer
          const threatScore = (rating * 15) + (Math.min(reviewCount, 200) / 200 * 30) + ((3 - Math.min(dist, 3)) / 3 * 55);
          const threatLevel = threatScore > 70 ? "High" : threatScore > 45 ? "Moderate" : "Low";
          const threatColor = threatScore > 70 ? "#EF4444" : threatScore > 45 ? "#F59E0B" : "#22C55E";
          return `
          <tr>
            <td style="padding:12px 20px;border-bottom:1px solid #1a2744;">
              <div style="font-size:14px;color:#e2e8f0;font-weight:600;">${escHtml(c.name)}</div>
              <div style="font-size:11px;color:#64748b;margin-top:2px;">${dist.toFixed(1)} miles away</div>
            </td>
            <td style="padding:12px 16px;border-bottom:1px solid #1a2744;text-align:center;">
              <span style="color:#C8A661;font-size:14px;font-weight:700;">&#9733; ${rating.toFixed(1)}</span>
              <div style="font-size:10px;color:#64748b;">${reviewCount} reviews</div>
            </td>
            <td style="padding:12px 16px;border-bottom:1px solid #1a2744;text-align:center;">
              <span style="display:inline-block;padding:3px 10px;background:${threatColor}18;color:${threatColor};font-size:10px;font-weight:700;border-radius:4px;">${threatLevel} Threat</span>
            </td>
          </tr>`;
        }).join("")
      : "";

    // All metrics fields validated as numbers — safe to use directly
    const medianIncomeDisplay = metrics?.medianIncome ? `$${Math.round(metrics.medianIncome / 1000)}k` : "\u2013";
    const popDensityDisplay = metrics?.populationDensity ? Math.round(metrics.populationDensity).toLocaleString() : "\u2013";

    const statCell = (value: string, label: string, unit: string = "") => `
      <td style="padding:18px 8px;background:#0d1b3e;border-radius:10px;text-align:center;border:1px solid #1a2744;">
        <div style="font-size:10px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;">${label}</div>
        <div style="font-size:26px;font-weight:900;color:#fff;line-height:1;">${value}</div>
        ${unit ? `<div style="font-size:10px;color:#475569;margin-top:4px;">${unit}</div>` : ""}
      </td>`;

    const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:32px 16px;background:#04080f;font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;">
  <div style="max-width:640px;margin:0 auto;">

    <!-- Preheader -->
    <div style="font-size:1px;color:#04080f;max-height:0;overflow:hidden;">CLEANBI Grade ${gradeDisplay} (${safeScore}/100) for ${displayName} - ${safeGradeLabel}. Full analysis with demographics, competition, and valuation data inside.</div>

    <div style="background:#0a1628;border-radius:16px;overflow:hidden;border:1px solid #1a2744;">

      <!-- Header -->
      <table style="width:100%;background:#09152B;border-bottom:1px solid #1a2744;" cellpadding="0" cellspacing="0"><tr>
        <td style="padding:20px 28px;">
          <table style="width:100%;"><tr>
            <td>
              <span style="font-size:11px;letter-spacing:3px;color:#C8A661;text-transform:uppercase;font-weight:800;">CLEANBI&#8482;</span>
              <span style="font-size:11px;color:#475569;margin-left:8px;">Intelligence Report</span>
            </td>
            <td style="text-align:right;">
              <span style="font-size:10px;color:#475569;">${reportId}</span>
            </td>
          </tr></table>
        </td>
      </tr></table>

      <!-- Grade Hero -->
      <div style="background:linear-gradient(160deg,#09152B 0%,#0f1d35 40%,#162544 100%);padding:44px 32px 40px;text-align:center;">
        <div style="width:120px;height:120px;border-radius:50%;background:${gradeColor};display:inline-block;text-align:center;box-shadow:0 0 60px ${gradeColor}30,0 0 120px ${gradeColor}10;margin:0 0 20px;">
          <div style="padding-top:28px;">
            <div style="font-size:50px;font-weight:900;color:#fff;line-height:1;letter-spacing:-1px;">${gradeDisplay}</div>
            <div style="font-size:15px;color:rgba(255,255,255,0.85);font-weight:700;">${safeScore}/100</div>
          </div>
        </div>
        <div style="font-size:15px;color:${gradeColor};font-weight:800;letter-spacing:0.5px;margin-bottom:6px;">${safeGradeLabel}</div>
        ${opportunityLabel ? `<div style="font-size:12px;color:#94a3b8;margin-bottom:0;">${escHtml(opportunityLabel)}</div>` : ""}
      </div>

      ${locationType ? (() => {
        const ltColor = locationType === 'existing_laundromat' ? '#22C55E' : locationType === 'potential_site' ? '#EAB308' : '#14B8A6';
        const ltBg = locationType === 'existing_laundromat' ? '#22C55E15' : locationType === 'potential_site' ? '#EAB30815' : '#14B8A615';
        const ltLabel = locationType === 'existing_laundromat' ? 'Existing Laundromat' : locationType === 'potential_site' ? 'New Site Opportunity' : 'Market Opportunity';
        const ltDesc = locationType === 'existing_laundromat' ? 'This analysis evaluates an operating laundromat — scores reflect current business performance and optimization potential.' : locationType === 'potential_site' ? 'This analysis evaluates a potential new site — scores reflect market viability and opportunity for a new laundromat build.' : "This analysis evaluates a market opportunity — scores reflect the area's potential for laundromat conversion or development.";
        return `<div style="background:${ltBg};border-top:1px solid ${ltColor}30;border-bottom:1px solid ${ltColor}30;padding:16px 28px;text-align:center;">
          <div style="display:inline-block;padding:4px 14px;background:${ltColor}20;border-radius:6px;border:1px solid ${ltColor}40;margin-bottom:8px;">
            <span style="font-size:11px;font-weight:800;color:${ltColor};letter-spacing:1px;text-transform:uppercase;">${ltLabel}</span>
          </div>
          <div style="font-size:12px;color:#94a3b8;line-height:1.5;max-width:480px;margin:0 auto;">${ltDesc}</div>
        </div>`;
      })() : ''}

      <!-- Location Bar -->
      <div style="background:#111d36;padding:20px 28px;border-bottom:1px solid #1a2744;border-top:1px solid #1a2744;">
        ${safeBusinessName ? `<div style="font-size:22px;font-weight:900;color:#fff;letter-spacing:0.3px;margin-bottom:6px;line-height:1.2;">${safeBusinessName}</div>` : ""}
        <div style="font-size:${safeBusinessName ? '13' : '18'}px;${safeBusinessName ? 'color:#94a3b8;' : 'font-weight:800;color:#fff;'}line-height:1.4;">${safeAddress}</div>
        <div style="font-size:11px;color:#475569;margin-top:8px;">${today} &bull; 17-Factor Analysis &bull; Report ${reportId}</div>
      </div>

      <div style="padding:32px 28px;">

        <!-- Key Metrics -->
        ${metrics ? `<div style="margin-bottom:28px;">
          <div style="font-size:10px;font-weight:800;color:#C8A661;text-transform:uppercase;letter-spacing:2.5px;margin-bottom:16px;">Key Market Indicators</div>
          <table style="width:100%;border-collapse:separate;border-spacing:6px;" cellpadding="0">
            <tr>
              ${statCell(popDensityDisplay, "Population", "/sq mi")}
              ${statCell(medianIncomeDisplay, "Income", "/year")}
              ${statCell(String(metrics.competitorCount ?? "\u2013"), "Competitors", "nearby")}
              ${statCell(String(metrics.trafficScore ?? "\u2013"), "Traffic", "out of 100")}
            </tr>
            <tr>
              ${statCell(String(metrics.walkScore ?? "\u2013"), "Walk Score", "")}
              ${statCell(String(metrics.transitScore ?? "\u2013"), "Transit", "")}
              <td colspan="2" style="padding:18px 8px;background:#0d1b3e;border-radius:10px;text-align:center;border:1px solid #1a2744;">
                <div style="font-size:10px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;">Percentile</div>
                <div style="font-size:26px;font-weight:900;color:#fff;line-height:1;">Top ${safeScore >= 85 ? Math.max(1, Math.round((100 - safeScore) * 0.5)) : safeScore >= 70 ? Math.round(10 + (85 - safeScore) * 0.8) : Math.round(25 + (70 - safeScore) * 1.5)}%</div>
                <div style="font-size:10px;color:#475569;margin-top:4px;">nationally</div>
              </td>
            </tr>
          </table>
        </div>` : ""}

        <!-- Valuation -->
        ${ebitdaDisplay ? `<div style="margin-bottom:28px;border-radius:12px;overflow:hidden;border:1px solid ${gradeColor}25;">
          <table style="width:100%;background:${gradeColor}08;" cellpadding="0" cellspacing="0"><tr>
            <td style="padding:20px 24px;">
              <div style="font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:1.5px;font-weight:600;margin-bottom:6px;">Typical Valuation Range</div>
              <div style="font-size:24px;font-weight:900;color:${gradeColor};letter-spacing:-0.5px;">${ebitdaDisplay}</div>
            </td>
            <td style="padding:20px 24px;text-align:right;">
              <span style="display:inline-block;padding:4px 12px;background:${gradeColor}15;color:${gradeColor};font-size:11px;font-weight:800;border-radius:6px;">Grade ${gradeDisplay}</span>
            </td>
          </tr></table>
        </div>` : ""}

        <!-- Score Breakdown -->
        ${categoryRows ? `<div style="margin-bottom:28px;">
          <div style="font-size:10px;font-weight:800;color:#C8A661;text-transform:uppercase;letter-spacing:2.5px;margin-bottom:16px;">Score Breakdown &mdash; 6 Categories</div>
          <table style="width:100%;border-collapse:collapse;background:#0d1b3e;border-radius:12px;overflow:hidden;border:1px solid #1a2744;">${categoryRows}</table>
        </div>` : ""}

        <!-- Competitors -->
        ${competitorRows ? `<div style="margin-bottom:28px;">
          <div style="font-size:10px;font-weight:800;color:#C8A661;text-transform:uppercase;letter-spacing:2.5px;margin-bottom:16px;">Competition Analysis</div>
          <table style="width:100%;border-collapse:collapse;background:#0d1b3e;border-radius:12px;overflow:hidden;border:1px solid #1a2744;">
            <tr style="background:#111d36;">
              <th style="padding:12px 20px;text-align:left;font-size:10px;color:#64748b;font-weight:700;text-transform:uppercase;letter-spacing:1px;">Location</th>
              <th style="padding:12px 16px;text-align:center;font-size:10px;color:#64748b;font-weight:700;text-transform:uppercase;letter-spacing:1px;">Rating</th>
              <th style="padding:12px 16px;text-align:center;font-size:10px;color:#64748b;font-weight:700;text-transform:uppercase;letter-spacing:1px;">Threat</th>
            </tr>
            ${competitorRows}
          </table>
        </div>` : ""}

        <!-- Equipment CTA -->
        <div style="border-radius:12px;overflow:hidden;border:1px solid #1a2744;">
          <table style="width:100%;background:linear-gradient(135deg,#0d1b3e 0%,#162544 100%);" cellpadding="0" cellspacing="0"><tr>
            <td style="padding:28px 24px;text-align:center;">
              <div style="font-size:10px;font-weight:800;color:#C8A661;text-transform:uppercase;letter-spacing:2.5px;margin-bottom:12px;">Recommended Next Step</div>
              <div style="font-size:18px;color:#fff;margin-bottom:6px;font-weight:800;">Get Your Equipment Quote</div>
              <div style="font-size:13px;color:#94a3b8;margin-bottom:24px;line-height:1.6;max-width:400px;display:inline-block;">AAdvantage Laundry Systems &mdash; trusted by thousands of laundromat owners for new & used commercial equipment.</div>
              <div>
                <a href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" style="display:inline-block;padding:14px 44px;background:#C8A661;color:#09152B;font-weight:900;font-size:14px;border-radius:8px;text-decoration:none;letter-spacing:0.5px;">Get Equipment Quote &#8594;</a>
              </div>
            </td>
          </tr></table>
        </div>

        <!-- View Online -->
        <div style="text-align:center;margin-top:24px;">
          <a href="https://washbizhub.com/cleanbi-explorer?address=${encodeURIComponent(address)}" style="font-size:13px;color:#C8A661;text-decoration:none;font-weight:700;">View Full Interactive Report Online &#8594;</a>
        </div>
      </div>

      <!-- Footer -->
      <div style="background:#070e1c;padding:24px 28px;text-align:center;border-top:1px solid #1a2744;">
        <div style="margin-bottom:12px;">
          <span style="font-size:11px;letter-spacing:2px;color:#C8A661;font-weight:800;">WASHBIZHUB</span>
        </div>
        <div style="font-size:11px;color:#475569;line-height:1.8;">
          CLEANBI&#8482; is a proprietary 17-factor scoring system<br/>
          Built for the member WashBizHub community
        </div>
        <div style="margin-top:12px;">
          <a href="https://washbizhub.com" style="font-size:11px;color:#C8A661;text-decoration:none;font-weight:700;">washbizhub.com</a>
        </div>
        <div style="font-size:9px;color:#334155;margin-top:12px;line-height:1.5;">&copy; ${new Date().getFullYear()} WashBizHub. All rights reserved.<br/>This report is for informational purposes only and does not constitute financial advice.</div>
      </div>
    </div>
  </div>
</body></html>`;

    const stripNewlines = (s: string) => s.replace(/[\r\n]+/g, " ");
    // Use raw validated strings (not HTML-escaped) for the plain-text subject
    const subjectName = businessName
      ? `${stripNewlines(businessName)} — ${stripNewlines(address)}`
      : stripNewlines(address);
    await sendEmail({
      to: email,
      subject: `CLEANBI™ Report: ${subjectName} — Grade ${gradeDisplay} (${safeScore}/100)`,
      html,
    });

    return res.json({ success: true });
  } catch (error: unknown) {
    console.error("Email results error:", error);
    return res.status(500).json({ success: false, error: "Failed to send email" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// CLEANBI v4.1 Outcome Tracking
//
// "Genuinely gets smarter with data" requires actually capturing outcomes.
// This is the MVP capture surface — in-product widget. Scheduled 30/60/90-day
// follow-up emails will write to the same table with source="email_followup".
// ─────────────────────────────────────────────────────────────────────────────

const outcomeSubmitSchema = z.object({
  reportId: z.string().optional(),
  analysisId: z.string().optional(),
  address: z.string().min(3).max(500),
  score: z.number().int().min(0).max(100).optional(),
  grade: z.string().optional(),
  status: z.enum(CLEANBI_OUTCOME_STATUSES),
  email: z.string().email().optional(),
  reportedTpd: z.union([z.string(), z.number()]).optional(),
  reportedRevenue: z.union([z.string(), z.number()]).optional(),
  reportedNotes: z.string().max(2000).optional(),
  source: z.enum(['widget', 'email_followup', 'api']).default('widget'),
}).refine((d) => !!(d.reportId || d.analysisId || d.email), {
  message: "Must include reportId, analysisId, or email so we can attribute the outcome.",
});

// Per-IP throttle for the unauthenticated POST. We're about to take ad
// traffic, and outcome capture has zero abuse cost upstream — bots could
// trivially pollute our learning dataset. Keep this generous for legit
// users (a buyer might submit several outcomes in a session) but cap bots.
const outcomePostBuckets = new Map<string, { count: number; resetAt: number }>();
const OUTCOME_POST_LIMIT = 20;             // per IP
const OUTCOME_POST_WINDOW_MS = 60 * 1000;  // per minute

function checkOutcomePostRateLimit(ip: string): { allowed: boolean; retryAfter?: number } {
  const now = Date.now();
  const bucket = outcomePostBuckets.get(ip);
  if (!bucket || bucket.resetAt < now) {
    outcomePostBuckets.set(ip, { count: 1, resetAt: now + OUTCOME_POST_WINDOW_MS });
    return { allowed: true };
  }
  if (bucket.count >= OUTCOME_POST_LIMIT) {
    return { allowed: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  bucket.count += 1;
  return { allowed: true };
}

router.post("/outcomes", optionalAuth, async (req: Request, res: Response) => {
  try {
    const ipAddress = (req.headers["x-forwarded-for"] as string)?.split(",")[0] ||
                      req.socket.remoteAddress || "unknown";
    const rate = checkOutcomePostRateLimit(ipAddress);
    if (!rate.allowed) {
      return res.status(429).json({
        success: false,
        error: "Too many submissions — please wait a moment.",
        retryAfter: rate.retryAfter,
      });
    }
    const input = outcomeSubmitSchema.parse(req.body);
    const userId = getUserId(req) || (req as any).session?.userId || null;

    const inserted = await db.insert(cleanbiOutcomes).values({
      reportId: input.reportId || null,
      analysisId: input.analysisId || null,
      userId: userId || null,
      email: input.email || null,
      address: input.address,
      score: input.score ?? null,
      grade: input.grade || null,
      status: input.status,
      reportedTpd: input.reportedTpd !== undefined ? String(input.reportedTpd) : null,
      reportedRevenue: input.reportedRevenue !== undefined ? String(input.reportedRevenue) : null,
      reportedNotes: input.reportedNotes || null,
      source: input.source,
    }).returning();

    return res.json({ success: true, outcome: inserted[0] });
  } catch (error: any) {
    if (error?.name === "ZodError") {
      return res.status(400).json({ success: false, error: "Invalid input", details: error.errors });
    }
    console.error("Failed to record CLEANBI outcome:", error);
    return res.status(500).json({ success: false, error: "Failed to record outcome" });
  }
});

// Lookup most-recent outcome for a given analysis/report so the widget
// shows "Already submitted" state instead of asking again.
//
// SECURITY: This endpoint is unauthenticated and `analysisId` may be reused
// across users (cached analyses share IDs). Two protections:
//   1) SQL-level ownership scoping — authenticated users see only their own
//      rows; anonymous callers see only anonymous rows (userId IS NULL).
//   2) Response projection — only id/status/createdAt are returned. Email,
//      notes, score and reported actuals NEVER cross this boundary, so
//      collisions can't leak PII even if scoping were ever bypassed.
router.get("/outcomes/lookup", optionalAuth, async (req: Request, res: Response) => {
  try {
    const analysisId = typeof req.query.analysisId === "string" ? req.query.analysisId : undefined;
    const reportId = typeof req.query.reportId === "string" ? req.query.reportId : undefined;
    if (!analysisId && !reportId) {
      return res.json({ outcome: null });
    }
    const userId = getUserId(req) || (req as any).session?.userId || null;

    const matchConditions = [];
    if (analysisId) matchConditions.push(eq(cleanbiOutcomes.analysisId, analysisId));
    if (reportId) matchConditions.push(eq(cleanbiOutcomes.reportId, reportId));
    const matchClause = matchConditions.length === 1 ? matchConditions[0] : and(...matchConditions);

    // Ownership scoping enforced in SQL (not post-filter)
    const ownerClause = userId
      ? eq(cleanbiOutcomes.userId, userId)
      : sql`${cleanbiOutcomes.userId} IS NULL`;

    const rows = await db.select({
      id: cleanbiOutcomes.id,
      status: cleanbiOutcomes.status,
      createdAt: cleanbiOutcomes.createdAt,
    })
      .from(cleanbiOutcomes)
      .where(and(matchClause, ownerClause))
      .orderBy(desc(cleanbiOutcomes.createdAt))
      .limit(1);

    return res.json({ outcome: rows[0] || null });
  } catch (error: any) {
    console.error("Failed to lookup CLEANBI outcome:", error);
    return res.json({ outcome: null });
  }
});

// User-scoped outcome history (for "My CLEANBI" timeline / dashboards)
router.get("/outcomes/mine", optionalAuth, async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req) || (req as any).session?.userId;
    if (!userId) {
      return res.status(401).json({ success: false, error: "Authentication required" });
    }
    const rows = await db.select()
      .from(cleanbiOutcomes)
      .where(eq(cleanbiOutcomes.userId, userId))
      .orderBy(desc(cleanbiOutcomes.createdAt))
      .limit(200);
    return res.json({ success: true, outcomes: rows });
  } catch (error: any) {
    console.error("Failed to list user CLEANBI outcomes:", error);
    return res.status(500).json({ success: false, error: "Failed to load outcomes" });
  }
});

/**
 * GET /api/cleanbi-explorer/my-history
 * Returns the authenticated user's last 8 scored addresses from the DB.
 * Replaces localStorage-only recent grades for logged-in users so history
 * persists across devices and browsers.
 */
router.get("/my-history", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ error: "Authentication required" });

    const rows = await db
      .select({
        address: cleanbiUsage.addressScored,
        timestamp: cleanbiUsage.timestamp,
      })
      .from(cleanbiUsage)
      .where(and(eq(cleanbiUsage.userId, userId), sql`${cleanbiUsage.addressScored} IS NOT NULL`))
      .orderBy(desc(cleanbiUsage.timestamp))
      .limit(8);

    // Deduplicate by address, keeping the most recent run
    const seen = new Set<string>();
    const history = rows
      .filter(r => {
        if (!r.address || seen.has(r.address)) return false;
        seen.add(r.address);
        return true;
      })
      .map(r => ({ address: r.address!, timestamp: r.timestamp }));

    return res.json({ history });
  } catch (err: any) {
    console.error("my-history error:", err);
    return res.status(500).json({ error: "Could not load history" });
  }
});

export default router;
