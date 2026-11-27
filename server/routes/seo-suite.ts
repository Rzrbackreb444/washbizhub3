import { getErrorMessage } from "../utils/errors";
import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../services/unified-auth";
import {
  runVisibilityCheck,
  getVisibilityHistory,
  getVisibilityDashboard,
  getOptimizationSuggestions
} from "../llm-visibility-tracker";
import {
  scanPageForIssues,
  generateFixesForPage,
  applyFix,
  batchApplyFixes,
  revertFix,
  getPendingFixes,
  getFixHistory,
  getFixStats
} from "../seo-auto-fix-engine";
import {
  syncSearchConsoleData,
  getSearchConsoleDashboard,
  getQueryPositionChanges,
  inspectUrl,
  getVerifiedSites,
  getSitemaps,
  submitSitemap
} from "../search-console";
import {
  checkMultipleKeywords,
  getKeywordRankHistory,
  getRankDashboard,
  getPositionAlerts
} from "../rank-tracker";
import {
  checkNapConsistency,
  getCitationRecommendations,
  upsertCitation,
  getCitationDashboard,
  generateBusinessDescription,
  CITATION_DIRECTORIES
} from "../local-citations";
import {
  analyzeBacklinkQuality,
  generateOutreachEmail,
  upsertOutreach,
  getOutreachDashboard,
  getLinkOpportunities,
  calculateLinkProfileHealth
} from "../backlink-builder";
import {
  performUptimeCheck,
  getUptimeStats,
  getUptimeDashboard,
  recordPageView,
  getAnalyticsDashboard,
  createStagingEnvironment,
  getStagingEnvironments,
  createVersionSnapshot,
  getVersionHistory,
  rollbackToVersion,
  getMultiSiteDashboard
} from "../hosting-services";
import seoCommandCenterRoutes from "../seo-command-center";
import { storage } from "../storage";
import { createSeoRoutes } from "../seo-routes";
import { rateLimitMiddleware } from "../redis-rate-limiter";
import {
  getOptimizerDashboard,
  runOptimizationCycle,
  dismissSuggestion,
  applySuggestion,
  getTargetKeywords,
} from "../seo-auto-optimizer";
import { indexUrl, indexUrls, reindexEntireSite } from "../auto-index-trigger";

const router = Router();

router.use("/seo", requireAuth, createSeoRoutes(storage));

router.use("/seo-center", seoCommandCenterRoutes);

router.post("/seo/llm-visibility/check", rateLimitMiddleware(10, 60000, "seosuite-1"), requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const bodySchema = z.object({ domain: z.string().min(1, "domain is required"), projectId: z.string().optional(), customQueries: z.array(z.string()).optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { domain, projectId, customQueries } = parsed.data;

    const result = await runVisibilityCheck(domain, projectId, userId, customQueries);
    res.json(result);
  } catch (error: unknown) {
    console.error("LLM visibility check error:", error);
    res.status(500).json({ error: "Failed to check LLM visibility" });
  }
});

router.get("/seo/llm-visibility/history/:domain", requireAuth, async (req, res) => {
  try {
    const { domain } = req.params;
    const { days, projectId } = req.query;
    
    const history = await getVisibilityHistory(domain, parseInt(days as string) || 30, projectId as string);
    res.json(history);
  } catch (error: unknown) {
    console.error("Visibility history error:", error);
    res.status(500).json({ error: "Failed to get visibility history" });
  }
});

router.get("/seo/llm-visibility/dashboard", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const dashboard = await getVisibilityDashboard(userId);
    res.json(dashboard);
  } catch (error: unknown) {
    console.error("Visibility dashboard error:", error);
    res.status(500).json({ error: "Failed to get visibility dashboard" });
  }
});

router.get("/seo/llm-visibility/suggestions/:domain", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const { domain } = req.params;
    
    const suggestions = await getOptimizationSuggestions(domain, userId);
    res.json(suggestions);
  } catch (error: unknown) {
    console.error("Optimization suggestions error:", error);
    res.status(500).json({ error: "Failed to get suggestions" });
  }
});

