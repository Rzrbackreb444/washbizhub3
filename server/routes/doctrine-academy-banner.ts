/**
 * Doctrine Academy ($499) banner eligibility endpoint (T4 — May 2026 push).
 *
 * Same cohort logic as the `engaged_pro_no_academy` admin-blast segment, but
 * scoped to the currently-authenticated user so we can show a dismissible
 * in-app banner only to people who would have received the email.
 *
 *   GET /api/banner/doctrine-academy-eligibility
 *     → { eligible: false, reason }                       // not eligible
 *     → { eligible: true, priceDollars, memoCount }       // eligible
 *
 * Server-side gating is the source of truth — client cannot self-enroll into
 * the banner by editing localStorage.
 */
import { Router } from "express";
import { db } from "../db";
import { sql } from "drizzle-orm";
import { DOCTRINE_ACADEMY_PRICE_CENTS } from "@shared/subscription-tiers";

const router = Router();

const MIN_MEMOS = 1;
const MIN_DAYS_ACTIVE = 30;

router.get("/api/banner/doctrine-academy-eligibility", async (req: any, res) => {
  try {
    const sessionUser = req.user || (req.session as any)?.user;
    if (!sessionUser?.id) {
      return res.json({ eligible: false, reason: "not_authenticated" });
    }

    const result: any = await db.execute(sql`
      SELECT
        LOWER(COALESCE(u.subscription_tier, '')) AS tier,
        u.subscription_updated_at                AS sub_started_at,
        (
          SELECT COUNT(*) FROM acquisition_memos am
          WHERE am.user_id = u.id
            AND am.status = 'ready'
            AND am.is_showcase = false
        )                                        AS memo_count,
        EXISTS (
          SELECT 1 FROM enrollments e
          WHERE e.user_id = u.id AND e.course_id = 'doctrine-academy'
        )                                        AS already_enrolled,
        EXISTS (
          SELECT 1 FROM report_purchases rp
          WHERE LOWER(rp.email) = LOWER(u.email)
            AND rp.report_type = 'doctrine_academy'
            AND rp.status = 'paid'
        )                                        AS already_purchased
      FROM users u
      WHERE u.id = ${sessionUser.id}
      LIMIT 1
    `);
    const row = (result?.rows ?? result ?? [])[0];
    if (!row) {
      return res.json({ eligible: false, reason: "user_not_found" });
    }

    if (!["pro", "business", "enterprise"].includes(row.tier)) {
      return res.json({ eligible: false, reason: "wrong_tier" });
    }
    if (row.already_enrolled || row.already_purchased) {
      return res.json({ eligible: false, reason: "already_owns_academy" });
    }
    const memoCount = Number(row.memo_count || 0);
    if (memoCount < MIN_MEMOS) {
      return res.json({ eligible: false, reason: "no_memos", memoCount });
    }
    const subStartedAt = row.sub_started_at ? new Date(row.sub_started_at) : null;
    const daysActive = subStartedAt
      ? Math.floor((Date.now() - subStartedAt.getTime()) / 86400000)
      : 0;
    if (daysActive < MIN_DAYS_ACTIVE) {
      return res.json({ eligible: false, reason: "too_new", daysActive });
    }

    return res.json({
      eligible: true,
      priceDollars: Math.round(DOCTRINE_ACADEMY_PRICE_CENTS / 100),
      memoCount,
      daysActive,
    });
  } catch (err: any) {
    console.error("[doctrine-academy-banner] eligibility error:", err?.message || err);
    return res.json({ eligible: false, reason: "error" });
  }
});

export default router;
