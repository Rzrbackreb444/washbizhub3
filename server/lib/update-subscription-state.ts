/**
 * UPDATE USER SUBSCRIPTION STATE — single helper for tier consistency.
 *
 * Why this exists:
 *  Stripe webhooks were updating subscriptionTier/isPro from 5+ separate
 *  places in server/index.ts. Every webhook tier write goes through this
 *  helper so the columns stay consistent and the audit trail is centralized.
 *
 *  2026-05 CONSOLIDATION: the legacy cleanbiTier / cleanbiSubscriptionStatus /
 *  cleanbiSubscriptionId columns have been dropped from the users table.
 *  CLEANBI entitlement now derives from subscriptionTier in
 *  getUserCLEANBITier() — this helper writes subscriptionTier only.
 */

import Stripe from "stripe";
import { db } from "../db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";
import { normalizeTierId, type TierId } from "@shared/subscription-tiers";

export interface UpdateSubscriptionStateInput {
  /** Either userId OR stripeCustomerId must be provided. */
  userId?: string;
  stripeCustomerId?: string;
  /** Canonical tier; aliases ("starter", "cleanbi_pro", etc.) are normalized. */
  tier: string;
  /** Stripe subscription status: "active" | "trialing" | "canceled" | "refunded" | etc. */
  status: string;
  /** Stripe subscription id, if known. Pass null to clear. */
  stripeSubscriptionId?: string | null;
  /** Stripe customer id, if known and not used as the lookup key. */
  setStripeCustomerId?: string;
  /** Stripe trial end (Date). When set, written to BOTH trial_end_date and trial_ends_at columns. */
  trialEnd?: Date | null;
}

/**
 * Writes membership (subscriptionTier / isPro / stripeSubscriptionId).
 *
 * - active|trialing  → tier granted
 * - anything else    → reset to free
 */
export async function updateUserSubscriptionState(
  input: UpdateSubscriptionStateInput
): Promise<{ rowsAffected: number; tier: TierId; isActive: boolean }> {
  const { userId, stripeCustomerId, status, stripeSubscriptionId, setStripeCustomerId } = input;

  if (!userId && !stripeCustomerId) {
    throw new Error("updateUserSubscriptionState: userId or stripeCustomerId required");
  }

  const isActive = status === "active" || status === "trialing";
  const requested = normalizeTierId(input.tier);
  const tier: TierId = isActive ? requested : "free";

  const where = userId
    ? eq(users.id, userId)
    : eq(users.stripeCustomerId, stripeCustomerId!);

  // Read previous tier so we can stamp `subscriptionUpdatedAt` ONLY on a
  // genuine tier transition (e.g. free → pro, pro → business, pro → free).
  // Stamping on every webhook write would over-attribute homepage-click →
  // Pro-upgrade conversions whenever Stripe fires non-upgrade updates
  // (payment-method changes, metadata edits, renewal-cycle ticks, etc.).
  const [prev] = await db
    .select({
      subscriptionTier: users.subscriptionTier,
      stripeSubscriptionId: users.stripeSubscriptionId,
    })
    .from(users)
    .where(where)
    .limit(1);
  const prevTier: TierId = normalizeTierId(prev?.subscriptionTier ?? "free");
  const tierChanged = prevTier !== tier;

  // GHOST-CANCEL GUARD — the anon→authed checkout race (see server/index.ts
  // dup-cleanup ~line 1454) cancels the newer duplicate sub. When Stripe
  // later fires customer.subscription.updated with status=canceled for that
  // duplicate, this helper would wipe the user's tier even though the
  // SURVIVING subscription is still active in Stripe.
  //
  // Block the wipe when:
  //   - the incoming write would downgrade the user (isActive=false)
  //   - the user row currently holds a DIFFERENT stripeSubscriptionId
  //   - that current sub is non-empty (i.e. we have something to protect)
  //
  // Skipping is safe because the user's actual current sub is unchanged;
  // its own canceled/updated events will still drive correct state. The
  // drift cron is a final backstop if all webhooks miss.
  if (
    !isActive &&
    stripeSubscriptionId &&
    prev?.stripeSubscriptionId &&
    prev.stripeSubscriptionId !== stripeSubscriptionId
  ) {
    console.log(
      `🛡️  ghost-cancel ignored: incoming ${stripeSubscriptionId} (${status}) ≠ current ${prev.stripeSubscriptionId} — user state preserved`,
    );
    return { rowsAffected: 0, tier: prevTier, isActive: prevTier !== "free" };
  }

  const set: Partial<typeof users.$inferInsert> = {
    subscriptionTier: tier,
    isPro: isActive && tier !== "free",
  };
  if (tierChanged) {
    // Anchor for time-bounded attribution (homepage-click → paid upgrade
    // within 7d) and lifecycle/winback queries that need a "last tier
    // change" timestamp. Set only on real transitions.
    set.subscriptionUpdatedAt = new Date();
  }

  if (stripeSubscriptionId !== undefined) {
    set.stripeSubscriptionId = stripeSubscriptionId;
  }
  if (setStripeCustomerId) {
    set.stripeCustomerId = setStripeCustomerId;
  }

  // Trial timestamp dual-write — historical drift left two columns:
  //   trial_end_date  → admin /trials dashboard reads this
  //   trial_ends_at   → lifecycle-cron (day-5 nudge, ends-tomorrow email) reads this
  // Always set both when we know the trial end so neither surface stays blank.
  if (input.trialEnd !== undefined) {
    set.trialEndDate = input.trialEnd;
    set.trialEndsAt = input.trialEnd;
  }
  set.subscriptionStatus = status;

  const result = await db.update(users).set(set).where(where).returning({ id: users.id });

  return { rowsAffected: result.length, tier, isActive };
}

