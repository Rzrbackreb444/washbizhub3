/**
 * New Build Plan generator — orchestrates the end-to-end $499 deliverable.
 *
 *   1. Insert pending row, return slug immediately to the caller.
 *   2. Async: compute deterministic outputs (utility load, build cost, projection).
 *   3. Async: one Gemini call → narrative sections (executive summary, MEP
 *      narrative, risk register, banker summary, equipment-quote CTA).
 *   4. Permit checklist comes from deterministic state map (NOT AI).
 *   5. Build banker-grade PDF, upload to object storage, send delivery email.
 *   6. Mark row ready.
 *
 * Mirrors the shape of acquisition-memo/generator.ts but plan-specific.
 * Errors are caught + recorded on the row so the viewer can show a sane
 * "regeneration in progress" state instead of crashing.
 */

import { db } from "../db";
import { laundromatPlans, type LaundromatPlan } from "@shared/schema";
import { eq } from "drizzle-orm";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { randomBytes } from "crypto";
import { objectStorageClient, ObjectStorageService } from "../objectStorage";
import { computeUtilityLoad } from "./utility-load";
import { computeBuildCost, computeProjection } from "./build-cost";
import { getPermitChecklist } from "./permit-checklist";
import { buildLaundromatPlanPDF } from "./pdf-builder";
import { sendLaundromatPlanEmail } from "../email/laundromat-plan-ready";
import type {
  PlanInput,
  PlanComputed,
  PlanSections,
  MepNarrativeBlock,
  RiskItem,
} from "./types";

const GEMINI_MODEL = "gemini-2.5-flash";

function newSlug(): string {
  return randomBytes(8).toString("hex");
}
function newShareToken(): string {
  return randomBytes(16).toString("hex");
}

function safeParseJson<T>(text: string, fallback: T): T {
  // Strip markdown fences if present
  const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Try to find the first {...} block
    const m = cleaned.match(/\{[\s\S]*\}/);
    if (m) {
      try { return JSON.parse(m[0]) as T; } catch {}
    }
    return fallback;
  }
}

// ---------- AI narrative generation ----------

