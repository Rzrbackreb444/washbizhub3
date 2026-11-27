/**
 * One-shot backfill: populate `users.subscription_updated_at` for legacy
 * trial-bearing users where the column is NULL.
 *
 * Why: Task #29 anchored the homepage-analytics "Pro trial started" credit on
 * `users.subscription_updated_at` landing within 7 days of the click. Going
 * forward `updateUserSubscriptionState()` stamps the column on every tier
 * write, but rows last touched before that helper existed may still have NULL
 * — so a recent legacy trial won't credit the click that produced it. The
 * funnel-stats trialing counter has the same blind spot
 * (COALESCE(subscription_updated_at, created_at) > cutoff).
 *
 * What: For every user with `trial_end_date IS NOT NULL` AND
 * `subscription_updated_at IS NULL`, set
 *   subscription_updated_at = trial_end_date - <tier trialDays>
 * (with a `created_at` fallback when the computed value would be in the
 * future or the tier has no trial). Idempotent: only touches NULL rows.
 *
 * Usage:
 *   npx tsx scripts/backfill-subscription-updated-at.ts          # dry-run
 *   npx tsx scripts/backfill-subscription-updated-at.ts --apply  # write
 */

import { db } from "../server/db";
import { users } from "../shared/schema";
import { TIERS, normalizeTierId } from "../shared/subscription-tiers";
import { and, eq, isNull, isNotNull, sql } from "drizzle-orm";

const APPLY = process.argv.includes("--apply");

async function main() {
  const candidates = await db
    .select({
      id: users.id,
      tier: users.subscriptionTier,
      trialEndDate: users.trialEndDate,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(
      and(
        isNull(users.subscriptionUpdatedAt),
        isNotNull(users.trialEndDate),
      ),
    );

  console.log(
    `Found ${candidates.length} user(s) with trial_end_date set and subscription_updated_at NULL.`,
  );

  let updated = 0;
  let skipped = 0;
  const samples: Array<{ id: string; tier: string; from: string }> = [];

  for (const u of candidates) {
    if (!u.trialEndDate) {
      skipped++;
      continue;
    }
    const tierId = normalizeTierId(u.tier);
    const trialDays = TIERS[tierId].trialDays;

    let stamp: Date;
    if (trialDays > 0) {
      stamp = new Date(
        u.trialEndDate.getTime() - trialDays * 24 * 60 * 60 * 1000,
      );
    } else if (u.createdAt) {
      stamp = u.createdAt;
    } else {
      skipped++;
      continue;
    }

    // Fallback: if the computed start is in the future (clock skew, weirdly
    // long trial_end_date), use created_at instead so we never invent a
    // future "tier change" anchor.
    const now = new Date();
    if (stamp.getTime() > now.getTime() && u.createdAt) {
      stamp = u.createdAt;
    }

    if (samples.length < 5) {
      samples.push({
        id: u.id,
        tier: tierId,
        from: stamp.toISOString(),
      });
    }

    if (APPLY) {
      await db
        .update(users)
        .set({ subscriptionUpdatedAt: stamp })
        .where(
          and(
            eq(users.id, u.id),
            isNull(users.subscriptionUpdatedAt),
          ),
        );
    }
    updated++;
  }

  console.log(`\nSample (up to 5):`);
  for (const s of samples) {
    console.log(`  ${s.id}  tier=${s.tier}  -> ${s.from}`);
  }

  console.log(
    `\n${APPLY ? "Applied" : "Would apply"}: ${updated}, skipped: ${skipped}`,
  );
  if (!APPLY) {
    console.log(`(dry-run — re-run with --apply to write)`);
  }

  // Quick post-check so the operator can confirm at a glance.
  const remaining = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(users)
    .where(
      and(
        isNull(users.subscriptionUpdatedAt),
        isNotNull(users.trialEndDate),
      ),
    );
  console.log(
    `Remaining trial-bearing users with NULL subscription_updated_at: ${remaining[0]?.n ?? 0}`,
  );

  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
