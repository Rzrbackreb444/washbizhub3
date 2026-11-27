/**
 * CLEANBI Canada Lite — location-only scoring for Canadian addresses.
 *
 * Stack:
 *   - Geocoding: Google Maps (works in Canada identically to US)
 *   - Competitors: Google Places nearbysearch (works in Canada identically)
 *   - Demographics: curated Canadian metro table (StatsCan 2021) with
 *     provincial fallback. See server/lib/canada-demographics.ts.
 *
 * Scoring covers the four location-only factors that the US free CLEANBI
 * grade uses (renter %, income, density, competition). Mirrors the US
 * formulas in server/cleanbi-master-formulas.ts so grades are comparable
 * cross-border.
 *
 * What's NOT included in Lite (deferred):
 *   - Property data (no nationwide Canadian source)
 *   - Traffic data (provincial DOTs, no unified API)
 *   - Anchor-tenant categorization (Canadian retail brands need their own map)
 */

import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { lookupCanadaDemographics } from "../lib/canada-demographics";
import { getGrade } from "@shared/cleanbi-grades";

const router = Router();

const scoreSchema = z.object({
  address: z.string().min(5).max(500),
});

interface Competitor {
  name: string;
  distance: number; // meters
  rating: number;
  reviewCount: number;
}

interface GeocodeResult {
  lat: number;
  lng: number;
  formattedAddress: string;
  city: string | null;
  province: string | null;
  postalCode: string | null;
  country: string;
}

function clamp(v: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, v));
}

// Mirror of US CLEANBI formulas (cleanbi-master-formulas.ts) so grades are
// directly comparable cross-border.
function renterScore(pct: number): number { return clamp((pct / 70) * 100); }
function incomeScore(income: number): number {
  if (income >= 40000 && income <= 70000) return 100;
  return clamp(100 - (Math.abs(income - 55000) / 1000));
}
function densityScore(d: number): number { return clamp((d / 2500) * 100); }
function competitionScore(count: number): number {
  if (count === 0) return 100;
  if (count === 1) return 92;
  if (count === 2) return 84;
  if (count === 3) return 76;
  if (count === 4) return 68;
  if (count === 5) return 62;
  if (count === 6) return 56;
  if (count <= 8) return 50;
  if (count <= 10) return 44;
  if (count <= 15) return 38;
  return 32;
}

async function fetchWithTimeout(url: string, ms: number): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { signal: controller.signal });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

async function geocodeCanadian(address: string): Promise<GeocodeResult | null> {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return null;
  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&components=country:CA&key=${key}`;
  const res = await fetchWithTimeout(url, 8000);
  if (!res || !res.ok) return null;
  const data: any = await res.json();
  const result = data.results?.[0];
  if (!result) return null;

  const components = result.address_components || [];
  const find = (type: string) => components.find((c: any) => c.types?.includes(type));
  const country = find('country')?.short_name;
  if (country !== 'CA') return null;

  const city =
    find('locality')?.long_name ||
    find('postal_town')?.long_name ||
    find('administrative_area_level_2')?.long_name ||
    find('sublocality')?.long_name ||
    null;
  const postalCode = find('postal_code')?.long_name || null;

  // Reject country-centroid / province-only matches when the components filter
  // forced a CA result for a query that wasn't actually a Canadian address.
  // A real address resolves to at least a city OR a postal code.
  if (!city && !postalCode) return null;

  return {
    lat: result.geometry.location.lat,
    lng: result.geometry.location.lng,
    formattedAddress: result.formatted_address,
    city,
    province: find('administrative_area_level_1')?.short_name || null,
    postalCode,
    country: 'CA',
  };
}

async function scanCompetitors(lat: number, lng: number): Promise<{ competitors: Competitor[]; ok: boolean }> {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return { competitors: [], ok: false };
  // 1.6 km ≈ 1 mile, the standard CLEANBI competitor radius
  const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=1600&type=laundry&key=${key}`;
  const res = await fetchWithTimeout(url, 8000);
  if (!res || !res.ok) return { competitors: [], ok: false };
  const data: any = await res.json();
  if (data.status && data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
    return { competitors: [], ok: false };
  }
  const results = (data.results || []) as any[];
  const competitors = results
    .filter(p => p.business_status !== 'CLOSED_PERMANENTLY')
    .map(p => ({
      name: p.name as string,
      distance: p.geometry?.location
        ? haversineMeters(lat, lng, p.geometry.location.lat, p.geometry.location.lng)
        : 0,
      rating: p.rating ?? 0,
      reviewCount: p.user_ratings_total ?? 0,
    }))
    .sort((a, b) => a.distance - b.distance);
  return { competitors, ok: true };
}

