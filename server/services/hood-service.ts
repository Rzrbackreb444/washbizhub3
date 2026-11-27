// Hood Service — Google Places + Place Details fetch, persistence to placeSnapshots,
// and full Hood Report assembly for /api/hood/:zip.

import { db } from "../db";
import { placeSnapshots } from "@shared/schema";
import { eq, sql } from "drizzle-orm";

const GOOGLE_KEY = process.env.GOOGLE_MAPS_API_KEY;

interface PlaceListing {
  place_id: string;
  name: string;
  formatted_address?: string;
  vicinity?: string;
  rating?: number;
  user_ratings_total?: number;
  price_level?: number;
  business_status?: string;
  geometry?: { location: { lat: number; lng: number } };
  opening_hours?: { open_now?: boolean };
  photos?: Array<{ photo_reference: string }>;
  types?: string[];
}

interface PlaceDetails {
  place_id: string;
  formatted_phone_number?: string;
  international_phone_number?: string;
  website?: string;
  opening_hours?: {
    open_now?: boolean;
    weekday_text?: string[];
  };
  url?: string;
}

export interface EnrichedPlace {
  placeId: string;
  name: string;
  address: string;
  lat?: number;
  lng?: number;
  zip?: string;
  rating?: number;
  reviewCount?: number;
  priceLevel?: number;
  businessStatus: string;
  phone?: string;
  website?: string;
  hoursWeekday?: string[];
  openNow?: boolean;
  photoUrl?: string;
  distanceMiles?: number;
  lastChecked: string;
}

const haversineMiles = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const R = 3958.8;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
};

// Bounded fetch — aborts after timeoutMs to prevent hung Google calls tying up server.
async function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: ctrl.signal });
  } catch (e: any) {
    if (e?.name !== "AbortError") throw e;
    return null;
  } finally {
    clearTimeout(t);
  }
}

// Bounded-concurrency mapper. Lightweight inline replacement for p-limit.
async function mapWithConcurrency<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const idx = i++;
      if (idx >= items.length) return;
      out[idx] = await fn(items[idx]);
    }
  });
  await Promise.all(workers);
  return out;
}

export async function geocodeZip(zip: string): Promise<{ lat: number; lng: number; city?: string; state?: string } | null> {
  if (!GOOGLE_KEY) return null;
  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${zip}&components=country:US|postal_code:${zip}&key=${GOOGLE_KEY}`;
  try {
    const r = await fetchWithTimeout(url, 5000);
    if (!r) return null;
    const data = await r.json();
    const result = data?.results?.[0];
    if (!result?.geometry?.location) return null;
    let city: string | undefined;
    let sublocality: string | undefined;
    let state: string | undefined;
    for (const c of result.address_components || []) {
      if (c.types?.includes("locality")) city = c.long_name;
      if (!sublocality && c.types?.includes("sublocality_level_1")) sublocality = c.long_name;
      if (c.types?.includes("administrative_area_level_1")) state = c.short_name;
    }
    return { lat: result.geometry.location.lat, lng: result.geometry.location.lng, city: city || sublocality, state };
  } catch (e: any) {
    console.error("[hood-service] geocodeZip error:", e?.message);
    return null;
  }
}

export async function nearbyLaundromats(lat: number, lng: number, radiusMeters: number): Promise<PlaceListing[]> {
  if (!GOOGLE_KEY) return [];
  const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=${radiusMeters}&type=laundry&key=${GOOGLE_KEY}`;
  try {
    const r = await fetchWithTimeout(url, 6000);
    if (!r) return [];
    const data = await r.json();
    return Array.isArray(data?.results) ? (data.results as PlaceListing[]) : [];
  } catch (e: any) {
    console.error("[hood-service] nearbyLaundromats error:", e?.message);
    return [];
  }
}

