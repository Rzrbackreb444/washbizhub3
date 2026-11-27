import { db } from "./db";
import { seoOptimizations, rankHistory, blogPosts } from "@shared/schema";
import { eq, desc, and, gte, sql, lt, like, ilike } from "drizzle-orm";
import { checkKeywordRank } from "./rank-tracker";
import { submitToIndexNow, submitToGoogle } from "./auto-indexing";

const DOMAIN = "washbizhub.com";
const BASE_URL = "https://washbizhub.com";

const KEYWORD_META_MAP: Record<string, { titlePrefix: string; descAction: string }> = {
  "laundromat for sale": { titlePrefix: "Laundromats for Sale", descAction: "Browse verified laundromat listings with CLEANBI scores, financials, and due diligence tools." },
  "buy a laundromat": { titlePrefix: "Buy a Laundromat", descAction: "Find, analyze, and acquire laundromats with AI-powered deal scoring and financing options." },
  "laundromat business intelligence": { titlePrefix: "Laundromat Business Intelligence", descAction: "AI-powered market analysis, location scoring, and competitive intelligence for laundromat investors." },
  "CLEANBI score": { titlePrefix: "CLEANBI Location Score", descAction: "17-factor location intelligence scoring for any address. Demographics, competition, and revenue projections." },
  "laundromat location analysis": { titlePrefix: "Laundromat Location Analysis", descAction: "Analyze any location for laundromat viability with demographics, competition density, and traffic data." },
  "laundromat valuation calculator": { titlePrefix: "Laundromat Valuation Calculator", descAction: "Calculate laundromat value using income, asset, and market approaches. Free professional-grade tools." },
  "laundromat ROI calculator": { titlePrefix: "Laundromat ROI Calculator", descAction: "Project returns on laundromat investments with detailed cash flow, cap rate, and payback analysis." },
  "laundromat startup cost": { titlePrefix: "Laundromat Startup Costs (2026)", descAction: "Complete breakdown of laundromat startup costs by city: equipment, buildout, permits, and working capital." },
  "laundromat business plan": { titlePrefix: "Laundromat Business Plan Guide", descAction: "Build a bankable laundromat business plan with financial projections, market analysis, and SBA-ready templates." },
};

const TARGET_KEYWORDS: { keyword: string; pageUrl: string; priority: "high" | "medium" | "low" }[] = [
  { keyword: "laundromat for sale", pageUrl: "/laundromat-listings", priority: "high" },
  { keyword: "buy a laundromat", pageUrl: "/laundromat-listings", priority: "high" },
  { keyword: "laundromat business intelligence", pageUrl: "/", priority: "high" },
  { keyword: "CLEANBI score", pageUrl: "/cleanbi-explorer", priority: "high" },
  { keyword: "laundromat location analysis", pageUrl: "/cleanbi-explorer", priority: "high" },
  { keyword: "laundromat valuation calculator", pageUrl: "/calculators", priority: "high" },
  { keyword: "laundromat ROI calculator", pageUrl: "/calculators", priority: "high" },
  { keyword: "laundromat investment", pageUrl: "/", priority: "high" },
  { keyword: "commercial laundry equipment diagnostic", pageUrl: "/service-guy", priority: "high" },
  { keyword: "Speed Queen error codes", pageUrl: "/service-guy-ai", priority: "high" },
  { keyword: "Dexter washer error codes", pageUrl: "/service-guy-ai", priority: "high" },
  { keyword: "laundromat startup cost", pageUrl: "/laundromat-startup-cost-calculator", priority: "high" },
  { keyword: "how much does a laundromat cost", pageUrl: "/", priority: "high" },
  { keyword: "laundromat business plan", pageUrl: "/doctrine", priority: "high" },
  { keyword: "laundromat due diligence", pageUrl: "/doctrine", priority: "high" },
  { keyword: "laundromat equipment comparison", pageUrl: "/laundromat-equipment-comparison", priority: "medium" },
  { keyword: "coin laundry business", pageUrl: "/", priority: "medium" },
  { keyword: "laundromat attendant salary", pageUrl: "/laundromat-attendant-salary", priority: "medium" },
  { keyword: "laundromat industry report", pageUrl: "/industry-report-2026", priority: "medium" },
  { keyword: "laundromat marketplace", pageUrl: "/laundromat-listings", priority: "medium" },
  { keyword: "laundromat equipment financing", pageUrl: "/equipment-marketplace", priority: "medium" },
  { keyword: "laundromat broker", pageUrl: "/brokers", priority: "medium" },
  { keyword: "laundromat profit margin", pageUrl: "/calculators", priority: "medium" },
  { keyword: "laundromat passive income", pageUrl: "/", priority: "medium" },
  { keyword: "laundromat cap rate", pageUrl: "/analyze-listing", priority: "medium" },
  { keyword: "commercial washer troubleshooting", pageUrl: "/service-guy-ai", priority: "medium" },
  { keyword: "laundromat SBA loan", pageUrl: "/sba-readiness", priority: "medium" },
  { keyword: "laundromat lease negotiation", pageUrl: "/doctrine", priority: "low" },
  { keyword: "laundromat water bill analysis", pageUrl: "/calculators", priority: "low" },
  { keyword: "laundromat near me for sale", pageUrl: "/cleanbi-map", priority: "low" },
  { keyword: "wash dry fold business", pageUrl: "/doctrine", priority: "low" },
  { keyword: "laundromat state statistics", pageUrl: "/laundromat-statistics-by-state", priority: "low" },
  { keyword: "commercial laundry parts", pageUrl: "/service-guy-ai", priority: "low" },
  { keyword: "laundromat vendor directory", pageUrl: "/vendors", priority: "low" },
  { keyword: "laundromat course online", pageUrl: "/doctrine", priority: "low" },
];

