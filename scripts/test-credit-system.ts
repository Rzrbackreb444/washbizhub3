// Regression tests for server/lib/credits.ts.
// Run: npx tsx scripts/test-credit-system.ts
// Exits non-zero on any failure so it can run in CI.

import { db } from "../server/db";
import { users, apiCredits, creditTransactions, stripeWebhookEvents, reportCreditPurchases } from "../shared/schema";
import { eq, and, sql } from "drizzle-orm";
import {
  getBalance,
  spendAtomic,
  refund,
  grantIdempotent,
  withCreditSpend,
  claimReportCreditPurchaseAtomic,
} from "../server/lib/credits";

const TEST_USER_PREFIX = "credit-test-";
let failures = 0;

function assert(cond: unknown, label: string): void {
  if (cond) {
    console.log(`  PASS ${label}`);
  } else {
    console.log(`  FAIL ${label}`);
    failures++;
  }
}

async function provisionTestUser(suffix: string, startBalance: number): Promise<string> {
  const id = `${TEST_USER_PREFIX}${suffix}-${Date.now()}`;
  await db.insert(users).values({
    id,
    email: `${id}@test.local`,
    subscriptionTier: "free",
  });
  await db.insert(apiCredits).values({
    userId: id, balance: startBalance, lifetimePurchased: startBalance,
  });
  return id;
}

async function cleanup(userId: string): Promise<void> {
  await db.delete(creditTransactions).where(eq(creditTransactions.userId, userId));
  await db.delete(apiCredits).where(eq(apiCredits.userId, userId));
  await db.delete(users).where(eq(users.id, userId));
}

async function cleanupWebhookEvents(eventId: string): Promise<void> {
  await db.delete(stripeWebhookEvents).where(eq(stripeWebhookEvents.eventId, eventId));
}

async function testConcurrentSpend(): Promise<void> {
  console.log("\n[1] Concurrent spend race");
  const userId = await provisionTestUser("race", 5);
  try {
    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        spendAtomic({ userId, amount: 1, kind: "other", description: "race-test" })
      )
    );
    const ok = results.filter((r) => r.ok).length;
    const fail = results.filter((r) => !r.ok).length;
    assert(ok === 5, `5 spends succeeded (got ${ok})`);
    assert(fail === 5, `5 spends failed (got ${fail})`);

    const bal = await getBalance(userId);
    assert(bal.apiCredits === 0, `final balance is 0 (got ${bal.apiCredits})`);

    const txs = await db.select().from(creditTransactions)
      .where(and(eq(creditTransactions.userId, userId), eq(creditTransactions.type, "usage")));
    assert(txs.length === 5, `ledger has 5 usage rows (got ${txs.length})`);
  } finally { await cleanup(userId); }
}

async function testConcurrentSpendBalanceOne(): Promise<void> {
  console.log("\n[1c] Concurrent spend race — balance=1, only one wins");
  const userId = await provisionTestUser("race1", 1);
  try {
    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        spendAtomic({ userId, amount: 1, kind: "other", description: "race1-test" })
      )
    );
    const ok = results.filter((r) => r.ok).length;
    const fail = results.filter((r) => !r.ok).length;
    assert(ok === 1, `exactly 1 spend succeeded with balance=1 (got ${ok})`);
    assert(fail === 9, `9 spends failed with insufficient balance (got ${fail})`);

    const bal = await getBalance(userId);
    assert(bal.apiCredits === 0, `final balance is 0 (got ${bal.apiCredits})`);

    const txs = await db.select().from(creditTransactions)
      .where(and(eq(creditTransactions.userId, userId), eq(creditTransactions.type, "usage")));
    assert(txs.length === 1, `exactly 1 usage row written (got ${txs.length})`);
  } finally { await cleanup(userId); }
}

