import { getErrorMessage } from "../utils/errors";
import { Router } from "express";
import { requireAuth, optionalAuth } from "../services/unified-auth";
import { db } from "../db";
import { machineScans, machineSpecsCatalog, machineProfiles, ownerEquipment, ownerProperties } from "@shared/schema";
import { eq, and, ilike, or, sql, desc, gte } from "drizzle-orm";
import { GoogleGenerativeAI } from "@google/generative-ai";
import multer from "multer";
import { getUserTier } from "../middleware/tier-gate";
import { storage } from "../storage";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    cb(null, allowed.includes(file.mimetype));
  },
});

// Free tier gets 5 scans/month — enough to try the tool on a few machines
// (a small fleet sample) before deciding to upgrade. Catalog covers 15
// commercial brands × 100 modern models; AI extraction (Gemini Vision)
// handles ANY age machine including discontinued/vintage units up to 40+
// years old — the depreciation engine caps lifePercentUsed at 100% and
// applies residual value for fully-amortized equipment.
const SCAN_LIMITS: Record<string, number> = {
  free: 5,
  pro: 25,
  business: 100,
  enterprise: 999999,
};

// Anonymous (signed-out) visitors get 1 scan per browser session as a
// taste-the-product moment, then are walled into signing in. Counter lives
// on the express session (cookie-bound) so clearing cookies resets it —
// acceptable: signup is free and one extra anon scan per browser is fine.
const ANON_SCAN_LIMIT = 1;

function getAnonScanCount(req: any): number {
  return Number(req.session?.anonScanCount || 0);
}

function incrementAnonScanCount(req: any): void {
  if (!req.session) return;
  req.session.anonScanCount = getAnonScanCount(req) + 1;
}

function rememberAnonScanId(req: any, scanId: number): void {
  if (!req.session) return;
  const ids: number[] = Array.isArray(req.session.anonScanIds) ? req.session.anonScanIds : [];
  ids.push(scanId);
  req.session.anonScanIds = ids;
}

// Once an anon-then-signed-in user hits any authenticated scanner endpoint
// (typically /history on page reload), assign their pending session-scoped
// scans to their new userId so the scan they did before signing up doesn't
// vanish from history. Then clear the marker.
async function claimPendingAnonScans(req: any, userId: string): Promise<number> {
  const ids: number[] = Array.isArray(req.session?.anonScanIds) ? req.session.anonScanIds : [];
  if (ids.length === 0) return 0;
  try {
    await db.execute(sql`UPDATE machine_scans SET user_id = ${userId} WHERE id = ANY(${ids}::int[]) AND user_id IS NULL`);
    req.session.anonScanIds = [];
    req.session.anonScanCount = 0; // reset their anon budget — they're a real user now
    return ids.length;
  } catch (e) {
    console.error("[Machine Scanner] claimPendingAnonScans failed:", e);
    return 0;
  }
}

async function checkScanQuota(userId: string): Promise<{ allowed: boolean; used: number; limit: number; tier: string }> {
  const user = await storage.getUser(userId);
  const tier = getUserTier(user);
  const limit = SCAN_LIMITS[tier] ?? 1;

  if (limit >= 999999) {
    return { allowed: true, used: 0, limit, tier };
  }

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [result] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(machineScans)
    .where(and(
      eq(machineScans.userId, userId),
      gte(machineScans.createdAt, startOfMonth),
    ));

  const used = result?.count || 0;
  return { allowed: used < limit, used, limit, tier };
}

function loginRequiredResponse(used: number) {
  return {
    error: "Sign in to continue scanning",
    message: `You've used your ${ANON_SCAN_LIMIT} free anonymous scan. Sign in to get ${SCAN_LIMITS.free} free scans every month.`,
    code: "LOGIN_REQUIRED",
    used,
    limit: ANON_SCAN_LIMIT,
    loginUrl: "/sign-in?redirect_url=%2Fmachine-scanner",
    signupBenefits: [`${SCAN_LIMITS.free} free scans every month`, "Save scan history", "Build equipment fleet"],
  };
}

function getGeminiModel() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("AI extraction unavailable — GEMINI_API_KEY not configured");
  }
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  return genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
}

interface ExtractionResult {
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  yearManufactured: number | null;
  capacity: string | null;
  machineType: string | null;
  voltagePhase: string | null;
  additionalInfo: Record<string, any>;
  confidence: number;
}

interface DeepAnalysisResult {
  decodedSerial: {
    manufactureDate: string | null;
    factoryCode: string | null;
    productionBatch: string | null;
    modelLine: string | null;
    decodingNotes: string;
  };
  fullSpecs: {
    capacityLbs: number | null;
    gForce: number | null;
    cylinderSize: string | null;
    motorHp: string | null;
    electricalRequirements: string | null;
    waterConnections: string | null;
    drainSize: string | null;
    gasRequirements: string | null;
    dimensions: string | null;
    weight: string | null;
    drumMaterial: string | null;
    controlType: string | null;
    coinDrop: string | null;
    features: string[];
  };
  lifecycle: {
    avgLifespanYears: number;
    avgLifespanCycles: number;
    estimatedAge: number | null;
    estimatedRemainingYears: number | null;
    lifePercentUsed: number | null;
    warrantyYears: number;
    warrantyStatus: string;
    maintenanceSchedule: string[];
  };
  marketValue: {
    estimatedNewPrice: number | null;
    estimatedCurrentValue: number | null;
    estimatedUsedRange: { low: number; high: number } | null;
    depreciationNotes: string;
    demandLevel: string;
  };
  commonIssues: string[];
  partsInfo: {
    criticalParts: string[];
    wearParts: string[];
    partAvailability: string;
    discontinuedRisk: string;
  };
  diagnosticTips: string[];
  compatibleAccessories: string[];
  brandReputation: string;
  modelSeries: string | null;
  successorModel: string | null;
  predecessorModel: string | null;
}

async function extractFromImage(imageBuffer: Buffer, mimeType: string): Promise<ExtractionResult> {
  const model = getGeminiModel();
  const base64 = imageBuffer.toString("base64");

  const prompt = `You are an expert at identifying commercial laundry equipment from photos of serial number stickers, model plates, and machine labels.

Analyze this image and extract ALL machine identification information visible. This could be a serial number sticker, model plate, data plate, or any equipment label.

Commercial laundry brands to look for: Dexter, Speed Queen, Continental Girbau, Huebsch, Maytag Commercial, LG Commercial, Whirlpool Commercial, B&C Technologies, IPSO, UniMac, Wascomat, Milnor, Chicago Dryer, ADC (American Dryer Corp), Alliance Laundry Systems, Electrolux Professional, Primus, Fagor, Danube, Yamamoto.

Serial number pattern hints:
- Dexter: Often starts with year digits, format like "2019XXXXX" or "D-XXXXX"
- Speed Queen: Date-encoded, format like "1234567890" with embedded manufacture date
- Continental Girbau: Format "CGXXXXXX"
- Huebsch: Similar to Speed Queen (Alliance Laundry Systems)
- UniMac: Similar to Speed Queen (Alliance Laundry Systems)

Return ONLY valid JSON in this exact format:
{
  "brand": "string or null",
  "model": "string or null - the specific model number/name",
  "serialNumber": "string or null",
  "yearManufactured": number or null,
  "capacity": "string or null - e.g. '20 lbs', '60 lbs'",
  "machineType": "washer" | "dryer" | "combo" | "ironer" | "folder" | null,
  "voltagePhase": "string or null - e.g. '208-240V/60Hz/1Ph', '480V/60Hz/3Ph'",
  "additionalInfo": { any other visible specs as key-value pairs },
  "confidence": 0.0 to 1.0
}

If you cannot identify the machine at all, return all nulls with confidence 0.`;

  const result = await model.generateContent([
    { text: prompt },
    { inlineData: { mimeType, data: base64 } },
  ]);

  const text = result.response.text();
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("Could not parse AI response");

  const parsed = JSON.parse(jsonMatch[0]);
  return {
    brand: parsed.brand || null,
    model: parsed.model || null,
    serialNumber: parsed.serialNumber || null,
    yearManufactured: parsed.yearManufactured ? Number(parsed.yearManufactured) : null,
    capacity: parsed.capacity || null,
    machineType: parsed.machineType || null,
    voltagePhase: parsed.voltagePhase || null,
    additionalInfo: parsed.additionalInfo || {},
    confidence: typeof parsed.confidence === "number" ? parsed.confidence : 0.5,
  };
}