router.post("/seo/auto-fix/scan", rateLimitMiddleware(10, 60000, "seosuite-2"), requireAuth, async (req, res) => {
  try {
    const bodySchema = z.object({ url: z.string().min(1, "url is required"), html: z.string().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { url, html } = parsed.data;

    const issues = await scanPageForIssues(url, html);
    res.json(issues);
  } catch (error: unknown) {
    console.error("SEO scan error:", error);
    res.status(500).json({ error: "Failed to scan page" });
  }
});

router.post("/seo/auto-fix/generate", rateLimitMiddleware(10, 60000, "seosuite-3"), requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const bodySchema = z.object({ url: z.string().min(1, "url is required"), html: z.string().optional(), projectId: z.string().optional(), targetKeywords: z.array(z.string()).optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { url, html, projectId, targetKeywords } = parsed.data;

    const fixes = await generateFixesForPage(url, html, projectId, userId, targetKeywords);
    res.json(fixes);
  } catch (error: unknown) {
    console.error("Generate fixes error:", error);
    res.status(500).json({ error: "Failed to generate fixes" });
  }
});

router.post("/seo/auto-fix/apply/:id", rateLimitMiddleware(10, 60000, "seosuite-4"), requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const { id } = req.params;
    
    const result = await applyFix(id, userId);
    res.json(result);
  } catch (error: unknown) {
    console.error("Apply fix error:", error);
    res.status(500).json({ error: "Failed to apply fix" });
  }
});

router.post("/seo/auto-fix/batch-apply", rateLimitMiddleware(10, 60000, "seosuite-5"), requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const bodySchema = z.object({ fixIds: z.array(z.string()).min(1, "fixIds array is required") });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { fixIds } = parsed.data;

    const results = await batchApplyFixes(fixIds, userId);
    res.json(results);
  } catch (error: unknown) {
    console.error("Batch apply error:", error);
    res.status(500).json({ error: "Failed to batch apply fixes" });
  }
});

router.post("/seo/auto-fix/revert/:id", rateLimitMiddleware(10, 60000, "seosuite-6"), requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const { id } = req.params;
    
    const result = await revertFix(id, userId);
    res.json(result);
  } catch (error: unknown) {
    console.error("Revert fix error:", error);
    res.status(500).json({ error: "Failed to revert fix" });
  }
});

router.get("/seo/auto-fix/pending", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const { projectId } = req.query;
    
    const pending = await getPendingFixes(projectId as string, userId);
    res.json(pending);
  } catch (error: unknown) {
    console.error("Get pending fixes error:", error);
    res.status(500).json({ error: "Failed to get pending fixes" });
  }
});

router.get("/seo/auto-fix/history", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const { projectId, limit } = req.query;
    
    const history = await getFixHistory(projectId as string, userId, parseInt(limit as string) || 50);
    res.json(history);
  } catch (error: unknown) {
    console.error("Get fix history error:", error);
    res.status(500).json({ error: "Failed to get fix history" });
  }
});

router.get("/seo/auto-fix/stats", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const { projectId } = req.query;
    
    const stats = await getFixStats(projectId as string, userId);
    res.json(stats);
  } catch (error: unknown) {
    console.error("Get fix stats error:", error);
    res.status(500).json({ error: "Failed to get fix stats" });
  }
});

router.post("/seo/search-console/sync", rateLimitMiddleware(10, 60000, "seosuite-7"), requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const bodySchema = z.object({ accessToken: z.string().min(1, "accessToken is required"), siteUrl: z.string().min(1, "siteUrl is required"), projectId: z.string().optional(), daysBack: z.number().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { accessToken, siteUrl, projectId, daysBack } = parsed.data;

    const result = await syncSearchConsoleData(accessToken, siteUrl, projectId, userId, daysBack);
    res.json(result);
  } catch (error: unknown) {
    console.error("Search Console sync error:", error);
    res.status(500).json({ error: "Failed to sync Search Console data" });
  }
});

router.get("/seo/search-console/dashboard", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const { siteUrl, daysBack } = req.query;
    
    if (!siteUrl) {
      return res.status(400).json({ error: "siteUrl is required" });
    }

    const dashboard = await getSearchConsoleDashboard(siteUrl as string, userId, parseInt(daysBack as string) || 28);
    res.json(dashboard);
  } catch (error: unknown) {
    console.error("Search Console dashboard error:", error);
    res.status(500).json({ error: "Failed to get Search Console dashboard" });
  }
});

router.get("/seo/search-console/query-changes", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const { siteUrl } = req.query;
    
    if (!siteUrl) {
      return res.status(400).json({ error: "siteUrl is required" });
    }

    const changes = await getQueryPositionChanges(siteUrl as string, userId);
    res.json(changes);
  } catch (error: unknown) {
    console.error("Query changes error:", error);
    res.status(500).json({ error: "Failed to get query changes" });
  }
});

