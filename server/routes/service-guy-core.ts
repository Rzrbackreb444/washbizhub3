import { getErrorMessage } from "../utils/errors";
import { Router } from 'express';
import { db } from '../db';
import { 
  diagnosticCodes, 
  users, 
  serviceGuyUsage, 
  diagnosticIssueReports, 
  insertDiagnosticIssueReportSchema, 
  fixOutcomeFeedback, 
  insertFixOutcomeFeedbackSchema, 
  fixConfirmations, 
  repairTickets, 
  insertRepairTicketSchema, 
  maintenancePlans, 
  insertMaintenancePlanSchema, 
  machineAssets, 
  insertMachineAssetSchema, 
  laundromats, 
  diagnosticHistory, 
  machineTelemetry,
} from '@shared/schema';
import { eq, or, and, asc, desc, ilike, inArray, gte, sql } from 'drizzle-orm';
import { requireAuth, optionalAuth, getUserId } from '../services/unified-auth';
import { 
  requireAuth as tierGateAuth, 
  requireTier as tierGateRequireTier, 
} from '../middleware/tier-gate';
import { 
  antiScrapingMiddleware as serviceGuyAntiScraping, 
  rateLimitMiddleware as serviceGuyRateLimit, 
  logDiagnosticAccess, 
  obfuscateContent 
} from '../middleware/anti-scraping';
import { analyzeEquipmentImage } from '../gemini';
import { rateLimitMiddleware } from '../redis-rate-limiter';
import { storage } from '../storage';
import { cacheGet, cacheSet, cacheIncr } from '../cleanbi-cache-layer';
import { z } from 'zod';
import multer from 'multer';

const multerUpload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  }
});

const TIER_LIMITS = {
  free: { monthlyLookups: 2, requestsPerMinute: 2 },
  starter: { monthlyLookups: 50, requestsPerMinute: 10 },
  pro: { monthlyLookups: -1, requestsPerMinute: 30 },
  enterprise: { monthlyLookups: -1, requestsPerMinute: 100 },
};

const DIAGNOSE_CACHE_TTL_SECS = 86400;

function calculateEquipmentIntelligence(machine: any, totalCycles: number, daysSinceMaint: number, healthScore: number) {
  const installDate = machine.installDate ? new Date(machine.installDate) : null;
  const machineAgeYears = installDate ? (Date.now() - installDate.getTime()) / (1000 * 60 * 60 * 24 * 365) : null;
  const warrantyExp = machine.warrantyExpiration ? new Date(machine.warrantyExpiration) : null;
  const warrantyActive = warrantyExp ? warrantyExp > new Date() : false;

  const TYPICAL_LIFESPAN_YEARS: Record<string, number> = {
    washer: 12, dryer: 14, combo: 10, folder: 15, press: 15,
  };
  const expectedLifespan = TYPICAL_LIFESPAN_YEARS[machine.machineType] || 12;
  const lifespanPercent = machineAgeYears ? Math.min(100, Math.round((machineAgeYears / expectedLifespan) * 100)) : null;

  const CYCLE_THRESHOLDS: Record<string, number> = {
    washer: 30000, dryer: 35000, combo: 25000, folder: 50000, press: 40000,
  };
  const cycleLifespan = CYCLE_THRESHOLDS[machine.machineType] || 30000;
  const cycleLifePercent = Math.min(100, Math.round((totalCycles / cycleLifespan) * 100));

  const overallWear = Math.max(lifespanPercent || 0, cycleLifePercent);

  let recommendation: "replace" | "repair" | "expand" | "monitor" = "monitor";
  let confidence = 0;
  let reasoning: string[] = [];

  if (overallWear >= 85 || (healthScore < 30 && overallWear > 60)) {
    recommendation = "replace";
    confidence = Math.min(95, 60 + overallWear * 0.3);
    reasoning.push(`Machine has used ${overallWear}% of expected lifespan`);
    if (healthScore < 40) reasoning.push("Health score is critically low");
    if (totalCycles > cycleLifespan * 0.8) reasoning.push(`${totalCycles.toLocaleString()} cycles exceeds 80% of rated lifecycle`);
    if (machineAgeYears && machineAgeYears > expectedLifespan * 0.8) reasoning.push(`Age (${Math.round(machineAgeYears)}yr) approaching end of life`);
  } else if (healthScore < 60 || overallWear >= 60) {
    recommendation = "repair";
    confidence = Math.min(90, 50 + (100 - healthScore) * 0.4);
    reasoning.push("Equipment needs scheduled maintenance or parts replacement");
    if (daysSinceMaint > 90) reasoning.push(`${daysSinceMaint} days since last maintenance`);
  } else if (healthScore >= 85 && overallWear < 30) {
    recommendation = "expand";
    confidence = 65;
    reasoning.push("Machine is running well — good candidate for fleet expansion");
    if (totalCycles > 500) reasoning.push("Proven usage pattern supports adding capacity");
  } else {
    recommendation = "monitor";
    confidence = 80;
    reasoning.push("Equipment is in acceptable condition — continue normal monitoring");
  }

  const partsToStock: string[] = [];
  if (totalCycles > 3000) partsToStock.push("Drive belt");
  if (totalCycles > 5000) partsToStock.push("Bearings", "Seal kit");
  if (totalCycles > 8000) partsToStock.push("Shock absorbers");
  if (totalCycles > 10000) partsToStock.push("Motor brushes", "Drain pump");
  if (totalCycles > 15000) partsToStock.push("Control board", "Inverter");
  if (daysSinceMaint > 60) partsToStock.push("Lint trap assembly", "Hoses");
  if (machine.machineType === "dryer" && totalCycles > 4000) partsToStock.push("Igniter", "Gas valve coils");
  if (machine.machineType === "washer" && totalCycles > 6000) partsToStock.push("Door boot seal", "Water inlet valve");

  return {
    recommendation,
    confidence: Math.round(confidence),
    reasoning,
    machineAgeYears: machineAgeYears ? Math.round(machineAgeYears * 10) / 10 : null,
    expectedLifespanYears: expectedLifespan,
    lifespanPercent,
    cycleLifePercent,
    overallWear,
    warrantyActive,
    warrantyExpiration: warrantyExp,
    partsToStock: Array.from(new Set(partsToStock)),
  };
}

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): string {
  const R = 3959;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return distance < 1 ? `${(distance * 5280).toFixed(0)} ft` : `${distance.toFixed(1)} mi`;
}

