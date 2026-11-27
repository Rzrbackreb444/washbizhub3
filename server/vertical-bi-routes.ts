/**
 * /api/vertical-bi/* — Vertical BI Routes
 *
 * Layered scoring: SiteScore horizontal engine (8 universal subscores) +
 * Vertical Expert Pack (8-15 industry-specific factors) → unified A / B / C
 * / Needs Work grade. One code path serves laundromat, coffee, and any
 * future vertical pack.
 */
import { Router, type Request, type Response, type NextFunction } from "express";
import { z } from "zod";
import { runSiteScore } from "./sitescore-engine";
import { getUseCaseConfig } from "./sitescore-use-cases";
import { getExpertPack, listSupportedVerticals } from "./expert-packs";
import type {
  VerticalBIResult,
  VerticalScoreSubscoreBreakdown,
  VerticalInputs,
} from "./expert-packs/types";
import { getGrade } from "../shared/cleanbi-grades";

const router = Router();

/**
 * Tenant → allowed verticals map. Each WashBizHub-style tenant is a
 * single-industry brand; we never cross-show a coffee operator a laundromat
 * pack, or vice versa.
 *
 * Keyed by tenant.slug (set by tenant-middleware.ts from request host).
 * Unmapped/missing tenant → all packs (dev/staging fallback).
 *
 * Add a vertical-only brand here when you launch it (e.g. coffeebi → ["coffee"]).
 */
const TENANT_VERTICALS: Record<string, string[]> = {
  washbizhub: [
    "laundromat",
    "opl",
    "coffee",
    "restaurant",
    "auto_repair",
    "body_shop",
    "hotel",
    "gym",
    "dry_cleaner",
    "salon",
    "convenience_store",
  ],
  // coffeebi: ["coffee"], // when CoffeeBI launches on its own domain
};

function allowedVerticalsFor(req: Request): string[] | null {
  const slug = (req as any).tenant?.slug;
  if (slug && TENANT_VERTICALS[slug]) return TENANT_VERTICALS[slug];
  return null; // null = all packs allowed (dev / unbranded surface)
}

/**
 * Per-IP HTTP rate limiter for the expensive /score endpoint.
 * runSiteScore() calls Google Geocoding + Places + Census, which are paid /
 * quota-limited. This guards against scraping and runaway cost amplification.
 *
 * Window: 1 hour, max 20 requests per IP. Authenticated users get 60.
 * Authoritative limit lives here — DO NOT rely on frontend gating.
 */
const SCORE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const SCORE_LIMIT_ANON = 20;
const SCORE_LIMIT_AUTH = 60;
const ipBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimitScore(req: Request, res: Response, next: NextFunction) {
  const ip =
    (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
    req.ip ||
    "unknown";
  const isAuthed = !!(req as any).session?.userId;
  const limit = isAuthed ? SCORE_LIMIT_AUTH : SCORE_LIMIT_ANON;
  const now = Date.now();
  const bucket = ipBuckets.get(ip);
  if (!bucket || bucket.resetAt < now) {
    ipBuckets.set(ip, { count: 1, resetAt: now + SCORE_LIMIT_WINDOW_MS });
    return next();
  }
  if (bucket.count >= limit) {
    const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
    res.setHeader("Retry-After", String(retryAfter));
    return res.status(429).json({
      error: "rate_limited",
      message: `Too many score requests from this IP. Limit ${limit}/hour. ${
        isAuthed ? "" : "Sign in for higher limits. "
      }Retry in ${retryAfter}s.`,
    });
  }
  bucket.count++;
  next();
}

// Periodic GC so the Map doesn't grow unbounded
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of ipBuckets) if (v.resetAt < now) ipBuckets.delete(k);
}, 10 * 60 * 1000).unref();

