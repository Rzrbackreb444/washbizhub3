/**
 * LAUNDROMAT CONSULTATION COUNCIL v2.0
 * 
 * Now powered by the FULL WashBizHub intelligence pipeline:
 * - 17-Factor CLEANBI Master Formulas (weighted scoring)
 * - US Census Bureau (demographics, renter %, vacancy, poverty, age)
 * - Census-Derived Property Intelligence (values, market trends, permits)
 * - Walk Score API (walk/transit/bike scores)
 * - OpenEI Utility Rates (commercial $/kWh by ZIP)
 * - Google Solar API (roof potential, energy savings)
 * - Google Places (competitors, ratings, reviews, sentiment)
 * - Kremers Doctrine & C.L.E.A.N. Methodology
 * - CLEANBI Industry Benchmarks (store profiles, vend pricing, TPD)
 * 
 * Expert Personas:
 * 1. Market Analyst - Demographics, competition, location scoring
 * 2. Financial Analyst - Valuation, ROI, cash flow projections  
 * 3. Operations Expert - Equipment efficiency, layout optimization
 * 4. Risk Assessor - Market saturation, economic factors, threats
 * 5. Strategic Advisor - Final synthesis and recommendations
 * 6. Larry Larsen ("Laundromat Larry") - 30+ years industry expertise
 */

import { generateConsultationVerdict, generateAdvisorText } from './gemini';
import { CONSULTATION_TIERS, LARRY_LARSEN_PERSONA, ConsultationTier } from './consultation-tiers';
import { analyzeCompetition, generateHeatmapPoints } from './competition-analyzer';
import { generatePricingStrategy, analyzeFootTraffic, projectOptimizedRevenue, analyzeEquipmentCapacity } from './pricing-optimizer';
import { enrichCLEANBIData, EnrichedCLEANBIData } from './cleanbi-data-enrichment';
import { calculateCLEANBIMasterScore, CLEANBIMasterScore } from './cleanbi-master-formulas';
import { getWalkScore, WalkScoreResult } from './walk-score-service';
import { getFullIntelligenceReport, FullIntelligenceReport } from './cleanbi-intelligence-service';
import { getGrade, getGradeInfo } from '../shared/cleanbi-grades';
import { KREMERS_DOCTRINE, CLEAN_METHODOLOGY, FINANCIAL_BENCHMARKS, LOCATION_ANALYSIS, DUE_DILIGENCE_CHECKLIST, LARRY_LARSEN_WISDOM, EXPERT_KNOWLEDGE_SUMMARY } from './laundromat-bible-knowledge';
import { STORE_SIZE_PROFILES, VEND_PRICING_BY_TIER, TPD_BENCHMARKS, FINANCIAL_BENCHMARKS as CLEANBI_FINANCIAL_BENCHMARKS } from '../shared/cleanbi-benchmarks';

const EXPERT_PERSONAS = {
  marketAnalyst: {
    name: "Dr. Sarah Chen",
    title: "Market Analyst",
    expertise: "Demographics, Competition Analysis, Location Intelligence",
    style: "Data-driven, analytical, focuses on market trends and population dynamics",
    iconName: "BarChart3"
  },
  financialAnalyst: {
    name: "Michael Torres, CFA",
    title: "Financial Analyst", 
    expertise: "Valuation, ROI Projections, Cash Flow Analysis, Deal Structuring",
    style: "Numbers-focused, conservative estimates, emphasizes risk-adjusted returns",
    iconName: "DollarSign"
  },
  operationsExpert: {
    name: "James Williams",
    title: "Operations Expert",
    expertise: "Equipment Efficiency, Layout Optimization, Utility Management",
    style: "Practical, hands-on experience, focuses on operational excellence",
    iconName: "Wrench"
  },
  riskAssessor: {
    name: "Dr. Emily Rodriguez",
    title: "Risk Assessor",
    expertise: "Market Saturation, Economic Factors, Threat Analysis",
    style: "Cautious, identifies potential pitfalls, stress-tests assumptions",
    iconName: "ShieldAlert"
  },
  strategicAdvisor: {
    name: "Robert Anderson",
    title: "Strategic Advisor",
    expertise: "Business Strategy, Investment Decisions, Growth Planning",
    style: "Big-picture thinker, synthesizes all inputs, provides actionable recommendations",
    iconName: "Target"
  },
  larryLarsen: {
    name: "Larry Larsen",
    title: "Industry Expert",
    company: "Laundromat Larry Consulting",
    expertise: "30+ years ownership, 500+ acquisitions consulted, Due Diligence Expert",
    style: "Tells it like it is, practical real-world experience, focuses on avoiding costly mistakes",
    iconName: "HardHat",
    knowledgeBase: LARRY_LARSEN_PERSONA.knowledgeBase
  }
};

export type ConsultationKind =
  | 'acquisition'
  | 'new-build'
  | 'retool'
  | 'lease'
  | 'operate'
  | 'sell';

interface ConsultationInput {
  address: string;
  kind?: ConsultationKind;
  lat?: number;
  lng?: number;
  population?: number;
  medianIncome?: number;
  competitors?: number;
  rentPerSqFt?: number;
  squareFootage?: number;
  walkScore?: number;
  trafficCount?: number;
  monthlyRevenue?: number;
  monthlyRent?: number;
  monthlyExpenses?: number;
  askingPrice?: number;
  downPaymentPercent?: number;
  loanRate?: number;
  loanTerm?: number;
  washers?: number;
  dryers?: number;
  equipmentAge?: number;
  additionalContext?: string;
}

interface ExpertAnalysis {
  expert: typeof EXPERT_PERSONAS[keyof typeof EXPERT_PERSONAS];
  analysis: string;
  keyFindings: string[];
  recommendation: string;
  confidence: number;
}

