/**
 * CLEANBI Unified Data Enrichment Pipeline
 * 
 * Orchestrates data collection from multiple sources:
 * - Google Maps/Places API (geocoding, competition, reviews)
 * - US Census Bureau (demographics, income, renter %)
 * - Census-Derived Property Intelligence (values, permits, market trends)
 * 
 * Implements tiered access control:
 * - FREE: Google + basic Census
 * - $49 Starter: + full Census + property intelligence
 * - $149 Pro: + full property intelligence + historical trends
 * - $149 Business: + premium insights + API access
 * 
 * Handles fallbacks gracefully when APIs are unavailable
 */

import { enrichWithCensusData, CensusData, getMarketScoreFromCensus, calculateLaundryDemandIndex } from './census-data-service';
import { enrichWithAttomData, AttomEnrichmentResult, calculateGrowthScore, getPropertyInsights } from './property-intelligence-service';
import { getEmploymentData, employmentTrendToScore } from './bls-employment-service';
import { getStateCountyFromZip } from './census-data-service';
import { classifyLaundromatPlace } from './lib/laundromat-classifier';

export type SubscriptionTier = 'free' | 'starter' | 'pro' | 'enterprise';

export interface EnrichedCLEANBIData {
  address: string;
  formattedAddress: string;
  coordinates: { lat: number; lng: number } | null;
  addressType: 'business' | 'residential' | 'unknown';

  locationType: 'existing_laundromat' | 'potential_site' | 'other_business';
  locationTypeConfidence: number;
  locationTypeSignals: string[];
  matchedLaundromat: { id: string; name: string; address: string } | null;

  demographics: {
    population: number;
    populationDensity: number;
    medianHouseholdIncome: number;
    renterPercentage: number;
    housingUnits: number;
    vacancyRate: number;
    medianAge: number;
    povertyRate: number;
    laundryDemandIndex: number;
    dataSource: 'census_api' | 'zip_estimate' | 'fallback';
    dataConfidence: number;
  };

  competition: {
    count: number;
    nearestDistance: number;
    avgCompetitorRating: number;
    marketSaturation: 'low' | 'moderate' | 'high' | 'saturated';
    competitors: Array<{
      name: string;
      distance: number;
      rating: number;
      reviewCount: number;
    }>;
  };

  placeDetails: {
    name: string | null;
    rating: number;
    reviewCount: number;
    priceLevel: number | null;
    businessStatus: string | null;
    types: string[];
    website: string | null;
    phoneNumber: string | null;
    openingHours: string[] | null;
  } | null;

  property: {
    assessedValue: number;
    marketValue: number;
    yearBuilt: number;
    buildingSqFt: number;
    propertyType: string;
    taxAmount: number;
    dataSource: 'attom_api' | 'estimate' | 'fallback';
    dataConfidence: number;
  } | null;

  growthSignals: {
    recentPermits: number;
    newConstructionPermits: number;
    homeValueChange1Yr: number;
    homeValueChange5Yr: number;
    inventoryLevel: 'low' | 'balanced' | 'high';
    growthScore: number;
    // BLS QCEW (free, real employment data) — adds confidence to growth scoring
    employmentChangeYoY?: number | null;
    totalEmployment?: number | null;
    avgWeeklyWage?: number | null;
    blsDataYear?: number | null;
    blsDataQuarter?: number | null;
  } | null;

  marketScores: {
    renterScore: number;
    incomeScore: number;
    densityScore: number;
    demographicPowerScore: number;
    competitionScore: number;
  };

  dataQuality: {
    overallConfidence: number;
    sourcesUsed: string[];
    fallbacksApplied: string[];
    tierUnlockedFeatures: string[];
  };

  insights: string[];
}

export interface EnrichmentOptions {
  tier: SubscriptionTier;
  includeCompetitors?: boolean;
  includeProperty?: boolean;
  includeGrowth?: boolean;
  maxCompetitorRadius?: number;
}

const TIER_FEATURES: Record<SubscriptionTier, {
  includeFullCensus: boolean;
  includeProperty: boolean;
  includeGrowth: boolean;
  includeCompetitorDetails: boolean;
  includeInsights: boolean;
  maxCompetitors: number;
}> = {
  free: {
    includeFullCensus: false,
    includeProperty: false,
    includeGrowth: false,
    includeCompetitorDetails: false,
    includeInsights: false,
    maxCompetitors: 3
  },
  starter: {
    includeFullCensus: true,
    includeProperty: true,
    includeGrowth: false,
    includeCompetitorDetails: true,
    includeInsights: true,
    maxCompetitors: 10
  },
  pro: {
    includeFullCensus: true,
    includeProperty: true,
    includeGrowth: true,
    includeCompetitorDetails: true,
    includeInsights: true,
    maxCompetitors: 20
  },
  enterprise: {
    includeFullCensus: true,
    includeProperty: true,
    includeGrowth: true,
    includeCompetitorDetails: true,
    includeInsights: true,
    maxCompetitors: 50
  }
};