interface CombinedScanResult {
  extraction: ExtractionResult;
  deepAnalysis: DeepAnalysisResult;
}

async function combinedScanFromImage(imageBuffer: Buffer, mimeType: string): Promise<CombinedScanResult> {
  const model = getGeminiModel();
  const base64 = imageBuffer.toString("base64");

  const prompt = `You are the world's foremost expert on commercial laundry equipment. Analyze this machine label/plate photo in one pass.

STEP 1 — READ THE LABEL: Extract brand, model, serial number, year, capacity, machine type, voltage/phase, and any other visible specs.

Brands: Dexter, Speed Queen, Continental Girbau, Huebsch, Maytag Commercial, LG Commercial, Whirlpool Commercial, B&C Technologies, IPSO, UniMac, Wascomat, Milnor, Chicago Dryer, ADC, Alliance Laundry Systems, Electrolux Professional.

STEP 2 — DEEP ANALYSIS: Using the identified machine, provide serial decoding, full specs, lifecycle, market value, common issues, parts info, diagnostics, and model lineage.

Return ONLY valid JSON:
{
  "extraction": {
    "brand": "Dexter",
    "model": "WCD0650XA-12EC2X-SSKCS-USA",
    "serialNumber": "W1.16316.038",
    "yearManufactured": 2016,
    "capacity": "40 lbs",
    "machineType": "washer",
    "voltagePhase": "208-240V/60Hz/1Ph",
    "additionalInfo": {},
    "confidence": 0.95
  },
  "deepAnalysis": {
    "decodedSerial": {
      "manufactureDate": "2016-03",
      "factoryCode": "W",
      "productionBatch": "16316",
      "modelLine": "X-Series",
      "decodingNotes": "W prefix = Fairfield IA plant. 16 = 2016. 316 = day of year."
    },
    "fullSpecs": {
      "capacityLbs": 40,
      "gForce": 200,
      "cylinderSize": "24 inches",
      "motorHp": "3",
      "electricalRequirements": "208-240V/60Hz/1Ph",
      "waterConnections": "Two 3/4 inch",
      "drainSize": "3 inch",
      "gasRequirements": null,
      "dimensions": "42 x 28 x 36 inches",
      "weight": "575 lbs",
      "drumMaterial": "Stainless Steel",
      "controlType": "C-Series Plus",
      "coinDrop": "ESD coin drop",
      "features": ["High-speed extract", "Auto balancing"]
    },
    "lifecycle": {
      "avgLifespanYears": 15,
      "avgLifespanCycles": 30000,
      "estimatedAge": 9,
      "estimatedRemainingYears": 6,
      "lifePercentUsed": 60,
      "warrantyYears": 3,
      "warrantyStatus": "expired",
      "maintenanceSchedule": ["Every 500 cycles: lubricate bearings", "Annual: check door gasket"]
    },
    "marketValue": {
      "estimatedNewPrice": 8500,
      "estimatedCurrentValue": 3500,
      "estimatedUsedRange": { "low": 2500, "high": 4500 },
      "depreciationNotes": "Dexter X-Series holds value well",
      "demandLevel": "High"
    },
    "commonIssues": ["Door lock failure", "Drain valve issues"],
    "partsInfo": {
      "criticalParts": ["Main bearing", "Shock absorbers"],
      "wearParts": ["Door gasket", "Drain valve"],
      "partAvailability": "Widely available",
      "discontinuedRisk": "Low"
    },
    "diagnosticTips": ["Check door lock mechanism", "Inspect drain valve"],
    "compatibleAccessories": ["Card reader", "Stacking kit"],
    "brandReputation": "Dexter: heavy-duty commercial leader",
    "modelSeries": "X-Series",
    "successorModel": null,
    "predecessorModel": "T-900"
  }
}`;

  const result = await model.generateContent([
    { text: prompt },
    { inlineData: { mimeType, data: base64 } },
  ]);

  const text = result.response.text();
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("Could not parse AI response");

  const parsed = JSON.parse(jsonMatch[0]);
  const ext = parsed.extraction || {};
  const extraction: ExtractionResult = {
    brand: ext.brand || null,
    model: ext.model || null,
    serialNumber: ext.serialNumber || null,
    yearManufactured: ext.yearManufactured ? Number(ext.yearManufactured) : null,
    capacity: ext.capacity || null,
    machineType: ext.machineType || null,
    voltagePhase: ext.voltagePhase || null,
    additionalInfo: ext.additionalInfo || {},
    confidence: typeof ext.confidence === "number" ? ext.confidence : 0.5,
  };
  const deepAnalysis = sanitizeDeepAnalysis(parsed.deepAnalysis || {});
  return { extraction, deepAnalysis };
}

async function deepAnalyze(brand: string | null, model: string | null, serialNumber: string | null, yearManufactured: number | null, machineType: string | null, capacity: string | null): Promise<DeepAnalysisResult> {
  const gemini = getGeminiModel();

  const prompt = `You are the world's foremost expert on commercial laundry equipment.

Machine: ${brand || "Unknown"} ${model || ""} | Serial: ${serialNumber || "N/A"} | Year: ${yearManufactured || "Unknown"} | Type: ${machineType || "Unknown"} | Capacity: ${capacity || "Unknown"}

Provide deep analysis. Return ONLY valid JSON:
{
  "decodedSerial": { "manufactureDate": "2019-03", "factoryCode": "A", "productionBatch": "4832", "modelLine": "T-900", "decodingNotes": "decoding logic" },
  "fullSpecs": { "capacityLbs": 60, "gForce": 200, "cylinderSize": "27 in", "motorHp": "5", "electricalRequirements": "208-240V/60Hz/1Ph", "waterConnections": "Two 3/4 inch", "drainSize": "3 inch", "gasRequirements": null, "dimensions": "44x29x38 in", "weight": "725 lbs", "drumMaterial": "Stainless Steel", "controlType": "C-Series Micro", "coinDrop": "Coin slide", "features": ["High-speed extract"] },
  "lifecycle": { "avgLifespanYears": 15, "avgLifespanCycles": 30000, "estimatedAge": 7, "estimatedRemainingYears": 8, "lifePercentUsed": 47, "warrantyYears": 3, "warrantyStatus": "expired", "maintenanceSchedule": ["Every 500 cycles: check bearings"] },
  "marketValue": { "estimatedNewPrice": 14500, "estimatedCurrentValue": 8450, "estimatedUsedRange": { "low": 6000, "high": 10000 }, "depreciationNotes": "Holds value well", "demandLevel": "High" },
  "commonIssues": ["Door lock failure", "Drain valve sticking"],
  "partsInfo": { "criticalParts": ["Main bearing"], "wearParts": ["Door gasket"], "partAvailability": "Widely available", "discontinuedRisk": "Low" },
  "diagnosticTips": ["Check door lock", "Inspect drain valve"],
  "compatibleAccessories": ["Card reader"],
  "brandReputation": "Known for heavy-duty commercial equipment",
  "modelSeries": "T-900",
  "successorModel": "T-950",
  "predecessorModel": "T-600"
}`;

  const result = await gemini.generateContent(prompt);
  const text = result.response.text();
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("Deep analysis failed to parse");

  const raw = JSON.parse(jsonMatch[0]);
  return sanitizeDeepAnalysis(raw);
}

