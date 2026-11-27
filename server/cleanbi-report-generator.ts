/**
 * Premium CLEANBI Report Generator
 * 
 * Generates comprehensive PDF location analysis reports using:
 * - Google CLEANBI Engine (scoring)
 * - Google Vision AI (image analysis)
 * - Google Places API (competitor data)
 * - Street View Static API (location images)
 * - Gemini AI (insights and recommendations)
 * - Walk Score API (walkability, transit, bike scores)
 * - Census Data (demographics)
 * - ATTOM Data (property intelligence)
 * - jsPDF (PDF generation)
 */

import { jsPDF } from "jspdf";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { objectStorageClient, ObjectStorageService } from "./objectStorage";
import { calculateGoogleCleanbi } from "./google-cleanbi-engine";
import { getWalkScore, WalkScoreResult } from "./walk-score-service";
import { enrichCLEANBIData, EnrichedCLEANBIData } from "./cleanbi-data-enrichment";
import {
  calculateCLEANBIMasterScore,
  CLEANBIMasterScore,
} from "./cleanbi-master-formulas";
import { CleanbiReport } from "@shared/schema";
import { randomUUID } from "crypto";
import {
  NAVY,
  GOLD,
  WHITE,
  SLATE,
  TEXT_DARK,
  BG_LIGHT,
  GREEN,
  AMBER,
  RED,
  fmtNum,
  fmtMoneyFull,
  createPdfContext,
  coverBackground,
  coverDisclaimerShield,
  addContentPage,
  createLayoutHelpers,
  type PdfChromeOpts,
  type RGB,
} from "./lib/pdf-design";

export const REPORT_TIERS = {
  quick: {
    id: "quick",
    name: "Quick Score",
    price: 2900, // $29.00 in cents - Gateway product
    features: [
      "CLEANBI Letter Grade (A/B/C)",
      "Pass/Fail Verdict",
      "3 Key Risk Factors",
      "Competition Count",
      "Email Delivery"
    ],
    includesVision: false,
    includesAiInsights: false,
    includesDeepCompetitor: false,
    includesValuation: false,
    includesWalkScore: false,
    includesDemographics: false,
    includesProperty: false,
  },
  standard: {
    id: "standard",
    name: "Location Intelligence",
    price: 4900, // $49.00 in cents
    features: [
      "Everything in Quick Score",
      "17-Factor CLEANBI Score",
      "Walk Score / Transit / Bike Score",
      "Population & Demographics",
      "Median Income Analysis",
      "Competitor Mapping (3-mile)",
      "12-Page PDF Report"
    ],
    includesVision: false,
    includesAiInsights: false,
    includesDeepCompetitor: false,
    includesValuation: false,
    includesWalkScore: true,
    includesDemographics: true,
    includesProperty: false,
  },
  pro: {
    id: "pro",
    name: "Due Diligence",
    price: 34900, // $349.00 in cents
    features: [
      "Everything in Location Intelligence",
      "Vision AI Photo Analysis",
      "Deep Competitor Analysis",
      "Property Intelligence (ATTOM)",
      "3-Method Valuation Range",
      "25-Page PDF Report"
    ],
    includesVision: true,
    includesAiInsights: false,
    includesDeepCompetitor: true,
    includesValuation: true,
    includesWalkScore: true,
    includesDemographics: true,
    includesProperty: true,
  },
  enterprise: {
    id: "enterprise",
    name: "Acquisition Ready",
    price: 59900, // $599.00 in cents
    features: [
      "Everything in Due Diligence",
      "AI Executive Summary",
      "Strategic Recommendations",
      "ROI Projections (5-year)",
      "Market Opportunity Analysis",
      "30-min Larry Consultation",
      "40+ Page Premium Report"
    ],
    includesVision: true,
    includesAiInsights: true,
    includesDeepCompetitor: true,
    includesValuation: true,
    includesWalkScore: true,
    includesDemographics: true,
    includesProperty: true,
  }
} as const;

export type ReportTier = keyof typeof REPORT_TIERS;

interface VisionAnalysisResult {
  streetViewAnalysis: {
    buildingCondition: string;
    parkingAvailability: string;
    visibility: string;
    signage: string;
    overallScore: number;
  };
  aerialAnalysis?: {
    surroundingArea: string;
    accessibility: string;
    nearbyAmenities: string[];
  };
  imageUrl?: string;
}

