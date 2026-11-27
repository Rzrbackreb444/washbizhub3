/**
 * SiteScore Engine — orchestrator
 *
 * Scores ANY US address for ANY business vertical by combining:
 *   - Geocoding (Google Maps)
 *   - Census ACS demographics (tract-level)
 *   - Census ACS trade-area population (multi-tract aggregation)
 *   - Census LEHD daytime population
 *   - BLS QCEW county avg wage (commercial lease proxy)
 *   - Google Places competition sweep (smart, vertical-aware)
 *   - Google Places anchor tenant detection (Whole Foods, Target, Costco lift)
 *   - Google walkability proxy (walk + transit + bike)
 *   - FEMA National Risk Index
 *   - HUD Fair Market Rent (residential lease benchmark)
 *   - OpenEI utility rates
 *   - Google Solar API (sunshine + roof)
 *   - Anthropic narrative
 *
 * Returns a 0-100 SiteScore, A/B/C/Needs Work grade, subscores,
 * confidence interval, data-coverage indicator, AI narrative,
 * anchor tenants, and any hard-rule failure flags.
 */

import { geocodeAddress } from "./geocoding-service";
import { enrichWithCensusData, getTractFromCoords } from "./census-data-service";
import { getDaytimePopulation } from "./lehd-daytime-service";
import { getFemaRiskByTract } from "./fema-flood-service";
import { getFairMarketRent } from "./hud-fmr-service";
import { getUtilityRates, getSolarPotential } from "./cleanbi-intelligence-service";
import { getWalkabilityScores } from "./google-walkability-service";
import { findCompetitorsForUseCase, nearbyOfTypes, type AnchorTenantHit } from "./sitescore-competition";
import { generateNarrative, type SiteScoreNarrative } from "./sitescore-narrative";
import { getUseCaseConfig, isCannabisLegal, type UseCaseId, type UseCaseConfig } from "./sitescore-use-cases";
import { getTradeAreaPopulation } from "./sitescore-trade-area";
import { getEmploymentData } from "./bls-employment-service";

export interface SiteScoreReport {
  address: string;
  formattedAddress: string;
  lat: number;
  lng: number;
  useCase: UseCaseId;
  useCaseLabel: string;
  overallScore: number; // 0-100
  grade: "A" | "B" | "C" | "Needs Work";
  gradeColor: string;
  confidenceInterval: { low: number; high: number; confidence: "high" | "medium" | "low" };
  dataCoverage: number; // 0-100 — what % of inputs were successfully sourced
  subscores: {
    demographics: number;
    daytimePopulation: number;
    competition: number;
    walkability: number;
    risk: number;
    leaseAffordability: number;
    energyCost: number;
    visibilityAccess: number;
  };
  facts: {
    population?: number;
    tradeAreaPop1Mi?: number;
    tradeAreaPop3Mi?: number;
    medianIncome?: number;
    renterPercentage?: number;
    medianAge?: number;
    daytimePopulation?: number;
    daytimeBoostRatio?: number;
    workersInArea?: number;
    competitorsWithin1Mi?: number;
    competitorsWithin3Mi?: number;
    competitorsWithin5Mi?: number;
    avgCompetitorRating?: number;
    competitorsScanned?: number;
    competitorsFilteredOut?: number;
    topCompetitors?: Array<{ name: string; distance?: number; rating?: number; reviews?: number }>;
    anchorTenants?: AnchorTenantHit[];
    walkScore?: number;
    transitScore?: number;
    bikeScore?: number;
    floodRiskScore?: number;
    overallRiskLabel?: string;
    fairMarketRent2BR?: number;
    blsAvgWeeklyWage?: number;
    blsTotalEmployment?: number;
    estimatedLeasePerSqFt?: number;
    utilityRatePerKwh?: number;
    sunshineHours?: number;
    roofAreaSqFt?: number;
  };
  hardRuleFlags: string[];
  dataGaps: string[]; // honest list of what data wasn't available
  narrative: SiteScoreNarrative;
  poweredBy: "WashBizHub";
  generatedAt: string;
}

