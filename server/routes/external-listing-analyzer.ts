import { getErrorMessage } from "../utils/errors";
import { Router } from "express";
import { requireAuth } from "../services/unified-auth";
import { db } from "../db";
import { savedItems } from "@shared/schema";
import { GoogleGenerativeAI } from "@google/generative-ai";
import multer from "multer";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];
    cb(null, allowed.includes(file.mimetype));
  },
});

// Deal type captures how a laundromat is actually being sold. Each branch
// changes which fields matter, what the cap rate represents, and how we score
// missing data. See analyze-listing UI for the matching selector.
export type DealType =
  | "business_leased"          // going concern in a leased space (default / most common)
  | "business_plus_realestate" // going concern + the building is included
  | "asset_only"               // equipment-only sale (no business / relocation)
  | "real_estate_only";        // vacant building / RE-only acquisition

interface ExternalListingData {
  address: string;
  city?: string;
  state?: string;
  askingPrice?: number;
  monthlyRevenue?: number;
  annualRevenue?: number;
  monthlyExpenses?: number;
  cashFlow?: number;
  squareFootage?: number;
  washerCount?: number;
  dryerCount?: number;
  totalMachines?: number;
  leaseYearsRemaining?: number;
  monthlyRent?: number;
  equipmentAge?: number;
  listingTitle?: string;
  brokerName?: string;
  sourceUrl?: string;
  notes?: string;
  // Deal-type-aware fields (all optional; default behavior = business_leased).
  dealType?: DealType;
  isFsbo?: boolean;            // listed by owner instead of a broker
  realEstateValue?: number;    // when dealType=business_plus_realestate, the RE allocation inside askingPrice
  propertyTaxes?: number;      // annual; used when RE is owned
  propertyInsurance?: number;  // annual; used when RE is owned
}

interface AnalysisResult {
  listing: ExternalListingData;
  financials: {
    capRate: number | null;             // headline cap rate on full asking price
    businessCapRate: number | null;     // business-only cap rate when RE is included
    roi: number | null;
    cashOnCash: number | null;
    paybackMonths: number | null;
    profitMargin: number | null;
    askingMultiple: number | null;
    annualCashFlow: number | null;
    monthlyCashFlow: number | null;
    businessValueImplied: number | null; // askingPrice - realEstateValue when RE included
  };
  assessment: {
    score: number;
    grade: string;
    gradeColor: string;
    summary: string;
    strengths: string[];
    concerns: string[];
    recommendation: string;
  };
  savedItemId?: string;
}

function getGradeInfo(score: number): { grade: string; color: string } {
  if (score >= 85) return { grade: "A", color: "#22C55E" };
  if (score >= 70) return { grade: "B", color: "#A3E635" };
  if (score >= 55) return { grade: "C", color: "#FBBF24" };
  return { grade: "Needs Work", color: "#C8A661" };
}

