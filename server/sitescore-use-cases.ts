/**
 * SiteScore Use-Case Configuration
 *
 * Maps each supported business vertical to:
 *   - Google Places search keywords + place type (for competition sweep)
 *   - Smart relevance filters (so a cafe query doesn't return a museum)
 *   - Per-vertical density tolerance (downtown coffee tolerates more rivals than rural daycare)
 *   - Weight profile across the 8 SiteScore subscores
 *   - Anchor co-tenants whose nearby presence LIFTS the score
 *   - Vertical-specific hard rules (e.g. cannabis legality, school buffer)
 *   - Lease cost benchmark mode (residential FMR vs commercial wage proxy)
 *
 * Used by the SiteScore engine to score ANY US address for ANY vertical.
 */

export type UseCaseId =
  | "restaurant"
  | "retail"
  | "coffee"
  | "gym"
  | "daycare"
  | "dispensary"
  | "real_estate"
  | "salon"
  | "laundromat"
  | "opl"
  | "auto_repair"
  | "body_shop"
  | "hotel"
  | "dry_cleaner"
  | "convenience_store"
  | "general";

export interface RelevanceFilter {
  // A candidate place is INCLUDED only if BOTH:
  //   1. At least one of place.types matches `requiredAnyType` (if defined)
  //      OR the place name matches `requireNameRegex` (if defined)
  //   2. None of place.types matches `excludeAnyType`
  //      AND name does NOT match `excludeNameRegex`
  requiredAnyType?: string[]; // place.types must include at least one
  requireNameRegex?: RegExp; // OR name must match this
  excludeAnyType?: string[]; // exclude if any of place.types matches
  excludeNameRegex?: RegExp; // exclude if name matches
}

export interface UseCaseConfig {
  id: UseCaseId;
  label: string;
  description: string;
  // Google Places keyword(s) for nearby competition search
  competitionKeywords: string[];
  // Google Places `type` (preferred when defined — most authoritative)
  competitionPlaceType?: string;
  // Smart filter applied AFTER Places returns results
  relevance: RelevanceFilter;
  // Anchor co-tenants whose presence within 0.5 mi LIFTS the score
  anchorTenants: string[];
  // How many direct competitors per 1mi a "normal" market supports (at ~5k daytime pop)
  // Engine scales this up as daytime population rises.
  densityTolerance: number;
  // Subscore weights — must sum to 1.0
  weights: {
    demographics: number;
    daytimePopulation: number;
    competition: number;
    walkability: number;
    risk: number;
    leaseAffordability: number;
    energyCost: number;
    visibilityAccess: number;
  };
  // Lease cost benchmark mode:
  //   "residential_fmr" → use HUD FMR (good for residential verticals like daycare, real estate, laundromat)
  //   "commercial_wage" → use BLS county avg wage as commercial $/sqft proxy
  leaseBenchmark: "residential_fmr" | "commercial_wage";
  // Hard rules — score is capped or zeroed if these fail
  hardRules?: {
    requiresCannabisLegal?: boolean;
    requiresLowFloodRisk?: boolean;
    requiresSchoolParkBuffer?: { distanceFeet: number; types: string[] }; // dispensary buffer
  };
  // Use-case-specific notes for the AI narrative
  narrativeFocus: string;
}