export async function runSiteScore(addressInput: string, useCaseId: UseCaseId): Promise<SiteScoreReport> {
  const useCase = getUseCaseConfig(useCaseId);

  // 1. Geocode
  const geo = await geocodeAddress(addressInput);
  if (!geo) throw new Error("Could not geocode that address. Try adding city + state.");
  const { lat, lng, formattedAddress, zipCode, state } = geo;

  // 2. Resolve census tract
  const tractInfo = await getTractFromCoords(lat, lng);

  // 3. Conditional: cannabis school/park buffer check (only fires for dispensary use case)
  // CRITICAL: this is a fail-CLOSED safety rule. If the Places lookup fails, we MUST
  // surface the unknown rather than silently treating "no result" as "no schools nearby."
  const needsSchoolBuffer = !!useCase.hardRules?.requiresSchoolParkBuffer;
  const bufferRule = useCase.hardRules?.requiresSchoolParkBuffer;
  let schoolBufferLookupFailed = false;

  // 4. Fan out all data fetches in parallel
  const [
    censusResp,
    tradeAreaResp,
    daytimeResp,
    femaResp,
    hudResp,
    blsResp,
    utilityResp,
    solarResp,
    walkResp,
    competitionResp,
    schoolBufferResp,
  ] = await Promise.all([
    enrichWithCensusData(zipCode, state, { lat, lng }).catch((e) => ({ success: false, data: null, source: "error", error: e?.message })),
    getTradeAreaPopulation(lat, lng).catch(() => null),
    tractInfo
      ? getDaytimePopulation(tractInfo.state, tractInfo.county, tractInfo.tract).catch(() => null)
      : Promise.resolve(null),
    tractInfo
      ? getFemaRiskByTract(tractInfo.state, tractInfo.county, tractInfo.tract).catch(() => null)
      : Promise.resolve(null),
    zipCode ? getFairMarketRent(zipCode, state).catch(() => null) : Promise.resolve(null),
    tractInfo
      ? getEmploymentData(`${tractInfo.state}${tractInfo.county}`).catch(() => null)
      : Promise.resolve(null),
    getUtilityRates(lat, lng, zipCode).catch(() => null),
    getSolarPotential(lat, lng).catch(() => null),
    getWalkabilityScores(lat, lng).catch(() => null),
    findCompetitorsForUseCase(lat, lng, useCase, 5).catch(() => null),
    needsSchoolBuffer && bufferRule
      ? nearbyOfTypes(lat, lng, bufferRule.types, Math.round(bufferRule.distanceFeet * 0.3048)).catch(() => {
          schoolBufferLookupFailed = true;
          return null; // distinct from [] — null means "lookup failed", [] means "confirmed empty"
        })
      : Promise.resolve([]),
  ]);

  // 5. Track data coverage + dataGaps for honesty.
  // Single source of truth per category — no double-counting.
  const dataGaps: string[] = [];
  let coverageHits = 0;
  const coverageTotal = 8;

  if (censusResp?.success) coverageHits++; else dataGaps.push("Census demographics unavailable for this tract.");
  if (tradeAreaResp && tradeAreaResp.tractsHit1Mi > 0) coverageHits++; else dataGaps.push("Trade-area population aggregation incomplete.");
  if (daytimeResp?.status === "success") coverageHits++; else dataGaps.push("Daytime worker estimates unavailable.");
  if (femaResp?.status === "success") coverageHits++; else dataGaps.push("FEMA risk data unavailable for this tract.");

  // Lease coverage: branched ONCE based on this vertical's lease benchmark — no double count.
  const isCommercialLease = useCase.leaseBenchmark === "commercial_wage";
  if (isCommercialLease) {
    if (blsResp?.avgWeeklyWage) coverageHits++;
    else dataGaps.push("BLS county wage data unavailable for commercial lease estimate.");
  } else {
    if (hudResp?.status === "success") coverageHits++;
    else dataGaps.push("HUD Fair Market Rent unavailable for this ZIP.");
  }

  if (utilityResp && (utilityResp as any).status !== "error") coverageHits++; else dataGaps.push("Utility rate data unavailable.");
  if (walkResp && walkResp.status === "success") coverageHits++; else dataGaps.push("Walkability scores unavailable.");

  // Competition only counts as data coverage if the sweep actually returned a population
  // of candidates to evaluate (even if all were filtered as irrelevant — the API call worked).
  if (competitionResp && typeof competitionResp.totalCandidatesScanned === "number" && competitionResp.totalCandidatesScanned > 0) {
    coverageHits++;
  } else {
    dataGaps.push("Competition sweep returned no candidates — Google Places may be unavailable.");
  }

  // Cannabis buffer lookup failure is a separate data-quality concern (not a coverage source)
  if (needsSchoolBuffer && schoolBufferLookupFailed) {
    dataGaps.push("School/park buffer lookup failed — cannot verify dispensary buffer compliance.");
  }

  const dataCoverage = Math.round((coverageHits / coverageTotal) * 100);

  // 6. Calculate each subscore
  const census = censusResp?.success ? (censusResp.data as any) : null;
  const subscores = {
    demographics: scoreDemographics(census, tradeAreaResp, useCase),
    daytimePopulation: scoreDaytime(daytimeResp, useCase),
    competition: scoreCompetition(competitionResp, daytimeResp, useCase),
    walkability: scoreWalkability(walkResp),
    risk: scoreRisk(femaResp),
    leaseAffordability: scoreLease(hudResp, blsResp, census, useCase),
    energyCost: scoreEnergy(utilityResp),
    visibilityAccess: scoreVisibility(solarResp, walkResp, competitionResp),
  };

  // 7. Weighted overall score
  const w = useCase.weights;
  let overallScore =
    subscores.demographics * w.demographics +
    subscores.daytimePopulation * w.daytimePopulation +
    subscores.competition * w.competition +
    subscores.walkability * w.walkability +
    subscores.risk * w.risk +
    subscores.leaseAffordability * w.leaseAffordability +
    subscores.energyCost * w.energyCost +
    subscores.visibilityAccess * w.visibilityAccess;

  // 8. Apply hard rules
  const hardRuleFlags: string[] = [];

  if (useCase.hardRules?.requiresCannabisLegal && state) {
    if (!isCannabisLegal(state)) {
      hardRuleFlags.push(`Cannabis is not legal for adult-use in ${state} — this site cannot operate as a recreational dispensary.`);
      overallScore = Math.min(overallScore, 25);
    }
  }

  if (useCase.hardRules?.requiresLowFloodRisk && femaResp?.status === "success") {
    if (femaResp.floodRiskScore >= 70) {
      hardRuleFlags.push(`High FEMA flood risk (${femaResp.floodRiskScore}/100) — insurance and safety risk for this use case.`);
      overallScore = Math.min(overallScore, 55);
    }
  }

  // Cannabis school/park buffer hard rule — FAIL CLOSED.
  // If the lookup itself failed, we surface a "could not verify" warning AND cap the
  // score, because we cannot confirm compliance and selling cannabis next to a school
  // is a regulatory non-starter that would block the project entirely.
  if (needsSchoolBuffer && bufferRule) {
    if (schoolBufferLookupFailed || schoolBufferResp === null) {
      hardRuleFlags.push(
        `Could not verify school/park buffer (${bufferRule.distanceFeet}ft required for cannabis dispensaries) — Google Places lookup failed. Manual verification required before site selection.`
      );
      overallScore = Math.min(overallScore, 50);
    } else if (Array.isArray(schoolBufferResp) && schoolBufferResp.length > 0) {
      const closest = schoolBufferResp[0];
      hardRuleFlags.push(
        `Buffer rule violation: ${closest.name} (${closest.type}) is ${closest.distanceMeters}m away — most jurisdictions require ${bufferRule.distanceFeet}ft (${Math.round(bufferRule.distanceFeet * 0.3048)}m) buffer from schools/parks for cannabis dispensaries.`
      );
      overallScore = Math.min(overallScore, 30);
    }
  }

  // Anchor tenant boost — if anchor tenant detected within 0.5mi, lift score by 3-5 pts
  const anchorTenants = competitionResp?.anchorTenants || [];
  if (anchorTenants.length > 0) {
    const anchorBoost = Math.min(5, anchorTenants.length * 2);
    overallScore = Math.min(100, overallScore + anchorBoost);
  }

  overallScore = Math.max(0, Math.min(100, Math.round(overallScore * 10) / 10));

  // 9. Confidence interval — wider when data coverage is lower
  const coverageGap = 100 - dataCoverage;
  const ciWidth = Math.round(2 + (coverageGap / 100) * 12); // 2-14
  const confidence: "high" | "medium" | "low" =
    dataCoverage >= 80 ? "high" : dataCoverage >= 55 ? "medium" : "low";

  const grade = getGrade(overallScore);
  const gradeColor = getGradeColor(grade);

  // 10. Compute estimated commercial lease $/sqft from BLS (for facts block)
  const estimatedLeasePerSqFt = blsResp?.avgWeeklyWage
    ? Math.round((blsResp.avgWeeklyWage * 52) / 1000)
    : undefined;

  // 11. Build facts block
  const facts: SiteScoreReport["facts"] = {
    population: census?.population,
    tradeAreaPop1Mi: tradeAreaResp?.population1Mi,
    tradeAreaPop3Mi: tradeAreaResp?.population3Mi,
    medianIncome: census?.medianHouseholdIncome,
    renterPercentage: census?.renterPercentage,
    medianAge: census?.medianAge,
    daytimePopulation: daytimeResp?.daytimePopulation,
    daytimeBoostRatio: daytimeResp?.daytimeBoostRatio,
    workersInArea: daytimeResp?.workersInArea,
    competitorsWithin1Mi: competitionResp?.within1Mi,
    competitorsWithin3Mi: competitionResp?.within3Mi,
    competitorsWithin5Mi: competitionResp?.within5Mi,
    avgCompetitorRating: competitionResp?.avgRating,
    competitorsScanned: competitionResp?.totalCandidatesScanned,
    competitorsFilteredOut: competitionResp?.filteredOutCount,
    topCompetitors: competitionResp?.competitors?.slice(0, 5).map((c) => ({
      name: c.name,
      distance: c.distance,
      rating: c.rating,
      reviews: c.reviewCount,
    })),
    anchorTenants,
    walkScore: walkResp?.walkScore,
    transitScore: walkResp?.transitScore ?? undefined,
    bikeScore: walkResp?.bikeScore ?? undefined,
    floodRiskScore: femaResp?.floodRiskScore,
    overallRiskLabel: femaResp?.overallRiskLabel,
    fairMarketRent2BR: hudResp?.twoBedroom,
    blsAvgWeeklyWage: blsResp?.avgWeeklyWage,
    blsTotalEmployment: blsResp?.totalEmployment,
    estimatedLeasePerSqFt,
    utilityRatePerKwh: (utilityResp as any)?.electricityRate,
    sunshineHours: (solarResp as any)?.annualSunshineHours,
    roofAreaSqFt: (solarResp as any)?.roofAreaSqFt,
  };

  // 12. AI narrative
  const narrative = await generateNarrative({
    address: formattedAddress || addressInput,
    useCase,
    overallScore,
    grade,
    subscores: subscores as any,
    facts: {
      population: facts.tradeAreaPop1Mi || facts.population,
      medianIncome: facts.medianIncome,
      daytimePopulation: facts.daytimePopulation,
      daytimeBoostRatio: facts.daytimeBoostRatio,
      competitorsWithin1Mi: facts.competitorsWithin1Mi,
      competitorsWithin3Mi: facts.competitorsWithin3Mi,
      avgCompetitorRating: facts.avgCompetitorRating,
      walkScore: facts.walkScore,
      transitScore: facts.transitScore,
      floodRiskLabel: femaResp?.status === "success" ? labelFlood(femaResp.floodRiskScore) : undefined,
      overallRiskLabel: facts.overallRiskLabel,
      fairMarketRent2BR: facts.fairMarketRent2BR,
      utilityRatePerKwh: facts.utilityRatePerKwh,
      sunshineHours: facts.sunshineHours,
    },
  });

  return {
    address: addressInput,
    formattedAddress: formattedAddress || addressInput,
    lat,
    lng,
    useCase: useCase.id,
    useCaseLabel: useCase.label,
    overallScore,
    grade,
    gradeColor,
    confidenceInterval: {
      low: Math.max(0, Math.round(overallScore - ciWidth)),
      high: Math.min(100, Math.round(overallScore + ciWidth)),
      confidence,
    },
    dataCoverage,
    subscores,
    facts,
    hardRuleFlags,
    dataGaps,
    narrative,
    poweredBy: "WashBizHub",
    generatedAt: new Date().toISOString(),
  };
}

