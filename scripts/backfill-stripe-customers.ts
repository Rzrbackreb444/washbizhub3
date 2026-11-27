/**
 * BACKFILL STRIPE CUSTOMER + SUBSCRIPTION DATA INTO `users` AND `report_purchases`
 * ================================================================================
 *
 * Why: every row in `users` had `stripe_customer_id = NULL` and the
 * `subscriptions` table was empty, even though Stripe LIVE has charges and
 * trialing subscriptions. Result: gating logic treats real paying customers
 * as free. This script is the catch-up mechanism.
 *
 * What it does (idempotent — safe to re-run):
 *   1. Walk every Stripe customer with a non-empty email.
 *   2. For each customer, find a matching `users` row by lower(email).
 *      If matched, populate stripe_customer_id (only if NULL — never overwrite).
 *   3. For each customer, list their subscriptions. For the most recent
 *      active|trialing|past_due subscription, write subscription state via
 *      `updateUserSubscriptionState` (the canonical tier writer).
 *   4. For every `report_purchases` row missing user_id, try to link it to
 *      a `users` row by lower(email). Also backfill stripe_customer_id on
 *      the user from the purchase row when present.
 *
 * Run:
 *   npx tsx scripts/backfill-stripe-customers.ts            # dry-run (default)
 *   npx tsx scripts/backfill-stripe-customers.ts --apply    # write
 */

import Stripe from "stripe";
import { db } from "../server/db";
import { users, reportPurchases } from "@shared/schema";
import { eq, sql, isNull, and } from "drizzle-orm";
import { updateUserSubscriptionState } from "../server/lib/update-subscription-state";

const APPLY = process.argv.includes("--apply");
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-09-30.clover" as any,
});

interface Stats {
  stripeCustomersScanned: number;
  usersMatched: number;
  usersUpdatedStripeId: number;
  usersUpdatedSubscription: number;
  purchasesLinkedToUser: number;
  unmatchedStripeEmails: string[];
  unmatchedPurchaseEmails: string[];
}

const stats: Stats = {
  stripeCustomersScanned: 0,
  usersMatched: 0,
  usersUpdatedStripeId: 0,
  usersUpdatedSubscription: 0,
  purchasesLinkedToUser: 0,
  unmatchedStripeEmails: [],
  unmatchedPurchaseEmails: [],
};

/** Find a user by case-insensitive email. */
async function findUserByEmail(email: string) {
  const [u] = await db
    .select()
    .from(users)
    .where(sql`LOWER(${users.email}) = LOWER(${email})`)
    .limit(1);
  return u ?? null;
}

/** Map a Stripe subscription to a tier id used in our app. Best-effort. */
function tierFromSubscription(sub: Stripe.Subscription): string {
  const item = sub.items?.data?.[0];
  const price: any = item?.price;
  const candidates = [
    sub.metadata?.tierId,
    sub.metadata?.tier,
    price?.metadata?.tier,
    price?.nickname,
  ].filter(Boolean);
  const blob = candidates.join(" ").toLowerCase();
  if (blob.includes("enterprise")) return "enterprise";
  if (blob.includes("business") || blob.includes("broker") || blob.includes("elite")) return "business";
  if (blob.includes("pro")) return "pro";
  return "pro"; // default — anything paid that we can't classify counts as Pro
}

