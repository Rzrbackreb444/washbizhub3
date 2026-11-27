import { Router } from "express";
import {
  runSelfAudit,
  generateImprovementPlan as generateResearchPlan,
  expandManufacturerCoverage,
  runFullExpansion,
  analyzeCompetitor as analyzeCompetitorBasic,
} from "../services/ai-research-engine";
import {
  runFullAudit,
  generateImprovementPlan,
  analyzeCompetitor,
  getMarketIntelligence,
  expandFromResearch,
} from "../services/washbizhub-perfection-engine";
import { importAAdvantageData } from "../scripts/import-aadvantage-codes";
import { z } from "zod";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { requireAuth } from "../services/unified-auth";

const router = Router();

router.get("/audit", requireAuth, async (req, res) => {
  try {
    const audit = await runSelfAudit();
    res.json(audit);
  } catch (error) {
    console.error("[AI Research] Audit error:", error);
    res.status(500).json({ error: "Failed to run self-audit" });
  }
});

router.get("/improvement-plan", requireAuth, async (req, res) => {
  try {
    const plan = await generateImprovementPlan();
    res.json({ plan });
  } catch (error) {
    console.error("[AI Research] Plan error:", error);
    res.status(500).json({ error: "Failed to generate improvement plan" });
  }
});

router.post("/expand/:manufacturer", requireAuth, rateLimitMiddleware(10, 60000, "airesearch-1"), async (req, res) => {
  try {
    const { manufacturer } = req.params;
    const result = await expandManufacturerCoverage(decodeURIComponent(manufacturer));
    res.json(result);
  } catch (error) {
    console.error("[AI Research] Expand error:", error);
    res.status(500).json({ error: "Failed to expand manufacturer" });
  }
});

router.post("/full-expansion", requireAuth, rateLimitMiddleware(10, 60000, "airesearch-2"), async (req, res) => {
  try {
    const result = await runFullExpansion();
    res.json(result);
  } catch (error) {
    console.error("[AI Research] Full expansion error:", error);
    res.status(500).json({ error: "Failed to run full expansion" });
  }
});

router.post("/analyze-competitor", requireAuth, rateLimitMiddleware(10, 60000, "airesearch-3"), async (req, res) => {
  try {
    const competitorSchema = z.object({ name: z.string().min(1, "Competitor name required").max(500) });
    const parsed = competitorSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { name } = parsed.data;
    const result = await analyzeCompetitor(name);
    res.json(result);
  } catch (error) {
    console.error("[AI Research] Competitor analysis error:", error);
    res.status(500).json({ error: "Failed to analyze competitor" });
  }
});

// ==================== PERFECTION ENGINE ROUTES ====================

// INTENTIONALLY PUBLIC: /full-audit powers the anonymous /service-guy-demo
// marketing page. runFullAudit() returns DB-aggregated coverage metrics only —
// no paid LLM calls. DO NOT add requireAuth here without also gating the demo
// page (see client/src/pages/service-guy-demo.tsx). Rate-limited + 5-min in-
// memory cached to defend against scraping/DoS while preserving demo UX.
let __fullAuditCache: { at: number; data: any } | null = null;
const FULL_AUDIT_TTL_MS = 5 * 60 * 1000;
router.get("/full-audit", rateLimitMiddleware(20, 60000, "airesearch-fullaudit"), async (req, res) => {
  try {
    const now = Date.now();
    if (__fullAuditCache && now - __fullAuditCache.at < FULL_AUDIT_TTL_MS) {
      return res.json(__fullAuditCache.data);
    }
    const audit = await runFullAudit();
    __fullAuditCache = { at: now, data: audit };
    res.json(audit);
  } catch (error) {
    console.error("[Perfection Engine] Full audit error:", error);
    res.status(500).json({ error: "Failed to run full audit" });
  }
});

router.get("/perfection-plan", requireAuth, async (req, res) => {
  try {
    const plan = await generateImprovementPlan();
    res.json({ plan });
  } catch (error) {
    console.error("[Perfection Engine] Plan error:", error);
    res.status(500).json({ error: "Failed to generate perfection plan" });
  }
});

router.get("/market-intelligence", requireAuth, async (req, res) => {
  try {
    const intelligence = await getMarketIntelligence();
    res.json(intelligence);
  } catch (error) {
    console.error("[Perfection Engine] Market intel error:", error);
    res.status(500).json({ error: "Failed to get market intelligence" });
  }
});

router.post("/import-research", requireAuth, rateLimitMiddleware(10, 60000, "airesearch-4"), async (req, res) => {
  try {
    const importSchema = z.object({ brandData: z.any().refine(val => val !== undefined && val !== null, "Brand data required") });
    const parsed = importSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { brandData } = parsed.data;
    const result = await expandFromResearch(brandData);
    res.json(result);
  } catch (error) {
    console.error("[Perfection Engine] Import error:", error);
    res.status(500).json({ error: "Failed to import research data" });
  }
});

router.post("/import-aadvantage", requireAuth, rateLimitMiddleware(10, 60000, "airesearch-5"), async (req, res) => {
  try {
    const result = await importAAdvantageData();
    res.json(result);
  } catch (error) {
    console.error("[Perfection Engine] AAdvantage import error:", error);
    res.status(500).json({ error: "Failed to import AAdvantage data" });
  }
});

export default router;