interface ConsultationResult {
  sessionId: string;
  address: string;
  timestamp: string;
  enrichedData: EnrichedCLEANBIData | null;
  intelligenceReport: FullIntelligenceReport | null;
  walkScoreData: WalkScoreResult | null;
  masterScore: CLEANBIMasterScore | null;
  dataSources: string[];
  calculatorResults: {
    cleanbi: {
      totalScore: number;
      grade: string;
      subscores: CLEANBIMasterScore['subscores'] | null;
      factors: CLEANBIMasterScore['factors'] | null;
      breakdown: Record<string, { score: number; max: number; description: string }>;
    };
    valuation: ValuationResult | null;
    roi: ROIResult | null;
    breakeven: BreakevenResult | null;
  };
  cleanMethodologyAlignment: CLEANAlignment | null;
  expertAnalyses: ExpertAnalysis[];
  finalRecommendation: {
    verdict: "STRONG BUY" | "BUY" | "HOLD" | "CAUTION" | "AVOID";
    confidence: number;
    summary: string;
    keyStrengths: string[];
    keyRisks: string[];
    actionItems: string[];
    negotiationPlaybook?: string[];
    dueDiligence?: string[];
  };
  totalCost: number;
}

interface CLEANAlignment {
  overall: number;
  C: { met: boolean; score: number; details: string };
  L: { met: boolean; score: number; details: string };
  E: { met: boolean; score: number; details: string };
  A: { met: boolean; score: number; details: string };
  N: { met: boolean; score: number; details: string };
}

interface ValuationResult {
  annualRevenue: number;
  annualNOI: number;
  valuations: Record<string, number>;
  askingPrice?: number;
  priceToValue: number | null;
  verdict: string;
}

interface ROIResult {
  downPayment: number;
  loanAmount: number;
  monthlyPayment: number;
  monthlyCashFlow: number;
  annualCashFlow: number;
  cashOnCashROI: number;
  paybackYears: number;
  verdict: string;
}

interface BreakevenResult {
  breakevenRevenue: number;
  currentRevenue: number;
  marginOfSafety: number;
  profitMargin: number;
  verdict: string;
}

function calculateValuation(monthlyRevenue: number, monthlyRent: number, monthlyExpenses?: number, askingPrice?: number): ValuationResult {
  const expenses = monthlyExpenses || monthlyRevenue * 0.35;
  const annualRevenue = monthlyRevenue * 12;
  const annualNOI = annualRevenue - (monthlyRent * 12) - (expenses * 12);
  
  const incomeApproach = annualNOI / 0.10;
  const revenueMultiple = annualRevenue * 1.5;
  const cashFlowMultiple = annualNOI * 3.5;
  const averageValue = (incomeApproach + revenueMultiple + cashFlowMultiple) / 3;
  const priceToValue = askingPrice ? askingPrice / averageValue : null;

  return {
    annualRevenue,
    annualNOI,
    valuations: {
      incomeApproach: Math.round(incomeApproach),
      revenueMultiple: Math.round(revenueMultiple),
      cashFlowMultiple: Math.round(cashFlowMultiple),
      averageValue: Math.round(averageValue)
    },
    askingPrice,
    priceToValue: priceToValue ? Math.round(priceToValue * 100) / 100 : null,
    verdict: priceToValue 
      ? priceToValue <= 0.85 ? "STRONG BUY" 
        : priceToValue <= 1.0 ? "FAIR VALUE" 
        : priceToValue <= 1.15 ? "OVERPRICED" 
        : "AVOID"
      : "NEEDS PRICE"
  };
}

function calculateROI(purchasePrice: number, monthlyNOI: number, downPaymentPct = 0.25, loanRate = 0.08, loanTerm = 10): ROIResult {
  const downPayment = purchasePrice * downPaymentPct;
  const loanAmount = purchasePrice - downPayment;
  const monthlyRate = loanRate / 12;
  const numPayments = loanTerm * 12;
  const monthlyPayment = loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, numPayments)) / 
    (Math.pow(1 + monthlyRate, numPayments) - 1);
  
  const monthlyCashFlow = monthlyNOI - monthlyPayment;
  const annualCashFlow = monthlyCashFlow * 12;
  const cashOnCashROI = (annualCashFlow / downPayment) * 100;
  const paybackYears = downPayment / Math.max(1, annualCashFlow);

  return {
    downPayment: Math.round(downPayment),
    loanAmount: Math.round(loanAmount),
    monthlyPayment: Math.round(monthlyPayment),
    monthlyCashFlow: Math.round(monthlyCashFlow),
    annualCashFlow: Math.round(annualCashFlow),
    cashOnCashROI: Math.round(cashOnCashROI * 10) / 10,
    paybackYears: Math.round(paybackYears * 10) / 10,
    verdict: cashOnCashROI >= 20 ? "EXCELLENT" : cashOnCashROI >= 12 ? "GOOD" : cashOnCashROI >= 8 ? "ACCEPTABLE" : "POOR"
  };
}

function calculateBreakeven(monthlyRevenue: number, monthlyFixedCosts: number, variableCostPct = 0.15): BreakevenResult {
  const monthlyVariableCosts = monthlyRevenue * variableCostPct;
  const contributionMargin = 1 - variableCostPct;
  const breakevenRevenue = monthlyFixedCosts / contributionMargin;
  const currentMargin = ((monthlyRevenue - monthlyFixedCosts - monthlyVariableCosts) / monthlyRevenue) * 100;
  const cushion = ((monthlyRevenue - breakevenRevenue) / monthlyRevenue) * 100;

  return {
    breakevenRevenue: Math.round(breakevenRevenue),
    currentRevenue: monthlyRevenue,
    marginOfSafety: Math.round(cushion),
    profitMargin: Math.round(currentMargin * 10) / 10,
    verdict: cushion >= 40 ? "VERY SAFE" : cushion >= 25 ? "HEALTHY" : cushion >= 10 ? "TIGHT" : "AT RISK"
  };
}

