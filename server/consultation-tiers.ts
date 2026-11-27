/**
 * CONSULTATION PRICING — TWO PRODUCTS (2026 single-advisor pivot)
 *
 * 1. THE WASHBIZHUB CONSULTATION ($399, INCLUDED with Pro) — one authoritative
 *    Gemini advisor verdict on a project of any kind (acquisition / new-build /
 *    retool / lease / operate / sell). The qualitative call + negotiation playbook
 *    on top of the numeric tools.
 * 2. FOUNDER REVIEW — RETIRED in the 2026-06 pricing pivot. The only human-touch
 *    tier is now Project Binder ($1,499). The self-service Consultation ($399,
 *    Pro-included) covers the AI verdict; there is no $999 mid-tier any more.
 *
 * The retired $49 / $149 / $499 "council" tiers are gone (they collided with the
 * $129 Acquisition Memo and $499 Doctrine Academy). Prices are the single source
 * of truth in shared/subscription-tiers.ts; checkout uses dynamic price_data.
 *
 * (LARRY_LARSEN_PERSONA below is retained ONLY as internal grounding knowledge
 * for the advisor's prompt — it is NOT a user-facing "panel of experts".)
 */
import {
  CONSULTATION_PRICE_DOLLARS,
} from "@shared/subscription-tiers";

export interface ConsultationTier {
  id: string;
  name: string;
  price: number;
  stripePriceId?: string;
  features: string[];
  includes: {
    cleanbiScore: boolean;
    basicValuation: boolean;
    fullCalculators: boolean;
    expertCount: number;
    competitionHeatmap: boolean;
    pricingOptimizer: boolean;
    footTrafficAnalysis: boolean;
    marketResearch: boolean;
    pdfReport: boolean;
    liveConsultation: boolean;
    posIntegration: boolean;
    ongoingSupport: boolean;
    daveMenzReview: boolean;
  };
  turnaround: string;
  popular?: boolean;
  proIncluded?: boolean;
}

// Larry Larsen Expert Persona - "Laundromat" Larry
export const LARRY_LARSEN_PERSONA = {
  name: "Larry Larsen",
  title: "50-Year Industry Veteran & Risk Strategist",
  company: "Laundromat Larry Consulting",
  expertise: "Five decades of laundromat ownership, high-stakes consulting, and industry education",
  credentials: [
    "Known industry-wide as 'Laundromat Larry'",
    "Directly consulted on 500+ laundromat acquisitions",
    "Trusted strategic advisor to the WashBizHub community",
    "Multi-store owner with 50 years of operational experience"
  ],
  style: "Direct, veteran authority; focuses on mitigating $100k+ operational and lease risks",
  icon: "briefcase",
  specialties: [
    "Deep-Dive Due Diligence for Acquisitions",
    "Predatory Lease Mitigation & Negotiation",
    "Utility-to-Revenue 'Fluff' Detection",
    "Precision Site Selection (Laundry Deserts)",
    "Exit Strategy & Store Valuation Planning"
  ],
  // 2026-06 pricing pivot: Larry's paid advisory menu ($197–$4,997) retired.
  // The persona below is kept ONLY as internal AI grounding knowledge — there
  // are no purchasable Larry services. The only human tier is Project Binder
  // ($1,499); self-service is the Consultation ($399, Pro-included).
  knowledgeBase: {
    redFlags: [
      "Owner unwilling to show tax returns",
      "Declining revenue over 3+ years",
      "Deferred maintenance on equipment",
      "Short lease with no renewal options",
      "High utility costs relative to revenue",
      "Excessive competition within 1 mile",
      "Owner-operated with no employees (hard to replicate)",
      "Cash-only business with no verifiable income"
    ],
    greenFlags: [
      "Consistent revenue growth",
      "Long-term lease with favorable terms",
      "Modern equipment under 7 years old",
      "Established customer base",
      "Strong demographics (apartments, students)",
      "Owner willing to finance portion",
      "Clean and well-maintained facility",
      "Good parking and visibility"
    ],
    valuationRules: [
      "Never pay more than 3x annual cash flow for older equipment",
      "New equipment stores can command 4-5x multiples",
      "Location is worth premium - good demographics add 20-30%",
      "Verify income with utility bills (water = revenue proxy)",
      "Equipment age reduces value: deduct $2K-5K per machine over 10 years",
      "Lease terms matter: 5+ years remaining adds value"
    ],
    negotiationTips: [
      "Always get 90 days due diligence",
      "Request 3 years of tax returns and bank statements",
      "Verify utility bills independently",
      "Negotiate seller financing (10-20% of price)",
      "Include non-compete clause (5 miles, 5 years)",
      "Get equipment maintenance records",
      "Walk the store during peak hours"
    ],
    operationalBestPractices: [
      "Optimal mix: 60% washers, 40% dryers by revenue",
      "Front-load washers outperform top-loads 2:1",
      "Maintain 85%+ equipment uptime",
      "Vend price increases: $0.25 every 18 months",
      "Attendant during peak hours increases revenue 15-20%",
      "Card/mobile payment systems increase average transaction 25%",
      "Regular customers = 80% of revenue"
    ]
  }
};

