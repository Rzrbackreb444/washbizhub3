import crypto from "crypto";
import { sql, eq, and } from "drizzle-orm";
import { db } from "../db";
import { usageQuotas } from "@shared/schema";

export type Period = "month" | "week" | "day";

export interface QuotaResult {
  allowed: boolean;
  count: number;
  remaining: number;
  limit: number;
  periodKey: string;
}

// Salted SHA-256 of the IP. Salt is the application SESSION_SECRET so the hash
// is not re-identifiable via a generic IPv4 dictionary attack on a leaked DB.
// Falls back to a fixed sentinel only if SESSION_SECRET is missing (dev only).
const IP_SALT = process.env.SESSION_SECRET || "wbh-quota-salt-dev-only";
export function hashIp(ip: string): string {
  return crypto
    .createHmac("sha256", IP_SALT)
    .update(ip || "unknown")
    .digest("hex")
    .slice(0, 32);
}

export function periodKey(period: Period, now: Date = new Date()): string {
  if (period === "month") {
    return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  }
  if (period === "day") {
    // YYYY-MM-DD UTC — resets at 00:00 UTC daily.
    return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-${String(now.getUTCDate()).padStart(2, "0")}`;
  }
  // ISO-8601 week number (Thursday-shift; week-year may differ from calendar year)
  const tmp = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const day = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

interface EnforceOpts {
  feature: string;
  identifier: string;
  period: Period;
  limit: number;
  uniqueKey?: string;
  dryRun?: boolean;
}

async function readRow(feature: string, identifier: string, pk: string) {
  const rows = await db
    .select()
    .from(usageQuotas)
    .where(
      and(
        eq(usageQuotas.feature, feature),
        eq(usageQuotas.identifier, identifier),
        eq(usageQuotas.periodKey, pk),
      ),
    )
    .limit(1);
  return rows[0];
}

export async function enforceFreeQuota(opts: EnforceOpts): Promise<QuotaResult> {
  const { feature, identifier, period, limit, uniqueKey, dryRun } = opts;
  const pk = periodKey(period);

  if (limit < 0) {
    return { allowed: true, count: 0, remaining: -1, limit: -1, periodKey: pk };
  }
  if (limit === 0) {
    const existing = await readRow(feature, identifier, pk);
    return { allowed: false, count: existing?.count ?? 0, remaining: 0, limit, periodKey: pk };
  }

  if (dryRun) {
    const existing = await readRow(feature, identifier, pk);
    const seenKeys: string[] = existing?.uniqueKeys ?? [];
    if (uniqueKey && seenKeys.includes(uniqueKey)) {
      return { allowed: true, count: existing!.count, remaining: Math.max(0, limit - existing!.count), limit, periodKey: pk };
    }
    const c = existing?.count ?? 0;
    return { allowed: c < limit, count: c, remaining: Math.max(0, limit - c), limit, periodKey: pk };
  }

  // ─── Atomic single-statement upsert with conditional increment ──────────
  // INSERT path: row doesn't exist → create at count=1 with [uniqueKey?].
  // UPDATE path (ON CONFLICT): row exists → setWhere gates the increment by:
  //   - count < limit (don't blow past ceiling)
  //   - uniqueKey not already present (idempotent unique-key flows)
  // If setWhere fails, Postgres treats it as a no-op and RETURNING is empty.
  // Atomicity is at row-lock granularity — concurrent requests serialize on
  // the conflict resolution step, so two parallel UPDATEs cannot both pass
  // count<limit on the same row.
  const result = await db
    .insert(usageQuotas)
    .values({
      feature,
      identifier,
      periodKey: pk,
      count: 1,
      uniqueKeys: uniqueKey ? [uniqueKey] : [],
    })
    .onConflictDoUpdate({
      target: [usageQuotas.feature, usageQuotas.identifier, usageQuotas.periodKey],
      set: {
        count: sql`${usageQuotas.count} + 1`,
        uniqueKeys: uniqueKey
          ? sql`array_append(coalesce(${usageQuotas.uniqueKeys}, ARRAY[]::text[]), ${uniqueKey})`
          : sql`${usageQuotas.uniqueKeys}`,
        updatedAt: new Date(),
      },
      setWhere: and(
        sql`${usageQuotas.count} < ${limit}`,
        uniqueKey
          ? sql`NOT (${uniqueKey}::text = ANY(coalesce(${usageQuotas.uniqueKeys}, ARRAY[]::text[])))`
          : sql`true`,
      ),
    })
    .returning({ count: usageQuotas.count, uniqueKeys: usageQuotas.uniqueKeys });

  if (result.length > 0) {
    const newCount = result[0].count;
    return { allowed: true, count: newCount, remaining: Math.max(0, limit - newCount), limit, periodKey: pk };
  }

  // setWhere filtered the UPDATE → either limit reached or duplicate uniqueKey.
  // Re-read to disambiguate (idempotent allow vs hard deny).
  const after = await readRow(feature, identifier, pk);
  const afterKeys: string[] = after?.uniqueKeys ?? [];
  const c = after?.count ?? 0;
  if (uniqueKey && afterKeys.includes(uniqueKey)) {
    return { allowed: true, count: c, remaining: Math.max(0, limit - c), limit, periodKey: pk };
  }
  return { allowed: false, count: c, remaining: 0, limit, periodKey: pk };
}

export async function peekQuota(opts: Omit<EnforceOpts, "dryRun">): Promise<QuotaResult> {
  return enforceFreeQuota({ ...opts, dryRun: true });
}

// ─── Per-user daily AI cost cap ─────────────────────────────────────────────
// Pro/Business/Enterprise users bypass *credit spend* (proUnlimited), but we
// still need a sane daily ceiling on LLM-burning endpoints so a single rogue
// or compromised account can't drain the Anthropic/OpenAI bill. Industry-
// standard "unlimited reasonable use" — Claude Pro and ChatGPT Plus both
// enforce hidden daily ceilings for the same reason.
//
// Returns a 429-shaped object the caller can splice into a response. Keyed by
// userId only (no IP fallback) — anonymous traffic should never hit the
// expensive endpoints these caps protect.
export interface DailyAiCapResult {
  allowed: boolean;
  used: number;
  remaining: number;
  limit: number;
  resetsAt: string; // ISO timestamp of next 00:00 UTC
}

export async function enforceUserDailyAiCap(
  userId: string,
  feature: string,
  dailyLimit: number,
): Promise<DailyAiCapResult> {
  const r = await enforceFreeQuota({
    feature: `ai_daily:${feature}`,
    identifier: `u:${userId}`,
    period: "day",
    limit: dailyLimit,
  });
  // Next reset = tomorrow 00:00 UTC.
  const t = new Date();
  t.setUTCHours(24, 0, 0, 0);
  return {
    allowed: r.allowed,
    used: r.count,
    remaining: r.remaining,
    limit: r.limit,
    resetsAt: t.toISOString(),
  };
}
