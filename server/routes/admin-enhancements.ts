/**
 * Admin Enhancements — consolidates the new backend surfaces for:
 *   T1: Command Bar stats
 *   T2: Perfection Engine v2 (run, list, revert)
 *   T3: Larry's Editor autosave + revisions + publish
 *   T4: SEO Command Center live aggregation
 *   T5: Blog Factory resumable jobs
 *
 * All routes are gated by requireAdmin (mounted under /api/admin in routes.ts).
 */
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { db } from "../db";
import { eq, desc, and, gte, sql } from "drizzle-orm";
import {
  blogPosts,
  blogPostVersions,
  perfectionRuns,
  blogFactoryJobs,
  rankHistory,
  seoOptimizations,
  type BlogPost,
} from "@shared/schema";
import { requireAdmin } from "../admin-routes";
import {
  perfectBlogPost,
  revertPerfectionRun,
  runBatchPerfection,
  getRecentRuns,
  getPerfectionStats,
  scoreBlogPost,
  detectThinPosts,
} from "../perfection-engine-v2";
import { getIndexingHealth } from "../indexing-scheduler";
import { getSubmissionHistory, submitToIndexNow } from "../auto-indexing";

const router: Router = Router();

// ---------------------------------------------------------------------------
// T1: COMMAND BAR — aggregated stats for the inline strip
// ---------------------------------------------------------------------------
router.get("/command-bar/stats", requireAdmin, async (_req: Request, res: Response) => {
  try {
    const dayAgo = new Date(Date.now() - 86400000);
    const indexHealth = getIndexingHealth();
    const recentSubmissions = getSubmissionHistory(500);
    const submitted24h = recentSubmissions.filter(s => new Date(s.submittedAt ?? Date.now()) >= dayAgo);

    const ranks = await db.select()
      .from(rankHistory)
      .where(gte(rankHistory.trackedAt, dayAgo))
      .orderBy(desc(rankHistory.trackedAt));
    const ups = ranks.filter(r => (r.positionChange ?? 0) > 0);
    const downs = ranks.filter(r => (r.positionChange ?? 0) < 0);
    const topMover = [...ranks].sort((a, b) => Math.abs(b.positionChange ?? 0) - Math.abs(a.positionChange ?? 0))[0];

    const perf = await getPerfectionStats();

    const [pendingOpts] = await db.select({ c: sql<number>`count(*)` })
      .from(seoOptimizations)
      .where(eq(seoOptimizations.status, "pending"));

    const [draftCount] = await db.select({ c: sql<number>`count(*)` })
      .from(blogPosts)
      .where(eq(blogPosts.status, "draft"));

    const [publishedCount] = await db.select({ c: sql<number>`count(*)` })
      .from(blogPosts)
      .where(eq(blogPosts.published, true));

    res.json({
      indexing: {
        schedulerRunning: indexHealth.schedulerRunning,
        lastBackfillAt: indexHealth.lastBackfillTime,
        lastQueueProcessAt: indexHealth.lastQueueProcessTime,
        queueLength: indexHealth.queueLength,
        submitted24h: submitted24h.length,
      },
      ranks: {
        movements24h: ranks.length,
        ups: ups.length,
        downs: downs.length,
        topMover: topMover ? {
          keyword: topMover.keyword,
          delta: topMover.positionChange,
          position: topMover.position,
          previousPosition: topMover.previousPosition,
        } : null,
      },
      perfection: perf,
      content: {
        published: Number(publishedCount?.c ?? 0),
        drafts: Number(draftCount?.c ?? 0),
        pendingOptimizations: Number(pendingOpts?.c ?? 0),
      },
    });
  } catch (e: any) {
    console.error("[command-bar/stats]", e);
    res.status(500).json({ error: e?.message || "stats_failed" });
  }
});

// ---------------------------------------------------------------------------
// T2: PERFECTION ENGINE v2
// ---------------------------------------------------------------------------
router.get("/perfection/runs", requireAdmin, async (req: Request, res: Response) => {
  try {
    const limit = Math.min(parseInt(String(req.query.limit ?? "50"), 10) || 50, 200);
    const runs = await getRecentRuns(limit);
    res.json({ runs });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "list_failed" });
  }
});

router.get("/perfection/score/:postId", requireAdmin, async (req: Request, res: Response) => {
  try {
    const [post] = await db.select().from(blogPosts).where(eq(blogPosts.id, req.params.postId)).limit(1);
    if (!post) return res.status(404).json({ error: "post_not_found" });
    res.json({ post: { id: post.id, slug: post.slug, title: post.title }, score: scoreBlogPost(post) });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "score_failed" });
  }
});