async function generateNarrativeSections(
  input: PlanInput,
  computed: PlanComputed,
): Promise<{
  executiveSummary: string;
  mepNarrative: MepNarrativeBlock[];
  riskRegister: RiskItem[];
  bankerSummary: string;
  equipmentQuoteCta: string;
}> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    // Graceful fallback when key missing — return template content so the
    // PDF still renders (useful for dev / showcase rows).
    return fallbackSections(input, computed);
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });

  const washerCount = computed.totalWasherCount;
  const dryerCount = computed.totalDryerCount;
  const ul = computed.utilityLoad;
  const bc = computed.buildCost;

  const prompt = `You are a senior laundromat engineering consultant writing the narrative sections of a $499 banker-grade build plan. The reader is a first-time owner / SBA loan officer / city plan reviewer. Be specific, cite the actual numbers, no fluff.

PROJECT FACTS:
- Address: ${input.address}
- State: ${input.state ?? "unknown"}
- Square footage: ${input.sqFt}
- Property type: ${input.propertyType}
- Market tier: ${input.marketTier} (avg vend $${input.avgVendPrice.toFixed(2)})
- Equipment: ${washerCount} washers (${input.equipment.filter(e => e.category === "washer" || e.category === "combo").map(e => `${e.quantity}× ${e.capacity}`).join(", ")}), ${dryerCount} dryer pockets (${input.equipment.filter(e => e.category === "dryer" || e.category === "combo").map(e => `${e.quantity}× ${e.capacity}`).join(", ")})

ENGINEERING TOTALS (use these exact numbers):
- Peak gas demand: ${ul.peakGasBtuPerHour.toLocaleString()} BTU/hr
- Peak electrical demand: ${ul.peakElectricalAmps} A @ 240V
- Peak water flow: ${ul.peakWaterGpm} GPM
- Sewer DFU: ${ul.sewerDfu}
- Daily hot water: ${ul.dailyHotWaterGallons.toLocaleString()} gal
- Annual utility OPEX: $${ul.estAnnualUtilityCost.toLocaleString()}

FINANCIAL TOTALS:
- Total investment: $${bc.totalInvestment.toLocaleString()}
- Equipment: $${bc.equipmentTotal.toLocaleString()}, Build-out: $${bc.buildOut.toLocaleString()}, MEP: $${bc.plumbingElectrical.toLocaleString()}
- Year 3 projected NOI: $${computed.projection[2].noi.toLocaleString()}

Return ONLY a JSON object with this exact shape (no markdown fences, no commentary):

{
  "executiveSummary": "3-4 sentence summary a banker reads first. State the total investment, the type of laundromat, and the year-3 projected NOI in plain English.",
  "bankerSummary": "5-6 sentence cover-letter-style summary suitable for an SBA loan package. Cite the build cost, the utility-load adequacy, the projected revenue, and the key risk mitigations.",
  "mepNarrative": [
    {"heading": "Gas Service Sizing", "body": "2-3 sentence paragraph interpreting the ${ul.peakGasBtuPerHour.toLocaleString()} BTU/hr peak. Recommend gas line size + meter class. Reference the dryer count."},
    {"heading": "Electrical Service & Panel", "body": "2-3 sentences interpreting the ${ul.peakElectricalAmps}A peak. Recommend service size (200A/400A/600A) and panel configuration."},
    {"heading": "Water Supply & Hot Water", "body": "2-3 sentences interpreting ${ul.peakWaterGpm} GPM peak + ${ul.dailyHotWaterGallons.toLocaleString()} gal/day hot water. Recommend supply line size + water heater type/capacity (tankless vs storage)."},
    {"heading": "Sanitary Sewer & Drainage", "body": "2-3 sentences interpreting ${ul.sewerDfu} DFU. Recommend lateral size + lint interceptor sizing per IPC."}
  ],
  "riskRegister": [
    {"level": "high|medium|low", "category": "Utility|Permitting|Site|Financial|Equipment", "risk": "1-line concise risk", "mitigation": "1-line action to de-risk"},
    ... (5-8 items total, mix of levels, specific to this project's numbers)
  ],
  "equipmentQuoteCta": "1 sentence CTA convincing the reader to lock in their equipment quote with AAdvantage Laundry now (financing pre-qualified). Reference the specific equipment count."
}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const parsed = safeParseJson<any>(text, null);
    if (!parsed) return fallbackSections(input, computed);
    // Light validation — fall back per-field if AI returns garbage
    const fb = fallbackSections(input, computed);
    return {
      executiveSummary: typeof parsed.executiveSummary === "string" ? parsed.executiveSummary : fb.executiveSummary,
      bankerSummary: typeof parsed.bankerSummary === "string" ? parsed.bankerSummary : fb.bankerSummary,
      mepNarrative: Array.isArray(parsed.mepNarrative) && parsed.mepNarrative.length >= 4 ? parsed.mepNarrative.slice(0, 6) : fb.mepNarrative,
      riskRegister: Array.isArray(parsed.riskRegister) && parsed.riskRegister.length >= 3 ? parsed.riskRegister.slice(0, 8) : fb.riskRegister,
      equipmentQuoteCta: typeof parsed.equipmentQuoteCta === "string" ? parsed.equipmentQuoteCta : fb.equipmentQuoteCta,
    };
  } catch (err: any) {
    console.error("[laundromat-plan] AI generation failed, using fallback:", err?.message);
    return fallbackSections(input, computed);
  }
}

/** Deterministic fallback used when AI is unavailable or returns garbage.
 *  Keeps the PDF deliverable usable even in degraded modes. */
function fallbackSections(input: PlanInput, computed: PlanComputed) {
  const ul = computed.utilityLoad;
  const bc = computed.buildCost;
  const y3 = computed.projection[2];
  return {
    executiveSummary: `This plan covers a ${input.sqFt.toLocaleString()} sqft new-build laundromat at ${input.address} with ${computed.totalWasherCount} washers and ${computed.totalDryerCount} dryer pockets. Total all-in investment is estimated at $${bc.totalInvestment.toLocaleString()}, with year-3 stabilized NOI projected at $${y3.noi.toLocaleString()} on $${y3.revenue.toLocaleString()} of annual revenue. Engineering loads (gas, electric, water, sewer) are sized per ENERGY STAR + IPC standards and ready for utility coordination.`,
    bankerSummary: `Loan request supports the build-out of a ${computed.totalWasherCount}-washer laundromat in a ${input.marketTier} market. Total project budget: $${bc.totalInvestment.toLocaleString()}, including $${bc.equipmentTotal.toLocaleString()} in commercial equipment, $${bc.buildOut.toLocaleString()} in tenant improvement, and $${bc.workingCapital.toLocaleString()} working capital reserve. Engineering load analysis confirms the service sizing requirements for utility coordination. Stabilized year-3 NOI of $${y3.noi.toLocaleString()} supports the requested debt service. Conservative ramp assumptions (65% / 90% / 100% of stabilized) build margin into the year-1 cash flow.`,
    mepNarrative: [
      { heading: "Gas Service Sizing", body: `Peak gas demand of ${ul.peakGasBtuPerHour.toLocaleString()} BTU/hr requires coordination with the local gas utility for meter sizing. For loads in this range a 2 psi service with a 1.25-2" supply line is typical. Submit the peak figure to the utility as part of the commercial gas service application.` },
      { heading: "Electrical Service & Panel", body: `Peak electrical demand of ${ul.peakElectricalAmps}A @ 240V single-phase equivalent. ${ul.peakElectricalAmps > 320 ? "A 400A or larger service is recommended; verify transformer capacity with the utility." : ul.peakElectricalAmps > 160 ? "A 200A or 400A service is appropriate depending on existing capacity." : "A 200A service should be adequate."} Panel should accommodate dedicated circuits for each washer and dryer pocket per NEC.` },
      { heading: "Water Supply & Hot Water", body: `Peak water flow of ${ul.peakWaterGpm} GPM during simultaneous fill cycles. ${ul.peakWaterGpm > 60 ? "Recommend a 2\" supply line with appropriate meter class." : ul.peakWaterGpm > 30 ? "Recommend a 1.5\" supply line." : "A 1\" supply line should be adequate."} Daily hot-water demand of ${ul.dailyHotWaterGallons.toLocaleString()} gallons supports either a high-recovery storage tank or a tankless commercial system; tankless typically wins on operating cost.` },
      { heading: "Sanitary Sewer & Drainage", body: `Total drainage fixture units: ${ul.sewerDfu}. ${ul.sewerDfu > 80 ? "Requires a 4\" sanitary lateral per IPC Table 710.1; confirm slope and depth with the city." : "A 3\" sanitary lateral should be adequate per IPC Table 710.1."} Install a lint interceptor on the laundry waste line — most jurisdictions require it and it materially extends the life of municipal infrastructure.` },
    ],
    riskRegister: [
      { level: "high", category: "Utility", risk: "Existing electrical service may be undersized for peak load.", mitigation: "Submit peak amperage to utility before lease execution; require landlord credit for transformer upgrade." },
      { level: "high", category: "Permitting", risk: "TI permit and inspections can gate opening by 2-3 months.", mitigation: "Engage architect immediately; submit plans within 30 days of LOI; schedule inspections aggressively." },
      { level: "medium", category: "Site", risk: "Gas service capacity insufficient for peak BTU load.", mitigation: "Submit peak BTU/hr to gas utility within 14 days of lease; confirm meter class + service-line sizing before equipment order." },
      { level: "medium", category: "Financial", risk: "Year-1 ramp slower than 65% projection.", mitigation: "Working capital reserve of " + Math.round(bc.workingCapital).toLocaleString() + " covers ~" + input.workingCapitalMonths + " months of OPEX at projected costs." },
      { level: "low", category: "Equipment", risk: "Manufacturer lead times can stretch 8-14 weeks for higher capacities.", mitigation: "Lock equipment order with AAdvantage Laundry on lease execution; financing pre-qualification keeps the order non-blocking." },
    ],
    equipmentQuoteCta: `Lock pricing on your ${computed.totalWasherCount} washers + ${computed.totalDryerCount} dryers with AAdvantage Laundry — financing pre-qualified, lead times secured before plans go to permit.`,
  };
}