async function testRefundOnFailure(): Promise<void> {
  console.log("\n[2] Refund-on-failure (withCreditSpend)");
  const userId = await provisionTestUser("refund", 3);
  try {
    let threw = false;
    try {
      await withCreditSpend(
        { userId, amount: 2, kind: "cleanbi_report", description: "fail-test" },
        async () => { throw new Error("simulated downstream failure"); },
      );
    } catch { threw = true; }
    assert(threw, "withCreditSpend rethrows the inner error");

    const bal = await getBalance(userId);
    assert(bal.apiCredits === 3, `balance restored to 3 (got ${bal.apiCredits})`);

    const refunds = await db.select().from(creditTransactions)
      .where(and(eq(creditTransactions.userId, userId), eq(creditTransactions.type, "refund")));
    assert(refunds.length === 1, `1 refund row written (got ${refunds.length})`);
    assert(refunds[0].amount === 2, `refund amount is +2 (got ${refunds[0].amount})`);
  } finally { await cleanup(userId); }
}

async function testRefundIdempotency(): Promise<void> {
  console.log("\n[3] Refund idempotency");
  const userId = await provisionTestUser("rfd-idem", 5);
  try {
    const spend = await spendAtomic({ userId, amount: 2, kind: "other", description: "idem" });
    if (!spend.ok || spend.bypassed) {
      failures++;
      console.log("  FAIL spend setup failed");
      return;
    }
    const r1 = await refund(spend.transactionId, "test");
    const r2 = await refund(spend.transactionId, "test-again");
    assert(r1.ok && r1.balanceAfter === 5, `first refund restores to 5 (got ${r1.balanceAfter})`);
    assert(r2.ok && r2.alreadyRefunded === true, "second refund is no-op (alreadyRefunded)");
    const bal = await getBalance(userId);
    assert(bal.apiCredits === 5, `balance still 5 after duplicate refund (got ${bal.apiCredits})`);
  } finally { await cleanup(userId); }

  // Concurrent refund race: 8 parallel refund() calls against the same spend
  // transaction. The DB-enforced partial unique index on
  // metadata->>'refundOf' must guarantee exactly one refund row + one balance
  // restoration. Without the unique index this would double-refund.
  console.log("\n[3b] Concurrent refund race (DB-enforced uniqueness)");
  const raceId = await provisionTestUser("rfd-race", 10);
  try {
    const spend = await spendAtomic({
      userId: raceId, amount: 4, kind: "other", description: "race-refund",
    });
    if (!spend.ok || spend.bypassed) {
      failures++;
      console.log("  FAIL race spend setup failed");
      return;
    }
    const results = await Promise.all(
      Array.from({ length: 8 }, () => refund(spend.transactionId, "race")),
    );
    const okCount = results.filter((r) => r.ok).length;
    assert(okCount === 8, `all 8 refund attempts return ok (got ${okCount})`);

    const refundRows = await db.select().from(creditTransactions).where(and(
      eq(creditTransactions.userId, raceId),
      eq(creditTransactions.type, "refund"),
    ));
    assert(refundRows.length === 1, `exactly 1 refund row exists (got ${refundRows.length})`);

    const bal = await getBalance(raceId);
    assert(bal.apiCredits === 10, `balance restored exactly once to 10 (got ${bal.apiCredits})`);
  } finally { await cleanup(raceId); }
}

async function testSpendTxRollback(): Promise<void> {
  console.log("\n[2b] spendAtomic: ledger insert failure rolls back debit");
  const userId = await provisionTestUser("tx-rollback", 5);
  try {
    // Inject a synthetic ledger insert failure by passing a metadata payload
    // that JSON.stringify cannot serialize (BigInt). The transaction must
    // roll back the balance debit so we never end up "charged but unlogged".
    const result = await spendAtomic({
      userId, amount: 2, kind: "other", description: "tx-rollback",
      metadata: { bad: BigInt(1) as unknown as number },
    });
    assert(!result.ok && result.reason === "tx_failed",
      `spend returns tx_failed (got ${JSON.stringify(result)})`);

    const bal = await getBalance(userId);
    assert(bal.apiCredits === 5, `balance unchanged at 5 (got ${bal.apiCredits})`);

    const usageRows = await db.select().from(creditTransactions).where(and(
      eq(creditTransactions.userId, userId),
      eq(creditTransactions.type, "usage"),
    ));
    assert(usageRows.length === 0, `no usage row written (got ${usageRows.length})`);
  } finally { await cleanup(userId); }
}