function assessCLEANAlignment(
  enrichedData: EnrichedCLEANBIData | null,
  walkScoreData: WalkScoreResult | null,
  input: ConsultationInput
): CLEANAlignment | null {
  if (!enrichedData) return null;

  const demo = enrichedData.demographics;
  const comp = enrichedData.competition;

  const cScore = (() => {
    let s = 0;
    if (demo.medianHouseholdIncome >= 30000 && demo.medianHouseholdIncome <= 65000) s += 40;
    else if (demo.medianHouseholdIncome >= 25000 && demo.medianHouseholdIncome <= 75000) s += 25;
    else s += 10;
    if (demo.renterPercentage >= 60) s += 30;
    else if (demo.renterPercentage >= 40) s += 20;
    else s += 5;
    const estHouseholds = demo.populationDensity * 0.4;
    if (estHouseholds >= 1500) s += 30;
    else if (estHouseholds >= 800) s += 20;
    else s += 5;
    return s;
  })();

  const lScore = (() => {
    let s = 50;
    if (input.rentPerSqFt) {
      const rentPct = input.monthlyRevenue 
        ? ((input.rentPerSqFt * (input.squareFootage || 2000)) / (input.monthlyRevenue)) * 100
        : 15;
      if (rentPct <= 15) s = 90;
      else if (rentPct <= 20) s = 70;
      else s = 40;
    }
    return s;
  })();

  const eScore = (() => {
    let s = 50;
    if (input.washers && input.dryers) {
      const ratio = input.dryers / input.washers;
      if (ratio >= 1.5 && ratio <= 2.5) s += 20;
      else s += 5;
      if (input.washers >= 15 && input.washers <= 50) s += 15;
      else s += 5;
    }
    if (input.equipmentAge !== undefined) {
      if (input.equipmentAge <= 5) s += 15;
      else if (input.equipmentAge <= 10) s += 10;
      else s -= 5;
    }
    return Math.min(100, s);
  })();

  const aScore = (() => {
    let s = 0;
    const ws = walkScoreData?.walkScore || input.walkScore || 0;
    if (ws >= 70) s += 40;
    else if (ws >= 50) s += 25;
    else s += 10;
    if (input.trafficCount) {
      if (input.trafficCount >= 15000) s += 35;
      else if (input.trafficCount >= 8000) s += 25;
      else s += 10;
    } else {
      s += 15;
    }
    s += 25;
    return Math.min(100, s);
  })();

  const nScore = (() => {
    let s = 50;
    if (input.monthlyRevenue && input.monthlyRent) {
      const rentRatio = (input.monthlyRent / input.monthlyRevenue) * 100;
      if (rentRatio <= 12) s = 95;
      else if (rentRatio <= 15) s = 80;
      else if (rentRatio <= 20) s = 60;
      else s = 35;
    }
    return s;
  })();

  const overall = Math.round((cScore + lScore + eScore + aScore + nScore) / 5);

  return {
    overall,
    C: { met: cScore >= 60, score: cScore, details: `Income $${demo.medianHouseholdIncome.toLocaleString()}, ${demo.renterPercentage.toFixed(0)}% renters, density ${demo.populationDensity.toFixed(0)}/sq mi` },
    L: { met: lScore >= 60, score: lScore, details: input.rentPerSqFt ? `$${input.rentPerSqFt}/sqft rent` : 'Lease data not provided' },
    E: { met: eScore >= 60, score: eScore, details: input.washers ? `${input.washers}W/${input.dryers}D, ${input.equipmentAge || '?'}yr avg age` : 'Equipment data not provided' },
    A: { met: aScore >= 60, score: aScore, details: `Walk Score ${walkScoreData?.walkScore || input.walkScore || 'N/A'}, traffic ${input.trafficCount?.toLocaleString() || 'N/A'}` },
    N: { met: nScore >= 60, score: nScore, details: input.monthlyRevenue ? `Revenue $${input.monthlyRevenue.toLocaleString()}/mo, rent ratio ${input.monthlyRent ? ((input.monthlyRent/input.monthlyRevenue)*100).toFixed(1) : '?'}%` : 'Financial data not provided' }
  };
}