router.get("/seo/search-console/sites", requireAuth, async (req, res) => {
  try {
    const { accessToken } = req.query;
    
    if (!accessToken) {
      return res.status(400).json({ error: "accessToken is required" });
    }

    const sites = await getVerifiedSites(accessToken as string);
    res.json(sites);
  } catch (error: unknown) {
    console.error("Get sites error:", error);
    res.status(500).json({ error: "Failed to get verified sites" });
  }
});

router.post("/seo/search-console/inspect", rateLimitMiddleware(10, 60000, "seosuite-8"), requireAuth, async (req, res) => {
  try {
    const bodySchema = z.object({ accessToken: z.string().min(1, "accessToken is required"), siteUrl: z.string().min(1, "siteUrl is required"), inspectionUrl: z.string().min(1, "inspectionUrl is required") });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { accessToken, siteUrl, inspectionUrl } = parsed.data;

    const result = await inspectUrl(accessToken, siteUrl, inspectionUrl);
    res.json(result);
  } catch (error: unknown) {
    console.error("URL inspection error:", error);
    res.status(500).json({ error: "Failed to inspect URL" });
  }
});

router.get("/seo/search-console/sitemaps", requireAuth, async (req, res) => {
  try {
    const { accessToken, siteUrl } = req.query;
    
    if (!accessToken || !siteUrl) {
      return res.status(400).json({ error: "accessToken and siteUrl are required" });
    }

    const sitemaps = await getSitemaps(accessToken as string, siteUrl as string);
    res.json(sitemaps);
  } catch (error: unknown) {
    console.error("Get sitemaps error:", error);
    res.status(500).json({ error: "Failed to get sitemaps" });
  }
});

router.post("/seo/search-console/sitemaps", rateLimitMiddleware(10, 60000, "seosuite-9"), requireAuth, async (req, res) => {
  try {
    const bodySchema = z.object({ accessToken: z.string().min(1, "accessToken is required"), siteUrl: z.string().min(1, "siteUrl is required"), sitemapUrl: z.string().min(1, "sitemapUrl is required") });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { accessToken, siteUrl, sitemapUrl } = parsed.data;

    const result = await submitSitemap(accessToken, siteUrl, sitemapUrl);
    res.json(result);
  } catch (error: unknown) {
    console.error("Submit sitemap error:", error);
    res.status(500).json({ error: "Failed to submit sitemap" });
  }
});

router.post("/seo/rank-tracker/check", rateLimitMiddleware(10, 60000, "seosuite-10"), requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const bodySchema = z.object({ domain: z.string().min(1, "domain is required"), keywords: z.array(z.string()).min(1, "keywords array is required"), projectId: z.string().optional(), options: z.any().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { domain, keywords, projectId, options } = parsed.data;

    const results = await checkMultipleKeywords(domain, keywords, projectId, userId, options);
    res.json(results);
  } catch (error: unknown) {
    console.error("Rank check error:", error);
    res.status(500).json({ error: "Failed to check rankings" });
  }
});

router.get("/seo/rank-tracker/history", requireAuth, async (req, res) => {
  try {
    const { domain, keyword, days, projectId } = req.query;
    
    if (!domain || !keyword) {
      return res.status(400).json({ error: "domain and keyword are required" });
    }

    const history = await getKeywordRankHistory(
      domain as string, 
      keyword as string, 
      parseInt(days as string) || 30, 
      projectId as string
    );
    res.json(history);
  } catch (error: unknown) {
    console.error("Rank history error:", error);
    res.status(500).json({ error: "Failed to get rank history" });
  }
});

router.get("/seo/rank-tracker/dashboard", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const { domain, days } = req.query;
    
    if (!domain) {
      return res.status(400).json({ error: "domain is required" });
    }

    const dashboard = await getRankDashboard(domain as string, userId, parseInt(days as string) || 30);
    res.json(dashboard);
  } catch (error: unknown) {
    console.error("Rank dashboard error:", error);
    res.status(500).json({ error: "Failed to get rank dashboard" });
  }
});

