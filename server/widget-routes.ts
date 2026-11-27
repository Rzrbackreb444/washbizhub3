import type { Express, Request, Response } from "express";
import { db } from "./db";
import { widgetKeys } from "@shared/schema";
import { eq, and, sql } from "drizzle-orm";
import { requireAuth } from "./services/unified-auth";
import { runSiteScore } from "./sitescore-engine";
import type { UseCaseId } from "./sitescore-use-cases";
import { getRedis } from "./redis-connection";
import crypto from "crypto";

const DEMO_KEY = "demo";
const DAILY_LIMIT_FREE = 50;            // per registered key
const DEMO_DAILY_LIMIT_PER_IP = 50;     // per IP using the shared demo key
const DEMO_DAILY_LIMIT_GLOBAL = 1000;   // hard ceiling on TOTAL demo calls/day — caps AI/Google bleed
const CACHE_TTL_SECONDS = 60 * 60 * 24; // 24h — site fundamentals don't change daily
const CACHE_KEY_PREFIX = "sitescore:widget:v2:";
const DEMO_GLOBAL_COUNTER_PREFIX = "sitescore:demo:global:";

const VALID_USE_CASES: UseCaseId[] = [
  "restaurant", "retail", "coffee", "gym", "daycare",
  "dispensary", "real_estate", "salon", "laundromat",
  "opl", "auto_repair", "body_shop", "hotel", "dry_cleaner", "convenience_store",
  "general",
];

function getTodayDate() {
  return new Date().toISOString().slice(0, 10);
}

// Per-process daily counter, fallback when Redis unavailable
const usageTracker: Record<string, number> = {};
function trackUsage(key: string): boolean {
  const k = `${key}::${getTodayDate()}`;
  usageTracker[k] = (usageTracker[k] || 0) + 1;
  return usageTracker[k] <= DAILY_LIMIT_FREE;
}

function normalizeAddress(addr: string): string {
  return addr.toLowerCase().replace(/\s+/g, " ").trim();
}

function cacheKeyFor(address: string, useCase: UseCaseId): string {
  const hash = crypto.createHash("sha256").update(`${useCase}:${normalizeAddress(address)}`).digest("hex").slice(0, 32);
  return `${CACHE_KEY_PREFIX}${hash}`;
}

// Parse a key's domain field into a normalized allowlist.
// Supports comma-separated entries; each entry can be a bare host
// ("example.com") or an exact origin ("https://example.com").
// Returns [] when the field is null/empty (= no allowlist = allow any).
function parseDomainAllowlist(domainField: string | null | undefined): string[] {
  if (!domainField) return [];
  return domainField
    .split(",")
    .map(d => d.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, ""))
    .filter(Boolean)
    // Reject single-label entries like "com" or "localhost" that would over-match
    // (must contain at least one dot — e.g. "example.com", "sub.example.com")
    .filter(d => d.includes("."));
}

// Check whether a request Origin header is allowed for a given key's allowlist.
// Empty allowlist = unrestricted (back-compat for keys created before per-key CORS).
function originAllowedForKey(origin: string, domainField: string | null | undefined): boolean {
  const allowlist = parseDomainAllowlist(domainField);
  if (allowlist.length === 0) return true;
  let host: string;
  try {
    host = new URL(origin).hostname.toLowerCase();
  } catch {
    return false;
  }
  return allowlist.some(bare => {
    // Exact host match OR true subdomain match (literal dot prefix prevents
    // `evil-example.com` from matching `example.com`).
    return host === bare || host.endsWith(`.${bare}`);
  });
}