// ---------- Public API ----------

export async function generateLaundromatPlan(args: {
  input: PlanInput;
  userId?: string | null;
  email?: string | null;
  purchaseSource: "stripe" | "pro" | "showcase" | "admin";
  stripeSessionId?: string | null;
  isShowcase?: boolean;
}): Promise<{ id: number; slug: string; status: string; shareToken: string }> {
  const slug = newSlug();
  const shareToken = newShareToken();
  const [row] = await db.insert(laundromatPlans).values({
    slug,
    userId: args.userId ?? null,
    email: args.email ?? null,
    address: args.input.address,
    lat: args.input.lat ?? null,
    lng: args.input.lng ?? null,
    status: "generating",
    input: args.input as any,
    isShowcase: args.isShowcase ?? false,
    shareToken,
    purchaseSource: args.purchaseSource,
    stripeSessionId: args.stripeSessionId ?? null,
  }).returning();

  // Fire async — don't await (Stripe webhook timeout = 30s, AI + PDF can take 30-60s)
  void buildPlanAsync(row.id, args.input).catch(async (err) => {
    console.error(`[laundromat-plan] async build failed for plan ${row.id}:`, err?.message || err);
    await db.update(laundromatPlans)
      .set({ status: "failed", errorMessage: String(err?.message || err).slice(0, 500) })
      .where(eq(laundromatPlans.id, row.id));
  });

  return { id: row.id, slug, status: row.status, shareToken };
}