// ============================================================================
// SUBSCORE CALCULATORS
// ============================================================================

function scoreDemographics(census: any, tradeArea: any, useCase: UseCaseConfig): number {
  if (!census) return 50;
  let score = 50;
  const income = census.medianHouseholdIncome || 0;
  const pop = (tradeArea?.population1Mi as number) || census.population || 0;
  const density = census.populationDensity || 0;
  const renterPct = census.renterPercentage || 0;
  const withChildren = census.householdsWithChildren || 0;

  // Income contribution — calibrated per use case
  if (useCase.id === "real_estate" || useCase.id === "retail" || useCase.id === "salon" || useCase.id === "gym") {
    score += clamp((income - 50000) / 1500, -15, 25);
  } else if (useCase.id === "daycare") {
    score += clamp((income - 60000) / 1500, -10, 20);
    score += clamp(withChildren / 10, 0, 15);
  } else if (useCase.id === "laundromat") {
    score += clamp(renterPct - 30, -10, 20);
    score += clamp((50000 - income) / 2000, -5, 10);
  } else {
    score += clamp((income - 45000) / 2000, -10, 20);
  }

  // Population density contribution
  if (density > 5000) score += 8;
  else if (density > 2000) score += 5;
  else if (density > 500) score += 2;
  else score -= 5;

  // Trade-area population (now uses real multi-tract aggregate, not single-tract)
  if (pop > 25000) score += 8;
  else if (pop > 12000) score += 5;
  else if (pop > 5000) score += 2;

  return clamp(score, 0, 100);
}