function buildIntelligenceBriefing(
  enrichedData: EnrichedCLEANBIData | null,
  masterScore: CLEANBIMasterScore | null,
  walkScoreData: WalkScoreResult | null,
  intelligenceReport: FullIntelligenceReport | null,
  cleanAlignment: CLEANAlignment | null,
  input: ConsultationInput,
  valuationResult: ValuationResult | null,
  roiResult: ROIResult | null,
  breakevenResult: BreakevenResult | null
): string {
  const demo = enrichedData?.demographics;
  const comp = enrichedData?.competition;
  const prop = intelligenceReport?.propertyValue;
  const util = intelligenceReport?.utilityRates;
  const solar = intelligenceReport?.solarData;
  const dm = intelligenceReport?.distanceMatrix;
  const gradeInfo = masterScore ? getGradeInfo(masterScore.cleanbiScore) : null;

  let brief = `
WASHBIZHUB INTELLIGENCE BRIEFING
═══════════════════════════════════════════════════════════════
Powered by the CLEANBI 17-Factor Master Formula System
Data Sources: US Census Bureau (ACS Demographics + Housing), Walk Score API, 
              OpenEI Utility Rates, Google Solar API, Google Places
═══════════════════════════════════════════════════════════════

ADDRESS: ${input.address}
`;

  if (masterScore) {
    brief += `
CLEANBI MASTER SCORE: ${masterScore.cleanbiScore}/100 — Grade ${masterScore.grade} (${gradeInfo?.opportunity || ''})
Confidence: ${masterScore.confidence}%

SUBSCORES (6 Categories):
  Market Score:     ${masterScore.subscores.marketScore}/100
  Financial Score:  ${masterScore.subscores.financialScore}/100
  Lease Score:      ${masterScore.subscores.leaseScore}/100
  Equipment Score:  ${masterScore.subscores.equipmentScore}/100
  Utilities Score:  ${masterScore.subscores.utilitiesScore}/100
  Growth Score:     ${masterScore.subscores.growthScore}/100

KEY CALCULATORS:
  Turns Per Day: ${masterScore.calculators.tpd?.toFixed(1) || 'N/A'}
  Break-Even TPD: ${masterScore.calculators.breakEvenTPD?.toFixed(1) || 'N/A'}
  Rent-to-Revenue Ratio: ${masterScore.calculators.rentToRevenueRatio ? (masterScore.calculators.rentToRevenueRatio * 100).toFixed(1) + '%' : 'N/A'}
  Demographic Power Score: ${masterScore.calculators.demographicPowerScore}/100
  Laundry Demand Index: ${masterScore.calculators.laundryDemandIndex.toFixed(1)}
  DSCR: ${masterScore.calculators.dscr?.toFixed(2) || 'N/A'}
  Utilities % of Revenue: ${masterScore.calculators.utilitiesRevenuePct ? (masterScore.calculators.utilitiesRevenuePct * 100).toFixed(1) + '%' : 'N/A'}
`;
  }

  if (demo) {
    brief += `
DEMOGRAPHICS (US Census Bureau ACS):
  Population Density: ${demo.populationDensity.toLocaleString()} per sq mi
  Median Household Income: $${demo.medianHouseholdIncome.toLocaleString()}
  Renter Percentage: ${demo.renterPercentage.toFixed(1)}%
  Housing Units: ${demo.housingUnits?.toLocaleString() || 'N/A'}
  Vacancy Rate: ${demo.vacancyRate?.toFixed(1) || 'N/A'}%
  Poverty Rate: ${(demo as any).povertyRate?.toFixed(1) || 'N/A'}%
  Median Age: ${(demo as any).medianAge || 'N/A'}
  Laundry Demand Index: ${demo.laundryDemandIndex?.toFixed(1) || 'N/A'}
  Data Confidence: ${demo.dataConfidence ? (demo.dataConfidence * 100).toFixed(0) + '%' : 'N/A'}
`;
  }

  if (comp) {
    brief += `
COMPETITION (Google Places):
  Competitors within radius: ${comp.count}
  Nearest Competitor: ${comp.nearestDistance?.toFixed(2) || 'N/A'} miles
  Avg Competitor Rating: ${comp.avgCompetitorRating?.toFixed(1) || 'N/A'}/5
  Market Saturation: ${comp.marketSaturation}
`;
    if (comp.competitors?.length) {
      brief += `  Top Competitors:\n`;
      comp.competitors.slice(0, 5).forEach((c: any) => {
        brief += `    - ${c.name}: ${c.rating}/5 (${c.reviewCount} reviews) — ${c.distance?.toFixed(2) || '?'} mi\n`;
      });
    }
  }

  if (walkScoreData && walkScoreData.status === "success") {
    brief += `
WALKABILITY (Walk Score API):
  Walk Score: ${walkScoreData.walkScore}/100 (${walkScoreData.walkDescription})
  Transit Score: ${walkScoreData.transitScore || 'N/A'}${walkScoreData.transitDescription ? ' (' + walkScoreData.transitDescription + ')' : ''}
  Bike Score: ${walkScoreData.bikeScore || 'N/A'}${walkScoreData.bikeDescription ? ' (' + walkScoreData.bikeDescription + ')' : ''}
`;
  }

  if (prop && prop.status === "success") {
    brief += `
PROPERTY INTELLIGENCE (Census-Derived):
  Estimated Value: $${prop.estimatedValue?.toLocaleString() || 'N/A'}
  Last Sale: $${prop.lastSalePrice?.toLocaleString() || 'N/A'} (${prop.lastSaleDate || 'N/A'})
  Year Built: ${prop.yearBuilt || 'N/A'}
  Building Size: ${prop.buildingSqFt?.toLocaleString() || 'N/A'} sq ft
  Lot Size: ${prop.lotSizeSqFt?.toLocaleString() || 'N/A'} sq ft
  Zoning: ${prop.propertyType || 'N/A'}
  Tax Assessed Value: $${prop.taxAssessedValue?.toLocaleString() || 'N/A'}
  Annual Property Tax: $${prop.annualPropertyTax?.toLocaleString() || 'N/A'}
  Liens: ${prop.hasLiens ? 'YES — $' + prop.lienAmount?.toLocaleString() : 'None detected'}
  In Foreclosure: ${prop.inForeclosure ? 'YES' : 'No'}
  Motivated Seller Score: ${prop.motivatedSellerScore || 'N/A'}/100
`;
  }

  if (util) {
    const utilSourceLabel = util.dataSource === "verified"
      ? "OpenEI — VERIFIED LIVE DATA"
      : "REGIONAL ESTIMATE (live API unavailable — treat as approximate)";
    brief += `
UTILITY RATES (${utilSourceLabel}):
  Utility Provider: ${util.utilityName || 'N/A'}
  Commercial Rate: $${util.commercialRate?.toFixed(4) || 'N/A'}/kWh
  Residential Rate: $${util.residentialRate?.toFixed(4) || 'N/A'}/kWh
  Rate Class: ${util.rateClass || 'N/A'}
  Avg Monthly Bill: $${util.avgMonthlyBill?.toLocaleString() || 'N/A'}
`;
  }

  if (solar && solar.hasSolarPotential) {
    const solarSourceLabel = solar.dataSource === "verified"
      ? "Google Solar API — VERIFIED ROOF DATA"
      : "REGIONAL ESTIMATE (no rooftop data available — treat as directional)";
    brief += `
SOLAR POTENTIAL (${solarSourceLabel}):
  Annual Production: ${solar.annualKwhProduction?.toLocaleString() || 'N/A'} kWh
  Annual Savings: $${solar.annualSavings?.toLocaleString() || 'N/A'}
  Payback Period: ${solar.paybackYears?.toFixed(1) || 'N/A'} years
  Carbon Offset: ${solar.carbonOffsetLbs?.toLocaleString() || 'N/A'} lbs/year
`;
  }

  if (dm && dm.status === "success") {
    brief += `
CATCHMENT AREA (Google Distance Matrix):
  Households within 1 mile: ${dm.nearbyHouseholds1Mile?.toLocaleString() || 'N/A'}
  Households within 3 miles: ${dm.nearbyHouseholds3Mile?.toLocaleString() || 'N/A'}
  Households within 5 miles: ${dm.nearbyHouseholds5Mile?.toLocaleString() || 'N/A'}
  Catchment Score: ${dm.catchmentScore || 'N/A'}/100
  Traffic Condition: ${dm.trafficCondition || 'N/A'}
`;
  }

  if (cleanAlignment) {
    brief += `
KREMERS C.L.E.A.N. METHODOLOGY ALIGNMENT: ${cleanAlignment.overall}%
  C (Community Fit):   ${cleanAlignment.C.met ? 'PASS' : 'FAIL'} — ${cleanAlignment.C.score}/100 — ${cleanAlignment.C.details}
  L (Lease Logic):     ${cleanAlignment.L.met ? 'PASS' : 'FAIL'} — ${cleanAlignment.L.score}/100 — ${cleanAlignment.L.details}
  E (Equipment Mix):   ${cleanAlignment.E.met ? 'PASS' : 'FAIL'} — ${cleanAlignment.E.score}/100 — ${cleanAlignment.E.details}
  A (Accessibility):   ${cleanAlignment.A.met ? 'PASS' : 'FAIL'} — ${cleanAlignment.A.score}/100 — ${cleanAlignment.A.details}
  N (Numbers):         ${cleanAlignment.N.met ? 'PASS' : 'FAIL'} — ${cleanAlignment.N.score}/100 — ${cleanAlignment.N.details}
`;
  }

  if (valuationResult) {
    brief += `
VALUATION ANALYSIS:
  Annual Revenue: $${valuationResult.annualRevenue.toLocaleString()}
  Annual NOI: $${valuationResult.annualNOI.toLocaleString()}
  Income Approach (10% cap): $${valuationResult.valuations.incomeApproach.toLocaleString()}
  Revenue Multiple (1.5x): $${valuationResult.valuations.revenueMultiple.toLocaleString()}
  Cash Flow Multiple (3.5x): $${valuationResult.valuations.cashFlowMultiple.toLocaleString()}
  Average Value: $${valuationResult.valuations.averageValue.toLocaleString()}
  ${valuationResult.askingPrice ? `Asking Price: $${valuationResult.askingPrice.toLocaleString()}` : ''}
  ${valuationResult.priceToValue ? `Price-to-Value Ratio: ${valuationResult.priceToValue}` : ''}
  Valuation Verdict: ${valuationResult.verdict}
`;
  }

  if (roiResult) {
    brief += `
ROI ANALYSIS:
  Down Payment: $${roiResult.downPayment.toLocaleString()}
  Monthly Payment: $${roiResult.monthlyPayment.toLocaleString()}
  Monthly Cash Flow: $${roiResult.monthlyCashFlow.toLocaleString()}
  Annual Cash Flow: $${roiResult.annualCashFlow.toLocaleString()}
  Cash-on-Cash ROI: ${roiResult.cashOnCashROI}%
  Payback Period: ${roiResult.paybackYears} years
  ROI Verdict: ${roiResult.verdict}
`;
  }

  if (breakevenResult) {
    brief += `
BREAKEVEN ANALYSIS:
  Breakeven Revenue: $${breakevenResult.breakevenRevenue.toLocaleString()}/month
  Margin of Safety: ${breakevenResult.marginOfSafety}%
  Profit Margin: ${breakevenResult.profitMargin}%
  Safety Verdict: ${breakevenResult.verdict}
`;
  }

  if (input.washers || input.dryers) {
    brief += `
EQUIPMENT:
  Washers: ${input.washers || '?'}
  Dryers: ${input.dryers || '?'}
  Equipment Age: ${input.equipmentAge || '?'} years
`;
  }

  brief += `
INDUSTRY BENCHMARKS (Kremers Doctrine):
  Income Sweet Spot: $30K-$65K median household income
  Minimum Trade Area: 1,500 renter-occupied households within 1 mile
  Rent Ratio Target: 8-15% of gross revenue
  EBITDA Target: 25-35%
  Revenue per Machine: $150-$300/month (washers)
  Turns Per Day Target: 4-6 TPD
  Dryer-to-Washer Ratio: 2:1 (gas) or 2.5:1 (electric)
`;

  if (input.additionalContext) {
    brief += `
ADDITIONAL CONTEXT PROVIDED:
${input.additionalContext}
`;
  }

  return brief;
}