function sanitizeDeepAnalysis(raw: any): DeepAnalysisResult {
  const num = (v: any): number | null => (typeof v === "number" && isFinite(v)) ? v : null;
  const str = (v: any): string | null => (typeof v === "string" && v.trim()) ? v.trim() : null;
  const arr = (v: any): string[] => Array.isArray(v) ? v.filter((x: any) => typeof x === "string" && x.trim()).map((x: string) => x.trim()) : [];
  const ds = raw.decodedSerial || {};
  const fs = raw.fullSpecs || {};
  const lc = raw.lifecycle || {};
  const mv = raw.marketValue || {};
  const pi = raw.partsInfo || {};

  return {
    decodedSerial: {
      manufactureDate: str(ds.manufactureDate),
      factoryCode: str(ds.factoryCode),
      productionBatch: str(ds.productionBatch),
      modelLine: str(ds.modelLine),
      decodingNotes: str(ds.decodingNotes) || "No decoding information available",
    },
    fullSpecs: {
      capacityLbs: num(fs.capacityLbs),
      gForce: num(fs.gForce),
      cylinderSize: str(fs.cylinderSize),
      motorHp: str(fs.motorHp),
      electricalRequirements: str(fs.electricalRequirements),
      waterConnections: str(fs.waterConnections),
      drainSize: str(fs.drainSize),
      gasRequirements: str(fs.gasRequirements),
      dimensions: str(fs.dimensions),
      weight: str(fs.weight),
      drumMaterial: str(fs.drumMaterial),
      controlType: str(fs.controlType),
      coinDrop: str(fs.coinDrop),
      features: arr(fs.features),
    },
    lifecycle: {
      avgLifespanYears: num(lc.avgLifespanYears) ?? 15,
      avgLifespanCycles: num(lc.avgLifespanCycles) ?? 30000,
      estimatedAge: num(lc.estimatedAge),
      estimatedRemainingYears: num(lc.estimatedRemainingYears),
      lifePercentUsed: num(lc.lifePercentUsed),
      warrantyYears: num(lc.warrantyYears) ?? 3,
      warrantyStatus: str(lc.warrantyStatus) || "unknown",
      maintenanceSchedule: arr(lc.maintenanceSchedule),
    },
    marketValue: {
      estimatedNewPrice: num(mv.estimatedNewPrice),
      estimatedCurrentValue: num(mv.estimatedCurrentValue),
      estimatedUsedRange: mv.estimatedUsedRange && typeof mv.estimatedUsedRange === "object" && num(mv.estimatedUsedRange.low) !== null && num(mv.estimatedUsedRange.high) !== null
        ? { low: num(mv.estimatedUsedRange.low)!, high: num(mv.estimatedUsedRange.high)! }
        : null,
      depreciationNotes: str(mv.depreciationNotes) || "Standard depreciation applied",
      demandLevel: str(mv.demandLevel) || "Medium",
    },
    commonIssues: arr(raw.commonIssues),
    partsInfo: {
      criticalParts: arr(pi.criticalParts),
      wearParts: arr(pi.wearParts),
      partAvailability: str(pi.partAvailability) || "Unknown",
      discontinuedRisk: str(pi.discontinuedRisk) || "Low",
    },
    diagnosticTips: arr(raw.diagnosticTips),
    compatibleAccessories: arr(raw.compatibleAccessories),
    brandReputation: str(raw.brandReputation) || "Commercial laundry equipment manufacturer",
    modelSeries: str(raw.modelSeries),
    successorModel: str(raw.successorModel),
    predecessorModel: str(raw.predecessorModel),
  };
}