const DAILY_INTERVAL_MS = 24 * 60 * 60 * 1000;
const RATE_LIMIT_MS = 2500;
const KEYWORDS_PER_DAY = 5;

let optimizerInterval: NodeJS.Timeout | null = null;
let lastRunTime: Date | null = null;
let isRunning = false;
let dayIndex = 0;

export interface OptimizerDashboard {
  lastRun: string | null;
  isRunning: boolean;
  totalKeywordsTracked: number;
  keywordsInTop3: number;
  keywordsInTop10: number;
  keywordsInTop20: number;
  keywordsNotRanking: number;
  avgPosition: number;
  pendingSuggestions: number;
  appliedSuggestions: number;
  recentChanges: Array<{
    keyword: string;
    pageUrl: string;
    oldPosition: number | null;
    newPosition: number | null;
    change: number;
    direction: "up" | "down" | "new" | "lost" | "stable";
  }>;
  keywordBreakdown: Array<{
    keyword: string;
    pageUrl: string;
    position: number | null;
    previousPosition: number | null;
    change: number;
    priority: string;
    featuredSnippet: boolean;
    lastChecked: string;
  }>;
  suggestions: Array<{
    id: string;
    pageUrl: string;
    keyword: string;
    currentPosition: number | null;
    reason: string;
    suggestedTitle: string | null;
    suggestedDescription: string | null;
    priority: string;
    status: string;
    createdAt: string;
  }>;
}

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function runOptimizationCycle(): Promise<{ checked: number; suggestions: number; errors: number }> {
  if (isRunning) {
    return { checked: 0, suggestions: 0, errors: 0 };
  }

  isRunning = true;
  lastRunTime = new Date();
  let checked = 0;
  let suggestions = 0;
  let errors = 0;

  const startIdx = (dayIndex * KEYWORDS_PER_DAY) % TARGET_KEYWORDS.length;
  const batch = TARGET_KEYWORDS.slice(startIdx, startIdx + KEYWORDS_PER_DAY);
  if (batch.length < KEYWORDS_PER_DAY && startIdx > 0) {
    batch.push(...TARGET_KEYWORDS.slice(0, KEYWORDS_PER_DAY - batch.length));
  }
  dayIndex++;

  console.log(`[SEO Optimizer] Checking ${batch.length} keywords (batch ${dayIndex}, indices ${startIdx}-${startIdx + batch.length - 1})`);

  for (const target of batch) {
    try {
      const result = await checkKeywordRank(DOMAIN, target.keyword);
      checked++;

      const [previousEntry] = await db.select()
        .from(rankHistory)
        .where(
          and(
            eq(rankHistory.keyword, target.keyword),
            eq(rankHistory.domain, DOMAIN),
            lt(rankHistory.trackedAt, new Date())
          )
        )
        .orderBy(desc(rankHistory.trackedAt))
        .limit(1);

      const previousPosition = previousEntry?.position ?? null;
      const positionChange = (result.position !== null && previousPosition !== null)
        ? previousPosition - result.position
        : 0;

      try {
        await db.insert(rankHistory).values({
          keyword: target.keyword,
          domain: DOMAIN,
          position: result.position,
          previousPosition,
          positionChange,
          rankingUrl: result.url,
          searchEngine: result.searchEngine,
          device: result.device,
          ownsFeaturedSnippet: result.featuredSnippet,
        });
      } catch (e) {
        console.warn(`[SEO Auto] Failed to insert rank_history row for keyword "${target.keyword}" @ position ${result.position}:`, e);
      }

      if (shouldSuggestOptimization(result.position, previousPosition, target.priority)) {
        const applied = await autoOptimizePage(target, result.position, previousPosition);
        if (applied) {
          suggestions++;
        }
      }

      if (result.position !== null && result.position <= 10) {
        try {
          await submitToIndexNow([`${BASE_URL}${target.pageUrl}`]);
        } catch (e) {
          console.warn(`[SEO Auto] IndexNow ping failed for top-10 ranked page ${target.pageUrl}:`, e);
        }
      }

      await sleep(RATE_LIMIT_MS);
    } catch (e) {
      errors++;
      console.warn(`[SEO Auto] Per-keyword optimization cycle failed for "${target.keyword}" → ${target.pageUrl}:`, e);
    }
  }

  isRunning = false;
  console.log(`[SEO Optimizer] Batch complete — checked: ${checked}, auto-optimized: ${suggestions}, errors: ${errors}`);
  return { checked, suggestions, errors };
}