/**
 * Create a pending plan row at Stripe checkout time. The full PlanInput is
 * stored in the row so the webhook only needs to pass `planId` in metadata
 * (Stripe metadata values are capped at 500 chars, so we cannot stuff the
 * whole input there). Returns the slug + shareToken so the success_url can
 * point directly at the viewer.
 */
export async function createPendingPlanRow(args: {
  input: PlanInput;
  userId?: string | null;
  email?: string | null;
  stripeSessionId?: string | null;
}): Promise<{ id: number; slug: string; shareToken: string }> {
  const slug = newSlug();
  const shareToken = newShareToken();
  const [row] = await db.insert(laundromatPlans).values({
    slug,
    userId: args.userId ?? null,
    email: args.email ?? null,
    address: args.input.address,
    lat: args.input.lat ?? null,
    lng: args.input.lng ?? null,
    status: "pending_payment",
    input: args.input as any,
    isShowcase: false,
    shareToken,
    purchaseSource: "stripe",
    stripeSessionId: args.stripeSessionId ?? null,
  }).returning();
  return { id: row.id, slug, shareToken };
}

/**
 * Webhook entry point — kicks off generation for a row created earlier by
 * `createPendingPlanRow()`. Idempotent: skips if already generating/ready.
 * The Stripe session id is also stamped onto the row so claim-anon and
 * idempotency-by-session checks keep working.
 */
export async function buildPendingPlan(args: {
  planId: number;
  stripeSessionId: string;
  email?: string | null;
  userId?: string | null;
}): Promise<{ status: string; slug: string }> {
  const [row] = await db.select().from(laundromatPlans).where(eq(laundromatPlans.id, args.planId)).limit(1);
  if (!row) throw new Error(`buildPendingPlan: plan ${args.planId} not found`);
  if (row.status === "ready" || row.status === "generating") {
    console.log(`⏭️  [laundromat-plan] plan ${args.planId} already ${row.status} — skipping duplicate webhook`);
    return { status: row.status, slug: row.slug };
  }

  await db.update(laundromatPlans).set({
    status: "generating",
    stripeSessionId: args.stripeSessionId,
    email: args.email ?? row.email ?? null,
    userId: args.userId ?? row.userId ?? null,
  }).where(eq(laundromatPlans.id, args.planId));

  void buildPlanAsync(args.planId, row.input as PlanInput).catch(async (err) => {
    console.error(`[laundromat-plan] async build failed for plan ${args.planId}:`, err?.message || err);
    await db.update(laundromatPlans)
      .set({ status: "failed", errorMessage: String(err?.message || err).slice(0, 500) })
      .where(eq(laundromatPlans.id, args.planId));
  });

  return { status: "generating", slug: row.slug };
}