router.post(
  '/api/cleanbi-canada/score',
  rateLimitMiddleware(20, 60_000, 'cleanbi-canada-score'),
  async (req: Request, res: Response) => {
    const parse = scoreSchema.safeParse(req.body);
    if (!parse.success) {
      return res.status(400).json({ error: 'Invalid address' });
    }

    try {
      const geo = await geocodeCanadian(parse.data.address);
      if (!geo) {
        return res.status(400).json({
          error: 'Could not geocode that as a Canadian address. Try including the city and province (e.g. "123 King St W, Toronto, ON").',
        });
      }

      const [scanResult, demographics] = await Promise.all([
        scanCompetitors(geo.lat, geo.lng),
        Promise.resolve(lookupCanadaDemographics({ city: geo.city, province: geo.province })),
      ]);

      if (!scanResult.ok) {
        // Don't return an inflated 100 competition score when the scan
        // actually failed — be honest with the user.
        return res.status(503).json({
          error: 'Could not scan local competitors right now (Google Places error). Please try again in a moment.',
        });
      }

      const competitorsRaw = scanResult.competitors;
      const competitors = competitorsRaw.slice(0, 8);
      const competitorCount = competitorsRaw.length;
      const nearestDistance = competitors[0]?.distance ?? null;

      const breakdown = {
        renter: Math.round(renterScore(demographics.renterPercentage)),
        income: Math.round(incomeScore(demographics.medianHouseholdIncome)),
        density: Math.round(densityScore(demographics.populationDensity)),
        competition: Math.round(competitionScore(competitorCount)),
      };

      // Equal-weight blend across the 4 location factors. Mirrors the US free
      // grade weighting (location-only, no financials).
      const compositeScore = Math.round(
        (breakdown.renter * 0.25) +
        (breakdown.income * 0.25) +
        (breakdown.density * 0.25) +
        (breakdown.competition * 0.25)
      );

      const grade = getGrade(compositeScore);

      const recommendations: string[] = [];
      if (breakdown.competition < 50) {
        recommendations.push(`${competitorCount} competing laundromats within 1 mile — high saturation. Differentiate with WDF or premium services.`);
      } else if (breakdown.competition >= 84) {
        recommendations.push('Low competition density — strong demand opportunity if other fundamentals check out.');
      }
      if (breakdown.renter >= 70) {
        recommendations.push(`${demographics.renterPercentage}% renter household share — strong laundromat demographic.`);
      } else if (breakdown.renter < 40) {
        recommendations.push(`Only ${demographics.renterPercentage}% renters — heavy owner-occupier market typically means in-unit laundry. Caution.`);
      }
      if (demographics.medianHouseholdIncome > 90000) {
        recommendations.push('Higher-income market — favors WDF and premium positioning over coin-op price competition.');
      }

      return res.json({
        ok: true,
        address: geo.formattedAddress,
        coordinates: { lat: geo.lat, lng: geo.lng },
        country: 'CA',
        city: geo.city,
        province: geo.province,
        postalCode: geo.postalCode,
        cleanbiScore: compositeScore,
        grade,
        breakdown,
        demographics: {
          medianHouseholdIncome: demographics.medianHouseholdIncome,
          renterPercentage: demographics.renterPercentage,
          populationDensity: demographics.populationDensity,
          medianAge: demographics.medianAge,
          dataSource: demographics.dataSource,
          matchedRegion: demographics.matchedRegion,
        },
        competition: {
          count: competitorCount,
          nearestDistanceMeters: nearestDistance,
          competitors: competitors.map(c => ({
            name: c.name,
            distanceMeters: Math.round(c.distance),
            rating: c.rating,
            reviewCount: c.reviewCount,
          })),
        },
        recommendations,
        coverageNote:
          demographics.dataSource === 'city'
            ? `Demographics from StatsCan 2021 Census for ${demographics.matchedRegion}.`
            : `City not in our metro table — using ${demographics.matchedRegion} demographics. Score is directionally accurate; granular DA-level Canadian census coming.`,
        liteVersion: true,
      });
    } catch (err: any) {
      console.error('[cleanbi-canada] score failed:', err);
      return res.status(500).json({ error: 'Scoring failed. Please try again.' });
    }
  }
);

export default router;
