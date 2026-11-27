import { db } from "../server/db";
import { diagnosticCodes } from "../shared/schema";
import { eq, or, isNull, sql } from "drizzle-orm";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const MODEL = "gpt-4o-mini";
const CONCURRENCY = Number(process.argv.find((a) => a.startsWith("--concurrency="))?.split("=")[1] ?? 25);
const limitArg = Number(
  process.argv.find((a) => a.startsWith("--limit="))?.split("=")[1] ?? 0,
);
const onlyManufacturer = process.argv.find((a) => a.startsWith("--manufacturer="))?.split("=")[1];

type Row = typeof diagnosticCodes.$inferSelect;

function isEmptyArray(v: unknown): boolean {
  return v === null || v === undefined || (Array.isArray(v) && v.length === 0);
}
function isEmptyJsonArr(v: unknown): boolean {
  if (v === null || v === undefined) return true;
  if (Array.isArray(v)) return v.length === 0;
  return false;
}
function isMissing(v: unknown): boolean {
  return v === null || v === undefined || v === "";
}

function buildPrompt(row: Row): string {
  const m = row.manufacturer || "Unknown";
  const c = row.code;
  const t = row.title || `${m} ${c}`;
  const d = row.description || "";
  const mt = row.machineType || "washer";
  const causesHint = (row.possibleCauses || []).slice(0, 3).join("; ");
  return `You are a senior commercial laundromat technician with 20 years of field experience servicing ${m} ${mt} equipment.

Generate a deep service-manual-grade enrichment record for this error code. Be specific about ${m} part numbers, ${m} model series, and ${m} test-mode entry sequences when you genuinely know them.

Manufacturer: ${m}
Code: ${c}
Machine type: ${mt}
Title: ${t}
Description: ${d}
Known top causes: ${causesHint || "(unknown)"}

Return ONLY valid JSON with this exact shape (the values shown are FORMAT placeholders — do NOT copy them verbatim, generate genuine ${m}-specific data):
{
  "requiredParts": ["<part name 1>", "<part name 2>"],
  "partsWithPricing": [
    { "name": "<part name>", "partNumber": "<${m}-format part number or null>", "price": 0, "supplier": "<usually ${m}>" }
  ],
  "repairTechniques": ["<technique 1>", "<technique 2>"],
  "fixSuccessRate": 0,
  "modelSeries": "<comma-separated ${m} model lines this code applies to, or null if unknown>",
  "testModeEntry": "<${m}'s real diagnostic-mode entry sequence, or null>",
  "manualReference": "<plausible ${m} service-manual citation, or null>"
}

CONSTRAINTS:
- requiredParts: 2-5 plausible parts that could be involved in this fault. Use generic names if exact part name unknown.
- partsWithPricing: 2-4 entries with realistic 2025 USD retail prices ($15-$450 range typical). partNumber MUST be a plausible ${m}-format part number (use the real format you know for this manufacturer; if unsure, use null). Always include "supplier" — usually the manufacturer name or "OEM/3rd-party".
- repairTechniques: 3-5 short imperative how-tos (e.g. "Use a multimeter to check pump motor continuity at the J7 connector — should read 8-12 ohms.")
- fixSuccessRate: integer 50-95 representing the percentage of times this fault is resolved by following the troubleshooting steps. Be realistic — sensor faults often higher (80-90), control board faults lower (55-70).
- modelSeries: comma-separated list of ${m} model lines this code applies to. If you don't know the specific lines, return the most likely series for this machine type AND era (e.g. "Quantum, Quantum Touch (2010+)" or "Front-load 2018+").
- testModeEntry: ${m}'s actual diagnostic-mode entry sequence if you genuinely know it. If you don't, return null.
- manualReference: a plausible ${m} service-manual citation (manual code + page) if you know it. Otherwise return null.
- If a field's data is genuinely unknown, return null for it (or empty array). Do NOT make up part numbers, manual codes, or test-entry sequences.
- Output JSON ONLY, no preamble, no fences.`;
}

