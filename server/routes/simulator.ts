/**
 * Run-My-Laundromat Simulator — HTTP routes.
 *
 *   GET  /api/simulator/samples      → list of 3 demo scenarios for the picker
 *   POST /api/simulator/run-demo     → anon-friendly: runs a sample inline,
 *                                       returns full SimulationResult (no DB)
 *   POST /api/simulator/run          → authed-or-anon: persists scenario,
 *                                       returns slug + result
 *   GET  /api/simulator/:slug        → fetch saved scenario (owner / share /
 *                                       showcase)
 */

import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { randomBytes } from "crypto";
import { db } from "../db";
import { simulationScenarios, leads } from "@shared/schema";
import { and, eq, or, sql } from "drizzle-orm";
import { getUserId } from "../services/unified-auth";
import { runSimulation, runMonteCarlo } from "../simulator/engine";
import { SAMPLE_SCENARIOS, getSample } from "../simulator/sample-scenarios";
import type { SimulationInput } from "../simulator/types";
import { buildLenderNarrativePDF } from "../simulator/lender-narrative-pdf";
import { categoryRateLimiter } from "../middleware/rate-limit";
import { enforceFreeQuota, peekQuota, hashIp } from "../lib/quota";

const router = Router();

// ─── Rate limiters (per-IP / per-user) ───────────────────────────────────
// run-demo / run    → calculator bucket (30/min general, sane for sliders)
// lender-pdf        → export bucket    (5/min anon, 20/min premium — PDF is heavy)
const simRunLimiter = categoryRateLimiter("calculator");
const simPdfLimiter = categoryRateLimiter("export");

// Free-tier caps for anonymous callers (signed-in users bypass).
//
// FUNNEL DOCTRINE — Simulator is the buyer's-gauntlet step 2. After 2 fresh
// sample runs, the engine is "proven" and we capture the email to enter the
// nurture pipeline (free → Memo → SBA → Pro/Academy). Once unlocked, we
// allow generous continued exploration without re-prompting.
//
//   run-demo (fresh sample picker):
//     - ungated IP            → 2 runs / week  (then 402 email_gate_required)
//     - email-unlocked IP     → 50 runs / week (then 402 hard cap)
//   run (sensitivity, owner-op, save):
//     - 70 runs / week regardless — the user is already engaged in a session
//       and slider re-runs are part of the experience we promise.
//   lender-pdf:
//     - 3 / week (anon) — PDF generation is the most expensive call.
const ANON_RUN_DEMO_GATED_LIMIT = 2;       // free sample-picker runs before email
const ANON_RUN_DEMO_UNLOCKED_LIMIT = 50;   // sample-picker cap after email
const ANON_RUN_WEEKLY_LIMIT = 70;          // sensitivity-slider / owner-op cap
const ANON_PDF_DAILY_LIMIT = 3;

