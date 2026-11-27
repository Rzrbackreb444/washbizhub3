// Competitor Radar — Google Places search + Anthropic positioning analysis.

import { aiProviderService } from "./ai-providers";

interface PlaceResult {
  name: string;
  formatted_address: string;
  rating?: number;
  user_ratings_total?: number;
  geometry?: { location: { lat: number; lng: number } };
}

interface GeocodeResult {
  lat: number;
  lng: number;
}

async function geocode(address: string): Promise<GeocodeResult | null> {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return null;
  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${key}`;
  const res = await fetch(url);
  const data = await res.json();
  const loc = data?.results?.[0]?.geometry?.location;
  if (!loc) return null;
  return { lat: loc.lat, lng: loc.lng };
}

async function findNearbyLaundromats(lat: number, lng: number, radiusMeters: number): Promise<PlaceResult[]> {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return [];
  const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=${radiusMeters}&type=laundry&key=${key}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!Array.isArray(data?.results)) return [];
  return data.results as PlaceResult[];
}

function haversineMiles(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 3958.8;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

interface AIBlock {
  marketDensity: string;
  positioningRecommendations: string[];
  gaps: string[];
  threats: string[];
}

async function generateAIAnalysis(address: string, count: number, avgRating: number, lowRatedCount: number, highRatedCount: number, radiusMiles: number): Promise<AIBlock> {
  const prompt = `You are an analyst for the WashBizHub laundromat industry SaaS.

Subject site: "${address}"
Within ${radiusMiles} mile(s):
- ${count} existing laundromats
- average Google rating ~${avgRating.toFixed(1)} / 5
- ${highRatedCount} have 4.4+ rating (strong incumbents)
- ${lowRatedCount} have <3.5 rating (weak, vulnerable)

Return STRICT JSON only with this shape:
{
  "marketDensity": "<one short label like 'Saturated', 'Competitive', 'Balanced', 'Underserved'>",
  "positioningRecommendations": ["<3-5 specific plays>"],
  "gaps": ["<2-4 specific market gaps to exploit>"],
  "threats": ["<1-3 real threats — e.g. specific competitor strength, walkable density, encroaching chains>"]
}

Recommendations should be specific, actionable, and grounded in laundromat-industry economics. No fluff. No emojis. Each item ≤ 22 words.`;

  try {
    const resp = await aiProviderService.generateWithFallback("anthropic", [{ role: "user", content: prompt }]);
    const text = (resp.content || "").trim();
    const jsonStart = text.indexOf("{");
    const jsonEnd = text.lastIndexOf("}");
    if (jsonStart < 0 || jsonEnd < 0) throw new Error("No JSON in AI response");
    const parsed = JSON.parse(text.slice(jsonStart, jsonEnd + 1));
    return {
      marketDensity: String(parsed.marketDensity || "Competitive"),
      positioningRecommendations: Array.isArray(parsed.positioningRecommendations) ? parsed.positioningRecommendations.slice(0, 5).map(String) : [],
      gaps: Array.isArray(parsed.gaps) ? parsed.gaps.slice(0, 4).map(String) : [],
      threats: Array.isArray(parsed.threats) ? parsed.threats.slice(0, 3).map(String) : [],
    };
  } catch (e: any) {
    console.error("[competitor-radar] AI analysis fallback:", e?.message || e);
    // Fall back to heuristic copy.
    const density = count <= 1 ? "Underserved" : count <= 3 ? "Balanced" : count <= 7 ? "Competitive" : "Saturated";
    return {
      marketDensity: density,
      positioningRecommendations: [
        "Differentiate on speed: high-extract washers and 70-lb dryers cut a wash-dry cycle to under 60 minutes.",
        "Lead with delivery wash-and-fold; capture the time-poor segment competitors ignore.",
        "Card + app payment system; cashless cuts theft and unlocks loyalty data.",
      ],
      gaps: lowRatedCount > 0 ? [
        `${lowRatedCount} nearby competitor(s) score below 3.5 — clean store + service training wins their customers.`,
        "Few sites push commercial drop-off accounts (gyms, Airbnbs, salons) — owned route worth pursuing.",
      ] : ["Target underserved hours (24/7 attended evenings) to pull from competitor overflow."],
      threats: highRatedCount > 0 ? [`${highRatedCount} 4.4+-rated incumbent(s) — expect stickier customers; underwrite share-takeaway, not greenfield demand.`] : [],
    };
  }
}

export interface RadarOutput {
  competitors: Array<{
    name: string;
    address: string;
    rating?: number;
    ratingCount?: number;
    distanceMiles?: number;
  }>;
  marketDensity: string;
  positioningRecommendations: string[];
  gaps: string[];
  threats: string[];
}

export async function runCompetitorRadar(address: string, radiusMiles: number): Promise<RadarOutput> {
  const r = Math.max(1, Math.min(10, Math.floor(radiusMiles)));
  const radiusMeters = Math.round(r * 1609.34);
  const center = await geocode(address);
  if (!center) throw new Error("Could not geocode that address. Add city + state.");

  const places = await findNearbyLaundromats(center.lat, center.lng, radiusMeters);
  const filtered = places
    .filter((p) => /laund|wash/i.test(p.name)) // narrow to laundromats
    .slice(0, 20);

  const competitors = filtered.map((p) => {
    const loc = p.geometry?.location;
    const distanceMiles = loc ? haversineMiles(center, loc) : undefined;
    return {
      name: p.name,
      address: p.formatted_address,
      rating: p.rating,
      ratingCount: p.user_ratings_total,
      distanceMiles,
    };
  }).sort((a, b) => (a.distanceMiles ?? 99) - (b.distanceMiles ?? 99));

  const rated = competitors.filter((c) => typeof c.rating === "number");
  const avgRating = rated.length ? rated.reduce((s, c) => s + (c.rating || 0), 0) / rated.length : 0;
  const lowRatedCount = rated.filter((c) => (c.rating || 0) < 3.5).length;
  const highRatedCount = rated.filter((c) => (c.rating || 0) >= 4.4).length;

  const ai = await generateAIAnalysis(address, competitors.length, avgRating, lowRatedCount, highRatedCount, r);

  return {
    competitors,
    marketDensity: ai.marketDensity,
    positioningRecommendations: ai.positioningRecommendations,
    gaps: ai.gaps,
    threats: ai.threats,
  };
}