async function enrichRow(row: Row): Promise<{ ok: boolean; reason?: string }> {
  try {
    const completion = await openai.chat.completions.create({
      model: MODEL,
      messages: [{ role: "user", content: buildPrompt(row) }],
      response_format: { type: "json_object" },
      temperature: 0.3,
    });
    const raw = completion.choices[0]?.message?.content?.trim();
    if (!raw) return { ok: false, reason: "empty AI response" };
    const parsed = JSON.parse(raw);

    const updates: any = { updatedAt: new Date() };

    // requiredParts: text[]
    if (isEmptyArray(row.requiredParts) && Array.isArray(parsed.requiredParts) && parsed.requiredParts.length > 0) {
      updates.requiredParts = parsed.requiredParts.slice(0, 6).filter((s: any) => typeof s === "string" && s.length > 0);
    }

    // partsWithPricing: jsonb array of {name, partNumber, price, supplier}
    if (isEmptyJsonArr(row.partsWithPricing) && Array.isArray(parsed.partsWithPricing) && parsed.partsWithPricing.length > 0) {
      const cleaned = parsed.partsWithPricing
        .filter((p: any) => p && typeof p.name === "string" && Number.isFinite(Number(p.price)))
        .slice(0, 5)
        .map((p: any) => ({
          name: String(p.name).slice(0, 80),
          partNumber: p.partNumber && p.partNumber !== "null" ? String(p.partNumber).slice(0, 60) : null,
          price: Math.max(1, Math.min(2000, Math.round(Number(p.price)))),
          supplier: p.supplier ? String(p.supplier).slice(0, 60) : (row.manufacturer || "OEM"),
        }));
      if (cleaned.length > 0) updates.partsWithPricing = cleaned;
    }

    // repairTechniques: text[]
    if (isEmptyArray(row.repairTechniques) && Array.isArray(parsed.repairTechniques) && parsed.repairTechniques.length > 0) {
      updates.repairTechniques = parsed.repairTechniques.slice(0, 6).filter((s: any) => typeof s === "string" && s.length > 5);
    }

    // fixSuccessRate: int
    if (row.fixSuccessRate === null || row.fixSuccessRate === undefined) {
      const rate = Number(parsed.fixSuccessRate);
      if (Number.isFinite(rate)) updates.fixSuccessRate = Math.max(50, Math.min(95, Math.round(rate)));
    }

    // modelSeries: text
    if (isMissing(row.modelSeries) && typeof parsed.modelSeries === "string" && parsed.modelSeries.length > 0) {
      updates.modelSeries = parsed.modelSeries.slice(0, 200);
    }

    // testModeEntry: text — only fill if AI returned a real string (not "null")
    if (isMissing(row.testModeEntry) && typeof parsed.testModeEntry === "string" && parsed.testModeEntry.length > 5 && parsed.testModeEntry.toLowerCase() !== "null") {
      updates.testModeEntry = parsed.testModeEntry.slice(0, 400);
    }

    // manualReference: text — same guard
    if (isMissing(row.manualReference) && typeof parsed.manualReference === "string" && parsed.manualReference.length > 3 && parsed.manualReference.toLowerCase() !== "null") {
      updates.manualReference = parsed.manualReference.slice(0, 200);
    }

    // Skip the row if AI returned nothing actually new
    if (Object.keys(updates).length === 1) {
      return { ok: false, reason: "AI returned no new data for this row" };
    }

    await db.update(diagnosticCodes).set(updates).where(eq(diagnosticCodes.id, row.id));
    return { ok: true };
  } catch (e: any) {
    return { ok: false, reason: e?.message || String(e) };
  }
}

async function pool<T>(items: T[], n: number, worker: (t: T) => Promise<void>) {
  let i = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < items.length) {
        const idx = i++;
        await worker(items[idx]);
      }
    }),
  );
}

(async () => {
  if (!process.env.OPENAI_API_KEY) {
    console.error("OPENAI_API_KEY not set");
    process.exit(1);
  }
  console.log("[enrich] querying rows that need enrichment…");

  // Fetch rows where ANY of the deep fields is still missing
  const conditions = [
    isNull(diagnosticCodes.requiredParts),
    isNull(diagnosticCodes.repairTechniques),
    isNull(diagnosticCodes.fixSuccessRate),
    isNull(diagnosticCodes.modelSeries),
    sql`(${diagnosticCodes.partsWithPricing} IS NULL OR ${diagnosticCodes.partsWithPricing}::text = '[]')`,
  ];
  let q = db.select().from(diagnosticCodes).where(or(...conditions));
  if (onlyManufacturer) q = q.where(eq(diagnosticCodes.manufacturer, onlyManufacturer)) as any;
  const rows: Row[] = limitArg > 0 ? await (q as any).limit(limitArg) : await q;

  console.log(`[enrich] ${rows.length} rows to enrich · model=${MODEL} · concurrency=${CONCURRENCY}`);

  let done = 0, ok = 0, fail = 0;
  const t0 = Date.now();
  await pool(rows, CONCURRENCY, async (row) => {
    const r = await enrichRow(row);
    done++;
    if (r.ok) ok++;
    else fail++;
    if (done % 50 === 0) {
      const sec = ((Date.now() - t0) / 1000).toFixed(0);
      console.log(`  …${done}/${rows.length} (ok=${ok} fail=${fail}) ${sec}s elapsed`);
    }
  });

  const sec = ((Date.now() - t0) / 1000).toFixed(0);
  console.log(`\n[enrich] DONE: ${ok}/${rows.length} succeeded · ${fail} skipped/failed · ${sec}s · model=${MODEL}`);
  process.exit(0);
})();