function calculateFinancials(data: ExternalListingData) {
  const dealType: DealType = data.dealType || "business_leased";
  const isAssetOnly = dealType === "asset_only";
  const isReOnly = dealType === "real_estate_only";
  const reIncluded = dealType === "business_plus_realestate";

  const annualRevenue = isAssetOnly || isReOnly
    ? null
    : data.annualRevenue || (data.monthlyRevenue ? data.monthlyRevenue * 12 : null);

  // When the buyer owns the building, swap rent for the actual ownership costs.
  // When equipment-only, no real-estate carry exists at all.
  let annualExpenses: number | null = null;
  if (!isAssetOnly && !isReOnly) {
    annualExpenses = data.monthlyExpenses ? data.monthlyExpenses * 12 : null;
    if (reIncluded) {
      const carry = (data.propertyTaxes || 0) + (data.propertyInsurance || 0);
      if (carry > 0) annualExpenses = (annualExpenses || 0) + carry;
    }
  }

  const annualCashFlow = isAssetOnly || isReOnly
    ? null
    : data.cashFlow
    ? data.cashFlow * 12
    : annualRevenue && annualExpenses
    ? annualRevenue - annualExpenses
    : null;
  const monthlyCashFlow = annualCashFlow ? annualCashFlow / 12 : null;

  // Implied business value when the building is bundled into the asking price.
  // If the seller didn't break it out, fall back to a $/sqft heuristic later;
  // for now we only compute when explicitly provided.
  const businessValueImplied = reIncluded && data.askingPrice && data.realEstateValue
    ? Math.max(0, data.askingPrice - data.realEstateValue)
    : null;

  let capRate: number | null = null;
  if (annualCashFlow && data.askingPrice && data.askingPrice > 0) {
    capRate = parseFloat(((annualCashFlow / data.askingPrice) * 100).toFixed(2));
  }

  // Business-only cap rate isolates the operating return from the real-estate
  // appreciation play — critical for RE-included deals so users don't think a
  // 4% blended cap is "low" when the business itself is yielding 18%.
  let businessCapRate: number | null = null;
  if (annualCashFlow && businessValueImplied && businessValueImplied > 0) {
    businessCapRate = parseFloat(((annualCashFlow / businessValueImplied) * 100).toFixed(2));
  }

  let roi: number | null = null;
  if (annualCashFlow && data.askingPrice && data.askingPrice > 0) {
    roi = parseFloat(((annualCashFlow / data.askingPrice) * 100).toFixed(2));
  }

  let cashOnCash: number | null = null;
  const downPayment = data.askingPrice ? data.askingPrice * 0.2 : null;
  if (annualCashFlow && downPayment && downPayment > 0) {
    cashOnCash = parseFloat(((annualCashFlow / downPayment) * 100).toFixed(2));
  }

  let paybackMonths: number | null = null;
  if (data.askingPrice && monthlyCashFlow && monthlyCashFlow > 0) {
    paybackMonths = Math.round(data.askingPrice / monthlyCashFlow);
  }

  let profitMargin: number | null = null;
  if (annualCashFlow && annualRevenue && annualRevenue > 0) {
    profitMargin = parseFloat(((annualCashFlow / annualRevenue) * 100).toFixed(2));
  }

  let askingMultiple: number | null = null;
  if (data.askingPrice && annualCashFlow && annualCashFlow > 0) {
    askingMultiple = parseFloat((data.askingPrice / annualCashFlow).toFixed(2));
  }

  return {
    capRate,
    businessCapRate,
    roi,
    cashOnCash,
    paybackMonths,
    profitMargin,
    askingMultiple,
    annualCashFlow,
    monthlyCashFlow,
    businessValueImplied,
  };
}