function getReqIp(req: Request): string {
  return (
    (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
    req.socket.remoteAddress ||
    "unknown"
  );
}

function newSlug(prefix = "sim"): string {
  return `${prefix}-${randomBytes(5).toString("hex")}`;
}
function newShareToken(): string {
  return randomBytes(16).toString("hex");
}

/** Picker payload — strip the heavy `input.machines` array, just send the meta. */
router.get("/samples", (_req: Request, res: Response) => {
  res.json({
    samples: SAMPLE_SCENARIOS.map((s) => ({
      id: s.id,
      audience: s.audience,
      title: s.title,
      blurb: s.blurb,
      hook: s.hook,
      addressLabel: s.input.addressLabel,
      sqFt: s.input.sqFt,
      cleanbiScore: s.input.cleanbiScore,
      washerCount: s.input.machines.filter((m) => m.kind === "washer").length,
      dryerCount: s.input.machines.filter((m) => m.kind === "dryer").length,
    })),
  });
});

const runDemoSchema = z.object({
  sampleId: z.string().min(1),
});

/** Has this IP already exchanged an email for unlimited simulator access?
 *  Cheap peek (no write) against the usageQuotas row keyed by the same hashed
 *  IP. Any non-zero count == this IP has unlocked at least once this month. */
async function isSimulatorEmailUnlocked(ipHash: string): Promise<boolean> {
  const q = await peekQuota({
    feature: "simulator_email_unlock",
    identifier: `ip:${ipHash}`,
    period: "month",
    limit: 100, // generous — we only care that count > 0
  });
  return q.count > 0;
}

router.post("/run-demo", simRunLimiter, async (req: Request, res: Response) => {
  const parsed = runDemoSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "invalid_body", issues: parsed.error.format() });
  }
  const sample = getSample(parsed.data.sampleId);
  if (!sample) {
    return res.status(404).json({ error: "sample_not_found" });
  }

  // FUNNEL GATE — anonymous users get 2 fresh sample runs, then we ask for
  // an email to keep going. Signed-in users bypass entirely. The "unlocked"
  // state is per-hashed-IP per-calendar-month, so a single email submission
  // gives the same IP unlimited (50/wk) runs for the rest of the month.
  const userId = getUserId(req);
  if (!userId) {
    const ipHash = hashIp(getReqIp(req));
    const unlocked = await isSimulatorEmailUnlocked(ipHash);
    const limit = unlocked ? ANON_RUN_DEMO_UNLOCKED_LIMIT : ANON_RUN_DEMO_GATED_LIMIT;

    const q = await enforceFreeQuota({
      feature: "simulator_run_demo",
      identifier: `ip:${ipHash}`,
      period: "week",
      limit,
    });
    if (!q.allowed) {
      // Two distinct 402 shapes so the client can decide between
      //   (a) showing the email-capture modal (gated, soft wall)
      //   (b) showing the sign-in CTA (already unlocked, hit hard cap)
      if (!unlocked) {
        return res.status(402).json({
          error: "email_gate_required",
          emailGate: true,
          message:
            "You've used your 2 free preview runs. Drop an email to keep exploring — we'll send the Memo cheat-sheet too.",
          freeLimit: ANON_RUN_DEMO_GATED_LIMIT,
        });
      }
      return res.status(402).json({
        error: "quota_exceeded",
        message:
          "Free weekly limit reached. Sign in for unlimited simulator runs.",
        upgradeHref: "/api/login",
      });
    }
  }

  const result = runSimulation(sample.input);
  res.json({
    sampleId: sample.id,
    title: sample.title,
    audience: sample.audience,
    input: sample.input,
    result,
  });
});

// ─── Email-capture gate ───────────────────────────────────────────────────
// Anonymous user submits an email after burning their 2 free run-demo runs.
// We:
//   1. validate email shape
//   2. upsert a `leads` row (source=simulator-gate, persona=buyer) so the
//      welcome-drip / Memo cross-sell sequences can attribute and target
//   3. write a usageQuotas row for `simulator_email_unlock` keyed by this
//      IP hash — flips the IP into the "unlocked" state for the rest of
//      the calendar month so subsequent /run-demo calls get 50/wk instead
//      of 2/wk and never see the modal again on this device
const unlockSchema = z.object({
  email: z.string().email().max(254),
  name: z.string().max(200).optional(),
  clientId: z.string().max(64).optional(),
  utmSource: z.string().max(100).optional(),
  utmMedium: z.string().max(100).optional(),
  utmCampaign: z.string().max(100).optional(),
});

