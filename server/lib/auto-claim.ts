import { db } from "../db";
import { and, eq, sql } from "drizzle-orm";
import {
  users,
  reportCreditPurchases,
  reportPurchases,
  acquisitionMemos,
} from "../../shared/schema";
import { claimReportCreditPurchaseAtomic } from "./credits";

export interface AutoClaimResult {
  claimed: number;
  claimedReports: number;
}

export async function runAutoClaim(userId: string): Promise<AutoClaimResult> {
  const result: AutoClaimResult = { claimed: 0, claimedReports: 0 };
  if (!userId) return result;

  const [user] = await db.select({
    email: users.email,
    emailVerified: users.emailVerified,
  }).from(users).where(eq(users.id, userId)).limit(1);
  if (!user?.email || !user.emailVerified) return result;

  // Find candidate purchases (read-only — claim+grant happens atomically below).
  const candidates = await db.select({
    id: reportCreditPurchases.id,
    creditsAdded: reportCreditPurchases.creditsAdded,
  }).from(reportCreditPurchases).where(and(
    eq(reportCreditPurchases.email, user.email),
    eq(reportCreditPurchases.status, "completed"),
    sql`${reportCreditPurchases.userId} IS NULL`,
  ));

  for (const p of candidates) {
    // Atomic: claim the purchase row AND grant the credits in one transaction.
    // If the grant fails (transient DB error, no_user, etc.), the row stays
    // unclaimed and the next runAutoClaim() call will retry. No "claimed but
    // never granted" stranded-credit state is reachable.
    try {
      const r = await claimReportCreditPurchaseAtomic({
        purchaseId: p.id,
        userId,
        amount: p.creditsAdded,
        email: user.email,
        eventType: "credit_pack_auto_claim",
        description: `${p.creditsAdded}-credit pack (auto-claim ${p.id})`,
      });
      if (r.claimed) result.claimed += r.granted;
    } catch (err) {
      console.error(`[auto-claim] tx failed for purchase ${p.id}, will retry next call:`, err);
    }
  }

  try {
    const linkedReports = await db
      .update(reportPurchases)
      .set({ userId })
      .where(and(
        eq(reportPurchases.email, user.email),
        eq(reportPurchases.status, "completed"),
        sql`${reportPurchases.userId} IS NULL`,
      ))
      .returning({
        id: reportPurchases.id,
        reportType: reportPurchases.reportType,
        stripeSessionId: reportPurchases.stripeSessionId,
      });

    result.claimedReports = linkedReports.length;
    for (const lp of linkedReports) {
      if (lp.reportType === "acquisition_memo" && lp.stripeSessionId) {
        try {
          await db.update(acquisitionMemos)
            .set({ userId })
            .where(and(
              eq(acquisitionMemos.stripeSessionId, lp.stripeSessionId),
              sql`${acquisitionMemos.userId} IS NULL`,
            ));
        } catch (memoErr) {
          console.error(`[auto-claim] memo link failed for ${lp.id}:`, memoErr);
        }
      }
    }
  } catch (rpErr) {
    console.error(`[auto-claim] report claim failed for ${user.email}:`, rpErr);
  }

  return result;
}
