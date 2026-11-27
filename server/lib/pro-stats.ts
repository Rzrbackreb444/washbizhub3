// Anonymized Pro retention metric — answers "how much do Pro members
// actually use the platform?" for the pricing page Pro card.
//
// Single number we promise: average analyses per active Pro member,
// trailing 30 days. Computed from `usage_quotas` (which has feature +
// identifier `u:<userId>` + monthly period_key) joined against the set
// of users currently on a paid tier.
//
// Cached 30 min in memory — the number doesn't move fast and the
// pricing page hits this on every render.

import { db } from "../db";
import { sql } from "drizzle-orm";

export interface ProStats {
  activeProCount: number;
  avgAnalysesPerProPerMonth: number;
  totalMemosGenerated: number;
  computedAt: string;
}

interface CachedStats {
  data: ProStats;
  expiresAt: number;
}

let cache: CachedStats | null = null;
const CACHE_MS = 30 * 60 * 1000;

const FALLBACK: ProStats = {
  activeProCount: 0,
  avgAnalysesPerProPerMonth: 0,
  totalMemosGenerated: 0,
  computedAt: new Date(0).toISOString(),
};

function rows<T = any>(result: any): T[] {
  return (result?.rows ?? result ?? []) as T[];
}

export async function getProStats(): Promise<ProStats> {
  if (cache && cache.expiresAt > Date.now()) return cache.data;

  try {
    const monthKey = new Date().toISOString().slice(0, 7); // 'YYYY-MM'

    // Active Pro+ count
    const proRows = rows<any>(await db.execute(sql`
      SELECT count(*)::int AS n FROM users
      WHERE subscription_tier IN ('pro','business','enterprise')
        AND (subscription_status IS NULL OR subscription_status IN ('active','trialing'))
    `));
    const activeProCount = Number(proRows[0]?.n ?? 0);

    // Average CLEANBI runs per Pro this month (uses cleanbi_full_report feature)
    let avg = 0;
    if (activeProCount > 0) {
      const usageRows = rows<any>(await db.execute(sql`
        SELECT COALESCE(AVG(uq.count), 0)::float AS avg_count
        FROM usage_quotas uq
        JOIN users u ON uq.identifier = 'u:' || u.id
        WHERE uq.feature IN ('cleanbi_full_report','cleanbi_letter','acquisition_memo','sitescore')
          AND uq.period_key = ${monthKey}
          AND u.subscription_tier IN ('pro','business','enterprise')
      `));
      avg = Number(usageRows[0]?.avg_count ?? 0);
    }

    // Total memos generated all-time (excluding showcases)
    const memoRows = rows<any>(await db.execute(sql`
      SELECT count(*)::int AS n FROM acquisition_memos
      WHERE status = 'ready' AND (is_showcase IS NULL OR is_showcase = false)
    `));
    const totalMemosGenerated = Number(memoRows[0]?.n ?? 0);

    const data: ProStats = {
      activeProCount,
      avgAnalysesPerProPerMonth: Math.round(avg * 10) / 10,
      totalMemosGenerated,
      computedAt: new Date().toISOString(),
    };
    cache = { data, expiresAt: Date.now() + CACHE_MS };
    return data;
  } catch (err: any) {
    console.error("[pro-stats] failed:", err?.message);
    return FALLBACK;
  }
}
