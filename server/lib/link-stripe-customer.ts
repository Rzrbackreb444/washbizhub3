/**
 * LINK STRIPE CUSTOMER → USER BY EMAIL
 * =====================================
 *
 * Why: many checkouts complete with no `metadata.userId` (guest checkouts,
 * pre-signup buyers, deep-link buys from email). Webhook handlers that look
 * up the user by `eq(users.stripeCustomerId, customerId)` then no-op forever
 * because the column is NULL, so paying customers stay marked free.
 *
 * This helper is the catch-up: given a Stripe customer id and the email
 * Stripe used for checkout, find a `users` row whose email matches
 * (case-insensitive) and back-fill `stripe_customer_id` if it's NULL.
 *
 * Idempotent. Never overwrites a non-NULL stripe_customer_id (that would
 * break customers who already linked their Stripe account through the
 * billing portal). Safe to call from any webhook handler.
 */

import { db } from "../db";
import { users } from "@shared/schema";
import { sql, and, isNull } from "drizzle-orm";

export async function linkStripeCustomerToUserByEmail(
  customerId: string | null | undefined,
  email: string | null | undefined,
): Promise<{ linked: boolean; userId?: string }> {
  if (!customerId || !email) return { linked: false };
  try {
    const result = await db
      .update(users)
      .set({ stripeCustomerId: customerId })
      .where(
        and(
          sql`LOWER(${users.email}) = LOWER(${email})`,
          isNull(users.stripeCustomerId),
        ),
      )
      .returning({ id: users.id });

    if (result.length > 0) {
      console.log(
        `🔗 Linked Stripe customer ${customerId} → user ${result[0].id} (${email})`,
      );
      return { linked: true, userId: result[0].id };
    }
    return { linked: false };
  } catch (err: any) {
    // Non-fatal — never let backfill kill a webhook.
    console.error(`⚠️ linkStripeCustomerToUserByEmail failed: ${err?.message}`);
    return { linked: false };
  }
}
