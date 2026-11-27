/**
 * FEMA National Risk Index Service
 *
 * Free public ArcGIS REST endpoint — no API key required.
 * Returns flood, wildfire, earthquake, hurricane, tornado risk scores
 * for a US census tract.
 *
 * Source: https://hazards.fema.gov/nri/
 * Endpoint: National_Risk_Index_Census_Tracts FeatureServer
 *
 * Updated annually by FEMA. We cache aggressively (30 days).
 */

import { cacheGet, cacheSet, generateCacheKey } from "./cleanbi-cache-layer";

export interface FemaRiskResult {
  status: "success" | "error" | "not_available";
  // 0-100 scores. Higher = worse (more risk).
  overallRiskScore: number;
  floodRiskScore: number;
  wildfireRiskScore: number;
  earthquakeRiskScore: number;
  hurricaneRiskScore: number;
  tornadoRiskScore: number;
  // Plain-language label
  overallRiskLabel: "Very Low" | "Low" | "Relatively Low" | "Relatively Moderate" | "Relatively High" | "Very High";
  source: "fema_nri";
  tractFips?: string;
  error?: string;
}

const CACHE_TTL = 30 * 24 * 60 * 60; // 30 days
const FEMA_NRI_URL =
  "https://services.arcgis.com/AmeIRR2QbLuYvrQF/arcgis/rest/services/National_Risk_Index_Census_Tracts_v2/FeatureServer/0/query";

function ratingToScore(rating: string | number | null | undefined): number {
  if (rating == null) return 0;
  if (typeof rating === "number") return Math.max(0, Math.min(100, rating));
  // FEMA rating bands → 0-100
  const map: Record<string, number> = {
    "Very Low": 10,
    "Relatively Low": 25,
    "Relatively Moderate": 45,
    "Relatively High": 70,
    "Very High": 90,
    "No Rating": 0,
    "Insufficient Data": 0,
    "Not Applicable": 0,
  };
  return map[String(rating)] ?? 0;
}

function labelOverall(score: number): FemaRiskResult["overallRiskLabel"] {
  if (score >= 80) return "Very High";
  if (score >= 65) return "Relatively High";
  if (score >= 40) return "Relatively Moderate";
  if (score >= 20) return "Relatively Low";
  if (score >= 10) return "Low";
  return "Very Low";
}

/**
 * Get FEMA National Risk Index data for a census tract.
 *
 * @param stateFips  2-digit state FIPS (e.g. "06" for California)
 * @param countyFips 3-digit county FIPS (e.g. "037" for Los Angeles)
 * @param tractFips  6-digit tract FIPS (e.g. "207300")
 */
export async function getFemaRiskByTract(
  stateFips: string,
  countyFips: string,
  tractFips: string
): Promise<FemaRiskResult> {
  const fullTract = `${stateFips}${countyFips}${tractFips}`;
  const cacheKey = generateCacheKey("fema_nri", fullTract);
  const cached = await cacheGet<FemaRiskResult>(cacheKey);
  if (cached) return cached;

  try {
    const params = new URLSearchParams({
      where: `TRACTFIPS='${fullTract}'`,
      outFields:
        "TRACTFIPS,RISK_SCORE,RISK_RATNG,CFLD_RISKS,CFLD_RISKR,RFLD_RISKS,RFLD_RISKR,WFIR_RISKS,WFIR_RISKR,ERQK_RISKS,ERQK_RISKR,HRCN_RISKS,HRCN_RISKR,TRND_RISKS,TRND_RISKR",
      f: "json",
      returnGeometry: "false",
    });

    const url = `${FEMA_NRI_URL}?${params.toString()}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });

    if (!res.ok) {
      const errResult: FemaRiskResult = emptyResult(fullTract, `HTTP ${res.status}`);
      return errResult;
    }

    const data = await res.json();
    const feature = data?.features?.[0]?.attributes;

    if (!feature) {
      const noData: FemaRiskResult = {
        status: "not_available",
        overallRiskScore: 0,
        floodRiskScore: 0,
        wildfireRiskScore: 0,
        earthquakeRiskScore: 0,
        hurricaneRiskScore: 0,
        tornadoRiskScore: 0,
        overallRiskLabel: "Very Low",
        source: "fema_nri",
        tractFips: fullTract,
      };
      await cacheSet(cacheKey, noData, CACHE_TTL);
      return noData;
    }

    const overallRiskScore =
      typeof feature.RISK_SCORE === "number" ? Math.round(feature.RISK_SCORE) : ratingToScore(feature.RISK_RATNG);

    // Combine coastal + riverine flood (take the higher)
    const coastalFlood = ratingToScore(feature.CFLD_RISKR ?? feature.CFLD_RISKS);
    const riverineFlood = ratingToScore(feature.RFLD_RISKR ?? feature.RFLD_RISKS);
    const floodRiskScore = Math.max(coastalFlood, riverineFlood);

    const result: FemaRiskResult = {
      status: "success",
      overallRiskScore,
      floodRiskScore,
      wildfireRiskScore: ratingToScore(feature.WFIR_RISKR ?? feature.WFIR_RISKS),
      earthquakeRiskScore: ratingToScore(feature.ERQK_RISKR ?? feature.ERQK_RISKS),
      hurricaneRiskScore: ratingToScore(feature.HRCN_RISKR ?? feature.HRCN_RISKS),
      tornadoRiskScore: ratingToScore(feature.TRND_RISKR ?? feature.TRND_RISKS),
      overallRiskLabel: labelOverall(overallRiskScore),
      source: "fema_nri",
      tractFips: fullTract,
    };

    await cacheSet(cacheKey, result, CACHE_TTL);
    return result;
  } catch (e: any) {
    console.error("[fema] Error:", e?.message || e);
    return emptyResult(fullTract, e?.message || "fetch failed");
  }
}

function emptyResult(tractFips: string, error: string): FemaRiskResult {
  return {
    status: "error",
    overallRiskScore: 0,
    floodRiskScore: 0,
    wildfireRiskScore: 0,
    earthquakeRiskScore: 0,
    hurricaneRiskScore: 0,
    tornadoRiskScore: 0,
    overallRiskLabel: "Very Low",
    source: "fema_nri",
    tractFips,
    error,
  };
}