function scoreDaytime(daytime: any, useCase: UseCaseConfig): number {
  if (!daytime || daytime.status !== "success") return 50;
  let score = 50;
  const ratio = daytime.daytimeBoostRatio || 1;
  const workers = daytime.workersInArea || 0;

  if (useCase.id === "coffee" || useCase.id === "restaurant") {
    if (ratio >= 1.5) score += 35;
    else if (ratio >= 1.2) score += 25;
    else if (ratio >= 1.0) score += 10;
    else score -= 10;
  } else {
    if (ratio >= 1.3) score += 20;
    else if (ratio >= 1.0) score += 10;
    else score -= 5;
  }

  if (workers > 5000) score += 10;
  else if (workers > 1000) score += 5;

  return clamp(score, 0, 100);
}

/**
 * Vertical-aware competition scoring.
 *
 * Uses the use case's `densityTolerance` (how many competitors per 1mi a
 * "normal" market for THIS vertical supports at ~5k daytime population)
 * and scales it up by the actual daytime population. So 9 coffee shops
 * within 1mi of downtown Austin (50k+ daytime workers) is no longer scored
 * as catastrophic — it's expected.
 */
function scoreCompetition(comp: any, daytime: any, useCase: UseCaseConfig): number {
  if (!comp) return 50;
  const within1 = comp.within1Mi || 0;
  const within3 = comp.within3Mi || 0;
  const within5 = comp.within5Mi || 0;
  const avgRating = comp.avgRating || 0;
  const lowRated = comp.lowRatedCount || 0;
  const highRated = comp.highRatedCount || 0;

  // Daytime adjustment: dense business districts can absorb more competitors
  const daytimePop = daytime?.daytimePopulation || daytime?.workersInArea || 5000;
  const daytimeMultiplier = Math.max(1, Math.min(4, daytimePop / 5000));
  const adjustedTolerance = useCase.densityTolerance * daytimeMultiplier;

  let score = 75;

  // Penalty: only count competitors ABOVE the adjusted tolerance
  const oversupply1 = Math.max(0, within1 - adjustedTolerance);
  const oversupply3 = Math.max(0, within3 - adjustedTolerance * 3);
  score -= oversupply1 * 6;
  score -= oversupply3 * 1.2;

  // Underserved bonus — true white space
  if (within1 === 0 && within3 < 2) score += 18;
  else if (within1 <= 1 && within3 <= 3) score += 8;

  // Quality adjustments — weak incumbents = opportunity
  if (avgRating > 0 && avgRating < 3.8 && within1 >= 1) score += 10;
  if (lowRated >= 2) score += 6;
  // Strong incumbents in saturated market = harder to break in
  if (avgRating >= 4.5 && within1 >= 3) score -= 8;
  if (highRated >= 4 && within1 >= 4) score -= 6;

  // Some verticals (gym, daycare, dispensary) really dislike ANY direct competition within 1mi
  if (["gym", "daycare", "dispensary", "laundromat"].includes(useCase.id) && within1 >= 3) {
    score -= 5;
  }

  return clamp(score, 0, 100);
}