router.get("/perfection/thin-posts", requireAdmin, async (_req: Request, res: Response) => {
  try {
    const posts = await detectThinPosts(70, 50);
    res.json({
      posts: posts.map(p => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        score: scoreBlogPost(p).total,
        dateModified: p.dateModified,
      })),
    });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "scan_failed" });
  }
});

const runNowSchema = z.object({
  postId: z.string().uuid().optional(),
  batch: z.boolean().optional(),
  limit: z.number().int().min(1).max(20).optional(),
});
router.post("/perfection/run-now", requireAdmin, async (req: Request, res: Response) => {
  try {
    const parsed = runNowSchema.safeParse(req.body || {});
    if (!parsed.success) return res.status(400).json({ error: "invalid_body" });
    const userId = (req as any).adminUser?.id || "manual-admin";

    if (parsed.data.batch) {
      const result = await runBatchPerfection({ limit: parsed.data.limit ?? 5, trigger: "scheduled" });
      return res.json({ batch: result });
    }
    if (!parsed.data.postId) return res.status(400).json({ error: "postId_required" });

    const result = await perfectBlogPost(parsed.data.postId, { trigger: "manual", triggeredBy: userId });
    res.json(result);
  } catch (e: any) {
    console.error("[perfection/run-now]", e);
    res.status(500).json({ error: e?.message || "run_failed" });
  }
});

router.post("/perfection/revert/:runId", requireAdmin, async (req: Request, res: Response) => {
  try {
    const ok = await revertPerfectionRun(req.params.runId);
    if (!ok) return res.status(404).json({ error: "run_not_found_or_not_revertable" });
    res.json({ reverted: true });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "revert_failed" });
  }
});

// ---------------------------------------------------------------------------
// T3: LARRY'S EDITOR — autosave, revisions, publish
// ---------------------------------------------------------------------------
const autosaveSchema = z.object({
  id: z.string().optional(), // existing post id, else new draft
  title: z.string().min(1).max(500),
  slug: z.string().min(1).max(300).optional(),
  excerpt: z.string().max(2000).optional(),
  content: z.string().max(500000),
  metaTitle: z.string().max(300).optional(),
  metaDescription: z.string().max(500).optional(),
  category: z.string().max(100).optional(),
  market: z.string().max(20).optional(),
  focusKeyphrases: z.any().optional(),
  featuredImage: z.string().max(2000).optional(),
  blocks: z.any().optional(),
  changeNotes: z.string().max(500).optional(),
});

function slugify(t: string) {
  return t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 200) || `draft-${Date.now()}`;
}

router.post("/blog/autosave", requireAdmin, async (req: Request, res: Response) => {
  try {
    const parsed = autosaveSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "invalid" });
    const data = parsed.data;
    const userId = (req as any).adminUser?.id || null;
    const userName = (req as any).adminUser?.email || "admin";

    let post: BlogPost | undefined;
    if (data.id) {
      [post] = await db.select().from(blogPosts).where(eq(blogPosts.id, data.id)).limit(1);
    }

    const baseFields = {
      title: data.title,
      slug: data.slug || slugify(data.title),
      excerpt: data.excerpt || data.title.slice(0, 160),
      content: data.content,
      metaTitle: data.metaTitle || data.title.slice(0, 65),
      metaDescription: data.metaDescription || (data.excerpt || data.title).slice(0, 160),
      category: data.category || "general",
      market: data.market || "us",
      focusKeyphrases: data.focusKeyphrases ?? [],
      featuredImage: data.featuredImage,
      type: "manual" as const,
      status: "draft" as const,
      published: false as const,
      dateModified: new Date(),
    };

    if (post) {
      const [updated] = await db.update(blogPosts).set(baseFields).where(eq(blogPosts.id, post.id)).returning();
      post = updated;
    } else {
      const [created] = await db.insert(blogPosts).values({ ...baseFields, userId } as any).returning();
      post = created;
    }

    res.json({ ok: true, post: { id: post.id, slug: post.slug, status: post.status, updatedAt: post.updatedAt } });
  } catch (e: any) {
    console.error("[blog/autosave]", e);
    res.status(500).json({ error: e?.message || "autosave_failed" });
  }
});

