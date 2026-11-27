/**
 * Property Watchlist — weekly auto-rescore + digest email for users who saved
 * laundromats in My Laundromat. Mirrors the deal-digest scheduler pattern.
 *
 * Flow:
 *  1. recomputePropertyScores(): for every owner_property with lat/lng, hit
 *     the same enrichment + scoring pipeline used by /api/cleanbi-explorer/analyze,
 *     write a row to property_score_history, and update the property's current
 *     cleanbi_score / cleanbi_grade.
 *  2. sendWatchlistDigests(): for every user with >=1 saved property AND
 *     watchlist_digest_enabled=true, build a per-user summary diffing this
 *     week's snapshot against the prior one, then email it via Resend.
 *
 * Both are idempotent: rerunning recompute the same day just adds another
 * snapshot; the digest uses the two most-recent snapshots regardless of
 * timing.
 */

import { db } from "./db";
import { ownerProperties, propertyScoreHistory, users } from "@shared/schema";
import { eq, desc, sql } from "drizzle-orm";
import { calculateQuickCLEANBIScore } from "./cleanbi-master-formulas";
import { enrichCLEANBIData } from "./cleanbi-data-enrichment";
import { sendWatchlistDigestEmail, type WatchlistPropertySummary } from "./email/property-watchlist-digest";

interface RecomputeStats {
  scanned: number;
  updated: number;
  failed: number;
}

export async function recomputePropertyScores(): Promise<RecomputeStats> {
  const stats: RecomputeStats = { scanned: 0, updated: 0, failed: 0 };
  const props = await db.select().from(ownerProperties);

  for (const prop of props) {
    stats.scanned++;
    if (!prop.address) continue;

    try {
      // Re-run the same scoring pipeline used by the explorer's analyze route.
      const enriched = await enrichCLEANBIData(prop.address, "free" as any);
      const quick: any = calculateQuickCLEANBIScore(enriched as any);
      const score = Math.round(quick.score ?? quick.totalScore ?? 0);
      const grade = quick.grade ?? null;
      if (!score) continue;

      await db.insert(propertyScoreHistory).values({
        propertyId: prop.id,
        userId: prop.userId,
        score,
        grade,
        competitorCount: null,
      });

      await db
        .update(ownerProperties)
        .set({ cleanbiScore: score, cleanbiGrade: grade, updatedAt: new Date() })
        .where(eq(ownerProperties.id, prop.id));

      stats.updated++;
    } catch (err: any) {
      stats.failed++;
      console.error(`[Watchlist] Recompute failed for property ${prop.id}: ${err.message}`);
    }
  }

  return stats;
}

export async function sendWatchlistDigests(): Promise<{ sent: number; skipped: number }> {
  let sent = 0;
  let skipped = 0;

  // Distinct users with saved properties + opt-in.
  const eligible = await db.execute(sql`
    SELECT DISTINCT op.user_id
    FROM owner_properties op
    JOIN users u ON u.id = op.user_id
    WHERE COALESCE(u.watchlist_digest_enabled, TRUE) = TRUE
      AND u.email IS NOT NULL
  `);

  for (const row of eligible.rows as Array<{ user_id: string }>) {
    const userId = row.user_id;
    try {
      const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      if (!user?.email) { skipped++; continue; }

      const userProps = await db.select().from(ownerProperties).where(eq(ownerProperties.userId, userId));
      if (userProps.length === 0) { skipped++; continue; }

      const summaries: WatchlistPropertySummary[] = [];
      for (const p of userProps) {
        const history = await db
          .select()
          .from(propertyScoreHistory)
          .where(eq(propertyScoreHistory.propertyId, p.id))
          .orderBy(desc(propertyScoreHistory.capturedAt))
          .limit(2);

        const current = history[0];
        const previous = history[1];
        if (!current) continue; // No snapshot yet — skip until next recompute round.

        summaries.push({
          propertyId: p.id,
          name: p.name,
          address: p.address,
          currentScore: current.score,
          currentGrade: current.grade,
          previousScore: previous?.score ?? null,
          previousGrade: previous?.grade ?? null,
          scoreDelta: previous?.score != null && current.score != null ? current.score - previous.score : null,
          competitorCount: current.competitorCount,
          competitorDelta: previous?.competitorCount != null && current.competitorCount != null
            ? current.competitorCount - previous.competitorCount
            : null,
        });
      }

      if (summaries.length === 0) { skipped++; continue; }

      const ok = await sendWatchlistDigestEmail({
        to: user.email,
        firstName: user.firstName ?? null,
        userId,
        properties: summaries,
      });
      if (ok) sent++; else skipped++;
    } catch (err: any) {
      skipped++;
      console.error(`[Watchlist] Digest failed for user ${userId}: ${err.message}`);
    }
  }

  return { sent, skipped };
}

export async function runWeeklyWatchlist(): Promise<void> {
  console.log("[Watchlist] Recomputing property scores…");
  const recompute = await recomputePropertyScores();
  console.log(`[Watchlist] Recompute done — scanned=${recompute.scanned} updated=${recompute.updated} failed=${recompute.failed}`);

  console.log("[Watchlist] Sending digest emails…");
  const digest = await sendWatchlistDigests();
  console.log(`[Watchlist] Digests done — sent=${digest.sent} skipped=${digest.skipped}`);
}
