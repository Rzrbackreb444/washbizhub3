/**
 * Walk Score API client.
 *
 * Uses the official Walk Score Public API (api.walkscore.com) when
 * WALK_SCORE_API_KEY is configured. Returns null on any error/missing-key
 * so the caller can fall back to the Google Places amenity proxy in
 * `google-walkability-service.ts`.
 *
 * Why both: Walk Score's numbers are the industry standard ("Walker's
 * Paradise" / "Very Walkable" bands every broker, lender, and buyer
 * recognizes) but the API is rate-limited and occasionally returns
 * 1-Score-Only or null transit data outside major metros. The Google
 * proxy works everywhere there are amenities. Primary→fallback gives
 * us authoritative numbers where available without losing coverage.
 *
 * Docs: https://www.walkscore.com/professional/api.php
 *
 * Endpoint: https://api.walkscore.com/score
 *   format=json
 *   address=<urlencoded street address>
 *   lat=<lat>&lon=<lng>
 *   transit=1 (request transit + bike)
 *   bike=1
 *   wsapikey=<key>
 *
 * Status codes (per Walk Score docs):
 *   1   = Walk Score successfully returned
 *   2   = Score being calculated, try again later
 *   30  = Invalid lat/lon
 *   31  = Walk Score API internal error
 *   40  = API key missing
 *   41  = Daily call limit reached
 *   42  = API key blocked
 */

interface WalkScoreApiResponse {
  status: number;
  walkscore?: number;
  description?: string;
  updated?: string;
  logo_url?: string;
  more_info_icon?: string;
  more_info_link?: string;
  ws_link?: string;
  help_link?: string;
  snapped_lat?: number;
  snapped_lon?: number;
  transit?: {
    score?: number;
    description?: string;
    summary?: string;
  };
  bike?: {
    score?: number;
    description?: string;
  };
}

export interface RealWalkScoreResult {
  walkScore: number;
  walkDescription: string;
  transitScore: number | null;
  transitDescription: string | null;
  transitSummary: string | null;
  bikeScore: number | null;
  bikeDescription: string | null;
  logoUrl: string;
  moreInfoLink: string;
}

/**
 * Try the real Walk Score API. Returns null on any failure (missing key,
 * non-OK status, network error, parse error, or non-success status code).
 * Caller is expected to fall back to the Google Places proxy.
 */
export async function fetchRealWalkScore(
  lat: number,
  lng: number,
  address: string,
): Promise<RealWalkScoreResult | null> {
  const key = process.env.WALK_SCORE_API_KEY;
  if (!key) return null;

  const params = new URLSearchParams({
    format: "json",
    address: address.slice(0, 250),
    lat: lat.toFixed(6),
    lon: lng.toFixed(6),
    transit: "1",
    bike: "1",
    wsapikey: key,
  });

  // Walk Score's API does not accept POST; GET only.
  const url = `https://api.walkscore.com/score?${params.toString()}`;

  let resp: Response;
  try {
    resp = await fetch(url, { method: "GET" });
  } catch (err) {
    console.warn("[WalkScore] network error:", (err as Error).message);
    return null;
  }
  if (!resp.ok) {
    console.warn(`[WalkScore] HTTP ${resp.status}`);
    return null;
  }

  let data: WalkScoreApiResponse;
  try {
    data = (await resp.json()) as WalkScoreApiResponse;
  } catch (err) {
    console.warn("[WalkScore] JSON parse failed");
    return null;
  }

  // Status 1 = success. Anything else (2 retry, 30 invalid coord, 40-42 key
  // problem, etc.) → return null and let the proxy answer.
  if (data.status !== 1 || typeof data.walkscore !== "number") {
    console.warn(`[WalkScore] non-success status: ${data.status}`);
    return null;
  }

  return {
    walkScore: data.walkscore,
    walkDescription: data.description ?? "",
    transitScore: typeof data.transit?.score === "number" ? data.transit.score : null,
    transitDescription: data.transit?.description ?? null,
    transitSummary: data.transit?.summary ?? null,
    bikeScore: typeof data.bike?.score === "number" ? data.bike.score : null,
    bikeDescription: data.bike?.description ?? null,
    logoUrl: data.logo_url ?? "",
    moreInfoLink: data.more_info_link ?? data.ws_link ?? "",
  };
}