// Pricing Optimizer Configuration
export interface PricingOptimization {
  timeOfDay: {
    peakHours: string[];
    offPeakHours: string[];
    premiumMultiplier: number;
    discountMultiplier: number;
  };
  machineType: {
    topLoad: { basePrice: number; range: [number, number] };
    frontLoad20lb: { basePrice: number; range: [number, number] };
    frontLoad40lb: { basePrice: number; range: [number, number] };
    frontLoad60lb: { basePrice: number; range: [number, number] };
    dryer30lb: { basePrice: number; range: [number, number] };
    dryer50lb: { basePrice: number; range: [number, number] };
  };
  factors: {
    competition: number;      // -20% to +20% based on local pricing
    demographics: number;     // -10% to +15% based on income
    occupancy: number;        // +10% to +25% during high demand
    dayOfWeek: number;        // weekends may command premium
  };
}

export const DEFAULT_PRICING_CONFIG: PricingOptimization = {
  timeOfDay: {
    peakHours: ["9:00", "10:00", "11:00", "17:00", "18:00", "19:00"],
    offPeakHours: ["6:00", "7:00", "8:00", "21:00", "22:00"],
    premiumMultiplier: 1.15,
    discountMultiplier: 0.85
  },
  machineType: {
    topLoad: { basePrice: 2.50, range: [2.00, 3.50] },
    frontLoad20lb: { basePrice: 3.50, range: [2.75, 4.50] },
    frontLoad40lb: { basePrice: 5.50, range: [4.50, 7.00] },
    frontLoad60lb: { basePrice: 7.50, range: [6.00, 9.50] },
    dryer30lb: { basePrice: 0.25, range: [0.25, 0.50] }, // per 6-8 min
    dryer50lb: { basePrice: 0.50, range: [0.25, 0.75] }
  },
  factors: {
    competition: 0,
    demographics: 0,
    occupancy: 0,
    dayOfWeek: 0
  }
};

// Competition Analysis Configuration
export interface CompetitorData {
  name: string;
  address: string;
  distance: number;
  lat: number;
  lng: number;
  rating?: number;
  reviewCount?: number;
  priceLevel?: number;
  hours?: string;
  amenities?: string[];
  estimatedRevenue?: number;
  threatLevel: "low" | "medium" | "high";
}

export interface CompetitionAnalysis {
  competitors: CompetitorData[];
  marketSaturation: number; // 0-100
  competitionScore: number; // CLEANBI factor
  heatmapData: {
    center: { lat: number; lng: number };
    radius: number;
    density: number;
  };
  recommendations: string[];
}

// Foot Traffic Analysis
export interface FootTrafficData {
  hourlyPattern: { hour: number; volume: number }[];
  dailyPattern: { day: string; volume: number }[];
  peakHours: string[];
  slowHours: string[];
  estimatedDailyVisitors: number;
  estimatedMonthlyCustomers: number;
  conversionRate: number; // % of traffic that enters
}

// ================================================
// CONSULTATION TIERS - ALIGNED WITH PRICING PAGE
// ================================================
export const CONSULTATION_TIERS: ConsultationTier[] = [
  {
    id: 'consultation',
    name: 'The WashBizHub Consultation',
    price: CONSULTATION_PRICE_DOLLARS,
    proIncluded: true,
    popular: true,
    features: [
      'One authoritative verdict — BUY / HOLD / CAUTION / AVOID',
      'Full CLEANBI 17-factor breakdown + valuation context',
      'Market, financial, operations, risk & strategy sections',
      'Negotiation & next-step playbook tailored to your project',
      'Spans acquisition, new-build, retool, lease & operate',
      'Branded PDF report'
    ],
    includes: {
      cleanbiScore: true,
      basicValuation: true,
      fullCalculators: true,
      expertCount: 1,
      competitionHeatmap: true,
      pricingOptimizer: true,
      footTrafficAnalysis: true,
      marketResearch: true,
      pdfReport: true,
      liveConsultation: false,
      posIntegration: false,
      ongoingSupport: false,
      daveMenzReview: false
    },
    turnaround: 'Minutes'
  }
];

// Calculate tier-specific consultation
export function getTierFeatures(tierId: string): ConsultationTier | null {
  return CONSULTATION_TIERS.find(t => t.id === tierId) || null;
}

export function calculateTierPrice(tierId: string, couponCode?: string): number {
  const tier = getTierFeatures(tierId);
  if (!tier) return 0;
  
  let price = tier.price;
  
  // Apply coupon codes
  if (couponCode) {
    const coupons: Record<string, number> = {
      "LAUNCH50": 0.50,      // 50% off launch special
      "DAVE20": 0.20,        // 20% off Dave Menz referral
      "MEMBER15": 0.15,      // 15% off for members
      "FIRST10": 0.10        // 10% first-time discount
    };
    
    const discount = coupons[couponCode.toUpperCase()];
    if (discount) {
      price = price * (1 - discount);
    }
  }
  
  return Math.round(price * 100) / 100;
}