function scoreWalkability(walk: any): number {
  if (!walk || walk.status !== "success") return 50;
  const w = walk.walkScore || 0;
  const t = walk.transitScore || 0;
  const b = walk.bikeScore || 0;
  return clamp(w * 0.6 + t * 0.3 + b * 0.1, 0, 100);
}

function scoreRisk(fema: any): number {
  if (!fema || fema.status !== "success") return 70;
  return clamp(100 - fema.overallRiskScore, 0, 100);
}

/**
 * Vertical-aware lease scoring.
 *
 * For RESIDENTIAL verticals (real_estate, daycare, laundromat) — uses HUD FMR.
 *   Lower rent burden = better.
 *
 * For COMMERCIAL verticals (restaurant, coffee, retail, etc) — uses BLS county
 *   avg weekly wage as a $/sqft commercial rent proxy. Markets with higher
 *   wages tend to have higher commercial rents (rough but defensible — the
 *   confidence interval already widens when this is the only source).
 */
function scoreLease(hud: any, bls: any, census: any, useCase: UseCaseConfig): number {
  if (useCase.leaseBenchmark === "residential_fmr") {
    if (!hud || hud.status !== "success") return 50;
    const fmr = hud.twoBedroom || hud.averageRent || 0;
    const income = census?.medianHouseholdIncome || 0;
    if (!income || !fmr) return 50;
    const burden = (fmr * 12) / income;
    if (burden < 0.2) return 90;
    if (burden < 0.3) return 75;
    if (burden < 0.4) return 55;
    if (burden < 0.5) return 35;
    return 20;
  }

  // Commercial: use BLS wage proxy
  if (!bls?.avgWeeklyWage) return 50;
  const annualWage = bls.avgWeeklyWage * 52;
  // Empirical proxy: in many US metros, commercial $/sqft/yr ≈ avg annual wage / 1000
  // (Manhattan $80k wage ≈ $80/sqft, Mississippi $35k wage ≈ $35/sqft)
  const estPerSqFt = annualWage / 1000;
  if (estPerSqFt < 22) return 92;
  if (estPerSqFt < 30) return 80;
  if (estPerSqFt < 40) return 65;
  if (estPerSqFt < 55) return 48;
  if (estPerSqFt < 75) return 32;
  return 20;
}

