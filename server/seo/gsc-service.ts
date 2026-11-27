/**
 * Google Search Console — admin dashboard performance summary.
 * Enterprise Grade Hardened with timeout safeguards, error boundaries, 
 * and robust network resilience.
 */

import jwt from "jsonwebtoken";
import { fetchSearchPerformance, type SearchQueryData } from "../search-console";

const SITE_URL = process.env.GSC_SITE_URL || "sc-domain:washbizhub.com";
const FETCH_TIMEOUT_MS = 12_000;

interface PerfRow {
  key: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscPerformanceResult {
  configured: boolean;
  reason?: string;
  siteUrl?: string;
  range?: { start: string; end: string };
  totals?: { clicks: number; impressions: number; ctr: number; position: number };
  topQueries?: PerfRow[];
  topPages?: PerfRow[];
}

async function getWebmastersAccessToken(): Promise<{ token: string | null; reason?: string }> {
  const direct = process.env.GSC_ACCESS_TOKEN;
  if (direct) return { token: direct };

  const sa = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!sa) {
    return {
      token: null,
      reason: "Set GOOGLE_SERVICE_ACCOUNT_JSON or GSC_ACCESS_TOKEN to enable Search Console performance.",
    };
  }

  let creds: any;
  try {
    creds = JSON.parse(sa);
  } catch {
    return { token: null, reason: "GOOGLE_SERVICE_ACCOUNT_JSON is not valid JSON." };
  }
  let { client_email, private_key } = creds;
  if (!client_email || !private_key) {
    return { token: null, reason: "Service account JSON missing client_email or private_key." };
  }
  private_key = private_key.replace(/\\n/g, "\n");

  const now = Math.floor(Date.now() / 1000);
  const payload = {
    iss: client_email,
    scope: "https://www.googleapis.com/auth/webmasters.readonly",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
  };
  let assertion: string;
  try {
    assertion = jwt.sign(payload, private_key, { algorithm: "RS256" });
  } catch (e: any) {
    return { token: null, reason: `Failed to sign JWT: ${e?.message || e}` };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const r = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
      }),
      signal: controller.signal,
    });
    
    if (!r.ok) {
      const t = await r.text();
      return { token: null, reason: `OAuth token exchange failed (${r.status}): ${t.substring(0, 200)}` };
    }
    const data = await r.json();
    if (!data.access_token) return { token: null, reason: "No access_token in response" };
    return { token: data.access_token };
  } catch (err: any) {
    return { token: null, reason: `OAuth token network error: ${err?.message || err}` };
  } finally {
    clearTimeout(timeoutId);
  }
}

function aggregate(rows: SearchQueryData[], dimension: "query" | "page"): PerfRow[] {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  const map = new Map<string, { clicks: number; impressions: number; positionSum: number; count: number }>();
  for (const r of rows) {
    const key = dimension === "query" ? r?.query : r?.page;
    if (!key) continue;
    const e = map.get(key) || { clicks: 0, impressions: 0, positionSum: 0, count: 0 };
    e.clicks += Number(r.clicks) || 0;
    e.impressions += Number(r.impressions) || 0;
    e.positionSum += Number(r.position) || 0;
    e.count++;
    map.set(key, e);
  }
  return Array.from(map.entries())
    .map(([key, s]) => ({
      key,
      clicks: s.clicks,
      impressions: s.impressions,
      ctr: s.impressions > 0 ? Math.round((s.clicks / s.impressions) * 10000) / 10000 : 0,
      position: s.count > 0 ? Math.round((s.positionSum / s.count) * 10) / 10 : 0,
    }))
    .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions)
    .slice(0, 25);
}

/**
 * Get a digestible performance summary for the admin dashboard.
 * @param days how many days back to query (default 28, max 90)
 */
export async function getGscPerformance(days: number = 28): Promise<GscPerformanceResult> {
  try {
    const d = Math.min(Math.max(days, 1), 90);
    const { token, reason } = await getWebmastersAccessToken();
    if (!token) return { configured: false, reason };

    const end = new Date();
    const start = new Date(Date.now() - d * 86400_000);
    const startStr = start.toISOString().split("T")[0];
    const endStr = end.toISOString().split("T")[0];

    const [queryRows, pageRows] = await Promise.all([
      fetchSearchPerformance(token, SITE_URL, startStr, endStr, ["query"]),
      fetchSearchPerformance(token, SITE_URL, startStr, endStr, ["page"]),
    ]);

    const totals = (queryRows || []).reduce(
      (acc, r) => {
        acc.clicks += Number(r?.clicks) || 0;
        acc.impressions += Number(r?.impressions) || 0;
        return acc;
      },
      { clicks: 0, impressions: 0 }
    );
    const ctr = totals.impressions > 0 ? totals.clicks / totals.impressions : 0;
    const avgPos =
      queryRows && queryRows.length > 0
        ? queryRows.reduce((s, r) => s + (Number(r?.position) || 0), 0) / queryRows.length
        : 0;

    return {
      configured: true,
      siteUrl: SITE_URL,
      range: { start: startStr, end: endStr },
      totals: {
        clicks: totals.clicks,
        impressions: totals.impressions,
        ctr: Math.round(ctr * 10000) / 10000,
        position: Math.round(avgPos * 10) / 10,
      },
      topQueries: aggregate(queryRows, "query"),
      topPages: aggregate(pageRows, "page"),
    };
  } catch (err: any) {
    console.error("[getGscPerformance] failed:", err?.message || err);
    return {
      configured: false,
      reason: `Search Console API error: ${err?.message || err}`,
    };
  }
}