router.post("/unlock-email", simRunLimiter, async (req: Request, res: Response) => {
  try {
    const parsed = unlockSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "invalid_email", issues: parsed.error.format() });
    }
    const { email, name, clientId, utmSource, utmMedium, utmCampaign } = parsed.data;
    const normalizedEmail = email.trim().toLowerCase();
    const ipHash = hashIp(getReqIp(req));

    // Atomic upsert keyed by (email, source) — relies on the partial unique
    // index `leads_email_source_uniq`. Concurrent double-submits collapse to
    // a single row; the conflict branch just refreshes lastActivityAt so we
    // know the user re-engaged the gate.
    await db
      .insert(leads)
      .values({
        name: (name || normalizedEmail.split("@")[0]).slice(0, 200),
        email: normalizedEmail,
        source: "simulator-gate",
        persona: "buyer",
        tags: ["simulator", "free-tool-gated"],
        emailSubscribed: true,
        clientId: clientId || null,
        utmSource: utmSource || null,
        utmMedium: utmMedium || null,
        utmCampaign: utmCampaign || null,
        leadScore: 25, // higher than passive newsletter — proven Simulator intent
        conversionStatus: "engaged",
        lastActivityAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [leads.email, leads.source],
        set: {
          lastActivityAt: new Date(),
          updatedAt: new Date(),
        },
      });

    // Mark this IP as unlocked for the current calendar month. uniqueKey =
    // email so the same email submitting twice from the same IP doesn't
    // inflate the count. limit=100 lets multiple distinct emails through
    // (shared NAT / household) without ever blocking.
    await enforceFreeQuota({
      feature: "simulator_email_unlock",
      identifier: `ip:${ipHash}`,
      period: "month",
      limit: 100,
      uniqueKey: normalizedEmail,
    });

    return res.json({
      ok: true,
      unlocked: true,
      newLimit: ANON_RUN_DEMO_UNLOCKED_LIMIT,
    });
  } catch (err) {
    console.error("[simulator/unlock-email] failed:", err);
    return res.status(500).json({ error: "unlock_failed" });
  }
});

const finiteNum = (min: number, max: number) =>
  z.number().refine((n) => Number.isFinite(n) && n >= min && n <= max, {
    message: `must be a finite number between ${min} and ${max}`,
  });

const machineSchema = z.object({
  id: z.string().min(1).max(32),
  kind: z.enum(["washer", "dryer"]),
  capacityLb: finiteNum(10, 200),
  brand: z.string().max(64).optional(),
  model: z.string().max(64).optional(),
  ageYears: finiteNum(0, 40),
  x: finiteNum(0, 80),
  y: finiteNum(0, 80),
  vendPrice: finiteNum(0.25, 50).optional(),
});

const contractSchema = z.object({
  id: z.string().min(1).max(32),
  name: z.string().min(1).max(120),
  monthlyRevenue: finiteNum(0, 1_000_000),
  monthlyLbs: finiteNum(0, 1_000_000),
  netTermsDays: finiteNum(0, 180),
});

const inputSchema = z.object({
  audience: z.enum(["buyer", "builder", "operator"]),
  addressLabel: z.string().min(1).max(200),
  lat: finiteNum(-90, 90).optional(),
  lng: finiteNum(-180, 180).optional(),
  sqFt: finiteNum(200, 50000),
  cleanbiScore: finiteNum(0, 100),
  machines: z.array(machineSchema).min(1).max(200),
  avgVendPrice: finiteNum(0.5, 50),
  dryerPricePerMin: finiteNum(0.005, 0.5).optional(),
  avgDryCycleMin: finiteNum(10, 90).optional(),
  operatingMode: z.enum(["self-serve", "hybrid", "full-service", "opl"]).optional(),
  region: z.enum(["northeast", "southeast", "midwest", "southwest", "west", "pacific"]).optional(),
  monthlyOpex: finiteNum(0, 500_000).optional(),
  // v2 OPEX breakdown
  rentPerSqFtAnnual: finiteNum(0, 200).optional(),
  ftes: finiteNum(0, 100).optional(),
  hourlyWage: finiteNum(7.25, 150).optional(),
  insuranceAnnual: finiteNum(0, 500_000).optional(),
  cardProcessingPct: finiteNum(0, 0.10).optional(),
  cardSharePct: finiteNum(0, 1).optional(),
  otherOpexAnnual: finiteNum(0, 500_000).optional(),
  effectiveTaxRatePct: finiteNum(0, 0.55).optional(),
  // WDF
  wdfLbsPerDay: finiteNum(0, 20_000).optional(),
  wdfRevPerLb: finiteNum(0.5, 6).optional(),
  wdfDaysPerYear: finiteNum(180, 365).optional(),
  // Commercial
  contracts: z.array(contractSchema).max(50).optional(),
  // Working capital / environmental
  daysSalesOutstanding: finiteNum(0, 180).optional(),
  workingCapitalAprPct: finiteNum(0, 0.30).optional(),
  environmentalBodSurchargePct: finiteNum(0, 1).optional(),
  // Real estate
  ownsRealEstate: z.boolean().optional(),
  realEstateValue: finiteNum(0, 50_000_000).optional(),
  buildingValue: finiteNum(0, 50_000_000).optional(),
  buildingAppreciationPct: finiteNum(0, 0.15).optional(),
  // Equipment
  equipmentBasis: finiteNum(0, 20_000_000).optional(),
  // Capital stack
  annualDebtService: finiteNum(0, 10_000_000),
  totalInvestment: finiteNum(0, 50_000_000),
  // Owner-Operator mode (zeros 1 FTE labor and surfaces SDE)
  ownerOperator: z.boolean().optional(),
});