/**
 * RECONCILE ONE USER FROM STRIPE — pulls the live subscription state for a
 * given Stripe customer and writes it through updateUserSubscriptionState().
 *
 * Why this exists:
 *  When a Stripe webhook drops (network blip, our handler errors, dup-cleanup
 *  race) the user row can end up with the right TIER but wrong STATUS /
 *  missing TRIAL_ENDS_AT. That breaks the trial-end warning email + in-app
 *  "X days left" banner — the user gets silently charged with no heads-up
 *  and opens a refund ticket.
 *
 *  This is the single canonical "force re-sync this customer" path. Called by:
 *   - admin endpoint POST /api/admin/subscription-reconcile/:customerId
 *   - the daily subscription-drift cron's auto-heal step
 *
 * Returns the most relevant entitled subscription's state, or null if the
 * customer has no entitled sub in Stripe (in which case we flip them to free).
 */
export async function reconcileUserSubscriptionFromStripe(
  stripeCustomerId: string,
  stripe?: Stripe,
  opts?: {
    /**
     * When set, prefer the subscription with this exact id (must still be
     * entitled + have tier metadata). Used by the drift cron so the heal
     * writes the SAME sub the scan flagged, not whichever Stripe returns
     * first when sorted by created.
     */
    preferSubscriptionId?: string;
  },
): Promise<{
  rowsAffected: number;
  tier: TierId;
  status: string;
  trialEnd: Date | null;
  stripeSubscriptionId: string | null;
  skipped?: "no_tier_metadata";
} | null> {
  const client =
    stripe ||
    (process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null);
  if (!client) throw new Error("reconcileUserSubscriptionFromStripe: STRIPE_SECRET_KEY missing");

  const list = await client.subscriptions.list({
    customer: stripeCustomerId,
    status: "all",
    limit: 100,
  });

  // Entitled-for-write = statuses where updateUserSubscriptionState() will
  // actually grant a paid tier (active|trialing). Including past_due/unpaid
  // here would be a footgun: the update helper forces non-active/trialing to
  // 'free', so reconcile would silently downgrade a customer whose card is
  // mid-retry. Dunning-grace handling is a separate, deliberate decision —
  // not something a generic reconcile should make on its own.
  const ENTITLED_WRITE = new Set(["active", "trialing"]);
  const candidates = (list.data ?? [])
    .filter((s) => ENTITLED_WRITE.has(s.status))
    .sort((a, b) => b.created - a.created);

  // Prefer subs with a membership tierId in metadata (our checkout flows
  // always set tierId/tier; SiteScore API uses product instead and isn't a
  // membership). This avoids accidentally syncing a SiteScore API sub as
  // the user's membership tier.
  const withTier = candidates.filter((s) => !!(s.metadata?.tierId || s.metadata?.tier));

  // If the caller knows the exact sub that triggered drift, honor it (only
  // if it's still entitled + tagged). Falls back to most-recent otherwise.
  let entitled =
    (opts?.preferSubscriptionId &&
      withTier.find((s) => s.id === opts!.preferSubscriptionId)) ||
    withTier[0];

  if (!entitled) {
    if (candidates.length > 0) {
      // Active/trialing membership exists in Stripe but has no tier metadata
      // — likely a legacy sub or a manually-created Stripe-dashboard sub.
      // Do NOT auto-flip the user to free; a human needs to look at this.
      return {
        rowsAffected: 0,
        tier: "free",
        status: candidates[0].status,
        trialEnd: candidates[0].trial_end ? new Date(candidates[0].trial_end * 1000) : null,
        stripeSubscriptionId: candidates[0].id,
        skipped: "no_tier_metadata",
      };
    }
    // No entitled membership sub in Stripe at all — reset to free so we
    // don't leave a stale paid tier in place.
    const r = await updateUserSubscriptionState({
      stripeCustomerId,
      tier: "free",
      status: "canceled",
      stripeSubscriptionId: null,
      trialEnd: null,
    });
    return {
      rowsAffected: r.rowsAffected,
      tier: r.tier,
      status: "canceled",
      trialEnd: null,
      stripeSubscriptionId: null,
    };
  }

  const tier = entitled.metadata?.tierId || entitled.metadata?.tier || "pro";
  const trialEnd = entitled.trial_end ? new Date(entitled.trial_end * 1000) : null;

  const r = await updateUserSubscriptionState({
    stripeCustomerId,
    tier,
    status: entitled.status,
    stripeSubscriptionId: entitled.id,
    setStripeCustomerId: stripeCustomerId,
    trialEnd,
  });

  return {
    rowsAffected: r.rowsAffected,
    tier: r.tier,
    status: entitled.status,
    trialEnd,
    stripeSubscriptionId: entitled.id,
  };
}