interface CompetitorDeepDive {
  competitors: Array<{
    name: string;
    distance: string;
    rating: number;
    reviewCount: number;
    priceLevel?: number;
    strengths: string[];
    weaknesses: string[];
  }>;
  marketPosition: string;
  competitiveAdvantage: string;
}

interface DemographicData {
  populationDensity: string;
  medianIncome: string;
  ageDistribution: string;
  householdTypes: string;
  growthTrend: string;
}

interface AiInsights {
  executiveSummary: string;
  keyOpportunities: string[];
  riskFactors: string[];
  recommendations: Array<{
    action: string;
    impact: "high" | "medium" | "low";
    timeframe: string;
    estimatedRoi?: string;
  }>;
  marketOpportunity: string;
  projectedGrowth: string;
}

export interface ReportGenerationResult {
  pdfBuffer: Buffer;
  pdfUrl: string;
  reportData: {
    cleanbiScore: number;
    cleanbiGrade: string;
    visionAnalysis?: VisionAnalysisResult;
    competitorData?: CompetitorDeepDive;
    demographicData?: DemographicData;
    aiInsights?: AiInsights;
    masterScore?: CLEANBIMasterScore;
  };
}

async function fetchStreetViewImage(lat: number, lng: number): Promise<string | null> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) return null;
  
  const streetViewUrl = `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${lat},${lng}&key=${apiKey}`;
  return streetViewUrl;
}

async function analyzeImageWithVision(imageUrl: string): Promise<VisionAnalysisResult> {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

  const prompt = `Analyze this Street View image of a commercial property location for a laundromat business assessment.

Provide a detailed analysis in this JSON format:
{
  "streetViewAnalysis": {
    "buildingCondition": "Description of building condition (excellent/good/fair/poor)",
    "parkingAvailability": "Assessment of parking availability and accessibility",
    "visibility": "How visible is the location from the street",
    "signage": "Quality and visibility of any existing signage",
    "overallScore": 0-100
  },
  "aerialAnalysis": {
    "surroundingArea": "Description of surrounding businesses and area type",
    "accessibility": "How accessible is the location by foot, car, and public transit",
    "nearbyAmenities": ["list", "of", "nearby", "amenities"]
  }
}

Be specific and objective in your assessment. This will be used for business decision making.`;

  try {
    const imageResponse = await fetch(imageUrl);
    const imageBuffer = await imageResponse.arrayBuffer();
    const base64Image = Buffer.from(imageBuffer).toString("base64");

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          mimeType: "image/jpeg",
          data: base64Image,
        },
      },
    ]);

    const text = result.response.text();
    const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      const jsonText = jsonMatch[1] || jsonMatch[0];
      return JSON.parse(jsonText);
    }
  } catch (error) {
    console.error("Vision analysis error:", error);
  }

  return {
    streetViewAnalysis: {
      buildingCondition: "Unable to analyze",
      parkingAvailability: "Unable to analyze",
      visibility: "Unable to analyze",
      signage: "Unable to analyze",
      overallScore: 50,
    },
  };
}

