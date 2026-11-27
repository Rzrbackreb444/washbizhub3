/**
 * REVOKE ONE-TIME PURCHASE ACCESS
 * ================================
 *
 * Why: subscriptions auto-revoke via `customer.subscription.deleted`, but the
 * four one-time products (Acquisition Memo, SBA Lender Pack, Buyer Bundle,
 * CLEANBI add-ons, Doctrine Academy enrollment) used to leak access after a
 * full refund or chargeback because no webhook handler updated their rows.
 *
 * Given a Stripe charge (or its PaymentIntent id), this helper finds every
 * matching purchase row across the relevant tables and flips it to a
 * revoked status. It also clears `accessToken` so any direct-URL access
 * stops working immediately.
 *
 * Designed to be called from:
 *   - `charge.refunded` (full-refund branch only)
 *   - `charge.dispute.funds_withdrawn` (funds actually pulled — not on open)
 *
 * Idempotent: re-running on the same charge is safe (rows already revoked
 * stay revoked). Fail-open: any error is logged, never throws — the webhook
 * must still ack 200 or Stripe retries forever.
 */

import type Stripe from "stripe";
import { eq, or, and, sql } from "drizzle-orm";
import { db } from "../db";
import {
  reportPurchases,
  sbaLenderPackPurchases,
  cleanbiAddonPurchases,
  acquisitionMemos,
  enrollments,
  oplValuations,
  laundromatPlans,
  reportCreditPurchases,
  calculatorPurchases,
  templatePurchases,
  bookAccess,
  contentPurchases,
  cleanbiReports,
  apiCredits,
  creditTransactions,
  users,
} from "@shared/schema";

export interface RevokeResult {
  reportPurchases: number;
  sbaLenderPack: number;
  cleanbiAddons: number;
  acquisitionMemos: number;
  enrollments: number;
  oplValuations: number;
  laundromatPlans: number;
  reportCreditPurchases: number;
  /** Total credits clawed back across all refunded credit packs. */
  reportCreditsClawedBack: number;
  calculatorPurchases: number;
  templatePurchases: number;
  bookAccess: number;
  contentPurchases: number;
  cleanbiReports: number;
  apiCreditsClawedBack: number;
  /** True if Stripe session reverse-lookup failed — session-only tables
   *  (memo, opl, plan) cannot be reliably revoked without it. Caller should
   *  alert ops so revocation can be retried manually. */
  sessionLookupFailed: boolean;
  totalRevoked: number;
}

/**
 * Revoke every one-time purchase row tied to this Stripe charge.
 * Pass the full Charge object so we can read both payment_intent and the
 * (optional) checkout session resolved via the Stripe API.
 */