const CONSULTATION_KIND_GUIDANCE: Record<ConsultationKind, { label: string; focus: string; verdictGuidance: string }> = {
  'acquisition': {
    label: 'Acquisition (buying an existing laundromat)',
    focus: 'Emphasize purchase price vs. valuation multiple, verified financials, DSCR and cash-on-cash return, seller red flags, and negotiation leverage. Lean on the valuation, ROI, and CLEANBI score.',
    verdictGuidance: 'Verdict reads as a buy decision: STRONG BUY / BUY = pursue and make an offer, HOLD = needs more diligence, CAUTION = only at a lower price, AVOID = walk away.',
  },
  'new-build': {
    label: 'New build (ground-up construction or conversion)',
    focus: 'Emphasize demographic runway and unmet demand, competitive whitespace, electrical/water load and hookup costs, build-out capex, and the ramp curve to stabilized revenue. Go lighter on resale financials.',
    verdictGuidance: 'Verdict reads as a build decision: STRONG BUY / BUY = strongly proceed with the build, HOLD = validate demand and site first, CAUTION = marginal, only with tight cost control, AVOID = do not build here.',
  },
  'retool': {
    label: 'Retool (re-equipping an existing store)',
    focus: 'Emphasize equipment ROI and payback period, capacity and turns uplift, capex vs. incremental monthly revenue, energy/water efficiency gains, and which equipment to prioritize. Lean on equipment appraisal and retool economics.',
    verdictGuidance: 'Verdict reads as a retool decision: STRONG BUY / BUY = retool now, payback is strong, HOLD = phase it in, CAUTION = only the highest-ROI items, AVOID = retool not justified by the numbers.',
  },
  'lease': {
    label: 'Lease (evaluating or negotiating a lease)',
    focus: 'Emphasize rent-to-revenue ratio, annual escalators, CAM/NNN exposure, renewal options and term length, exclusivity/use clauses, assignment rights, and walk-away leverage. Call out lease "traps" explicitly.',
    verdictGuidance: 'Verdict reads as a lease decision: STRONG BUY / BUY = sign, strong terms, HOLD = acceptable with minor edits, CAUTION = renegotiate key terms first, AVOID = walk away from this lease.',
  },
  'operate': {
    label: 'Operate (running and optimizing an owned store)',
    focus: 'Emphasize vend/pricing strategy, wash-dry-fold and pickup-delivery upside, marketing and retention, staffing model, utility cost control, and turns-per-day optimization. Lean on My Laundromat, Service Guy AI, and POS data where available.',
    verdictGuidance: 'Verdict reads as an operations health call: STRONG BUY / BUY = strong operation, scale it, HOLD = stable, optimize margins, CAUTION = underperforming, intervene now, AVOID = major turnaround needed.',
  },
  'sell': {
    label: 'Sell (exit and listing on the WashBizHub marketplace)',
    focus: "Emphasize sale-ready valuation positioning, EBITDA add-backs and clean financials, what drives buyer appeal, deal structure (seller financing, earn-outs), timing, and how to list on the WashBizHub marketplace to reach qualified buyers. This closes the full circle: the seller you coach becomes the next buyer's deal.",
    verdictGuidance: 'Verdict reads as a sale-readiness call: STRONG BUY / BUY = list now, strong sale ahead, HOLD = list after minor cleanup, CAUTION = fix financials/ops before listing, AVOID = not sale-ready, hold and improve first.',
  },
};