async function buildPlanAsync(planId: number, input: PlanInput): Promise<void> {
  const startedAt = Date.now();

  // ---- 1. Deterministic compute ----
  const utilityLoad = computeUtilityLoad(input.equipment);
  const buildCost = computeBuildCost(input);
  let totalWasherCount = 0;
  let totalDryerCount = 0;
  for (const e of input.equipment) {
    if (e.category === "washer") totalWasherCount += e.quantity;
    if (e.category === "dryer") totalDryerCount += e.quantity;
    if (e.category === "combo") { totalWasherCount += e.quantity; totalDryerCount += e.quantity; }
  }
  const projection = computeProjection(input, totalWasherCount, totalDryerCount);
  const computed: PlanComputed = {
    utilityLoad,
    buildCost,
    projection,
    totalWasherCount,
    totalDryerCount,
    totalEquipmentCount: input.equipment.reduce((s, e) => s + e.quantity, 0),
  };

  // ---- 2. AI narrative + deterministic permit checklist ----
  const narrative = await generateNarrativeSections(input, computed);
  const permitChecklist = getPermitChecklist(input.state);
  const sections: PlanSections = {
    ...narrative,
    permitChecklist,
  };

  // ---- 3. Build PDF ----
  const generatedAtIso = new Date().toISOString();
  const pdfBuffer = buildLaundromatPlanPDF({ input, computed, sections, generatedAtIso });

  // ---- 4. Upload to object storage (mirrors acquisition-memo upload pattern) ----
  let pdfUrl: string | null = null;
  try {
    const [planRow] = await db.select({ slug: laundromatPlans.slug, userId: laundromatPlans.userId, isShowcase: laundromatPlans.isShowcase })
      .from(laundromatPlans).where(eq(laundromatPlans.id, planId)).limit(1);
    const objectStorage = new ObjectStorageService();
    const privateDir = objectStorage.getPrivateObjectDir();
    const fileName = `laundromat-plans/${planRow?.userId || (planRow?.isShowcase ? "showcase" : "anonymous")}/${planRow?.slug ?? planId}.pdf`;
    const fullPath = `${privateDir}/${fileName}`;
    const pathParts = fullPath.split("/");
    const bucketName = pathParts[1];
    const objectName = pathParts.slice(2).join("/");
    await objectStorageClient.bucket(bucketName).file(objectName)
      .save(pdfBuffer, { contentType: "application/pdf" });
    pdfUrl = `/objects/${fileName}`;
  } catch (err: any) {
    console.error(`[laundromat-plan] PDF upload failed for plan ${planId}:`, err?.message);
    // Non-fatal — email still goes out with attachment, viewer just won't have direct download link
  }

  // ---- 5. Persist sections + computed + pdfUrl, mark ready ----
  await db.update(laundromatPlans).set({
    computed: computed as any,
    sections: sections as any,
    pdfUrl,
    status: "ready",
    generatedAt: new Date(),
  }).where(eq(laundromatPlans.id, planId));

  // ---- 6. Send delivery email (non-blocking) ----
  const [planRow] = await db.select().from(laundromatPlans).where(eq(laundromatPlans.id, planId)).limit(1);
  if (planRow?.email) {
    try {
      await sendLaundromatPlanEmail({
        to: planRow.email,
        address: planRow.address,
        slug: planRow.slug,
        totalInvestment: buildCost.totalInvestment,
        peakGasBtu: utilityLoad.peakGasBtuPerHour,
        peakAmps: utilityLoad.peakElectricalAmps,
        peakWaterGpm: utilityLoad.peakWaterGpm,
        pdfBuffer,
        shareToken: planRow.shareToken,
      });
    } catch (err: any) {
      console.error(`[laundromat-plan] delivery email failed for plan ${planId}:`, err?.message);
    }
  }

  console.log(`✅ [laundromat-plan] plan ${planId} ready in ${Date.now() - startedAt}ms`);
}

export async function getPlanBySlug(slug: string): Promise<LaundromatPlan | null> {
  const [row] = await db.select().from(laundromatPlans).where(eq(laundromatPlans.slug, slug)).limit(1);
  return row ?? null;
}