async function autoOptimizePage(
  target: { keyword: string; pageUrl: string; priority: string },
  currentPosition: number | null,
  previousPosition: number | null,
): Promise<boolean> {
  let actionsApplied = 0;
  const pageUrl = target.pageUrl;
  const keyword = target.keyword;

  try {
    const matchingPosts = await db.select()
      .from(blogPosts)
      .where(
        ilike(blogPosts.slug, `%${keyword.split(" ").slice(0, 2).join("-")}%`)
      )
      .limit(3);

    const postsForPage = matchingPosts.length > 0 ? matchingPosts : await db.select()
      .from(blogPosts)
      .where(
        ilike(blogPosts.content, `%${keyword}%`)
      )
      .limit(3);

    for (const post of postsForPage) {
      let metaUpdated = false;
      const updates: Partial<{ metaDescription: string; dateModified: Date }> = {};

      if (currentPosition === null || currentPosition > 15) {
        const metaMap = KEYWORD_META_MAP[keyword];
        if (metaMap && post.metaDescription && !post.metaDescription.includes(keyword.split(" ")[0])) {
          updates.metaDescription = `${metaMap.descAction} | WashBizHub`;
          metaUpdated = true;
        }
      }

      if (previousPosition !== null && currentPosition !== null && currentPosition > previousPosition + 2) {
        updates.dateModified = new Date();
        metaUpdated = true;
      }

      if (currentPosition !== null && currentPosition > 10 && currentPosition <= 20) {
        updates.dateModified = new Date();
        metaUpdated = true;
      }

      if (metaUpdated && Object.keys(updates).length > 0) {
        try {
          await db.update(blogPosts)
            .set(updates)
            .where(eq(blogPosts.id, post.id));
          actionsApplied++;

          console.log(`[SEO Auto] Updated "${post.slug}" — keyword: "${keyword}", position: ${currentPosition ?? "unranked"}`);
        } catch (e) {
          console.warn(`[SEO Auto] Failed to update blog post ${post.slug} for keyword "${keyword}":`, e);
        }
      }
    }

    if (currentPosition !== null && currentPosition <= 20) {
      try {
        await submitToIndexNow([`${BASE_URL}${pageUrl}`]);
        actionsApplied++;
      } catch (e) {
        console.warn(`[SEO Auto] IndexNow ping failed for ${pageUrl} (auto-optimize):`, e);
      }
    }

    if (currentPosition === null || (previousPosition !== null && currentPosition > previousPosition + 5)) {
      try {
        await submitToGoogle(`${BASE_URL}${pageUrl}`);
        actionsApplied++;
      } catch (e) {
        console.warn(`[SEO Auto] Google indexing API failed for ${pageUrl} (auto-optimize):`, e);
      }
    }

    if (actionsApplied > 0) {
      const reason = currentPosition === null
        ? `Not ranking for "${keyword}" — auto-refreshed content freshness and resubmitted to search engines.`
        : previousPosition !== null && currentPosition > previousPosition + 2
        ? `Dropped from #${previousPosition} to #${currentPosition} for "${keyword}" — auto-refreshed meta and resubmitted.`
        : `Ranking #${currentPosition} for "${keyword}" — auto-optimizing to push higher.`;

      try {
        await db.insert(seoOptimizations).values({
          pageUrl,
          keyword,
          currentPosition,
          previousPosition,
          reason,
          priority: target.priority,
          status: "applied",
          appliedAt: new Date(),
        });
      } catch (e) {
        console.warn(`[SEO Auto] Failed to log optimization record for ${pageUrl} / "${keyword}":`, e);
      }
    }
  } catch (e) {
    console.warn(`[SEO Auto] autoOptimizePage failed for ${pageUrl} / "${keyword}":`, e);
  }

  return actionsApplied > 0;
}

