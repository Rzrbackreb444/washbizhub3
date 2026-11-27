/**
 * GET /api/me/next-cta
 *
 * Returns the single next ask for the authenticated user, computed from real
 * purchase + subscription state. Server is the source of truth — clients
 * cannot self-mutate which CTA they see.
 *
 * Anonymous users get the default top-of-funnel CTA (Acquisition Memo). This
 * is fine: the CTA is the same as what any cold visitor would see on a
 * marketing page.
 *
 * See `shared/next-cta.ts` for the funnel doctrine that drives the response.
 */
import { Router } from "express";
import { db } from "../db";
import { sql } from "drizzle-orm";
import { getNextCTA, type NextCtaState } from "@shared/next-cta";

const router = Router();

const ANONYMOUS_STATE: NextCtaState = {
  tier: "free",
  daysActive: 0,
  memoCount: 0,
  hasSba: false,
  hasBundle: false,
  hasAcademy: false,
  hasLandlordProspectus: false,
  hasProjectBinder: false,
};

router.get("/api/me/next-cta", async (req: any, res) => {
  try {
    const sessionUser = req.user || (req.session as any)?.user;
    if (!sessionUser?.id) {
      return res.json({ cta: getNextCTA(ANONYMOUS_STATE) });
    }

    const result: any = await db.execute(sql`
      SELECT
        LOWER(COALESCE(u.subscription_tier, 'free'))      AS tier,
        u.subscription_updated_at                          AS sub_started_at,
        (
          SELECT COUNT(*) FROM acquisition_memos am
          WHERE am.user_id = u.id
            AND am.status = 'ready'
            AND am.is_showcase = false
        )                                                  AS memo_count,
        EXISTS (
          SELECT 1 FROM sba_lender_pack_purchases s
          WHERE LOWER(s.email) = LOWER(u.email)
            AND s.status = 'paid'
        )                                                  AS has_sba,
        EXISTS (
          SELECT 1 FROM report_purchases rp
          WHERE LOWER(rp.email) = LOWER(u.email)
            AND rp.report_type = 'buyer_bundle'
            AND rp.status = 'paid'
        )                                                  AS has_bundle,
        (
          EXISTS (
            SELECT 1 FROM enrollments e
            WHERE e.user_id = u.id AND e.course_id = 'doctrine-academy'
          )
          OR EXISTS (
            SELECT 1 FROM report_purchases rp
            WHERE LOWER(rp.email) = LOWER(u.email)
              AND rp.report_type = 'doctrine_academy'
              AND rp.status = 'paid'
          )
        )                                                  AS has_academy,
        EXISTS (
          SELECT 1 FROM document_orders d
          WHERE (d.user_id = u.id OR LOWER(d.email) = LOWER(u.email))
            AND d.product_type IN ('landlord_prospectus','landlord_prospectus_founder')
            AND d.status IN ('paid','in_review','ready','delivered')
        )                                                  AS has_landlord_prospectus,
        EXISTS (
          SELECT 1 FROM document_orders d
          WHERE (d.user_id = u.id OR LOWER(d.email) = LOWER(u.email))
            AND d.product_type = 'project_binder'
            AND d.status IN ('paid','in_review','ready','delivered')
        )                                                  AS has_project_binder
      FROM users u
      WHERE u.id = ${sessionUser.id}
      LIMIT 1
    `);
    const row = (result?.rows ?? result ?? [])[0];
    if (!row) {
      return res.json({ cta: getNextCTA(ANONYMOUS_STATE) });
    }

    const subStartedAt = row.sub_started_at ? new Date(row.sub_started_at) : null;
    const daysActive = subStartedAt
      ? Math.floor((Date.now() - subStartedAt.getTime()) / 86400000)
      : 0;

    const state: NextCtaState = {
      tier: String(row.tier || "free"),
      daysActive,
      memoCount: Number(row.memo_count || 0),
      hasSba: Boolean(row.has_sba),
      hasBundle: Boolean(row.has_bundle),
      hasAcademy: Boolean(row.has_academy),
      hasLandlordProspectus: Boolean(row.has_landlord_prospectus),
      hasProjectBinder: Boolean(row.has_project_binder),
    };

    return res.json({ cta: getNextCTA(state) });
  } catch (err: any) {
    console.error("[next-cta] error:", err?.message || err);
    // Fall back to the anonymous CTA on error — never 500 on a non-critical
    // marketing surface.
    return res.json({ cta: getNextCTA(ANONYMOUS_STATE) });
  }
});

export default router;