// Global demo-key daily counter — backed by Redis when available so the cap
// is enforced across all server instances. Hard ceiling on AI/Google bleed.
async function checkAndIncrementDemoGlobal(): Promise<{ allowed: boolean; count: number }> {
  const redis = getRedis();
  const key = `${DEMO_GLOBAL_COUNTER_PREFIX}${getTodayDate()}`;
  if (redis) {
    try {
      const count = await redis.incr(key);
      if (count === 1) await redis.expire(key, 60 * 60 * 26); // ~1 day + grace
      return { allowed: count <= DEMO_DAILY_LIMIT_GLOBAL, count };
    } catch {
      // Fall through to in-memory
    }
  }
  // In-memory fallback (single-instance only)
  const memKey = `__demo_global__::${getTodayDate()}`;
  usageTracker[memKey] = (usageTracker[memKey] || 0) + 1;
  return {
    allowed: usageTracker[memKey] <= DEMO_DAILY_LIMIT_GLOBAL,
    count: usageTracker[memKey],
  };
}

// Resolve the Access-Control-Allow-Origin value for a key/origin pair.
// Used by both OPTIONS preflight and GET. Returns null when origin is rejected.
async function resolveAllowedOrigin(key: string, origin: string): Promise<string | null> {
  if (key === DEMO_KEY || !key) return "*";
  const keyRecord = await db.query.widgetKeys.findFirst({
    where: and(eq(widgetKeys.key, key), eq(widgetKeys.active, true)),
  });
  if (!keyRecord) return null;
  if (!keyRecord.domain) return "*";
  if (!origin) return null;
  return originAllowedForKey(origin, keyRecord.domain) ? origin : null;
}

// Map an 8-subscore breakdown + facts into 3 friendly "strength" labels.
// Picks the top-scoring categories and converts them to broker-friendly copy
// using real facts when available.
function buildStrengths(
  subscores: Record<string, number>,
  facts: Record<string, any>,
): Array<{ label: string }> {
  const labelers: Record<string, () => string> = {
    demographics: () => {
      const renterPct = facts.renterPercentage;
      const income = facts.medianIncome;
      if (typeof renterPct === "number" && renterPct >= 45) return "High Renter Density";
      if (typeof income === "number" && income >= 75000) return "Affluent Demographics";
      return "Strong Demographics";
    },
    daytimePopulation: () => {
      const ratio = facts.daytimeBoostRatio;
      if (typeof ratio === "number" && ratio >= 1.3) return "Strong Foot Traffic";
      return "Solid Daytime Population";
    },
    competition: () => {
      const c1 = facts.competitorsWithin1Mi;
      if (typeof c1 === "number" && c1 <= 1) return "Low Competition Radius";
      return "Manageable Competition";
    },
    walkability: () => {
      const ws = facts.walkScore;
      const ts = facts.transitScore;
      if (typeof ts === "number" && ts >= 70) return "Strong Transit Access";
      if (typeof ws === "number" && ws >= 70) return "Highly Walkable";
      return "Good Walkability";
    },
    risk: () => "Low Disaster Risk",
    leaseAffordability: () => "Favorable Lease Costs",
    energyCost: () => "Low Energy Costs",
    visibilityAccess: () => "High Visibility & Access",
  };

  // Sort subscores descending, take top 3 distinct labels
  const sorted = Object.entries(subscores).sort((a, b) => b[1] - a[1]);
  const out: Array<{ label: string }> = [];
  const seen = new Set<string>();
  for (const [key] of sorted) {
    const labeler = labelers[key];
    if (!labeler) continue;
    const label = labeler();
    if (seen.has(label)) continue;
    seen.add(label);
    out.push({ label });
    if (out.length >= 3) break;
  }
  return out;
}

interface WidgetResponse {
  // Backward-compat fields (existing embeds depend on these)
  grade: string;
  score: number;
  gradeColor: string;
  opportunityLevel: string;
  address: string;
  strengths: Array<{ label: string }>;
  // New fields (richer SiteScore data)
  useCase: UseCaseId;
  subscores: Record<string, number>;
  confidenceLevel: "high" | "medium" | "low";
  dataCoverage: number;
  narrativeHeadline?: string;
  poweredBy: "SiteScore by WashBizHub";
  generatedAt: string;
  cached: boolean;
}