async function testGrantIdempotent(): Promise<void> {
  console.log("\n[4] grantIdempotent webhook replay");
  const userId = await provisionTestUser("grant", 0);
  const eventId = `evt_test_${Date.now()}`;
  try {
    const g1 = await grantIdempotent({
      userId, amount: 100, source: "stripe_purchase", eventId,
      eventType: "checkout.session.completed", description: "100-credit pack",
    });
    const g2 = await grantIdempotent({
      userId, amount: 100, source: "stripe_purchase", eventId,
      eventType: "checkout.session.completed", description: "100-credit pack",
    });
    assert(g1.ok && g1.granted === 100, `first grant succeeds with +100 (got ${JSON.stringify(g1)})`);
    assert(!g2.ok && g2.reason === "duplicate", `second grant refused as duplicate (got ${JSON.stringify(g2)})`);
    const bal = await getBalance(userId);
    assert(bal.apiCredits === 100, `balance is 100 after replay (got ${bal.apiCredits})`);
  } finally {
    await cleanupWebhookEvents(eventId);
    await cleanup(userId);
  }
}

async function testGrantNoUserDoesNotConsumeEvent(): Promise<void> {
  console.log("\n[4b] grantIdempotent: missing-user must NOT consume the dedupe event id");
  const eventId = `evt_no_user_test_${Date.now()}`;
  const ghostUserId = `ghost-user-${Date.now()}`;
  const realUserId = await provisionTestUser("nouser-recovery", 0);
  try {
    // 1. First call with non-existent user — must return no_user WITHOUT
    //    leaving a dedupe row behind that would block the retry.
    const g1 = await grantIdempotent({
      userId: ghostUserId, amount: 50, source: "stripe_purchase", eventId,
      eventType: "checkout.session.completed", description: "50-credit pack",
    });
    assert(!g1.ok && g1.reason === "no_user",
      `first attempt returns no_user (got ${JSON.stringify(g1)})`);

    const events = await db.select().from(stripeWebhookEvents).where(eq(stripeWebhookEvents.eventId, eventId));
    assert(events.length === 0,
      `dedupe event row was NOT consumed by missing-user grant (got ${events.length})`);

    // 2. Retry with a real user — must succeed (would fail with `duplicate`
    //    if the no_user path had wrongly consumed the event id).
    const g2 = await grantIdempotent({
      userId: realUserId, amount: 50, source: "stripe_purchase", eventId,
      eventType: "checkout.session.completed", description: "50-credit pack",
    });
    assert(g2.ok && g2.granted === 50,
      `retry after user repair grants exactly once (got ${JSON.stringify(g2)})`);

    const bal = await getBalance(realUserId);
    assert(bal.apiCredits === 50, `real user got 50 credits (got ${bal.apiCredits})`);
  } finally {
    await cleanupWebhookEvents(eventId);
    await cleanup(realUserId);
  }
}

async function testProBypass(): Promise<void> {
  console.log("\n[5] Pro tier bypass");
  const userId = await provisionTestUser("pro", 0);
  try {
    await db.update(users).set({ subscriptionTier: "pro" }).where(eq(users.id, userId));
    const spend = await spendAtomic({
      userId, amount: 5, kind: "cleanbi_report", description: "pro-bypass",
    });
    assert(spend.ok && spend.bypassed === true, "pro tier bypass returns bypassed:true");
    const bal = await getBalance(userId);
    assert(bal.proUnlimited === true, "getBalance reports proUnlimited:true");
    assert(bal.apiCredits === 0, `balance unchanged (got ${bal.apiCredits})`);
  } finally { await cleanup(userId); }

  // Legacy grandfathered users have isPro=true with subscriptionTier="free".
  // They MUST still bypass — regression coverage for the Pro source-of-truth.
  console.log("\n[5b] Legacy isPro=true + non-pro tier bypass");
  const legacyId = await provisionTestUser("legacy-pro", 0);
  try {
    await db.update(users).set({ isPro: true, subscriptionTier: "free" }).where(eq(users.id, legacyId));
    const spend = await spendAtomic({
      userId: legacyId, amount: 5, kind: "cleanbi_report", description: "legacy-pro-bypass",
    });
    assert(spend.ok && spend.bypassed === true, "legacy isPro bypass returns bypassed:true");
    const bal = await getBalance(legacyId);
    assert(bal.proUnlimited === true, "getBalance reports proUnlimited:true for legacy isPro");
    assert(bal.apiCredits === 0, `legacy isPro balance unchanged (got ${bal.apiCredits})`);
  } finally { await cleanup(legacyId); }
}