// AI-extracted brand/model strings may contain ILIKE wildcards (`%`, `_`).
// Without escaping they'd broaden the match — e.g. a model "100_X" would
// match "100AX", "100BX", etc. Catalog brands like "B&C Technologies"
// don't trigger this today, but extraction is AI-driven and untrusted.
function escapeLikeWildcards(input: string): string {
  return input.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

async function matchCatalog(
  brand: string | null,
  model: string | null,
  hints?: { machineType?: string | null; capacityLbs?: number | null },
) {
  if (!brand) return null;

  const safeBrand = escapeLikeWildcards(brand);
  const safeModel = model ? escapeLikeWildcards(model) : null;

  const conditions = [ilike(machineSpecsCatalog.brand, `%${safeBrand}%`)];
  if (safeModel) {
    conditions.push(ilike(machineSpecsCatalog.model, `%${safeModel}%`));
  }

  const matches = await db
    .select()
    .from(machineSpecsCatalog)
    .where(and(...conditions))
    .limit(5);

  if (matches.length > 0) return matches[0];

  // Brand-only fallback. Naively returning the first row by brand can pair
  // an ADC AD-50 stack dryer with an ADG-120 single-pocket — wildly wrong
  // valuation. Filter by machineType when known, then pick the closest
  // capacity match so the brand-tier valuation runs against a comparable
  // unit. This is the safety net for ADC and any other under-covered brand
  // until the catalog catches up to every model variant.
  const fallbackConditions = [ilike(machineSpecsCatalog.brand, `%${safeBrand}%`)];
  if (hints?.machineType) {
    fallbackConditions.push(eq(machineSpecsCatalog.machineType, hints.machineType));
  }

  let brandOnly = await db
    .select()
    .from(machineSpecsCatalog)
    .where(and(...fallbackConditions))
    .limit(20);

  // If the machineType filter produced nothing (e.g. AI extracted "combo"),
  // retry with brand only so we don't return null when we have the brand.
  if (brandOnly.length === 0 && hints?.machineType) {
    brandOnly = await db
      .select()
      .from(machineSpecsCatalog)
      .where(ilike(machineSpecsCatalog.brand, `%${safeBrand}%`))
      .limit(20);
  }

  if (brandOnly.length === 0) return null;

  // Prefer the row whose capacity is closest to what the AI extracted.
  // Falls back to the first row when capacity is unknown on either side.
  const targetCapacity = hints?.capacityLbs;
  if (typeof targetCapacity === "number" && targetCapacity > 0) {
    brandOnly.sort((a, b) => {
      const aDist = a.capacityLbs ? Math.abs(a.capacityLbs - targetCapacity) : Number.MAX_SAFE_INTEGER;
      const bDist = b.capacityLbs ? Math.abs(b.capacityLbs - targetCapacity) : Number.MAX_SAFE_INTEGER;
      return aDist - bDist;
    });
  }

  return brandOnly[0];
}

async function createOrUpdateProfile(
  userId: string | null,
  extraction: ExtractionResult,
  deepAnalysis: DeepAnalysisResult,
  catalogMatch: any | null,
  scanId: number,
  source: string = "photo"
) {
  if (extraction.serialNumber && userId) {
    const existing = await db
      .select()
      .from(machineProfiles)
      .where(and(
        eq(machineProfiles.userId, userId),
        eq(machineProfiles.serialNumber, extraction.serialNumber),
      ))
      .limit(1);

    if (existing.length > 0) {
      const [updated] = await db.update(machineProfiles)
        .set({
          brand: extraction.brand || existing[0].brand,
          model: extraction.model || existing[0].model,
          machineType: extraction.machineType || existing[0].machineType,
          yearManufactured: extraction.yearManufactured || existing[0].yearManufactured,
          capacity: extraction.capacity || existing[0].capacity,
          voltagePhase: extraction.voltagePhase || existing[0].voltagePhase,
          aiDecodedSpecs: deepAnalysis.fullSpecs,
          lifecycleData: deepAnalysis.lifecycle,
          marketValueData: deepAnalysis.marketValue,
          commonIssues: deepAnalysis.commonIssues,
          partsInfo: deepAnalysis.partsInfo,
          confidence: extraction.confidence,
          scanId,
          matchedCatalogId: catalogMatch?.id || existing[0].matchedCatalogId,
          source,
          updatedAt: new Date(),
        })
        .where(eq(machineProfiles.id, existing[0].id))
        .returning();
      return updated;
    }
  }

  const [profile] = await db.insert(machineProfiles).values({
    userId,
    serialNumber: extraction.serialNumber,
    brand: extraction.brand,
    model: extraction.model,
    machineType: extraction.machineType,
    yearManufactured: extraction.yearManufactured,
    capacity: extraction.capacity,
    voltagePhase: extraction.voltagePhase,
    aiDecodedSpecs: deepAnalysis.fullSpecs,
    lifecycleData: deepAnalysis.lifecycle,
    marketValueData: deepAnalysis.marketValue,
    commonIssues: deepAnalysis.commonIssues,
    partsInfo: deepAnalysis.partsInfo,
    confidence: extraction.confidence,
    scanId,
    matchedCatalogId: catalogMatch?.id || null,
    source,
    aiGenerated: true,
  }).returning();

  return profile;
}

interface ValuationResult {
  isVerified: boolean;
  source: string;
  methodology: string;
  newPriceRange: { low: number; high: number };
  usedMarketRange: { low: number; high: number };
  usefulLifeYears: number;
  estimatedAge: number | null;
  lifePercentUsed: number | null;
  residualPercent: number | null;
  valuationEstimate: number | null;
  valuationLow: number | null;
  valuationHigh: number | null;
  conditionAssumption: string;
  conditionMultiplier: number;
  marketDemandFactor: number;
  demandLevel: string;
  depreciationMethod: string;
  depreciationCurve: Array<{ year: number; value: number }>;
  factors: Array<{ name: string; impact: string; detail: string }>;
  confidenceScore: number;
  confidenceLabel: string;
  disclaimer: string;
}

const BRAND_TIERS: Record<string, { tier: number; demandFactor: number; label: string }> = {
  "Speed Queen": { tier: 1, demandFactor: 1.15, label: "Premium" },
  "Dexter": { tier: 1, demandFactor: 1.12, label: "Premium" },
  "Continental Girbau": { tier: 1, demandFactor: 1.08, label: "Premium" },
  "Electrolux Professional": { tier: 1, demandFactor: 1.10, label: "Premium" },
  "Milnor": { tier: 1, demandFactor: 1.05, label: "Premium" },
  "Huebsch": { tier: 2, demandFactor: 1.05, label: "Commercial Standard" },
  "UniMac": { tier: 2, demandFactor: 1.03, label: "Commercial Standard" },
  "IPSO": { tier: 2, demandFactor: 1.00, label: "Commercial Standard" },
  "Wascomat": { tier: 2, demandFactor: 1.00, label: "Commercial Standard" },
  "ADC": { tier: 2, demandFactor: 1.02, label: "Commercial Standard" },
  "B&C Technologies": { tier: 2, demandFactor: 0.98, label: "Commercial Standard" },
  "Chicago Dryer": { tier: 2, demandFactor: 1.00, label: "Industrial Specialty" },
  "Maytag Commercial": { tier: 3, demandFactor: 0.95, label: "Light Commercial" },
  "LG Commercial": { tier: 3, demandFactor: 0.90, label: "Light Commercial" },
  "Whirlpool Commercial": { tier: 3, demandFactor: 0.88, label: "Light Commercial" },
};

function computeValuation(
  deepAnalysis: DeepAnalysisResult,
  catalogMatch: any | null,
): ValuationResult | null {
  if (!catalogMatch?.verifiedNewPriceLow) return null;

  const newLow = catalogMatch.verifiedNewPriceLow as number;
  const newHigh = catalogMatch.verifiedNewPriceHigh as number;
  const usedLow = catalogMatch.verifiedUsedPriceLow as number;
  const usedHigh = catalogMatch.verifiedUsedPriceHigh as number;
  const usefulLife = (catalogMatch.usefulLifeYears as number) || 12;
  const newMidpoint = Math.round((newLow + newHigh) / 2);
  const brand = catalogMatch.brand as string;
  const machineType = (catalogMatch.machineType as string) || "washer";

  const brandInfo = BRAND_TIERS[brand] || { tier: 2, demandFactor: 1.0, label: "Commercial" };
  const marketDemandFactor = brandInfo.demandFactor;

  const estimatedAge = deepAnalysis.lifecycle.estimatedAge;
  const conditionMultiplier = 0.75;
  const conditionAssumption = "Good (working reliably, minor cosmetic wear, routine maintenance current, bearings/seals checked within 2-3 years)";

  let valuationEstimate: number | null = null;
  let valuationLow: number | null = null;
  let valuationHigh: number | null = null;
  let lifePercentUsed: number | null = null;
  let residualPercent: number | null = null;
  let confidenceScore = 0;

  const factors: Array<{ name: string; impact: string; detail: string }> = [];

  factors.push({
    name: "New Replacement Cost",
    impact: "baseline",
    detail: `$${newLow.toLocaleString()} – $${newHigh.toLocaleString()} (midpoint: $${newMidpoint.toLocaleString()})`,
  });

  factors.push({
    name: "Brand & Demand",
    impact: marketDemandFactor >= 1.05 ? "positive" : marketDemandFactor <= 0.95 ? "negative" : "neutral",
    detail: `${brand} — ${brandInfo.label} tier. Market demand factor: ${(marketDemandFactor * 100).toFixed(0)}%`,
  });

  const typeAdjust = machineType === "dryer" ? 1.05 : machineType === "combo" ? 0.92 : 1.0;
  factors.push({
    name: "Equipment Type",
    impact: typeAdjust > 1.0 ? "positive" : typeAdjust < 1.0 ? "negative" : "neutral",
    detail: `${machineType === "dryer" ? "Dryers hold value slightly better (simpler mechanics)" : machineType === "combo" ? "Stack/combo units depreciate faster (higher wear)" : "Standard washer depreciation curve"}`,
  });

  if (estimatedAge !== null && estimatedAge >= 0) {
    lifePercentUsed = Math.min(100, Math.round((estimatedAge / usefulLife) * 100));
    const ageRatio = estimatedAge / usefulLife;

    const acceleratedRate = 0.15;
    const slowRate = 0.08;
    const breakpoint = Math.ceil(usefulLife * 0.55);
    let depreciationFactor: number;

    if (estimatedAge <= breakpoint) {
      depreciationFactor = 1 - (acceleratedRate * estimatedAge);
    } else {
      const valueAtBreakpoint = 1 - (acceleratedRate * breakpoint);
      const yearsAfter = estimatedAge - breakpoint;
      depreciationFactor = valueAtBreakpoint - (slowRate * yearsAfter);
    }
    depreciationFactor = Math.max(0.12, depreciationFactor);

    const rawValue = newMidpoint * depreciationFactor * conditionMultiplier * marketDemandFactor * typeAdjust;
    valuationEstimate = Math.round(rawValue);
    residualPercent = Math.round((valuationEstimate / newMidpoint) * 100);

    const spread = machineType === "dryer" ? 0.12 : 0.15;
    valuationLow = Math.round(valuationEstimate * (1 - spread));
    valuationHigh = Math.round(valuationEstimate * (1 + spread));

    valuationLow = Math.max(valuationLow, usedLow);
    valuationHigh = Math.min(valuationHigh, usedHigh);
    valuationEstimate = Math.max(valuationEstimate, usedLow);
    valuationEstimate = Math.min(valuationEstimate, usedHigh);

    if (valuationLow > valuationEstimate) valuationLow = Math.round(valuationEstimate * 0.85);
    if (valuationHigh < valuationEstimate) valuationHigh = Math.round(valuationEstimate * 1.15);

    factors.push({
      name: "Age & Depreciation",
      impact: ageRatio < 0.4 ? "positive" : ageRatio > 0.7 ? "negative" : "neutral",
      detail: `~${estimatedAge} years old of ${usefulLife}-year useful life (${lifePercentUsed}% used). Accelerated depreciation first ${breakpoint} years, then slower.`,
    });

    factors.push({
      name: "Condition Assumption",
      impact: "neutral",
      detail: `${conditionAssumption}. Multiplier: ${conditionMultiplier}. Reconditioned units with warranty command 20–40% premium.`,
    });

    confidenceScore = 72;
    if (estimatedAge <= usefulLife * 0.6) confidenceScore += 8;
    if (brandInfo.tier <= 2) confidenceScore += 5;
    if (machineType === "dryer") confidenceScore += 3;
  } else {
    const midUsed = Math.round((usedLow + usedHigh) / 2);
    valuationEstimate = Math.round(midUsed * marketDemandFactor);
    valuationLow = usedLow;
    valuationHigh = usedHigh;
    residualPercent = Math.round((valuationEstimate / newMidpoint) * 100);

    factors.push({
      name: "Age Unknown",
      impact: "negative",
      detail: "Age could not be determined from serial number. Value based on used market midpoint.",
    });

    confidenceScore = 45;
  }

  const depreciationCurve: Array<{ year: number; value: number }> = [];
  for (let y = 0; y <= usefulLife; y++) {
    const breakpoint = Math.ceil(usefulLife * 0.55);
    let factor: number;
    if (y <= breakpoint) {
      factor = 1 - (0.15 * y);
    } else {
      const valueAtBreakpoint = 1 - (0.15 * breakpoint);
      factor = valueAtBreakpoint - (0.08 * (y - breakpoint));
    }
    factor = Math.max(0.12, factor);
    depreciationCurve.push({ year: y, value: Math.round(newMidpoint * factor * conditionMultiplier) });
  }

  const confidenceLabel = confidenceScore >= 75 ? "High" : confidenceScore >= 55 ? "Moderate" : "Low";

  const demandLabels: Record<string, string> = {};
  if (marketDemandFactor >= 1.10) demandLabels[brand] = "High";
  else if (marketDemandFactor >= 1.0) demandLabels[brand] = "Steady";
  else demandLabels[brand] = "Moderate";

  // AI-enriched rows carry AI-estimated price ranges in the verified columns
  // for compatibility with the valuation engine, but they are NOT verified
  // dealer pricing. Surface that distinction so the UI/PDF/email don't
  // misrepresent provenance to buyers and lenders.
  const sourceLabel = (catalogMatch.pricingSource as string) || "Dealer listings, refurbishers (2026)";
  const isVerifiedSource = !sourceLabel.toLowerCase().startsWith("ai-enriched");

  return {
    isVerified: isVerifiedSource,
    source: sourceLabel,
    methodology: "Multi-factor depreciation model using verified dealer pricing, brand demand tiers, equipment type adjustments, and accelerated-then-linear depreciation curve. Prices sourced from authorized dealers, refurbishers, and secondary market (eBay, 123LaundryShop, Superior Laundry).",
    newPriceRange: { low: newLow, high: newHigh },
    usedMarketRange: { low: usedLow, high: usedHigh },
    usefulLifeYears: usefulLife,
    estimatedAge,
    lifePercentUsed,
    residualPercent,
    valuationEstimate,
    valuationLow,
    valuationHigh,
    conditionAssumption,
    conditionMultiplier,
    marketDemandFactor,
    demandLevel: demandLabels[brand] || "Steady",
    depreciationMethod: "Accelerated front-loaded (15%/yr first ~55% of life, 8%/yr remainder) with condition and market adjustments",
    depreciationCurve,
    factors,
    confidenceScore,
    confidenceLabel,
    insuranceReplacementValue: Math.round(newMidpoint * 1.1),
    taxDepreciatedValue: valuationEstimate ? Math.round(valuationEstimate * 0.85) : Math.round(newMidpoint * 0.3),
    negotiation: valuationEstimate ? {
      strongOffer: Math.round(valuationEstimate * 0.82),
      fairOffer: Math.round(valuationEstimate * 0.90),
      maxPrice: Math.round(valuationEstimate * 1.05),
      walkAway: Math.round(valuationEstimate * 0.70),
      tip: estimatedAge !== null && estimatedAge >= usefulLife * 0.7
        ? "Machine is past 70% of useful life. Negotiate aggressively — factor in upcoming bearing/seal replacement costs ($800–$2,500 depending on model)."
        : estimatedAge !== null && estimatedAge <= usefulLife * 0.3
          ? "Low-mileage machine. Seller has leverage — expect to pay closer to fair market value."
          : "Mid-life machine. Standard negotiation — start at strong offer and meet in the middle.",
    } : null,
    disclaimer: "Valuation is an estimate based on market data from dealer listings, refurbisher sites, and secondary market sales as of 2026. Actual value depends on specific condition, cycle count, maintenance history, configuration (heat source, controls, voltage), and local market. Professional appraisal recommended for transactions exceeding $10,000.",
  };
}

function applyVerifiedPricing(deepAnalysis: DeepAnalysisResult, catalogMatch: any | null): DeepAnalysisResult & { valuation?: ValuationResult | null } {
  const valuation = computeValuation(deepAnalysis, catalogMatch);
  if (!valuation) return { ...deepAnalysis, valuation: null };

  return {
    ...deepAnalysis,
    marketValue: {
      ...deepAnalysis.marketValue,
      estimatedNewPrice: Math.round((valuation.newPriceRange.low + valuation.newPriceRange.high) / 2),
      estimatedCurrentValue: valuation.valuationEstimate,
      estimatedUsedRange: { low: valuation.usedMarketRange.low, high: valuation.usedMarketRange.high },
      depreciationNotes: valuation.depreciationMethod,
      demandLevel: valuation.demandLevel,
    },
    valuation,
  };
}

async function enrichCatalog(extraction: ExtractionResult, deepAnalysis: DeepAnalysisResult) {
  if (!extraction.brand || !extraction.model) return;

  const existing = await db
    .select()
    .from(machineSpecsCatalog)
    .where(and(
      ilike(machineSpecsCatalog.brand, escapeLikeWildcards(extraction.brand)),
      ilike(machineSpecsCatalog.model, escapeLikeWildcards(extraction.model)),
    ))
    .limit(1);

  if (existing.length > 0) return;

  try {
    // Derive verified pricing ranges from the AI's point estimates so the
    // valuation engine — which gates on `verifiedNewPriceLow` — actually
    // runs for newly enriched models. Without this, every AI-discovered
    // ADC/Wascomat/Milnor variant we don't already carry would produce a
    // profile with no valuation, no negotiation guide, no insurance value.
    const aiNewPrice = deepAnalysis.marketValue.estimatedNewPrice ?? null;
    const aiUsedPrice = deepAnalysis.marketValue.estimatedCurrentValue ?? null;
    const verifiedNewPriceLow = aiNewPrice ? Math.round(aiNewPrice * 0.80) : null;
    const verifiedNewPriceHigh = aiNewPrice ? Math.round(aiNewPrice * 1.25) : null;
    const verifiedUsedPriceLow = aiUsedPrice ? Math.round(aiUsedPrice * 0.65) : null;
    const verifiedUsedPriceHigh = aiUsedPrice ? Math.round(aiUsedPrice * 1.45) : null;
    const usefulLife = deepAnalysis.lifecycle.avgLifespanYears || 12;

    await db.insert(machineSpecsCatalog).values({
      brand: extraction.brand,
      model: extraction.model,
      machineType: extraction.machineType || "washer",
      capacityLbs: deepAnalysis.fullSpecs.capacityLbs,
      gForce: deepAnalysis.fullSpecs.gForce,
      cylinderSize: deepAnalysis.fullSpecs.cylinderSize,
      motorHp: deepAnalysis.fullSpecs.motorHp,
      electricalRequirements: deepAnalysis.fullSpecs.electricalRequirements,
      waterConnections: deepAnalysis.fullSpecs.waterConnections,
      dimensions: deepAnalysis.fullSpecs.dimensions,
      weight: deepAnalysis.fullSpecs.weight,
      warrantyYears: deepAnalysis.lifecycle.warrantyYears,
      avgLifespanYears: deepAnalysis.lifecycle.avgLifespanYears,
      avgNewPrice: aiNewPrice,
      avgUsedPrice: aiUsedPrice,
      verifiedNewPriceLow,
      verifiedNewPriceHigh,
      verifiedUsedPriceLow,
      verifiedUsedPriceHigh,
      usefulLifeYears: usefulLife,
      pricingSource: "AI-enriched (Gemini deep analysis, 2026 baselines)",
      pricingUpdatedAt: new Date(),
      commonIssues: deepAnalysis.commonIssues,
      features: deepAnalysis.fullSpecs.features,
      specs: {
        source: "ai-enriched",
        drumMaterial: deepAnalysis.fullSpecs.drumMaterial,
        controlType: deepAnalysis.fullSpecs.controlType,
        coinDrop: deepAnalysis.fullSpecs.coinDrop,
        drainSize: deepAnalysis.fullSpecs.drainSize,
        gasRequirements: deepAnalysis.fullSpecs.gasRequirements,
        modelSeries: deepAnalysis.modelSeries,
        successorModel: deepAnalysis.successorModel,
        predecessorModel: deepAnalysis.predecessorModel,
      },
    });
    console.log(`[Machine Scanner] Catalog enriched: ${extraction.brand} ${extraction.model}`);
  } catch (e) {
    console.error("[Machine Scanner] Catalog enrichment failed:", e);
  }
}

async function findCachedDeepAnalysis(brand: string | null, model: string | null, serialNumber: string | null): Promise<DeepAnalysisResult | null> {
  if (!brand) return null;
  try {
    const conditions = [eq(machineProfiles.brand, brand)];
    if (model) conditions.push(eq(machineProfiles.model, model));
    if (serialNumber) conditions.push(eq(machineProfiles.serialNumber, serialNumber));

    const [existing] = await db
      .select()
      .from(machineProfiles)
      .where(and(...conditions, eq(machineProfiles.aiGenerated, true)))
      .orderBy(desc(machineProfiles.updatedAt))
      .limit(1);

    if (!existing || !existing.aiDecodedSpecs) return null;

    const specs = existing.aiDecodedSpecs as any;
    const lifecycle = existing.lifecycleData as any;
    const market = existing.marketValueData as any;
    const parts = existing.partsInfo as any;

    if (!specs || !lifecycle || !market) return null;

    return {
      decodedSerial: {
        manufactureDate: specs.manufactureDate || null,
        factoryCode: specs.factoryCode || null,
        productionBatch: specs.productionBatch || null,
        modelLine: specs.modelLine || null,
        decodingNotes: specs.decodingNotes || "From cached analysis",
      },
      fullSpecs: {
        capacityLbs: specs.capacityLbs ?? null,
        gForce: specs.gForce ?? null,
        cylinderSize: specs.cylinderSize || null,
        motorHp: specs.motorHp || null,
        electricalRequirements: specs.electricalRequirements || null,
        waterConnections: specs.waterConnections || null,
        drainSize: specs.drainSize || null,
        gasRequirements: specs.gasRequirements || null,
        dimensions: specs.dimensions || null,
        weight: specs.weight || null,
        drumMaterial: specs.drumMaterial || null,
        controlType: specs.controlType || null,
        coinDrop: specs.coinDrop || null,
        features: specs.features || [],
      },
      lifecycle: {
        avgLifespanYears: lifecycle.avgLifespanYears ?? 15,
        avgLifespanCycles: lifecycle.avgLifespanCycles ?? 30000,
        estimatedAge: lifecycle.estimatedAge ?? null,
        estimatedRemainingYears: lifecycle.estimatedRemainingYears ?? null,
        lifePercentUsed: lifecycle.lifePercentUsed ?? null,
        warrantyYears: lifecycle.warrantyYears ?? 3,
        warrantyStatus: lifecycle.warrantyStatus || "unknown",
        maintenanceSchedule: lifecycle.maintenanceSchedule || [],
      },
      marketValue: {
        estimatedNewPrice: market.estimatedNewPrice ?? null,
        estimatedCurrentValue: market.estimatedCurrentValue ?? null,
        estimatedUsedRange: market.estimatedUsedRange || null,
        depreciationNotes: market.depreciationNotes || "",
        demandLevel: market.demandLevel || "Medium",
      },
      commonIssues: existing.commonIssues || [],
      partsInfo: {
        criticalParts: parts?.criticalParts || [],
        wearParts: parts?.wearParts || [],
        partAvailability: parts?.partAvailability || "Contact distributor",
        discontinuedRisk: parts?.discontinuedRisk || "Low",
      },
      diagnosticTips: (specs.diagnosticTips || []),
      compatibleAccessories: (specs.compatibleAccessories || []),
      brandReputation: specs.brandReputation || "",
      modelSeries: specs.modelSeries || null,
      successorModel: specs.successorModel || null,
      predecessorModel: specs.predecessorModel || null,
    };
  } catch (e) {
    console.error("[Machine Scanner] Cache lookup failed:", e);
    return null;
  }
}

router.post("/scan", requireAuth, upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No image uploaded" });
    }

    const userId: string | null = req.user?.id ?? null;
    if (!userId) {
      const anonUsed = getAnonScanCount(req);
      if (anonUsed >= ANON_SCAN_LIMIT) {
        return res.status(401).json(loginRequiredResponse(anonUsed));
      }
    } else {
      const quota = await checkScanQuota(userId);
      if (!quota.allowed) {
        return res.status(403).json({
          error: "Scan quota exceeded",
          message: `You've used ${quota.used}/${quota.limit} scans this month. Upgrade for more scans.`,
          code: "QUOTA_EXCEEDED",
          currentTier: quota.tier,
          used: quota.used,
          limit: quota.limit,
          upgradeUrl: "/pricing?feature=machine-scanner",
        });
      }
    }

    let extraction: ExtractionResult;
    let deepAnalysis: DeepAnalysisResult;
    let deepAnalysisSource: "ai" | "fallback" | "cached" = "ai";

    const startTime = Date.now();

    extraction = await extractFromImage(req.file.buffer, req.file.mimetype);
    console.log(`[Machine Scanner] Extraction completed in ${Date.now() - startTime}ms: ${extraction.brand} ${extraction.model}`);

    const cachedDeep = await findCachedDeepAnalysis(extraction.brand, extraction.model, extraction.serialNumber);
    if (cachedDeep) {
      deepAnalysis = cachedDeep;
      deepAnalysisSource = "cached";
      console.log(`[Machine Scanner] Cache hit! Returned in ${Date.now() - startTime}ms`);
    } else {
      try {
        deepAnalysis = await deepAnalyze(extraction.brand, extraction.model, extraction.serialNumber, extraction.yearManufactured, extraction.machineType, extraction.capacity);
        console.log(`[Machine Scanner] Deep analysis completed in ${Date.now() - startTime}ms`);
      } catch (e) {
        console.error("[Machine Scanner] Deep analysis failed, using catalog fallback:", e);
        const capacityHint = extraction.capacity ? parseInt(String(extraction.capacity).match(/\d+/)?.[0] || "", 10) : NaN;
        const hints = { machineType: extraction.machineType, capacityLbs: Number.isFinite(capacityHint) ? capacityHint : null };
        const catalogFallback = await matchCatalog(extraction.brand, extraction.model, hints);
        deepAnalysis = buildFallbackAnalysis(extraction, catalogFallback);
        deepAnalysisSource = "fallback";
        console.log(`[Machine Scanner] Fallback completed in ${Date.now() - startTime}ms`);
      }
    }

    const capacityHint = extraction.capacity ? parseInt(String(extraction.capacity).match(/\d+/)?.[0] || "", 10) : NaN;
    const catalogMatch = await matchCatalog(extraction.brand, extraction.model, {
      machineType: extraction.machineType,
      capacityLbs: Number.isFinite(capacityHint) ? capacityHint : null,
    });

    const [scan] = await db.insert(machineScans).values({
      userId,
      brand: extraction.brand,
      model: extraction.model,
      serialNumber: extraction.serialNumber,
      yearManufactured: extraction.yearManufactured,
      capacity: extraction.capacity,
      machineType: extraction.machineType,
      specs: { ...extraction.additionalInfo, voltagePhase: extraction.voltagePhase },
      geminiResponse: extraction as any,
      matchedCatalogId: catalogMatch?.id || null,
      scanMethod: "photo",
    }).returning();

    // Profiles are user-owned — only build one when the scanner is signed in.
    const profile = userId
      ? await createOrUpdateProfile(userId, extraction, deepAnalysis, catalogMatch, scan.id, "photo")
      : null;

    if (!userId) {
      incrementAnonScanCount(req);
      rememberAnonScanId(req, scan.id);
    }

    enrichCatalog(extraction, deepAnalysis).catch(() => {});

    const pricedAnalysis = applyVerifiedPricing(deepAnalysis, catalogMatch);

    res.json({
      success: true,
      scanId: scan.id,
      profileId: profile?.id ?? null,
      extraction,
      deepAnalysis: pricedAnalysis,
      deepAnalysisSource,
      valuation: (pricedAnalysis as any).valuation || null,
      catalogMatch: catalogMatch ? {
        id: catalogMatch.id,
        brand: catalogMatch.brand,
        model: catalogMatch.model,
        series: catalogMatch.series,
        machineType: catalogMatch.machineType,
        imageUrl: catalogMatch.imageUrl,
      } : null,
      profile,
    });
  } catch (error: unknown) {
    console.error("[Machine Scanner] Scan error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to process image" });
  }
});

