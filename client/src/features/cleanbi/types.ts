/**
 * Shared TypeScript interfaces for the CLEANBI Explorer feature.
 * Pure types only — no React or JSX imports.
 */

export interface AnalysisResult {
  id?: string;
  address: string;
  lat: number;
  lng: number;
  cleanbiScore: number;
  grade: string;
  competitorCount: number;
  populationDensity: number;
  medianIncome: number;
  trafficScore: number;
  opportunityLevel:
    | "goldmine"
    | "promising"
    | "moderate"
    | "saturated"
    | "oversaturated";
  walkScore?: number;
  walkDescription?: string;
  transitScore?: number | null;
  transitDescription?: string | null;
  bikeScore?: number | null;
  bikeDescription?: string | null;
  // CLEANBI v4.1: red-flag overrides (only populated when caller-supplied
  // financial/lease/utility input triggers a hard rule). Free explorer flow
  // never populates these — they come through the master-score path.
  criticalFlags?: Array<{
    code: string;
    severity: "critical" | "warning";
    factor: string;
    message: string;
    value: number;
    threshold: number;
    scoreCap?: number;
  }>;
  gradeCap?: number;
  gradeCapApplied?: boolean;
  rawScoreBeforeCap?: number;
  // Set only on anonymous responses by server/routes.ts: count of real data
  // points stripped from the payload, used to drive the dynamic
  // "N more data points locked" headline on the paywall overlay.
  lockedFieldCount?: number;
  paidOfferId?: "cleanbi_quick_look" | "cleanbi_full_report";
}

export interface DataQuality {
  overallConfidence: number;
  sourcesUsed: string[];
  fallbacksApplied: string[];
  tierUnlockedFeatures: string[];
}

export interface PropertyData {
  assessedValue: number;
  marketValue: number;
  yearBuilt: number;
  buildingSqFt: number;
  propertyType: string;
  taxAmount: number;
  dataSource: string;
  dataConfidence: number;
}

export interface Competitor {
  id: string;
  name: string;
  lat: number;
  lng: number;
  rating: number;
  reviewCount: number;
  distance: number;
}

export interface RecentGrade {
  address: string;
  businessName?: string;
  grade: string;
  score: number;
  timestamp: number;
}

export interface ListingData {
  title?: string;
  askingPrice?: number;
  annualRevenue?: number;
  cashFlow?: number;
  sqft?: number;
  fullAddress?: string;
  city?: string;
  state?: string;
  confidence: number;
  url: string;
  source: string;
  suggestedAddress?: string;
  priceToRevenueMultiple?: number;
  priceToCashFlowMultiple?: number;
  verdict?: string;
  verdictLabel?: string;
  verdictColor?: string;
  analysis?: string;
}

export interface StrategicInsight {
  icon: any;
  title: string;
  detail: string;
  type: "strength" | "opportunity" | "caution";
}