const CONFIGS: Record<UseCaseId, UseCaseConfig> = {
  restaurant: {
    id: "restaurant",
    label: "Restaurant",
    description: "Sit-down or fast-casual restaurant",
    competitionKeywords: ["restaurant"],
    competitionPlaceType: "restaurant",
    relevance: {
      requiredAnyType: ["restaurant", "meal_takeaway", "meal_delivery"],
      excludeAnyType: ["lodging", "grocery_or_supermarket", "convenience_store", "gas_station", "tourist_attraction", "museum", "park"],
      excludeNameRegex: /\b(hotel|motel|inn|grocery|supermarket|gas|fuel|station|museum|center|theatre|theater)\b/i,
    },
    anchorTenants: ["Whole Foods", "Trader Joe's", "Target", "Costco", "Apple Store", "movie theater"],
    densityTolerance: 6,
    weights: {
      demographics: 0.12,
      daytimePopulation: 0.25,
      competition: 0.18,
      walkability: 0.15,
      risk: 0.05,
      leaseAffordability: 0.1,
      energyCost: 0.05,
      visibilityAccess: 0.1,
    },
    leaseBenchmark: "commercial_wage",
    narrativeFocus: "lunch + dinner traffic patterns, competitor saturation, parking, visibility from arterial roads",
  },

  coffee: {
    id: "coffee",
    label: "Coffee Shop",
    description: "Coffee shop, espresso bar, or cafe",
    competitionKeywords: ["coffee shop", "cafe", "espresso"],
    competitionPlaceType: "cafe",
    relevance: {
      // Either place is typed cafe/bakery, OR name actually has coffee words
      requiredAnyType: ["cafe", "bakery"],
      requireNameRegex: /(coffee|cafe|caf[ée]|espresso|brew|roast|java|latte)/i,
      excludeAnyType: ["lodging", "tourist_attraction", "museum", "park", "school", "hospital", "library", "city_hall"],
      excludeNameRegex: /\b(hotel|motel|museum|center|visitor|theatre|theater|library|school|hospital|park)\b/i,
    },
    anchorTenants: ["Whole Foods", "Trader Joe's", "Apple Store", "Target"],
    densityTolerance: 4,
    weights: {
      demographics: 0.1,
      daytimePopulation: 0.3,
      competition: 0.15,
      walkability: 0.2,
      risk: 0.03,
      leaseAffordability: 0.07,
      energyCost: 0.05,
      visibilityAccess: 0.1,
    },
    leaseBenchmark: "commercial_wage",
    narrativeFocus: "morning rush worker counts, walkability, nearby office density, commute corridors",
  },

  retail: {
    id: "retail",
    label: "Retail Store",
    description: "Apparel, gifts, specialty retail",
    competitionKeywords: ["clothing store", "specialty store", "boutique"],
    competitionPlaceType: "store",
    relevance: {
      requiredAnyType: ["clothing_store", "shoe_store", "electronics_store", "book_store", "jewelry_store", "home_goods_store", "furniture_store", "department_store", "shopping_mall"],
      excludeAnyType: ["grocery_or_supermarket", "convenience_store", "gas_station", "car_dealer", "supermarket", "drugstore", "pharmacy"],
      excludeNameRegex: /\b(grocery|supermarket|gas|fuel|pharmacy|drugstore|cvs|walgreens|7.eleven|liquor)\b/i,
    },
    anchorTenants: ["Target", "Costco", "Whole Foods", "Apple Store", "Macy's", "Nordstrom"],
    densityTolerance: 5,
    weights: {
      demographics: 0.18,
      daytimePopulation: 0.15,
      competition: 0.15,
      walkability: 0.12,
      risk: 0.05,
      leaseAffordability: 0.15,
      energyCost: 0.05,
      visibilityAccess: 0.15,
    },
    leaseBenchmark: "commercial_wage",
    narrativeFocus: "median income, anchor tenant pull, parking, visibility from main road, lease cost vs sales potential",
  },

  gym: {
    id: "gym",
    label: "Gym / Fitness Studio",
    description: "Gym, yoga studio, boutique fitness",
    competitionKeywords: ["gym", "fitness center", "yoga studio", "crossfit"],
    competitionPlaceType: "gym",
    relevance: {
      requiredAnyType: ["gym", "health"],
      requireNameRegex: /(gym|fitness|yoga|pilates|crossfit|barre|cycle|workout|strength|orangetheory|f45|equinox|planet|lifetime|24.hour)/i,
      excludeAnyType: ["spa", "beauty_salon", "hospital", "doctor", "physiotherapist", "dentist"],
      excludeNameRegex: /\b(spa|massage|salon|hair|nail|skin|chiropractor|physical therapy|rehab|hospital|clinic)\b/i,
    },
    anchorTenants: ["Whole Foods", "Trader Joe's", "Lululemon", "Athleta"],
    densityTolerance: 2,
    weights: {
      demographics: 0.18,
      daytimePopulation: 0.12,
      competition: 0.15,
      walkability: 0.1,
      risk: 0.05,
      leaseAffordability: 0.15,
      energyCost: 0.1,
      visibilityAccess: 0.15,
    },
    leaseBenchmark: "commercial_wage",
    narrativeFocus: "renter percentage, age 25-44 density, disposable income, parking, group-class capacity, competitor box layout",
  },

  daycare: {
    id: "daycare",
    label: "Childcare / Daycare",
    description: "Childcare center, preschool, infant care",
    competitionKeywords: ["daycare", "child care", "preschool", "kindergarten", "montessori"],
    relevance: {
      requireNameRegex: /(daycare|day.care|child.?care|preschool|pre.?k|kinder|montessori|learning.?center|kids|early.learn|infant|toddler|academy|nursery|early.?education)/i,
      excludeAnyType: ["secondary_school", "university"],
      excludeNameRegex: /\b(high school|middle school|college|university|adult)\b/i,
    },
    anchorTenants: ["Whole Foods", "Trader Joe's", "Target", "elementary school"],
    densityTolerance: 1.5,
    weights: {
      demographics: 0.3,
      daytimePopulation: 0.05,
      competition: 0.18,
      walkability: 0.05,
      risk: 0.15,
      leaseAffordability: 0.12,
      energyCost: 0.05,
      visibilityAccess: 0.1,
    },
    leaseBenchmark: "residential_fmr",
    hardRules: { requiresLowFloodRisk: true },
    narrativeFocus: "households with young children, median income, dual-income working families, drop-off/pickup access, outdoor play space, flood risk",
  },

  dispensary: {
    id: "dispensary",
    label: "Cannabis Dispensary",
    description: "Adult-use or medical cannabis dispensary",
    competitionKeywords: ["dispensary", "cannabis", "marijuana"],
    relevance: {
      requireNameRegex: /(dispensary|cannabis|marijuana|weed|thc|cbd|hemp|herb|kush|leaf|green|bud|joint)/i,
      excludeNameRegex: /\b(smoke shop|head shop|vape|tobacco|cigar|hookah)\b/i,
    },
    anchorTenants: [],
    densityTolerance: 1.5,
    weights: {
      demographics: 0.15,
      daytimePopulation: 0.1,
      competition: 0.2,
      walkability: 0.05,
      risk: 0.05,
      leaseAffordability: 0.15,
      energyCost: 0.1,
      visibilityAccess: 0.2,
    },
    leaseBenchmark: "commercial_wage",
    hardRules: {
      requiresCannabisLegal: true,
      // Most states require 1000ft buffer from schools/parks/playgrounds
      requiresSchoolParkBuffer: { distanceFeet: 1000, types: ["school", "primary_school", "secondary_school", "park"] },
    },
    narrativeFocus: "state legality, 1000ft school/park buffer, license availability, parking, visibility, ATM access, security infrastructure",
  },

  real_estate: {
    id: "real_estate",
    label: "Real Estate / Multifamily",
    description: "Multifamily housing investment, single-family rental, real estate office",
    competitionKeywords: ["real estate agency", "property management"],
    competitionPlaceType: "real_estate_agency",
    relevance: {
      requiredAnyType: ["real_estate_agency"],
      excludeAnyType: ["lawyer", "insurance_agency", "accounting"],
    },
    anchorTenants: ["Whole Foods", "Trader Joe's", "Target", "Apple Store"],
    densityTolerance: 4,
    weights: {
      demographics: 0.25,
      daytimePopulation: 0.08,
      competition: 0.05,
      walkability: 0.15,
      risk: 0.15,
      leaseAffordability: 0.2,
      energyCost: 0.04,
      visibilityAccess: 0.08,
    },
    leaseBenchmark: "residential_fmr",
    hardRules: { requiresLowFloodRisk: true },
    narrativeFocus: "median household income trends, renter percentage, household formation, jobs/wage growth (BLS), school quality, flood/wildfire risk, FMR vs purchase price",
  },

  salon: {
    id: "salon",
    label: "Hair Salon / Beauty",
    description: "Hair salon, nail salon, beauty studio",
    competitionKeywords: ["hair salon", "nail salon", "beauty salon"],
    competitionPlaceType: "beauty_salon",
    relevance: {
      requiredAnyType: ["beauty_salon", "hair_care"],
      requireNameRegex: /(salon|barber|hair|nail|beauty|cuts|styles|spa|brow|lash|wax)/i,
      excludeAnyType: ["spa", "physiotherapist", "doctor"],
      excludeNameRegex: /\b(massage therapy|chiropractor|dermatology|medical|clinic)\b/i,
    },
    anchorTenants: ["Whole Foods", "Trader Joe's", "Target", "Sephora", "Ulta"],
    densityTolerance: 4,
    weights: {
      demographics: 0.18,
      daytimePopulation: 0.12,
      competition: 0.15,
      walkability: 0.12,
      risk: 0.04,
      leaseAffordability: 0.18,
      energyCost: 0.06,
      visibilityAccess: 0.15,
    },
    leaseBenchmark: "commercial_wage",
    narrativeFocus: "median income (especially female 25-54), residential density, parking, ample chair count, walk-in visibility",
  },

  laundromat: {
    id: "laundromat",
    label: "Laundromat",
    description: "Coin-op or card-op self-service laundry",
    competitionKeywords: ["laundromat", "laundry", "coin laundry"],
    competitionPlaceType: "laundry",
    relevance: {
      requiredAnyType: ["laundry"],
      requireNameRegex: /(laundr|wash|clean|coin.op|launder|suds|spin|fluff)/i,
      excludeNameRegex: /\b(dry cleaner|alterations|tailor|car wash|pet wash|window)\b/i,
    },
    anchorTenants: ["Dollar Tree", "Dollar General", "Family Dollar", "Walmart", "grocery"],
    densityTolerance: 1.5,
    weights: {
      demographics: 0.2,
      daytimePopulation: 0.05,
      competition: 0.15,
      walkability: 0.1,
      risk: 0.05,
      leaseAffordability: 0.15,
      energyCost: 0.2,
      visibilityAccess: 0.1,
    },
    leaseBenchmark: "residential_fmr",
    narrativeFocus: "renter percentage, multifamily density, utility rates, water cost, competitor saturation, lease length",
  },

  opl: {
    id: "opl",
    label: "On-Premise Laundry (OPL)",
    description: "Hospitality, healthcare, or commercial on-premise / industrial laundry plant",
    competitionKeywords: ["commercial laundry", "industrial laundry", "linen service", "healthcare laundry"],
    competitionPlaceType: "laundry",
    relevance: {
      requireNameRegex: /(commercial|industrial|hospital|healthcare|hotel|linen|opl|on.?premise|cintas|aramark|alsco|unifirst|crown|prudential)/i,
      excludeNameRegex: /\b(coin|self.?serve|wash.?dry.?fold|laundromat|dry cleaner|car wash|pet)\b/i,
    },
    anchorTenants: ["hospital", "hotel", "resort", "medical center", "Marriott", "Hilton", "Hyatt", "HCA", "Ascension"],
    densityTolerance: 1,
    weights: {
      demographics: 0.05,
      daytimePopulation: 0.05,
      competition: 0.15,
      walkability: 0.02,
      risk: 0.08,
      leaseAffordability: 0.20,
      energyCost: 0.30,
      visibilityAccess: 0.15,
    },
    leaseBenchmark: "commercial_wage",
    narrativeFocus: "B2B route service: nearby hotel/hospital bed counts, water + gas rates, plant footprint cost, truck-route access, competitor linen services in trade area",
  },

  auto_repair: {
    id: "auto_repair",
    label: "Auto Repair (General Mechanical)",
    description: "General automotive repair, mechanical, quick-lube, tire shop",
    competitionKeywords: ["auto repair", "mechanic", "auto service", "tire shop", "oil change"],
    competitionPlaceType: "car_repair",
    relevance: {
      requiredAnyType: ["car_repair"],
      requireNameRegex: /(auto|car|mechanic|repair|tire|brake|muffler|oil|lube|service|midas|jiffy|firestone|goodyear|valvoline|pepboys|monro)/i,
      excludeNameRegex: /\b(body shop|collision|paint|dealer|dealership|wash|detail|towing|rental)\b/i,
      excludeAnyType: ["car_dealer", "car_wash", "car_rental"],
    },
    anchorTenants: ["AutoZone", "O'Reilly", "Advance Auto Parts", "NAPA", "Walmart", "Costco"],
    densityTolerance: 4,
    weights: {
      demographics: 0.10,
      daytimePopulation: 0.15,
      competition: 0.18,
      walkability: 0.02,
      risk: 0.05,
      leaseAffordability: 0.15,
      energyCost: 0.05,
      visibilityAccess: 0.30,
    },
    leaseBenchmark: "commercial_wage",
    narrativeFocus: "vehicle ownership rates, daytime commuter traffic, arterial-road visibility, competitor density, bay-count to demand ratio, parts wholesaler proximity",
  },

  body_shop: {
    id: "body_shop",
    label: "Auto Body / Collision Repair",
    description: "Collision repair center, paint and body shop",
    competitionKeywords: ["auto body shop", "collision repair", "auto body", "paint shop"],
    competitionPlaceType: "car_repair",
    relevance: {
      requireNameRegex: /(body|collision|paint|fender|bumper|caliber|service.?king|gerber|crash|abra|maaco)/i,
      excludeNameRegex: /\b(mechanic|tire|oil|lube|brake|muffler|dealership|wash|detail|towing)\b/i,
    },
    anchorTenants: ["AutoZone", "O'Reilly", "insurance agency", "auto dealer", "tow yard"],
    densityTolerance: 2,
    weights: {
      demographics: 0.08,
      daytimePopulation: 0.10,
      competition: 0.20,
      walkability: 0.02,
      risk: 0.05,
      leaseAffordability: 0.20,
      energyCost: 0.10,
      visibilityAccess: 0.25,
    },
    leaseBenchmark: "commercial_wage",
    narrativeFocus: "DRP insurance referral density, collision-frequency demographics, large bay + paint booth footprint, ventilation/zoning, competitor consolidator presence (Caliber, Gerber, Service King)",
  },

  hotel: {
    id: "hotel",
    label: "Hotel / Motel / Lodging",
    description: "Limited-service, full-service, select-service hotel or motel",
    competitionKeywords: ["hotel", "motel", "inn", "resort", "lodging"],
    competitionPlaceType: "lodging",
    relevance: {
      requiredAnyType: ["lodging"],
      requireNameRegex: /(hotel|motel|inn|resort|suites|lodge|hostel|marriott|hilton|hyatt|ihg|holiday inn|hampton|courtyard|residence|fairfield|hampton|comfort|quality|best western|choice|wyndham|la quinta)/i,
      excludeNameRegex: /\b(apartment|rental|airbnb|condo|timeshare|conference center|wedding venue|restaurant only)\b/i,
    },
    anchorTenants: ["airport", "convention center", "hospital", "Whole Foods", "Apple Store", "stadium", "interstate exit"],
    densityTolerance: 4,
    weights: {
      demographics: 0.10,
      daytimePopulation: 0.20,
      competition: 0.20,
      walkability: 0.10,
      risk: 0.05,
      leaseAffordability: 0.05,
      energyCost: 0.10,
      visibilityAccess: 0.20,
    },
    leaseBenchmark: "commercial_wage",
    narrativeFocus: "demand generators (airport, hospital, convention, attractions), highway/interstate access, segment competitor saturation (RevPAR pressure), brand affiliation pull, group vs transient mix",
  },

  dry_cleaner: {
    id: "dry_cleaner",
    label: "Dry Cleaner",
    description: "Dry cleaning plant, drop store, or wet-cleaning operation",
    competitionKeywords: ["dry cleaner", "dry cleaning", "cleaners"],
    competitionPlaceType: "laundry",
    relevance: {
      requireNameRegex: /(dry.?clean|cleaners|tailor|alterations|martinizing|tide|press|shirt)/i,
      excludeNameRegex: /\b(laundromat|coin|self.?serve|car wash|pet|carpet)\b/i,
    },
    anchorTenants: ["Whole Foods", "Trader Joe's", "Starbucks", "office building", "Apple Store", "luxury apartment"],
    densityTolerance: 3,
    weights: {
      demographics: 0.20,
      daytimePopulation: 0.15,
      competition: 0.15,
      walkability: 0.10,
      risk: 0.04,
      leaseAffordability: 0.13,
      energyCost: 0.08,
      visibilityAccess: 0.15,
    },
    leaseBenchmark: "commercial_wage",
    narrativeFocus: "white-collar income, professional employment density, residential affluence, competitor saturation, drive-by visibility, route delivery feasibility",
  },

  convenience_store: {
    id: "convenience_store",
    label: "Convenience Store / Gas Station",
    description: "C-store, gas station, fuel and food",
    competitionKeywords: ["convenience store", "gas station", "fuel"],
    competitionPlaceType: "convenience_store",
    relevance: {
      requiredAnyType: ["convenience_store", "gas_station"],
      requireNameRegex: /(7.?eleven|wawa|sheetz|circle.?k|quiktrip|qt|racetrac|speedway|casey|kwik|stop|shop|mart|express|station|fuel|gas|food)/i,
      excludeNameRegex: /\b(grocery|supermarket|liquor|smoke shop|vape|dispensary|car wash|repair)\b/i,
    },
    anchorTenants: ["interstate exit", "highway", "Walmart", "Home Depot", "stadium", "office park"],
    densityTolerance: 5,
    weights: {
      demographics: 0.10,
      daytimePopulation: 0.20,
      competition: 0.20,
      walkability: 0.05,
      risk: 0.10,
      leaseAffordability: 0.10,
      energyCost: 0.10,
      visibilityAccess: 0.15,
    },
    leaseBenchmark: "commercial_wage",
    narrativeFocus: "commuter traffic counts, intersection visibility, fuel-brand pull, foodservice differentiation, theft/safety risk, competing c-stores within 1mi",
  },

  general: {
    id: "general",
    label: "General Business",
    description: "Generic business — balanced weighting",
    competitionKeywords: ["business"],
    relevance: {},
    anchorTenants: ["Whole Foods", "Target", "Costco"],
    densityTolerance: 3,
    weights: {
      demographics: 0.15,
      daytimePopulation: 0.15,
      competition: 0.15,
      walkability: 0.12,
      risk: 0.08,
      leaseAffordability: 0.12,
      energyCost: 0.08,
      visibilityAccess: 0.15,
    },
    leaseBenchmark: "commercial_wage",
    narrativeFocus: "balanced view of demographics, competition, accessibility, risk, and cost",
  },
};

export function getUseCaseConfig(id: UseCaseId): UseCaseConfig {
  return CONFIGS[id] || CONFIGS.general;
}

export function listUseCases(): Array<{ id: UseCaseId; label: string; description: string }> {
  return Object.values(CONFIGS).map((c) => ({ id: c.id, label: c.label, description: c.description }));
}

// States where adult-use cannabis is legal (recreational) as of April 2026
const CANNABIS_LEGAL_STATES = new Set([
  "AK", "AZ", "CA", "CO", "CT", "DE", "DC", "IL", "ME", "MD", "MA",
  "MI", "MN", "MO", "MT", "NV", "NJ", "NM", "NY", "OH", "OR", "RI",
  "VT", "VA", "WA",
]);

export function isCannabisLegal(stateAbbr: string): boolean {
  return CANNABIS_LEGAL_STATES.has(stateAbbr.toUpperCase());
}