async function testConcurrentFirstTouch(): Promise<void> {
  console.log("\n[7] Concurrent first-touch (single api_credits row invariant)");
  // Provision a user WITHOUT pre-creating an api_credits row, so multiple
  // parallel grants race the initial insert. The api_credits.user_id UNIQUE
  // constraint must keep this collapsed to one row.
  const id = `${TEST_USER_PREFIX}first-touch-${Date.now()}`;
  await db.insert(users).values({
    id, email: `${id}@test.local`, subscriptionTier: "free",
  });
  try {
    const eventBase = `evt_first_touch_${Date.now()}`;
    const grants = await Promise.all(
      Array.from({ length: 8 }, (_, i) =>
        grantIdempotent({
          userId: id, amount: 5, source: "stripe_purchase",
          eventId: `${eventBase}-${i}`, eventType: "first_touch_race",
          description: "first-touch race",
        })
      )
    );
    const okCount = grants.filter((g) => g.ok).length;
    assert(okCount === 8, `all 8 grants succeeded (got ${okCount})`);

    const rows = await db.select().from(apiCredits).where(eq(apiCredits.userId, id));
    assert(rows.length === 1, `exactly 1 api_credits row exists (got ${rows.length})`);
    assert(rows[0].balance === 40, `balance is 40 (got ${rows[0].balance})`);

    for (let i = 0; i < 8; i++) {
      await cleanupWebhookEvents(`${eventBase}-${i}`);
    }
  } finally {
    await db.delete(creditTransactions).where(eq(creditTransactions.userId, id));
    await db.delete(apiCredits).where(eq(apiCredits.userId, id));
    await db.delete(users).where(eq(users.id, id));
  }
}

async function testReportPoolSpend(): Promise<void> {
  console.log("\n[6] Report-pool spend + grant + refund roundtrip");
  const userId = await provisionTestUser("report-pool", 0);
  const eventId = `evt_report_${Date.now()}`;
  try {
    // Grant into the legacy report pool (users.report_credits).
    const g = await grantIdempotent({
      userId, amount: 3, source: "stripe_purchase", eventId,
      eventType: "credit_pack_test", pool: "report",
      description: "3-credit report-pool grant",
    });
    assert(g.ok && g.granted === 3, `report grant +3 (got ${JSON.stringify(g)})`);

    const bal1 = await getBalance(userId);
    assert(bal1.reportCredits === 3, `report pool balance is 3 (got ${bal1.reportCredits})`);

    // Spend 1 from report pool, then refund — balance must round-trip to 3.
    const spend = await spendAtomic({
      userId, amount: 1, kind: "cleanbi_report", description: "report-pool spend",
      pool: "report",
    });
    if (!spend.ok || spend.bypassed) {
      failures++;
      console.log("  FAIL report-pool spend setup failed");
      return;
    }
    const bal2 = await getBalance(userId);
    assert(bal2.reportCredits === 2, `report pool balance is 2 after spend (got ${bal2.reportCredits})`);

    const r = await refund(spend.transactionId, "test-roundtrip");
    assert(r.ok && r.balanceAfter === 3, `refund restores report pool to 3 (got ${r.balanceAfter})`);
  } finally {
    await cleanupWebhookEvents(eventId);
    await cleanup(userId);
  }
}