async function getDeepCompetitorAnalysis(
  lat: number,
  lng: number,
  competitors: any[]
): Promise<CompetitorDeepDive> {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

  const competitorSummary = competitors.slice(0, 10).map((c: any) => ({
    name: c.name,
    rating: c.rating || 0,
    reviewCount: c.user_ratings_total || 0,
    priceLevel: c.price_level,
  }));

  const prompt = `Analyze these competing laundromats in the area and provide strategic insights:

Competitors: ${JSON.stringify(competitorSummary, null, 2)}

Provide analysis in this JSON format:
{
  "competitors": [
    {
      "name": "competitor name",
      "distance": "approximate distance",
      "rating": 4.5,
      "reviewCount": 100,
      "priceLevel": 2,
      "strengths": ["list", "of", "strengths"],
      "weaknesses": ["list", "of", "weaknesses"]
    }
  ],
  "marketPosition": "Analysis of the competitive landscape",
  "competitiveAdvantage": "Recommendations for differentiation"
}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      const jsonText = jsonMatch[1] || jsonMatch[0];
      return JSON.parse(jsonText);
    }
  } catch (error) {
    console.error("Competitor analysis error:", error);
  }

  return {
    competitors: competitorSummary.map((c: any) => ({
      ...c,
      distance: "within 5 miles",
      strengths: ["Established presence"],
      weaknesses: ["Unknown"],
    })),
    marketPosition: "Competitive market with multiple players",
    competitiveAdvantage: "Focus on superior customer service and modern equipment",
  };
}

async function generateAiInsights(
  cleanbiResult: any,
  visionAnalysis?: VisionAnalysisResult,
  competitorData?: CompetitorDeepDive
): Promise<AiInsights> {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

  const prompt = `As a laundromat business consultant, provide comprehensive strategic insights based on this data:

CLEANBI Score: ${cleanbiResult.score}/100 (Grade: ${cleanbiResult.grade})

Breakdown:
- Foot Traffic: ${cleanbiResult.breakdown.footTraffic.score}
- Competition: ${cleanbiResult.breakdown.competition.score}
- Reviews: ${cleanbiResult.breakdown.reviews.score}
- Location: ${cleanbiResult.breakdown.location.score}
- Visibility: ${cleanbiResult.breakdown.visibility.score}

${visionAnalysis ? `Vision Analysis: ${JSON.stringify(visionAnalysis)}` : ""}
${competitorData ? `Competitor Analysis: ${JSON.stringify(competitorData)}` : ""}

Provide strategic insights in this JSON format:
{
  "executiveSummary": "2-3 paragraph executive summary of the location's potential",
  "keyOpportunities": ["list", "of", "5-7", "key", "opportunities"],
  "riskFactors": ["list", "of", "3-5", "risk", "factors"],
  "recommendations": [
    {
      "action": "Specific actionable recommendation",
      "impact": "high|medium|low",
      "timeframe": "immediate|short-term|long-term",
      "estimatedRoi": "Estimated return on investment"
    }
  ],
  "marketOpportunity": "Assessment of the market opportunity",
  "projectedGrowth": "Growth projection for the area"
}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      const jsonText = jsonMatch[1] || jsonMatch[0];
      return JSON.parse(jsonText);
    }
  } catch (error) {
    console.error("AI insights error:", error);
  }

  return {
    executiveSummary: `This location shows a CLEANBI score of ${cleanbiResult.score}/100 (${cleanbiResult.grade}), indicating ${cleanbiResult.score >= 70 ? 'strong' : cleanbiResult.score >= 55 ? 'moderate' : 'developing'} potential for a laundromat business.`,
    keyOpportunities: cleanbiResult.recommendations || [],
    riskFactors: cleanbiResult.warnings || [],
    recommendations: [
      {
        action: "Conduct on-site evaluation",
        impact: "high",
        timeframe: "immediate",
        estimatedRoi: "Essential for decision making",
      },
    ],
    marketOpportunity: "Further analysis recommended",
    projectedGrowth: "Based on available data, growth potential is moderate",
  };
}