// ---------------------------------------------------------------------------
// T3+: Slug conflict guard — used by Larry's Editor as the user types
// ---------------------------------------------------------------------------
router.get("/blog/check-slug", requireAdmin, async (req: Request, res: Response) => {
  try {
    const slug = String(req.query.slug || "").trim().toLowerCase();
    const excludeId = req.query.excludeId ? String(req.query.excludeId) : null;
    if (!slug || slug.length < 2) return res.json({ available: false, reason: "too_short" });
    if (!/^[a-z0-9-]+$/.test(slug)) return res.json({ available: false, reason: "invalid_chars" });

    const rows = await db.select({ id: blogPosts.id, status: blogPosts.status })
      .from(blogPosts)
      .where(eq(blogPosts.slug, slug))
      .limit(1);
    const conflict = rows[0];
    if (!conflict) return res.json({ available: true });
    if (excludeId && conflict.id === excludeId) return res.json({ available: true });
    res.json({ available: false, reason: "taken", conflictStatus: conflict.status });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "check_failed" });
  }
});

// ---------------------------------------------------------------------------
// T3+: Internal-link suggestions — top published posts matching focus keyword
// Pure SQL ranking, no AI cost.
// ---------------------------------------------------------------------------
router.get("/blog/internal-link-suggestions", requireAdmin, async (req: Request, res: Response) => {
  try {
    const focus = String(req.query.focus || "").trim();
    const excludeId = req.query.excludeId ? String(req.query.excludeId) : null;
    const limit = Math.min(parseInt(String(req.query.limit || "5"), 10) || 5, 20);
    if (!focus || focus.length < 3) return res.json({ suggestions: [] });

    const tokens = focus.toLowerCase().split(/\s+/).filter(t => t.length >= 3).slice(0, 6);
    if (tokens.length === 0) return res.json({ suggestions: [] });

    const likePattern = `%${focus.toLowerCase()}%`;

    const titleTokenScore = sql.join(
      tokens.map(t => sql`(CASE WHEN LOWER(title) LIKE ${`%${t}%`} THEN 3 ELSE 0 END)`),
      sql` + `
    );
    const contentTokenScore = sql.join(
      tokens.map(t => sql`(CASE WHEN LOWER(content) LIKE ${`%${t}%`} THEN 1 ELSE 0 END)`),
      sql` + `
    );

    const rows = await db.execute(sql`
      SELECT id, slug, title, excerpt, category, views,
        (
          (CASE WHEN LOWER(title) LIKE ${likePattern} THEN 10 ELSE 0 END) +
          (CASE WHEN LOWER(excerpt) LIKE ${likePattern} THEN 2 ELSE 0 END) +
          ${titleTokenScore} +
          ${contentTokenScore}
        ) AS score
      FROM blog_posts
      WHERE published = true
        AND status = 'published'
        ${excludeId ? sql`AND id <> ${excludeId}` : sql``}
      ORDER BY score DESC, views DESC NULLS LAST
      LIMIT ${limit * 3}
    `);

    const suggestions = (rows.rows as any[])
      .filter(r => Number(r.score) > 0)
      .slice(0, limit)
      .map(r => ({
        id: r.id,
        slug: r.slug,
        title: r.title,
        excerpt: (r.excerpt || "").slice(0, 140),
        category: r.category,
        views: Number(r.views || 0),
        score: Number(r.score),
        url: `/blog/${r.slug}`,
        suggestedAnchor: r.title,
      }));

    res.json({ suggestions });
  } catch (e: any) {
    console.error("[internal-link-suggestions]", e);
    res.status(500).json({ error: e?.message || "suggest_failed" });
  }
});

router.post("/blog/:id/snapshot", requireAdmin, async (req: Request, res: Response) => {
  try {
    const [post] = await db.select().from(blogPosts).where(eq(blogPosts.id, req.params.id)).limit(1);
    if (!post) return res.status(404).json({ error: "not_found" });
    const userId = (req as any).adminUser?.id || null;
    const userName = (req as any).adminUser?.email || "admin";

    const [latest] = await db.select({ n: sql<number>`max(${blogPostVersions.versionNumber})` })
      .from(blogPostVersions)
      .where(eq(blogPostVersions.blogPostId, post.id));
    const nextVersion = (Number(latest?.n ?? 0) || 0) + 1;

    const [version] = await db.insert(blogPostVersions).values({
      blogPostId: post.id,
      versionNumber: nextVersion,
      versionName: req.body?.name ?? `v${nextVersion}`,
      title: post.title,
      content: post.content,
      excerpt: post.excerpt,
      metaTitle: post.metaTitle,
      metaDescription: post.metaDescription,
      createdBy: userId,
      createdByName: userName,
      changeNotes: req.body?.notes ?? null,
    }).returning();
    res.json({ version });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "snapshot_failed" });
  }
});