async function testClaimGrantAtomic(): Promise<void> {
  console.log("\n[8] Atomic claim+grant: failed grant rolls back claim, retry grants exactly once");
  const realUserId = await provisionTestUser("claim-real", 0);
  const ghostUserId = `${TEST_USER_PREFIX}claim-ghost-${Date.now()}`;
  const realEmail = `${realUserId}@test.local`;
  const sessionId = `sess_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  let purchaseId: number = 0;
  let eventId = "";
  try {
    const [inserted] = await db.insert(reportCreditPurchases).values({
      email: realEmail,
      packType: "test",
      creditsAdded: 5,
      amountCents: 900,
      stripeSessionId: sessionId,
    }).returning({ id: reportCreditPurchases.id });
    purchaseId = inserted.id;
    eventId = `report_credit_purchase:${purchaseId}`;
    // Mark completed (status default is pending; auto-claim filter requires completed)
    await db.update(reportCreditPurchases)
      .set({ status: "completed" })
      .where(eq(reportCreditPurchases.id, purchaseId));

    // 1. First attempt with a poison metadata payload — the credit_transactions
    //    insert throws on JSON serialization (BigInt), the transaction rolls
    //    back, and the purchase row stays unclaimed (eligible for retry).
    let r1Threw = false;
    try {
      await claimReportCreditPurchaseAtomic({
        purchaseId, userId: realUserId, amount: 5, email: realEmail,
        eventType: "test_claim", description: "test",
        metadata: { bad: BigInt(1) as unknown as number },
      });
    } catch (e) {
      r1Threw = true;
    }
    assert(r1Threw, `first attempt threw (transient failure surfaced to caller)`);

    const [afterFail] = await db.select().from(reportCreditPurchases)
      .where(eq(reportCreditPurchases.id, purchaseId));
    assert(afterFail.userId === null,
      `purchase.userId rolled back to NULL (got ${afterFail.userId})`);

    // No webhook event row should remain — the dedupe insert was rolled back too.
    const events1 = await db.select().from(stripeWebhookEvents).where(eq(stripeWebhookEvents.eventId, eventId));
    assert(events1.length === 0, `webhook event row also rolled back (got ${events1.length})`);

    // No usage/grant ledger row either.
    const ledger1 = await db.select().from(creditTransactions).where(eq(creditTransactions.userId, realUserId));
    assert(ledger1.length === 0, `no ledger row written after rollback (got ${ledger1.length})`);

    // No credits granted either — user balance still 0.
    const [u0] = await db.select({ rc: users.reportCredits }).from(users).where(eq(users.id, realUserId));
    assert((u0.rc ?? 0) === 0, `user balance unchanged at 0 after rollback (got ${u0.rc})`);

    // 2. Retry with clean metadata — atomic claim+grant succeeds.
    const r2 = await claimReportCreditPurchaseAtomic({
      purchaseId, userId: realUserId, amount: 5, email: realEmail,
      eventType: "test_claim", description: "test",
    });
    assert(r2.claimed && r2.granted === 5,
      `retry succeeds with 5 credits granted (got ${JSON.stringify(r2)})`);

    const [afterOk] = await db.select().from(reportCreditPurchases)
      .where(eq(reportCreditPurchases.id, purchaseId));
    assert(afterOk.userId === realUserId,
      `purchase claimed by real user (got ${afterOk.userId})`);

    const [u] = await db.select({ rc: users.reportCredits }).from(users).where(eq(users.id, realUserId));
    assert(u.rc === 5, `real user got 5 report credits (got ${u.rc})`);

    // 3. Third attempt is a no-op — purchase already claimed.
    const r3 = await claimReportCreditPurchaseAtomic({
      purchaseId, userId: realUserId, amount: 5, email: realEmail,
      eventType: "test_claim", description: "test",
    });
    assert(!r3.claimed && r3.reason === "already_claimed",
      `third attempt is no-op (got ${JSON.stringify(r3)})`);

    const [u2] = await db.select({ rc: users.reportCredits }).from(users).where(eq(users.id, realUserId));
    assert(u2.rc === 5, `balance unchanged at 5 — granted exactly once (got ${u2.rc})`);
  } finally {
    if (purchaseId) {
      await db.delete(reportCreditPurchases).where(eq(reportCreditPurchases.id, purchaseId));
    }
    if (eventId) await cleanupWebhookEvents(eventId);
    await cleanup(realUserId);
  }
}

(async () => {
  console.log("=== Credit System Regression Tests ===");
  try {
    await testConcurrentSpend();
    await testConcurrentSpendBalanceOne();
    await testRefundOnFailure();
    await testSpendTxRollback();
    await testRefundIdempotency();
    await testGrantIdempotent();
    await testGrantNoUserDoesNotConsumeEvent();
    await testClaimGrantAtomic();
    await testProBypass();
    await testConcurrentFirstTouch();
    await testReportPoolSpend();
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("FATAL:", msg);
    failures++;
  }
  console.log(`\n=== Result: ${failures === 0 ? "ALL PASS" : `${failures} FAILURE(S)`} ===`);
  process.exit(failures === 0 ? 0 : 1);
})();