async function processStripeCustomer(customer: Stripe.Customer) {
  stats.stripeCustomersScanned += 1;
  if (!customer.email) return;
  const user = await findUserByEmail(customer.email);
  if (!user) {
    stats.unmatchedStripeEmails.push(customer.email);
    return;
  }
  stats.usersMatched += 1;

  // 1) Backfill stripe_customer_id on the user (only if currently NULL —
  //    never overwrite an existing customer id).
  if (!user.stripeCustomerId) {
    if (APPLY) {
      await db
        .update(users)
        .set({ stripeCustomerId: customer.id })
        .where(eq(users.id, user.id));
    }
    stats.usersUpdatedStripeId += 1;
    console.log(
      `  ${APPLY ? "✅" : "DRY"} user ${user.id} (${user.email}) → stripe_customer_id = ${customer.id}`,
    );
  }

  // 2) Find the most recent live subscription for this customer.
  const subs = await stripe.subscriptions.list({
    customer: customer.id,
    status: "all",
    limit: 100,
  });
  const live = subs.data
    .filter((s) => ["active", "trialing", "past_due"].includes(s.status))
    .sort((a, b) => (b.created ?? 0) - (a.created ?? 0))[0];

  if (!live) return;

  const tier = tierFromSubscription(live);
  console.log(
    `  ${APPLY ? "✅" : "DRY"} user ${user.id} subscription → tier=${tier} status=${live.status} sub=${live.id}`,
  );
  if (APPLY) {
    await updateUserSubscriptionState({
      userId: user.id,
      tier,
      status: live.status,
      stripeSubscriptionId: live.id,
      setStripeCustomerId: customer.id,
    });
  }
  stats.usersUpdatedSubscription += 1;
}

async function backfillStripeCustomers() {
  console.log("\n=== Phase 1: walking Stripe customers ===");
  let startingAfter: string | undefined;
  while (true) {
    const page = await stripe.customers.list({
      limit: 100,
      ...(startingAfter ? { starting_after: startingAfter } : {}),
    });
    for (const c of page.data) {
      await processStripeCustomer(c);
    }
    if (!page.has_more) break;
    startingAfter = page.data[page.data.length - 1]?.id;
  }
}

async function backfillReportPurchases() {
  console.log("\n=== Phase 2: linking report_purchases to users by email ===");
  const orphaned = await db
    .select()
    .from(reportPurchases)
    .where(and(isNull(reportPurchases.userId), sql`${reportPurchases.email} IS NOT NULL`));

  for (const p of orphaned) {
    if (!p.email) continue;
    const u = await findUserByEmail(p.email);
    if (!u) {
      stats.unmatchedPurchaseEmails.push(p.email);
      continue;
    }
    if (APPLY) {
      await db
        .update(reportPurchases)
        .set({ userId: u.id })
        .where(eq(reportPurchases.id, p.id));
      // Also lift stripe_customer_id onto the user if still missing.
      if (p.stripeCustomerId && !u.stripeCustomerId) {
        await db
          .update(users)
          .set({ stripeCustomerId: p.stripeCustomerId })
          .where(eq(users.id, u.id));
      }
    }
    stats.purchasesLinkedToUser += 1;
    console.log(
      `  ${APPLY ? "✅" : "DRY"} report_purchases #${p.id} (${p.email}) → user ${u.id}`,
    );
  }
}

async function main() {
  if (!process.env.STRIPE_SECRET_KEY) {
    console.error("❌ STRIPE_SECRET_KEY not set");
    process.exit(1);
  }
  console.log(`\nMode: ${APPLY ? "APPLY (writes enabled)" : "DRY-RUN (no writes)"}`);

  await backfillStripeCustomers();
  await backfillReportPurchases();

  console.log("\n=== Summary ===");
  console.log(`Stripe customers scanned:        ${stats.stripeCustomersScanned}`);
  console.log(`Users matched by email:          ${stats.usersMatched}`);
  console.log(`Users to backfill customer_id:   ${stats.usersUpdatedStripeId}`);
  console.log(`Users to update subscription:    ${stats.usersUpdatedSubscription}`);
  console.log(`Report purchases to link:        ${stats.purchasesLinkedToUser}`);
  console.log(`Unmatched Stripe emails:         ${stats.unmatchedStripeEmails.length}`);
  if (stats.unmatchedStripeEmails.length) {
    console.log(`  → guest checkouts (no user yet): ${stats.unmatchedStripeEmails.slice(0, 20).join(", ")}`);
  }
  console.log(`Unmatched purchase emails:       ${stats.unmatchedPurchaseEmails.length}`);
  if (!APPLY) {
    console.log("\nThis was a DRY-RUN. Re-run with --apply to write changes.");
  }
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ backfill failed:", err);
  process.exit(1);
});
