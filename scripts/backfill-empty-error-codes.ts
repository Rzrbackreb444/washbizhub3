import { db } from "../server/db";
import { diagnosticCodes } from "../shared/schema";
import { eq, or, isNull, sql } from "drizzle-orm";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const MODEL = "gpt-4o-mini";
const CONCURRENCY = 12;
const limitArg = Number(
  process.argv.find((a) => a.startsWith("--limit="))?.split("=")[1] ?? 0,
);

type Row = typeof diagnosticCodes.$inferSelect;

function buildPrompt(row: Row): string {
  const m = row.manufacturer || "Unknown";
  const c = row.code;
  const t = row.title || `${m} ${c}`;
  const d = row.description || "";
  const mt = row.machineType || "washer";
  return `You are a senior commercial laundromat technician with 20 years of field experience.

Generate accurate, practical service info for this error code:

Manufacturer: ${m}
Code: ${c}
Machine type: ${mt}
Title: ${t}
Existing description: ${d}

Return ONLY valid JSON (no markdown fences) with this exact shape:
{
  "possibleCauses": ["cause 1 (1 short sentence)", "cause 2", "..."],
  "troubleshootingSteps": ["step 1 (imperative, 1 sentence)", "step 2", "..."],
  "severity": "low" | "medium" | "high" | "critical",
  "skillLevel": "beginner" | "intermediate" | "advanced",
  "estimatedRepairTimeMinutes": 30,
  "quickFix": "one-sentence safe quick fix the operator can try first, or null"
}

Constraints:
- 3-6 possibleCauses, 3-7 troubleshootingSteps.
- Mention specific components by name (drain pump, pressure switch, door interlock, control board, etc.).
- Steps must be safe — always include a "disconnect power before servicing" step when applicable.
- If the code is genuinely unknown to you, return possibleCauses with the single entry "Code not in public manufacturer documentation — escalate to ${m} service line." and troubleshootingSteps with the single entry "Capture model + serial + flashing light pattern, then contact ${m} technical support." Do NOT make up plausible-sounding nonsense.
- Output JSON ONLY, no preamble, no fences.`;
}

async function fillRow(row: Row): Promise<{ ok: boolean; reason?: string }> {
  try {
    const completion = await openai.chat.completions.create({
      model: MODEL,
      messages: [{ role: "user", content: buildPrompt(row) }],
      response_format: { type: "json_object" },
      temperature: 0.2,
    });
    const raw = completion.choices[0]?.message?.content?.trim();
    if (!raw) return { ok: false, reason: "empty AI response" };
    const parsed = JSON.parse(raw);
    const causes: string[] = Array.isArray(parsed.possibleCauses) ? parsed.possibleCauses : [];
    const steps: string[] = Array.isArray(parsed.troubleshootingSteps) ? parsed.troubleshootingSteps : [];
    if (causes.length < 1 || steps.length < 1) return { ok: false, reason: "AI returned empty arrays" };
    const sev = ["low", "medium", "high", "critical"].includes(parsed.severity) ? parsed.severity : "medium";
    const skill = ["beginner", "intermediate", "advanced"].includes(parsed.skillLevel) ? parsed.skillLevel : "intermediate";
    const eta = Number.isFinite(parsed.estimatedRepairTimeMinutes) ? Math.max(5, Math.min(480, parsed.estimatedRepairTimeMinutes)) : 30;
    const quickFix = typeof parsed.quickFix === "string" && parsed.quickFix.length > 0 ? parsed.quickFix : null;

    const updates: any = {
      possibleCauses: causes.slice(0, 8),
      troubleshootingSteps: steps.slice(0, 10),
      severity: sev,
      skillLevel: skill,
      estimatedRepairTime: eta,
      updatedAt: new Date(),
    };
    if (quickFix && !row.quickFix) updates.quickFix = quickFix;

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
  console.log("[backfill] querying empty rows…");
  const baseQuery = db
    .select()
    .from(diagnosticCodes)
    .where(or(isNull(diagnosticCodes.possibleCauses), isNull(diagnosticCodes.troubleshootingSteps)));
  const rows: Row[] = limitArg > 0 ? await baseQuery.limit(limitArg) : await baseQuery;
  console.log(`[backfill] ${rows.length} rows to process · model=${MODEL} · concurrency=${CONCURRENCY}`);

  let done = 0,
    ok = 0,
    fail = 0;
  const t0 = Date.now();
  await pool(rows, CONCURRENCY, async (row) => {
    const r = await fillRow(row);
    done++;
    if (r.ok) ok++;
    else {
      fail++;
      console.warn(`  ✗ ${row.manufacturer}/${row.code}: ${r.reason}`);
    }
    if (done % 25 === 0) {
      const sec = ((Date.now() - t0) / 1000).toFixed(0);
      console.log(`  …${done}/${rows.length} (ok=${ok} fail=${fail}) ${sec}s elapsed`);
    }
  });

  const sec = ((Date.now() - t0) / 1000).toFixed(0);
  console.log(`\n[backfill] DONE: ${ok}/${rows.length} succeeded · ${fail} failed · ${sec}s · model=${MODEL}`);
  console.log(
    "[backfill] verify with:  psql $DATABASE_URL -tAc \"SELECT 'remaining NULL: ' || COUNT(*) FROM diagnostic_codes WHERE possible_causes IS NULL OR troubleshooting_steps IS NULL;\"",
  );
  process.exit(0);
})();