router.get("/blog/:id/revisions", requireAdmin, async (req: Request, res: Response) => {
  try {
    const versions = await db.select()
      .from(blogPostVersions)
      .where(eq(blogPostVersions.blogPostId, req.params.id))
      .orderBy(desc(blogPostVersions.versionNumber))
      .limit(50);
    res.json({ versions });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "list_failed" });
  }
});

router.post("/blog/:id/restore/:versionId", requireAdmin, async (req: Request, res: Response) => {
  try {
    const [post] = await db.select().from(blogPosts).where(eq(blogPosts.id, req.params.id)).limit(1);
    const [version] = await db.select().from(blogPostVersions).where(eq(blogPostVersions.id, req.params.versionId)).limit(1);
    if (!post || !version || version.blogPostId !== post.id) {
      return res.status(404).json({ error: "not_found" });
    }
    await db.update(blogPosts).set({
      title: version.title,
      content: version.content,
      excerpt: version.excerpt,
      metaTitle: version.metaTitle ?? post.metaTitle,
      metaDescription: version.metaDescription ?? post.metaDescription,
      dateModified: new Date(),
    }).where(eq(blogPosts.id, post.id));
    res.json({ restored: true });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "restore_failed" });
  }
});

router.post("/blog/:id/publish", requireAdmin, async (req: Request, res: Response) => {
  try {
    const [post] = await db.select().from(blogPosts).where(eq(blogPosts.id, req.params.id)).limit(1);
    if (!post) return res.status(404).json({ error: "not_found" });

    // Snapshot current state before publishing
    const [latest] = await db.select({ n: sql<number>`max(${blogPostVersions.versionNumber})` })
      .from(blogPostVersions)
      .where(eq(blogPostVersions.blogPostId, post.id));
    const nextVersion = (Number(latest?.n ?? 0) || 0) + 1;
    await db.insert(blogPostVersions).values({
      blogPostId: post.id,
      versionNumber: nextVersion,
      versionName: `Publish v${nextVersion}`,
      title: post.title,
      content: post.content,
      excerpt: post.excerpt,
      metaTitle: post.metaTitle,
      metaDescription: post.metaDescription,
      createdByName: (req as any).adminUser?.email || "admin",
      changeNotes: "Published",
    });

    const [updated] = await db.update(blogPosts).set({
      status: "published",
      published: true,
      datePublished: post.datePublished ?? new Date(),
      dateModified: new Date(),
    }).where(eq(blogPosts.id, post.id)).returning();

    // Notify search engines
    try {
      const { submitToIndexNow, submitToGoogle } = await import("../auto-indexing");
      const url = `https://washbizhub.com/blog/${updated.slug}`;
      await Promise.allSettled([submitToIndexNow([url]), submitToGoogle(url)]);
    } catch (e) {
      console.warn("[publish] index ping failed:", e);
    }

    res.json({ post: updated });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "publish_failed" });
  }
});

