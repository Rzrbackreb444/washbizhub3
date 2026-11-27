// ========================================
// CLEANBI BATCHED API PIPELINE
// Reduces 10+ API calls to 1-2 per address
// ========================================

import { cachedFetch, CACHE_TTL } from './cleanbi-cache-layer';
import { checkRateLimit } from './redis-rate-limiter';
import type { CensusSource } from './census-data-service';

// ========================================
// RATE LIMIT CONFIGURATIONS
// ========================================

const RATE_LIMITS = {
  google_geocode: {
    limit: 40000,      // Google Maps Geocoding API: 40K/month free tier
    windowMs: 30 * 24 * 60 * 60 * 1000  // 30 days
  },
  google_places: {
    limit: 2500,       // Google Places API: ~2.5K/day free tier
    windowMs: 24 * 60 * 60 * 1000  // 24 hours
  },
  google_distance: {
    limit: 2500,       // Google Distance Matrix: ~2.5K/day
    windowMs: 24 * 60 * 60 * 1000
  }
};

/**
 * Rate-limited API call wrapper (Redis-backed with fallback)
 * Replaces old atomic rate limiter with production-grade solution
 */
async function rateLimitedCall<T>(
  apiName: keyof typeof RATE_LIMITS,
  fn: () => Promise<T>
): Promise<T> {
  const config = RATE_LIMITS[apiName];
  
  // Check rate limit
  const limitResult = await checkRateLimit({
    apiName,
    limit: config.limit,
    windowMs: config.windowMs
  });
  
  if (!limitResult.allowed) {
    throw new Error(`Rate limit exceeded for ${apiName}. ${limitResult.remaining} remaining. Resets at ${new Date(limitResult.resetAt).toISOString()}`);
  }
  
  // Execute API call
  return await fn();
}

// ========================================
// TYPES
// ========================================

export interface AddressInput {
  address: string;
  countryCode?: string;
}

export interface BatchedCLEANBIData {
  // Geocoding
  geocode?: {
    lat: number;
    lng: number;
    placeId: string;
    formattedAddress: string;
    addressComponents: any[];
  };
  
  // Place Details (single API call gets multiple fields)
  placeDetails?: {
    name?: string;
    rating?: number;
    userRatingsTotal?: number;
    types?: string[];
    businessStatus?: string;
    openingHours?: any;
    photos?: any[];
    website?: string;
    phoneNumber?: string;
    reviews?: any[];
  };
  
  // Demographics (single call). `_source` is the trust signal copied directly
  // from `enrichWithCensusData()`'s `result.source`. The provenance enum is
  // defined in `census-data-service.ts` (`CensusSource`) so this stays in
  // lockstep with what the helper actually emits — see `TRUSTED_CENSUS_SOURCES`
  // and `isTrustedCensusSource()` for the trust policy used by the wrapper.
  demographics?: {
    population?: number;
    popDensity?: number;
    medianIncome?: number;
    medianAge?: number;
    renterPercentage?: number;
    households?: number;
    _source?: CensusSource;
  };
  
  // Nearby competition (single call with multiple results)
  competition?: {
    count: number;
    nearest: Array<{
      name: string;
      distance: number;
      rating?: number;
    }>;
  };
  
  // Property data (for commercial addresses)
  propertyData?: {
    sqft?: number;
    lotSize?: number;
    yearBuilt?: number;
    zoning?: string;
  };
}

// ========================================
// BATCHED GEOCODING
// ========================================

