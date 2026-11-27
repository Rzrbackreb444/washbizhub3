/**
 * DUPLICATE SUBSCRIPTION CLEANUP
 * ==============================
 *
 * Why: a user can create two parallel checkouts before the first one's
 * webhook fires (different tabs, anon → authed in the middle, retry on
 * a flaky connection). Stripe creates a fresh Customer for each anon
 * checkout, so even our pre-checkout user-level dedupe can miss it.
 * Result: two active subscriptions, double-billing at renewal.
 *
 * This helper runs inside `customer.subscription.created`. Given the
 * just-created sub, it asks Stripe: "are there OTHER active/trialing
 * membership subscriptions for this email?" If yes, it cancels whichever
 * is newer (the duplicate) and detaches its payment method so the buyer
 * can never be charged for it.
 *
 * Fail-open: any error is swallowed so the webhook can still complete.
 */
import type Stripe from "stripe";

// Membership tier slugs we treat as "one-per-customer" — additional Pro/
// Broker/Enterprise subs on the same email are always duplicates.
const MEMBERSHIP_TIERS = new Set([
  "pro",
  "business",
  "pro-legacy",
  "enterprise",
]);

function tierOf(sub: Stripe.Subscription): string | null {
  return (sub.metadata?.tierId || sub.metadata?.tier || null) as string | null;
}

function isMembership(sub: Stripe.Subscription): boolean {
  const t = tierOf(sub);
  return !!t && MEMBERSHIP_TIERS.has(t);
}

async function emailOf(
  stripe: Stripe,
  sub: Stripe.Subscription,
): Promise<string | null> {
  const meta = sub.metadata?.customerEmail;
  if (meta) return meta.toLowerCase();
  const custId =
    typeof sub.customer === "string" ? sub.customer : sub.customer?.id;
  if (!custId) return null;
  try {
    const c = await stripe.customers.retrieve(custId);
    if ("deleted" in c) return null;
    return c.email ? c.email.toLowerCase() : null;
  } catch {
    return null;
  }
}

export interface CleanupResult {
  canceledDuplicate: boolean;
  canceledSubId?: string;
  keptSubId?: string;
  /** Stripe customer id of the SURVIVING subscription. May differ from the
   *  canceled duplicate's customer (anon checkouts spawn fresh customers).
   *  Callers reconciling state MUST use this — not subscription.customer
   *  from the inbound event — to look up the right user. */
  keptCustomerId?: string;
  reason?: string;
}

/**
 * Inspect a freshly-created subscription. If the same email already has
 * another active/trialing membership subscription, cancel the NEWER one
 * (the duplicate) immediately and detach its payment method.
 *
 * Returns:
 *   - canceledDuplicate=true,  canceledSubId=<thisSub.id>  → caller MUST
 *     short-circuit (skip welcome email, tier sync, drip enrollment).
 *   - canceledDuplicate=false → safe to continue normal fulfillment.
 */
export async function cleanupDuplicateMembershipSubscription(
  stripe: Stripe,
  thisSub: Stripe.Subscription,
): Promise<CleanupResult> {
  try {
    if (!isMembership(thisSub)) return { canceledDuplicate: false };
    if (thisSub.status === "canceled") return { canceledDuplicate: false };

    const email = await emailOf(stripe, thisSub);
    if (!email) return { canceledDuplicate: false };

    // All customers Stripe has for this email (anon checkouts spawn fresh ones).
    const customers = await stripe.customers.list({ email, limit: 100 });
    if (customers.data.length === 0) return { canceledDuplicate: false };

    // Collect every active/trialing membership sub across those customers.
    const liveMembershipSubs: Stripe.Subscription[] = [];
    for (const cust of customers.data) {
      const subs = await stripe.subscriptions.list({
        customer: cust.id,
        status: "all",
        limit: 100,
      });
      for (const s of subs.data) {
        if (s.id === thisSub.id) continue;
        if (!isMembership(s)) continue;
        if (!["active", "trialing", "past_due"].includes(s.status)) continue;
        liveMembershipSubs.push(s);
      }
    }
    if (liveMembershipSubs.length === 0) return { canceledDuplicate: false };

    // Pick the OLDEST surviving sub as canonical. Cancel `thisSub` (the
    // newer one) — the buyer kept whichever checkout they completed first.
    liveMembershipSubs.sort((a, b) => a.created - b.created);
    const oldest = liveMembershipSubs[0];

    if (thisSub.created <= oldest.created) {
      // `thisSub` is actually older than the surviving sub — that means
      // an older legitimate sub is being preserved by some upstream race.
      // Don't touch anything; let humans look.
      console.warn(
        `[dup-cleanup] sub ${thisSub.id} (created ${thisSub.created}) is older than survivor ${oldest.id} (created ${oldest.created}) — skipping auto-cancel`,
      );
      return { canceledDuplicate: false, reason: "newer-survivor" };
    }

    console.warn(
      `[dup-cleanup] duplicate membership detected for ${email}: keeping ${oldest.id} (cus=${oldest.customer}), canceling ${thisSub.id} (cus=${thisSub.customer})`,
    );

    await stripe.subscriptions.cancel(thisSub.id, {
      invoice_now: false,
      prorate: false,
    });

    // Detach saved card so the duplicate customer can never be re-billed.
    const dupCustId =
      typeof thisSub.customer === "string"
        ? thisSub.customer
        : thisSub.customer?.id;
    if (dupCustId) {
      try {
        const pms = await stripe.paymentMethods.list({
          customer: dupCustId,
          type: "card",
        });
        for (const pm of pms.data) {
          await stripe.paymentMethods.detach(pm.id);
        }
        await stripe.customers.update(dupCustId, {
          metadata: {
            orphaned_duplicate_of: oldest.id,
            canceled_by: "auto_dup_cleanup_webhook",
            canceled_reason: "duplicate_subscription_same_email",
            canceled_at: new Date().toISOString(),
          },
        });
      } catch (detachErr: any) {
        console.error(
          `[dup-cleanup] detach/annotate failed for ${dupCustId}: ${detachErr?.message}`,
        );
      }
    }

    const keptCustomerId =
      typeof oldest.customer === "string"
        ? oldest.customer
        : oldest.customer?.id;

    return {
      canceledDuplicate: true,
      canceledSubId: thisSub.id,
      keptSubId: oldest.id,
      keptCustomerId,
      reason: "duplicate_membership_same_email",
    };
  } catch (err: any) {
    console.error(
      `[dup-cleanup] failed (fail-open, sub will be fulfilled normally): ${err?.message}`,
    );
    return { canceledDuplicate: false, reason: `error: ${err?.message}` };
  }
}