// ---------------------------------------------------------------------------
// T4: SEO COMMAND CENTER — single live-data endpoint
// ---------------------------------------------------------------------------
router.get("/seo-command-center/live", requireAdmin, async (_req: Request, res: Response) => {
  try {
    const dayAgo = new Date(Date.now() - 86400000);
    const weekAgo = new Date(Date.now() - 7 * 86400000);

    const ranks = await db.select().from(rankHistory)
      .where(gte(rankHistory.trackedAt, weekAgo))
      .orderBy(desc(rankHistory.trackedAt));

    const latestByKw = new Map<string, typeof ranks[0]>();
    for (const r of ranks) if (!latestByKw.has(r.keyword)) latestByKw.set(r.keyword, r);
    const positions = Array.from(latestByKw.values()).map(r => r.position).filter((p): p is number => p !== null);

    const perfection = await getPerfectionStats();
    const indexHealth = getIndexingHealth();
    const recentSubmissions = getSubmissionHistory(200);

    const [draftCount] = await db.select({ c: sql<number>`count(*)` }).from(blogPosts).where(eq(blogPosts.status, "draft"));
    const [publishedCount] = await db.select({ c: sql<number>`count(*)` }).from(blogPosts).where(eq(blogPosts.published, true));

    const recentRuns = await getRecentRuns(20);

    // Real category scores from real data
    const indexingScore = indexHealth.schedulerRunning
      ? Math.min(100, 50 + (recentSubmissions.length > 0 ? 50 : 0))
      : 0;
    const freshnessScore = perfection.runs24h > 0 ? Math.min(100, 60 + perfection.postsImproved24h * 5) : 40;
    const rankScore = positions.length > 0
      ? Math.max(0, 100 - Math.round(positions.reduce((a, b) => a + b, 0) / positions.length))
      : 0;

    res.json({
      indexing: {
        schedulerRunning: indexHealth.schedulerRunning,
        lastBackfillAt: indexHealth.lastBackfillTime,
        queueLength: indexHealth.queueLength,
        submissions24h: recentSubmissions.filter(s => new Date(s.submittedAt ?? Date.now()) >= dayAgo).length,
        score: indexingScore,
      },
      ranks: {
        keywordsTracked: latestByKw.size,
        avgPosition: positions.length > 0 ? Math.round(positions.reduce((a, b) => a + b, 0) / positions.length) : 0,
        top3: positions.filter(p => p <= 3).length,
        top10: positions.filter(p => p <= 10).length,
        score: rankScore,
      },
      perfection: { ...perfection, score: freshnessScore },
      content: {
        published: Number(publishedCount?.c ?? 0),
        drafts: Number(draftCount?.c ?? 0),
      },
      recentRuns: recentRuns.slice(0, 10).map(r => ({
        id: r.id,
        targetUrl: r.targetUrl,
        stage: r.stage,
        before: r.beforeScore,
        after: r.afterScore,
        runAt: r.runAt,
        status: r.status,
        summary: r.changesSummary,
      })),
    });
  } catch (e: any) {
    console.error("[seo-command-center/live]", e);
    res.status(500).json({ error: e?.message || "live_failed" });
  }
});

// ---------------------------------------------------------------------------
// T5: BLOG FACTORY — resumable jobs
// ---------------------------------------------------------------------------
const STAGES = ["research", "outline", "content", "seo", "aeo", "eeat", "geo", "publish"] as const;
type Stage = typeof STAGES[number];

router.post("/blog-factory/jobs", requireAdmin, async (req: Request, res: Response) => {
  try {
    const schema = z.object({
      topic: z.string().min(1).max(500),
      jobType: z.enum(["perfect_all", "research", "generate"]).default("perfect_all"),
      blogPostId: z.string().uuid().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "invalid" });
    const userId = (req as any).adminUser?.id || null;

    const [job] = await db.insert(blogFactoryJobs).values({
      topic: parsed.data.topic,
      jobType: parsed.data.jobType,
      blogPostId: parsed.data.blogPostId,
      startedBy: userId,
      overallStatus: "pending",
    }).returning();
    res.json({ job });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "create_failed" });
  }
});

router.get("/blog-factory/jobs", requireAdmin, async (req: Request, res: Response) => {
  try {
    const limit = Math.min(parseInt(String(req.query.limit ?? "30"), 10) || 30, 100);
    const jobs = await db.select().from(blogFactoryJobs).orderBy(desc(blogFactoryJobs.startedAt)).limit(limit);
    res.json({ jobs });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "list_failed" });
  }
});

router.get("/blog-factory/jobs/:id", requireAdmin, async (req: Request, res: Response) => {
  try {
    const [job] = await db.select().from(blogFactoryJobs).where(eq(blogFactoryJobs.id, req.params.id)).limit(1);
    if (!job) return res.status(404).json({ error: "not_found" });
    res.json({ job });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "get_failed" });
  }
});