export async function runConsultationCouncil(input: ConsultationInput): Promise<ConsultationResult> {
  const sessionId = `LCC-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const timestamp = new Date().toISOString();
  let totalCost = 0;
  const dataSources: string[] = [];

  console.log(`[Consultation Council v2] Starting session ${sessionId} for ${input.address}`);

  let enrichedData: EnrichedCLEANBIData | null = null;
  let masterScore: CLEANBIMasterScore | null = null;
  let walkScoreData: WalkScoreResult | null = null;
  let intelligenceReport: FullIntelligenceReport | null = null;

  try {
    enrichedData = await enrichCLEANBIData(input.address, { tier: 'pro' });
    dataSources.push('US Census Bureau', 'Google Places', 'ATTOM Property Data');
    console.log(`[Council v2] Enrichment complete: ${enrichedData.demographics.populationDensity} density, ${enrichedData.demographics.medianHouseholdIncome} income`);
  } catch (err) {
    console.error(`[Council v2] Enrichment failed:`, err);
  }

  if (enrichedData?.coordinates) {
    try {
      const zipCode = (enrichedData as any).zipCode || '';
      const [ws, intel] = await Promise.all([
        getWalkScore(enrichedData.coordinates.lat, enrichedData.coordinates.lng, enrichedData.formattedAddress || input.address),
        getFullIntelligenceReport(enrichedData.coordinates.lat, enrichedData.coordinates.lng, enrichedData.formattedAddress || input.address, zipCode, 'pro')
      ]);
      walkScoreData = ws;
      intelligenceReport = intel;
      if (ws?.status === "success") dataSources.push('Walk Score API');
      if (intel?.utilityRates?.status === "success") dataSources.push('OpenEI Utility Rates');
      if (intel?.solarData?.status === "success") dataSources.push('Google Solar API');
      if (intel?.distanceMatrix?.status === "success") dataSources.push('Google Distance Matrix');
      console.log(`[Council v2] Walk Score: ${ws?.walkScore}, Utility: $${intel?.utilityRates?.commercialRate}/kWh`);
    } catch (err) {
      console.error(`[Council v2] Intelligence report failed:`, err);
    }
  }

  if (enrichedData) {
    try {
      masterScore = calculateCLEANBIMasterScore(
        enrichedData,
        {
          grossRevenue: input.monthlyRevenue ? input.monthlyRevenue * 12 : undefined,
          netProfit: input.monthlyRevenue ? (input.monthlyRevenue - (input.monthlyRent || 0) - (input.monthlyExpenses || input.monthlyRevenue * 0.35)) * 12 : undefined,
          monthlyRent: input.monthlyRent,
          machineCount: (input.washers || 0) + (input.dryers || 0) || undefined,
          turnsPerDay: input.trafficCount ? Math.min(8, input.trafficCount / 2000) : undefined,
        },
        {
          yearsRemaining: undefined,
          annualEscalation: undefined,
          hasExclusiveUse: undefined,
        },
        {
          avgMachineAge: input.equipmentAge,
          hasSmartPayment: undefined,
          hasCashlessPayment: undefined,
        },
        {
          turnsPerDay: input.trafficCount ? Math.min(8, input.trafficCount / 2000) : undefined,
          machineCount: (input.washers || 0) + (input.dryers || 0) || undefined,
        },
        {
          trafficScore: input.trafficCount ? Math.min(100, input.trafficCount / 200) : undefined,
          parkingScore: undefined,
          householdSize: undefined,
        }
      );
      dataSources.push('CLEANBI 17-Factor Master Formula');
      console.log(`[Council v2] Master Score: ${masterScore.cleanbiScore} (${masterScore.grade})`);
    } catch (err) {
      console.error(`[Council v2] Master score failed:`, err);
    }
  }

  const cleanAlignment = assessCLEANAlignment(enrichedData, walkScoreData, input);
  if (cleanAlignment) dataSources.push('Kremers C.L.E.A.N. Doctrine');

  let valuationResult: ValuationResult | null = null;
  let roiResult: ROIResult | null = null;
  let breakevenResult: BreakevenResult | null = null;

  if (input.monthlyRevenue && input.monthlyRent) {
    valuationResult = calculateValuation(input.monthlyRevenue, input.monthlyRent, input.monthlyExpenses, input.askingPrice);
    if (input.askingPrice) {
      const monthlyNOI = input.monthlyRevenue - input.monthlyRent - (input.monthlyExpenses || input.monthlyRevenue * 0.35);
      roiResult = calculateROI(input.askingPrice, monthlyNOI, input.downPaymentPercent || 0.25, input.loanRate || 0.08, input.loanTerm || 10);
    }
    breakevenResult = calculateBreakeven(input.monthlyRevenue, input.monthlyRent + (input.monthlyExpenses || input.monthlyRevenue * 0.35));
  }

  const cleanbiResult = {
    totalScore: masterScore?.cleanbiScore || 0,
    grade: masterScore?.grade || getGrade(0),
    subscores: masterScore?.subscores || null,
    factors: masterScore?.factors || null,
    breakdown: masterScore?.breakdown
      ? Object.fromEntries(
          Object.entries(masterScore.breakdown).slice(0, 10).map(([k, v]) => [k, { score: v, max: 100, description: k.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase()) }])
        )
      : {}
  };

  const intelligenceBriefing = buildIntelligenceBriefing(
    enrichedData, masterScore, walkScoreData, intelligenceReport,
    cleanAlignment, input, valuationResult, roiResult, breakevenResult
  );

  const kremersContext = `
INDUSTRY KNOWLEDGE (Kremers Doctrine — 3-Generation Expertise):
${KREMERS_DOCTRINE.pillars.map(p => `- ${p}`).join('\n')}

C.L.E.A.N. METHODOLOGY:
${Object.entries(CLEAN_METHODOLOGY.framework).map(([k, v]: [string, any]) => `- ${k} = ${v.name}: ${v.question}`).join('\n')}

RED FLAGS: ${CLEAN_METHODOLOGY.redFlags?.join(', ') || 'Rent >15%, <1000 households, 3+ competitors within 1mi'}

INDUSTRY BENCHMARKS:
- Revenue per machine: $150-$300/month (washers), $80-$150/month (dryers)
- EBITDA target: 25-35%
- Vend pricing tiers: Low ($2-3.50), Mid ($3-5), High ($4-7) per wash
- TPD benchmarks: 3.5 (low), 5.0 (average), 7.0 (high performing)
`;

  // THE WASHBIZHUB CONSULTATION — single authoritative Gemini advisor.
  // Replaces the legacy multi-model 5-persona fan-out with ONE grounded pass.
  const kind: ConsultationKind = input.kind || 'acquisition';
  const kindGuidance = CONSULTATION_KIND_GUIDANCE[kind];
  const verdict = await generateConsultationVerdict({
    address: input.address,
    kind,
    kindLabel: kindGuidance.label,
    kindFocus: kindGuidance.focus,
    verdictGuidance: kindGuidance.verdictGuidance,
    intelligenceBriefing,
    industryContext: kremersContext,
  });

  const toAnalysis = (
    persona: typeof EXPERT_PERSONAS[keyof typeof EXPERT_PERSONAS],
    section: { analysis: string; keyFindings: string[] }
  ): ExpertAnalysis => ({
    expert: persona,
    analysis: section.analysis,
    keyFindings: section.keyFindings,
    recommendation: "",
    confidence: verdict.confidence,
  });

  const expertAnalyses: ExpertAnalysis[] = [
    toAnalysis(EXPERT_PERSONAS.marketAnalyst, verdict.sections.market),
    toAnalysis(EXPERT_PERSONAS.financialAnalyst, verdict.sections.financial),
    toAnalysis(EXPERT_PERSONAS.operationsExpert, verdict.sections.operations),
    toAnalysis(EXPERT_PERSONAS.riskAssessor, verdict.sections.risk),
    {
      expert: EXPERT_PERSONAS.strategicAdvisor,
      analysis: verdict.sections.strategy.analysis
        ? `${verdict.executiveSummary}\n\n${verdict.sections.strategy.analysis}`
        : verdict.executiveSummary,
      keyFindings: verdict.sections.strategy.keyFindings,
      recommendation: verdict.verdict,
      confidence: verdict.confidence,
    },
  ];

  const finalRecommendation: ConsultationResult['finalRecommendation'] = {
    verdict: verdict.verdict,
    confidence: verdict.confidence,
    summary: verdict.executiveSummary,
    keyStrengths: verdict.keyStrengths,
    keyRisks: verdict.keyRisks,
    actionItems: verdict.actionItems,
    negotiationPlaybook: verdict.negotiationPlaybook,
    dueDiligence: verdict.dueDiligence,
  };

  console.log(`[Council v2] Session ${sessionId} complete. Score: ${masterScore?.cleanbiScore || 'N/A'}, Verdict: ${finalRecommendation.verdict}, Cost: $${totalCost.toFixed(4)}, Sources: ${dataSources.length}`);

  return {
    sessionId,
    address: input.address,
    timestamp,
    enrichedData,
    intelligenceReport,
    walkScoreData,
    masterScore,
    dataSources,
    calculatorResults: {
      cleanbi: cleanbiResult,
      valuation: valuationResult,
      roi: roiResult,
      breakeven: breakevenResult
    },
    cleanMethodologyAlignment: cleanAlignment,
    expertAnalyses,
    finalRecommendation,
    totalCost
  };
}


export async function runTieredConsultation(
  input: ConsultationInput,
  tierId: string = "professional"
): Promise<ConsultationResult & {
  tier: ConsultationTier;
  competitionHeatmap?: any;
  pricingStrategy?: any;
  footTraffic?: any;
  equipmentAnalysis?: any;
  larryLarsenReview?: any;
  perplexityResearch?: any;
  revenueProjection?: any;
}> {
  const tier = CONSULTATION_TIERS.find(t => t.id === tierId);
  if (!tier) {
    throw new Error(`Invalid tier: ${tierId}`);
  }

  console.log(`[Council v2] Running ${tier.name} (${tierId}) consultation`);

  const baseResult = await runConsultationCouncil(input);
  
  if (tierId === "basic") {
    return {
      ...baseResult,
      tier,
      expertAnalyses: baseResult.expertAnalyses.slice(0, 2)
    };
  }

  if (tierId === "professional") {
    return {
      ...baseResult,
      tier
    };
  }

  const lat = input.lat || baseResult.enrichedData?.coordinates?.lat || 34.7465;
  const lng = input.lng || baseResult.enrichedData?.coordinates?.lng || -92.2896;

  let competitionHeatmap = null;
  if (tier.includes.competitionHeatmap) {
    try {
      const competition = await analyzeCompetition(lat, lng, 3);
      const heatmapPoints = generateHeatmapPoints(lat, lng, competition.competitors);
      competitionHeatmap = { ...competition, heatmapPoints };
    } catch (err) {
      console.error('[Council v2] Heatmap failed:', err);
    }
  }

  let pricingStrategy = null;
  if (tier.includes.pricingOptimizer && input.washers && input.dryers) {
    try {
      pricingStrategy = generatePricingStrategy({
        machines: [
          { type: "frontLoad20lb", count: Math.floor(input.washers * 0.5) },
          { type: "frontLoad40lb", count: Math.floor(input.washers * 0.3) },
          { type: "frontLoad60lb", count: Math.floor(input.washers * 0.2) },
          { type: "dryer30lb", count: Math.floor(input.dryers * 0.6) },
          { type: "dryer50lb", count: Math.floor(input.dryers * 0.4) }
        ],
        location: { lat, lng, medianIncome: input.medianIncome || baseResult.enrichedData?.demographics.medianHouseholdIncome || 50000, population: input.population || 30000 },
        competition: { count: input.competitors || baseResult.enrichedData?.competition.count || 2 }
      });
    } catch (err) {
      console.error('[Council v2] Pricing strategy failed:', err);
    }
  }

  let footTraffic = null;
  if (tier.includes.footTrafficAnalysis && input.trafficCount) {
    try {
      footTraffic = analyzeFootTraffic({ lat, lng }, input.trafficCount);
    } catch (err) {
      console.error('[Council v2] Foot traffic failed:', err);
    }
  }

  let equipmentAnalysis = null;
  if (tier.includes.pricingOptimizer && input.washers && input.dryers && input.monthlyRevenue) {
    try {
      equipmentAnalysis = analyzeEquipmentCapacity(
        input.washers, input.dryers, input.monthlyRevenue,
        footTraffic || { hourlyPattern: [], dailyPattern: [], peakHours: [], slowHours: [], estimatedDailyVisitors: 0, estimatedMonthlyCustomers: 0, conversionRate: 0 }
      );
    } catch (err) {
      console.error('[Council v2] Equipment analysis failed:', err);
    }
  }

  let perplexityResearch = null;
  if (tierId === "enterprise" || tierId === "premium") {
    try {
      const perplexityPrompt = `Research the current laundromat market in the area around "${input.address}". Find:
1. Recent laundromat sales or listings in this metro area (last 12 months)
2. New laundromat openings or closures
3. Local economic trends affecting the area (population growth, new construction, major employers)
4. Any local regulations or zoning changes affecting laundromats
5. Average sale prices for laundromats in this state/region

Be specific with names, addresses, prices, and dates where available. Focus on actionable market intelligence.`;

      const researchText = await generateAdvisorText(perplexityPrompt);
      perplexityResearch = {
        research: researchText,
        cost: 0
      };
      baseResult.dataSources.push('Gemini Market Research');
      console.log(`[Council v2] Perplexity research complete`);
    } catch (err) {
      console.error('[Council v2] Perplexity research failed:', err);
    }
  }

  let larryLarsenReview = null;
  if (tier.includes.daveMenzReview) {
    const intelligenceBriefing = buildIntelligenceBriefing(
      baseResult.enrichedData, baseResult.masterScore, baseResult.walkScoreData,
      baseResult.intelligenceReport, baseResult.cleanMethodologyAlignment,
      input, baseResult.calculatorResults.valuation, baseResult.calculatorResults.roi, baseResult.calculatorResults.breakeven
    );

    const larryPrompt = `You are ${EXPERT_PERSONAS.larryLarsen.name}, known industry-wide as "Laundromat Larry" with 30+ years of experience.

YOUR EXPERTISE:
- Consulted on 500+ laundromat acquisitions
- Multi-store owner and operator
- Known for practical, no-nonsense advice
- Trusted advisor to the WashBizHub community (80,000+ members)

YOUR KNOWLEDGE BASE:
RED FLAGS TO WATCH FOR:
${LARRY_LARSEN_PERSONA.knowledgeBase.redFlags.map((f: string) => `- ${f}`).join('\n')}

GREEN FLAGS (GOOD SIGNS):
${LARRY_LARSEN_PERSONA.knowledgeBase.greenFlags.map((f: string) => `- ${f}`).join('\n')}

VALUATION RULES:
${LARRY_LARSEN_PERSONA.knowledgeBase.valuationRules.map((r: string) => `- ${r}`).join('\n')}

NEGOTIATION TIPS:
${LARRY_LARSEN_PERSONA.knowledgeBase.negotiationTips.map((t: string) => `- ${t}`).join('\n')}

FULL INTELLIGENCE BRIEFING:
${intelligenceBriefing}

${perplexityResearch ? `\nLIVE MARKET RESEARCH:\n${perplexityResearch.research}` : ''}

Based on your 30+ years of experience and ALL the data above, provide:
1. LARRY'S VERDICT (1-2 sentences — would you pursue this deal?)
2. RED FLAGS I SEE (reference specific data points)
3. GREEN FLAGS I SEE (reference specific data points)
4. MY TOP NEGOTIATION TIPS for this specific deal
5. DUE DILIGENCE CHECKLIST (3-5 items the buyer MUST verify)
6. CONFIDENCE LEVEL (percentage)

Be direct and practical — this is a real investment decision.`;

    const larryText = await generateAdvisorText(larryPrompt);
    larryLarsenReview = {
      expert: EXPERT_PERSONAS.larryLarsen,
      analysis: larryText,
      cost: 0
    };
  }

  let revenueProjection = null;
  if (pricingStrategy && footTraffic && input.monthlyRevenue) {
    try {
      revenueProjection = projectOptimizedRevenue(input.monthlyRevenue, pricingStrategy, footTraffic);
    } catch (err) {
      console.error('[Council v2] Revenue projection failed:', err);
    }
  }

  return {
    ...baseResult,
    tier,
    competitionHeatmap,
    pricingStrategy,
    footTraffic,
    equipmentAnalysis,
    larryLarsenReview,
    perplexityResearch,
    revenueProjection
  };
}

export { EXPERT_PERSONAS, CONSULTATION_TIERS, LARRY_LARSEN_PERSONA };