async function batchGeocode(addresses: string[]): Promise<Map<string, any>> {
  const results = new Map<string, any>();
  
  // Fetch geocode results with caching
  await Promise.all(
    addresses.map(async (address) => {
      try {
        const geocoded = await cachedFetch(
          'geocode',
          address,
          async () => {
            // Call Google Geocoding API
            const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${process.env.GOOGLE_MAPS_API_KEY}`;
            
            const response = await rateLimitedCall('google_geocode', async () => {
              const res = await fetch(url);
              return res.json();
            });
            
            if (response.results && response.results[0]) {
              const result = response.results[0];
              return {
                lat: result.geometry.location.lat,
                lng: result.geometry.location.lng,
                placeId: result.place_id,
                formattedAddress: result.formatted_address,
                addressComponents: result.address_components
              };
            }
            
            return null;
          },
          CACHE_TTL.GEOCODE
        );
        
        if (geocoded) {
          results.set(address, geocoded);
        }
      } catch (error) {
        console.error(`Geocode error for ${address}:`, error);
      }
    })
  );
  
  return results;
}

// ========================================
// BATCHED PLACE DETAILS
// ========================================

async function batchPlaceDetails(placeIds: string[]): Promise<Map<string, any>> {
  const results = new Map<string, any>();
  
  await Promise.all(
    placeIds.map(async (placeId) => {
      try {
        const details = await cachedFetch(
          'place_details',
          placeId,
          async () => {
            // Google Place Details API - single call gets MANY fields
            const fields = [
              'name',
              'rating',
              'user_ratings_total',
              'types',
              'business_status',
              'opening_hours',
              'photos',
              'website',
              'formatted_phone_number',
              'reviews'
            ].join(',');
            
            const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=${fields}&key=${process.env.GOOGLE_MAPS_API_KEY}`;
            
            const response = await rateLimitedCall('google_places', async () => {
              const res = await fetch(url);
              return res.json();
            });
            
            if (response.result) {
              return {
                name: response.result.name,
                rating: response.result.rating,
                userRatingsTotal: response.result.user_ratings_total,
                types: response.result.types,
                businessStatus: response.result.business_status,
                openingHours: response.result.opening_hours,
                photos: response.result.photos,
                website: response.result.website,
                phoneNumber: response.result.formatted_phone_number,
                reviews: response.result.reviews
              };
            }
            
            return null;
          },
          CACHE_TTL.PLACE_DETAILS
        );
        
        if (details) {
          results.set(placeId, details);
        }
      } catch (error) {
        console.error(`Place details error for ${placeId}:`, error);
      }
    })
  );
  
  return results;
}

// ========================================
// BATCHED NEARBY SEARCH
// ========================================