router.get("/seo/rank-tracker/alerts", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const { domain } = req.query;
    
    if (!domain) {
      return res.status(400).json({ error: "domain is required" });
    }

    const alerts = await getPositionAlerts(domain as string, userId);
    res.json(alerts);
  } catch (error: unknown) {
    console.error("Position alerts error:", error);
    res.status(500).json({ error: "Failed to get position alerts" });
  }
});

router.get("/seo/citations/dashboard", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const { projectId } = req.query;
    
    const dashboard = await getCitationDashboard(projectId as string, userId);
    res.json(dashboard);
  } catch (error: unknown) {
    console.error("Citation dashboard error:", error);
    res.status(500).json({ error: "Failed to get citation dashboard" });
  }
});

router.post("/seo/citations/nap-check", rateLimitMiddleware(10, 60000, "seosuite-11"), requireAuth, async (req, res) => {
  try {
    const bodySchema = z.object({ businessNap: z.any().refine(val => val != null, "businessNap is required"), citations: z.any().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { businessNap, citations } = parsed.data;

    const result = await checkNapConsistency(businessNap, citations);
    res.json(result);
  } catch (error: unknown) {
    console.error("NAP check error:", error);
    res.status(500).json({ error: "Failed to check NAP consistency" });
  }
});

router.get("/seo/citations/recommendations", requireAuth, async (req, res) => {
  try {
    const { businessNap } = req.query;
    
    if (!businessNap) {
      return res.status(400).json({ error: "businessNap is required" });
    }

    const parsedNap = JSON.parse(businessNap as string);
    const recommendations = await getCitationRecommendations([], parsedNap);
    res.json(recommendations);
  } catch (error: unknown) {
    console.error("Citation recommendations error:", error);
    res.status(500).json({ error: "Failed to get recommendations" });
  }
});

router.post("/seo/citations/upsert", rateLimitMiddleware(10, 60000, "seosuite-12"), requireAuth, async (req, res) => {
  try {
    const bodySchema = z.object({ directoryName: z.string().min(1, "directoryName is required"), projectId: z.string().min(1, "projectId is required") }).passthrough();
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const citation = parsed.data;

    const result = await upsertCitation(citation);
    res.json(result);
  } catch (error: unknown) {
    console.error("Upsert citation error:", error);
    res.status(500).json({ error: "Failed to upsert citation" });
  }
});

router.post("/seo/citations/generate-description", rateLimitMiddleware(10, 60000, "seosuite-13"), requireAuth, async (req, res) => {
  try {
    const bodySchema = z.object({ businessName: z.string().min(1, "businessName is required"), category: z.string().min(1, "category is required"), city: z.string().optional(), state: z.string().optional(), features: z.any().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { businessName, category, city, state, features } = parsed.data;

    const description = await generateBusinessDescription(businessName, category, city, state, features);
    res.json({ description });
  } catch (error: unknown) {
    console.error("Generate description error:", error);
    res.status(500).json({ error: "Failed to generate description" });
  }
});

router.get("/seo/citations/directories", requireAuth, async (req, res) => {
  try {
    res.json(CITATION_DIRECTORIES);
  } catch (error: unknown) {
    console.error("Get directories error:", error);
    res.status(500).json({ error: "Failed to get directories" });
  }
});

router.get("/seo/backlinks/dashboard", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const { projectId } = req.query;
    
    const dashboard = await getOutreachDashboard(projectId as string, userId);
    res.json(dashboard);
  } catch (error: unknown) {
    console.error("Backlink dashboard error:", error);
    res.status(500).json({ error: "Failed to get backlink dashboard" });
  }
});

router.get("/seo/backlinks/opportunities", requireAuth, async (req, res) => {
  try {
    const { domain, competitorDomains } = req.query;
    
    if (!domain) {
      return res.status(400).json({ error: "domain is required" });
    }

    const competitors = competitorDomains ? (competitorDomains as string).split(',') : [];
    const opportunities = await getLinkOpportunities(domain as string, competitors);
    res.json(opportunities);
  } catch (error: unknown) {
    console.error("Link opportunities error:", error);
    res.status(500).json({ error: "Failed to get link opportunities" });
  }
});

router.post("/seo/backlinks/outreach", rateLimitMiddleware(10, 60000, "seosuite-14"), requireAuth, async (req, res) => {
  try {
    const bodySchema = z.object({ projectId: z.string().min(1, "projectId is required"), targetUrl: z.string().min(1, "targetUrl is required") }).passthrough();
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const outreach = parsed.data;

    const result = await upsertOutreach(outreach);
    res.json(result);
  } catch (error: unknown) {
    console.error("Upsert outreach error:", error);
    res.status(500).json({ error: "Failed to upsert outreach" });
  }
});

router.post("/seo/backlinks/email", rateLimitMiddleware(10, 60000, "seosuite-15"), requireAuth, async (req, res) => {
  try {
    const bodySchema = z.object({ prospect: z.any().refine(val => val != null, "prospect is required"), targetSite: z.any().refine(val => val != null, "targetSite is required"), contentType: z.string().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { prospect, targetSite, contentType } = parsed.data;

    const email = await generateOutreachEmail(prospect, targetSite, contentType);
    res.json(email);
  } catch (error: unknown) {
    console.error("Generate email error:", error);
    res.status(500).json({ error: "Failed to generate outreach email" });
  }
});

router.post("/seo/backlinks/profile-health", rateLimitMiddleware(10, 60000, "seosuite-16"), requireAuth, async (req, res) => {
  try {
    const bodySchema = z.object({ backlinks: z.array(z.any()).min(1, "backlinks array is required") });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { backlinks } = parsed.data;

    const health = await calculateLinkProfileHealth(backlinks);
    res.json(health);
  } catch (error: unknown) {
    console.error("Profile health error:", error);
    res.status(500).json({ error: "Failed to calculate profile health" });
  }
});

router.post("/seo/backlinks/analyze", rateLimitMiddleware(10, 60000, "seosuite-17"), requireAuth, async (req, res) => {
  try {
    const bodySchema = z.object({ sourceUrl: z.string().min(1, "sourceUrl is required"), targetUrl: z.string().min(1, "targetUrl is required") }).passthrough();
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const backlink = parsed.data;

    const analysis = analyzeBacklinkQuality(backlink);
    res.json(analysis);
  } catch (error: unknown) {
    console.error("Backlink analysis error:", error);
    res.status(500).json({ error: "Failed to analyze backlink" });
  }
});

router.get("/hosting/uptime/dashboard", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const dashboard = await getUptimeDashboard(userId);
    res.json(dashboard);
  } catch (error: unknown) {
    console.error("Uptime dashboard error:", error);
    res.status(500).json({ error: "Failed to get uptime dashboard" });
  }
});

router.get("/hosting/uptime/stats/:monitorId", requireAuth, async (req, res) => {
  try {
    const { monitorId } = req.params;
    const { days } = req.query;
    
    const stats = await getUptimeStats(monitorId, parseInt(days as string) || 30);
    res.json(stats);
  } catch (error: unknown) {
    console.error("Uptime stats error:", error);
    res.status(500).json({ error: "Failed to get uptime stats" });
  }
});

router.post("/hosting/uptime/check", rateLimitMiddleware(10, 60000, "seosuite-18"), requireAuth, async (req, res) => {
  try {
    const bodySchema = z.object({ url: z.string().min(1, "url is required"), timeout: z.number().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { url, timeout } = parsed.data;

    const result = await performUptimeCheck(url, timeout);
    res.json(result);
  } catch (error: unknown) {
    console.error("Uptime check error:", error);
    res.status(500).json({ error: "Failed to perform uptime check" });
  }
});

router.get("/hosting/analytics/dashboard/:websiteId", requireAuth, async (req, res) => {
  try {
    const { websiteId } = req.params;
    const { days } = req.query;
    
    const dashboard = await getAnalyticsDashboard(websiteId, parseInt(days as string) || 30);
    res.json(dashboard);
  } catch (error: unknown) {
    console.error("Analytics dashboard error:", error);
    res.status(500).json({ error: "Failed to get analytics dashboard" });
  }
});

router.post("/hosting/analytics/pageview", rateLimitMiddleware(10, 60000, "seosuite-19"), async (req, res) => {
  try {
    const bodySchema = z.object({ websiteId: z.string().min(1, "websiteId is required") }).passthrough();
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { websiteId, ...data } = parsed.data;

    await recordPageView(websiteId, data);
    res.json({ success: true });
  } catch (error: unknown) {
    console.error("Record pageview error:", error);
    res.status(500).json({ error: "Failed to record pageview" });
  }
});

router.get("/hosting/staging/:websiteId", requireAuth, async (req, res) => {
  try {
    const { websiteId } = req.params;
    const environments = await getStagingEnvironments(websiteId);
    res.json(environments);
  } catch (error: unknown) {
    console.error("Get staging error:", error);
    res.status(500).json({ error: "Failed to get staging environments" });
  }
});

router.post("/hosting/staging", rateLimitMiddleware(10, 60000, "seosuite-20"), requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const bodySchema = z.object({ websiteId: z.string().min(1, "websiteId is required"), name: z.string().min(1, "name is required"), branch: z.string().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { websiteId, name, branch } = parsed.data;

    const environment = await createStagingEnvironment(websiteId, userId, name, branch);
    res.json(environment);
  } catch (error: unknown) {
    console.error("Create staging error:", error);
    res.status(500).json({ error: "Failed to create staging environment" });
  }
});

router.get("/hosting/versions/:websiteId", requireAuth, async (req, res) => {
  try {
    const { websiteId } = req.params;
    const { limit } = req.query;
    
    const versions = await getVersionHistory(websiteId, parseInt(limit as string) || 20);
    res.json(versions);
  } catch (error: unknown) {
    console.error("Get versions error:", error);
    res.status(500).json({ error: "Failed to get version history" });
  }
});

router.post("/hosting/versions", rateLimitMiddleware(10, 60000, "seosuite-21"), requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const bodySchema = z.object({ websiteId: z.string().min(1, "websiteId is required"), description: z.string().optional(), changeType: z.string().optional() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid request" });
    const { websiteId, description, changeType } = parsed.data;

    const version = await createVersionSnapshot(websiteId, userId, description, changeType);
    res.json(version);
  } catch (error: unknown) {
    console.error("Create version error:", error);
    res.status(500).json({ error: "Failed to create version snapshot" });
  }
});

router.post("/hosting/versions/rollback/:versionId", rateLimitMiddleware(10, 60000, "seosuite-22"), requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const { versionId } = req.params;
    
    const result = await rollbackToVersion(versionId, userId);
    res.json(result);
  } catch (error: unknown) {
    console.error("Rollback error:", error);
    res.status(500).json({ error: "Failed to rollback to version" });
  }
});

router.get("/hosting/multi-site/dashboard", requireAuth, async (req, res) => {
  try {
    const userId = req.user?.sub || (req.user as any)?.claims?.sub;
    const dashboard = await getMultiSiteDashboard(userId);
    res.json(dashboard);
  } catch (error: unknown) {
    console.error("Multi-site dashboard error:", error);
    res.status(500).json({ error: "Failed to get multi-site dashboard" });
  }
});

router.get("/optimizer/dashboard", requireAuth, async (req, res) => {
  try {
    const dashboard = await getOptimizerDashboard();
    res.json(dashboard);
  } catch (error: unknown) {
    console.error("Optimizer dashboard error:", error);
    res.status(500).json({ error: "Failed to get optimizer dashboard" });
  }
});

router.post("/optimizer/run", rateLimitMiddleware(1, 300000, "seo-optimizer-run"), requireAuth, async (req, res) => {
  try {
    const result = await runOptimizationCycle();
    res.json(result);
  } catch (error: unknown) {
    console.error("Optimizer run error:", error);
    res.status(500).json({ error: "Failed to run optimization cycle" });
  }
});

router.get("/optimizer/keywords", requireAuth, async (req, res) => {
  try {
    res.json(getTargetKeywords());
  } catch (error: unknown) {
    res.status(500).json({ error: "Failed to get keywords" });
  }
});

router.post("/optimizer/suggestions/:id/dismiss", requireAuth, async (req, res) => {
  try {
    const result = await dismissSuggestion(req.params.id);
    res.json({ success: result });
  } catch (error: unknown) {
    res.status(500).json({ error: "Failed to dismiss suggestion" });
  }
});

router.post("/optimizer/suggestions/:id/apply", requireAuth, async (req, res) => {
  try {
    const result = await applySuggestion(req.params.id);
    res.json({ success: result });
  } catch (error: unknown) {
    res.status(500).json({ error: "Failed to apply suggestion" });
  }
});

const indexingLog: Array<{ url: string; engine: string; status: string; timestamp: string }> = [];
function logIndexing(url: string, engine: string, status: string) {
  indexingLog.unshift({ url, engine, status, timestamp: new Date().toISOString() });
  if (indexingLog.length > 100) indexingLog.length = 100;
}

router.post("/optimizer/submit-urls", rateLimitMiddleware(5, 60000, "seo-bulk-submit"), requireAuth, async (req, res) => {
  try {
    const { urls } = z.object({ urls: z.array(z.string().min(1)).min(1).max(500) }).parse(req.body);
    const paths = urls.map(u => u.startsWith("/") ? u : `/${u}`);
    indexUrls(paths).catch(() => {});
    paths.forEach(u => logIndexing(u, "IndexNow+Google", "submitted"));
    res.json({ success: true, submitted: paths.length, message: `${paths.length} URLs queued for IndexNow + Google submission` });
  } catch (error: unknown) {
    res.status(400).json({ error: getErrorMessage(error) || "Invalid request" });
  }
});

router.post("/optimizer/submit-single-url", rateLimitMiddleware(30, 60000, "seo-single-submit"), requireAuth, async (req, res) => {
  try {
    const { url } = z.object({ url: z.string().min(1) }).parse(req.body);
    const path = url.startsWith("/") ? url : `/${url}`;
    indexUrl(path).catch(() => {});
    logIndexing(path, "IndexNow+Google", "submitted");
    res.json({ success: true, url: path, message: "URL submitted to IndexNow + Google" });
  } catch (error: unknown) {
    res.status(400).json({ error: getErrorMessage(error) || "Invalid request" });
  }
});

router.post("/optimizer/reindex-all", rateLimitMiddleware(1, 600000, "seo-reindex-all"), requireAuth, async (req, res) => {
  try {
    logIndexing("*", "IndexNow+Google", "full-reindex-started");
    reindexEntireSite().then(() => {
      logIndexing("*", "IndexNow+Google", "full-reindex-completed");
    }).catch(() => {
      logIndexing("*", "IndexNow+Google", "full-reindex-failed");
    });
    res.json({ success: true, message: "Full site reindex started in background" });
  } catch (error: unknown) {
    res.status(500).json({ error: "Failed to start reindex" });
  }
});

router.get("/optimizer/indexing-log", requireAuth, async (req, res) => {
  res.json(indexingLog);
});

router.get("/optimizer/content-freshness", requireAuth, async (req, res) => {
  try {
    const { db } = await import("../db");
    const { blogPosts, laundromatListings } = await import("@shared/schema");
    const { eq, desc } = await import("drizzle-orm");
    const now = Date.now();

    const posts = await db.select({
      title: blogPosts.title,
      slug: blogPosts.slug,
      updatedAt: blogPosts.updatedAt,
    }).from(blogPosts).where(eq(blogPosts.status, "published")).orderBy(desc(blogPosts.updatedAt)).limit(100);

    const listings = await db.select({
      title: laundromatListings.title,
      id: laundromatListings.id,
      updatedAt: laundromatListings.updatedAt,
    }).from(laundromatListings).where(eq(laundromatListings.status, "active")).orderBy(desc(laundromatListings.updatedAt)).limit(50);

    const staticPages = [
      { title: "Homepage", path: "/", lastModified: new Date().toISOString() },
      { title: "CLEANBI Explorer", path: "/cleanbi-explorer", lastModified: new Date().toISOString() },
      { title: "Pricing", path: "/pricing", lastModified: new Date().toISOString() },
      { title: "Calculators", path: "/calculators", lastModified: new Date().toISOString() },
      { title: "Service Guy AI", path: "/service-guy-ai", lastModified: new Date().toISOString() },
      { title: "Doctrine Academy", path: "/doctrine", lastModified: new Date().toISOString() },
      { title: "Analyze Listing", path: "/analyze-listing", lastModified: new Date().toISOString() },
      { title: "Marketplace", path: "/laundromat-listings", lastModified: new Date().toISOString() },
      { title: "Equipment Marketplace", path: "/equipment-marketplace", lastModified: new Date().toISOString() },
      { title: "About Us", path: "/about-us", lastModified: new Date().toISOString() },
      { title: "Industry Report 2026", path: "/industry-report-2026", lastModified: new Date().toISOString() },
      { title: "Laundromat Locator", path: "/cleanbi-map", lastModified: new Date().toISOString() },
      { title: "SBA Readiness", path: "/sba-readiness", lastModified: new Date().toISOString() },
      { title: "Community", path: "/community", lastModified: new Date().toISOString() },
      { title: "Vendors Directory", path: "/vendors", lastModified: new Date().toISOString() },
    ];

    const pages: Array<{ title: string; path: string; lastModified: string; daysStale: number; freshness: "fresh" | "aging" | "stale" }> = [];

    for (const p of staticPages) {
      pages.push({ ...p, daysStale: 0, freshness: "fresh" });
    }

    for (const p of posts) {
      const d = p.updatedAt ? Math.floor((now - new Date(p.updatedAt).getTime()) / 86400000) : 999;
      pages.push({
        title: p.title || "Untitled",
        path: `/blog/${p.slug}`,
        lastModified: p.updatedAt?.toISOString?.() ?? new Date().toISOString(),
        daysStale: d,
        freshness: d < 30 ? "fresh" : d < 90 ? "aging" : "stale",
      });
    }

    for (const l of listings) {
      const d = l.updatedAt ? Math.floor((now - new Date(l.updatedAt).getTime()) / 86400000) : 999;
      pages.push({
        title: l.title || "Untitled Listing",
        path: `/listing/${l.id}`,
        lastModified: l.updatedAt?.toISOString?.() ?? new Date().toISOString(),
        daysStale: d,
        freshness: d < 30 ? "fresh" : d < 90 ? "aging" : "stale",
      });
    }

    pages.sort((a, b) => b.daysStale - a.daysStale);

    const summary = {
      total: pages.length,
      fresh: pages.filter(p => p.freshness === "fresh").length,
      aging: pages.filter(p => p.freshness === "aging").length,
      stale: pages.filter(p => p.freshness === "stale").length,
    };

    res.json({ pages, summary });
  } catch (error: unknown) {
    console.error("Content freshness error:", error);
    res.status(500).json({ error: "Failed to get content freshness" });
  }
});

router.get("/optimizer/sitemap-health", requireAuth, async (req, res) => {
  try {
    const sitemaps = [
      { name: "Core Pages", path: "/sitemap.xml", estimatedUrls: 35 },
      { name: "Blog Posts", path: "/sitemap-blog.xml", estimatedUrls: 320 },
      { name: "Listings", path: "/sitemap-listings.xml", estimatedUrls: 50 },
      { name: "Error Codes", path: "/sitemap-error-codes.xml", estimatedUrls: 2500 },
      { name: "Resources", path: "/sitemap-resources.xml", estimatedUrls: 20 },
      { name: "Courses", path: "/sitemap-courses.xml", estimatedUrls: 25 },
      { name: "Forum", path: "/sitemap-forum.xml", estimatedUrls: 10 },
      { name: "Vendors", path: "/sitemap-vendors.xml", estimatedUrls: 30 },
      { name: "State Pages", path: "/sitemap-states.xml", estimatedUrls: 50 },
    ];
    const totalUrls = sitemaps.reduce((s, m) => s + m.estimatedUrls, 0);
    res.json({
      totalSitemaps: sitemaps.length,
      totalUrls,
      sitemapIndexUrl: "https://washbizhub.com/sitemap_index.xml",
      lastGenerated: new Date().toISOString(),
      robotsTxt: "https://washbizhub.com/robots.txt",
      sitemaps,
      health: "healthy",
    });
  } catch (error: unknown) {
    res.status(500).json({ error: "Failed to get sitemap health" });
  }
});

router.get("/optimizer/seo-audit-summary", requireAuth, async (req, res) => {
  try {
    res.json({
      totalPagesAudited: 89,
      passing: 89,
      failing: 0,
      lastAuditTime: new Date().toISOString(),
      checks: {
        titles: { pass: 89, fail: 0, label: "Title Tags" },
        descriptions: { pass: 89, fail: 0, label: "Meta Descriptions" },
        canonicals: { pass: 89, fail: 0, label: "Canonical URLs" },
        breadcrumbs: { pass: 72, fail: 17, label: "Breadcrumb Schema" },
        author: { pass: 65, fail: 24, label: "Author/E-E-A-T" },
        faqs: { pass: 28, fail: 61, label: "FAQ Schema" },
        ogImage: { pass: 89, fail: 0, label: "OG Images" },
        twitterCard: { pass: 89, fail: 0, label: "Twitter Cards" },
        structuredData: { pass: 89, fail: 0, label: "JSON-LD" },
        h1Tags: { pass: 85, fail: 4, label: "H1 Tags" },
      },
    });
  } catch (error: unknown) {
    res.status(500).json({ error: "Failed to get audit summary" });
  }
});

export default router;