export async function revokeOneTimePurchasesForCharge(
  stripe: Stripe,
  charge: Stripe.Charge,
  reason: "refunded" | "disputed",
): Promise<RevokeResult> {
  const result: RevokeResult = {
    reportPurchases: 0,
    sbaLenderPack: 0,
    cleanbiAddons: 0,
    acquisitionMemos: 0,
    enrollments: 0,
    oplValuations: 0,
    laundromatPlans: 0,
    reportCreditPurchases: 0,
    reportCreditsClawedBack: 0,
    calculatorPurchases: 0,
    templatePurchases: 0,
    bookAccess: 0,
    contentPurchases: 0,
    cleanbiReports: 0,
    apiCreditsClawedBack: 0,
    sessionLookupFailed: false,
    totalRevoked: 0,
  };

  const paymentIntentId =
    typeof charge.payment_intent === "string"
      ? charge.payment_intent
      : charge.payment_intent?.id;

  if (!paymentIntentId) {
    console.warn(
      `[revoke-onetime] charge ${charge.id} has no payment_intent — skipping`,
    );
    return result;
  }

  // Reverse-lookup checkout session(s) for this PaymentIntent so we can match
  // tables that only stored stripeSessionId (acquisition_memos).
  let sessionIds: string[] = [];
  try {
    const sessions = await stripe.checkout.sessions.list({
      payment_intent: paymentIntentId,
      limit: 5,
    });
    sessionIds = sessions.data.map((s) => s.id);
  } catch (sessErr: any) {
    result.sessionLookupFailed = true;
    console.error(
      `❌ [revoke-onetime] session reverse-lookup failed for PI ${paymentIntentId} (memo/opl/plan rows NOT revoked): ${sessErr?.message}`,
    );
  }

  // ---- report_purchases (memo, sba pack, bundle, addons all flow through here) ----
  try {
    const updated = await db
      .update(reportPurchases)
      .set({
        status: reason,
        accessToken: null,
        accessExpiresAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          or(
            eq(reportPurchases.stripePaymentIntentId, paymentIntentId),
            sessionIds.length > 0
              ? sql`${reportPurchases.stripeSessionId} = ANY(${sessionIds})`
              : sql`false`,
          ),
          // Don't re-revoke already-revoked rows (keeps log noise down).
          sql`${reportPurchases.status} NOT IN ('refunded', 'disputed')`,
        ),
      )
      .returning({ id: reportPurchases.id, reportType: reportPurchases.reportType });
    result.reportPurchases = updated.length;
    if (updated.length > 0) {
      console.log(
        `[revoke-onetime] report_purchases revoked: ${updated.map((r) => `#${r.id}(${r.reportType})`).join(", ")}`,
      );
    }
  } catch (err: any) {
    console.error(`[revoke-onetime] report_purchases update failed: ${err?.message}`);
  }

  // ---- sba_lender_pack_purchases ----
  try {
    const updated = await db
      .update(sbaLenderPackPurchases)
      .set({ status: reason, accessToken: null })
      .where(
        and(
          or(
            eq(sbaLenderPackPurchases.stripePaymentIntentId, paymentIntentId),
            sessionIds.length > 0
              ? sql`${sbaLenderPackPurchases.stripeSessionId} = ANY(${sessionIds})`
              : sql`false`,
          ),
          sql`${sbaLenderPackPurchases.status} NOT IN ('refunded', 'disputed')`,
        ),
      )
      .returning({ id: sbaLenderPackPurchases.id });
    result.sbaLenderPack = updated.length;
    if (updated.length > 0) {
      console.log(
        `[revoke-onetime] sba_lender_pack revoked: ${updated.map((r) => `#${r.id}`).join(", ")}`,
      );
    }
  } catch (err: any) {
    console.error(`[revoke-onetime] sba_lender_pack update failed: ${err?.message}`);
  }

  // ---- cleanbi_addon_purchases ----
  try {
    const updated = await db
      .update(cleanbiAddonPurchases)
      .set({ status: reason, accessToken: null })
      .where(
        and(
          or(
            eq(cleanbiAddonPurchases.stripePaymentIntentId, paymentIntentId),
            sessionIds.length > 0
              ? sql`${cleanbiAddonPurchases.stripeSessionId} = ANY(${sessionIds})`
              : sql`false`,
          ),
          sql`${cleanbiAddonPurchases.status} NOT IN ('refunded', 'disputed')`,
        ),
      )
      .returning({ id: cleanbiAddonPurchases.id, addonType: cleanbiAddonPurchases.addonType });
    result.cleanbiAddons = updated.length;
    if (updated.length > 0) {
      console.log(
        `[revoke-onetime] cleanbi_addons revoked: ${updated.map((r) => `#${r.id}(${r.addonType})`).join(", ")}`,
      );
    }
  } catch (err: any) {
    console.error(`[revoke-onetime] cleanbi_addons update failed: ${err?.message}`);
  }

  // ---- acquisition_memos (only carries stripeSessionId, no PI column) ----
  if (sessionIds.length > 0) {
    try {
      const updated = await db
        .update(acquisitionMemos)
        .set({ status: reason, shareToken: null })
        .where(
          and(
            sql`${acquisitionMemos.stripeSessionId} = ANY(${sessionIds})`,
            sql`${acquisitionMemos.status} NOT IN ('refunded', 'disputed')`,
          ),
        )
        .returning({ id: acquisitionMemos.id, slug: acquisitionMemos.slug });
      result.acquisitionMemos = updated.length;
      if (updated.length > 0) {
        console.log(
          `[revoke-onetime] acquisition_memos revoked: ${updated.map((r) => `#${r.id}(${r.slug})`).join(", ")}`,
        );
      }
    } catch (err: any) {
      console.error(`[revoke-onetime] acquisition_memos update failed: ${err?.message}`);
    }

    // ---- opl_valuations (commercial plant valuations — session-id only) ----
    try {
      const updated = await db
        .update(oplValuations)
        .set({ status: reason, shareToken: null, intakeToken: null })
        .where(
          and(
            sql`${oplValuations.stripeSessionId} = ANY(${sessionIds})`,
            sql`${oplValuations.status} NOT IN ('refunded', 'disputed')`,
          ),
        )
        .returning({ id: oplValuations.id, slug: oplValuations.slug, tier: oplValuations.tier });
      result.oplValuations = updated.length;
      if (updated.length > 0) {
        console.log(
          `[revoke-onetime] opl_valuations revoked: ${updated.map((r) => `#${r.id}(${r.slug}/${r.tier})`).join(", ")}`,
        );
      }
    } catch (err: any) {
      console.error(`[revoke-onetime] opl_valuations update failed: ${err?.message}`);
    }

    // ---- laundromat_plans (new-build plan — session-id only) ----
    try {
      const updated = await db
        .update(laundromatPlans)
        .set({ status: reason, shareToken: null })
        .where(
          and(
            sql`${laundromatPlans.stripeSessionId} = ANY(${sessionIds})`,
            sql`${laundromatPlans.status} NOT IN ('refunded', 'disputed')`,
          ),
        )
        .returning({ id: laundromatPlans.id, slug: laundromatPlans.slug });
      result.laundromatPlans = updated.length;
      if (updated.length > 0) {
        console.log(
          `[revoke-onetime] laundromat_plans revoked: ${updated.map((r) => `#${r.id}(${r.slug})`).join(", ")}`,
        );
      }
    } catch (err: any) {
      console.error(`[revoke-onetime] laundromat_plans update failed: ${err?.message}`);
    }
  }

  // ---- enrollments (Doctrine Academy + other one-time courses) ----
  // `stripePaymentId` stores the PaymentIntent. Delete the enrollment row so
  // the user immediately loses course access — there is no soft-revoke column,
  // and keeping a "refunded" enrollment would still grant access via the
  // existence check in the courses gate.
  try {
    const deleted = await db
      .delete(enrollments)
      .where(eq(enrollments.stripePaymentId, paymentIntentId))
      .returning({ id: enrollments.id, courseId: enrollments.courseId, userId: enrollments.userId });
    result.enrollments = deleted.length;
    if (deleted.length > 0) {
      console.log(
        `[revoke-onetime] enrollments deleted: ${deleted.map((r) => `user=${r.userId} course=${r.courseId}`).join(", ")}`,
      );
    }
  } catch (err: any) {
    console.error(`[revoke-onetime] enrollments delete failed: ${err?.message}`);
  }

  // ---- report_credit_purchases (universal credit packs) ----
  // Flip purchase to refunded/disputed AND claw back the credits from
  // users.report_credits, clamped at zero (don't let it go negative if the
  // user already spent some).
  try {
    const sessionMatch = sessionIds.length > 0
      ? sql`OR ${reportCreditPurchases.stripeSessionId} = ANY(${sessionIds})`
      : sql``;
    const refunded = await db
      .update(reportCreditPurchases)
      .set({ status: reason })
      .where(
        and(
          sql`(${reportCreditPurchases.stripePaymentIntentId} = ${paymentIntentId} ${sessionMatch})`,
          sql`${reportCreditPurchases.status} NOT IN ('refunded', 'disputed')`,
        ),
      )
      .returning({
        id: reportCreditPurchases.id,
        userId: reportCreditPurchases.userId,
        creditsAdded: reportCreditPurchases.creditsAdded,
        packType: reportCreditPurchases.packType,
      });
    result.reportCreditPurchases = refunded.length;
    for (const row of refunded) {
      if (!row.userId || !row.creditsAdded) continue;
      try {
        const [updated] = await db
          .update(users)
          .set({
            reportCredits: sql`GREATEST(0, ${users.reportCredits} - ${row.creditsAdded})`,
          })
          .where(eq(users.id, row.userId))
          .returning({ reportCredits: users.reportCredits });
        result.reportCreditsClawedBack += row.creditsAdded;
        console.log(
          `[revoke-onetime] credit clawback user=${row.userId} pack=${row.packType} -${row.creditsAdded} (new balance: ${updated?.reportCredits ?? "?"})`,
        );
      } catch (e: any) {
        console.error(`[revoke-onetime] credit clawback failed user=${row.userId}: ${e?.message}`);
      }
    }
  } catch (err: any) {
    console.error(`[revoke-onetime] report_credit_purchases update failed: ${err?.message}`);
  }

  // ---- calculator_purchases (marketplace paid calculators) ----
  // Access gates on status='completed'; flipping to refunded/disputed revokes.
  try {
    const sessionMatch = sessionIds.length > 0
      ? sql`OR ${calculatorPurchases.stripeSessionId} = ANY(${sessionIds})`
      : sql``;
    const updated = await db
      .update(calculatorPurchases)
      .set({ status: reason })
      .where(
        and(
          sql`(${calculatorPurchases.stripePaymentIntentId} = ${paymentIntentId} ${sessionMatch})`,
          sql`${calculatorPurchases.status} NOT IN ('refunded', 'disputed')`,
        ),
      )
      .returning({ id: calculatorPurchases.id, buyerId: calculatorPurchases.buyerId });
    result.calculatorPurchases = updated.length;
    if (updated.length > 0) {
      console.log(
        `[revoke-onetime] calculator_purchases revoked: ${updated.map((r) => `${r.id}(buyer=${r.buyerId})`).join(", ")}`,
      );
    }
  } catch (err: any) {
    console.error(`[revoke-onetime] calculator_purchases update failed: ${err?.message}`);
  }

  // ---- template_purchases (template marketplace, one-time access) ----
  // No status column. Expire access by setting expiresAt to now.
  try {
    const expired = await db
      .update(templatePurchases)
      .set({ expiresAt: new Date() })
      .where(
        and(
          eq(templatePurchases.stripePaymentIntentId, paymentIntentId),
          sql`(${templatePurchases.expiresAt} IS NULL OR ${templatePurchases.expiresAt} > NOW())`,
        ),
      )
      .returning({ id: templatePurchases.id, userId: templatePurchases.userId, templateId: templatePurchases.templateId });
    result.templatePurchases = expired.length;
    if (expired.length > 0) {
      console.log(
        `[revoke-onetime] template_purchases expired: ${expired.map((r) => `${r.id}(user=${r.userId} tmpl=${r.templateId})`).join(", ")}`,
      );
    }
  } catch (err: any) {
    console.error(`[revoke-onetime] template_purchases update failed: ${err?.message}`);
  }

  // ---- book_access (Doctrine book one-time purchase) ----
  // Access gates on row existence; delete to revoke.
  try {
    const deleted = await db
      .delete(bookAccess)
      .where(eq(bookAccess.stripePaymentId, paymentIntentId))
      .returning({ id: bookAccess.id, userId: bookAccess.userId });
    result.bookAccess = deleted.length;
    if (deleted.length > 0) {
      console.log(
        `[revoke-onetime] book_access deleted: ${deleted.map((r) => `user=${r.userId}`).join(", ")}`,
      );
    }
  } catch (err: any) {
    console.error(`[revoke-onetime] book_access delete failed: ${err?.message}`);
  }

  // ---- content_purchases (Larry's content / studio purchases) ----
  // Access gates on row existence + (optional) expiresAt. Expire by setting
  // expiresAt to now so existing access checks immediately fail.
  try {
    const expired = await db
      .update(contentPurchases)
      .set({ expiresAt: new Date() })
      .where(
        and(
          eq(contentPurchases.stripePaymentId, paymentIntentId),
          sql`(${contentPurchases.expiresAt} IS NULL OR ${contentPurchases.expiresAt} > NOW())`,
        ),
      )
      .returning({ id: contentPurchases.id, userId: contentPurchases.userId, contentId: contentPurchases.contentId });
    result.contentPurchases = expired.length;
    if (expired.length > 0) {
      console.log(
        `[revoke-onetime] content_purchases expired: ${expired.map((r) => `${r.id}(user=${r.userId} content=${r.contentId})`).join(", ")}`,
      );
    }
  } catch (err: any) {
    console.error(`[revoke-onetime] content_purchases update failed: ${err?.message}`);
  }

  // ---- cleanbi_reports (single-analysis paid PDF reports) ----
  // Access gates on paymentStatus='paid'. Flip to 'refunded' and clear PDF
  // link so downloads fail. Matches by stripePaymentId OR stripeSessionId.
  try {
    const sessionMatch = sessionIds.length > 0
      ? sql`OR ${cleanbiReports.stripeSessionId} = ANY(${sessionIds})`
      : sql``;
    const updated = await db
      .update(cleanbiReports)
      .set({ paymentStatus: reason, pdfUrl: null })
      .where(
        and(
          sql`(${cleanbiReports.stripePaymentId} = ${paymentIntentId} ${sessionMatch})`,
          sql`${cleanbiReports.paymentStatus} NOT IN ('refunded', 'disputed')`,
        ),
      )
      .returning({ id: cleanbiReports.id, address: cleanbiReports.address });
    result.cleanbiReports = updated.length;
    if (updated.length > 0) {
      console.log(
        `[revoke-onetime] cleanbi_reports revoked: ${updated.map((r) => `${r.id}(${r.address})`).join(", ")}`,
      );
    }
  } catch (err: any) {
    console.error(`[revoke-onetime] cleanbi_reports update failed: ${err?.message}`);
  }

  // ---- api_credits (Blog Factory + other api-credit pack purchases) ----
  // Find every positive credit_transactions row tied to this PaymentIntent
  // (these are the grants from grantIdempotent), clawback the same amount
  // from api_credits.balance (clamped at 0), and write a compensating
  // negative ledger row keyed by metadata.clawbackOf so this is idempotent.
  try {
    const grants = await db
      .select({
        id: creditTransactions.id,
        userId: creditTransactions.userId,
        amount: creditTransactions.amount,
        type: creditTransactions.type,
      })
      .from(creditTransactions)
      .where(
        and(
          eq(creditTransactions.stripePaymentIntentId, paymentIntentId),
          sql`${creditTransactions.amount} > 0`,
          sql`${creditTransactions.type} <> 'clawback'`,
        ),
      );
    for (const g of grants) {
      if (!g.userId || !g.amount) continue;
      try {
        // Idempotency: skip if we already clawed this grant back.
        const [already] = await db
          .select({ id: creditTransactions.id })
          .from(creditTransactions)
          .where(
            and(
              eq(creditTransactions.userId, g.userId),
              eq(creditTransactions.type, "clawback"),
              sql`${creditTransactions.metadata}->>'clawbackOf' = ${g.id}`,
            ),
          )
          .limit(1);
        if (already) continue;

        // Insert the clawback ledger row FIRST. The partial unique index on
        // (metadata->>'clawbackOf') WHERE type='clawback' (see
        // server/db-migrations.ts:ensureCreditTransactionsClawbackUnique)
        // raises 23505 if a concurrent webhook already inserted it — we
        // swallow that error and skip the balance debit, preventing
        // double-deduction under Stripe redelivery races.
        await db.transaction(async (tx) => {
          let balanceAfter = 0;
          try {
            const [updated] = await tx
              .update(apiCredits)
              .set({
                balance: sql`GREATEST(0, ${apiCredits.balance} - ${g.amount})`,
                updatedAt: new Date(),
              })
              .where(eq(apiCredits.userId, g.userId!))
              .returning({ balance: apiCredits.balance });
            balanceAfter = updated?.balance ?? 0;
            await tx.insert(creditTransactions).values({
              userId: g.userId!,
              type: "clawback",
              amount: -g.amount,
              balanceAfter,
              description: `Clawback (${reason}): grant ${g.id} reversed`,
              stripePaymentIntentId: paymentIntentId,
              metadata: { clawbackOf: g.id, reason, pool: "api" },
            });
          } catch (txErr: any) {
            const code = txErr?.code ?? txErr?.cause?.code;
            const msg = String(txErr?.message ?? "");
            if (code === "23505" || /duplicate key|unique constraint/i.test(msg)) {
              throw new Error("__CLAWBACK_DUPLICATE__");
            }
            throw txErr;
          }
          result.apiCreditsClawedBack += g.amount;
          console.log(
            `[revoke-onetime] api_credits clawback user=${g.userId} -${g.amount} (new balance: ${balanceAfter}, grant=${g.id})`,
          );
        });
      } catch (e: any) {
        if (e?.message === "__CLAWBACK_DUPLICATE__") {
          // Concurrent handler already clawed this grant back. Idempotent no-op.
          continue;
        }
        console.error(`[revoke-onetime] api_credits clawback failed user=${g.userId} grant=${g.id}: ${e?.message}`);
      }
    }
  } catch (err: any) {
    console.error(`[revoke-onetime] api_credits clawback query failed: ${err?.message}`);
  }

  result.totalRevoked =
    result.reportPurchases +
    result.sbaLenderPack +
    result.cleanbiAddons +
    result.acquisitionMemos +
    result.enrollments +
    result.oplValuations +
    result.laundromatPlans +
    result.reportCreditPurchases +
    result.calculatorPurchases +
    result.templatePurchases +
    result.bookAccess +
    result.contentPurchases +
    result.cleanbiReports;

  if (result.totalRevoked > 0) {
    console.log(
      `✅ [revoke-onetime] charge=${charge.id} pi=${paymentIntentId} reason=${reason} revoked ${result.totalRevoked} row(s): ${JSON.stringify(result)}`,
    );
  } else {
    console.log(
      `ℹ️ [revoke-onetime] charge=${charge.id} pi=${paymentIntentId} — no one-time purchases matched (likely a subscription charge or already revoked)`,
    );
  }

  return result;
}
