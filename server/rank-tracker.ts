/**
 * DAILY RANK TRACKING SYSTEM
 * 
 * Track keyword rankings with historical trends:
 * - SERP position monitoring
 * - Competitor rank comparison
 * - Position change alerts
 * - Historical trend analysis
 */

import { db } from "./db";
import { rankHistory } from "@shared/schema";
import { eq, desc, and, gte } from "drizzle-orm";

const GOOGLE_API_KEY = process.env.SERP_API_KEY;
const GOOGLE_CX = "66f02a357879f4b1e";

export interface RankCheckResult {
  keyword: string;
  position: number | null;
  url: string | null;
  searchEngine: string;
  device: string;
  location: string;
  featuredSnippet: boolean;
  topAds: number;
  organicCount: number;
}

export interface KeywordRankHistory {
  keyword: string;
  currentPosition: number | null;
  previousPosition: number | null;
  change: number;
  bestPosition: number | null;
  worstPosition: number | null;
  avgPosition: number;
  history: Array<{ date: string; position: number | null }>;
}

/**
 * Check rank for a single keyword using SERP API
 */
export async function checkKeywordRank(
  domain: string,
  keyword: string,
  options: {
    searchEngine?: string;
    device?: string;
    location?: string;
    language?: string;
  } = {}
): Promise<RankCheckResult> {
  const {
    searchEngine = "google",
    device = "desktop",
    location = "United States",
    language = "en",
  } = options;

  // Real-data only policy: no Math.random fallback. If the API isn't available
  // or fails, we return position:null (honest "not measured") instead of fake
  // ranks. Callers must handle null and surface "data unavailable" to users.
  if (!GOOGLE_API_KEY || !GOOGLE_CX) {
    return unmeasuredRankResult(keyword, searchEngine, device, location);
  }

  try {
    const startIndex = 1;
    const apiUrl = `https://www.googleapis.com/customsearch/v1?key=${GOOGLE_API_KEY}&cx=${GOOGLE_CX}&q=${encodeURIComponent(keyword)}&num=10&start=${startIndex}`;

    const response = await fetch(apiUrl);

    if (!response.ok) {
      if (response.status === 429 || response.status === 403) {
        console.warn(`[Rank Tracker] Google CSE quota/auth issue (${response.status}) for "${keyword}" — returning null (no fake fallback)`);
      } else {
        console.warn(`[Rank Tracker] Google CSE returned ${response.status} for "${keyword}"`);
      }
      return unmeasuredRankResult(keyword, searchEngine, device, location);
    }

    const data = await response.json();

    let position: number | null = null;
    let url: string | null = null;
    const items = data.items || [];
    const cleanDomain = domain.replace(/^www\./, "");

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.link && item.link.includes(cleanDomain)) {
        position = startIndex + i;
        url = item.link;
        break;
      }
    }

    const hasFeaturedSnippet =
      items.length > 0 &&
      items[0]?.link?.includes(cleanDomain) &&
      !!data.searchInformation?.totalResults;

    return {
      keyword,
      position,
      url,
      searchEngine,
      device,
      location,
      featuredSnippet: hasFeaturedSnippet,
      topAds: 0,
      organicCount: items.length,
    };
  } catch (err) {
    console.warn(`[Rank Tracker] fetch failed for "${keyword}":`, (err as Error).message);
    return unmeasuredRankResult(keyword, searchEngine, device, location);
  }
}

/**
 * Honest "not measured" result — used when the SERP API is unavailable.
 * Returns null position so the UI can render "Not measured" instead of fake data.
 */
function unmeasuredRankResult(
  keyword: string,
  searchEngine: string,
  device: string,
  location: string
): RankCheckResult {
  return {
    keyword,
    position: null,
    url: null,
    searchEngine,
    device,
    location,
    featuredSnippet: false,
    topAds: 0,
    organicCount: 0,
  };
}

/**
 * Check ranks for multiple keywords
 */
