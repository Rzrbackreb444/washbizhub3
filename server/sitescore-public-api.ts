/**
 * SiteScore Public API (v1) — horizontal scoring for any US address, any vertical.
 *
 * Auth: Bearer <api_key> against whiteLabelApiKeys (atomic quota, usage logs,
 *       rate-limit headers — see api-auth-middleware.ts).
 *
 * Endpoints:
 *   POST /sitescore/score      1 credit  — overall score + grade + subscores
 *   POST /sitescore/analyze    3 credits — full report incl. facts + narrative
 *
 * Permissions:
 *   sitescore:score   — required for /score
 *   sitescore:analyze — required for /analyze
 *
 * Caching: same 24h Redis cache as the widget endpoint, separate key namespace.
 * No mock data anywhere — failures fail closed with sanitized messages.
 */

import { Router, type Response } from "express";
import { z } from "zod";
import crypto from "crypto";
import { runSiteScore } from "./sitescore-engine";
import { type UseCaseId } from "./sitescore-use-cases";
import { authenticateApiKey, checkPermission, type AuthenticatedRequest } from "./api-auth-middleware";
import { getRedis } from "./redis-connection";

const router = Router();

const CACHE_TTL_SECONDS = 60 * 60 * 24; // 24h, matches widget cache TTL

const VERTICALS = [
  "restaurant", "retail", "coffee", "gym", "daycare",
  "dispensary", "real_estate", "salon", "laundromat", "general",
] as const;

const inputSchema = z.object({
  address: z.string().min(3, "address is required").max(500),
  useCase: z.enum(VERTICALS).optional().default("general"),
});

function cacheKey(useCase: string, address: string): string {
  const norm = address.trim().toLowerCase().replace(/\s+/g, " ");
  const h = crypto.createHash("sha256").update(`${useCase}:${norm}`).digest("hex");
  return `sitescore:public:v1:${h}`;
}

async function getCached(key: string): Promise<any | null> {
  try {
    const r = getRedis();
    if (!r) return null;
    const v = await r.get(key);
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
}

async function setCached(key: string, data: any): Promise<void> {
  try {
    const r = getRedis();
    if (!r) return;
    await r.setEx(key, CACHE_TTL_SECONDS, JSON.stringify(data));
  } catch {
    /* cache is best-effort */
  }
}

/**
 * POST /sitescore/score
 *
 * Lightweight: returns just the headline grade/score + subscores + key facts.
 * Suitable for high-volume use (broker comps lists, MLS map pins, etc).
 */
router.post(
  "/sitescore/score",
  authenticateApiKey,
  async (req: AuthenticatedRequest, res: Response) => {
    const apiKey = req.apiKey!;
    if (!checkPermission(apiKey, "sitescore:score")) {
      return res.status(403).json({
        error: "forbidden",
        message: "API key does not have 'sitescore:score' permission",
      });
    }

    const parsed = inputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "validation_error",
        message: "Invalid request body",
        details: parsed.error.errors.map((e) => ({ field: e.path.join("."), message: e.message })),
      });
    }
    const { address, useCase } = parsed.data;

    (req as any)._creditsUsed = 1;

    const ck = cacheKey(useCase, address);
    const cached = await getCached(ck);
    if (cached) {
      return res.json({ ...cached, cached: true });
    }

    try {
      const report = await runSiteScore(address, useCase as UseCaseId);
      const payload = {
        success: true,
        data: {
          address: report.formattedAddress,
          coordinates: { lat: report.lat, lng: report.lng },
          useCase: report.useCase,
          useCaseLabel: report.useCaseLabel,
          score: report.overallScore,
          grade: report.grade,
          gradeColor: report.gradeColor,
          confidence: report.confidenceInterval.confidence,
          confidenceInterval: report.confidenceInterval,
          dataCoverage: report.dataCoverage,
          subscores: report.subscores,
        },
        credits: { used: 1 },
        poweredBy: "SiteScore by WashBizHub",
        generatedAt: report.generatedAt,
        cached: false,
      };
      await setCached(ck, payload);
      return res.json(payload);
    } catch (err: any) {
      const raw = String(err?.message || "");
      const isGeocode = raw.toLowerCase().includes("geocode") || raw.toLowerCase().includes("address");
      console.error("[sitescore-api/score] failed:", err);
      if (isGeocode) {
        return res.status(422).json({
          error: "invalid_address",
          message: "Could not locate that address. Please use a complete US address.",
        });
      }
      return res.status(500).json({
        error: "internal_error",
        message: "SiteScore is temporarily unavailable. Try again shortly.",
      });
    }
  },
);

/**
 * POST /sitescore/analyze
 *
 * Full report: subscores + every fact + AI narrative + anchor tenants +
 * data gaps + hard-rule flags. Intended for due-diligence / acquisition flows.
 */
router.post(
  "/sitescore/analyze",
  authenticateApiKey,
  async (req: AuthenticatedRequest, res: Response) => {
    const apiKey = req.apiKey!;
    if (!checkPermission(apiKey, "sitescore:analyze")) {
      return res.status(403).json({
        error: "forbidden",
        message: "API key does not have 'sitescore:analyze' permission",
      });
    }

    const parsed = inputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "validation_error",
        message: "Invalid request body",
        details: parsed.error.errors.map((e) => ({ field: e.path.join("."), message: e.message })),
      });
    }
    const { address, useCase } = parsed.data;

    (req as any)._creditsUsed = 3;

    const ck = `${cacheKey(useCase, address)}:full`;
    const cached = await getCached(ck);
    if (cached) {
      return res.json({ ...cached, cached: true });
    }

    try {
      const report = await runSiteScore(address, useCase as UseCaseId);
      const payload = {
        success: true,
        data: report,
        credits: { used: 3 },
        cached: false,
      };
      await setCached(ck, payload);
      return res.json(payload);
    } catch (err: any) {
      const raw = String(err?.message || "");
      const isGeocode = raw.toLowerCase().includes("geocode") || raw.toLowerCase().includes("address");
      console.error("[sitescore-api/analyze] failed:", err);
      if (isGeocode) {
        return res.status(422).json({
          error: "invalid_address",
          message: "Could not locate that address. Please use a complete US address.",
        });
      }
      return res.status(500).json({
        error: "internal_error",
        message: "SiteScore is temporarily unavailable. Try again shortly.",
      });
    }
  },
);

/**
 * GET /sitescore/use-cases — public discovery endpoint, no auth required.
 * Lets API consumers discover the legal `useCase` values without reading docs.
 */
router.get("/sitescore/use-cases", (_req, res) => {
  res.json({
    useCases: VERTICALS.map((id) => ({ id })),
  });
});

export default router;