async function fetchPlaceDetails(placeId: string): Promise<PlaceDetails | null> {
  if (!GOOGLE_KEY) return null;
  const fields = "place_id,formatted_phone_number,website,opening_hours,url";
  const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=${fields}&key=${GOOGLE_KEY}`;
  try {
    const r = await fetchWithTimeout(url, 4000);
    if (!r) return null;
    const data = await r.json();
    return data?.result || null;
  } catch (e: any) {
    console.error("[hood-service] place details error:", e?.message);
    return null;
  }
}

const photoUrl = (photoRef?: string) =>
  photoRef && GOOGLE_KEY
    ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photo_reference=${photoRef}&key=${GOOGLE_KEY}`
    : undefined;

async function upsertSnapshot(p: PlaceListing, details: PlaceDetails | null, zip?: string, city?: string, state?: string): Promise<void> {
  const lat = p.geometry?.location.lat;
  const lng = p.geometry?.location.lng;
  const values = {
    placeId: p.place_id,
    name: p.name,
    address: p.formatted_address || p.vicinity || null,
    vicinity: p.vicinity || null,
    zip: zip || null,
    city: city || null,
    state: state || null,
    lat: lat !== undefined ? String(lat) : null,
    lng: lng !== undefined ? String(lng) : null,
    googleRating: p.rating !== undefined ? String(p.rating) : null,
    reviewCount: p.user_ratings_total ?? null,
    priceLevel: p.price_level ?? null,
    businessStatus: p.business_status || "OPERATIONAL",
    phone: details?.formatted_phone_number || null,
    website: details?.website || null,
    hoursJson: details?.opening_hours?.weekday_text ? { weekday_text: details.opening_hours.weekday_text } : null,
    openNow: p.opening_hours?.open_now ?? details?.opening_hours?.open_now ?? null,
    photoRef: p.photos?.[0]?.photo_reference || null,
    types: p.types || null,
    lastChecked: new Date(),
  };
  await db.insert(placeSnapshots).values(values).onConflictDoUpdate({
    target: placeSnapshots.placeId,
    set: {
      name: values.name,
      address: values.address,
      vicinity: values.vicinity,
      zip: values.zip,
      city: values.city,
      state: values.state,
      lat: values.lat,
      lng: values.lng,
      googleRating: values.googleRating,
      reviewCount: values.reviewCount,
      priceLevel: values.priceLevel,
      businessStatus: values.businessStatus,
      phone: values.phone,
      website: values.website,
      hoursJson: values.hoursJson,
      openNow: values.openNow,
      photoRef: values.photoRef,
      types: values.types,
      lastChecked: values.lastChecked,
    },
  });
}

export async function enrichAndPersist(
  places: PlaceListing[],
  origin: { lat: number; lng: number } | null,
  zip?: string,
  city?: string,
  state?: string
): Promise<EnrichedPlace[]> {
  const top = places.slice(0, 12);

  const detailsMap = new Map<string, PlaceDetails | null>();
  // Cap concurrency at 4 so we never fan out 12 simultaneous Google Place Details calls
  await mapWithConcurrency(top, 4, async (p) => {
    if (!p.place_id) return;
    detailsMap.set(p.place_id, await fetchPlaceDetails(p.place_id));
  });

  // Persist (best-effort — never block response on DB failure)
  await Promise.all(top.map(async (p) => {
    try {
      await upsertSnapshot(p, detailsMap.get(p.place_id) || null, zip, city, state);
    } catch (e: any) {
      console.error("[hood-service] upsertSnapshot failed for", p.place_id, ":", e?.message);
    }
  }));

  return top.map((p) => {
    const d = detailsMap.get(p.place_id);
    const lat = p.geometry?.location.lat;
    const lng = p.geometry?.location.lng;
    return {
      placeId: p.place_id,
      name: p.name,
      address: p.formatted_address || p.vicinity || "",
      lat,
      lng,
      zip,
      rating: p.rating,
      reviewCount: p.user_ratings_total,
      priceLevel: p.price_level,
      businessStatus: p.business_status || "OPERATIONAL",
      phone: d?.formatted_phone_number,
      website: d?.website,
      hoursWeekday: d?.opening_hours?.weekday_text,
      openNow: p.opening_hours?.open_now ?? d?.opening_hours?.open_now,
      photoUrl: photoUrl(p.photos?.[0]?.photo_reference),
      distanceMiles: origin && lat !== undefined && lng !== undefined
        ? haversineMiles(origin, { lat, lng })
        : undefined,
      lastChecked: new Date().toISOString(),
    };
  });
}

export interface HoodReport {
  zip: string;
  city?: string;
  state?: string;
  centroid: { lat: number; lng: number };
  competitors: EnrichedPlace[];
  summary: {
    total: number;
    operational: number;
    closed: number;
    avgRating: number;
    reviewSum: number;
    topRatedCount: number;
    weakRatedCount: number;
    avgPriceLevel: number;
    medianDistance: number;
    densityLabel: string;
  };
  generatedAt: string;
}

// In-process TTL cache (6 hours). Cheap, single-instance, avoids hammering Google.
const reportCache = new Map<string, { data: HoodReport; expires: number }>();
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

function densityLabelFor(total: number): string {
  if (total <= 2) return "Underserved";
  if (total <= 5) return "Balanced";
  if (total <= 10) return "Competitive";
  return "Saturated";
}

export async function buildHoodReport(zip: string): Promise<HoodReport | null> {
  const cached = reportCache.get(zip);
  if (cached && cached.expires > Date.now()) {
    return cached.data;
  }

  const geo = await geocodeZip(zip);
  if (!geo) return null;

  const radiusMeters = 4000; // ~2.5 mi covers an urban ZIP
  const places = await nearbyLaundromats(geo.lat, geo.lng, radiusMeters);
  const filtered = places
    .filter((p) => /laund|wash/i.test(p.name))
    .slice(0, 20);

  const enriched = await enrichAndPersist(filtered, geo, zip, geo.city, geo.state);
  enriched.sort((a, b) => (a.distanceMiles ?? 99) - (b.distanceMiles ?? 99));

  const operational = enriched.filter((c) => c.businessStatus === "OPERATIONAL").length;
  const rated = enriched.filter((c) => typeof c.rating === "number");
  const avgRating = rated.length ? rated.reduce((s, c) => s + (c.rating || 0), 0) / rated.length : 0;
  const priced = enriched.filter((c) => typeof c.priceLevel === "number");
  const avgPriceLevel = priced.length ? priced.reduce((s, c) => s + (c.priceLevel || 0), 0) / priced.length : 0;
  const distances = enriched
    .map((c) => c.distanceMiles)
    .filter((d): d is number => d !== undefined)
    .sort((a, b) => a - b);
  const median = distances.length ? distances[Math.floor(distances.length / 2)] : 0;

  const report: HoodReport = {
    zip,
    city: geo.city,
    state: geo.state,
    centroid: { lat: geo.lat, lng: geo.lng },
    competitors: enriched,
    summary: {
      total: enriched.length,
      operational,
      closed: enriched.length - operational,
      avgRating,
      reviewSum: enriched.reduce((s, c) => s + (c.reviewCount || 0), 0),
      topRatedCount: rated.filter((c) => (c.rating || 0) >= 4.4).length,
      weakRatedCount: rated.filter((c) => (c.rating || 0) < 3.5).length,
      avgPriceLevel,
      medianDistance: median,
      densityLabel: densityLabelFor(enriched.length),
    },
    generatedAt: new Date().toISOString(),
  };

  reportCache.set(zip, { data: report, expires: Date.now() + CACHE_TTL_MS });
  return report;
}