router.post("/serial-scan", requireAuth, async (req, res) => {
  try {
    const { serialNumber, brand: hintBrand } = req.body;
    if (!serialNumber || serialNumber.trim().length < 3) {
      return res.status(400).json({ error: "Serial number must be at least 3 characters" });
    }

    const userId: string | null = req.user?.id ?? null;
    if (!userId) {
      const anonUsed = getAnonScanCount(req);
      if (anonUsed >= ANON_SCAN_LIMIT) {
        return res.status(401).json(loginRequiredResponse(anonUsed));
      }
    } else {
      const quota = await checkScanQuota(userId);
      if (!quota.allowed) {
        return res.status(403).json({
          error: "Scan quota exceeded",
          message: `You've used ${quota.used}/${quota.limit} scans this month. Upgrade for more scans.`,
          code: "QUOTA_EXCEEDED",
          currentTier: quota.tier,
          used: quota.used,
          limit: quota.limit,
          upgradeUrl: "/pricing?feature=machine-scanner",
        });
      }
    }

    let catalogMatches: any[] = [];
    if (hintBrand) {
      catalogMatches = await db
        .select()
        .from(machineSpecsCatalog)
        .where(ilike(machineSpecsCatalog.brand, `%${hintBrand}%`))
        .limit(5);
    }

    const { SERIAL_PATTERNS } = await import("../data/machine-specs-catalog");
    const matchedBrands: Array<{ brand: string; description: string }> = [];
    for (const [brand, info] of Object.entries(SERIAL_PATTERNS)) {
      try {
        const regex = new RegExp(info.pattern, "i");
        if (regex.test(serialNumber.trim())) {
          matchedBrands.push({ brand, description: info.description });
        }
      } catch {}
    }

    const detectedBrand = hintBrand || (matchedBrands.length > 0 ? matchedBrands[0].brand : null);

    let deepAnalysis: DeepAnalysisResult;
    let deepAnalysisSource: "ai" | "fallback" | "cached" = "ai";

    const cachedDeep = await findCachedDeepAnalysis(detectedBrand, null, serialNumber.trim());
    if (cachedDeep) {
      deepAnalysis = cachedDeep;
      deepAnalysisSource = "cached";
      console.log(`[Machine Scanner] Serial scan cache hit: ${detectedBrand} ${serialNumber.trim()}`);
    } else {
      try {
        deepAnalysis = await deepAnalyze(detectedBrand, null, serialNumber.trim(), null, null, null);
      } catch (e) {
        console.error("[Machine Scanner] Serial deep analysis failed:", e);
        deepAnalysis = buildFallbackAnalysis({ brand: detectedBrand, model: null, serialNumber: serialNumber.trim(), yearManufactured: null, capacity: null, machineType: null, voltagePhase: null, additionalInfo: {}, confidence: 0.3 }, catalogMatches[0] || null);
        deepAnalysisSource = "fallback";
      }
    }

    const yearFromSerial = deepAnalysis.decodedSerial?.manufactureDate
      ? parseInt(deepAnalysis.decodedSerial.manufactureDate.substring(0, 4)) || null
      : null;

    const extraction: ExtractionResult = {
      brand: detectedBrand,
      model: deepAnalysis.modelSeries || (catalogMatches.length > 0 ? catalogMatches[0].model : null),
      serialNumber: serialNumber.trim(),
      yearManufactured: yearFromSerial,
      capacity: deepAnalysis.fullSpecs?.capacityLbs ? `${deepAnalysis.fullSpecs.capacityLbs} lbs` : null,
      machineType: catalogMatches.length > 0 ? catalogMatches[0].machineType : null,
      voltagePhase: deepAnalysis.fullSpecs?.electricalRequirements || null,
      additionalInfo: {},
      confidence: detectedBrand ? 0.7 : 0.4,
    };

    const catalogMatch = catalogMatches.length > 0 ? catalogMatches[0] : null;

    const [scan] = await db.insert(machineScans).values({
      userId,
      brand: extraction.brand,
      model: extraction.model,
      serialNumber: serialNumber.trim(),
      yearManufactured: extraction.yearManufactured,
      capacity: extraction.capacity,
      machineType: extraction.machineType,
      specs: { decodedSerial: deepAnalysis.decodedSerial },
      geminiResponse: deepAnalysis as any,
      matchedCatalogId: catalogMatch?.id || null,
      scanMethod: "serial",
    }).returning();

    const profile = userId
      ? await createOrUpdateProfile(userId, extraction, deepAnalysis, catalogMatch, scan.id, "serial")
      : null;

    if (!userId) {
      incrementAnonScanCount(req);
      rememberAnonScanId(req, scan.id);
    }

    const pricedAnalysis = applyVerifiedPricing(deepAnalysis, catalogMatch);

    res.json({
      success: true,
      scanId: scan.id,
      profileId: profile?.id ?? null,
      extraction,
      deepAnalysis: pricedAnalysis,
      deepAnalysisSource,
      valuation: (pricedAnalysis as any).valuation || null,
      matchedBrands,
      catalogMatch: catalogMatch ? {
        id: catalogMatch.id,
        brand: catalogMatch.brand,
        model: catalogMatch.model,
        series: catalogMatch.series,
        machineType: catalogMatch.machineType,
        imageUrl: catalogMatch.imageUrl,
      } : null,
      profile,
    });
  } catch (error: unknown) {
    console.error("[Machine Scanner] Serial scan error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to analyze serial number" });
  }
});

