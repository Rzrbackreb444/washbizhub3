/**
 * Self-service one-time "+3 day trial extension" CTA.
 *
 * POST /api/account/extend-trial
 *   - Auth required.
 *   - Idempotent + one-time-ever per user via sent_lifecycle_emails (kind="trial_extended").
 *   - Mutates Stripe subscription.trial_end when a stripeSubscriptionId exists,
 *     and always bumps users.trialEndDate so the in-app banner updates.
 *   - Only allowed while a trial is active (trialEndDate in the future,
 *     or subscriptionStatus="trialing"). Refuses if the trial already ended
 *     (we don't want to revive expired trials silently).
 *
 * GET  /api/account/extend-trial/eligibility
 *   - Returns { eligible, reason, alreadyUsed, daysLeft, newEndPreview }
 *   - Used by /account UI + the trial-ends-tomorrow email landing.
 */
import { Router, type Request, type Response } from "express";
import Stripe from "stripe";
import { db } from "../db";
import { users } from "@shared/schema";
import { eq, sql } from "drizzle-orm";
import { requireAuth, getUserId } from "../services/unified-auth";
import { alreadySent, claimOnce, releaseClaim } from "../lib/sent-lifecycle-emails";

const router = Router();

const EXTEND_DAYS = 3;
const EXTEND_KIND = "trial_extended";

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2025-02-24.acacia" as any })
  : null;

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

router.get("/eligibility", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ error: "Auth required" });

    const [row] = await db.select({
      id: users.id,
      trialEndDate: users.trialEndDate,
      subscriptionTier: users.subscriptionTier,
      stripeSubscriptionId: users.stripeSubscriptionId,
    }).from(users).where(eq(users.id, userId)).limit(1);

    if (!row) return res.status(404).json({ error: "User not found" });

    const used = await alreadySent(EXTEND_KIND, userId);
    const now = Date.now();
    let endMs = row.trialEndDate ? new Date(row.trialEndDate as any).getTime() : null;

    // Fallback: if local trialEndDate is missing/stale but Stripe says the
    // subscription is in `trialing` status, derive from Stripe. Covers users
    // whose local mirror lags the Stripe webhook.
    if ((!endMs || endMs <= now) && row.stripeSubscriptionId && stripe) {
      try {
        const sub = await stripe.subscriptions.retrieve(row.stripeSubscriptionId);
        if (sub.status === "trialing" && sub.trial_end) {
          endMs = sub.trial_end * 1000;
        }
      } catch (stripeErr: any) {
        console.warn("[extend-trial/eligibility] Stripe lookup failed:", stripeErr?.message);
      }
    }

    const daysLeft = endMs ? Math.max(0, Math.ceil((endMs - now) / (1000 * 60 * 60 * 24))) : 0;
    const trialActive = !!endMs && endMs > now;

    let reason = "";
    let eligible = true;
    if (used) { eligible = false; reason = "already_used"; }
    else if (!trialActive) { eligible = false; reason = endMs ? "trial_ended" : "no_trial"; }

    const newEndPreview = trialActive && endMs
      ? new Date(endMs + EXTEND_DAYS * 86400_000).toISOString()
      : null;

    return res.json({
      eligible,
      reason,
      alreadyUsed: used,
      daysLeft,
      currentEnd: endMs ? new Date(endMs).toISOString() : null,
      newEndPreview,
      extendDays: EXTEND_DAYS,
    });
  } catch (err) {
    console.error("[extend-trial/eligibility] error:", getErrorMessage(err));
    return res.status(500).json({ error: "Eligibility check failed" });
  }
});

router.post("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ error: "Auth required" });

    const [row] = await db.select({
      id: users.id,
      email: users.email,
      trialEndDate: users.trialEndDate,
      subscriptionTier: users.subscriptionTier,
      stripeSubscriptionId: users.stripeSubscriptionId,
    }).from(users).where(eq(users.id, userId)).limit(1);

    if (!row) return res.status(404).json({ error: "User not found" });

    let endMs = row.trialEndDate ? new Date(row.trialEndDate as any).getTime() : null;
    // Same Stripe fallback as /eligibility — accept a `trialing` Stripe
    // subscription even if the local mirror is stale or empty.
    if ((!endMs || endMs <= Date.now()) && row.stripeSubscriptionId && stripe) {
      try {
        const sub = await stripe.subscriptions.retrieve(row.stripeSubscriptionId);
        if (sub.status === "trialing" && sub.trial_end) {
          endMs = sub.trial_end * 1000;
        }
      } catch (stripeErr: any) {
        console.warn("[extend-trial] Stripe lookup failed:", stripeErr?.message);
      }
    }
    if (!endMs || endMs <= Date.now()) {
      return res.status(400).json({ error: "Trial not active", reason: endMs ? "trial_ended" : "no_trial" });
    }

    const newEndMs = endMs + EXTEND_DAYS * 86400_000;
    const newEndDate = new Date(newEndMs);

    // Atomically claim the one-time slot via the shared lifecycle-emails
    // helper. Returns false if another concurrent request already won; that
    // is the gate against double-extensions.
    const claimed = await claimOnce(EXTEND_KIND, userId);
    if (!claimed) {
      return res.status(409).json({ error: "Already used", reason: "already_used" });
    }

    // Push Stripe first (so we don't get an inconsistent state where DB says
    // the trial moved but Stripe charges them on the old date). If there's no
    // Stripe sub (rare — local trial only), skip the Stripe call.
    if (row.stripeSubscriptionId && stripe) {
      try {
        await stripe.subscriptions.update(row.stripeSubscriptionId, {
          trial_end: Math.floor(newEndMs / 1000),
          proration_behavior: "none",
        });
      } catch (stripeErr: any) {
        // Stripe failed — release the claim so the user can retry (or get
        // support help). Best-effort; if release fails the user just loses
        // their one-time courtesy, which is the safer side to err on.
        console.error("[extend-trial] Stripe update failed:", stripeErr?.message);
        try { await releaseClaim(EXTEND_KIND, userId); } catch { /* noop */ }
        return res.status(502).json({ error: "Stripe extension failed", detail: stripeErr?.message });
      }
    }

    // Atomic DB update — write the authoritative `newEndDate` we already
    // computed from the resolved `endMs` (which transparently honors the
    // Stripe-fallback path when the local mirror was stale). The CASE clause
    // also guards a concurrent admin-extension race: only overwrite if the
    // new date is later than whatever is currently in the DB.
    const [updated] = await db.update(users)
      .set({
        trialEndDate: sql`CASE
          WHEN ${users.trialEndDate} IS NULL OR ${users.trialEndDate} < ${newEndDate}
            THEN ${newEndDate}
          ELSE ${users.trialEndDate}
        END`,
      })
      .where(eq(users.id, userId))
      .returning({ id: users.id, trialEndDate: users.trialEndDate });

    const finalEnd = updated?.trialEndDate ? new Date(updated.trialEndDate as any) : newEndDate;
    console.log(`[extend-trial] user=${userId} (${row.email}) +${EXTEND_DAYS}d → ${finalEnd.toISOString()} (sub=${row.stripeSubscriptionId || "none"})`);

    return res.json({
      ok: true,
      daysAdded: EXTEND_DAYS,
      newEnd: finalEnd.toISOString(),
    });
  } catch (err) {
    console.error("[extend-trial] error:", getErrorMessage(err));
    return res.status(500).json({ error: "Trial extension failed" });
  }
});

export default router;