const ScoreInput = z.object({
  address: z.string().min(3).max(500),
  vertical: z.string().min(1),
  // Optional vertical-specific operational/financial inputs (any subset of
  // the pack's factor ids). Server scores missing inputs as 50 (neutral).
  inputs: z.record(z.union([z.number(), z.boolean(), z.null()])).optional(),
});

router.get("/verticals", (req: Request, res: Response) => {
  const allowed = allowedVerticalsFor(req);
  const all = listSupportedVerticals();
  const verticals = allowed ? all.filter((v) => allowed.includes(v.id)) : all;
  res.json({ verticals });
});

router.post("/score", rateLimitScore, async (req: Request, res: Response) => {
  const parsed = ScoreInput.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "validation_error",
      message: "Invalid request body",
      details: parsed.error.errors,
    });
  }
  const { address, vertical, inputs } = parsed.data;

  const pack = getExpertPack(vertical as any);
  if (!pack) {
    return res.status(404).json({
      error: "vertical_not_supported",
      message: `No Vertical Expert Pack registered for "${vertical}". Available: ${listSupportedVerticals().map((v) => v.id).join(", ")}`,
    });
  }
  // Tenant-aware guard: reject verticals not allowed on this brand surface.
  const allowed = allowedVerticalsFor(req);
  if (allowed && !allowed.includes(vertical)) {
    return res.status(403).json({
      error: "vertical_not_available_on_this_brand",
      message: `The "${vertical}" pack is not available on this site. Available here: ${allowed.join(", ")}.`,
    });
  }

  let report;
  try {
    report = await runSiteScore(address, pack.vertical);
  } catch (err: any) {
    return res.status(422).json({
      error: "sitescore_failed",
      message: err?.message || "Could not score this address.",
    });
  }

  // Combine horizontal subscores using the SiteScore engine's pre-computed
  // overall (already weighted per UseCaseConfig).
  const horizontalScore = report.overallScore;

  // Score every vertical factor.
  const userInputs: VerticalInputs = inputs ?? {};
  const inputGaps: string[] = [];
  const verticalFactors: VerticalScoreSubscoreBreakdown[] = pack.factors.map((f) => {
    const raw = userInputs[f.id] ?? null;
    const hasInput = raw !== null && raw !== undefined;
    if (!hasInput) inputGaps.push(`${f.label} not provided — used neutral default (50).`);
    const score = pack.scoreFactor(f.id, raw);
    return {
      factorId: f.id,
      label: f.label,
      weight: f.weight,
      rawValue: hasInput ? (raw as number | boolean) : null,
      score,
      weightedContribution: Math.round(score * f.weight * 100) / 100,
      benchmark: f.benchmark,
      hasInput,
    };
  });

  // Vertical pack score = sum(score * weight) / sum(weight) → 0-100
  const totalVerticalWeight = pack.factors.reduce((s, f) => s + f.weight, 0);
  const verticalScoreRaw = verticalFactors.reduce(
    (s, x) => s + x.score * x.weight,
    0
  );
  const verticalScore = Math.round((verticalScoreRaw / totalVerticalWeight) * 10) / 10;

  // Final blended score per pack's horizontalWeight contract.
  const overallScore = Math.round(
    horizontalScore * pack.horizontalWeight + verticalScore * (1 - pack.horizontalWeight)
  );
  const grade = getGrade(overallScore);

  const result: VerticalBIResult = {
    vertical: pack.vertical,
    brandName: pack.brandName,
    packVersion: pack.packVersion,
    address,
    formattedAddress: report.formattedAddress,
    overallScore,
    grade,
    horizontal: report.subscores,
    horizontalScore,
    verticalFactors,
    verticalScore,
    inputGaps,
    dataGaps: report.dataGaps,
    hardRuleFlags: report.hardRuleFlags,
    painPoints: pack.painPoints,
    headlineKpis: pack.headlineKpis,
    poweredBy: "WashBizHub",
    generatedAt: new Date().toISOString(),
  };

  res.json({ success: true, data: result });
});

export default router;
