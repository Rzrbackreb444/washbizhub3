// ========================================
// CLEANBI ENGINE WRAPPER
// Integrates new infrastructure with existing engines
// ========================================

import { fetchBatchedCLEANBIData, type BatchedCLEANBIData } from './cleanbi-batched-pipeline';
import { isTrustedCensusSource } from './census-data-service';
import {
  calculateLocationScoreDetailed,
  calculateConfidence,
  type MetricInputs,
  type DataSources,
  type LocationScoreResult,
} from './shared-cleanbi-metrics';
import { trackCLEANBIUsage, checkCLEANBIQuota, CLEANBI_PRICING_TIERS } from './cleanbi-subscription-manager';

// ========================================
// UNIFIED CLEANBI SCORE CALCULATION
// Uses batched pipeline + shared metrics
// ========================================

export interface CLEANBIScoreRequest {
  address: string;
  userId?: string; // For quota tracking
  userTier?: keyof typeof CLEANBI_PRICING_TIERS; // For quota checking
}

export interface CLEANBIScoreResult {
  score: number; // 0-100
  grade: 'A' | 'B' | 'C' | 'Needs Work';
  confidence: number; // 0-100
  breakdown: {
    location: number;
    competition: number;
    reviews: number;
    footTraffic: number;
    visibility: number;
  };
  /**
   * Trust signal: which inputs to the location subscore were real vs
   * imputed from regional baselines. Surfaces the residual phantom-data
   * risk that the rest of the wave-2 push couldn't fully eliminate at the
   * scoring-formula level.
   */
  locationProvenance: {
    imputedFields: string[];
    verifiedFields: string[];
    /** 0..1 — sum of weights for inputs the caller actually supplied. */
    verifiedRatio: number;
  };
  data: BatchedCLEANBIData;
  usageInfo?: {
    used: number;
    remaining: number;
    limit: number;
  };
}

/**
 * MAIN ENTRY POINT - Replaces old google-cleanbi-engine.ts scoring
 * 
 * Benefits:
 * - 10→1-2 API calls (via batched pipeline)
 * - 85%+ cache hit rate (via caching layer)
 * - Rate limiting (respects free tier quotas)
 * - Quota enforcement (subscription tiers)
 * - Shared metrics (DRY, global baselines)
 */
export async function calculateCLEANBIScore(request: CLEANBIScoreRequest): Promise<CLEANBIScoreResult> {
  // Step 1: Check quota (if user authenticated)
  if (request.userId && request.userTier) {
    const quota = await checkCLEANBIQuota(request.userId, request.userTier);
    
    if (!quota.allowed) {
      throw new Error(`CLEANBI quota exceeded. ${quota.remaining} reports remaining this month. Please upgrade to continue.`);
    }
  }
  
  // Step 2: Fetch batched data (cached, rate-limited, optimized)
  const data = await fetchBatchedCLEANBIData({ address: request.address });

  // Step 3: Calculate scores using shared metrics (with provenance)
  const { scores, locationProvenance } = calculateScoresWithProvenance(data);

  // Step 4: Determine overall score & grade
  const score = calculateOverallScore(scores);
  const grade = getGrade(score);

  // Step 5: Calculate confidence — feed it the per-field imputation count
  // from the location subscore so missing demographic fields drop confidence
  // proportionally instead of being silently masked by baseline fallbacks.
  const confidence = calculateConfidenceFromData(data, locationProvenance.imputedFields.length);
  
  // Step 6: Track usage (if authenticated) with error handling
  if (request.userId) {
    try {
      await trackCLEANBIUsage(request.userId, 'basic');
    } catch (error) {
      console.error('Error tracking CLEANBI usage (table may not exist):', error);
      // Continue execution - don't fail the request if usage tracking fails
    }
  }
  
  // Step 7: Get updated usage info
  let usageInfo;
  if (request.userId && request.userTier) {
    const quota = await checkCLEANBIQuota(request.userId, request.userTier);
    usageInfo = {
      used: quota.limit - quota.remaining,
      remaining: quota.remaining,
      limit: quota.limit
    };
  }
  
  return {
    score,
    grade,
    confidence,
    breakdown: scores,
    locationProvenance: {
      imputedFields: locationProvenance.imputedFields,
      verifiedFields: locationProvenance.verifiedFields,
      verifiedRatio: Math.round(locationProvenance.verifiedRatio * 100) / 100,
    },
    data,
    usageInfo
  };
}

// ========================================
// SCORE CALCULATION LOGIC
// ========================================