function scoreEnergy(utility: any): number {
  if (!utility || (utility as any).status === "error") return 50;
  const rate = (utility as any).electricityRate || 0;
  if (!rate) return 50;
  if (rate < 0.1) return 90;
  if (rate < 0.13) return 75;
  if (rate < 0.16) return 60;
  if (rate < 0.20) return 45;
  if (rate < 0.25) return 30;
  return 20;
}

/**
 * Visibility/access scoring with anchor tenant boost.
 * Anchor co-tenants like Whole Foods, Target, Costco within 0.5mi mean
 * the location has REAL retail-grade visibility and traffic patterns.
 */
function scoreVisibility(solar: any, walk: any, comp: any): number {
  let score = 60;

  // Solar API confirms a real, measurable building
  if (solar && (solar as any).status !== "error" && (solar as any).hasSolarPotential) {
    score += 12;
    const roof = (solar as any).roofAreaSqFt || 0;
    if (roof > 5000) score += 8;
    else if (roof > 2000) score += 4;
  }

  // Walkability signals visible commercial access
  if (walk?.walkScore && walk.walkScore > 70) score += 12;
  else if (walk?.walkScore && walk.walkScore > 50) score += 8;

  // Anchor tenant boost — strongest visibility signal
  const anchors = comp?.anchorTenants?.length || 0;
  if (anchors >= 2) score += 12;
  else if (anchors === 1) score += 7;

  return clamp(score, 0, 100);
}

// ============================================================================
// HELPERS
// ============================================================================

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function getGrade(score: number): "A" | "B" | "C" | "Needs Work" {
  if (score >= 85) return "A";
  if (score >= 70) return "B";
  if (score >= 55) return "C";
  return "Needs Work";
}

function getGradeColor(grade: string): string {
  switch (grade) {
    case "A": return "#22C55E";
    case "B": return "#A3E635";
    case "C": return "#FBBF24";
    default: return "#C8A661";
  }
}

function labelFlood(score: number): string {
  if (score >= 80) return "Very High";
  if (score >= 65) return "High";
  if (score >= 40) return "Moderate";
  if (score >= 20) return "Low";
  return "Very Low";
}