router.get("/profiles", requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const profiles = await db
      .select()
      .from(machineProfiles)
      .where(eq(machineProfiles.userId, userId))
      .orderBy(desc(machineProfiles.updatedAt))
      .limit(50);

    res.json({ profiles });
  } catch (error: unknown) {
    console.error("[Machine Scanner] Profiles error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/profile/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid profile ID" });

    const [profile] = await db
      .select()
      .from(machineProfiles)
      .where(and(
        eq(machineProfiles.id, id),
        eq(machineProfiles.userId, req.user.id),
      ));

    if (!profile) return res.status(404).json({ error: "Profile not found" });

    let catalogData = null;
    if (profile.matchedCatalogId) {
      const [cat] = await db
        .select()
        .from(machineSpecsCatalog)
        .where(eq(machineSpecsCatalog.id, profile.matchedCatalogId));
      catalogData = cat || null;
    }

    res.json({ profile, catalogData });
  } catch (error: unknown) {
    console.error("[Machine Scanner] Profile detail error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/profile/:id/link-equipment", requireAuth, async (req, res) => {
  try {
    const profileId = parseInt(req.params.id);
    const userId = req.user.id;
    const { propertyId } = req.body;

    if (!propertyId) {
      return res.status(400).json({ error: "propertyId is required" });
    }

    const [profile] = await db
      .select()
      .from(machineProfiles)
      .where(and(eq(machineProfiles.id, profileId), eq(machineProfiles.userId, userId)));

    if (!profile) return res.status(404).json({ error: "Profile not found" });

    const [property] = await db
      .select()
      .from(ownerProperties)
      .where(and(
        eq(ownerProperties.id, parseInt(propertyId)),
        eq(ownerProperties.userId, userId),
      ));

    if (!property) return res.status(403).json({ error: "Property not found or not owned by you" });

    const lifecycle = profile.lifecycleData as any;
    const marketValue = profile.marketValueData as any;

    const [equipment] = await db.insert(ownerEquipment).values({
      propertyId: property.id,
      brand: profile.brand || "Unknown",
      model: profile.model || undefined,
      machineType: profile.machineType || "washer",
      capacity: profile.capacity || undefined,
      serialNumber: profile.serialNumber || undefined,
      condition: profile.condition === "unknown" ? "good" : profile.condition || "good",
      expectedLifeYears: lifecycle?.avgLifespanYears || 15,
      purchasePrice: marketValue?.estimatedNewPrice ? marketValue.estimatedNewPrice * 100 : undefined,
      notes: `Added via Machine Scanner (Profile #${profile.id})`,
    }).returning();

    await db.update(machineProfiles)
      .set({ ownerEquipmentId: equipment.id, updatedAt: new Date() })
      .where(eq(machineProfiles.id, profileId));

    res.json({
      success: true,
      equipmentId: equipment.id,
      message: "Machine added to your fleet and linked to profile",
    });
  } catch (error: unknown) {
    console.error("[Machine Scanner] Link equipment error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/profile/:id/service-guy-context", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [profile] = await db
      .select()
      .from(machineProfiles)
      .where(and(eq(machineProfiles.id, id), eq(machineProfiles.userId, req.user.id)));

    if (!profile) return res.status(404).json({ error: "Profile not found" });

    const specs = profile.aiDecodedSpecs as any;
    const lifecycle = profile.lifecycleData as any;

    res.json({
      machineContext: {
        brand: profile.brand,
        model: profile.model,
        serialNumber: profile.serialNumber,
        machineType: profile.machineType,
        yearManufactured: profile.yearManufactured,
        capacity: profile.capacity,
        age: lifecycle?.estimatedAge,
        lifePercentUsed: lifecycle?.lifePercentUsed,
        commonIssues: profile.commonIssues,
        specs: specs ? {
          electricalRequirements: specs.electricalRequirements,
          controlType: specs.controlType,
          motorHp: specs.motorHp,
        } : null,
        partsInfo: profile.partsInfo,
        profileId: profile.id,
      },
    });
  } catch (error: unknown) {
    console.error("[Machine Scanner] Service guy context error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/lookup", async (req, res) => {
  try {
    const { brand, model } = req.query;
    if (!brand || typeof brand !== "string") {
      return res.status(400).json({ error: "Brand is required" });
    }

    const conditions = [ilike(machineSpecsCatalog.brand, `%${brand}%`)];
    if (model && typeof model === "string") {
      conditions.push(ilike(machineSpecsCatalog.model, `%${model}%`));
    }

    const results = await db
      .select()
      .from(machineSpecsCatalog)
      .where(and(...conditions))
      .limit(20);

    res.json({ results });
  } catch (error: unknown) {
    console.error("[Machine Scanner] Lookup error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/brands", async (_req, res) => {
  try {
    const brands = await db
      .selectDistinct({ brand: machineSpecsCatalog.brand })
      .from(machineSpecsCatalog)
      .orderBy(machineSpecsCatalog.brand);

    res.json({ brands: brands.map(b => b.brand) });
  } catch (error: unknown) {
    console.error("[Machine Scanner] Brands error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/models/:brand", async (req, res) => {
  try {
    const { brand } = req.params;
    const models = await db
      .select()
      .from(machineSpecsCatalog)
      .where(ilike(machineSpecsCatalog.brand, `%${brand}%`))
      .orderBy(machineSpecsCatalog.model);

    res.json({ models });
  } catch (error: unknown) {
    console.error("[Machine Scanner] Models error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/history", requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    // Attribute any pending anonymous scans from this browser session to the
    // user before listing — fires once after their first post-signup arrival.
    await claimPendingAnonScans(req, userId);
    const page = parseInt(req.query.page as string) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;

    const scans = await db
      .select()
      .from(machineScans)
      .where(eq(machineScans.userId, userId))
      .orderBy(desc(machineScans.createdAt))
      .limit(limit)
      .offset(offset);

    const [countResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(machineScans)
      .where(eq(machineScans.userId, userId));

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [monthCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(machineScans)
      .where(and(
        eq(machineScans.userId, userId),
        gte(machineScans.createdAt, startOfMonth),
      ));

    const user = await storage.getUser(userId);
    const tier = getUserTier(user);
    const quotaLimit = SCAN_LIMITS[tier] ?? 1;

    res.json({
      scans,
      total: countResult?.count || 0,
      page,
      totalPages: Math.ceil((countResult?.count || 0) / limit),
      quota: {
        used: monthCount?.count || 0,
        limit: quotaLimit >= 999999 ? "unlimited" : quotaLimit,
        tier,
      },
    });
  } catch (error: unknown) {
    console.error("[Machine Scanner] History error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.post("/add-to-fleet", requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { scanId, propertyId } = req.body;

    if (!scanId || !propertyId) {
      return res.status(400).json({ error: "scanId and propertyId are required" });
    }

    const user = await storage.getUser(userId);
    const tier = getUserTier(user);
    if (tier === "free") {
      return res.status(403).json({
        error: "Upgrade required",
        message: "Adding to fleet requires a Pro subscription.",
        code: "TIER_INSUFFICIENT",
        requiredTier: "pro",
        upgradeUrl: "/pricing?feature=machine-scanner-fleet",
      });
    }

    const [property] = await db
      .select()
      .from(ownerProperties)
      .where(and(
        eq(ownerProperties.id, parseInt(propertyId)),
        eq(ownerProperties.userId, userId),
      ));

    if (!property) {
      return res.status(403).json({ error: "Property not found or not owned by you" });
    }

    const [scan] = await db
      .select()
      .from(machineScans)
      .where(and(
        eq(machineScans.id, scanId),
        eq(machineScans.userId, userId),
      ));

    if (!scan) {
      return res.status(404).json({ error: "Scan not found" });
    }

    const [equipment] = await db.insert(ownerEquipment).values({
      propertyId: property.id,
      brand: scan.brand || "Unknown",
      model: scan.model || undefined,
      machineType: scan.machineType || "washer",
      capacity: scan.capacity || undefined,
      serialNumber: scan.serialNumber || undefined,
      condition: "good",
      notes: `Added via Machine Scanner (Scan #${scan.id})`,
    }).returning();

    res.json({
      success: true,
      equipmentId: equipment.id,
      message: "Machine added to your fleet",
    });
  } catch (error: unknown) {
    console.error("[Machine Scanner] Add to fleet error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/serial-lookup", async (req, res) => {
  try {
    const serial = (req.query.serial as string || "").trim();
    if (!serial || serial.length < 4) {
      return res.status(400).json({ error: "Serial number must be at least 4 characters" });
    }

    const { SERIAL_PATTERNS } = await import("../data/machine-specs-catalog");

    const matchedBrands: Array<{ brand: string; description: string }> = [];
    for (const [brand, info] of Object.entries(SERIAL_PATTERNS)) {
      try {
        const regex = new RegExp(info.pattern, "i");
        if (regex.test(serial)) {
          matchedBrands.push({ brand, description: info.description });
        }
      } catch {}
    }

    let catalogMatches: any[] = [];
    if (matchedBrands.length > 0) {
      for (const match of matchedBrands) {
        const results = await db
          .select()
          .from(machineSpecsCatalog)
          .where(ilike(machineSpecsCatalog.brand, `%${match.brand}%`));
        catalogMatches.push(...results);
      }
    }

    if (matchedBrands.length === 0) {
      const prefixSearch = serial.substring(0, 4);
      catalogMatches = await db
        .select()
        .from(machineSpecsCatalog)
        .where(
          or(
            ilike(machineSpecsCatalog.serialPattern, `%${prefixSearch}%`),
            ilike(machineSpecsCatalog.brand, `%${prefixSearch}%`),
          )
        );
    }

    res.json({
      serialNumber: serial,
      matchedBrands,
      catalogMatches,
      patternInfo: matchedBrands.length > 0
        ? matchedBrands[0].description
        : "No exact pattern match found. Try the photo scan for best results.",
    });
  } catch (error: unknown) {
    console.error("[Machine Scanner] Serial lookup error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

router.get("/catalog/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid catalog ID" });
    }

    const [item] = await db
      .select()
      .from(machineSpecsCatalog)
      .where(eq(machineSpecsCatalog.id, id));

    if (!item) {
      return res.status(404).json({ error: "Catalog entry not found" });
    }

    res.json(item);
  } catch (error: unknown) {
    console.error("[Machine Scanner] Catalog detail error:", error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "An unexpected error occurred. Please try again." });
  }
});

function buildFallbackAnalysis(extraction: ExtractionResult, catalogMatch: any | null): DeepAnalysisResult {
  const currentYear = new Date().getFullYear();
  const age = extraction.yearManufactured ? currentYear - extraction.yearManufactured : null;
  const avgLifespan = catalogMatch?.avgLifespanYears || 15;

  return {
    decodedSerial: {
      manufactureDate: extraction.yearManufactured ? `${extraction.yearManufactured}` : null,
      factoryCode: null,
      productionBatch: null,
      modelLine: catalogMatch?.series || null,
      decodingNotes: "Fallback analysis — AI deep analysis was unavailable",
    },
    fullSpecs: {
      capacityLbs: catalogMatch?.capacityLbs || null,
      gForce: catalogMatch?.gForce || null,
      cylinderSize: catalogMatch?.cylinderSize || null,
      motorHp: catalogMatch?.motorHp || null,
      electricalRequirements: catalogMatch?.electricalRequirements || null,
      waterConnections: catalogMatch?.waterConnections || null,
      drainSize: null,
      gasRequirements: null,
      dimensions: catalogMatch?.dimensions || null,
      weight: catalogMatch?.weight || null,
      drumMaterial: null,
      controlType: null,
      coinDrop: null,
      features: catalogMatch?.features || [],
    },
    lifecycle: {
      avgLifespanYears: avgLifespan,
      avgLifespanCycles: avgLifespan * 2000,
      estimatedAge: age,
      estimatedRemainingYears: age !== null ? Math.max(0, avgLifespan - age) : null,
      lifePercentUsed: age !== null ? Math.min(100, Math.round((age / avgLifespan) * 100)) : null,
      warrantyYears: catalogMatch?.warrantyYears || 3,
      warrantyStatus: age !== null && catalogMatch?.warrantyYears ? (age > catalogMatch.warrantyYears ? "expired" : "active") : "unknown",
      maintenanceSchedule: [],
    },
    marketValue: {
      estimatedNewPrice: catalogMatch?.avgNewPrice || null,
      estimatedCurrentValue: catalogMatch?.avgNewPrice && age !== null
        ? Math.round(catalogMatch.avgNewPrice * Math.max(0.1, 1 - (age * 0.06)))
        : catalogMatch?.avgUsedPrice || null,
      estimatedUsedRange: null,
      depreciationNotes: "Standard commercial laundry depreciation curve applied",
      demandLevel: "Medium",
    },
    commonIssues: catalogMatch?.commonIssues || [],
    partsInfo: {
      criticalParts: [],
      wearParts: [],
      partAvailability: "Unknown",
      discontinuedRisk: "Low",
    },
    diagnosticTips: [],
    compatibleAccessories: [],
    brandReputation: extraction.brand ? `${extraction.brand} is a recognized commercial laundry brand.` : "Unknown brand",
    modelSeries: catalogMatch?.series || null,
    successorModel: null,
    predecessorModel: null,
  };
}

export default router;