function shouldSuggestOptimization(
  current: number | null,
  previous: number | null,
  priority: string
): boolean {
  if (current === null) return true;
  if (current > 20) return true;
  if (previous !== null && current > previous + 3) return true;
  if (priority === "high" && current > 5) return true;
  if (priority === "medium" && current > 10) return true;
  return false;
}

function generateSuggestion(
  target: { keyword: string; pageUrl: string; priority: string },
  currentPosition: number | null,
  previousPosition: number | null,
): {
  pageUrl: string;
  keyword: string;
  currentPosition: number | null;
  previousPosition: number | null;
  reason: string;
  priority: string;
  status: string;
} | null {
  let reason = "";

  if (currentPosition === null) {
    reason = `Not ranking for "${target.keyword}" — page needs keyword optimization, content expansion, or additional backlinks targeting this term.`;
  } else if (previousPosition !== null && currentPosition > previousPosition + 3) {
    reason = `Dropped ${currentPosition - previousPosition} positions for "${target.keyword}" (was #${previousPosition}, now #${currentPosition}). Recommend refreshing page content, updating title/description, and building internal links to ${target.pageUrl}.`;
  } else if (currentPosition > 20) {
    reason = `Ranking #${currentPosition} for "${target.keyword}" — too low for meaningful traffic. Recommend adding more keyword-rich content, FAQs, and internal links pointing to ${target.pageUrl}.`;
  } else if (currentPosition > 10) {
    reason = `Ranking #${currentPosition} for "${target.keyword}" — close to page 1. Recommend optimizing title tag, adding FAQ schema, and building 2-3 internal links to push into top 10.`;
  } else if (currentPosition > 5) {
    reason = `Ranking #${currentPosition} for "${target.keyword}" — in top 10 but not top 5. Recommend optimizing meta description for CTR, adding speakable content, and targeting featured snippet with direct-answer formatting.`;
  } else {
    return null;
  }

  return {
    pageUrl: target.pageUrl,
    keyword: target.keyword,
    currentPosition,
    previousPosition,
    reason,
    priority: target.priority,
    status: "pending",
  };
}