async function geocodeAddress(address: string): Promise<{
  lat: number;
  lng: number;
  formattedAddress: string;
  zipCode: string | null;
  state: string | null;
  placeId: string | null;
  city: string | null;
  country: string | null;
  geocodeTypes: string[];
} | null> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    console.error('GOOGLE_MAPS_API_KEY not configured');
    return null;
  }

  try {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${apiKey}`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== 'OK' || !data.results?.[0]) {
      return null;
    }

    const result = data.results[0];
    const components = result.address_components || [];
    
    let zipCode = null, state = null, city = null, country = null;
    for (const comp of components) {
      if (comp.types.includes('postal_code')) zipCode = comp.long_name;
      if (comp.types.includes('administrative_area_level_1')) state = comp.short_name;
      if (comp.types.includes('locality')) city = comp.long_name;
      if (comp.types.includes('country')) country = comp.short_name;
    }

    return {
      lat: result.geometry.location.lat,
      lng: result.geometry.location.lng,
      formattedAddress: result.formatted_address,
      zipCode,
      state,
      placeId: result.place_id,
      city,
      country,
      geocodeTypes: result.types || []
    };
  } catch (error) {
    console.error('Geocoding error:', error);
    return null;
  }
}

async function fetchNearbyCompetitors(
  lat: number,
  lng: number,
  radius: number = 1609,
  maxResults: number = 10,
  excludeSubject?: { lat: number; lng: number; placeId?: string | null }
): Promise<Array<{
  name: string;
  distance: number;
  rating: number;
  reviewCount: number;
  placeId: string;
}>> {
  const PROXIMITY_MILES = 0.02; // ~32 meters — same building footprint
  const isSubject = (c: { placeId?: string | null }, rawDist: number): boolean => {
    if (!excludeSubject) return false;
    if (excludeSubject.placeId && c.placeId && c.placeId === excludeSubject.placeId) return true;
    return typeof rawDist === 'number' && rawDist < PROXIMITY_MILES;
  };
  // Use the shared classifier so explorer + enrichment paths cannot drift.
  const isLaundromat = classifyLaundromatPlace;
  try {
    const { db } = await import("./db");
    const { laundromatLocations } = await import("@shared/schema");
    const { sql: drizzleSql, and, eq } = await import("drizzle-orm");

    const degRadius = (radius / 1609) / 69;
    const dbCompetitors = await db
      .select()
      .from(laundromatLocations)
      .where(
        and(
          drizzleSql`CAST(${laundromatLocations.latitude} AS float) BETWEEN ${lat - degRadius} AND ${lat + degRadius}`,
          drizzleSql`CAST(${laundromatLocations.longitude} AS float) BETWEEN ${lng - degRadius} AND ${lng + degRadius}`,
          eq(laundromatLocations.status, "active")
        )
      )
      .limit(50);

    if (dbCompetitors.length >= 1) {
      // Re-classify DB rows: pre-v5 historical entries in laundromatLocations
      // can include dry cleaners / carpet cleaners / facility services that
      // were saved by the old permissive filter. We MUST run the current
      // classifier on every DB row before counting it as a competitor —
      // otherwise stale polluted rows would silently inflate saturation.
      const dbFiltered = dbCompetitors
        .map((l: any) => {
          const cLat = parseFloat(l.latitude);
          const cLng = parseFloat(l.longitude);
          const rawDistance = calculateDistance(lat, lng, cLat, cLng);
          // DB rows may not have stored Google's `types` array, so pass
          // an empty array. The classifier still works — strong/weak name
          // keywords or hard/soft rejects make the decision.
          const typesFromDb: string[] = Array.isArray(l.types)
            ? l.types
            : (typeof l.businessType === 'string' ? [l.businessType] : []);
          return {
            name: l.name,
            rawDistance,
            distance: Math.round(rawDistance * 100) / 100,
            rating: parseFloat(l.rating || "0"),
            reviewCount: l.reviewCount || 0,
            placeId: l.externalId || l.id,
            types: typesFromDb,
          };
        })
        .filter((c: any) => !isSubject(c, c.rawDistance))
        .filter((c: any) => isLaundromat(c.name, c.types))
        .sort((a: any, b: any) => a.rawDistance - b.rawDistance)
        .slice(0, maxResults)
        .map((c: any) => ({
          name: c.name,
          distance: c.distance,
          rating: c.rating,
          reviewCount: c.reviewCount,
          placeId: c.placeId,
        }));
      if (dbFiltered.length > 0) {
        return dbFiltered;
      }
      // If DB cache is sparse and everything filtered out (e.g., only the
      // subject was cached or all DB rows were pre-v5 false positives),
      // fall through to live API lookup below.
    }
  } catch (dbErr) {
    console.warn("CLEANBI DB competitor lookup failed, falling back to API:", dbErr);
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) return [];

  try {
    const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=${radius}&type=laundry&key=${apiKey}`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== 'OK' || !data.results) {
      return [];
    }

    const enriched = data.results.map((place: any) => {
      const placeLat = place.geometry?.location?.lat || lat;
      const placeLng = place.geometry?.location?.lng || lng;
      const rawDistance = calculateDistance(lat, lng, placeLat, placeLng);
      return {
        place,
        name: place.name as string,
        rawDistance,
        distance: Math.round(rawDistance * 100) / 100,
        rating: place.rating || 0,
        reviewCount: place.user_ratings_total || 0,
        placeId: place.place_id as string,
        types: (place.types || []) as string[],
      };
    });

    const validLaundromats = enriched.filter(
      (c: any) => !isSubject(c, c.rawDistance) && isLaundromat(c.name, c.types)
    );

    const results = validLaundromats
      .slice(0, maxResults)
      .map((c: any) => ({
        name: c.name,
        distance: c.distance,
        rating: c.rating,
        reviewCount: c.reviewCount,
        placeId: c.placeId,
      }));

    // Cache only verified laundromats — never persist dry cleaners or
    // unrelated businesses into the laundromatLocations table.
    const cacheCandidates = validLaundromats.map((c: any) => c.place);

    setImmediate(async () => {
      try {
        const { db: writeDb } = await import("./db");
        const { laundromatLocations: ll } = await import("@shared/schema");
        const { eq: writeEq } = await import("drizzle-orm");
        for (const place of cacheCandidates) {
          if (!place.place_id || !place.name) continue;
          const exists = await writeDb.select({ id: ll.id }).from(ll).where(writeEq(ll.externalId, place.place_id)).limit(1);
          if (exists.length > 0) continue;
          const pLat = place.geometry?.location?.lat;
          const pLng = place.geometry?.location?.lng;
          if (!pLat || !pLng) continue;
          const slug = place.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+/g, "-").substring(0, 80) + "-" + place.place_id.substring(0, 8);
          const addr = place.vicinity || place.formatted_address || "";
          const addrParts = addr.split(",").map((s: string) => s.trim());
          await writeDb.insert(ll).values({
            name: place.name,
            slug,
            address: addr,
            city: addrParts.length >= 3 ? addrParts[addrParts.length - 2] : addrParts[0] || "",
            state: addrParts[addrParts.length - 1]?.match(/([A-Z]{2})/)?.[1] || "",
            zipCode: "",
            latitude: String(pLat),
            longitude: String(pLng),
            rating: String(place.rating || 0),
            reviewCount: place.user_ratings_total || 0,
            source: "google_places",
            externalId: place.place_id,
            status: "active",
          }).onConflictDoNothing();
        }
      } catch (cacheErr) {
        console.warn("CLEANBI competitor cache-back error:", cacheErr);
      }
    });

    return results;
  } catch (error) {
    console.error('Nearby search error:', error);
    return [];
  }
}