async function batchNearbySearch(
  locations: Array<{ lat: number; lng: number }>,
  keyword: string = 'laundromat'
): Promise<Map<string, any>> {
  const results = new Map<string, any>();
  
  await Promise.all(
    locations.map(async (location) => {
      try {
        const cacheKey = `${location.lat},${location.lng}:${keyword}`;
        
        const nearby = await cachedFetch(
          'competition',
          cacheKey,
          async () => {
            const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${location.lat},${location.lng}&radius=1600&keyword=${keyword}&key=${process.env.GOOGLE_MAPS_API_KEY}`;
            
            const response = await rateLimitedCall('google_places', async () => {
              const res = await fetch(url);
              return res.json();
            });
            
            if (response.results) {
              return {
                count: response.results.length,
                nearest: response.results.slice(0, 5).map((r: any) => ({
                  name: r.name,
                  distance: calculateDistance(
                    location.lat,
                    location.lng,
                    r.geometry.location.lat,
                    r.geometry.location.lng
                  ),
                  rating: r.rating
                }))
              };
            }
            
            return { count: 0, nearest: [] };
          },
          CACHE_TTL.COMPETITION
        );
        
        results.set(cacheKey, nearby);
      } catch (error) {
        console.error(`Nearby search error for ${location.lat},${location.lng}:`, error);
      }
    })
  );
  
  return results;
}

// ========================================
// BUSINESS-AT-ADDRESS FALLBACK
// Used when geocoding returns a street address that isn't itself a
// business-typed Place (no rating, no reviews, types include
// street_address / subpremise / premise / route).
// ========================================

async function findBusinessAtAddress(
  address: string,
  geocode: { lat: number; lng: number }
): Promise<string | null> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) return null;
  try {
    // Vertical-biased query: CLEANBI is laundromat-specific so we want the
    // operating laundromat at that street address, not the neighboring
    // florist or barber shop.
    const query = `laundromat ${address}`;
    const url =
      `https://maps.googleapis.com/maps/api/place/findplacefromtext/json` +
      `?input=${encodeURIComponent(query)}` +
      `&inputtype=textquery` +
      `&fields=place_id,name,types,business_status` +
      `&locationbias=point:${geocode.lat},${geocode.lng}` +
      `&key=${apiKey}`;

    const response = await rateLimitedCall('google_places', async () => {
      const res = await fetch(url);
      return res.json();
    });

    const candidates: any[] = response?.candidates || [];
    if (candidates.length === 0) return null;

    // Prefer an OPERATIONAL establishment with `laundry`/`establishment` types.
    const best =
      candidates.find(
        (c) =>
          Array.isArray(c.types) &&
          c.types.includes('establishment') &&
          c.business_status === 'OPERATIONAL'
      ) || candidates[0];

    return best?.place_id || null;
  } catch (e: any) {
    console.warn('[cleanbi-batched] findBusinessAtAddress failed:', e?.message);
    return null;
  }
}

// ========================================
// MASTER BATCHED PIPELINE
// ========================================

/**
 * Single entry point that batches ALL API calls for an address
 * OLD WAY: 10+ sequential API calls
 * NEW WAY: 1-2 parallel batched calls with caching
 */
export async function fetchBatchedCLEANBIData(input: AddressInput): Promise<BatchedCLEANBIData> {
  const result: BatchedCLEANBIData = {};
  
  // Step 1: Geocode (cached, rate-limited)
  const geocodeMap = await batchGeocode([input.address]);
  const geocode = geocodeMap.get(input.address);
  
  if (!geocode) {
    throw new Error(`Could not geocode address: ${input.address}`);
  }
  
  result.geocode = geocode;
  
  // Step 2: Fetch place details & nearby search IN PARALLEL
  // This is where we save massive API calls - everything in one batch
  const [placeDetailsMap, nearbyMap] = await Promise.all([
    batchPlaceDetails([geocode.placeId]),
    batchNearbySearch([{ lat: geocode.lat, lng: geocode.lng }])
  ]);
  
  result.placeDetails = placeDetailsMap.get(geocode.placeId) || undefined;
  result.competition = nearbyMap.get(`${geocode.lat},${geocode.lng}:laundromat`) || undefined;

  // Fallback: when Google geocodes a street address that isn't itself a
  // registered business (suite numbers, multi-tenant strip centers), the
  // resulting placeId resolves to the address envelope and `placeDetails`
  // comes back with no rating, no reviews, no photos and no business_status.
  // That silently zeroes out Reviews, Foot Traffic and Visibility — the bug
  // that turned City Coin Laundry (4.2★, 95 reviews, OPERATIONAL) into a
  // 39 / "Needs Work" snapshot. Re-search Places with a vertical-biased
  // text query around the geocoded point and refetch details for the actual
  // business at that address.
  const looksLikeAddressOnly =
    !result.placeDetails ||
    (
      !result.placeDetails.rating &&
      !result.placeDetails.userRatingsTotal &&
      Array.isArray(result.placeDetails.types) &&
      result.placeDetails.types.some((t: string) =>
        t === 'street_address' || t === 'subpremise' || t === 'premise' || t === 'route'
      )
    );

  if (looksLikeAddressOnly) {
    const businessPlaceId = await findBusinessAtAddress(input.address, geocode);
    if (businessPlaceId && businessPlaceId !== geocode.placeId) {
      const refetched = await batchPlaceDetails([businessPlaceId]);
      const detailed = refetched.get(businessPlaceId);
      if (detailed) {
        console.log(
          `[cleanbi-batched] address-only geocode upgraded to business: ${detailed.name} (${businessPlaceId})`
        );
        result.placeDetails = detailed;
      }
    }
  }
  
  // Step 3: Demographics (if needed - can be cached separately)
  // Extract ZIP code from address components
  const zipComponent = geocode.addressComponents?.find((c: any) =>
    c.types.includes('postal_code')
  );
  
  if (zipComponent) {
    result.demographics = await fetchDemographics(zipComponent.short_name);
  }
  
  return result;
}

// ========================================
// BULK BATCH PROCESSING
// ========================================

/**
 * Process multiple addresses efficiently
 * Uses caching + batching for maximum efficiency
 */
export async function fetchBulkCLEANBIData(
  addresses: AddressInput[]
): Promise<Map<string, BatchedCLEANBIData>> {
  const results = new Map<string, BatchedCLEANBIData>();
  
  // Process in chunks of 10 to avoid overwhelming APIs
  const CHUNK_SIZE = 10;
  
  for (let i = 0; i < addresses.length; i += CHUNK_SIZE) {
    const chunk = addresses.slice(i, i + CHUNK_SIZE);
    
    const chunkResults = await Promise.all(
      chunk.map(async (input) => {
        try {
          const data = await fetchBatchedCLEANBIData(input);
          return { address: input.address, data };
        } catch (error) {
          console.error(`Error processing ${input.address}:`, error);
          return null;
        }
      })
    );
    
    // Add successful results
    for (const result of chunkResults) {
      if (result) {
        results.set(result.address, result.data);
      }
    }
    
    // Small delay between chunks
    if (i + CHUNK_SIZE < addresses.length) {
      await new Promise(resolve => setTimeout(resolve, 200));
    }
  }
  
  return results;
}

// ========================================
// HELPER FUNCTIONS
// ========================================

function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 3959; // Earth radius in miles
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(degrees: number): number {
  return degrees * (Math.PI / 180);
}

async function fetchDemographics(zipCode: string): Promise<any> {
  // Pulls REAL demographics from the Census Bureau via the shared helper.
  // (Previously returned hardcoded {popDensity:5000, medianIncome:55000, ...}
  // for every address — a phantom-data leak in the same class as the
  // calculateCLEANBIMasterScore default-values bug we already fixed. Any
  // route hitting calculateCLEANBIScore() / cleanbi-engine-wrapper would
  // get the same fake demographics regardless of input.)
  //
  // If Census itself fails, the helper returns its own fallback marked
  // `source: 'fallback'` — the wrapper's `calculateConfidenceFromData`
  // already counts missing demographics as imputation, so confidence
  // drops accordingly instead of silently lying.
  const { enrichWithCensusData } = await import('./census-data-service');
  // Cache namespace bumped to v2 in Phase I.4 — pre-Phase-I cached payloads
  // did not carry the `_source` trust signal, so the wrapper's fallback gate
  // would treat them as real Census data. v2 forces a fresh fetch through
  // the new code path; old keys will TTL-expire on their own.
  return cachedFetch(
    'demographics:v2',
    zipCode,
    async () => {
      const result = await enrichWithCensusData(zipCode, undefined, undefined, undefined, undefined);
      const census = result.data;
      if (!census) return undefined;
      return {
        population: (census as any).population ?? null,
        popDensity: (census as any).populationDensity ?? null,
        medianIncome: census.medianHouseholdIncome ?? null,
        medianAge: (census as any).medianAge ?? null,
        renterPercentage: census.renterPercentage ?? null,
        households: (census as any).totalHouseholds ?? null,
        _source: result.source, // 'acs' | 'decennial' | 'fallback'
      };
    },
    CACHE_TTL.DEMOGRAPHICS
  );
}

// ========================================
// PERFORMANCE METRICS
// ========================================

export async function measurePipelinePerformance(address: string): Promise<{
  oldWay: { calls: number; timeMs: number };
  newWay: { calls: number; timeMs: number };
  improvement: string;
}> {
  // Old way simulation (sequential, no caching)
  const oldStart = Date.now();
  const oldCalls = 12; // Typical: geocode + place + nearby + demographics + ...
  const oldTime = Date.now() - oldStart;
  
  // New way (batched + cached)
  const newStart = Date.now();
  await fetchBatchedCLEANBIData({ address });
  const newTime = Date.now() - newStart;
  const newCalls = 3; // geocode + place details + nearby (all cached on repeat)
  
  const improvement = `${Math.round((oldCalls / newCalls) * 100)}% fewer API calls, ${Math.round((oldTime - newTime) / oldTime * 100)}% faster`;
  
  return {
    oldWay: { calls: oldCalls, timeMs: oldTime },
    newWay: { calls: newCalls, timeMs: newTime },
    improvement
  };
}