function assessListing(data: ExternalListingData, financials: ReturnType<typeof calculateFinancials>) {
  const dealType: DealType = data.dealType || "business_leased";
  const isAssetOnly = dealType === "asset_only";
  const isReOnly = dealType === "real_estate_only";
  const reIncluded = dealType === "business_plus_realestate";
  const isFsbo = data.isFsbo === true;

  let score = 50;
  const strengths: string[] = [];
  const concerns: string[] = [];

  // For RE-included deals, score the BUSINESS cap rate (not the blended one),
  // since the real-estate piece is a separate appreciation play.
  const headlineCap = reIncluded && financials.businessCapRate !== null
    ? financials.businessCapRate
    : financials.capRate;
  if (headlineCap !== null && !isAssetOnly && !isReOnly) {
    if (headlineCap >= 15) { score += 12; strengths.push(reIncluded ? "Strong business cap rate above 15%" : "Strong cap rate above 15%"); }
    else if (headlineCap >= 10) { score += 8; strengths.push("Healthy cap rate above 10%"); }
    else if (headlineCap >= 6) { score += 4; }
    else { score -= 5; concerns.push(`Low cap rate (${headlineCap}%) — pricing may be aggressive`); }
  }

  if (financials.profitMargin !== null) {
    if (financials.profitMargin >= 40) { score += 10; strengths.push("Excellent profit margin above 40%"); }
    else if (financials.profitMargin >= 25) { score += 6; strengths.push("Good profit margin above 25%"); }
    else if (financials.profitMargin >= 15) { score += 2; }
    else { score -= 5; concerns.push("Thin profit margin — review expense structure"); }
  }

  if (financials.askingMultiple !== null && !isAssetOnly && !isReOnly) {
    // For RE-included deals the multiple is inflated by the building, so
    // soften the penalty unless the user provided a realEstateValue split.
    const usingBlended = reIncluded && financials.businessValueImplied === null;
    if (financials.askingMultiple <= 2.5) { score += 8; strengths.push("Asking price is below 2.5x cash flow — good value"); }
    else if (financials.askingMultiple <= 4) { score += 4; }
    else if (financials.askingMultiple <= 6) { score -= usingBlended ? 0 : 2; }
    else { score -= usingBlended ? 3 : 8; if (!usingBlended) concerns.push(`High asking multiple (${financials.askingMultiple}x) — may be overpriced`); }
  }

  // Lease handling — only matters for leased going concerns. When the buyer
  // owns the building, no lease is a STRENGTH (control + no renewal risk).
  if (dealType === "business_leased") {
    if (data.leaseYearsRemaining !== undefined && data.leaseYearsRemaining !== null) {
      if (data.leaseYearsRemaining >= 10) { score += 6; strengths.push("Long lease remaining (10+ years)"); }
      else if (data.leaseYearsRemaining >= 5) { score += 3; }
      else if (data.leaseYearsRemaining < 3) { score -= 8; concerns.push("Short lease remaining — renegotiation risk"); }
    } else {
      concerns.push("No lease info provided — confirm remaining term before LOI");
    }
  } else if (reIncluded || isReOnly) {
    score += 6;
    strengths.push("Real estate included — owner-controlled, no lease renewal risk");
  }

  // Rent-to-revenue only applies when there's actual rent.
  if (dealType === "business_leased" && data.monthlyRent && data.monthlyRevenue) {
    const rentRatio = data.monthlyRent / data.monthlyRevenue;
    if (rentRatio <= 0.15) { score += 5; strengths.push("Low rent-to-revenue ratio (under 15%)"); }
    else if (rentRatio <= 0.25) { score += 2; }
    else if (rentRatio > 0.35) { score -= 6; concerns.push("Rent exceeds 35% of revenue — high occupancy cost"); }
  }

  if (data.totalMachines || (data.washerCount && data.dryerCount)) {
    const total = data.totalMachines || ((data.washerCount || 0) + (data.dryerCount || 0));
    if (total >= 50) { score += 4; strengths.push(`Large operation (${total} machines)`); }
    else if (total >= 20) { score += 2; }
  }

  if (!isAssetOnly && !isReOnly && data.squareFootage && data.monthlyRevenue) {
    const revenuePerSqFt = (data.monthlyRevenue * 12) / data.squareFootage;
    if (revenuePerSqFt >= 80) { score += 5; strengths.push("High revenue per square foot"); }
    else if (revenuePerSqFt >= 40) { score += 2; }
    else { concerns.push("Low revenue per square foot — potential for optimization"); }
  }

  // Equipment age matters most when buying equipment. For asset-only deals
  // it's the dominant scoring signal.
  if (data.equipmentAge !== undefined && data.equipmentAge !== null) {
    const weight = isAssetOnly ? 2 : 1;
    if (data.equipmentAge <= 3) { score += 4 * weight; strengths.push("New equipment (under 3 years)"); }
    else if (data.equipmentAge <= 7) { score += 2 * weight; }
    else if (data.equipmentAge > 12) { score -= 5 * weight; concerns.push("Aging equipment — budget for replacement"); }
  } else if (isAssetOnly) {
    concerns.push("Equipment age not provided — critical for valuing an asset purchase");
  }

  // Asset-only deals: anchor on cost-per-machine instead of cap rate.
  if (isAssetOnly && data.askingPrice) {
    const machines = data.totalMachines || ((data.washerCount || 0) + (data.dryerCount || 0));
    if (machines > 0) {
      const perMachine = data.askingPrice / machines;
      if (perMachine <= 1500) { score += 10; strengths.push(`Strong per-machine cost ($${Math.round(perMachine).toLocaleString()})`); }
      else if (perMachine <= 3000) { score += 4; }
      else if (perMachine > 5000) { score -= 6; concerns.push(`High per-machine cost ($${Math.round(perMachine).toLocaleString()}) — verify equipment condition`); }
    }
  }

  // FSBO context — not a score change, but flag it so concerns/strengths reflect
  // realistic expectations (more negotiation room, less polished docs).
  if (isFsbo && !isAssetOnly && !isReOnly) {
    strengths.push("Listed by owner — typically more room to negotiate price and terms");
    concerns.push("Owner-prepared financials — verify revenue with bank statements and tax returns");
  }

  score = Math.max(0, Math.min(100, score));

  if (strengths.length === 0 && score >= 50) {
    strengths.push("Listing data provided for initial review");
  }
  if (concerns.length === 0 && score < 70) {
    concerns.push("Limited data available — run full CLEANBI analysis for deeper insights");
  }

  const { grade, color } = getGradeInfo(score);

  let recommendation: string;
  if (isAssetOnly) {
    recommendation = score >= 70
      ? "Equipment package looks worth the move — verify machine condition in person before transport costs."
      : "Equipment-only deal — pencil out removal, transport, and reinstall before deciding.";
  } else if (isReOnly) {
    recommendation = "Real-estate-only acquisition — run a CLEANBI location score and a buildout proforma before committing.";
  } else if (score >= 85) recommendation = "Strong opportunity — proceed with due diligence and run full CLEANBI analysis for location intelligence.";
  else if (score >= 70) recommendation = "Good potential — worth investigating further. Run CLEANBI for demographic and competition data.";
  else if (score >= 55) recommendation = "Fair opportunity — some areas need attention. Compare with other listings and consult the AI Council.";
  else recommendation = "Needs strategic review — consider negotiating price or exploring alternative listings.";

  const summary = `This listing scores a ${grade} (${score}/100) based on the ${isAssetOnly ? "equipment and pricing" : isReOnly ? "real-estate" : "financial and operational"} data provided. ${strengths.length > 0 ? strengths[0] + "." : ""} ${concerns.length > 0 ? concerns[0] + "." : ""}`;

  return { score, grade, gradeColor: color, summary, strengths, concerns, recommendation };
}