export async function getOptimizerDashboard(): Promise<OptimizerDashboard> {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const recentRanks = await db.select()
    .from(rankHistory)
    .where(
      and(
        eq(rankHistory.domain, DOMAIN),
        gte(rankHistory.trackedAt, sevenDaysAgo)
      )
    )
    .orderBy(desc(rankHistory.trackedAt));

  const latestByKeyword = new Map<string, typeof recentRanks[0]>();
  for (const r of recentRanks) {
    if (!latestByKeyword.has(r.keyword)) {
      latestByKeyword.set(r.keyword, r);
    }
  }

  const latest = Array.from(latestByKeyword.values());
  const ranked = latest.filter(r => r.position !== null);
  const positions = ranked.map(r => r.position!);

  const pendingSuggestions = await db.select()
    .from(seoOptimizations)
    .where(eq(seoOptimizations.status, "pending"))
    .orderBy(desc(seoOptimizations.createdAt));

  const appliedCount = await db.select({ count: sql<number>`count(*)` })
    .from(seoOptimizations)
    .where(eq(seoOptimizations.status, "applied"));

  const keywordBreakdown = TARGET_KEYWORDS.map(tk => {
    const entry = latestByKeyword.get(tk.keyword);
    return {
      keyword: tk.keyword,
      pageUrl: tk.pageUrl,
      position: entry?.position ?? null,
      previousPosition: entry?.previousPosition ?? null,
      change: entry?.positionChange ?? 0,
      priority: tk.priority,
      featuredSnippet: entry?.ownsFeaturedSnippet ?? false,
      lastChecked: entry?.trackedAt?.toISOString() ?? "never",
    };
  });

  const recentChanges = latest
    .filter(r => r.positionChange !== null && r.positionChange !== 0)
    .map(r => {
      const change = r.positionChange ?? 0;
      let direction: "up" | "down" | "new" | "lost" | "stable" = "stable";
      if (r.previousPosition === null && r.position !== null) direction = "new";
      else if (r.position === null && r.previousPosition !== null) direction = "lost";
      else if (change > 0) direction = "up";
      else if (change < 0) direction = "down";

      return {
        keyword: r.keyword,
        pageUrl: r.rankingUrl ?? "",
        oldPosition: r.previousPosition,
        newPosition: r.position,
        change,
        direction,
      };
    })
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
    .slice(0, 20);

  return {
    lastRun: lastRunTime?.toISOString() ?? null,
    isRunning,
    totalKeywordsTracked: TARGET_KEYWORDS.length,
    keywordsInTop3: positions.filter(p => p <= 3).length,
    keywordsInTop10: positions.filter(p => p <= 10).length,
    keywordsInTop20: positions.filter(p => p <= 20).length,
    keywordsNotRanking: latest.length - ranked.length,
    avgPosition: positions.length > 0 ? Math.round(positions.reduce((a, b) => a + b, 0) / positions.length) : 0,
    pendingSuggestions: pendingSuggestions.length,
    appliedSuggestions: Number(appliedCount[0]?.count ?? 0),
    recentChanges,
    keywordBreakdown,
    suggestions: pendingSuggestions.map(s => ({
      id: s.id,
      pageUrl: s.pageUrl,
      keyword: s.keyword,
      currentPosition: s.currentPosition,
      reason: s.reason,
      suggestedTitle: s.suggestedTitle,
      suggestedDescription: s.suggestedDescription,
      priority: s.priority ?? "medium",
      status: s.status ?? "pending",
      createdAt: s.createdAt.toISOString(),
    })),
  };
}

export async function dismissSuggestion(id: string): Promise<boolean> {
  const [updated] = await db.update(seoOptimizations)
    .set({ status: "dismissed" })
    .where(eq(seoOptimizations.id, id))
    .returning();
  return !!updated;
}

export async function applySuggestion(id: string): Promise<boolean> {
  const [updated] = await db.update(seoOptimizations)
    .set({ status: "applied", appliedAt: new Date() })
    .where(eq(seoOptimizations.id, id))
    .returning();

  if (updated?.pageUrl) {
    try {
      await submitToIndexNow([`${BASE_URL}${updated.pageUrl}`]);
      await submitToGoogle(`${BASE_URL}${updated.pageUrl}`);
    } catch (e) {
      console.warn(`[SEO Auto] Search engine notification failed after applying optimization for ${updated.pageUrl}:`, e);
    }
  }

  return !!updated;
}

export function notifySearchEngines(urls: string[]): void {
  const fullUrls = urls.map(u => u.startsWith("http") ? u : `${BASE_URL}${u}`);
  submitToIndexNow(fullUrls).catch(err => {
    console.error("[SEO Notifier] IndexNow failed:", err);
  });
  for (const url of fullUrls.slice(0, 3)) {
    submitToGoogle(url).catch(err => {
      console.error("[SEO Notifier] Google Indexing API failed:", err);
    });
  }
  console.log(`[SEO Notifier] Submitted ${fullUrls.length} URLs to IndexNow + Google`);
}

export function startOptimizer(): void {
  if (optimizerInterval) {
    return;
  }

  if (process.env.ENABLE_SEO_OPTIMIZER !== "1") {
    console.log("[SEO Optimizer] Disabled — set ENABLE_SEO_OPTIMIZER=1 on ONE dedicated instance to enable (prevents per-instance Gemini quota burn on Autoscale + dev)");
    return;
  }

  console.log(`[SEO Optimizer] Daily scheduler registered — ${KEYWORDS_PER_DAY} keywords/day, full rotation every ${Math.ceil(TARGET_KEYWORDS.length / KEYWORDS_PER_DAY)} days`);

  optimizerInterval = setInterval(() => {
    runOptimizationCycle().catch((e) => {
      console.warn("[SEO Auto] Daily optimization cycle threw an unhandled error:", e);
    });
  }, DAILY_INTERVAL_MS);
}

export function stopOptimizer(): void {
  if (optimizerInterval) {
    clearInterval(optimizerInterval);
    optimizerInterval = null;
    console.log("[SEO Optimizer] Stopped");
  }
}

export function getTargetKeywords() {
  return TARGET_KEYWORDS;
}