export async function createServiceGuyRouter(): Promise<Router> {
  const router = Router();

  const { smartDiagnose, searchKnowledgeBase } = await import("../services/knowledge-ingestion");
  const { knowledgeChunks, techContributions, serviceJobs, insertServiceJobSchema } = await import("@shared/schema");

  router.post("/service-guy-ai/diagnose", rateLimitMiddleware(10, 60000, "serviceguycore-1"), requireAuth, tierGateRequireTier('pro'), async (req, res) => {
    try {
      const bodySchema = z.object({
        symptoms: z.string().min(1).max(5000),
        manufacturer: z.string().max(200).optional(),
        machineType: z.string().max(200).optional(),
        model: z.string().max(200).optional(),
      });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Symptoms description required" });
      const { symptoms, manufacturer, machineType, model: modelName } = parsed.data;

      // Pull the catalog once per request — single source of truth shared with
      // Equipment Vault. Used to (a) inject known commonIssues into the prompt
      // when we can match the user's machine, and (b) derive the brand
      // allowlist for OEM part numbers (no more stale hardcoded list).
      const { machineSpecsCatalog } = await import("@shared/schema");
      const catalogRows = await db
        .select({
          brand: machineSpecsCatalog.brand,
          model: machineSpecsCatalog.model,
          machineType: machineSpecsCatalog.machineType,
          capacityLbs: machineSpecsCatalog.capacityLbs,
          commonIssues: machineSpecsCatalog.commonIssues,
          errorCodePrefix: machineSpecsCatalog.errorCodePrefix,
          avgLifespanYears: machineSpecsCatalog.avgLifespanYears,
          avgUsedPrice: machineSpecsCatalog.avgUsedPrice,
          avgNewPrice: machineSpecsCatalog.avgNewPrice,
          warrantyYears: machineSpecsCatalog.warrantyYears,
        })
        .from(machineSpecsCatalog);

      const allBrands = Array.from(new Set(catalogRows.map((r) => r.brand))).filter(Boolean);

      // Match logic mirrors Equipment Vault: prefer brand+model, fall back to
      // brand-only filtered by machine type, then pick the closest by capacity.
      let matched: typeof catalogRows[number] | undefined;
      if (manufacturer) {
        const brandRows = catalogRows.filter((r) => r.brand.toLowerCase() === manufacturer.toLowerCase());
        if (modelName) {
          matched = brandRows.find((r) => r.model.toLowerCase() === modelName.toLowerCase());
        }
        if (!matched && machineType) {
          const typed = brandRows.filter((r) => r.machineType === machineType);
          if (typed.length > 0) matched = typed[0];
        }
        if (!matched && brandRows.length > 0) matched = brandRows[0];
      }

      const knownIssuesBlock = matched?.commonIssues && matched.commonIssues.length > 0
        ? `\n\nKNOWN COMMON ISSUES FOR THIS MODEL (from WashBizHub verified catalog — treat as authoritative, weight heavily in your ranking):\n${matched.commonIssues.map((i, idx) => `  ${idx + 1}. ${i}`).join("\n")}${matched.errorCodePrefix ? `\n\nThis model uses error codes prefixed with: ${matched.errorCodePrefix}` : ""}`
        : "";

      const partNumberBrands = allBrands.length > 0 ? allBrands.join(", ") : "Speed Queen, Dexter, Maytag, LG, Wascomat, Continental Girbau, Huebsch, IPSO, UniMac, Electrolux";

      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
      const aiModel = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

      const prompt = `You are Service Guy AI, an expert commercial laundry equipment diagnostic assistant named after a lifelong service industry professional.

EQUIPMENT CONTEXT:
- Manufacturer: ${manufacturer || "Unknown"}
- Model: ${modelName || "Unknown"}
- Machine Type: ${machineType || "Unknown"}${matched ? ` (matched in WashBizHub catalog as ${matched.brand} ${matched.model}${matched.capacityLbs ? `, ${matched.capacityLbs} lb` : ""})` : ""}${knownIssuesBlock}

SYMPTOMS REPORTED:
${symptoms}

Provide a professional diagnosis including:
1. LIKELY CAUSES (ranked by probability)
2. IMMEDIATE CHECKS (what the operator can verify)
3. TROUBLESHOOTING STEPS (detailed step-by-step)
4. REQUIRED PARTS (with real part numbers if manufacturer is known)
5. SKILL LEVEL REQUIRED (Basic/Intermediate/Professional)
6. ESTIMATED REPAIR TIME
7. SAFETY WARNINGS (if applicable)
8. WHEN TO CALL A PROFESSIONAL

Format your response in a clear, numbered structure. Be specific and actionable.
If the manufacturer is one of: ${partNumberBrands} — include actual OEM part numbers.`;

      const result = await aiModel.generateContent(prompt);
      const diagnosis = result.response.text();

      // Smart recommendations: catalog-aware, structured next-step guidance
      // that complements the free-text diagnosis. Surfaces lifecycle context,
      // similar models in the same brand (for replacement/comparison), and
      // bidirectional cross-links into Equipment Vault and the catalog browser.
      let smartRecommendations: {
        matchedModel: { brand: string; model: string; capacityLbs: number | null; machineType: string } | null;
        lifecycleHint: string | null;
        knownIssueCount: number;
        relatedModels: { brand: string; model: string; capacityLbs: number | null; machineType: string }[];
        crossLinks: { label: string; href: string; reason: string }[];
        nextActions: string[];
      } | null = null;

      if (matched) {
        const sameBrandSameType = catalogRows.filter(
          (r) =>
            r.brand === matched!.brand &&
            r.machineType === matched!.machineType &&
            r.model !== matched!.model,
        );
        // Rank by capacity proximity so the user sees genuine alternates,
        // not random models from the brand.
        const baseCapacity = matched.capacityLbs ?? 0;
        const relatedModels = sameBrandSameType
          .map((r) => ({
            row: r,
            distance: Math.abs((r.capacityLbs ?? 0) - baseCapacity),
          }))
          .sort((a, b) => a.distance - b.distance)
          .slice(0, 4)
          .map(({ row }) => ({
            brand: row.brand,
            model: row.model,
            capacityLbs: row.capacityLbs,
            machineType: row.machineType,
          }));

        const lifespan = matched.avgLifespanYears;
        const lifecycleHint = lifespan
          ? `Average lifespan for this model is ~${lifespan} years. If your unit is past 70% of that, prioritize repair-vs-replace economics before sinking money into major components.`
          : null;

        const crossLinks: { label: string; href: string; reason: string }[] = [
          {
            label: "Appraise this machine",
            href: `/equipment-vault?brand=${encodeURIComponent(matched.brand)}&model=${encodeURIComponent(matched.model)}`,
            reason: "See current fair-market value and condition-adjusted pricing before approving a major repair.",
          },
          {
            label: `Browse all ${matched.brand} ${matched.machineType}s`,
            href: `/equipment?brand=${encodeURIComponent(matched.brand)}`,
            reason: "Compare specs and pricing across the brand's lineup.",
          },
        ];
        if (matched.errorCodePrefix) {
          crossLinks.push({
            label: `${matched.errorCodePrefix}-series error codes`,
            href: `/error-codes?brand=${encodeURIComponent(matched.brand)}`,
            reason: `This model uses ${matched.errorCodePrefix}-prefixed codes — full lookup with verified fixes.`,
          });
        }

        const nextActions: string[] = [];
        nextActions.push("Run the diagnosis steps above in order — stop at the first one that resolves the symptom.");
        if (matched.commonIssues && matched.commonIssues.length > 0) {
          nextActions.push(`Cross-check against the ${matched.commonIssues.length} known recurring issue${matched.commonIssues.length === 1 ? "" : "s"} for this exact model (listed below).`);
        }
        if (matched.avgUsedPrice && lifespan) {
          nextActions.push(`If the repair quote exceeds ~40% of fair-market value (~$${matched.avgUsedPrice.toLocaleString()}), get a second opinion before approving.`);
        }
        nextActions.push("Log the outcome in your service ticket so the next tech doesn't repeat the same checks.");

        smartRecommendations = {
          matchedModel: {
            brand: matched.brand,
            model: matched.model,
            capacityLbs: matched.capacityLbs,
            machineType: matched.machineType,
          },
          lifecycleHint,
          knownIssueCount: matched.commonIssues?.length ?? 0,
          relatedModels,
          crossLinks,
          nextActions,
        };
      }

      res.json({
        diagnosis,
        manufacturer: manufacturer || "Unknown",
        model: modelName || "Unknown",
        machineType: machineType || "Unknown",
        catalogMatch: matched ? { brand: matched.brand, model: matched.model } : null,
        knownIssues: matched?.commonIssues ?? [],
        smartRecommendations,
        timestamp: new Date().toISOString()
      });
    } catch (error: unknown) {
      console.error("Service Guy AI diagnosis error:", error);
      res.status(500).json({ 
        error: "Diagnosis failed",
        message: getErrorMessage(error),
        fallback: `Based on the reported symptoms, we recommend:
1. Check the error code display on the machine
2. Verify all water connections and valves
3. Inspect the drain system for clogs
4. Check electrical connections
5. Review the service manual for your specific model
6. Contact a certified technician if the issue persists

For immediate assistance, contact us via WhatsApp at 479-262-3993 or email info@washbizhub.com`
      });
    }
  });

  router.post("/service-guy-ai/extract-manual", rateLimitMiddleware(10, 60000, "serviceguycore-2"), requireAuth, tierGateRequireTier('pro'), multerUpload.single("manual"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No PDF file uploaded" });
      }

      const pdfParseModule = await import("pdf-parse");
      const pdfParse = (pdfParseModule as any).default || pdfParseModule;
      const pdfData = await pdfParse(req.file.buffer);
      
      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

      const prompt = `Analyze this service manual excerpt and extract:
1. All ERROR CODES with their descriptions
2. All PART NUMBERS mentioned
3. Key TROUBLESHOOTING PROCEDURES
4. SAFETY WARNINGS

Format as structured JSON with arrays for each category.

MANUAL TEXT:
${pdfData.text.substring(0, 15000)}`;

      const result = await model.generateContent(prompt);
      const analysis = result.response.text();

      res.json({
        success: true,
        pages: pdfData.numpages,
        textLength: pdfData.text.length,
        analysis,
        extractedAt: new Date().toISOString()
      });
    } catch (error: unknown) {
      console.error("PDF extraction error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "PDF extraction failed" });
    }
  });

  router.post("/service-guy/scan-image", rateLimitMiddleware(10, 60000, "serviceguycore-3"), requireAuth, tierGateRequireTier('pro'), async (req, res) => {
    try {
      const bodySchema = z.object({ imageData: z.string().min(1), mimeType: z.string().max(100).optional(), manufacturer: z.string().max(200).optional(), machineType: z.string().max(200).optional() });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ success: false, error: parsed.error.issues[0]?.message || "No image data provided. Please provide base64 encoded image data.", "data-testid": "scan-image-error-no-data" });
      const { imageData, mimeType, manufacturer, machineType } = parsed.data;

      const base64Regex = /^[A-Za-z0-9+/=]+$/;
      const cleanedImageData = imageData.replace(/^data:image\/[a-z]+;base64,/, '');
      
      if (!base64Regex.test(cleanedImageData.replace(/\s/g, ''))) {
        return res.status(400).json({ 
          success: false,
          error: "Invalid image data format. Please provide valid base64 encoded image.",
          "data-testid": "scan-image-error-invalid-format"
        });
      }

      const validMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
      const effectiveMimeType = mimeType || 'image/jpeg';
      
      if (!validMimeTypes.includes(effectiveMimeType)) {
        return res.status(400).json({ 
          success: false,
          error: "Invalid image type. Supported types: JPEG, PNG, WebP, GIF.",
          "data-testid": "scan-image-error-invalid-type"
        });
      }

      const result = await analyzeEquipmentImage(
        cleanedImageData,
        effectiveMimeType,
        {
          manufacturer: manufacturer || undefined,
          machineType: machineType || undefined
        }
      );

      if (!result.success) {
        return res.status(500).json({
          success: false,
          error: "Failed to analyze image. Please try with a clearer image.",
          "data-testid": "scan-image-error-analysis-failed"
        });
      }

      res.json({
        success: true,
        diagnosis: result.diagnosis,
        confidence: result.confidence,
        analyzedAt: new Date().toISOString(),
        "data-testid": "scan-image-result"
      });

    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Image scan error:", error);
      res.status(500).json({ 
        success: false,
        error: "Image analysis failed. Please try again.",
        message: getErrorMessage(error),
        "data-testid": "scan-image-error"
      });
    }
  });

  const PRIORITY_BRANDS = [
    "Dexter", "Speed Queen", "Maytag Commercial", "Electrolux Professional",
    "Huebsch", "Continental Girbau", "Wascomat", "IPSO", "UniMac",
    "Milnor", "ADC", "LG Commercial", "Whirlpool Commercial", "B&C Technologies",
    "Chicago Dryer",
  ];

  router.get("/service-guy/manufacturers", async (req, res) => {
    try {
      const { machineSpecsCatalog } = await import("@shared/schema");

      // Merge brands from BOTH sources: diagnostic_codes (brands we have error
      // code coverage for) and machine_specs_catalog (the full 24-brand spec
      // database). This ensures the brand picker exposes every brand the
      // platform knows about — even ones where AI-only diagnosis is the only
      // available answer right now.
      const [dxRows, catalogRows] = await Promise.all([
        db.selectDistinct({ manufacturer: diagnosticCodes.manufacturer })
          .from(diagnosticCodes)
          .orderBy(asc(diagnosticCodes.manufacturer)),
        db.selectDistinct({ brand: machineSpecsCatalog.brand })
          .from(machineSpecsCatalog)
          .orderBy(asc(machineSpecsCatalog.brand)),
      ]);

      const merged = new Set<string>();
      dxRows.forEach(m => { if (m.manufacturer) merged.add(m.manufacturer); });
      catalogRows.forEach(m => { if (m.brand) merged.add(m.brand); });
      const manufacturerList = Array.from(merged).sort();

      const priority = PRIORITY_BRANDS.filter(b => manufacturerList.includes(b));
      const others = manufacturerList.filter(b => !PRIORITY_BRANDS.includes(b));
      const sorted = [...priority, ...others];

      res.json({
        success: true,
        manufacturers: sorted,
        priorityCount: priority.length,
        count: sorted.length,
        "data-testid": "manufacturers-list",
      });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Error fetching manufacturers:", error);
      res.status(500).json({ 
        success: false,
        error: "Failed to fetch manufacturers",
        "data-testid": "manufacturers-error",
      });
    }
  });

  router.get("/service-guy/models", async (req, res) => {
    try {
      const { brand, machineType } = req.query;

      // Read from the database table (same source as Equipment Vault). The
      // table is seeded from server/data/machine-specs-catalog.ts on boot, so
      // the canonical content is identical — but reading from the DB means
      // any in-place admin edit propagates to both features without a deploy.
      const { machineSpecsCatalog } = await import("@shared/schema");
      const conditions: any[] = [];
      if (brand && typeof brand === "string") {
        conditions.push(ilike(machineSpecsCatalog.brand, brand));
      }
      if (machineType && typeof machineType === "string" && machineType !== "all") {
        conditions.push(eq(machineSpecsCatalog.machineType, machineType));
      }

      const rows = conditions.length > 0
        ? await db.select().from(machineSpecsCatalog).where(and(...conditions)).orderBy(asc(machineSpecsCatalog.brand), asc(machineSpecsCatalog.model))
        : await db.select().from(machineSpecsCatalog).orderBy(asc(machineSpecsCatalog.brand), asc(machineSpecsCatalog.model));

      const modelList = rows.map((m) => ({
        model: m.model,
        series: m.series || null,
        machineType: m.machineType,
        capacityLbs: m.capacityLbs,
        brand: m.brand,
        gForce: m.gForce || null,
        avgNewPrice: m.avgNewPrice || null,
        avgUsedPrice: m.avgUsedPrice || null,
        commonIssues: m.commonIssues || [],
        features: m.features || [],
        specs: m.specs || {},
        dimensions: m.dimensions || null,
        motorHp: m.motorHp || null,
        warrantyYears: m.warrantyYears || null,
        avgLifespanYears: m.avgLifespanYears || null,
        errorCodePrefix: m.errorCodePrefix || null,
        imageUrl: m.imageUrl || null,
      }));

      res.json({
        success: true,
        models: modelList,
        count: modelList.length,
      });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Error fetching models:", error);
      res.status(500).json({ success: false, error: "Failed to fetch models" });
    }
  });

  router.get("/service-guy/search", 
    serviceGuyAntiScraping, 
    serviceGuyRateLimit, 
    async (req, res) => {
    try {
      const { code, manufacturer, q } = req.query;
      const tier = (req as any).tier || "free";
      const remainingLookups = (req as any).remainingLookups;

      const conditions: any[] = [];

      if (code) {
        conditions.push(ilike(diagnosticCodes.code, `%${code}%`));
      }
      if (manufacturer) {
        conditions.push(eq(diagnosticCodes.manufacturer, manufacturer as string));
      }
      if (q) {
        conditions.push(
          or(
            ilike(diagnosticCodes.code, `%${q}%`),
            ilike(diagnosticCodes.title, `%${q}%`),
            ilike(diagnosticCodes.description, `%${q}%`)
          )!
        );
      }

      const searchLimit = tier === "free" ? 10 : tier === "starter" ? 25 : 50;
      const results = await db
        .select()
        .from(diagnosticCodes)
        .where(and(...conditions))
        .orderBy(asc(diagnosticCodes.manufacturer), asc(diagnosticCodes.code))
        .limit(searchLimit);

      if (results.length > 0) {
        await logDiagnosticAccess(
          req,
          results[0]?.id || null,
          (code as string) || (q as string) || "",
          (manufacturer as string) || "all",
          results.length > 0 ? "results" : "no_results"
        );
      }

      const obfuscatedResults = results.map(result => obfuscateContent({
        id: result.id,
        code: result.code,
        manufacturer: result.manufacturer,
        machineType: result.machineType,
        slug: result.slug,
        title: result.title,
        description: result.description,
        possibleCauses: result.possibleCauses,
        troubleshootingSteps: result.troubleshootingSteps,
        requiredParts: result.requiredParts,
        partsWithPricing: result.partsWithPricing,
        estimatedRepairTime: result.estimatedRepairTime,
        difficultyLevel: result.difficultyLevel,
        quickFix: result.quickFix,
        testModeEntry: result.testModeEntry,
        safetyWarning: result.safetyWarning,
      }, tier));

      res.json({
        success: true,
        results: obfuscatedResults,
        count: results.length,
        tier,
        remainingLookups,
        query: { code, manufacturer, q },
        copyright: "\u00A9 2026 WashBizHub \u2014 Proprietary Error Code Database \u2014 Do Not Copy",
        terms: "Use of this data is subject to WashBizHub Terms of Service. Unauthorized copying, scraping, redistribution, or reverse-engineering is strictly prohibited.",
        "data-testid": "search-results",
      });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Search error:", error);
      res.status(500).json({ 
        success: false,
        error: "Search failed",
        "data-testid": "search-error",
      });
    }
  });

  router.get("/service-guy/code/:slug", 
    serviceGuyAntiScraping, 
    serviceGuyRateLimit, 
    async (req, res) => {
    try {
      const { slug } = req.params;
      const tier = (req as any).tier || "free";
      const remainingLookups = (req as any).remainingLookups;

      const [result] = await db
        .select()
        .from(diagnosticCodes)
        .where(eq(diagnosticCodes.slug, slug))
        .limit(1);

      if (!result) {
        await logDiagnosticAccess(req, null, slug, "unknown", "not_found");
        return res.status(404).json({ 
          success: false,
          error: "Diagnostic code not found",
          slug,
          "data-testid": "code-not-found",
        });
      }

      await logDiagnosticAccess(
        req,
        result.id,
        result.code,
        result.manufacturer,
        "detail_view"
      );

      const obfuscatedResult = obfuscateContent({
        id: result.id,
        code: result.code,
        manufacturer: result.manufacturer,
        machineType: result.machineType,
        slug: result.slug,
        title: result.title,
        description: result.description,
        possibleCauses: result.possibleCauses,
        troubleshootingSteps: result.troubleshootingSteps,
        requiredParts: result.requiredParts,
        partsWithPricing: result.partsWithPricing,
        estimatedRepairTime: result.estimatedRepairTime,
        difficultyLevel: result.difficultyLevel,
        quickFix: result.quickFix,
        testModeEntry: result.testModeEntry,
        safetyWarning: result.safetyWarning,
        videoUrl: result.videoUrl,
        relatedCodes: result.relatedCodes,
        seoMetaTitle: result.seoMetaTitle,
        seoMetaDescription: result.seoMetaDescription,
      }, tier);

      res.json({
        success: true,
        code: obfuscatedResult,
        tier,
        remainingLookups,
        copyright: "\u00A9 2026 WashBizHub \u2014 Proprietary Error Code Database \u2014 Do Not Copy",
        "data-testid": "code-details",
      });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Code lookup error:", error);
      res.status(500).json({ 
        success: false,
        error: "Failed to fetch code details",
        "data-testid": "code-error",
      });
    }
  });

  router.get("/service-guy/usage", async (req, res) => {
    try {
      const ip = req.ip || req.socket.remoteAddress || "unknown";
      const userId = getUserId(req);
      const sessionId = req.sessionID || null;

      let tier = "free";
      let user = null;
      
      if (userId) {
        user = await storage.getUser(userId);
        if (user?.subscriptionTier) {
          tier = user.subscriptionTier;
        }
      }

      const limits = TIER_LIMITS[tier as keyof typeof TIER_LIMITS] || TIER_LIMITS.free;

      const periodStart = new Date();
      periodStart.setDate(1);
      periodStart.setHours(0, 0, 0, 0);

      let usage;
      if (userId) {
        [usage] = await db
          .select()
          .from(serviceGuyUsage)
          .where(and(
            eq(serviceGuyUsage.userId, userId),
            gte(serviceGuyUsage.periodStart, periodStart)
          ))
          .limit(1);
      } else if (sessionId) {
        [usage] = await db
          .select()
          .from(serviceGuyUsage)
          .where(and(
            eq(serviceGuyUsage.sessionId, sessionId),
            gte(serviceGuyUsage.periodStart, periodStart)
          ))
          .limit(1);
      } else {
        [usage] = await db
          .select()
          .from(serviceGuyUsage)
          .where(and(
            eq(serviceGuyUsage.ipAddress, ip),
            gte(serviceGuyUsage.periodStart, periodStart)
          ))
          .limit(1);
      }

      const lookupsUsed = usage?.lookupCount || 0;
      const isUnlimited = limits.monthlyLookups === -1;
      const lookupsRemaining = isUnlimited 
        ? "unlimited" 
        : Math.max(0, limits.monthlyLookups - lookupsUsed);

      const periodEnd = new Date(periodStart);
      periodEnd.setMonth(periodEnd.getMonth() + 1);

      res.json({
        success: true,
        usage: {
          tier,
          lookupsUsed,
          lookupsRemaining,
          monthlyLimit: isUnlimited ? "unlimited" : limits.monthlyLookups,
          periodStart: periodStart.toISOString(),
          periodEnd: periodEnd.toISOString(),
          lastLookupAt: usage?.lastLookupAt?.toISOString() || null,
        },
        tierBenefits: {
          free: { lookups: 2, features: ["Basic error info", "Possible causes"] },
          starter: { lookups: 50, features: ["Parts information", "Repair time estimates", "All free features"] },
          pro: { lookups: "unlimited", features: ["Full repair procedures", "Quick fix tips", "Test mode entry", "Video tutorials", "All starter features"] },
          enterprise: { lookups: "unlimited", features: ["API access", "Bulk exports", "Priority support", "All pro features"] },
        },
        requireAuth: !!userId,
        "data-testid": "usage-stats",
      });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Usage stats error:", error);
      res.status(500).json({ 
        success: false,
        error: "Failed to fetch usage stats",
        "data-testid": "usage-error",
      });
    }
  });

  router.post("/service-guy/report", rateLimitMiddleware(10, 60000, "serviceguycore-4"), requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      
      if (!userId) {
        return res.status(401).json({ 
          success: false,
          error: "Authentication required",
          "data-testid": "report-unauthorized",
        });
      }

      const validation = insertDiagnosticIssueReportSchema.safeParse({
        ...req.body,
        userId,
      });

      if (!validation.success) {
        return res.status(400).json({ 
          success: false,
          error: "Invalid report data",
          details: validation.error.errors,
          "data-testid": "report-validation-error",
        });
      }

      const { codeReference, manufacturer, issueType, description, suggestedCorrection, diagnosticCodeId } = validation.data;

      if (diagnosticCodeId) {
        const [existingCode] = await db
          .select({ id: diagnosticCodes.id })
          .from(diagnosticCodes)
          .where(eq(diagnosticCodes.id, diagnosticCodeId))
          .limit(1);

        if (!existingCode) {
          return res.status(400).json({ 
            success: false,
            error: "Invalid diagnostic code ID",
            "data-testid": "report-invalid-code",
          });
        }
      }

      const [report] = await db.insert(diagnosticIssueReports).values({
        userId,
        diagnosticCodeId: diagnosticCodeId || null,
        codeReference,
        manufacturer,
        issueType,
        description,
        suggestedCorrection: suggestedCorrection || null,
        status: "pending",
      }).returning();


      res.status(201).json({
        success: true,
        report: {
          id: report.id,
          codeReference: report.codeReference,
          manufacturer: report.manufacturer,
          issueType: report.issueType,
          status: report.status,
          createdAt: report.createdAt,
        },
        message: "Thank you for your report. Our team will review it shortly.",
        "data-testid": "report-success",
      });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Report submission error:", error);
      res.status(500).json({ 
        success: false,
        error: "Failed to submit report",
        "data-testid": "report-error",
      });
    }
  });

  router.get("/service-techs/nearby", requireAuth, tierGateRequireTier('enterprise'), async (req, res) => {
    try {
      const { lat, lng, type = "appliance_repair", radius = "25000" } = req.query;

      if (!lat || !lng) {
        return res.status(400).json({ 
          success: false,
          error: "Latitude and longitude are required",
          "data-testid": "service-tech-error-coords"
        });
      }

      const latitude = parseFloat(lat as string);
      const longitude = parseFloat(lng as string);
      const searchRadius = parseInt(radius as string) || 25000;

      if (isNaN(latitude) || isNaN(longitude)) {
        return res.status(400).json({ 
          success: false,
          error: "Invalid coordinates",
          "data-testid": "service-tech-error-invalid-coords"
        });
      }

      const apiKey = process.env.GOOGLE_MAPS_API_KEY;
      if (!apiKey) {
        return res.status(503).json({ 
          success: false,
          error: "Location service unavailable",
          "data-testid": "service-tech-error-no-api"
        });
      }

      const keyword = type === "appliance_repair" 
        ? "appliance repair laundromat washer dryer commercial laundry equipment" 
        : String(type);

      const placesUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${latitude},${longitude}&radius=${searchRadius}&keyword=${encodeURIComponent(keyword)}&key=${apiKey}`;

      const response = await fetch(placesUrl);
      const data = await response.json();

      if (data.status === "ZERO_RESULTS") {
        return res.json({ 
          success: true,
          results: [],
          message: "No appliance repair services found nearby",
          "data-testid": "service-tech-no-results"
        });
      }

      if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
        console.error("[SERVICE-TECH] Google Places API error:", data.status, data.error_message);
        return res.status(500).json({ 
          success: false,
          error: "Failed to search for service technicians",
          "data-testid": "service-tech-api-error"
        });
      }

      const results = (data.results || []).slice(0, 15).map((place: any) => ({
        id: place.place_id,
        name: place.name,
        address: place.vicinity || place.formatted_address,
        rating: place.rating,
        reviewCount: place.user_ratings_total,
        openNow: place.opening_hours?.open_now,
        placeId: place.place_id,
        types: place.types,
        distance: calculateDistance(
          latitude, 
          longitude, 
          place.geometry.location.lat, 
          place.geometry.location.lng
        )
      }));

      results.sort((a: any, b: any) => {
        if (a.rating !== b.rating) {
          return (b.rating || 0) - (a.rating || 0);
        }
        return parseFloat(a.distance) - parseFloat(b.distance);
      });

      res.json({ 
        success: true,
        results,
        coordinates: { lat: latitude, lng: longitude },
        "data-testid": "service-tech-results"
      });
    } catch (error: unknown) {
      console.error("[SERVICE-TECH] Nearby search error:", error);
      res.status(500).json({ 
        success: false,
        error: "Failed to search for technicians",
        "data-testid": "service-tech-error"
      });
    }
  });

  router.get("/service-techs/search", requireAuth, tierGateRequireTier('enterprise'), async (req, res) => {
    try {
      const { address, type = "appliance_repair", radius = "25000" } = req.query;

      if (!address) {
        return res.status(400).json({ 
          success: false,
          error: "Address or ZIP code is required",
          "data-testid": "service-tech-error-no-address"
        });
      }

      const apiKey = process.env.GOOGLE_MAPS_API_KEY;
      if (!apiKey) {
        return res.status(503).json({ 
          success: false,
          error: "Location service unavailable",
          "data-testid": "service-tech-error-no-api"
        });
      }

      const geocodeUrl = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(String(address))}&key=${apiKey}`;
      const geocodeResponse = await fetch(geocodeUrl);
      const geocodeData = await geocodeResponse.json();

      if (geocodeData.status !== "OK" || !geocodeData.results?.[0]) {
        return res.status(400).json({ 
          success: false,
          error: "Could not find location. Please check your address or ZIP code.",
          "data-testid": "service-tech-geocode-error"
        });
      }

      const location = geocodeData.results[0].geometry.location;
      const { lat, lng } = location;
      const searchRadius = parseInt(radius as string) || 25000;

      const keyword = type === "appliance_repair" 
        ? "appliance repair laundromat washer dryer commercial laundry equipment" 
        : String(type);

      const placesUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=${searchRadius}&keyword=${encodeURIComponent(keyword)}&key=${apiKey}`;

      const response = await fetch(placesUrl);
      const data = await response.json();

      if (data.status === "ZERO_RESULTS") {
        return res.json({ 
          success: true,
          results: [],
          coordinates: { lat, lng },
          message: "No appliance repair services found in this area",
          "data-testid": "service-tech-no-results"
        });
      }

      if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
        console.error("[SERVICE-TECH] Google Places API error:", data.status, data.error_message);
        return res.status(500).json({ 
          success: false,
          error: "Failed to search for service technicians",
          "data-testid": "service-tech-api-error"
        });
      }

      const results = (data.results || []).slice(0, 15).map((place: any) => ({
        id: place.place_id,
        name: place.name,
        address: place.vicinity || place.formatted_address,
        rating: place.rating,
        reviewCount: place.user_ratings_total,
        openNow: place.opening_hours?.open_now,
        placeId: place.place_id,
        types: place.types,
        distance: calculateDistance(lat, lng, place.geometry.location.lat, place.geometry.location.lng)
      }));

      results.sort((a: any, b: any) => {
        if (a.rating !== b.rating) {
          return (b.rating || 0) - (a.rating || 0);
        }
        return parseFloat(a.distance) - parseFloat(b.distance);
      });

      res.json({ 
        success: true,
        results,
        coordinates: { lat, lng },
        formattedAddress: geocodeData.results[0].formatted_address,
        "data-testid": "service-tech-results"
      });
    } catch (error: unknown) {
      console.error("[SERVICE-TECH] Address search error:", error);
      res.status(500).json({ 
        success: false,
        error: "Failed to search for technicians",
        "data-testid": "service-tech-error"
      });
    }
  });

  router.get("/service-techs/details/:placeId", requireAuth, tierGateRequireTier('enterprise'), async (req, res) => {
    try {
      const { placeId } = req.params;

      const apiKey = process.env.GOOGLE_MAPS_API_KEY;
      if (!apiKey) {
        return res.status(503).json({ 
          success: false,
          error: "Service unavailable",
          "data-testid": "service-tech-error-no-api"
        });
      }

      const detailsUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=name,formatted_address,formatted_phone_number,website,opening_hours,rating,user_ratings_total,reviews,types&key=${apiKey}`;

      const response = await fetch(detailsUrl);
      const data = await response.json();

      if (data.status !== "OK") {
        return res.status(404).json({ 
          success: false,
          error: "Service technician not found",
          "data-testid": "service-tech-not-found"
        });
      }

      const place = data.result;
      res.json({ 
        success: true,
        tech: {
          id: placeId,
          name: place.name,
          address: place.formatted_address,
          phone: place.formatted_phone_number,
          website: place.website,
          rating: place.rating,
          reviewCount: place.user_ratings_total,
          hours: place.opening_hours?.weekday_text,
          openNow: place.opening_hours?.open_now,
          reviews: place.reviews?.slice(0, 3).map((r: any) => ({
            author: r.author_name,
            rating: r.rating,
            text: r.text,
            time: r.relative_time_description
          })),
          types: place.types
        },
        "data-testid": "service-tech-details"
      });
    } catch (error: unknown) {
      console.error("[SERVICE-TECH] Details error:", error);
      res.status(500).json({ 
        success: false,
        error: "Failed to get technician details",
        "data-testid": "service-tech-error"
      });
    }
  });

  router.post("/service-guy/fix-outcome", rateLimitMiddleware(10, 60000, "serviceguycore-5"), async (req, res) => {
    try {
      const ip = req.ip || req.socket.remoteAddress || "unknown";
      const userId = getUserId(req);
      const sessionId = req.sessionID || null;

      const { 
        diagnosticCodeId, 
        errorCode, 
        manufacturer, 
        machineType,
        outcome, 
        timeSpent, 
        additionalSteps, 
        actualPartsUsed,
        notes 
      } = req.body;

      if (!diagnosticCodeId || !errorCode || !manufacturer || !outcome) {
        return res.status(400).json({
          success: false,
          error: "Missing required fields: diagnosticCodeId, errorCode, manufacturer, outcome",
          "data-testid": "fix-outcome-validation-error"
        });
      }

      const validOutcomes = ["fixed", "partially_fixed", "not_fixed", "wrong_diagnosis"];
      if (!validOutcomes.includes(outcome)) {
        return res.status(400).json({
          success: false,
          error: "Invalid outcome. Must be one of: fixed, partially_fixed, not_fixed, wrong_diagnosis",
          "data-testid": "fix-outcome-invalid-outcome"
        });
      }

      const [feedback] = await db.insert(fixOutcomeFeedback).values({
        diagnosticCodeId,
        userId,
        sessionId,
        ipAddress: ip,
        outcome,
        additionalSteps: additionalSteps || null,
        actualPartsUsed: actualPartsUsed || null,
        timeSpent: timeSpent || null,
        notes: notes || null,
        manufacturer,
        errorCode,
        machineType: machineType || null,
      }).returning();

      const stats = await db
        .select({
          total: sql<number>`COUNT(*)::int`,
          fixed: sql<number>`SUM(CASE WHEN outcome = 'fixed' THEN 1 ELSE 0 END)::int`,
          partiallyFixed: sql<number>`SUM(CASE WHEN outcome = 'partially_fixed' THEN 1 ELSE 0 END)::int`,
        })
        .from(fixOutcomeFeedback)
        .where(eq(fixOutcomeFeedback.diagnosticCodeId, diagnosticCodeId));

      if (stats[0] && stats[0].total > 0) {
        const successRate = Math.round(
          ((stats[0].fixed || 0) + (stats[0].partiallyFixed || 0) * 0.5) / stats[0].total * 100
        );
        
        await db
          .update(diagnosticCodes)
          .set({ fixSuccessRate: successRate })
          .where(eq(diagnosticCodes.id, diagnosticCodeId));
      }


      res.status(201).json({
        success: true,
        feedback: {
          id: feedback.id,
          outcome: feedback.outcome,
          createdAt: feedback.createdAt
        },
        message: "Thank you for your feedback! This helps improve success rates for everyone.",
        "data-testid": "fix-outcome-success"
      });
    } catch (error: unknown) {
      console.error("[FIX-OUTCOME] Submission error:", error);
      res.status(500).json({
        success: false,
        error: "Failed to submit feedback",
        "data-testid": "fix-outcome-error"
      });
    }
  });

  router.get("/service-guy/fix-outcomes/:diagnosticCodeId", async (req, res) => {
    try {
      const { diagnosticCodeId } = req.params;

      const stats = await db
        .select({
          total: sql<number>`COUNT(*)::int`,
          fixed: sql<number>`SUM(CASE WHEN outcome = 'fixed' THEN 1 ELSE 0 END)::int`,
          partiallyFixed: sql<number>`SUM(CASE WHEN outcome = 'partially_fixed' THEN 1 ELSE 0 END)::int`,
          notFixed: sql<number>`SUM(CASE WHEN outcome = 'not_fixed' THEN 1 ELSE 0 END)::int`,
          wrongDiagnosis: sql<number>`SUM(CASE WHEN outcome = 'wrong_diagnosis' THEN 1 ELSE 0 END)::int`,
          avgTimeMinutes: sql<number>`AVG(time_spent_minutes)::int`,
        })
        .from(fixOutcomeFeedback)
        .where(eq(fixOutcomeFeedback.diagnosticCodeId, diagnosticCodeId));

      const result = stats[0] || { total: 0, fixed: 0, partiallyFixed: 0, notFixed: 0, wrongDiagnosis: 0, avgTimeMinutes: null };
      
      const successRate = result.total > 0 
        ? Math.round(((result.fixed || 0) + (result.partiallyFixed || 0) * 0.5) / result.total * 100)
        : null;

      res.json({
        success: true,
        stats: {
          ...result,
          successRate,
        },
        "data-testid": "fix-outcomes-stats"
      });
    } catch (error: unknown) {
      console.error("[FIX-OUTCOME] Stats error:", error);
      res.status(500).json({
        success: false,
        error: "Failed to fetch outcome stats",
        "data-testid": "fix-outcomes-error"
      });
    }
  });

  // Cost-leak fix: was optionalAuth with cookie/IP quota that anyone could
  // bypass by clearing cookies / rotating IPs, draining Grok search credits.
  // Now requires a real account; signup is free, daily Grok cap stays.
  router.post("/service-guy/smart-diagnose", rateLimitMiddleware(10, 60000, "serviceguycore-6"), requireAuth, async (req, res) => {
    try {
      const bodySchema = z.object({ query: z.string().max(2000).optional(), manufacturer: z.string().max(200).optional(), errorCode: z.string().max(100).optional(), machineType: z.string().max(200).optional() });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ success: false, error: parsed.error.issues[0]?.message || "Invalid request" });
      const { query, manufacturer, errorCode, machineType } = parsed.data;
      
      if (!query && !errorCode) {
        return res.status(400).json({
          success: false,
          error: "Query or error code required",
        });
      }

      const redisCacheKey = `sg:diagnose:${manufacturer || ''}_${errorCode || ''}_${machineType || ''}_${query || ''}`.toLowerCase().trim();
      
      const cached = await cacheGet<{ knowledge: any }>(redisCacheKey);
      if (cached && cached.knowledge) {
        // Cache hits are free — they don't burn the user's monthly lookup quota.
        return res.json({
          success: true,
          source: "cache",
          knowledge: cached.knowledge,
          cached: true,
          message: "Retrieved from cache",
          copyright: "\u00A9 2026 WashBizHub \u2014 Proprietary Error Code Database",
        });
      }

      // Cache miss — this is a billable lookup. Enforce the monthly quota that
      // the UI's QuotaDisplay already advertises. Previously `lookupCount` was
      // never incremented, so the UI counter sat at 0 forever and the upgrade
      // button never appeared; the only real cap users hit was the daily Grok
      // limit (returned as a 200 with `success:false` that the frontend never
      // recognized as a quota event).
      {
        const userId = getUserId(req);
        const sessionId = req.sessionID || null;
        const ip = req.ip || req.socket.remoteAddress || "unknown";
        let tier = "free";
        if (userId) {
          const u = await storage.getUser(userId);
          if (u?.subscriptionTier) tier = u.subscriptionTier;
        }
        const limits = TIER_LIMITS[tier as keyof typeof TIER_LIMITS] || TIER_LIMITS.free;
        if (limits.monthlyLookups !== -1) {
          const periodStart = new Date();
          periodStart.setDate(1);
          periodStart.setHours(0, 0, 0, 0);
          const filter = userId
            ? and(eq(serviceGuyUsage.userId, userId), gte(serviceGuyUsage.periodStart, periodStart))
            : sessionId
              ? and(eq(serviceGuyUsage.sessionId, sessionId), gte(serviceGuyUsage.periodStart, periodStart))
              : and(eq(serviceGuyUsage.ipAddress, ip), gte(serviceGuyUsage.periodStart, periodStart));
          const [existing] = await db.select().from(serviceGuyUsage).where(filter).limit(1);
          let allowed = false;
          try {
            if (existing) {
              // Atomic CAS: only increment if still under the cap. Concurrent
              // cache-miss requests racing on the same row will see exactly one
              // UPDATE per remaining slot — the rest get 0 rows back and 429.
              const incremented = await db.update(serviceGuyUsage)
                .set({ lookupCount: sql`${serviceGuyUsage.lookupCount} + 1`, lastLookupAt: new Date() })
                .where(and(
                  eq(serviceGuyUsage.id, existing.id),
                  sql`${serviceGuyUsage.lookupCount} < ${limits.monthlyLookups}`,
                ))
                .returning({ id: serviceGuyUsage.id });
              allowed = incremented.length > 0;
            } else {
              // First lookup of the period — small race window on the insert
              // is acceptable; once the row exists, the CAS path takes over.
              await db.insert(serviceGuyUsage).values({
                userId: userId || null,
                sessionId: userId ? null : sessionId,
                ipAddress: ip,
                lookupCount: 1,
                lastLookupAt: new Date(),
                periodStart,
              });
              allowed = true;
            }
          } catch (incErr) {
            console.error("[SERVICE-GUY] lookup increment failed:", incErr);
            // Fail open on infra errors — don't block users on a transient DB hiccup.
            allowed = true;
          }
          if (!allowed) {
            return res.status(429).json({
              success: false,
              error: "Service Guy AI monthly limit reached",
              message: `Free accounts get ${limits.monthlyLookups} lookups per month. Upgrade to Pro for unlimited diagnoses.`,
              upgradeUrl: "/pricing?utm_source=service_guy_quota",
              upgradeRequired: true,
              tier,
              limit: limits.monthlyLookups,
            });
          }
        }
      }

      const localResult = await searchKnowledgeBase(query, manufacturer, errorCode, machineType);
      if (localResult.success && localResult.knowledge) {
        await cacheSet(redisCacheKey, { knowledge: localResult.knowledge }, DIAGNOSE_CACHE_TTL_SECS);
        
        return res.json({
          success: true,
          source: "database",
          knowledge: localResult.knowledge,
          cached: false,
          message: "Found in knowledge base",
          copyright: "\u00A9 2026 WashBizHub \u2014 Proprietary Error Code Database",
        });
      }

      if (errorCode) {
        const existingCodes = await db
          .select()
          .from(diagnosticCodes)
          .where(
            and(
              ilike(diagnosticCodes.code, `%${errorCode}%`),
              manufacturer ? ilike(diagnosticCodes.manufacturer, `%${manufacturer}%`) : undefined
            )
          )
          .limit(3);

        if (existingCodes.length > 0) {
          const code = existingCodes[0];
          const knowledge = {
            title: code.title,
            manufacturer: code.manufacturer,
            errorCode: code.code,
            machineType: code.machineType,
            description: code.description,
            possibleCauses: code.possibleCauses || [],
            troubleshootingSteps: code.troubleshootingSteps || [],
            partsWithPricing: code.partsWithPricing || [],
            quickFix: code.quickFix,
            estimatedRepairTime: code.estimatedRepairTime,
            skillLevel: code.skillLevel || "intermediate",
            proTips: code.repairTechniques || [],
            confidence: code.fixSuccessRate || 75,
          };
          
          await cacheSet(redisCacheKey, { knowledge }, DIAGNOSE_CACHE_TTL_SECS);
          
          return res.json({
            success: true,
            source: "diagnostic_codes",
            knowledge,
            cached: false,
            message: "Found in diagnostic database",
            copyright: "\u00A9 2026 WashBizHub \u2014 Proprietary Error Code Database",
          });
        }
      }

      const userId = getUserId(req);
      const userTier = req.user?.subscriptionTier || "free";
      
      const grokRedisKey = `sg:grok_limit:${userId || 'anon'}:${new Date().toISOString().slice(0, 10)}`;
      const grokCallsToday = (await cacheGet<number>(grokRedisKey)) || 0;
      
      const grokLimits: Record<string, number> = {
        free: 1,
        starter: 5,
        pro: 20,
        enterprise: 100,
      };
      
      const limit = grokLimits[userTier] || 1;
      
      if (grokCallsToday >= limit) {
        return res.json({
          success: false,
          source: "rate_limited",
          knowledge: null,
          message: `Daily AI search limit reached (${limit}/day for ${userTier}). Upgrade for more searches.`,
          upgradeRequired: true,
        });
      }

      const grokResult = await smartDiagnose(query, manufacturer, errorCode, machineType);
      
      await cacheIncr(grokRedisKey, 86400);
      
      if (grokResult.success && grokResult.knowledge) {
        await cacheSet(redisCacheKey, { knowledge: grokResult.knowledge }, DIAGNOSE_CACHE_TTL_SECS);
        
        return res.json({
          success: true,
          source: "grok_search",
          knowledge: grokResult.knowledge,
          cached: false,
          learned: true,
          message: "Found via AI search - stored for future use",
          copyright: "\u00A9 2026 WashBizHub \u2014 Proprietary Error Code Database",
        });
      }

      return res.json({
        success: false,
        source: "not_found",
        knowledge: null,
        message: "No information found. Try different search terms or manufacturer.",
      });
    } catch (error: unknown) {
      console.error("[SMART-DIAGNOSE] Error:", error);
      res.status(500).json({
        success: false,
        error: "Search failed",
        message: getErrorMessage(error),
      });
    }
  });

  router.post("/service-guy/contribute", rateLimitMiddleware(10, 60000, "serviceguycore-7"), requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      
      if (!userId) {
        return res.status(401).json({ success: false, error: "Authentication required" });
      }

      const bodySchema = z.object({ manufacturer: z.string().min(1).max(200), errorCode: z.string().max(100).optional(), machineType: z.string().max(200).optional(), problemDescription: z.string().min(1).max(5000), solution: z.string().min(1).max(5000), partsUsed: z.any().optional(), timeSpentMinutes: z.number().int().min(0).optional(), difficultyLevel: z.string().max(50).optional() });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ success: false, error: parsed.error.issues[0]?.message || "Manufacturer, problem description, and solution are required" });
      const { manufacturer, errorCode, machineType, problemDescription, solution, partsUsed, timeSpentMinutes, difficultyLevel } = parsed.data;

      const [contribution] = await db
        .insert(techContributions)
        .values({
          userId,
          manufacturer,
          errorCode: errorCode || null,
          machineType: machineType || null,
          content: JSON.stringify({ problemDescription, solution, partsUsed }),
          helpfulness: 0,
          status: "pending",
        })
        .returning();


      res.status(201).json({
        success: true,
        contribution: {
          id: contribution.id,
          status: "pending",
        },
        message: "Thank you! Your contribution is under review and will help other technicians.",
      });
    } catch (error: unknown) {
      console.error("[CONTRIBUTE] Error:", error);
      res.status(500).json({
        success: false,
        error: "Failed to submit contribution",
      });
    }
  });

  router.get("/service-guy/knowledge-stats", async (req, res) => {
    try {
      const [codeCount] = await db
        .select({ count: sql<number>`COUNT(*)::int` })
        .from(diagnosticCodes);

      const [manufacturerCount] = await db
        .select({ count: sql<number>`COUNT(DISTINCT manufacturer)::int` })
        .from(diagnosticCodes);

      let chunkCountVal = 0;
      let contributionCountVal = 0;
      try {
        const chunkResult = await db.execute(sql`SELECT COUNT(*)::int as count FROM knowledge_chunks`);
        chunkCountVal = (chunkResult as any)?.rows?.[0]?.count ?? 0;
      } catch (err) { console.warn("[KNOWLEDGE-STATS] knowledge_chunks table not available:", (err as Error).message); }
      try {
        const contribResult = await db.execute(sql`SELECT COUNT(*)::int as count FROM tech_contributions WHERE status = 'approved'`);
        contributionCountVal = (contribResult as any)?.rows?.[0]?.count ?? 0;
      } catch (err) { console.warn("[KNOWLEDGE-STATS] tech_contributions table not available:", (err as Error).message); }

      res.json({
        success: true,
        stats: {
          diagnosticCodes: codeCount?.count || 0,
          knowledgeChunks: chunkCountVal,
          techContributions: contributionCountVal,
          manufacturers: manufacturerCount?.count || 0,
          cacheEngine: "redis",
        },
      });
    } catch (error: unknown) {
      console.error("[KNOWLEDGE-STATS] Error:", error);
      res.status(500).json({ success: false, error: "Failed to fetch stats" });
    }
  });

  router.get("/service-guy/jobs", requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      
      if (!userId) {
        return res.status(401).json({ 
          success: false,
          error: "Authentication required",
        });
      }

      const status = req.query.status as string | undefined;
      
      let query = db.select().from(serviceJobs).where(eq(serviceJobs.userId, userId));
      
      if (status && status !== 'all') {
        query = db.select().from(serviceJobs).where(
          and(eq(serviceJobs.userId, userId), eq(serviceJobs.status, status))
        );
      }
      
      const jobs = await query.orderBy(desc(serviceJobs.createdAt));

      res.json({
        success: true,
        jobs,
        count: jobs.length,
      });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Jobs list error:", error);
      res.status(500).json({ 
        success: false,
        error: "Failed to fetch jobs",
      });
    }
  });

  router.post("/service-guy/jobs", rateLimitMiddleware(10, 60000, "serviceguycore-8"), requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      
      if (!userId) {
        return res.status(401).json({ 
          success: false,
          error: "Authentication required",
        });
      }

      const validation = insertServiceJobSchema.safeParse({
        ...req.body,
        userId,
      });

      if (!validation.success) {
        return res.status(400).json({ 
          success: false,
          error: "Invalid job data",
          details: validation.error.errors,
        });
      }

      const [job] = await db.insert(serviceJobs).values({
        ...validation.data,
        userId,
        status: "in_progress",
      }).returning();


      res.status(201).json({
        success: true,
        job,
        message: "Job created successfully",
      });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Job creation error:", error);
      res.status(500).json({ 
        success: false,
        error: "Failed to create job",
      });
    }
  });

  router.get("/service-guy/jobs/:id", requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      const jobId = req.params.id;
      
      if (!userId) {
        return res.status(401).json({ 
          success: false,
          error: "Authentication required",
        });
      }

      const [job] = await db.select().from(serviceJobs)
        .where(and(eq(serviceJobs.id, jobId), eq(serviceJobs.userId, userId)))
        .limit(1);

      if (!job) {
        return res.status(404).json({ 
          success: false,
          error: "Job not found",
        });
      }

      res.json({
        success: true,
        job,
      });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Job details error:", error);
      res.status(500).json({ 
        success: false,
        error: "Failed to fetch job details",
      });
    }
  });

  router.patch("/service-guy/jobs/:id", rateLimitMiddleware(20, 60000, "serviceguycore-9"), requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      const jobId = req.params.id;
      
      if (!userId) {
        return res.status(401).json({ 
          success: false,
          error: "Authentication required",
        });
      }

      const [existingJob] = await db.select().from(serviceJobs)
        .where(and(eq(serviceJobs.id, jobId), eq(serviceJobs.userId, userId)))
        .limit(1);

      if (!existingJob) {
        return res.status(404).json({ 
          success: false,
          error: "Job not found",
        });
      }

      const updateData: any = {
        ...req.body,
        updatedAt: new Date(),
      };

      if (req.body.status === 'completed' && existingJob.status !== 'completed') {
        updateData.completedAt = new Date();
      }

      const [updatedJob] = await db.update(serviceJobs)
        .set(updateData)
        .where(eq(serviceJobs.id, jobId))
        .returning();


      res.json({
        success: true,
        job: updatedJob,
        message: "Job updated successfully",
      });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Job update error:", error);
      res.status(500).json({ 
        success: false,
        error: "Failed to update job",
      });
    }
  });

  router.delete("/service-guy/jobs/:id", rateLimitMiddleware(20, 60000, "serviceguycore-10"), requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      const jobId = req.params.id;
      
      if (!userId) {
        return res.status(401).json({ 
          success: false,
          error: "Authentication required",
        });
      }

      const [existingJob] = await db.select().from(serviceJobs)
        .where(and(eq(serviceJobs.id, jobId), eq(serviceJobs.userId, userId)))
        .limit(1);

      if (!existingJob) {
        return res.status(404).json({ 
          success: false,
          error: "Job not found",
        });
      }

      await db.delete(serviceJobs).where(eq(serviceJobs.id, jobId));


      res.json({
        success: true,
        message: "Job deleted successfully",
      });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Job delete error:", error);
      res.status(500).json({ 
        success: false,
        error: "Failed to delete job",
      });
    }
  });

  router.post("/service-guy/parts-crossref", rateLimitMiddleware(10, 60000, "serviceguycore-11"), requireAuth, async (req, res) => {
    try {
      const bodySchema = z.object({ partNumber: z.string().min(1).max(200), manufacturer: z.string().max(200).optional(), partType: z.string().max(200).optional() });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "partNumber is required" });
      const { partNumber, manufacturer, partType } = parsed.data;

      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

      const prompt = `You are a commercial laundry equipment parts expert. Given the following part information, find 2-3 compatible alternative replacement parts.

ORIGINAL PART:
- Part Number: ${partNumber}
- Manufacturer: ${manufacturer || "Unknown"}
- Part Type: ${partType || "Unknown"}

For each alternative, provide:
1. partNumber — the alternative part number
2. manufacturer — who makes it
3. compatibilityConfidence — a percentage (0-100) of how confident you are this is a compatible replacement
4. approximatePrice — an estimated price range string like "$25-$40"
5. notes — any important compatibility notes, fitment differences, or installation considerations

Also determine if the original part has been discontinued.

IMPORTANT: Only suggest REAL, plausible part numbers from known commercial laundry equipment manufacturers (Dexter, Speed Queen, Continental Girbau, Maytag, Whirlpool, LG, Electrolux, Wascomat, Huebsch, IPSO, UniMac, ADC, Alliance Laundry). If you are not confident about exact part numbers, use the manufacturer's naming convention to suggest plausible alternatives.

Respond ONLY with valid JSON in this exact format (no markdown, no code fences):
{
  "originalPart": {
    "partNumber": "${partNumber}",
    "manufacturer": "${manufacturer || "Unknown"}",
    "partType": "${partType || "Unknown"}",
    "discontinued": false
  },
  "alternatives": [
    {
      "partNumber": "EXAMPLE-123",
      "manufacturer": "Brand",
      "compatibilityConfidence": 85,
      "approximatePrice": "$30-$50",
      "notes": "Direct replacement, same dimensions"
    }
  ]
}`;

      const result = await model.generateContent(prompt);
      const text = result.response.text().trim();

      const jsonMatch = text.replace(/```json\s*/g, "").replace(/```\s*/g, "");
      const aiResult = JSON.parse(jsonMatch);

      res.json(aiResult);
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Parts cross-reference error:", error);
      console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to find alternative parts" });
    }
  });

  router.post("/service-guy/repair-tickets", rateLimitMiddleware(10, 60000, "serviceguycore-12"), requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ success: false, error: "Authentication required" });
      }

      const bodySchema = z.object({ machineId: z.string().max(200).optional(), diagnosticCodeId: z.string().max(200).optional(), title: z.string().min(1).max(500), description: z.string().min(1).max(5000), priority: z.string().max(50).optional(), symptoms: z.array(z.string()).optional(), machineInfo: z.any().optional() });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ success: false, error: parsed.error.issues[0]?.message || "Title and description are required" });
      const { machineId, diagnosticCodeId, title, description, priority, symptoms, machineInfo } = parsed.data;

      const ticketNumber = `RT-${Date.now().toString(36).toUpperCase()}`;
      
      const [newTicket] = await db.insert(repairTickets).values({
        ticketNumber,
        machineId: machineId || null,
        laundromatId: machineInfo?.laundromatId || null,
        title,
        description,
        priority: priority || 'medium',
        diagnosticCode: diagnosticCodeId || null,
        symptoms: symptoms || [],
        status: 'open',
        reportedBy: userId,
        reportedAt: new Date(),
      }).returning();


      res.json({ success: true, ticket: newTicket, message: "Repair ticket created successfully" });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Repair ticket creation error:", error);
      res.status(500).json({ success: false, error: "Failed to create repair ticket" });
    }
  });

  router.get("/service-guy/repair-tickets", requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ success: false, error: "Authentication required" });
      }

      const status = req.query.status as string;
      let query = db.select().from(repairTickets).where(eq(repairTickets.reportedBy, userId));
      
      if (status && status !== 'all') {
        query = db.select().from(repairTickets).where(and(eq(repairTickets.reportedBy, userId), eq(repairTickets.status, status)));
      }

      const tickets = await query.orderBy(desc(repairTickets.createdAt));
      res.json({ success: true, tickets, count: tickets.length });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Repair tickets fetch error:", error);
      res.status(500).json({ success: false, error: "Failed to fetch repair tickets" });
    }
  });

  router.patch("/service-guy/repair-tickets/:id", rateLimitMiddleware(20, 60000, "serviceguycore-13"), requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      const ticketId = req.params.id;
      
      if (!userId) {
        return res.status(401).json({ success: false, error: "Authentication required" });
      }

      const [existingTicket] = await db.select().from(repairTickets)
        .where(and(eq(repairTickets.id, ticketId), eq(repairTickets.reportedBy, userId)))
        .limit(1);

      if (!existingTicket) {
        return res.status(404).json({ success: false, error: "Ticket not found" });
      }

      const updateData: any = { ...req.body, updatedAt: new Date() };
      
      if (req.body.status === 'completed' && existingTicket.status !== 'completed') {
        const now = new Date();
        updateData.completedAt = now;
        const createdTime = new Date(existingTicket.createdAt).getTime();
        updateData.timeToFixMinutes = Math.round((now.getTime() - createdTime) / 60000);
      }
      if (req.body.status === 'in_progress' && !existingTicket.startedAt) {
        updateData.startedAt = new Date();
      }

      const [updatedTicket] = await db.update(repairTickets)
        .set(updateData)
        .where(eq(repairTickets.id, ticketId))
        .returning();

      res.json({ success: true, ticket: updatedTicket, message: "Ticket updated successfully" });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Repair ticket update error:", error);
      res.status(500).json({ success: false, error: "Failed to update repair ticket" });
    }
  });

  router.delete("/service-guy/repair-tickets/:id", rateLimitMiddleware(20, 60000, "serviceguycore-14"), requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      const ticketId = req.params.id;
      
      if (!userId) {
        return res.status(401).json({ success: false, error: "Authentication required" });
      }

      const [existingTicket] = await db.select().from(repairTickets)
        .where(and(eq(repairTickets.id, ticketId), eq(repairTickets.reportedBy, userId)))
        .limit(1);

      if (!existingTicket) {
        return res.status(404).json({ success: false, error: "Ticket not found" });
      }

      await db.delete(repairTickets).where(eq(repairTickets.id, ticketId));
      res.json({ success: true, message: "Ticket deleted successfully" });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Repair ticket delete error:", error);
      res.status(500).json({ success: false, error: "Failed to delete repair ticket" });
    }
  });

  router.get("/service-guy/maintenance-plans", requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ success: false, error: "Authentication required" });
      }

      const plans = await db.select().from(maintenancePlans)
        .where(eq(maintenancePlans.assignedTo, userId))
        .orderBy(asc(maintenancePlans.nextDueDate));

      res.json({ success: true, plans, count: plans.length });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Maintenance plans fetch error:", error);
      res.status(500).json({ success: false, error: "Failed to fetch maintenance plans" });
    }
  });

  router.post("/service-guy/maintenance-plans", rateLimitMiddleware(10, 60000, "serviceguycore-15"), requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ success: false, error: "Authentication required" });
      }

      const bodySchema = z.object({ machineId: z.string().max(200).optional(), planName: z.string().min(1).max(300), description: z.string().max(5000).optional(), taskType: z.string().max(100).optional(), frequency: z.number().int().min(1), frequencyUnit: z.string().min(1).max(50), checklistItems: z.array(z.any()).optional(), requiredParts: z.array(z.any()).optional(), estimatedDuration: z.number().optional() });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ success: false, error: parsed.error.issues[0]?.message || "Plan name, frequency, and frequency unit are required" });
      const { machineId, planName, description, taskType, frequency, frequencyUnit, checklistItems, requiredParts, estimatedDuration } = parsed.data;

      const nextDueDate = new Date();
      if (frequencyUnit === 'days') {
        nextDueDate.setDate(nextDueDate.getDate() + frequency);
      }

      const [newPlan] = await db.insert(maintenancePlans).values({
        machineId: machineId || null,
        planName,
        description,
        taskType: taskType || 'monthly',
        frequency,
        frequencyUnit,
        checklistItems: checklistItems || [],
        requiredParts: requiredParts || [],
        estimatedDuration,
        assignedTo: userId,
        nextDueDate,
        isActive: true,
      }).returning();

      res.json({ success: true, plan: newPlan, message: "Maintenance plan created successfully" });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Maintenance plan creation error:", error);
      res.status(500).json({ success: false, error: "Failed to create maintenance plan" });
    }
  });

  router.patch("/service-guy/maintenance-plans/:id", rateLimitMiddleware(20, 60000, "serviceguycore-16"), requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      const planId = req.params.id;
      
      if (!userId) {
        return res.status(401).json({ success: false, error: "Authentication required" });
      }

      const [existingPlan] = await db.select().from(maintenancePlans)
        .where(and(eq(maintenancePlans.id, planId), eq(maintenancePlans.assignedTo, userId)))
        .limit(1);

      if (!existingPlan) {
        return res.status(404).json({ success: false, error: "Maintenance plan not found" });
      }

      const updateData: any = { ...req.body, updatedAt: new Date() };

      const [updatedPlan] = await db.update(maintenancePlans)
        .set(updateData)
        .where(eq(maintenancePlans.id, planId))
        .returning();

      res.json({ success: true, plan: updatedPlan, message: "Maintenance plan updated successfully" });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Maintenance plan update error:", error);
      res.status(500).json({ success: false, error: "Failed to update maintenance plan" });
    }
  });

  router.post("/service-guy/maintenance-plans/:id/complete", rateLimitMiddleware(10, 60000, "serviceguycore-17"), requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      const planId = req.params.id;
      
      if (!userId) {
        return res.status(401).json({ success: false, error: "Authentication required" });
      }

      const [existingPlan] = await db.select().from(maintenancePlans)
        .where(and(eq(maintenancePlans.id, planId), eq(maintenancePlans.assignedTo, userId)))
        .limit(1);

      if (!existingPlan) {
        return res.status(404).json({ success: false, error: "Maintenance plan not found" });
      }

      const now = new Date();
      const nextDueDate = new Date();
      if (existingPlan.frequencyUnit === 'days') {
        nextDueDate.setDate(nextDueDate.getDate() + existingPlan.frequency);
      }

      const [updatedPlan] = await db.update(maintenancePlans)
        .set({
          lastCompletedDate: now,
          nextDueDate,
          updatedAt: now,
        })
        .where(eq(maintenancePlans.id, planId))
        .returning();

      res.json({ success: true, plan: updatedPlan, message: "Maintenance completed successfully" });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Maintenance completion error:", error);
      res.status(500).json({ success: false, error: "Failed to complete maintenance" });
    }
  });

  router.delete("/service-guy/maintenance-plans/:id", rateLimitMiddleware(20, 60000, "serviceguycore-18"), requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      const planId = req.params.id;
      
      if (!userId) {
        return res.status(401).json({ success: false, error: "Authentication required" });
      }

      const [existingPlan] = await db.select().from(maintenancePlans)
        .where(and(eq(maintenancePlans.id, planId), eq(maintenancePlans.assignedTo, userId)))
        .limit(1);

      if (!existingPlan) {
        return res.status(404).json({ success: false, error: "Maintenance plan not found" });
      }

      await db.delete(maintenancePlans).where(eq(maintenancePlans.id, planId));
      res.json({ success: true, message: "Maintenance plan deleted successfully" });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Maintenance plan delete error:", error);
      res.status(500).json({ success: false, error: "Failed to delete maintenance plan" });
    }
  });

  router.get("/service-guy/machines", requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ success: false, error: "Authentication required" });
      }

      const userLaundromats = await db.select({ id: laundromats.id }).from(laundromats)
        .where(eq(laundromats.userId, userId));
      
      const laundromatIds = userLaundromats.map(l => l.id);
      
      if (laundromatIds.length === 0) {
        return res.json({ success: true, machines: [], count: 0 });
      }

      const machines = await db.select().from(machineAssets)
        .where(inArray(machineAssets.laundromatId, laundromatIds))
        .orderBy(asc(machineAssets.machineNumber));

      res.json({ success: true, machines, count: machines.length });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Machine registry fetch error:", error);
      res.status(500).json({ success: false, error: "Failed to fetch machines" });
    }
  });

  router.post("/service-guy/machines", rateLimitMiddleware(10, 60000, "serviceguycore-19"), requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ success: false, error: "Authentication required" });
      }

      const bodySchema = z.object({ laundromatId: z.string().max(200).optional(), machineNumber: z.string().min(1).max(100), machineName: z.string().max(200).optional(), machineType: z.string().min(1).max(100), manufacturer: z.string().max(200).optional(), model: z.string().max(200).optional(), serialNumber: z.string().max(200).optional(), capacity: z.string().max(50).optional(), installDate: z.string().max(50).optional(), warrantyExpiration: z.string().max(50).optional(), notes: z.string().max(5000).optional() });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ success: false, error: parsed.error.issues[0]?.message || "Machine number and type are required" });
      const { laundromatId, machineNumber, machineName, machineType, manufacturer, model, serialNumber, capacity, installDate, warrantyExpiration, notes } = parsed.data;

      if (laundromatId) {
        const [existingLaundromat] = await db.select().from(laundromats)
          .where(and(eq(laundromats.id, laundromatId), eq(laundromats.userId, userId)))
          .limit(1);
        
        if (!existingLaundromat) {
          return res.status(403).json({ success: false, error: "Not authorized to add machines to this location" });
        }
      }

      const [newMachine] = await db.insert(machineAssets).values({
        laundromatId: laundromatId || null,
        machineNumber,
        machineName,
        machineType,
        manufacturer,
        model,
        serialNumber,
        capacity,
        installDate: installDate ? new Date(installDate) : null,
        warrantyExpiration: warrantyExpiration ? new Date(warrantyExpiration) : null,
        notes,
        status: 'active',
      }).returning();

      res.json({ success: true, machine: newMachine, message: "Machine registered successfully" });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Machine registration error:", error);
      res.status(500).json({ success: false, error: "Failed to register machine" });
    }
  });

  router.patch("/service-guy/machines/:id", rateLimitMiddleware(20, 60000, "serviceguycore-20"), requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      const machineId = req.params.id;
      
      if (!userId) {
        return res.status(401).json({ success: false, error: "Authentication required" });
      }

      const [existingMachine] = await db.select().from(machineAssets)
        .where(eq(machineAssets.id, machineId))
        .limit(1);

      if (!existingMachine) {
        return res.status(404).json({ success: false, error: "Machine not found" });
      }

      // IDOR fix: orphan machines (laundromatId IS NULL) used to skip the
      // ownership check entirely, letting any authed user PATCH any orphan
      // row. Now we deny — orphans have no provable owner, so no edits.
      if (!existingMachine.laundromatId) {
        return res.status(403).json({ success: false, error: "Not authorized to update this machine" });
      }
      const [laundromat] = await db.select().from(laundromats)
        .where(and(eq(laundromats.id, existingMachine.laundromatId), eq(laundromats.userId, userId)))
        .limit(1);

      if (!laundromat) {
        return res.status(403).json({ success: false, error: "Not authorized to update this machine" });
      }

      const updateData: any = { ...req.body, updatedAt: new Date() };

      const [updatedMachine] = await db.update(machineAssets)
        .set(updateData)
        .where(eq(machineAssets.id, machineId))
        .returning();

      res.json({ success: true, machine: updatedMachine, message: "Machine updated successfully" });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Machine update error:", error);
      res.status(500).json({ success: false, error: "Failed to update machine" });
    }
  });

  router.get("/service-guy/machines/:id/history", requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      const machineId = req.params.id;
      
      if (!userId) {
        return res.status(401).json({ success: false, error: "Authentication required" });
      }

      const tickets = await db.select().from(repairTickets)
        .where(eq(repairTickets.machineId, machineId))
        .orderBy(desc(repairTickets.createdAt));

      res.json({ success: true, history: tickets, count: tickets.length });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Machine history fetch error:", error);
      res.status(500).json({ success: false, error: "Failed to fetch machine history" });
    }
  });

  router.delete("/service-guy/machines/:id", rateLimitMiddleware(20, 60000, "serviceguycore-21"), requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      const machineId = req.params.id;
      
      if (!userId) {
        return res.status(401).json({ success: false, error: "Authentication required" });
      }

      const [existingMachine] = await db.select().from(machineAssets)
        .where(eq(machineAssets.id, machineId))
        .limit(1);

      if (!existingMachine) {
        return res.status(404).json({ success: false, error: "Machine not found" });
      }

      // IDOR fix: same as PATCH above — orphan machines (no laundromatId)
      // have no provable owner, so deny rather than skip the check.
      if (!existingMachine.laundromatId) {
        return res.status(403).json({ success: false, error: "Not authorized to delete this machine" });
      }
      const [laundromat] = await db.select().from(laundromats)
        .where(and(eq(laundromats.id, existingMachine.laundromatId), eq(laundromats.userId, userId)))
        .limit(1);

      if (!laundromat) {
        return res.status(403).json({ success: false, error: "Not authorized to delete this machine" });
      }

      await db.delete(machineAssets).where(eq(machineAssets.id, machineId));
      res.json({ success: true, message: "Machine deleted successfully" });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Machine delete error:", error);
      res.status(500).json({ success: false, error: "Failed to delete machine" });
    }
  });

  router.get("/service-guy/predictive-maintenance", requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ success: false, error: "Authentication required" });
      }

      const userLaundromats = await db.select({ id: laundromats.id }).from(laundromats)
        .where(eq(laundromats.userId, userId));
      
      const laundromatIds = userLaundromats.map(l => l.id);
      
      if (laundromatIds.length === 0) {
        return res.json({ success: true, predictions: [], summary: { total: 0, critical: 0, high: 0, medium: 0, healthy: 0, avgHealthScore: 0 }, equipmentInsights: { replaceCount: 0, repairCount: 0, expandCount: 0, monitorCount: 0 } });
      }

      const machines = await db.select().from(machineAssets)
        .where(inArray(machineAssets.laundromatId, laundromatIds));

      let telemetryMap: Record<string, any> = {};
      try {
        const telemetryRows = await db.select().from(machineTelemetry)
          .where(inArray(machineTelemetry.machineId, machines.map(m => m.id)));
        for (const t of telemetryRows) {
          telemetryMap[t.machineId] = t;
        }
      } catch (err) { console.warn("[PREDICTIVE] Telemetry table not available:", (err as Error).message); }

      const now = new Date();

      const predictions = machines.map(machine => {
        const telemetry = telemetryMap[machine.id];
        const totalCycles = machine.totalCycles || (telemetry?.totalCycles) || 0;
        const lastMaint = machine.lastMaintenanceDate ? new Date(machine.lastMaintenanceDate) : null;
        const daysSinceMaint = lastMaint ? Math.floor((now.getTime() - lastMaint.getTime()) / (1000 * 60 * 60 * 24)) : 999;
        
        let healthScore = telemetry?.healthScore || 100;
        if (!telemetry?.healthScore) {
          if (totalCycles > 5000) healthScore -= 30;
          else if (totalCycles > 3000) healthScore -= 20;
          else if (totalCycles > 1000) healthScore -= 10;
          
          if (daysSinceMaint > 180) healthScore -= 25;
          else if (daysSinceMaint > 90) healthScore -= 15;
          else if (daysSinceMaint > 60) healthScore -= 10;
          
          if (machine.status === 'needs_repair' || machine.status === 'maintenance') healthScore -= 20;
          else if (machine.status === 'out_of_service' || machine.status === 'offline') healthScore -= 40;
          
          healthScore = Math.max(0, Math.min(100, healthScore));
        }

        let predictedDays = 90;
        if (healthScore < 30) predictedDays = 0;
        else if (healthScore < 50) predictedDays = 7;
        else if (healthScore < 65) predictedDays = 14;
        else if (healthScore < 80) predictedDays = 30;

        let urgency = "low";
        if (predictedDays <= 7) urgency = "critical";
        else if (predictedDays <= 14) urgency = "high";
        else if (predictedDays <= 30) urgency = "medium";

        const partsAtRisk: string[] = [];
        if (totalCycles > 5000) partsAtRisk.push("Bearings");
        if (totalCycles > 8000) partsAtRisk.push("Belts");
        if (totalCycles > 10000) partsAtRisk.push("Shock Absorbers");
        if (totalCycles > 15000) partsAtRisk.push("Motor Brushes");
        if (totalCycles > 20000) partsAtRisk.push("Drain Pump");

        const intel = calculateEquipmentIntelligence(machine, totalCycles, daysSinceMaint, healthScore);

        return {
          machineId: machine.id,
          machineName: machine.machineName || machine.machineNumber || "Unknown",
          machineNumber: machine.machineNumber,
          machineType: machine.machineType,
          manufacturer: machine.manufacturer,
          model: machine.model,
          status: machine.status,
          healthScore,
          healthGrade: healthScore >= 80 ? "Good" : healthScore >= 50 ? "Fair" : "Poor",
          predictedDaysUntilMaintenance: predictedDays,
          urgency,
          totalCycles,
          daysSinceLastMaintenance: daysSinceMaint === 999 ? null : daysSinceMaint,
          lastMaintenanceDate: machine.lastMaintenanceDate,
          partsAtRisk,
          recommendedAction: predictedDays <= 7
            ? "Schedule immediate maintenance"
            : predictedDays <= 14
              ? "Plan maintenance this week"
              : predictedDays <= 30
                ? "Schedule within 2 weeks"
                : "Continue monitoring",
          equipmentIntelligence: intel,
          turnsPerDay: telemetry?.turnsPerDay || null,
          utilizationPercent: telemetry?.utilizationPercent || null,
        };
      });

      predictions.sort((a, b) => a.predictedDaysUntilMaintenance - b.predictedDaysUntilMaintenance);

      res.json({
        success: true,
        predictions,
        summary: {
          total: machines.length,
          critical: predictions.filter(p => p.urgency === "critical").length,
          high: predictions.filter(p => p.urgency === "high").length,
          medium: predictions.filter(p => p.urgency === "medium").length,
          healthy: predictions.filter(p => p.urgency === "low").length,
          avgHealthScore: machines.length > 0 ? Math.round(predictions.reduce((s, p) => s + p.healthScore, 0) / machines.length) : 0,
        },
        equipmentInsights: {
          replaceCount: predictions.filter(p => p.equipmentIntelligence.recommendation === "replace").length,
          repairCount: predictions.filter(p => p.equipmentIntelligence.recommendation === "repair").length,
          expandCount: predictions.filter(p => p.equipmentIntelligence.recommendation === "expand").length,
          monitorCount: predictions.filter(p => p.equipmentIntelligence.recommendation === "monitor").length,
        },
      });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Predictive maintenance error:", error);
      res.status(500).json({ success: false, error: "Failed to fetch predictive maintenance data" });
    }
  });

  // Was anonymous + no rate limit. Local math today, but trivially DoS-able
  // and the doctrine is "any AI hop or expensive op needs auth."
  router.post("/service-guy/fix-or-replace", rateLimitMiddleware(20, 60000, "serviceguycore-fix-or-replace"), requireAuth, async (req, res) => {
    try {
      const schema = z.object({
        machineType: z.enum(["washer", "dryer", "stack"]),
        machineAge: z.number().min(0).max(50),
        healthScore: z.number().min(0).max(100),
        repairCost: z.number().min(0),
        replaceCost: z.number().min(0),
        dailyRevenue: z.number().min(0),
        remainingUsefulMonths: z.number().min(0).max(600),
        brand: z.string().max(100).optional(),
        model: z.string().max(100).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ success: false, error: parsed.error.issues[0]?.message || "Invalid input" });

      const { machineType, machineAge, healthScore, repairCost, replaceCost, dailyRevenue, remainingUsefulMonths, brand, model } = parsed.data;

      const avgLifespan: Record<string, number> = { washer: 15, dryer: 18, stack: 14 };
      const expectedLife = avgLifespan[machineType] || 15;
      const ageRatio = machineAge / expectedLife;

      const repairDowntimeDays = healthScore < 40 ? 5 : healthScore < 60 ? 3 : 1;
      const replaceDowntimeDays = machineType === "stack" ? 7 : 5;
      const downtimeLossRepair = repairDowntimeDays * dailyRevenue;
      const downtimeLossReplace = replaceDowntimeDays * dailyRevenue;

      const totalRepairCost = repairCost + downtimeLossRepair;
      const totalReplaceCost = replaceCost + downtimeLossReplace;

      const adjustedLifeMonths = Math.max(1, remainingUsefulMonths * (healthScore / 100));
      const adjustedLifeYears = +(adjustedLifeMonths / 12).toFixed(1);

      const recurringRepairFactor = ageRatio > 0.8 ? 2.5 : ageRatio > 0.6 ? 1.8 : 1.2;
      const projectedAnnualRepair = repairCost * recurringRepairFactor;
      const projectedLifetimeRepair = projectedAnnualRepair * adjustedLifeYears;

      const repairROI = totalRepairCost > 0 ? +((dailyRevenue * 30 * adjustedLifeYears - projectedLifetimeRepair) / totalRepairCost * 100).toFixed(0) : 0;

      const replaceMonthlyRevenue = dailyRevenue * 30 * 1.15;
      const breakEvenMonths = replaceMonthlyRevenue > 0 ? Math.ceil((totalReplaceCost) / replaceMonthlyRevenue) : 999;

      let healthRisk = "Low";
      if (healthScore < 30) healthRisk = "Critical";
      else if (healthScore < 50) healthRisk = "High";
      else if (healthScore < 70) healthRisk = "Moderate";

      const shouldReplace = (
        totalReplaceCost < projectedLifetimeRepair ||
        healthScore < 35 ||
        (ageRatio > 0.85 && healthScore < 55) ||
        breakEvenMonths < adjustedLifeMonths * 0.4
      );

      const recommendation = shouldReplace ? "replace" : "repair";
      const savings = shouldReplace
        ? Math.round(projectedLifetimeRepair - totalReplaceCost)
        : Math.round(totalReplaceCost - totalRepairCost);

      const reasoning = shouldReplace
        ? `At ${machineAge} years old with a health score of ${healthScore}/100, projected lifetime repair costs ($${Math.round(projectedLifetimeRepair).toLocaleString()}) exceed replacement cost ($${Math.round(totalReplaceCost).toLocaleString()}). Break-even in ${breakEvenMonths} months.`
        : `Repair cost ($${Math.round(totalRepairCost).toLocaleString()}) is significantly lower than replacement ($${Math.round(totalReplaceCost).toLocaleString()}) with ${adjustedLifeYears} years of useful life remaining.`;

      res.json({
        success: true,
        recommendation,
        reasoning,
        totalRepairCost: Math.round(totalRepairCost),
        totalReplaceCost: Math.round(totalReplaceCost),
        savings: Math.round(savings),
        breakEvenMonths,
        adjustedLifeYears,
        downtimeLossRepair: Math.round(downtimeLossRepair),
        downtimeLossReplace: Math.round(downtimeLossReplace),
        repairROI,
        healthRisk,
        projectedAnnualRepair: Math.round(projectedAnnualRepair),
        projectedLifetimeRepair: Math.round(projectedLifetimeRepair),
        ageRatio: +ageRatio.toFixed(2),
        ...(brand && { brand }),
        ...(model && { model }),
      });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Fix-or-replace calculation error:", error);
      res.status(500).json({ success: false, error: "Calculation failed" });
    }
  });

  router.get("/service-guy/machines/:id/briefing", requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      const machineId = req.params.id;
      if (!userId) return res.status(401).json({ success: false, error: "Authentication required" });

      const [machine] = await db.select().from(machineAssets)
        .where(eq(machineAssets.id, machineId)).limit(1);
      if (!machine) return res.status(404).json({ success: false, error: "Machine not found" });

      let telemetry = null;
      try {
        const [t] = await db.select().from(machineTelemetry)
          .where(eq(machineTelemetry.machineId, machineId)).limit(1);
        telemetry = t;
      } catch (err) { console.warn("[BRIEFING] Telemetry table not available:", (err as Error).message); }

      const tickets = await db.select().from(repairTickets)
        .where(eq(repairTickets.machineId, machineId))
        .orderBy(desc(repairTickets.createdAt))
        .limit(10);

      const plans = await db.select().from(maintenancePlans)
        .where(eq(maintenancePlans.machineId, machineId))
        .orderBy(asc(maintenancePlans.nextDueDate))
        .limit(5);

      const now = new Date();
      const totalCycles = machine.totalCycles || 0;
      const lastMaint = machine.lastMaintenanceDate ? new Date(machine.lastMaintenanceDate) : null;
      const daysSinceMaint = lastMaint ? Math.floor((now.getTime() - lastMaint.getTime()) / (1000 * 60 * 60 * 24)) : 999;
      const healthScore = telemetry?.healthScore || 100;
      const intel = calculateEquipmentIntelligence(machine, totalCycles, daysSinceMaint === 999 ? 999 : daysSinceMaint, healthScore);

      const recentErrorCodes = tickets
        .filter(t => t.errorCode)
        .map(t => t.errorCode)
        .filter((v, i, a) => a.indexOf(v) === i);

      const overdueMaintenance = plans.filter(p => p.nextDueDate && new Date(p.nextDueDate) < now);

      res.json({
        success: true,
        briefing: {
          machine: {
            id: machine.id,
            number: machine.machineNumber,
            name: machine.machineName,
            type: machine.machineType,
            manufacturer: machine.manufacturer,
            model: machine.model,
            serialNumber: machine.serialNumber,
            status: machine.status,
            installDate: machine.installDate,
            totalCycles,
            capacity: machine.capacity,
          },
          health: {
            score: healthScore,
            grade: healthScore >= 80 ? "Good" : healthScore >= 50 ? "Fair" : "Poor",
            daysSinceLastMaintenance: daysSinceMaint === 999 ? null : daysSinceMaint,
            lastMaintenanceDate: machine.lastMaintenanceDate,
            turnsPerDay: telemetry?.turnsPerDay,
            utilizationPercent: telemetry?.utilizationPercent,
          },
          intelligence: intel,
          partsToStock: intel.partsToStock,
          recentTickets: tickets.map(t => ({
            id: t.id,
            title: t.title,
            status: t.status,
            errorCode: t.errorCode,
            createdAt: t.createdAt,
            completedAt: t.completedAt,
            timeToFixMinutes: t.timeToFixMinutes,
          })),
          recentErrorCodes,
          overdueMaintenance: overdueMaintenance.map(p => ({
            id: p.id,
            name: p.planName,
            dueDate: p.nextDueDate,
            type: p.taskType,
          })),
          upcomingMaintenance: plans.filter(p => p.nextDueDate && new Date(p.nextDueDate) >= now).slice(0, 3).map(p => ({
            id: p.id,
            name: p.planName,
            dueDate: p.nextDueDate,
            type: p.taskType,
          })),
        },
      });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Machine briefing error:", error);
      res.status(500).json({ success: false, error: "Failed to generate machine briefing" });
    }
  });

  router.post("/service-guy/history", rateLimitMiddleware(10, 60000, "serviceguycore-22"), requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ success: false, error: "Authentication required" });

      const bodySchema = z.object({ query: z.string().max(2000).optional(), errorCode: z.string().max(100).optional(), manufacturer: z.string().max(200).optional(), machineType: z.string().max(200).optional(), result: z.any().optional(), source: z.string().max(50).optional() });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ success: false, error: parsed.error.issues[0]?.message || "Invalid request" });
      const { query, errorCode, manufacturer, machineType, result, source } = parsed.data;
      const [entry] = await db.insert(diagnosticHistory).values({
        userId,
        query: query || null,
        errorCode: errorCode || null,
        manufacturer: manufacturer || null,
        machineType: machineType || null,
        result: result || null,
        source: source || "manual",
      }).returning();

      res.json({ success: true, entry });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] History save error:", error);
      res.status(500).json({ success: false, error: "Failed to save diagnostic history" });
    }
  });

  router.get("/service-guy/history", requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ success: false, error: "Authentication required" });

      const history = await db.select().from(diagnosticHistory)
        .where(eq(diagnosticHistory.userId, userId))
        .orderBy(desc(diagnosticHistory.createdAt))
        .limit(50);

      res.json({ success: true, history });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] History fetch error:", error);
      res.status(500).json({ success: false, error: "Failed to fetch history" });
    }
  });

  router.post("/service-guy/codes/:id/confirm-fix", rateLimitMiddleware(10, 60000, "serviceguycore-23"), requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ success: false, error: "Authentication required" });

      const diagnosticCodeId = parseInt(req.params.id);
      if (isNaN(diagnosticCodeId)) return res.status(400).json({ success: false, error: "Invalid code ID" });

      const bodySchema = z.object({ worked: z.boolean(), comment: z.string().max(2000).optional(), fixTimeMinutes: z.number().int().min(0).optional() });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ success: false, error: parsed.error.issues[0]?.message || "'worked' must be a boolean" });
      const { worked, comment, fixTimeMinutes } = parsed.data;

      const [confirmation] = await db.insert(fixConfirmations).values({
        diagnosticCodeId,
        userId,
        worked,
        comment: comment || null,
        fixTimeMinutes: fixTimeMinutes || null,
      }).returning();

      res.json({ success: true, confirmation });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Fix confirmation error:", error);
      res.status(500).json({ success: false, error: "Failed to save fix confirmation" });
    }
  });

  router.get("/service-guy/codes/:id/fix-stats", async (req, res) => {
    try {
      const diagnosticCodeId = parseInt(req.params.id);
      if (isNaN(diagnosticCodeId)) return res.status(400).json({ success: false, error: "Invalid code ID" });

      const confirmations = await db.select().from(fixConfirmations)
        .where(eq(fixConfirmations.diagnosticCodeId, diagnosticCodeId));

      const totalConfirmations = confirmations.length;
      const workedCount = confirmations.filter(c => c.worked).length;
      const percentWorked = totalConfirmations > 0 ? Math.round((workedCount / totalConfirmations) * 100) : 0;
      const timesWithFix = confirmations.filter(c => c.fixTimeMinutes != null);
      const avgFixTime = timesWithFix.length > 0
        ? Math.round(timesWithFix.reduce((sum, c) => sum + (c.fixTimeMinutes || 0), 0) / timesWithFix.length)
        : null;

      res.json({
        success: true,
        stats: { totalConfirmations, workedCount, percentWorked, avgFixTime },
        copyright: "© 2026 WashBizHub — Proprietary Database",
      });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Fix stats error:", error);
      res.status(500).json({ success: false, error: "Failed to fetch fix stats" });
    }
  });

  router.get("/service-guy/repair-tickets/performance", requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ success: false, error: "Authentication required" });

      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const allTickets = await db.select().from(repairTickets)
        .where(eq(repairTickets.reportedBy, userId));

      const completedThisMonth = allTickets.filter(t =>
        t.status === 'completed' && t.completedAt && new Date(t.completedAt) >= startOfMonth
      );

      const ticketsWithFixTime = completedThisMonth.filter(t => t.timeToFixMinutes != null);
      const avgFixTime = ticketsWithFixTime.length > 0
        ? Math.round(ticketsWithFixTime.reduce((sum, t) => sum + (t.timeToFixMinutes || 0), 0) / ticketsWithFixTime.length)
        : null;
      const fastestFix = ticketsWithFixTime.length > 0
        ? Math.min(...ticketsWithFixTime.map(t => t.timeToFixMinutes || Infinity))
        : null;

      res.json({
        success: true,
        performance: {
          completedThisMonth: completedThisMonth.length,
          avgFixTimeMinutes: avgFixTime,
          fastestFixMinutes: fastestFix,
          totalCompleted: allTickets.filter(t => t.status === 'completed').length,
        },
      });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Performance stats error:", error);
      res.status(500).json({ success: false, error: "Failed to fetch performance stats" });
    }
  });

  router.get("/service-guy/tech-stats", requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ success: false, error: "Authentication required" });

      const allTickets = await db.select().from(repairTickets)
        .where(or(eq(repairTickets.reportedBy, userId), eq(repairTickets.assignedTo, userId)));

      const completedTickets = allTickets.filter(t => t.status === 'completed');
      const totalRepairs = completedTickets.length;

      const confirmations = await db.select().from(fixConfirmations)
        .where(eq(fixConfirmations.userId, userId));

      const totalConfirmations = confirmations.length;
      const workedCount = confirmations.filter(c => c.worked).length;
      const successRate = totalConfirmations > 0 ? Math.round((workedCount / totalConfirmations) * 100) : 0;

      const ticketsWithFixTime = completedTickets.filter(t => t.timeToFixMinutes != null);
      const avgFixTimeMinutes = ticketsWithFixTime.length > 0
        ? Math.round(ticketsWithFixTime.reduce((sum, t) => sum + (t.timeToFixMinutes || 0), 0) / ticketsWithFixTime.length)
        : null;

      const userMachineIds = Array.from(new Set(completedTickets.map(t => t.machineId).filter(Boolean)));
      let topManufacturers: string[] = [];
      if (userMachineIds.length > 0) {
        const userMachines = await db.select().from(machineAssets)
          .where(inArray(machineAssets.id, userMachineIds as string[]));
        const mfgCounts: Record<string, number> = {};
        for (const m of userMachines) {
          const mfg = m.manufacturer || 'Unknown';
          mfgCounts[mfg] = (mfgCounts[mfg] || 0) + 1;
        }
        topManufacturers = Object.entries(mfgCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([name]) => name);
      }

      let badgeLevel: string;
      let badgeIcon: string;
      let nextLevelAt: number;
      let nextLevelName: string;
      if (totalRepairs <= 10) {
        badgeLevel = "Apprentice";
        badgeIcon = "apprentice";
        nextLevelAt = 11;
        nextLevelName = "Journeyman";
      } else if (totalRepairs <= 50) {
        badgeLevel = "Journeyman";
        badgeIcon = "journeyman";
        nextLevelAt = 51;
        nextLevelName = "Master Tech";
      } else if (totalRepairs <= 200) {
        badgeLevel = "Master Tech";
        badgeIcon = "master";
        nextLevelAt = 201;
        nextLevelName = "Grand Master";
      } else {
        badgeLevel = "Grand Master";
        badgeIcon = "grandmaster";
        nextLevelAt = -1;
        nextLevelName = "";
      }

      const levelRanges: Record<string, [number, number]> = {
        Apprentice: [0, 10],
        Journeyman: [11, 50],
        "Master Tech": [51, 200],
        "Grand Master": [201, 999999],
      };
      const [rangeStart, rangeEnd] = levelRanges[badgeLevel];
      const progressInLevel = totalRepairs - rangeStart;
      const levelSize = rangeEnd - rangeStart + 1;
      const progressPercent = badgeLevel === "Grand Master" ? 100 : Math.min(100, Math.round((progressInLevel / levelSize) * 100));

      res.json({
        success: true,
        stats: {
          totalRepairs,
          successRate,
          avgFixTimeMinutes,
          topManufacturers,
          totalConfirmations,
          workedCount,
        },
        badge: {
          level: badgeLevel,
          icon: badgeIcon,
          nextLevelAt,
          nextLevelName,
          progressPercent,
        },
      });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] Tech stats error:", error);
      res.status(500).json({ success: false, error: "Failed to fetch tech stats" });
    }
  });

  router.post("/service-guy/export-pdf", rateLimitMiddleware(10, 60000, "serviceguycore-24"), requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ success: false, error: "Authentication required" });

      const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      const tier = user?.subscriptionTier || 'free';
      if (tier === 'free') {
        return res.status(403).json({ success: false, error: "PDF export requires Pro tier or higher", upgrade: true });
      }

      const bodySchema = z.object({ errorCode: z.string().max(100).optional(), manufacturer: z.string().max(200).optional(), machineType: z.string().max(200).optional(), description: z.string().max(5000).optional(), causes: z.any().optional(), steps: z.any().optional(), parts: z.any().optional(), severity: z.string().max(50).optional() });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ success: false, error: parsed.error.issues[0]?.message || "Invalid request" });
      const { errorCode, manufacturer, machineType, description, causes, steps, parts, severity } = parsed.data;
      const reportId = `WBH-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

      let logoUrl = "https://washbizhub.com/assets/service-guy-ai-logo.png";
      let companyName = "WashBizHub";
      let accentColor = "#C8A661";
      let footerText = "© 2026 WashBizHub — Proprietary — Do Not Copy";

      if (tier === 'enterprise' && user) {
        const whiteLabelConfig = (user as any).whiteLabelConfig;
        if (whiteLabelConfig && typeof whiteLabelConfig === 'object') {
          const wl = whiteLabelConfig as any;
          if (wl.enabled) {
            if (wl.logoUrl) logoUrl = wl.logoUrl;
            if (wl.companyName) companyName = wl.companyName;
            if (wl.accentColor) accentColor = wl.accentColor;
            if (wl.footerText) footerText = wl.footerText;
          }
        }
      }

      const causesHtml = Array.isArray(causes)
        ? causes.map((c: string) => `<li>${c}</li>`).join("")
        : "<li>See diagnostic system for details</li>";
      const stepsHtml = Array.isArray(steps)
        ? steps.map((s: string, i: number) => `<li><strong>Step ${i + 1}:</strong> ${s}</li>`).join("")
        : "<li>Consult the full diagnostic report</li>";
      const partsHtml = Array.isArray(parts)
        ? parts.map((p: any) => `<tr><td style="padding:6px 12px;border-bottom:1px solid #eee;">${p.name || p}</td><td style="padding:6px 12px;border-bottom:1px solid #eee;">${p.partNumber || '-'}</td><td style="padding:6px 12px;border-bottom:1px solid #eee;">${p.price ? '$' + p.price : '-'}</td></tr>`).join("")
        : "";

      const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Service Guy AI Report - ${reportId}</title>
<style>
  @media print { body { margin: 0; } .no-print { display: none; } }
  body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1a1a2e; max-width: 800px; margin: 0 auto; padding: 40px; }
  .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid ${accentColor}; padding-bottom: 20px; margin-bottom: 30px; }
  .logo { font-size: 24px; font-weight: 800; color: ${accentColor}; }
  .report-id { font-size: 11px; color: #666; font-family: monospace; }
  .badge { display: inline-block; padding: 4px 12px; border-radius: 4px; font-size: 12px; font-weight: 600; }
  .severity-high { background: #fee2e2; color: #dc2626; }
  .severity-medium { background: #fef3c7; color: #d97706; }
  .severity-low { background: #dcfce7; color: #16a34a; }
  h2 { color: #0A1628; border-left: 4px solid ${accentColor}; padding-left: 12px; margin-top: 30px; }
  .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 20px 0; }
  .info-item { background: #f8fafc; padding: 12px; border-radius: 6px; }
  .info-label { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
  .info-value { font-size: 16px; font-weight: 600; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0; }
  th { text-align: left; padding: 8px 12px; background: #0A1628; color: white; font-size: 12px; }
  ol { line-height: 1.8; }
  .watermark { text-align: center; margin-top: 40px; padding-top: 20px; border-top: 2px solid #eee; color: #999; font-size: 11px; }
  .print-btn { position: fixed; bottom: 20px; right: 20px; background: ${accentColor}; color: #0A1628; border: none; padding: 12px 24px; border-radius: 6px; font-weight: 700; cursor: pointer; font-size: 14px; }
</style></head><body>
<button class="print-btn no-print" onclick="window.print()">Print / Save PDF</button>
<div class="header">
  <div class="logo"><img src="${logoUrl}" alt="${companyName}" style="height:40px;vertical-align:middle;margin-right:8px;" onerror="this.style.display='none'" />${companyName}</div>
  <div><div style="font-size:14px;font-weight:600;">Service Guy AI Diagnostic Report</div><div class="report-id">Report ID: ${reportId}</div><div class="report-id">${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div></div>
</div>
<div class="info-grid">
  <div class="info-item"><div class="info-label">Error Code</div><div class="info-value">${errorCode || 'N/A'}</div></div>
  <div class="info-item"><div class="info-label">Manufacturer</div><div class="info-value">${manufacturer || 'N/A'}</div></div>
  <div class="info-item"><div class="info-label">Machine Type</div><div class="info-value">${machineType || 'N/A'}</div></div>
  <div class="info-item"><div class="info-label">Severity</div><div class="info-value"><span class="badge severity-${severity || 'medium'}">${(severity || 'Medium').toUpperCase()}</span></div></div>
</div>
${description ? `<h2>Description</h2><p>${description}</p>` : ''}
<h2>Possible Causes</h2><ul>${causesHtml}</ul>
<h2>Troubleshooting Steps</h2><ol>${stepsHtml}</ol>
${partsHtml ? `<h2>Required Parts</h2><table><thead><tr><th>Part Name</th><th>Part Number</th><th>Est. Price</th></tr></thead><tbody>${partsHtml}</tbody></table>` : ''}
<div class="watermark">
  <p>${footerText}</p>
  <p style="font-size:10px;margin-top:4px;">Report ID: ${reportId} | Generated by Service Guy AI</p>
</div>
</body></html>`;

      res.setHeader('Content-Type', 'text/html');
      res.send(html);
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] PDF export error:", error);
      res.status(500).json({ success: false, error: "Failed to generate report" });
    }
  });

  router.get("/service-guy/white-label", requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ success: false, error: "Authentication required" });

      const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      if (!user || (user.subscriptionTier !== 'enterprise')) {
        return res.status(403).json({ success: false, error: "White-label branding requires Enterprise tier" });
      }

      const config = (user as any).whiteLabelConfig || { enabled: false, logoUrl: '', companyName: '', accentColor: '#C8A661', footerText: '' };
      res.json({ success: true, config });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] White-label fetch error:", error);
      res.status(500).json({ success: false, error: "Failed to fetch white-label config" });
    }
  });

  router.put("/service-guy/white-label", rateLimitMiddleware(20, 60000, "serviceguycore-25"), requireAuth, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ success: false, error: "Authentication required" });

      const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      if (!user || (user.subscriptionTier !== 'enterprise')) {
        return res.status(403).json({ success: false, error: "White-label branding requires Enterprise tier" });
      }

      const { enabled, logoUrl, companyName, accentColor, footerText } = req.body;
      const config = {
        enabled: !!enabled,
        logoUrl: logoUrl || '',
        companyName: companyName || '',
        accentColor: accentColor || '#C8A661',
        footerText: footerText || '',
      };

      await db.update(users)
        .set({ whiteLabelConfig: config } as any)
        .where(eq(users.id, userId));

      res.json({ success: true, config, message: "White-label branding updated" });
    } catch (error: unknown) {
      console.error("[SERVICE-GUY] White-label update error:", error);
      res.status(500).json({ success: false, error: "Failed to update white-label config" });
    }
  });

  return router;
}