async function extractFromFileWithAI(buffer: Buffer, mimeType: string): Promise<Partial<ExternalListingData>> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("AI extraction unavailable");
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

  const base64 = buffer.toString("base64");

  const prompt = `You are analyzing a laundromat business listing document (broker flyer, listing sheet, or advertisement). Extract ALL available business details and return them as a JSON object with these fields:

{
  "listingTitle": "string - business name or listing headline",
  "address": "string - full street address",
  "city": "string",
  "state": "string - 2-letter abbreviation",
  "askingPrice": number,
  "monthlyRevenue": number,
  "annualRevenue": number,
  "monthlyExpenses": number,
  "cashFlow": number (monthly),
  "squareFootage": number,
  "washerCount": number,
  "dryerCount": number,
  "totalMachines": number,
  "leaseYearsRemaining": number,
  "monthlyRent": number,
  "equipmentAge": number (years),
  "brokerName": "string",
  "dealType": "one of: business_leased | business_plus_realestate | asset_only | real_estate_only",
  "isFsbo": boolean (true if listed by owner / FSBO / no broker mentioned),
  "realEstateValue": number (if the listing breaks out the real-estate portion of the asking price),
  "propertyTaxes": number (annual, only if real estate is included),
  "propertyInsurance": number (annual, only if real estate is included)
}

Deal type rules:
- "business_plus_realestate" if the listing mentions "real estate included", "building included", "property included", or lists the building/land as part of the sale.
- "asset_only" if it's described as equipment-only, machine package, relocation, or has no business operations attached.
- "real_estate_only" if it's a vacant building or land sale with no operating business.
- "business_leased" otherwise (the default).

Only include fields you can confidently extract. Use null for unknown values. Return ONLY valid JSON, no markdown or explanation.`;

  const result = await model.generateContent([
    { text: prompt },
    {
      inlineData: {
        mimeType: mimeType === "application/pdf" ? "application/pdf" : mimeType,
        data: base64,
      },
    },
  ]);

  const text = result.response.text();
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("Could not parse AI extraction result");

  const parsed = JSON.parse(jsonMatch[0]);
  const cleaned: Partial<ExternalListingData> = {};

  if (parsed.listingTitle) cleaned.listingTitle = parsed.listingTitle;
  if (parsed.address) cleaned.address = parsed.address;
  if (parsed.city) cleaned.city = parsed.city;
  if (parsed.state) cleaned.state = parsed.state;
  if (parsed.askingPrice) cleaned.askingPrice = Number(parsed.askingPrice);
  if (parsed.monthlyRevenue) cleaned.monthlyRevenue = Number(parsed.monthlyRevenue);
  if (parsed.annualRevenue) cleaned.annualRevenue = Number(parsed.annualRevenue);
  if (parsed.monthlyExpenses) cleaned.monthlyExpenses = Number(parsed.monthlyExpenses);
  if (parsed.cashFlow) cleaned.cashFlow = Number(parsed.cashFlow);
  if (parsed.squareFootage) cleaned.squareFootage = Number(parsed.squareFootage);
  if (parsed.washerCount) cleaned.washerCount = Number(parsed.washerCount);
  if (parsed.dryerCount) cleaned.dryerCount = Number(parsed.dryerCount);
  if (parsed.totalMachines) cleaned.totalMachines = Number(parsed.totalMachines);
  if (parsed.leaseYearsRemaining) cleaned.leaseYearsRemaining = Number(parsed.leaseYearsRemaining);
  if (parsed.monthlyRent) cleaned.monthlyRent = Number(parsed.monthlyRent);
  if (parsed.equipmentAge) cleaned.equipmentAge = Number(parsed.equipmentAge);
  if (parsed.brokerName) cleaned.brokerName = parsed.brokerName;
  if (typeof parsed.dealType === "string") {
    const allowed: DealType[] = ["business_leased", "business_plus_realestate", "asset_only", "real_estate_only"];
    if (allowed.includes(parsed.dealType as DealType)) cleaned.dealType = parsed.dealType as DealType;
  }
  if (typeof parsed.isFsbo === "boolean") cleaned.isFsbo = parsed.isFsbo;
  if (parsed.realEstateValue) cleaned.realEstateValue = Number(parsed.realEstateValue);
  if (parsed.propertyTaxes) cleaned.propertyTaxes = Number(parsed.propertyTaxes);
  if (parsed.propertyInsurance) cleaned.propertyInsurance = Number(parsed.propertyInsurance);

  return cleaned;
}

