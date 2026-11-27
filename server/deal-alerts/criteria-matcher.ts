/**
 * Deal Alerts criteria matcher.
 *
 * A "buy box" lives in `saved_alerts.criteria` (jsonb) when
 * `alert_type = 'deal_alert'`. Shape is flexible but expected fields:
 *   {
 *     sourceTypes?: ('laundromat'|'equipment')[],   // default ['laundromat']
 *     states?: string[],            // 2-letter codes, case-insensitive
 *     cities?: string[],            // case-insensitive substring
 *     zips?: string[],              // exact match on first 5 chars
 *     minPrice?: number,
 *     maxPrice?: number,
 *     minCleanbiGrade?: 'A'|'B'|'C'|'D',
 *     keywords?: string[],          // any-of substring match on title+description
 *   }
 *
 * Match returns 0-100 score plus list of human-readable reasons. A listing
 * is considered a match when score >= 50 (i.e., satisfies hard filters).
 *
 * Hard filters (each contributes pass/fail; failure = 0 score):
 *   - state, zip, maxPrice, minPrice
 * Soft signals (boost the score):
 *   - city match, keyword hit, CLEANBI grade ≥ threshold
 */

const GRADE_RANK: Record<string, number> = { A: 5, B: 4, C: 3, D: 2, F: 1 };

export interface BuyBoxCriteria {
  sourceTypes?: Array<"laundromat" | "equipment">;
  states?: string[];
  cities?: string[];
  zips?: string[];
  minPrice?: number;
  maxPrice?: number;
  minCleanbiGrade?: "A" | "B" | "C" | "D";
  keywords?: string[];
}

export interface ListingShape {
  id: string;
  sourceTable: "marketplace_listings" | "equipment_listings";
  title: string | null;
  description: string | null;
  price: number | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  cleanbiGrade?: string | null;
  category?: string | null;
  createdAt: Date;
}

export interface MatchResult {
  match: boolean;
  score: number;
  reasons: string[];
}

export function matches(listing: ListingShape, criteria: BuyBoxCriteria): MatchResult {
  const reasons: string[] = [];
  let score = 0;

  // sourceType filter — gate first
  const wantedSources = criteria.sourceTypes && criteria.sourceTypes.length
    ? criteria.sourceTypes
    : ["laundromat"];
  const listingType: "laundromat" | "equipment" =
    listing.sourceTable === "equipment_listings" ? "equipment" : "laundromat";
  if (!wantedSources.includes(listingType)) {
    return { match: false, score: 0, reasons: ["wrong_source_type"] };
  }
  score += 10;

  // State (hard filter when supplied)
  if (criteria.states?.length) {
    const ls = (listing.state || "").toUpperCase().trim();
    const want = criteria.states.map(s => s.toUpperCase().trim());
    if (!ls || !want.includes(ls)) return { match: false, score: 0, reasons: ["state_miss"] };
    reasons.push(`State ${ls} matches`);
    score += 25;
  }

  // ZIP (hard filter when supplied)
  if (criteria.zips?.length) {
    const lz = (listing.zipCode || "").slice(0, 5);
    const want = criteria.zips.map(z => z.slice(0, 5));
    if (!lz || !want.includes(lz)) return { match: false, score: 0, reasons: ["zip_miss"] };
    reasons.push(`ZIP ${lz} matches`);
    score += 25;
  }

  // City — soft signal (substring, case-insensitive)
  if (criteria.cities?.length) {
    const lc = (listing.city || "").toLowerCase();
    const hit = criteria.cities.find(c => lc.includes(c.toLowerCase()));
    if (hit) {
      reasons.push(`City "${hit}" matches`);
      score += 15;
    } else if (!criteria.states?.length && !criteria.zips?.length) {
      // If city was the ONLY geo filter and missed, fail.
      return { match: false, score: 0, reasons: ["city_miss"] };
    }
  }

  // Price filters (hard)
  if (criteria.maxPrice != null && listing.price != null && listing.price > criteria.maxPrice) {
    return { match: false, score: 0, reasons: ["over_max_price"] };
  }
  if (criteria.minPrice != null && listing.price != null && listing.price < criteria.minPrice) {
    return { match: false, score: 0, reasons: ["under_min_price"] };
  }
  if (criteria.maxPrice != null || criteria.minPrice != null) {
    if (listing.price != null) {
      reasons.push(`Price $${Number(listing.price).toLocaleString()} in range`);
      score += 20;
    }
  }

  // CLEANBI grade soft signal (only relevant for laundromats)
  if (criteria.minCleanbiGrade && listing.cleanbiGrade) {
    const wantRank = GRADE_RANK[criteria.minCleanbiGrade] ?? 0;
    const haveRank = GRADE_RANK[listing.cleanbiGrade.charAt(0).toUpperCase()] ?? 0;
    if (haveRank >= wantRank) {
      reasons.push(`CLEANBI ${listing.cleanbiGrade} ≥ ${criteria.minCleanbiGrade}`);
      score += 15;
    }
  }

  // Keywords — any-of match on title+description
  if (criteria.keywords?.length) {
    const haystack = `${listing.title || ""} ${listing.description || ""}`.toLowerCase();
    const hit = criteria.keywords.find(k => haystack.includes(k.toLowerCase()));
    if (hit) {
      reasons.push(`Keyword "${hit}" found`);
      score += 10;
    }
  }

  if (reasons.length === 0) {
    // No criteria provided → don't spam users with random listings.
    return { match: false, score: 0, reasons: ["no_criteria"] };
  }

  return { match: score >= 50, score: Math.min(100, score), reasons };
}
