// Retention cleanup for `homepage_tool_clicks`.
//
// The admin homepage-analytics report only ever queries the last 30 days, so
// rows older than the retention window are pure storage cost. This job runs
// alongside the other daily crons and deletes anything older than ~90 days.
//
// Idempotent: deleting an already-empty range is a no-op. Safe to re-run.

import { db } from "../db";
import { sql } from "drizzle-orm";

export const HOMEPAGE_CLICKS_RETENTION_DAYS = 90;

export interface HomepageClicksRetentionResult {
  ranAt: string;
  cutoff: string;
  deleted: number;
  durationMs: number;
}

let lastRun: HomepageClicksRetentionResult | null = null;

export function getLastHomepageClicksRetentionRun(): HomepageClicksRetentionResult | null {
  return lastRun;
}

export async function runHomepageClicksRetention(
  retentionDays: number = HOMEPAGE_CLICKS_RETENTION_DAYS,
): Promise<HomepageClicksRetentionResult> {
  const startedAt = Date.now();
  const cutoff = new Date(startedAt - retentionDays * 24 * 60 * 60 * 1000);

  const result = await db.execute(sql`
    DELETE FROM homepage_tool_clicks WHERE created_at < ${cutoff}
  `);
  const deleted = (result as unknown as { rowCount: number | null }).rowCount ?? 0;

  const summary: HomepageClicksRetentionResult = {
    ranAt: new Date(startedAt).toISOString(),
    cutoff: cutoff.toISOString(),
    deleted,
    durationMs: Date.now() - startedAt,
  };
  lastRun = summary;
  console.log(
    `[homepage-clicks-retention] deleted ${deleted} row(s) older than ${cutoff.toISOString()} (${summary.durationMs}ms)`,
  );
  return summary;
}