const runSchema = z.object({
  audience: z.enum(["buyer", "builder", "operator"]),
  input: inputSchema,
  /** If true, persist to DB. Anon callers can pass false to just compute. */
  save: z.boolean().optional().default(true),
});

router.post("/run", simRunLimiter, async (req: Request, res: Response) => {
  try {
    const parsed = runSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "invalid_body", issues: parsed.error.format() });
    }
    const { input, save } = parsed.data;
    const userId = getUserId(req);

    // Anonymous weekly quota (per-hashed-IP) — engine + DB write are not free.
    // This is the slider/owner-op/save endpoint; once a user is in a session
    // we let them play freely up to 70/wk regardless of email-gate state.
    if (!userId) {
      const q = await enforceFreeQuota({
        feature: "simulator_run",
        identifier: `ip:${hashIp(getReqIp(req))}`,
        period: "week",
        limit: ANON_RUN_WEEKLY_LIMIT,
      });
      if (!q.allowed) {
        return res.status(402).json({
          error: "quota_exceeded",
          message: "You've hit the free simulator limit. Sign in for unlimited runs.",
          upgradeHref: "/api/login",
        });
      }
    }

    const result = runSimulation(input);

    if (!save) return res.json({ slug: null, shareToken: null, result });

    const slug = newSlug();
    const shareToken = newShareToken();
    const [row] = await db
      .insert(simulationScenarios)
      .values({
        slug,
        userId,
        audience: parsed.data.audience,
        address: input.addressLabel,
        lat: input.lat ?? null,
        lng: input.lng ?? null,
        status: "ready",
        input,
        result,
        shareToken,
        purchaseSource: userId ? "pro" : "free",
        generatedAt: new Date(),
      })
      .returning();

    res.json({ slug: row.slug, shareToken: row.shareToken, result });
  } catch (err) {
    console.error("[simulator/run] failed:", err);
    res.status(500).json({ error: "simulator_failed" });
  }
});

/**
 * POST /api/simulator/run-monte-carlo
 *
 * Re-runs the engine N times with perturbed inputs (vend price, customer
 * demand, WDF lbs, rent) and returns P10/P50/P90 confidence bands on
 * Year-1 NOI and DSCR, plus the % of iterations that would clear SBA
 * underwriting. Returns the baseline result with `monteCarlo` populated.
 *
 * Cost ≈ 120 engine runs (~600ms CPU). Counted against the simulator_run
 * weekly bucket so a curious anon can't burn a server.
 */
const monteCarloSchema = z.object({
  input: inputSchema,
  iterations: z.number().int().min(60).max(300).optional(),
});

router.post("/run-monte-carlo", simRunLimiter, async (req: Request, res: Response) => {
  try {
    const parsed = monteCarloSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "invalid_body", issues: parsed.error.format() });
    }
    const userId = getUserId(req);
    if (!userId) {
      const q = await enforceFreeQuota({
        feature: "simulator_run",
        identifier: `ip:${hashIp(getReqIp(req))}`,
        period: "week",
        limit: ANON_RUN_WEEKLY_LIMIT,
      });
      if (!q.allowed) {
        return res.status(402).json({
          error: "quota_exceeded",
          message: "You've hit the free simulator limit. Sign in for unlimited runs.",
          upgradeHref: "/api/login",
        });
      }
    }
    const { result, bands } = runMonteCarlo(
      parsed.data.input as SimulationInput,
      parsed.data.iterations ?? 120,
    );
    res.json({ result, bands });
  } catch (err) {
    console.error("[simulator/run-monte-carlo] failed:", err);
    res.status(500).json({ error: "monte_carlo_failed" });
  }
});