function gradeToOpportunity(grade: string): string {
  switch (grade) {
    case "A": return "Gold Mine Zone";
    case "B": return "High Opportunity";
    case "C": return "Good Potential";
    default: return "Room to Grow";
  }
}

async function computeRealScore(address: string, useCase: UseCaseId): Promise<WidgetResponse> {
  const report = await runSiteScore(address, useCase);
  return {
    grade: report.grade,
    score: report.overallScore,
    gradeColor: report.gradeColor,
    opportunityLevel: gradeToOpportunity(report.grade),
    address: report.formattedAddress,
    strengths: buildStrengths(report.subscores as any, report.facts as any),
    useCase: report.useCase,
    subscores: report.subscores as any,
    confidenceLevel: report.confidenceInterval.confidence,
    dataCoverage: report.dataCoverage,
    narrativeHeadline: report.narrative?.headline,
    poweredBy: "SiteScore by WashBizHub",
    generatedAt: report.generatedAt,
    cached: false,
  };
}

export function registerWidgetRoutes(app: Express) {
  // CORS preflight handler — same logic as GET so cross-origin browser fetches work
  app.options("/api/widget/cleanbi", async (req: Request, res: Response) => {
    const key = (req.query.key as string || "").trim();
    const origin = req.get("Origin") || "";
    const allowed = await resolveAllowedOrigin(key, origin);
    if (allowed) {
      res.setHeader("Access-Control-Allow-Origin", allowed);
      res.setHeader("Vary", "Origin");
    }
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Max-Age", "3600");
    return res.status(204).end();
  });

  // Public widget score endpoint — REAL scoring engine, 24h Redis-cached, per-key CORS
  app.get("/api/widget/cleanbi", async (req: Request, res: Response) => {
    const address = (req.query.address as string || "").trim();
    const key = (req.query.key as string || "").trim();
    const useCaseRaw = (req.query.useCase as string || "general").trim().toLowerCase();
    const useCase: UseCaseId = (VALID_USE_CASES as string[]).includes(useCaseRaw)
      ? (useCaseRaw as UseCaseId)
      : "general";
    const origin = req.get("Origin") || "";

    res.setHeader("Cache-Control", "public, max-age=3600");

    if (!address) {
      return res.status(400).json({ error: "address parameter required" });
    }

    // Auth: demo key or registered key
    let keyRecord: typeof widgetKeys.$inferSelect | undefined;
    if (key !== DEMO_KEY) {
      keyRecord = await db.query.widgetKeys.findFirst({
        where: and(eq(widgetKeys.key, key), eq(widgetKeys.active, true)),
      });

      if (!keyRecord) {
        return res.status(401).json({
          error: "Invalid or inactive API key. Get a free key at washbizhub.com/widget",
        });
      }

      // Per-key CORS allowlist enforcement (server-side check for non-browser clients;
      // browsers also enforce via the Access-Control-Allow-Origin response header below)
      if (origin && !originAllowedForKey(origin, keyRecord.domain)) {
        return res.status(403).json({
          error: `Origin ${origin} is not authorized for this API key. Update allowed domains at washbizhub.com/widget.`,
        });
      }

      // Daily limit (free tier)
      const withinLimit = trackUsage(key);
      if (!withinLimit) {
        return res.status(429).json({
          error: "Daily request limit reached (50/day). Upgrade at washbizhub.com/pricing",
        });
      }

      // Atomic usage increment — avoids read-modify-write race when multiple
      // requests for the same key arrive concurrently
      db.update(widgetKeys)
        .set({
          usageCount: sql`${widgetKeys.usageCount} + 1`,
          dailyUsageCount: sql`${widgetKeys.dailyUsageCount} + 1`,
          lastUsedDate: getTodayDate(),
        })
        .where(eq(widgetKeys.id, keyRecord.id))
        .catch(() => {});
    } else {
      // Demo key: per-IP cap (botnet-light defense) AND global daily cap
      // (financial circuit breaker — prevents AI/Google bill blow-up)
      const ip = req.ip || "unknown";
      const ipWithin = trackUsage(`demo::${ip}`);
      if (!ipWithin) {
        return res.status(429).json({
          error: "Demo key daily limit reached. Get your own free key at washbizhub.com/widget",
        });
      }
      const globalGate = await checkAndIncrementDemoGlobal();
      if (!globalGate.allowed) {
        return res.status(429).json({
          error: "Demo capacity exhausted for today. Get a free API key at washbizhub.com/widget for guaranteed access.",
        });
      }
    }

    // Set CORS header AFTER auth: demo key + keys without domain allowlist → *
    // Keys with domain allowlist → echo back the matched origin (with Vary)
    const allowedOrigin = key === DEMO_KEY || !keyRecord?.domain
      ? "*"
      : (origin && originAllowedForKey(origin, keyRecord.domain) ? origin : null);
    if (allowedOrigin) {
      res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
      if (allowedOrigin !== "*") res.setHeader("Vary", "Origin");
    }

    // Cache lookup (Redis)
    const redis = getRedis();
    const cacheKey = cacheKeyFor(address, useCase);
    if (redis) {
      try {
        const cached = await redis.get(cacheKey);
        if (cached) {
          const parsed = JSON.parse(cached) as WidgetResponse;
          parsed.cached = true;
          return res.json(parsed);
        }
      } catch {
        // Cache miss on parse error — fall through to compute
      }
    }

    // Compute real score
    try {
      const result = await computeRealScore(address, useCase);

      // Cache for 24h
      if (redis) {
        redis.setEx(cacheKey, CACHE_TTL_SECONDS, JSON.stringify(result)).catch(() => {});
      }

      return res.json(result);
    } catch (err: any) {
      // Honest failure — never return fabricated data.
      // Log the full error server-side, return a sanitized message to clients
      // (raw err.message can contain internal API keys, IPs, or stack snippets).
      const rawMessage = String(err?.message || "");
      const isGeocodeError = rawMessage.toLowerCase().includes("geocode") || rawMessage.toLowerCase().includes("address");
      console.error("[widget] SiteScore compute failed:", err);
      const statusCode = isGeocodeError ? 422 : 500;
      const safeMessage = isGeocodeError
        ? "Could not locate that address. Please use a full street address (street, city, state)."
        : "Scoring service is temporarily unavailable. Please try again in a moment.";
      return res.status(statusCode).json({
        error: safeMessage,
        hint: "Need help? Visit washbizhub.com/cleanbi-explorer for a full report.",
      });
    }
  });

  // Generate a new widget API key (auth required)
  app.post("/api/widget/keys", requireAuth, async (req: Request, res: Response) => {
    const user = (req as any).user;
    const { keyName, domain } = req.body;

    const key = crypto.randomBytes(24).toString("hex");

    const [newKey] = await db.insert(widgetKeys).values({
      userId: user.id,
      keyName: keyName || "My Widget",
      key,
      domain: domain || null,
    }).returning();

    res.json(newKey);
  });

  // List user's widget keys
  app.get("/api/widget/keys", requireAuth, async (req: Request, res: Response) => {
    const user = (req as any).user;
    const keys = await db.query.widgetKeys.findMany({
      where: eq(widgetKeys.userId, user.id),
      orderBy: (wk, { desc }) => [desc(wk.createdAt)],
    });
    res.json(keys);
  });

  // Delete a widget key
  app.delete("/api/widget/keys/:id", requireAuth, async (req: Request, res: Response) => {
    const user = (req as any).user;
    const id = parseInt(req.params.id);

    await db.update(widgetKeys)
      .set({ active: false })
      .where(and(eq(widgetKeys.id, id), eq(widgetKeys.userId, user.id)));

    res.json({ success: true });
  });

  console.log("✅ SiteScore Widget API routes registered (real engine, 24h cache)");
}