async function fetchPlaceDetails(placeId: string): Promise<{
  name: string;
  rating: number;
  reviewCount: number;
  priceLevel: number | null;
  businessStatus: string | null;
  types: string[];
  website: string | null;
  phoneNumber: string | null;
  openingHours: string[] | null;
} | null> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) return null;

  try {
    const fields = 'name,rating,user_ratings_total,price_level,business_status,types,website,formatted_phone_number,opening_hours';
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=${fields}&key=${apiKey}`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== 'OK' || !data.result) {
      return null;
    }

    const place = data.result;
    return {
      name: place.name || null,
      rating: place.rating || 0,
      reviewCount: place.user_ratings_total || 0,
      priceLevel: place.price_level || null,
      businessStatus: place.business_status || null,
      types: place.types || [],
      website: place.website || null,
      phoneNumber: place.formatted_phone_number || null,
      openingHours: place.opening_hours?.weekday_text || null
    };
  } catch (error) {
    console.error('Place details error:', error);
    return null;
  }
}

function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 3959;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

function determineMarketSaturation(competitorCount: number, populationDensity: number): 'low' | 'moderate' | 'high' | 'saturated' {
  // Saturation based on laundromats per 1000 people in urban core area
  // Industry benchmark: ~1 laundromat per 4,000-6,000 households is healthy
  // With avg 2.5 people per household, that's 1 per 10,000-15,000 people
  
  // Use density-normalized saturation formula from master algorithms
  const householdDensity = populationDensity / 2.5;
  const saturationRatio = (competitorCount * 1000) / Math.max(1, householdDensity);
  
  // Aligned with competition scoring thresholds
  if (saturationRatio <= 2) return 'low';        // Excellent opportunity (score 90-100)
  if (saturationRatio <= 4) return 'moderate';   // Good opportunity (score 80-90)
  if (saturationRatio <= 8) return 'high';       // Competitive (score 60-80)
  return 'saturated';                             // Challenging (score <60)
}

/**
 * INDUSTRY-CALIBRATED COMPETITION SCORING
 * Based on master algorithms: Saturation Score = 100 - normalize((competitors × 1000) / household_density)
 * 
 * Key industry insights:
 * - 87% of laundromat customers live within 1 mile
 * - Healthy market: 1 laundromat per 4,000-6,000 households
 * - Competition should be normalized by population density
 * - Low competitor ratings = opportunity for differentiation
 */
function calculateCompetitionScore(count: number, populationDensity?: number): number {
  // If we have population density, use the master doc saturation formula
  if (populationDensity && populationDensity > 0) {
    // Master doc formula: Saturation Score = 100 - normalize((competitors × 1000) / household_density)
    // Adjusted for population density (assume ~2.5 people per household)
    const householdDensity = populationDensity / 2.5;
    const saturationRatio = (count * 1000) / Math.max(1, householdDensity);
    
    // Normalize: 0 = perfect, higher = more saturated
    // Industry benchmark: ratio of ~2-4 is healthy (1 laundromat per 250-500 HH per sq mi)
    let score: number;
    if (saturationRatio === 0) {
      score = 100; // No competition
    } else if (saturationRatio <= 2) {
      score = 95 - (saturationRatio * 2.5); // Excellent (90-95)
    } else if (saturationRatio <= 4) {
      score = 90 - ((saturationRatio - 2) * 5); // Good (80-90)
    } else if (saturationRatio <= 8) {
      score = 80 - ((saturationRatio - 4) * 5); // Moderate (60-80)
    } else if (saturationRatio <= 15) {
      score = 60 - ((saturationRatio - 8) * 2); // Challenging (46-60)
    } else {
      score = Math.max(30, 46 - ((saturationRatio - 15) * 0.5)); // Saturated (30-46)
    }
    
    return Math.round(Math.max(30, Math.min(100, score)));
  }
  
  // Fallback: count-based scoring when density unavailable
  // Based on 1-mile radius industry expectations
  if (count === 0) return 100;  // Blue ocean
  if (count === 1) return 92;   // Minimal competition
  if (count === 2) return 84;   // Healthy market
  if (count === 3) return 76;   // Competitive
  if (count === 4) return 68;   // Crowded
  if (count === 5) return 62;   
  if (count === 6) return 56;   
  if (count <= 8) return 48;    // Saturated
  if (count <= 10) return 42;   
  return 35; // Very saturated - differentiation required
}

function generateInsights(
  demographics: EnrichedCLEANBIData['demographics'],
  competition: EnrichedCLEANBIData['competition'],
  growthSignals: EnrichedCLEANBIData['growthSignals'] | null,
  property: EnrichedCLEANBIData['property'] | null,
  locationType?: 'existing_laundromat' | 'potential_site' | 'other_business'
): string[] {
  const insights: string[] = [];

  if (demographics.renterPercentage > 60) {
    insights.push(`✅ Strong renter market (${demographics.renterPercentage}% renters) - ideal for laundromat demand`);
  } else if (demographics.renterPercentage < 35) {
    insights.push(`⚠️ Low renter percentage (${demographics.renterPercentage}%) may limit demand`);
  }

  if (demographics.medianHouseholdIncome >= 35000 && demographics.medianHouseholdIncome <= 65000) {
    insights.push(`✅ Ideal income range ($${demographics.medianHouseholdIncome.toLocaleString()}) for laundromat customers`);
  } else if (demographics.medianHouseholdIncome > 85000) {
    insights.push(`💡 Higher income area ($${demographics.medianHouseholdIncome.toLocaleString()}) - consider premium WDF services`);
  }

  if (demographics.laundryDemandIndex > 75) {
    insights.push(`🔥 High laundry demand index (${demographics.laundryDemandIndex}/100)`);
  } else if (demographics.laundryDemandIndex < 40) {
    insights.push(`⚠️ Low laundry demand index (${demographics.laundryDemandIndex}/100)`);
  }

  if (competition.marketSaturation === 'low') {
    insights.push(`✅ Low market saturation - limited competition within 1 mile`);
  } else if (competition.marketSaturation === 'saturated') {
    insights.push(`⚠️ Saturated market - ${competition.count} competitors within 1 mile`);
  }

  if (competition.avgCompetitorRating < 3.5 && competition.count > 0) {
    insights.push(`💡 Competitors have low ratings (${competition.avgCompetitorRating.toFixed(1)}/5) - opportunity to differentiate`);
  }

  if (growthSignals) {
    if (growthSignals.newConstructionPermits > 5) {
      insights.push(`📈 High development activity (${growthSignals.newConstructionPermits} new construction permits) - growing area`);
    }
    if (growthSignals.homeValueChange1Yr > 5) {
      insights.push(`📈 Strong home value appreciation (${growthSignals.homeValueChange1Yr}% YoY) indicates desirable area`);
    }
    if (growthSignals.inventoryLevel === 'low') {
      insights.push(`🔥 Low housing inventory - competitive rental market benefits laundromats`);
    }
  }

  if (property) {
    const buildingAge = new Date().getFullYear() - property.yearBuilt;
    if (buildingAge > 40) {
      insights.push(`⚠️ Building is ${buildingAge} years old - factor in potential infrastructure costs`);
    }
  }

  if (locationType === 'existing_laundromat') {
    if (competition.avgCompetitorRating < 4.0 && competition.avgCompetitorRating > 0) {
      insights.push(`💡 Area average rating is ${competition.avgCompetitorRating.toFixed(1)}★ — invest in cleanliness, modern equipment, and customer experience to stand out`);
    }
    if (demographics.medianHouseholdIncome >= 55000) {
      insights.push(`💡 Income level supports premium WDF (wash-dry-fold) services — consider adding drop-off service at $1.75-2.50/lb`);
    }
    if (competition.count <= 2) {
      insights.push(`✅ Limited competition — focus on operational excellence, loyalty programs, and maintaining your market position`);
    }
    insights.push(`📋 Tip: Use "My Laundromat" dashboard to track revenue, equipment health, and run competitive analysis`);
  } else if (locationType === 'potential_site') {
    if (competition.count === 0) {
      insights.push(`🔥 Zero competitors nearby — this is a prime greenfield opportunity. Validate demand with population and renter data before committing`);
    } else if (competition.count <= 3 && demographics.populationDensity >= 1500) {
      insights.push(`✅ Underserved market with ${competition.count} competitor${competition.count > 1 ? 's' : ''} and strong population density — excellent new-build potential`);
    }
    if (demographics.renterPercentage >= 45) {
      insights.push(`📋 High renter population (${demographics.renterPercentage}%) drives laundromat demand — consider offering pickup/delivery to capture more market share`);
    }
    insights.push(`📋 Next steps: Check local zoning (C-2/commercial), review utility infrastructure, and get equipment quotes from AAdvantage`);
  } else if (locationType === 'other_business') {
    insights.push(`📋 This location currently operates as a different business type — analysis shows laundromat viability if converted`);
    if (competition.marketSaturation === 'low') {
      insights.push(`💡 Low market saturation suggests strong demand for a laundromat in this area — conversion could be viable`);
    }
  }

  return insights;
}

async function detectLocationType(
  lat: number | null,
  lng: number | null,
  placeDetails: { types: string[]; name: string | null; businessStatus: string | null } | null,
  geocodeTypes: string[]
): Promise<{
  locationType: 'existing_laundromat' | 'potential_site' | 'other_business';
  locationTypeConfidence: number;
  locationTypeSignals: string[];
  matchedLaundromat: { id: string; name: string; address: string } | null;
}> {
  const signals: string[] = [];
  let matchedLaundromat: { id: string; name: string; address: string } | null = null;
  let isLaundromat = false;
  let isOtherBusiness = false;
  let confidence = 50;

  if (lat && lng) {
    try {
      const { db: dbInstance } = await import('./db');
      const { laundromatLocations } = await import('@shared/schema');
      const { sql } = await import('drizzle-orm');
      const nearby = await dbInstance.select({
        id: laundromatLocations.id,
        name: laundromatLocations.name,
        address: laundromatLocations.address,
        latitude: laundromatLocations.latitude,
        longitude: laundromatLocations.longitude,
      })
      .from(laundromatLocations)
      .where(sql`
        ABS(CAST(${laundromatLocations.latitude} AS DOUBLE PRECISION) - ${lat}) < 0.0005
        AND ABS(CAST(${laundromatLocations.longitude} AS DOUBLE PRECISION) - ${lng}) < 0.0005
        AND ${laundromatLocations.status} = 'active'
      `)
      .limit(5);

      if (nearby.length > 0) {
        const withDist = nearby.map(r => {
          const dLat = (Number(r.latitude) - lat) * 111320;
          const dLng = (Number(r.longitude) - lng) * 111320 * Math.cos(lat * Math.PI / 180);
          return { ...r, distMeters: Math.sqrt(dLat * dLat + dLng * dLng) };
        }).sort((a, b) => a.distMeters - b.distMeters);

        const closest = withDist[0];
        if (closest.distMeters <= 50) {
          matchedLaundromat = { id: closest.id, name: closest.name, address: closest.address };
          isLaundromat = true;
          confidence += 30;
          signals.push(`Matched "${closest.name}" in WashBizHub database (~${Math.round(closest.distMeters)}m away)`);
        }
      }
    } catch (e) {
      console.warn('Location type DB check failed:', e);
    }
  }

  if (placeDetails?.types) {
    const corelaundryTypes = ['laundry', 'coin_laundry'];
    const hasCorelaundryType = placeDetails.types.some(t => corelaundryTypes.includes(t));
    const isDryCleaning = placeDetails.types.includes('dry_cleaning') && !hasCorelaundryType;

    if (hasCorelaundryType) {
      isLaundromat = true;
      confidence += 25;
      signals.push(`Google Places identifies this as a laundry business`);
    } else if (isDryCleaning) {
      isOtherBusiness = true;
      signals.push(`Google Places identifies this as a dry cleaning business (not self-service laundry)`);
    } else if (placeDetails.types.some(t => !['point_of_interest', 'establishment', 'premise', 'street_address', 'route', 'political', 'locality', 'sublocality'].includes(t))) {
      const businessTypes = placeDetails.types.filter(t => !['point_of_interest', 'establishment', 'premise', 'geocode'].includes(t));
      if (businessTypes.length > 0) {
        isOtherBusiness = true;
        signals.push(`Google Places identifies this as: ${businessTypes.slice(0, 3).join(', ')}`);
      }
    }

    if (placeDetails.name) {
      const nameLower = placeDetails.name.toLowerCase();
      const strongLaundryKeywords = ['laundromat', 'coin laundry', 'self-service laundry', 'washateria', 'launderette'];
      const moderateLaundryKeywords = ['laundry', 'fluff & fold', 'fluff and fold', 'wash & fold', 'wash and fold', 'suds'];
      const carWashKeywords = ['car wash', 'carwash', 'auto wash', 'detailing'];
      const isCarWash = carWashKeywords.some(kw => nameLower.includes(kw));

      if (!isCarWash && strongLaundryKeywords.some(kw => nameLower.includes(kw))) {
        isLaundromat = true;
        confidence += 20;
        signals.push(`Business name "${placeDetails.name}" strongly indicates laundry operation`);
      } else if (!isCarWash && moderateLaundryKeywords.some(kw => nameLower.includes(kw))) {
        isLaundromat = true;
        confidence += 10;
        signals.push(`Business name "${placeDetails.name}" suggests laundry operation`);
      }
    }
  }

  const residentialTypes = ['premise', 'subpremise', 'street_address'];
  const isResidential = geocodeTypes.some(t => residentialTypes.includes(t)) &&
    !geocodeTypes.some(t => ['establishment', 'store', 'point_of_interest'].includes(t));

  if (isResidential && !isLaundromat && !isOtherBusiness) {
    signals.push('Address appears to be residential — analyzing as potential laundromat site');
    confidence = Math.max(confidence, 70);
  }

  let locationType: 'existing_laundromat' | 'potential_site' | 'other_business';
  if (isLaundromat) {
    locationType = 'existing_laundromat';
    confidence = Math.min(100, confidence);
  } else if (isOtherBusiness) {
    locationType = 'other_business';
    confidence = Math.min(100, Math.max(confidence, 60));
  } else {
    locationType = 'potential_site';
    confidence = Math.min(100, Math.max(confidence, 65));
  }

  if (signals.length === 0) {
    signals.push('No existing laundromat detected — analyzing location potential');
  }

  return { locationType, locationTypeConfidence: confidence, locationTypeSignals: signals, matchedLaundromat };
}

/**
 * Thrown when an address cannot be geocoded. Treat as 422 at the API edge —
 * the caller's input is unusable, NOT a server fault. Surfacing this
 * explicitly prevents phantom scores built on industry-default fallbacks.
 */
export class GeocodeFailedError extends Error {
  readonly code = 'GEOCODE_FAILED' as const;
  constructor(public readonly address: string) {
    super(`Could not geocode address: ${address}`);
    this.name = 'GeocodeFailedError';
  }
}

export async function enrichCLEANBIData(
  address: string,
  options: EnrichmentOptions = { tier: 'free' }
): Promise<EnrichedCLEANBIData> {
  const normalizedTier = (options.tier || 'free').toLowerCase() as SubscriptionTier;
  const tierFeatures = TIER_FEATURES[normalizedTier] || TIER_FEATURES.free;
  const sourcesUsed: string[] = [];
  const fallbacksApplied: string[] = [];

  console.log(`🔍 Enriching CLEANBI data for: ${address} (tier: ${options.tier})`);

  const geocoded = await geocodeAddress(address);
  if (geocoded) {
    sourcesUsed.push('google_geocoding');
  } else {
    // HARD STOP: We previously fell through to census defaults when geocoding
    // failed, fabricating a "score" for any garbage input. Every downstream
    // factor (demographics, competition, walk score) is keyed off the
    // geocoded coordinates, so a missing geocode means the score is
    // mathematically meaningless. Refuse to compute one. Callers must catch
    // and surface a 422 to the user.
    fallbacksApplied.push('geocoding_failed');
    throw new GeocodeFailedError(address);
  }

  const censusResult = await enrichWithCensusData(
    geocoded?.zipCode || undefined,
    geocoded?.state || undefined,
    geocoded ? { lat: geocoded.lat, lng: geocoded.lng } : undefined,
    geocoded?.city || undefined,
    geocoded?.country || undefined
  );

  if (censusResult.success) {
    sourcesUsed.push(`census_${censusResult.source}`);
  }
  if (censusResult.source === 'fallback') {
    fallbacksApplied.push('census_fallback');
  }

  const census = censusResult.data!;
  const censusScores = getMarketScoreFromCensus(census);
  const laundryDemandIndex = calculateLaundryDemandIndex(census);

  let competitors: EnrichedCLEANBIData['competition']['competitors'] = [];
  if (geocoded) {
    competitors = await fetchNearbyCompetitors(
      geocoded.lat,
      geocoded.lng,
      options.maxCompetitorRadius || 1609,
      tierFeatures.maxCompetitors,
      { lat: geocoded.lat, lng: geocoded.lng, placeId: geocoded.placeId }
    );
    if (competitors.length > 0) {
      sourcesUsed.push('google_places_nearby');
    }
  }

  const avgCompetitorRating = competitors.length > 0
    ? competitors.reduce((sum, c) => sum + c.rating, 0) / competitors.length
    : 0;

  // Use density-adjusted competition scoring (master algorithms doc formula)
  const competitionScore = calculateCompetitionScore(competitors.length, census.populationDensity);
  const marketSaturation = determineMarketSaturation(competitors.length, census.populationDensity);
  
  console.log(`📊 Competition Score: ${competitionScore} (${competitors.length} competitors, ${census.populationDensity}/sqmi density)`);

  let placeDetails = null;
  if (geocoded?.placeId) {
    placeDetails = await fetchPlaceDetails(geocoded.placeId);
    if (placeDetails) {
      sourcesUsed.push('google_place_details');
    }
  }

  const locationDetection = await detectLocationType(
    geocoded?.lat || null,
    geocoded?.lng || null,
    placeDetails,
    geocoded?.geocodeTypes || []
  );
  console.log(`📍 Location Type: ${locationDetection.locationType} (${locationDetection.locationTypeConfidence}% confidence) — ${locationDetection.locationTypeSignals.join('; ')}`);

  let property: EnrichedCLEANBIData['property'] = null;
  let growthSignals: EnrichedCLEANBIData['growthSignals'] = null;

  if (tierFeatures.includeProperty || tierFeatures.includeGrowth) {
    const attomResult = await enrichWithAttomData(
      address,
      geocoded?.zipCode || undefined,
      geocoded ? { lat: geocoded.lat, lng: geocoded.lng } : undefined,
      census
    );

    if (attomResult.success) {
      sourcesUsed.push(`property_${attomResult.source}`);
    }
    if (attomResult.source === 'fallback') {
      fallbacksApplied.push('property_fallback');
    }

    if (tierFeatures.includeProperty && attomResult.property) {
      property = {
        assessedValue: attomResult.property.assessedValue,
        marketValue: attomResult.property.marketValue,
        yearBuilt: attomResult.property.yearBuilt,
        buildingSqFt: attomResult.property.buildingSqFt,
        propertyType: attomResult.property.propertyType,
        taxAmount: attomResult.property.taxAmount,
        dataSource: attomResult.source,
        dataConfidence: attomResult.confidence
      };
    }

    if (tierFeatures.includeGrowth && attomResult.permits && attomResult.market) {
      const baseGrowthScore = calculateGrowthScore(attomResult.permits, attomResult.market);

      // Layer in BLS QCEW employment trend (free, real data) when we have a county FIPS
      let blsData: Awaited<ReturnType<typeof getEmploymentData>> = null;
      if (geocoded?.zipCode) {
        const fips = await getStateCountyFromZip(geocoded.zipCode);
        if (fips) {
          blsData = await getEmploymentData(`${fips.state}${fips.county}`);
          if (blsData) sourcesUsed.push('bls_qcew');
        }
      }

      // Blend: 60% existing Census-derived growth signal, 40% BLS employment trend
      // (when BLS unavailable, score stays at the existing Census-derived value)
      const blsEmploymentScore = blsData
        ? employmentTrendToScore(blsData.employmentChangeYoY)
        : null;
      const growthScore = blsEmploymentScore !== null
        ? Math.round(baseGrowthScore * 0.6 + blsEmploymentScore * 0.4)
        : baseGrowthScore;

      growthSignals = {
        recentPermits: attomResult.permits.recentPermits,
        newConstructionPermits: attomResult.permits.newConstructionPermits,
        homeValueChange1Yr: attomResult.market.homeValueChange1Yr,
        homeValueChange5Yr: attomResult.market.homeValueChange5Yr,
        inventoryLevel: attomResult.market.inventoryLevel,
        growthScore,
        employmentChangeYoY: blsData?.employmentChangeYoY ?? null,
        totalEmployment: blsData?.totalEmployment ?? null,
        avgWeeklyWage: blsData?.avgWeeklyWage ?? null,
        blsDataYear: blsData?.dataYear ?? null,
        blsDataQuarter: blsData?.dataQuarter ?? null,
      };
    }
  }

  const insights = tierFeatures.includeInsights
    ? generateInsights(
        {
          ...census,
          laundryDemandIndex,
          dataSource: censusResult.source,
          dataConfidence: census.confidence
        } as EnrichedCLEANBIData['demographics'],
        {
          count: competitors.length,
          nearestDistance: competitors[0]?.distance || 0,
          avgCompetitorRating,
          marketSaturation,
          competitors: tierFeatures.includeCompetitorDetails ? competitors : []
        },
        growthSignals,
        property,
        locationDetection.locationType
      )
    : [];

  const confidenceWeights: Record<string, number> = {
    google_geocoding: 0.18,
    google_places_nearby: 0.18,
    google_place_details: 0.08,
    census_census_tract: 0.32,
    census_census_api: 0.22,
    census_zip_estimate: 0.13,
    census_fallback: 0.05,
    property_estimate: 0.12,
    property_fallback: 0.04,
    bls_qcew: 0.12,
    // legacy keys kept for back-compat with cached results
    attom_attom_api: 0.18,
    attom_estimate: 0.10,
    attom_fallback: 0.05
  };

  let overallConfidence = 0;
  for (const source of sourcesUsed) {
    overallConfidence += confidenceWeights[source] ?? 0.05;
  }
  overallConfidence = Math.min(100, Math.round(overallConfidence * 100));

  // Triangulation bonus: 5+ independent sources corroborating = real data depth
  if (sourcesUsed.length >= 5 && fallbacksApplied.length === 0) {
    overallConfidence = Math.min(100, overallConfidence + 3);
  }

  if (fallbacksApplied.length > 0) {
    overallConfidence = Math.max(30, overallConfidence - (fallbacksApplied.length * 10));
  }

  const tierUnlockedFeatures: string[] = [];
  if (tierFeatures.includeFullCensus) tierUnlockedFeatures.push('full_census_data');
  if (tierFeatures.includeProperty) tierUnlockedFeatures.push('property_data');
  if (tierFeatures.includeGrowth) tierUnlockedFeatures.push('growth_signals');
  if (tierFeatures.includeCompetitorDetails) tierUnlockedFeatures.push('competitor_details');
  if (tierFeatures.includeInsights) tierUnlockedFeatures.push('ai_insights');

  const result: EnrichedCLEANBIData = {
    address,
    formattedAddress: geocoded?.formattedAddress || address,
    coordinates: geocoded ? { lat: geocoded.lat, lng: geocoded.lng } : null,
    addressType: placeDetails ? 'business' : 'unknown',

    locationType: locationDetection.locationType,
    locationTypeConfidence: locationDetection.locationTypeConfidence,
    locationTypeSignals: locationDetection.locationTypeSignals,
    matchedLaundromat: locationDetection.matchedLaundromat,

    demographics: {
      population: census.population,
      populationDensity: census.populationDensity,
      medianHouseholdIncome: census.medianHouseholdIncome,
      renterPercentage: census.renterPercentage,
      housingUnits: census.housingUnits,
      vacancyRate: census.vacancyRate,
      medianAge: census.medianAge,
      povertyRate: census.povertyRate,
      laundryDemandIndex,
      dataSource: censusResult.source,
      dataConfidence: census.confidence
    },

    competition: {
      count: competitors.length,
      nearestDistance: competitors[0]?.distance || 0,
      avgCompetitorRating,
      marketSaturation,
      competitors: tierFeatures.includeCompetitorDetails ? competitors : []
    },

    placeDetails,
    property,
    growthSignals,

    marketScores: {
      ...censusScores,
      competitionScore
    },

    dataQuality: {
      overallConfidence,
      sourcesUsed,
      fallbacksApplied,
      tierUnlockedFeatures
    },

    insights
  };

  console.log(`✅ CLEANBI enrichment complete: confidence=${overallConfidence}%, sources=${sourcesUsed.join(', ')}`);

  return result;
}

export function getEnrichmentTierFromUser(user: { subscriptionTier?: string } | null): SubscriptionTier {
  if (!user?.subscriptionTier) return 'free';
  
  const tierMap: Record<string, SubscriptionTier> = {
    'starter': 'starter',
    'pro': 'pro',
    'enterprise': 'enterprise',
    'pos_flat': 'pro',
    'pos_transaction': 'starter'
  };

  return tierMap[user.subscriptionTier] || 'free';
}