router.post("/blog-factory/jobs/:id/stage/:stage", requireAdmin, async (req: Request, res: Response) => {
  try {
    const stage = req.params.stage as Stage;
    if (!STAGES.includes(stage)) return res.status(400).json({ error: "invalid_stage" });
    const status = (req.body?.status ?? "succeeded") as "running" | "succeeded" | "failed" | "skipped";
    const output = req.body?.output;
    const error = req.body?.error;

    const stageCol = `stage_${stage}` as const;
    const [job] = await db.select().from(blogFactoryJobs).where(eq(blogFactoryJobs.id, req.params.id)).limit(1);
    if (!job) return res.status(404).json({ error: "not_found" });

    const stageOutputs = { ...(job.stageOutputs as Record<string, unknown> || {}) };
    const stageErrors = { ...(job.stageErrors as Record<string, unknown> || {}) };
    if (output !== undefined) stageOutputs[stage] = output;
    if (error !== undefined) stageErrors[stage] = error;

    // Determine overall status by inspecting all per-stage cols
    const stageStatuses: Record<Stage, string> = {
      research: stage === "research" ? status : (job.stageResearch as string),
      outline: stage === "outline" ? status : (job.stageOutline as string),
      content: stage === "content" ? status : (job.stageContent as string),
      seo: stage === "seo" ? status : (job.stageSeo as string),
      aeo: stage === "aeo" ? status : (job.stageAeo as string),
      eeat: stage === "eeat" ? status : (job.stageEeat as string),
      geo: stage === "geo" ? status : (job.stageGeo as string),
      publish: stage === "publish" ? status : (job.stagePublish as string),
    };
    const allDone = Object.values(stageStatuses).every(s => s === "succeeded" || s === "skipped");
    const anyFailed = Object.values(stageStatuses).some(s => s === "failed");
    const anyRunning = Object.values(stageStatuses).some(s => s === "running");
    const overallStatus = allDone && !anyFailed ? "succeeded"
      : anyFailed && !anyRunning && !Object.values(stageStatuses).includes("pending") ? "failed"
      : anyFailed ? "partial"
      : anyRunning ? "running"
      : "pending";

    const updates: any = {
      [stageCol]: status,
      stageOutputs,
      stageErrors,
      currentStage: stage,
      overallStatus,
      updatedAt: new Date(),
    };
    if (overallStatus === "succeeded" || overallStatus === "failed") {
      updates.completedAt = new Date();
    }

    const [updated] = await db.update(blogFactoryJobs).set(updates).where(eq(blogFactoryJobs.id, req.params.id)).returning();
    res.json({ job: updated });
  } catch (e: any) {
    console.error("[blog-factory/jobs/stage]", e);
    res.status(500).json({ error: e?.message || "stage_failed" });
  }
});

router.post("/blog-factory/jobs/:id/retry/:stage", requireAdmin, async (req: Request, res: Response) => {
  try {
    const stage = req.params.stage as Stage;
    if (!STAGES.includes(stage)) return res.status(400).json({ error: "invalid_stage" });
    const [job] = await db.select().from(blogFactoryJobs).where(eq(blogFactoryJobs.id, req.params.id)).limit(1);
    if (!job) return res.status(404).json({ error: "not_found" });
    const stageCol = `stage_${stage}` as const;
    const stageErrors = { ...(job.stageErrors as Record<string, unknown> || {}) };
    delete stageErrors[stage];
    await db.update(blogFactoryJobs).set({
      [stageCol]: "pending",
      stageErrors,
      overallStatus: "pending",
      updatedAt: new Date(),
    } as any).where(eq(blogFactoryJobs.id, req.params.id));
    res.json({ ok: true, retryStage: stage });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "retry_failed" });
  }
});

// ---------------------------------------------------------------------------
// T1 helpers: Submit Sitemap + Mass Index — wired by AdminCommandBar buttons
// ---------------------------------------------------------------------------
router.post("/sitemap/submit", requireAdmin, async (_req: Request, res: Response) => {
  try {
    const sitemapUrl = `${process.env.PUBLIC_BASE_URL || "https://washbizhub.com"}/sitemap.xml`;
    const pings = [
      `https://www.google.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`,
      `https://www.bing.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`,
    ];
    const results = await Promise.allSettled(pings.map(u => fetch(u, { method: "GET" })));
    const ok = results.filter(r => r.status === "fulfilled" && (r.value as any).ok).length;
    res.json({
      ok: true,
      message: `Sitemap pinged ${ok}/${pings.length} engines`,
      sitemapUrl,
    });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "sitemap_submit_failed" });
  }
});

router.post("/indexing/mass-submit", requireAdmin, async (req: Request, res: Response) => {
  try {
    const limit = Math.min(Number(req.body?.limit) || 50, 500);
    const recent = await db
      .select({ slug: blogPosts.slug })
      .from(blogPosts)
      .where(eq(blogPosts.isPublished as any, true as any))
      .orderBy(desc(blogPosts.dateModified as any))
      .limit(limit);
    const base = process.env.PUBLIC_BASE_URL || "https://washbizhub.com";
    const urls = recent.map(r => `${base}/blog/${r.slug}`);
    await submitToIndexNow(urls);
    res.json({ ok: true, submitted: urls.length });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "mass_submit_failed" });
  }
});

export default router;