function isPrivateIp(ip: string): boolean {
  const { isIP } = require("net") as typeof import("net");
  if (isIP(ip) === 4) {
    if (ip === "0.0.0.0" || ip === "255.255.255.255") return true;
    if (/^127\./.test(ip)) return true;
    if (/^10\./.test(ip)) return true;
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return true;
    if (/^192\.168\./.test(ip)) return true;
    if (/^169\.254\./.test(ip)) return true;
    if (/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(ip)) return true;
    if (/^192\.0\.2\./.test(ip)) return true;
    if (/^198\.51\.100\./.test(ip)) return true;
    if (/^203\.0\.113\./.test(ip)) return true;
    if (/^240\./.test(ip)) return true;
    return false;
  }
  if (isIP(ip) === 6) {
    const lower = ip.toLowerCase();
    if (lower === "::1" || lower === "::" || lower === "0:0:0:0:0:0:0:0" || lower === "0:0:0:0:0:0:0:1") return true;
    if (lower.startsWith("fc") || lower.startsWith("fd")) return true;
    if (/^fe[89ab]/i.test(lower)) return true;
    if (lower.startsWith("::ffff:")) {
      const mapped = lower.slice(7);
      return isPrivateIp(mapped);
    }
    return false;
  }
  return true;
}

async function isUrlSafe(urlString: string): Promise<boolean> {
  const { promises: dnsPromises } = require("dns") as typeof import("dns");
  const { isIP } = require("net") as typeof import("net");
  try {
    const parsed = new URL(urlString);
    if (!["http:", "https:"].includes(parsed.protocol)) return false;
    const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    const blockedLiterals = [
      "localhost", "metadata.google.internal", "metadata.google", "metadata",
    ];
    if (blockedLiterals.includes(hostname)) return false;
    if (hostname.endsWith(".internal") || hostname.endsWith(".local")) return false;

    const ipsToCheck: string[] = [];
    if (isIP(hostname) !== 0) {
      ipsToCheck.push(hostname);
    } else {
      try {
        const v4 = await dnsPromises.resolve4(hostname);
        ipsToCheck.push(...v4);
      } catch { }
      try {
        const v6 = await dnsPromises.resolve6(hostname);
        ipsToCheck.push(...v6);
      } catch { }
      if (ipsToCheck.length === 0) return false;
    }

    for (const ip of ipsToCheck) {
      if (isPrivateIp(ip)) return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function extractFromUrlWithAI(url: string): Promise<Partial<ExternalListingData>> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("AI extraction unavailable");
  }

  if (!await isUrlSafe(url)) {
    throw new Error("Invalid or blocked URL. Please provide a public listing URL.");
  }

  let pageText = "";
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; WashBizHub/1.0)",
        Accept: "text/html,application/xhtml+xml",
      },
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
    const html = await response.text();
    pageText = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .substring(0, 15000);
  } catch (e: unknown) {
    throw new Error(`Could not fetch URL: ${e.message}`);
  }

  if (pageText.length < 50) {
    throw new Error("Page content too short — the site may block automated access");
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

  const prompt = `You are analyzing a web page that contains a laundromat or coin laundry business listing for sale. Extract ALL available business details from this text and return them as a JSON object:

{
  "listingTitle": "string",
  "address": "string - full address if available",
  "city": "string",
  "state": "string - 2-letter abbreviation",
  "askingPrice": number,
  "monthlyRevenue": number,
  "annualRevenue": number,
  "monthlyExpenses": number,
  "cashFlow": number (monthly),
  "squareFootage": number,
  "washerCount": number,
  "dryerCount": number,
  "totalMachines": number,
  "leaseYearsRemaining": number,
  "monthlyRent": number,
  "equipmentAge": number (years),
  "brokerName": "string",
  "dealType": "one of: business_leased | business_plus_realestate | asset_only | real_estate_only",
  "isFsbo": boolean (true if listed by owner / FSBO / no broker mentioned),
  "realEstateValue": number (if the listing breaks out the real-estate portion of the asking price),
  "propertyTaxes": number (annual, only if real estate is included),
  "propertyInsurance": number (annual, only if real estate is included)
}

Deal type rules:
- "business_plus_realestate" if the page mentions "real estate included", "building included", "property included", or lists the building/land as part of the sale.
- "asset_only" if equipment-only, machine package, or relocation sale with no business operations.
- "real_estate_only" if vacant building or land sale with no operating business.
- "business_leased" otherwise (the default).

Only include fields you can confidently extract. Use null for unknown values. Return ONLY valid JSON.

PAGE CONTENT:
${pageText}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("Could not parse listing data from page");

  const parsed = JSON.parse(jsonMatch[0]);
  const cleaned: Partial<ExternalListingData> = { sourceUrl: url };

  if (parsed.listingTitle) cleaned.listingTitle = parsed.listingTitle;
  if (parsed.address) cleaned.address = parsed.address;
  if (parsed.city) cleaned.city = parsed.city;
  if (parsed.state) cleaned.state = parsed.state;
  if (parsed.askingPrice) cleaned.askingPrice = Number(parsed.askingPrice);
  if (parsed.monthlyRevenue) cleaned.monthlyRevenue = Number(parsed.monthlyRevenue);
  if (parsed.annualRevenue) cleaned.annualRevenue = Number(parsed.annualRevenue);
  if (parsed.monthlyExpenses) cleaned.monthlyExpenses = Number(parsed.monthlyExpenses);
  if (parsed.cashFlow) cleaned.cashFlow = Number(parsed.cashFlow);
  if (parsed.squareFootage) cleaned.squareFootage = Number(parsed.squareFootage);
  if (parsed.washerCount) cleaned.washerCount = Number(parsed.washerCount);
  if (parsed.dryerCount) cleaned.dryerCount = Number(parsed.dryerCount);
  if (parsed.totalMachines) cleaned.totalMachines = Number(parsed.totalMachines);
  if (parsed.leaseYearsRemaining) cleaned.leaseYearsRemaining = Number(parsed.leaseYearsRemaining);
  if (parsed.monthlyRent) cleaned.monthlyRent = Number(parsed.monthlyRent);
  if (parsed.equipmentAge) cleaned.equipmentAge = Number(parsed.equipmentAge);
  if (parsed.brokerName) cleaned.brokerName = parsed.brokerName;
  if (typeof parsed.dealType === "string") {
    const allowed: DealType[] = ["business_leased", "business_plus_realestate", "asset_only", "real_estate_only"];
    if (allowed.includes(parsed.dealType as DealType)) cleaned.dealType = parsed.dealType as DealType;
  }
  if (typeof parsed.isFsbo === "boolean") cleaned.isFsbo = parsed.isFsbo;
  if (parsed.realEstateValue) cleaned.realEstateValue = Number(parsed.realEstateValue);
  if (parsed.propertyTaxes) cleaned.propertyTaxes = Number(parsed.propertyTaxes);
  if (parsed.propertyInsurance) cleaned.propertyInsurance = Number(parsed.propertyInsurance);

  return cleaned;
}

async function saveAnalysis(userId: string, data: ExternalListingData, result: AnalysisResult): Promise<string> {
  const title = data.listingTitle || `${data.city || "Unknown"}, ${data.state || ""} Listing Analysis`;
  const [saved] = await db
    .insert(savedItems)
    .values({
      userId,
      itemType: "external_analysis",
      itemId: `ext-${Date.now()}`,
      title,
      itemData: {
        listing: data,
        financials: result.financials,
        assessment: result.assessment,
        analyzedAt: new Date().toISOString(),
      },
    })
    .returning();

  return saved.id;
}

router.post("/analyze-listing/manual", requireAuth, async (req, res) => {
  try {
    const data: ExternalListingData = {
      address: req.body.address,
      city: req.body.city,
      state: req.body.state,
      askingPrice: req.body.askingPrice ? Number(req.body.askingPrice) : undefined,
      monthlyRevenue: req.body.monthlyRevenue ? Number(req.body.monthlyRevenue) : undefined,
      annualRevenue: req.body.annualRevenue ? Number(req.body.annualRevenue) : undefined,
      monthlyExpenses: req.body.monthlyExpenses ? Number(req.body.monthlyExpenses) : undefined,
      cashFlow: req.body.cashFlow ? Number(req.body.cashFlow) : undefined,
      squareFootage: req.body.squareFootage ? Number(req.body.squareFootage) : undefined,
      washerCount: req.body.washerCount ? Number(req.body.washerCount) : undefined,
      dryerCount: req.body.dryerCount ? Number(req.body.dryerCount) : undefined,
      totalMachines: req.body.totalMachines ? Number(req.body.totalMachines) : undefined,
      leaseYearsRemaining: req.body.leaseYearsRemaining ? Number(req.body.leaseYearsRemaining) : undefined,
      monthlyRent: req.body.monthlyRent ? Number(req.body.monthlyRent) : undefined,
      equipmentAge: req.body.equipmentAge ? Number(req.body.equipmentAge) : undefined,
      listingTitle: req.body.listingTitle,
      brokerName: req.body.brokerName,
      notes: req.body.notes,
      dealType: (() => {
        const allowed: DealType[] = ["business_leased", "business_plus_realestate", "asset_only", "real_estate_only"];
        return allowed.includes(req.body.dealType) ? req.body.dealType : undefined;
      })(),
      isFsbo: req.body.isFsbo === true || req.body.isFsbo === "true",
      realEstateValue: req.body.realEstateValue ? Number(req.body.realEstateValue) : undefined,
      propertyTaxes: req.body.propertyTaxes ? Number(req.body.propertyTaxes) : undefined,
      propertyInsurance: req.body.propertyInsurance ? Number(req.body.propertyInsurance) : undefined,
    };

    if (!data.address) {
      return res.status(400).json({ error: "Address is required" });
    }

    const financials = calculateFinancials(data);
    const assessment = assessListing(data, financials);

    const result: AnalysisResult = { listing: data, financials, assessment };

    const savedId = await saveAnalysis(req.user.id, data, result);
    result.savedItemId = savedId;

    res.json(result);
  } catch (error: unknown) {
    console.error("Manual listing analysis error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/analyze-listing/upload", requireAuth, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const extracted = await extractFromFileWithAI(req.file.buffer, req.file.mimetype);

    if (!extracted.address && !extracted.city) {
      return res.status(422).json({
        error: "Could not extract a location from this document. Please enter the address manually.",
        extracted,
      });
    }

    const data: ExternalListingData = {
      address: extracted.address || `${extracted.city}, ${extracted.state}`,
      ...extracted,
    };

    const financials = calculateFinancials(data);
    const assessment = assessListing(data, financials);
    const result: AnalysisResult = { listing: data, financials, assessment };

    const savedId = await saveAnalysis(req.user.id, data, result);
    result.savedItemId = savedId;

    res.json(result);
  } catch (error: unknown) {
    console.error("Upload listing analysis error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/analyze-listing/url", requireAuth, async (req, res) => {
  try {
    const { url } = req.body;
    if (!url || typeof url !== "string") {
      return res.status(400).json({ error: "URL is required" });
    }

    const extracted = await extractFromUrlWithAI(url);

    if (!extracted.address && !extracted.city) {
      return res.status(422).json({
        error: "Could not extract listing details from this URL. Try uploading a screenshot or entering details manually.",
        extracted,
      });
    }

    const data: ExternalListingData = {
      address: extracted.address || `${extracted.city}, ${extracted.state}`,
      sourceUrl: url,
      ...extracted,
    };

    const financials = calculateFinancials(data);
    const assessment = assessListing(data, financials);
    const result: AnalysisResult = { listing: data, financials, assessment };

    const savedId = await saveAnalysis(req.user.id, data, result);
    result.savedItemId = savedId;

    res.json(result);
  } catch (error: unknown) {
    console.error("URL listing analysis error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/analyze-listing/extract-file", requireAuth, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const extracted = await extractFromFileWithAI(req.file.buffer, req.file.mimetype);
    res.json({ success: true, extracted });
  } catch (error: unknown) {
    console.error("File extraction error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/analyze-listing/extract-url", requireAuth, async (req, res) => {
  try {
    const { url } = req.body;
    if (!url || typeof url !== "string") {
      return res.status(400).json({ error: "URL is required" });
    }

    // Reject obvious non-URL input (addresses, free text) up-front with a
    // helpful message instead of letting the fetcher fail with a generic 500.
    const trimmed = url.trim();
    let parsed: URL | null = null;
    try {
      parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    } catch {
      parsed = null;
    }
    if (!parsed || !/\./.test(parsed.hostname)) {
      return res.status(400).json({
        error: "That doesn't look like a listing URL. Paste a full link (e.g. https://www.bizbuysell.com/...) or switch to \"Enter Details\" to type the address manually.",
      });
    }

    const extracted = await extractFromUrlWithAI(parsed.toString());
    res.json({ success: true, extracted });
  } catch (error: unknown) {
    console.error("URL extraction error:", error);
    console.error("[API Error]", getErrorMessage(error));
    res.status(502).json({
      error: "We couldn't read that page. Some broker sites block bots — try \"Upload Flyer\" or \"Enter Details\" instead.",
    });
  }
});

export default router;