function calculateScoresWithProvenance(data: BatchedCLEANBIData): {
  scores: {
    location: number;
    competition: number;
    reviews: number;
    footTraffic: number;
    visibility: number;
  };
  locationProvenance: LocationScoreResult;
} {
  // Location Score (using shared metrics with provenance tracking).
  //
  // Trust gate: only treat demographics as real when `_source` is one of the
  // trusted provenance values. The truth set is defined ONCE in
  // `census-data-service.ts` (`TRUSTED_CENSUS_SOURCES`) so the whitelist can
  // never drift out of sync with what the helper actually emits — that
  // exact drift was the Phase I.4.1 regression. Anything outside the
  // trusted set ('zip_estimate', 'fallback', 'international_country', or a
  // missing `_source` on pre-Phase-I.4 cached payloads) falls into
  // `imputedFields` and triggers the 0.95^n confidence penalty instead of
  // laundering baseline guesses as real Census data.
  const isCensusReal = isTrustedCensusSource(data.demographics?._source);
  const locationInputs: MetricInputs = {
    popDensity: isCensusReal ? data.demographics?.popDensity : undefined,
    medianIncome: isCensusReal ? data.demographics?.medianIncome : undefined,
    renterPct: isCensusReal ? data.demographics?.renterPercentage : undefined,
    competitionCount: data.competition?.count,
  };
  const locationProvenance = calculateLocationScoreDetailed(locationInputs);

  // Competition Score (inverse of count)
  const competitionCount = data.competition?.count || 0;
  const competition = Math.max(0, 100 - (competitionCount * 5)); // -5 points per competitor

  // Reviews Score
  const rating = data.placeDetails?.rating || 0;
  const reviews = (rating / 5) * 100;

  // Foot Traffic Score (estimate from user ratings total)
  const ratingsTotal = data.placeDetails?.userRatingsTotal || 0;
  const footTraffic = Math.min(100, (ratingsTotal / 100) * 100);

  // Visibility Score (has photos, website, phone)
  let visibility = 0;
  if (data.placeDetails?.photos && data.placeDetails.photos.length > 0) visibility += 40;
  if (data.placeDetails?.website) visibility += 30;
  if (data.placeDetails?.phoneNumber) visibility += 30;

  return {
    scores: {
      location: Math.round(locationProvenance.score),
      competition: Math.round(competition),
      reviews: Math.round(reviews),
      footTraffic: Math.round(footTraffic),
      visibility: Math.round(visibility),
    },
    locationProvenance,
  };
}

function calculateOverallScore(scores: {
  location: number;
  competition: number;
  reviews: number;
  footTraffic: number;
  visibility: number;
}): number {
  // Weighted average
  const weighted = 
    scores.location * 0.25 +
    scores.competition * 0.20 +
    scores.reviews * 0.20 +
    scores.footTraffic * 0.20 +
    scores.visibility * 0.15;
  
  return Math.round(weighted);
}

function getGrade(score: number): 'A' | 'B' | 'C' | 'Needs Work' {
  if (score >= 80) return 'A';
  if (score >= 65) return 'B';
  if (score >= 50) return 'C';
  return 'Needs Work';
}

function calculateConfidenceFromData(
  data: BatchedCLEANBIData,
  locationImputedFieldCount: number = 0,
): number {
  // Match the wrapper's trust gate via the same `isTrustedCensusSource()`
  // helper used in `calculateScoresWithProvenance` — only credit `censusData`
  // when the demographics payload came from a trusted provenance. Otherwise
  // we'd double-credit zip_estimate / fallback / international_country /
  // pre-Phase-I.4 cached payloads that the location scorer is already
  // correctly treating as imputed.
  const isCensusReal = isTrustedCensusSource(data.demographics?._source);

  const sources: DataSources = {
    censusData: isCensusReal,
    mapboxData: !!data.geocode,
  };

  let imputationCount = 0;
  if (!data.placeDetails) imputationCount++;
  if (!data.competition) imputationCount++;
  // Demographics counts as imputed both when fully missing AND when the
  // payload exists but is from an untrusted source.
  if (!isCensusReal) imputationCount++;
  // Per-field imputation inside the location subscore (popDensity, medianIncome,
  // renterPct, competitionCount, visibilityScore that fell back to baselines).
  imputationCount += locationImputedFieldCount;

  return calculateConfidence(sources, imputationCount);
}

// ========================================
// BATCH PROCESSING FOR BULK REPORTS
// ========================================

export async function calculateBulkCLEANBIScores(
  addresses: string[],
  userId?: string,
  userTier?: keyof typeof CLEANBI_PRICING_TIERS
): Promise<Map<string, CLEANBIScoreResult>> {
  // Check quota for bulk operation
  if (userId && userTier) {
    const quota = await checkCLEANBIQuota(userId, userTier);
    
    if (quota.remaining < addresses.length) {
      throw new Error(`Insufficient quota. Need ${addresses.length} reports but only ${quota.remaining} remaining.`);
    }
  }
  
  // Process in parallel with batching
  const results = new Map<string, CLEANBIScoreResult>();
  
  for (const address of addresses) {
    try {
      const result = await calculateCLEANBIScore({ address, userId, userTier });
      results.set(address, result);
    } catch (error) {
      console.error(`Error scoring ${address}:`, error);
    }
  }
  
  return results;
}