function generatePDF(
  address: string,
  cleanbiResult: any,
  tier: ReportTier,
  visionAnalysis?: VisionAnalysisResult,
  competitorData?: CompetitorDeepDive,
  demographicData?: DemographicData,
  aiInsights?: AiInsights,
  walkScoreData?: WalkScoreResult,
  enrichedData?: EnrichedCLEANBIData,
  masterScore?: CLEANBIMasterScore
): Buffer {
  // Letter @ 72dpi, points — matches the rest of the WashBizHub PDF surface
  // (Acquisition Memo, SBA Pack, enhanced reports). Uses the shared
  // server/lib/pdf-design.ts house style: navy/gold cover, page chrome,
  // sectionHeader / para / bullet / statGrid / scoreBar layout helpers.
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "letter" });
  const ctx = createPdfContext(doc, 48);
  const tierConfig = REPORT_TIERS[tier];
  const editionTag = `CLEANBI · ${tierConfig.name.toUpperCase()}`;
  const chrome: PdfChromeOpts = { editionTag, rightLabel: address };
  const layout = createLayoutHelpers(ctx, chrome);
  const { sectionHeader, para, bullet, statGrid, scoreBar, ensureSpace } = layout;

  const gradeRgb = (g: string): RGB =>
    g === "A" ? GREEN : g === "B" ? NAVY : g === "C" ? AMBER : RED;
  const tintForScore = (s: number, max: number): RGB => {
    const pct = (s / max) * 100;
    return pct >= 75 ? GREEN : pct >= 50 ? AMBER : RED;
  };

  // ── Cover page ─────────────────────────────────────────────────────
  coverBackground(ctx, {
    editionTag,
    title: "CLEANBI Location Report",
    subtitle: address,
  });

  // Centered grade + score panel on the cover
  const panelY = 360;
  const panelW = ctx.CONTENT_W;
  const panelH = 130;
  ctx.setFill(WHITE);
  doc.rect(ctx.MARGIN, panelY, panelW, panelH, "F");
  ctx.setFill(GOLD);
  doc.rect(ctx.MARGIN, panelY, panelW, 4, "F");

  const gColor = gradeRgb(cleanbiResult.grade);
  ctx.setText(gColor);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(72);
  doc.text(String(cleanbiResult.grade), ctx.MARGIN + 32, panelY + 92);

  ctx.setText(NAVY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  doc.text(`${cleanbiResult.score}/100`, ctx.MARGIN + 150, panelY + 60);
  ctx.setText(SLATE);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(`Confidence: ${cleanbiResult.confidence}%`, ctx.MARGIN + 150, panelY + 82);
  doc.text(`Data Quality: ${cleanbiResult.dataQuality}`, ctx.MARGIN + 150, panelY + 100);
  doc.text(`Tier: ${tierConfig.name}`, ctx.MARGIN + 150, panelY + 118);

  // Generated date (right side of panel)
  ctx.setText(SLATE);
  doc.setFontSize(10);
  doc.text(
    `Generated ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`,
    ctx.MARGIN + panelW - 14,
    panelY + 118,
    { align: "right" },
  );

  coverDisclaimerShield(ctx);

  // ── Page 2 — Score breakdown ──────────────────────────────────────
  addContentPage(ctx, chrome);
  sectionHeader("01", "Score Breakdown — 17 Factors");

  // Prefer canonical 17-factor master score when available; otherwise fall back to the 5-factor Google breakdown.
  const factors: Array<{ name: string; score: number }> = masterScore
    ? [
        { name: "Rent % of Revenue", score: masterScore.factors.rentToRevenueRatio.score },
        { name: "EBITDA Margin", score: masterScore.factors.ebitdaMargin.score },
        { name: "Turns Per Day", score: masterScore.factors.turnsPerDay.score },
        { name: "Market Saturation", score: masterScore.factors.marketSaturation.score },
        { name: "DSCR", score: masterScore.factors.dscr.score },
        { name: "Renter Percentage", score: masterScore.factors.renterPercentage.score },
        { name: "Population Density", score: masterScore.factors.populationDensity.score },
        { name: "Traffic Score", score: masterScore.factors.trafficScore.score },
        { name: "Equipment Mix", score: masterScore.factors.equipmentMix.score },
        { name: "Median Income", score: masterScore.factors.medianIncome.score },
        { name: "Utilities % Revenue", score: masterScore.factors.utilitiesRevenue.score },
        { name: "Parking Score", score: masterScore.factors.parkingScore.score },
        { name: "Cashless Enabled", score: masterScore.factors.cashlessEnabled.score },
        { name: "WDF Space (sq ft)", score: masterScore.factors.wdfSpace.score },
        { name: "Household Size", score: masterScore.factors.householdSize.score },
        { name: "Delivery Ready", score: masterScore.factors.deliveryReady.score },
        { name: "Curbside Ready", score: masterScore.factors.curbsideReady.score },
      ]
    : (() => {
        const bd = cleanbiResult.breakdown || {};
        return [
          { name: "Foot Traffic", score: bd.footTraffic?.score ?? 0 },
          { name: "Competition", score: bd.competition?.score ?? 0 },
          { name: "Reviews", score: bd.reviews?.score ?? 0 },
          { name: "Location", score: bd.location?.score ?? 0 },
          { name: "Visibility", score: bd.visibility?.score ?? 0 },
        ];
      })();

  factors.forEach((cat) => {
    scoreBar(
      cat.name,
      cat.score,
      0,
      `Score: ${cat.score}/100`,
    );
  });

  // ── Competitive Analysis ──────────────────────────────────────────
  const competitors = competitorData?.competitors || breakdown.competition?.data?.competitors || [];
  if (competitors.length > 0 || competitorData) {
    sectionHeader("02", "Competitive Analysis");
    para(`Number of competitors in area: ${competitors.length}`);
    competitors.slice(0, 6).forEach((comp: any) => {
      const dist = comp.distance ? ` (${comp.distance})` : "";
      const rating = comp.rating != null ? `${comp.rating}★` : "—";
      bullet(`${comp.name} · ${rating}${dist}`);
    });
    if (competitorData?.marketPosition) {
      ctx.y += 4;
      para(`Market Position: ${competitorData.marketPosition}`);
    }
    if (competitorData?.competitiveAdvantage) {
      para(`Recommended Edge: ${competitorData.competitiveAdvantage}`);
    }
  }

  // ── Walk / Transit / Bike scores ─────────────────────────────────
  if (walkScoreData && walkScoreData.status === "success") {
    sectionHeader("03", "Walkability & Accessibility");
    const cells = [
      {
        label: "Walk Score",
        value: `${walkScoreData.walkScore}/100`,
        tint: tintForScore(walkScoreData.walkScore, 100),
      },
    ];
    if (walkScoreData.transitScore !== null && walkScoreData.transitScore !== undefined) {
      cells.push({
        label: "Transit Score",
        value: `${walkScoreData.transitScore}/100`,
        tint: tintForScore(walkScoreData.transitScore, 100),
      });
    }
    if (walkScoreData.bikeScore !== null && walkScoreData.bikeScore !== undefined) {
      cells.push({
        label: "Bike Score",
        value: `${walkScoreData.bikeScore}/100`,
        tint: tintForScore(walkScoreData.bikeScore, 100),
      });
    }
    statGrid(cells, { cols: cells.length });
    if (walkScoreData.walkDescription) para(walkScoreData.walkDescription);
  }

  // ── Demographics & Market ────────────────────────────────────────
  if (enrichedData?.demographics || demographicData) {
    sectionHeader("04", "Demographics & Market Data");
    if (enrichedData?.demographics) {
      const demo = enrichedData.demographics;
      statGrid(
        [
          { label: "Pop. Density", value: `${fmtNum(demo.populationDensity)}/sq mi` },
          { label: "Median HH Income", value: fmtMoneyFull(demo.medianHouseholdIncome) },
          { label: "Renter %", value: `${Math.round(demo.renterPercentage)}%` },
          { label: "Median Age", value: String(demo.medianAge) },
        ],
        { cols: 4 },
      );
      statGrid(
        [
          { label: "Housing Units", value: fmtNum(demo.housingUnits) },
          {
            label: "Laundry Demand",
            value: `${demo.laundryDemandIndex}/100`,
            tint: tintForScore(demo.laundryDemandIndex, 100),
          },
        ],
        { cols: 2 },
      );
      para(
        `Source: ${demo.dataSource} (${Math.round(demo.dataConfidence * 100)}% confidence)`,
        { color: SLATE, size: 8 },
      );
    } else if (demographicData) {
      para(`Population Density: ${demographicData.populationDensity}`);
      para(`Median Income: ${demographicData.medianIncome}`);
      para(demographicData.householdTypes);
      para(demographicData.ageDistribution);
    }
  }

  // ── Property Intelligence (Pro+) ─────────────────────────────────
  if (enrichedData?.property) {
    sectionHeader("05", "Property Intelligence");
    const prop = enrichedData.property;
    statGrid(
      [
        { label: "Assessed Value", value: fmtMoneyFull(prop.assessedValue) },
        { label: "Market Value", value: fmtMoneyFull(prop.marketValue) },
        { label: "Year Built", value: String(prop.yearBuilt) },
        { label: "Building Sq Ft", value: fmtNum(prop.buildingSqFt) },
      ],
      { cols: 4 },
    );
    statGrid(
      [
        { label: "Property Type", value: prop.propertyType },
        { label: "Annual Taxes", value: fmtMoneyFull(prop.taxAmount) },
      ],
      { cols: 2 },
    );
    para(
      `Source: ${prop.dataSource} (${Math.round(prop.dataConfidence * 100)}% confidence)`,
      { color: SLATE, size: 8 },
    );
  }

  // ── Growth Signals (Pro+) ────────────────────────────────────────
  if (enrichedData?.growthSignals) {
    sectionHeader("06", "Market Growth Signals");
    const growth = enrichedData.growthSignals;
    statGrid(
      [
        {
          label: "Growth Score",
          value: `${growth.growthScore}/100`,
          tint: tintForScore(growth.growthScore, 100),
        },
        { label: "Recent Permits", value: fmtNum(growth.recentPermits) },
        { label: "New Construction", value: fmtNum(growth.newConstructionPermits) },
      ],
      { cols: 3 },
    );
    statGrid(
      [
        {
          label: "1-Yr Home Value",
          value: `${growth.homeValueChange1Yr >= 0 ? "+" : ""}${growth.homeValueChange1Yr.toFixed(1)}%`,
          tint: growth.homeValueChange1Yr >= 0 ? GREEN : RED,
        },
        {
          label: "5-Yr Home Value",
          value: `${growth.homeValueChange5Yr >= 0 ? "+" : ""}${growth.homeValueChange5Yr.toFixed(1)}%`,
          tint: growth.homeValueChange5Yr >= 0 ? GREEN : RED,
        },
        { label: "Inventory", value: String(growth.inventoryLevel) },
      ],
      { cols: 3 },
    );
  }

  // ── Valuation Estimate (Pro+) ────────────────────────────────────
  if (tierConfig.includesValuation) {
    addContentPage(ctx, chrome);
    sectionHeader("07", "Business Valuation Estimate");

    const gradeMultiples: Record<string, { min: number; mid: number; max: number }> = {
      A: { min: 4.0, mid: 4.75, max: 5.5 },
      B: { min: 2.8, mid: 3.4, max: 4.0 },
      C: { min: 1.8, mid: 2.3, max: 2.8 },
      "Needs Work": { min: 0.8, mid: 1.3, max: 1.8 },
    };
    const multiples = gradeMultiples[cleanbiResult.grade] || gradeMultiples.C;
    const avgRevenue = 250000;
    const avgEbitdaMargin = 0.25;
    const estimatedEbitda = avgRevenue * avgEbitdaMargin;
    const lowVal = Math.round(estimatedEbitda * multiples.min);
    const midVal = Math.round(estimatedEbitda * multiples.mid);
    const highVal = Math.round(estimatedEbitda * multiples.max);

    para(
      `Industry-benchmark example using $250,000 revenue at 25% EBITDA margin. Multiples derived from the CLEANBI grade for this address.`,
      { color: SLATE },
    );
    statGrid(
      [
        { label: "Low (×" + multiples.min + ")", value: fmtMoneyFull(lowVal) },
        { label: "Mid (×" + multiples.mid + ")", value: fmtMoneyFull(midVal), tint: gColor },
        { label: "High (×" + multiples.max + ")", value: fmtMoneyFull(highVal) },
      ],
      { cols: 3 },
    );

    para("Methodology");
    bullet(`EBITDA multiple: ${multiples.mid}x (mid-range for Grade ${cleanbiResult.grade})`);
    bullet(`Revenue multiple: 0.8x – 1.2x (industry standard)`);
    bullet(`Asset-based: Equipment FMV + working capital`);

    para(
      "Illustrative only. Actual valuation requires verified financials. For a precise valuation, schedule a consultation with Larry Larsen.",
      { color: SLATE, size: 9 },
    );
  }

  // ── Vision AI Analysis (Pro+) ────────────────────────────────────
  if (visionAnalysis) {
    addContentPage(ctx, chrome);
    sectionHeader("08", "Vision AI Analysis");
    const va = visionAnalysis.streetViewAnalysis;
    statGrid(
      [
        {
          label: "Visual Score",
          value: `${va.overallScore}/100`,
          tint: tintForScore(va.overallScore, 100),
        },
      ],
      { cols: 1 },
    );
    bullet(`Building Condition: ${va.buildingCondition}`);
    bullet(`Parking Availability: ${va.parkingAvailability}`);
    bullet(`Street Visibility: ${va.visibility}`);
    bullet(`Signage Quality: ${va.signage}`);

    if (visionAnalysis.aerialAnalysis) {
      ctx.y += 6;
      para(`Surrounding Area: ${visionAnalysis.aerialAnalysis.surroundingArea}`);
      para(`Accessibility: ${visionAnalysis.aerialAnalysis.accessibility}`);
      if (visionAnalysis.aerialAnalysis.nearbyAmenities?.length > 0) {
        para(`Nearby Amenities: ${visionAnalysis.aerialAnalysis.nearbyAmenities.join(", ")}`);
      }
    }
  }

  // ── AI Insights (Enterprise) ─────────────────────────────────────
  if (aiInsights) {
    addContentPage(ctx, chrome);
    sectionHeader("09", "Executive Summary");
    para(aiInsights.executiveSummary);

    sectionHeader("10", "Key Opportunities");
    aiInsights.keyOpportunities.forEach((opp) => bullet(opp));

    sectionHeader("11", "Risk Factors");
    aiInsights.riskFactors.forEach((risk) => bullet(risk));

    sectionHeader("12", "Strategic Recommendations");
    aiInsights.recommendations.forEach((rec, idx) => {
      ensureSpace(50);
      ctx.setText(NAVY);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text(`${idx + 1}. ${rec.action}`, ctx.MARGIN, ctx.y);
      ctx.y += 14;
      ctx.setText(SLATE);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.text(`Impact: ${rec.impact.toUpperCase()}  ·  Timeframe: ${rec.timeframe}`, ctx.MARGIN, ctx.y);
      ctx.y += 12;
      if (rec.estimatedRoi) {
        doc.text(`ROI: ${rec.estimatedRoi}`, ctx.MARGIN, ctx.y);
        ctx.y += 12;
      }
      ctx.y += 6;
    });

    sectionHeader("13", "Market Analysis");
    para(`Market Opportunity: ${aiInsights.marketOpportunity}`);
    para(`Projected Growth: ${aiInsights.projectedGrowth}`);
  }

  // ── Recommendations (always) ─────────────────────────────────────
  if (cleanbiResult.recommendations?.length > 0) {
    sectionHeader("14", "Recommendations");
    cleanbiResult.recommendations.forEach((rec: string) => bullet(rec));
  }

  if (cleanbiResult.warnings?.length > 0) {
    sectionHeader("15", "Warnings");
    cleanbiResult.warnings.forEach((w: string) => bullet(w));
  }

  // ── Final upsell page ────────────────────────────────────────────
  // Honest math card: Pro pays for itself at 2 reports/mo. The PDF is our
  // highest-attention surface; not using it for upsell would be leaving
  // money on the table. Runs on EVERY tier (free claim AND paid).
  addContentPage(ctx, chrome);

  // Hero band (gold) anchored just below the page header
  ctx.setFill(GOLD);
  doc.rect(0, ctx.y - 8, ctx.PAGE_W, 56, "F");
  ctx.setText(NAVY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("Score every deal — not just one.", ctx.MARGIN, ctx.y + 18);
  ctx.setText(NAVY);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text("You just saw the 17-factor view of ONE address.", ctx.MARGIN, ctx.y + 38);
  ctx.y += 80;

  sectionHeader("", "The math most buyers miss");
  const mathLines = [
    "Single CLEANBI report:  $49 each",
    "Pro subscription:       $149/mo  =  unlimited reports",
    "",
    "If you'll score 2+ addresses this month, Pro is cheaper than buying singles.",
    "Most serious buyers run 4-6 reports before they commit. At 4 reports, Pro saves",
    "you $117 in the first month — and keeps saving every month after that.",
  ];
  mathLines.forEach((line) => para(line));

  para("What Pro adds beyond unlimited reports:");
  [
    "Deal Alerts — same-day email when a new listing matches your buy box",
    "Hood Reports — full ZIP-level market intelligence (free tier: 3 ZIPs/wk)",
    "Side-by-side comparison up to 3 locations",
    "AI Deal Scoring & Snapshot Analysis",
    "My Laundromat dashboard — live valuation, financial tracking, AI diagnostics",
    "80+ financial calculators (TPD, Retool, WDF Optimizer, Acquisition Bundle)",
    "Saved analyses + portfolio tracking",
  ].forEach((line) => bullet(line));

  // CTA band
  ensureSpace(70);
  ctx.setFill(GOLD);
  doc.rect(ctx.MARGIN, ctx.y, ctx.CONTENT_W, 38, "F");
  ctx.setText(NAVY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("Try Pro free for 7 days. No charge until day 7.", ctx.PAGE_W / 2, ctx.y + 16, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("washbizhub.com/pricing  —  cancel anytime in one click", ctx.PAGE_W / 2, ctx.y + 30, { align: "center" });
  ctx.y += 52;

  ctx.setText(SLATE);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(9);
  doc.text(
    "30-day money-back guarantee. 80,000+ laundromat professionals trust WashBizHub data.",
    ctx.PAGE_W / 2,
    ctx.y,
    { align: "center" },
  );

  return Buffer.from(doc.output("arraybuffer"));
}

export async function generateCleanbiReport(
  address: string,
  tier: ReportTier,
  userId?: string
): Promise<ReportGenerationResult> {
  const tierConfig = REPORT_TIERS[tier];

  const cleanbiResult = await calculateGoogleCleanbi({ address });

  const lat = cleanbiResult.breakdown.location.data.coordinates.lat;
  const lng = cleanbiResult.breakdown.location.data.coordinates.lng;
  const formattedAddress = cleanbiResult.breakdown.location.data.formattedAddress || address;

  let visionAnalysis: VisionAnalysisResult | undefined;
  let competitorData: CompetitorDeepDive | undefined;
  let demographicData: DemographicData | undefined;
  let aiInsights: AiInsights | undefined;
  let walkScoreData: WalkScoreResult | undefined;
  let enrichedData: EnrichedCLEANBIData | undefined;
  let masterScore: CLEANBIMasterScore | undefined;

  // Fetch Walk Score for standard tier and above
  if (tierConfig.includesWalkScore) {
    try {
      walkScoreData = await getWalkScore(lat, lng, formattedAddress);
      console.log(`📊 Walk Score fetched: ${walkScoreData.walkScore}`);
    } catch (error) {
      console.error("Walk Score fetch error:", error);
    }
  }

  // Fetch enriched data (demographics, property, etc.) for standard tier and above
  if (tierConfig.includesDemographics || tierConfig.includesProperty) {
    try {
      const enrichmentTier = tier === 'quick' ? 'free' :
                             tier === 'standard' ? 'starter' :
                             tier === 'pro' ? 'pro' : 'enterprise';
      enrichedData = await enrichCLEANBIData(address, { tier: enrichmentTier });

      // Build demographic data for PDF
      if (enrichedData) {
        demographicData = {
          populationDensity: `${enrichedData.demographics.populationDensity.toLocaleString()} people/sq mi`,
          medianIncome: `$${enrichedData.demographics.medianHouseholdIncome.toLocaleString()}`,
          ageDistribution: `Median age: ${enrichedData.demographics.medianAge}`,
          householdTypes: `${Math.round(enrichedData.demographics.renterPercentage)}% renters`,
          growthTrend: enrichedData.growthSignals?.growthScore
            ? `Growth Score: ${enrichedData.growthSignals.growthScore}/100`
            : "Data not available"
        };
        // Compute canonical 17-factor master score whenever we have enriched data
        masterScore = calculateCLEANBIMasterScore(enrichedData);
      }
      console.log(`📊 Enriched data fetched: ${enrichedData?.dataQuality.sourcesUsed.join(', ')}`);
    } catch (error) {
      console.error("Data enrichment error:", error);
    }
  }

  if (tierConfig.includesVision) {
    const streetViewUrl = await fetchStreetViewImage(lat, lng);
    if (streetViewUrl) {
      visionAnalysis = await analyzeImageWithVision(streetViewUrl);
      visionAnalysis.imageUrl = streetViewUrl;
    }
  }

  if (tierConfig.includesDeepCompetitor) {
    const competitors = cleanbiResult.breakdown.competition.data.competitors || [];
    competitorData = await getDeepCompetitorAnalysis(lat, lng, competitors);
  }

  if (tierConfig.includesAiInsights) {
    aiInsights = await generateAiInsights(cleanbiResult, visionAnalysis, competitorData);
  }

  const pdfBuffer = generatePDF(
    address,
    cleanbiResult,
    tier,
    visionAnalysis,
    competitorData,
    demographicData,
    aiInsights,
    walkScoreData,
    enrichedData,
    masterScore
  );

  let pdfUrl = "";
  
  try {
    const objectStorage = new ObjectStorageService();
    const privateDir = objectStorage.getPrivateObjectDir();
    const timestamp = Date.now();
    const sanitizedAddress = address.replace(/[^a-zA-Z0-9]/g, "_").substring(0, 50);
    const fileName = `cleanbi-reports/${userId || "anonymous"}/${sanitizedAddress}_${timestamp}.pdf`;
    const fullPath = `${privateDir}/${fileName}`;

    const pathParts = fullPath.split("/");
    const bucketName = pathParts[1];
    const objectName = pathParts.slice(2).join("/");

    const bucket = objectStorageClient.bucket(bucketName);
    const file = bucket.file(objectName);

    await file.save(pdfBuffer, {
      contentType: "application/pdf",
      metadata: {
        cacheControl: "public, max-age=31536000",
      },
    });

    pdfUrl = `/objects/${fileName}`;
  } catch (error) {
    console.error("Error uploading PDF to object storage:", error);
    pdfUrl = `/api/cleanbi/reports/download/${randomUUID()}`; // Fallback URL pattern
  }

  return {
    pdfBuffer,
    pdfUrl,
    reportData: {
      cleanbiScore: masterScore ? masterScore.cleanbiScore : cleanbiResult.score,
      cleanbiGrade: masterScore ? masterScore.grade : cleanbiResult.grade,
      visionAnalysis,
      competitorData,
      demographicData,
      aiInsights,
      masterScore,
    },
  };
}
