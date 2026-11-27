// Shared Stripe reconcile logic — used by:
//   1. POST /api/admin/stripe-reconcile (manual admin button)
//   2. 15-min cron in server/index.ts (automatic catch-net)
//
// Finds purchase rows stuck `pending` >1h, asks Stripe what really happened,
// fulfills via the existing race-safe helpers (which send receipts +
// flip status). Idempotent end-to-end — safe to run on a tight cron.

import { db } from "../db";
import { sql } from "drizzle-orm";

export interface ReconcileSummary {
  checked: number;
  fulfilled: number;
  expired: number;
  stillPending: number;
  errors: Array<{ table: string; id: number; error: string }>;
  ranAt: string;
}

let lastRunAt: Date | null = null;
let lastSummary: ReconcileSummary | null = null;

export function getLastReconcile(): { ranAt: Date | null; summary: ReconcileSummary | null } {
  return { ranAt: lastRunAt, summary: lastSummary };
}

function rows<T = any>(result: any): T[] {
  return (result?.rows ?? result ?? []) as T[];
}

export async function runStripeReconcile(): Promise<ReconcileSummary> {
  const Stripe = (await import("stripe")).default;
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) {
    throw new Error("Stripe not configured");
  }
  const stripe = new Stripe(stripeKey);

  const olderThan = new Date(Date.now() - 60 * 60 * 1000);
  const summary: ReconcileSummary = {
    checked: 0,
    fulfilled: 0,
    expired: 0,
    stillPending: 0,
    errors: [],
    ranAt: new Date().toISOString(),
  };

  // SBA Lender Pack pending rows
  const sbaPending = rows<any>(
    await db.execute(sql`
      SELECT id, stripe_session_id FROM sba_lender_pack_purchases
      WHERE status = 'pending' AND created_at < ${olderThan}
      ORDER BY created_at DESC LIMIT 200
    `),
  );

  for (const row of sbaPending) {
    summary.checked++;
    try {
      const session = await stripe.checkout.sessions.retrieve(row.stripe_session_id);
      if (session.payment_status === "paid") {
        const { fulfillSbaLenderPackFromSession } = await import("../fulfillment/sba-lender-pack");
        await fulfillSbaLenderPackFromSession(session);
        summary.fulfilled++;
      } else if (session.status === "expired" || (session.status === "complete" && session.payment_status === "unpaid")) {
        await db.execute(sql`UPDATE sba_lender_pack_purchases SET status = 'expired' WHERE id = ${row.id}`);
        summary.expired++;
      } else {
        summary.stillPending++;
      }
    } catch (err: any) {
      summary.errors.push({ table: "sba_lender_pack", id: row.id, error: err.message ?? String(err) });
    }
  }

  // CLEANBI Add-on pending rows
  const addonPending = rows<any>(
    await db.execute(sql`
      SELECT id, stripe_session_id FROM cleanbi_addon_purchases
      WHERE status = 'pending' AND created_at < ${olderThan}
      ORDER BY created_at DESC LIMIT 200
    `),
  );

  for (const row of addonPending) {
    summary.checked++;
    try {
      const session = await stripe.checkout.sessions.retrieve(row.stripe_session_id);
      if (session.payment_status === "paid") {
        const { fulfillCleanbiAddonFromSession } = await import("../fulfillment/cleanbi-addon");
        await fulfillCleanbiAddonFromSession(session);
        summary.fulfilled++;
      } else if (session.status === "expired" || (session.status === "complete" && session.payment_status === "unpaid")) {
        await db.execute(sql`UPDATE cleanbi_addon_purchases SET status = 'expired' WHERE id = ${row.id}`);
        summary.expired++;
      } else {
        summary.stillPending++;
      }
    } catch (err: any) {
      summary.errors.push({ table: "cleanbi_addon", id: row.id, error: err.message ?? String(err) });
    }
  }

  // report_purchases pending rows (CLEANBI report PDF, OPL valuation,
  // Lite Memo, Acquisition Memo gate row, Laundromat Plan). For memos the
  // downstream generator picks up the row once status flips to 'completed'.
  const reportPending = rows<any>(
    await db.execute(sql`
      SELECT id, stripe_checkout_session_id AS stripe_session_id, report_type
      FROM report_purchases
      WHERE status = 'pending'
        AND stripe_checkout_session_id IS NOT NULL
        AND created_at < ${olderThan}
      ORDER BY created_at DESC LIMIT 200
    `),
  );

  for (const row of reportPending) {
    summary.checked++;
    try {
      const session = await stripe.checkout.sessions.retrieve(row.stripe_session_id);
      if (session.payment_status === "paid") {
        const { fulfillReportPurchaseFromSession } = await import("../fulfillment/report-purchase");
        await fulfillReportPurchaseFromSession(session);
        summary.fulfilled++;
      } else if (
        session.status === "expired" ||
        (session.status === "complete" && session.payment_status === "unpaid")
      ) {
        await db.execute(
          sql`UPDATE report_purchases SET status = 'expired', updated_at = NOW() WHERE id = ${row.id}`,
        );
        summary.expired++;
      } else {
        summary.stillPending++;
      }
    } catch (err: any) {
      summary.errors.push({
        table: `report_purchases:${row.report_type}`,
        id: row.id,
        error: err.message ?? String(err),
      });
    }
  }

  lastRunAt = new Date();
  lastSummary = summary;
  return summary;
}

export async function countPendingPurchases(): Promise<number> {
  try {
    const r = rows<any>(await db.execute(sql`
      SELECT
        (SELECT count(*)::int FROM sba_lender_pack_purchases WHERE status='pending') +
        (SELECT count(*)::int FROM cleanbi_addon_purchases  WHERE status='pending') +
        (SELECT count(*)::int FROM report_purchases         WHERE status='pending'
           AND stripe_checkout_session_id IS NOT NULL
           AND created_at < NOW() - INTERVAL '1 hour') AS total
    `));
    return Number(r[0]?.total ?? 0);
  } catch {
    return -1;
  }
}