export async function checkMultipleKeywords(
  domain: string,
  keywords: string[],
  projectId?: string,
  userId?: string,
  options: {
    searchEngine?: string;
    device?: string;
    location?: string;
  } = {}
): Promise<{
  results: RankCheckResult[];
  summary: {
    tracked: number;
    ranking: number;
    top3: number;
    top10: number;
    top100: number;
    avgPosition: number;
  };
}> {
  console.log(`📊 Checking ranks for ${keywords.length} keywords on ${domain}`);
  
  const results: RankCheckResult[] = [];
  
  for (const keyword of keywords) {
    const result = await checkKeywordRank(domain, keyword, options);
    results.push(result);
    
    try {
      await db.insert(rankHistory).values({
        domain,
        keyword,
        position: result.position,
        rankingUrl: result.url,
        searchEngine: result.searchEngine,
        device: result.device,
      });
    } catch {
    }
    
    // Rate limiting
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  // Calculate summary
  const ranking = results.filter(r => r.position !== null);
  const positions = ranking.map(r => r.position as number);
  
  const summary = {
    tracked: results.length,
    ranking: ranking.length,
    top3: positions.filter(p => p <= 3).length,
    top10: positions.filter(p => p <= 10).length,
    top100: positions.filter(p => p <= 100).length,
    avgPosition: positions.length > 0
      ? Math.round((positions.reduce((a, b) => a + b, 0) / positions.length) * 10) / 10
      : 0,
  };
  
  console.log(`✅ Rank check complete: ${summary.ranking}/${summary.tracked} ranking, avg position: ${summary.avgPosition}`);
  
  return { results, summary };
}

/**
 * Get rank history for a keyword
 */
export async function getKeywordRankHistory(
  domain: string,
  keyword: string,
  days: number = 30,
  projectId?: string
): Promise<KeywordRankHistory> {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  const conditions = [
    eq(rankHistory.domain, domain),
    eq(rankHistory.keyword, keyword),
    gte(rankHistory.trackedAt, startDate),
  ];
  
  const history = await db
    .select()
    .from(rankHistory)
    .where(and(...conditions))
    .orderBy(desc(rankHistory.trackedAt));
  
  const positions = history
    .map(h => h.position)
    .filter((p): p is number => p !== null);
  
  const currentPosition = history[0]?.position ?? null;
  const previousPosition = history[1]?.position ?? null;
  
  return {
    keyword,
    currentPosition,
    previousPosition,
    change: previousPosition !== null && currentPosition !== null
      ? previousPosition - currentPosition
      : 0,
    bestPosition: positions.length > 0 ? Math.min(...positions) : null,
    worstPosition: positions.length > 0 ? Math.max(...positions) : null,
    avgPosition: positions.length > 0
      ? Math.round((positions.reduce((a, b) => a + b, 0) / positions.length) * 10) / 10
      : 0,
    history: history.map(h => ({
      date: h.trackedAt?.toISOString().split("T")[0] || "",
      position: h.position,
    })),
  };
}

/**
 * Get rank dashboard for a domain
 */
export async function getRankDashboard(
  domain: string,
  userId?: string,
  days: number = 30
): Promise<{
  summary: {
    trackedKeywords: number;
    rankingKeywords: number;
    top3: number;
    top10: number;
    avgPosition: number;
    positionChanges: { improved: number; declined: number; stable: number };
  };
  topMovers: Array<{
    keyword: string;
    currentPosition: number | null;
    change: number;
    direction: "up" | "down" | "stable";
  }>;
  keywordsByPosition: Record<string, number>;
  dailyTrend: Array<{ date: string; avgPosition: number; ranking: number }>;
}> {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  const conditions = [
    eq(rankHistory.domain, domain),
    gte(rankHistory.trackedAt, startDate),
  ];
  
  const allHistory = await db
    .select()
    .from(rankHistory)
    .where(and(...conditions))
    .orderBy(desc(rankHistory.trackedAt));
  
  // Get unique keywords
  const keywordMap = new Map<string, typeof allHistory>();
  for (const record of allHistory) {
    if (!keywordMap.has(record.keyword)) {
      keywordMap.set(record.keyword, []);
    }
    keywordMap.get(record.keyword)!.push(record);
  }
  
  const trackedKeywords = keywordMap.size;
  let rankingKeywords = 0;
  let top3 = 0;
  let top10 = 0;
  let totalPosition = 0;
  let positionCount = 0;
  let improved = 0;
  let declined = 0;
  let stable = 0;
  
  const topMovers: Array<{
    keyword: string;
    currentPosition: number | null;
    change: number;
    direction: "up" | "down" | "stable";
  }> = [];
  
  for (const [keyword, records] of keywordMap) {
    const sorted = records.sort((a, b) => 
      (b.trackedAt?.getTime() || 0) - (a.trackedAt?.getTime() || 0)
    );
    
    const current = sorted[0]?.position ?? null;
    const previous = sorted[1]?.position ?? null;
    
    if (current !== null) {
      rankingKeywords++;
      totalPosition += current;
      positionCount++;
      if (current <= 3) top3++;
      if (current <= 10) top10++;
    }
    
    if (current !== null && previous !== null) {
      const change = previous - current;
      if (change > 0) improved++;
      else if (change < 0) declined++;
      else stable++;
      
      topMovers.push({
        keyword,
        currentPosition: current,
        change,
        direction: change > 0 ? "up" : change < 0 ? "down" : "stable",
      });
    }
  }
  
  // Sort movers by absolute change
  topMovers.sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
  
  // Keywords by position range
  const keywordsByPosition: Record<string, number> = {
    "1-3": top3,
    "4-10": top10 - top3,
    "11-20": 0,
    "21-50": 0,
    "51-100": 0,
    "100+": 0,
  };
  
  for (const [, records] of keywordMap) {
    const current = records[0]?.position;
    if (current !== null) {
      if (current > 10 && current <= 20) keywordsByPosition["11-20"]++;
      else if (current > 20 && current <= 50) keywordsByPosition["21-50"]++;
      else if (current > 50 && current <= 100) keywordsByPosition["51-100"]++;
      else if (current > 100) keywordsByPosition["100+"]++;
    }
  }
  
  // Daily trend
  const trendMap = new Map<string, { positions: number[]; ranking: number }>();
  for (const record of allHistory) {
    if (!record.trackedAt) continue;
    const dateStr = record.trackedAt.toISOString().split("T")[0];
    if (!trendMap.has(dateStr)) {
      trendMap.set(dateStr, { positions: [], ranking: 0 });
    }
    if (record.position !== null) {
      trendMap.get(dateStr)!.positions.push(record.position);
      trendMap.get(dateStr)!.ranking++;
    }
  }
  
  const dailyTrend = Array.from(trendMap.entries())
    .map(([date, data]) => ({
      date,
      avgPosition: data.positions.length > 0
        ? Math.round((data.positions.reduce((a, b) => a + b, 0) / data.positions.length) * 10) / 10
        : 0,
      ranking: data.ranking,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
  
  return {
    summary: {
      trackedKeywords,
      rankingKeywords,
      top3,
      top10,
      avgPosition: positionCount > 0
        ? Math.round((totalPosition / positionCount) * 10) / 10
        : 0,
      positionChanges: { improved, declined, stable },
    },
    topMovers: topMovers.slice(0, 20),
    keywordsByPosition,
    dailyTrend,
  };
}

/**
 * Get position alerts
 */
export async function getPositionAlerts(
  domain: string,
  userId?: string,
  thresholds: { dropThreshold?: number; gainThreshold?: number } = {}
): Promise<Array<{
  keyword: string;
  alertType: "dropped" | "improved" | "lost" | "gained";
  previousPosition: number | null;
  currentPosition: number | null;
  change: number;
  severity: "critical" | "warning" | "info";
}>> {
  const { dropThreshold = 5, gainThreshold = 5 } = thresholds;
  
  const conditions = [eq(rankHistory.domain, domain)];
  
  const recentDate = new Date();
  recentDate.setDate(recentDate.getDate() - 7);
  
  const recentHistory = await db
    .select()
    .from(rankHistory)
    .where(and(...conditions, gte(rankHistory.trackedAt, recentDate)))
    .orderBy(desc(rankHistory.trackedAt));
  
  const keywordMap = new Map<string, typeof recentHistory>();
  for (const record of recentHistory) {
    if (!keywordMap.has(record.keyword)) {
      keywordMap.set(record.keyword, []);
    }
    keywordMap.get(record.keyword)!.push(record);
  }
  
  const alerts: Array<{
    keyword: string;
    alertType: "dropped" | "improved" | "lost" | "gained";
    previousPosition: number | null;
    currentPosition: number | null;
    change: number;
    severity: "critical" | "warning" | "info";
  }> = [];
  
  for (const [keyword, records] of keywordMap) {
    if (records.length < 2) continue;
    
    const current = records[0]?.position ?? null;
    const previous = records[1]?.position ?? null;
    
    // Lost ranking
    if (current === null && previous !== null) {
      alerts.push({
        keyword,
        alertType: "lost",
        previousPosition: previous,
        currentPosition: null,
        change: previous,
        severity: previous <= 10 ? "critical" : "warning",
      });
      continue;
    }
    
    // Gained ranking
    if (current !== null && previous === null) {
      alerts.push({
        keyword,
        alertType: "gained",
        previousPosition: null,
        currentPosition: current,
        change: -current,
        severity: current <= 10 ? "info" : "info",
      });
      continue;
    }
    
    if (current === null || previous === null) continue;
    
    const change = previous - current;
    
    // Significant drop
    if (change <= -dropThreshold) {
      alerts.push({
        keyword,
        alertType: "dropped",
        previousPosition: previous,
        currentPosition: current,
        change,
        severity: Math.abs(change) >= 10 ? "critical" : "warning",
      });
    }
    
    // Significant improvement
    if (change >= gainThreshold) {
      alerts.push({
        keyword,
        alertType: "improved",
        previousPosition: previous,
        currentPosition: current,
        change,
        severity: "info",
      });
    }
  }
  
  // Sort by severity and change magnitude
  alerts.sort((a, b) => {
    const severityOrder = { critical: 0, warning: 1, info: 2 };
    if (severityOrder[a.severity] !== severityOrder[b.severity]) {
      return severityOrder[a.severity] - severityOrder[b.severity];
    }
    return Math.abs(b.change) - Math.abs(a.change);
  });
  
  return alerts;
}

export default {
  checkKeywordRank,
  checkMultipleKeywords,
  getKeywordRankHistory,
  getRankDashboard,
  getPositionAlerts,
};