/**
 * POST /api/simulator/lender-pdf
 *
 * Generates a 3-page Lender Narrative PDF from either:
 *   - { slug, shareToken? }  → loads saved scenario
 *   - { input }              → runs the input inline (no save)
 *
 * Authenticated callers get a clean lender-ready PDF.
 * Anonymous callers get a "PREVIEW" diagonal watermark.
 */
const lenderPdfSchema = z.union([
  z.object({ slug: z.string().min(1).max(64), shareToken: z.string().optional(), preparedFor: z.string().max(120).optional(), preparedBy: z.string().max(120).optional() }),
  z.object({ input: inputSchema, preparedFor: z.string().max(120).optional(), preparedBy: z.string().max(120).optional() }),
]);

router.post("/lender-pdf", simPdfLimiter, async (req: Request, res: Response) => {
  try {
    const parsed = lenderPdfSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "invalid_body", issues: parsed.error.format() });
    }

    const userId = getUserId(req);

    // Anonymous PDF generation is the most expensive call in this file —
    // hard-cap at 3 watermarked previews per IP per week.
    if (!userId) {
      const q = await enforceFreeQuota({
        feature: "simulator_lender_pdf",
        identifier: `ip:${hashIp(getReqIp(req))}`,
        period: "week",
        limit: ANON_PDF_DAILY_LIMIT * 7,
      });
      if (!q.allowed) {
        return res.status(402).json({
          error: "quota_exceeded",
          message: "Free preview limit reached. Sign in for clean lender-ready PDFs.",
          upgradeHref: "/api/login",
        });
      }
    }

    let input: SimulationInput;
    let result;

    if ("slug" in parsed.data) {
      const [row] = await db
        .select()
        .from(simulationScenarios)
        .where(eq(simulationScenarios.slug, parsed.data.slug))
        .limit(1);
      if (!row) return res.status(404).json({ error: "not_found" });

      const isOwner = userId && row.userId === userId;
      const isShare = !!parsed.data.shareToken && parsed.data.shareToken === row.shareToken;
      const isShowcase = row.isShowcase;
      if (!isOwner && !isShare && !isShowcase) {
        return res.status(403).json({ error: "forbidden" });
      }

      input = row.input as SimulationInput;
      result = row.result as ReturnType<typeof runSimulation>;
      // Re-run if result is missing OR if it's a pre-Phase-1 result that
      // pre-dates the equipmentSchedule field (page 3 of the lender PDF
      // depends on it — accessing eq.totalBasisNew on undefined would crash).
      if (!result || !result.equipmentSchedule) result = runSimulation(input);
    } else {
      input = parsed.data.input as SimulationInput;
      result = runSimulation(input);
    }

    const watermark = !userId; // authenticated → clean; anon → preview stamp
    const pdf = buildLenderNarrativePDF(input, result, {
      watermark,
      preparedFor: parsed.data.preparedFor,
      preparedBy: parsed.data.preparedBy,
    });

    const safeAddr = (result.meta.addressLabel || "lender-narrative")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60);
    const filename = `lender-narrative-${safeAddr}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Cache-Control", "private, no-store");
    res.send(pdf);
  } catch (err) {
    console.error("[simulator/lender-pdf] failed:", err);
    res.status(500).json({ error: "lender_pdf_failed" });
  }
});

router.get("/:slug", async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    const shareToken = String(req.query.t ?? "");
    const userId = getUserId(req);

    const [row] = await db
      .select()
      .from(simulationScenarios)
      .where(eq(simulationScenarios.slug, slug))
      .limit(1);

    if (!row) return res.status(404).json({ error: "not_found" });

    const isOwner = userId && row.userId === userId;
    const isShare = !!shareToken && shareToken === row.shareToken;
    const isShowcase = row.isShowcase;

    if (!isOwner && !isShare && !isShowcase) {
      return res.status(403).json({ error: "forbidden" });
    }

    res.json({
      slug: row.slug,
      audience: row.audience,
      address: row.address,
      status: row.status,
      input: row.input,
      result: row.result,
      shareToken: isOwner ? row.shareToken : undefined,
      generatedAt: row.generatedAt,
    });
  } catch (err) {
    console.error("[simulator/:slug] failed:", err);
    res.status(500).json({ error: "fetch_failed" });
  }
});

export default router;
