// server/lib/credits.ts
//
// Canonical credit module. Every paid feature spends through this module so we
// have a single audit trail, race-safe debits, idempotent grants, and
// refund-on-failure for every paid generation flow.
//
// Why this exists:
//   * Pre-May-2026 the platform had ad-hoc spend logic in blog-factory-api.ts
//     plus subscription-tier checks scattered across feature routes. There was
//     no canonical "spend N credits, do work, refund if work fails" wrapper —
//     so a transient OpenAI/Anthropic/Stripe blip during paid generation could
//     leave the user charged with nothing to show.
//   * Stripe webhook idempotency was an in-memory map. A pod restart between
//     "credit purchase succeeded → grant credits" steps could double-grant on
//     replay. The new `grantIdempotent` is keyed off `stripeWebhookEvents` so
//     replays are durably refused.
//
// Usage patterns:
//
//   const balance = await getBalance(userId);
//   if (balance.proUnlimited) { /* skip spend */ }
//
//   // 1. Atomic spend (single SQL UPDATE with WHERE balance >= amount)
//   const spend = await spendAtomic({
//     userId, amount: 1, kind: "cleanbi_report",
//     description: "CLEANBI report — 740 Myrtle Ave",
//     metadata: { address: "740 Myrtle Ave" },
//   });
//   if (!spend.ok) return res.status(402).json({ error: "Insufficient credits" });
//
//   // 2. Refund if downstream work fails
//   try { await generatePdf(); }
//   catch (e) { await refund(spend.transactionId, "pdf_generation_failed"); throw e; }
//
//   // OR use the wrapper (recommended):
//   const result = await withCreditSpend(
//     { userId, amount: 1, kind: "cleanbi_report", description: "…" },
//     async () => generatePdf()
//   );
//
//   // 3. Idempotent grant from a Stripe webhook
//   const grant = await grantIdempotent({
//     userId, amount: 100, source: "stripe_purchase",
//     eventId: stripeEvent.id, eventType: stripeEvent.type,
//     description: "100-credit pack",
//   });
//
// Everything in here is safe to call concurrently. Tests in
// scripts/test-credit-system.ts cover the race + refund + replay scenarios.

import { db } from "../db";
import {
  apiCredits,
  creditTransactions,
  stripeWebhookEvents,
  users,
  reportCreditPurchases,
} from "@shared/schema";
import { eq, sql, and } from "drizzle-orm";

// Tiers that get unlimited usage and bypass credit spend entirely.
// Mirrors the source-of-truth in shared/subscription-tiers.ts.
const UNLIMITED_TIERS = new Set(["pro", "business", "enterprise"]);

// Pro bypass uses BOTH `subscriptionTier` AND the legacy `users.isPro` boolean.
// Some grandfathered accounts have isPro=true with a non-pro/missing tier; those
// users must continue to bypass debits or we silently start charging them.
function isProBypassed(u: { tier: string | null | undefined; isPro?: boolean | null }): boolean {
  return !!u.isPro || UNLIMITED_TIERS.has(u.tier || "");
}

export interface CreditBalance {
  userId: string;
  apiCredits: number;       // primary credit pool (api_credits.balance)
  reportCredits: number;    // legacy per-report credit column on users
  total: number;            // apiCredits + reportCredits
  monthlyAllotment: number; // included with subscription
  monthlyUsed: number;      // used this billing cycle
  proUnlimited: boolean;    // pro/business/enterprise — skip spend
  tier: string;             // "free" | "pro" | "business" | "enterprise"
}

export type SpendKind =
  | "cleanbi_report"
  | "acquisition_memo"
  | "lite_memo"
  | "valuation"
  | "sba_lender_pack"
  | "equipment_vault_scan"
  | "machine_scanner"
  | "service_guy_fix"
  | "deal_simulator"
  | "ask_washbizhub"
  | "calculator_pdf"
  | "blog_factory"
  | "other";

export type SpendFailureReason = "insufficient" | "no_account" | "tx_failed";
export type SpendResult =
  | { ok: true; balanceAfter: number; transactionId: string; bypassed: false }
  | { ok: true; balanceAfter: number; transactionId: null; bypassed: true } // Pro bypass
  | { ok: false; reason: SpendFailureReason; balanceAfter: number };

export type GrantResult =
  | { ok: true; granted: number; balanceAfter: number; duplicate: false }
  | { ok: false; reason: "duplicate" | "no_user"; granted: 0 };

// Two credit pools live side-by-side during the May 2026 migration.
// "api"    = api_credits.balance (the canonical universal pool)
// "report" = users.report_credits (legacy CLEANBI/memo per-report credits)
// Both routes share the same dedupe table + ledger so we have one audit trail.
export type CreditPool = "api" | "report";

/**
 * Read the user's unified credit balance + tier flags.
 * Creates an `api_credits` row on first read so downstream spend has a target.
 */
export async function getBalance(userId: string): Promise<CreditBalance> {
  if (!userId) throw new Error("getBalance: userId is required");

  const [user] = await db.select({
    tier: users.subscriptionTier,
    reportCredits: users.reportCredits,
    isPro: users.isPro,
  }).from(users).where(eq(users.id, userId));

  if (!user) {
    return {
      userId, apiCredits: 0, reportCredits: 0, total: 0,
      monthlyAllotment: 0, monthlyUsed: 0, proUnlimited: false, tier: "free",
    };
  }

  let [credits] = await db.select().from(apiCredits).where(eq(apiCredits.userId, userId));
  if (!credits) {
    // Concurrent first-touch safe: rely on the api_credits.user_id UNIQUE
    // constraint (migration 0007) to ensure only one row ever exists. If a
    // parallel request inserted first, ON CONFLICT swallows the duplicate
    // and we re-select.
    await db.insert(apiCredits).values({
      userId, balance: 0, monthlyAllotment: 0, monthlyUsed: 0,
    }).onConflictDoNothing({ target: apiCredits.userId });
    [credits] = await db.select().from(apiCredits).where(eq(apiCredits.userId, userId));
  }

  const tier = user.tier || "free";
  return {
    userId,
    apiCredits: credits.balance,
    reportCredits: user.reportCredits ?? 0,
    total: credits.balance + (user.reportCredits ?? 0),
    monthlyAllotment: credits.monthlyAllotment ?? 0,
    monthlyUsed: credits.monthlyUsed ?? 0,
    proUnlimited: isProBypassed({ tier, isPro: user.isPro }),
    tier,
  };
}

/**
 * Atomically debit credits using a conditional SQL UPDATE.
 *
 * The UPDATE has `WHERE user_id = ? AND balance >= ?` so the database itself
 * enforces the invariant. If the row does not satisfy the condition the
 * UPDATE affects 0 rows and we surface "insufficient" — no race possible.
 *
 * Pro/business/enterprise users bypass the spend entirely (no transaction
 * row, no balance change). Callers can still read `bypassed: true` to display
 * "Included with Pro" copy if they want.
 */
export async function spendAtomic(args: {
  userId: string;
  amount: number;
  kind: SpendKind;
  description: string;
  metadata?: Record<string, unknown>;
  apiKeyId?: string;
  pool?: CreditPool; // defaults to "api"
}): Promise<SpendResult> {
  const { userId, amount, kind, description, metadata, apiKeyId } = args;
  const pool: CreditPool = args.pool || "api";
  if (!userId) throw new Error("spendAtomic: userId is required");
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error(`spendAtomic: amount must be a positive integer (got ${amount})`);
  }

  // Pro bypass — read tier + legacy isPro and short-circuit. We still record
  // nothing in the ledger because the user wasn't actually charged.
  const [user] = await db.select({
    tier: users.subscriptionTier,
    isPro: users.isPro,
  }).from(users).where(eq(users.id, userId));
  if (user && isProBypassed(user)) {
    return { ok: true, balanceAfter: -1, transactionId: null, bypassed: true };
  }

  // Atomic debit + ledger insert in a single DB transaction. If the ledger
  // insert fails (transient DB error, constraint issue), the balance debit
  // rolls back — no "charged but unlogged" state, and the returned
  // transactionId is guaranteed to point at a real ledger row that refund()
  // can compensate later.
  type DebitOutcome =
    | { ok: true; balanceAfter: number; transactionId: string }
    | { ok: false; reason: SpendFailureReason; balanceAfter: number };

  let outcome: DebitOutcome;
  try {
    outcome = await db.transaction(async (tx): Promise<DebitOutcome> => {
      let balanceAfter: number;
      if (pool === "report") {
        const updated = await tx.update(users)
          .set({ reportCredits: sql`${users.reportCredits} - ${amount}` })
          .where(and(
            eq(users.id, userId),
            sql`${users.reportCredits} >= ${amount}`,
          ))
          .returning({ balance: users.reportCredits });
        if (updated.length === 0) {
          const [existing] = await tx.select({ balance: users.reportCredits })
            .from(users).where(eq(users.id, userId));
          if (!existing) return { ok: false, reason: "no_account", balanceAfter: 0 };
          return { ok: false, reason: "insufficient", balanceAfter: existing.balance ?? 0 };
        }
        balanceAfter = updated[0].balance ?? 0;
      } else {
        const updated = await tx.update(apiCredits)
          .set({
            balance: sql`${apiCredits.balance} - ${amount}`,
            lifetimeUsed: sql`${apiCredits.lifetimeUsed} + ${amount}`,
            monthlyUsed: sql`${apiCredits.monthlyUsed} + ${amount}`,
            updatedAt: new Date(),
          })
          .where(and(
            eq(apiCredits.userId, userId),
            sql`${apiCredits.balance} >= ${amount}`,
          ))
          .returning({ balance: apiCredits.balance });
        if (updated.length === 0) {
          const [existing] = await tx.select({ balance: apiCredits.balance })
            .from(apiCredits).where(eq(apiCredits.userId, userId));
          if (!existing) return { ok: false, reason: "no_account", balanceAfter: 0 };
          return { ok: false, reason: "insufficient", balanceAfter: existing.balance };
        }
        balanceAfter = updated[0].balance;
      }

      const [row] = await tx.insert(creditTransactions).values({
        userId,
        type: "usage",
        amount: -amount,
        balanceAfter,
        description,
        apiKeyId,
        metadata: { kind, pool, ...(metadata || {}) },
      }).returning({ id: creditTransactions.id });

      return { ok: true, balanceAfter, transactionId: row.id };
    });
  } catch (err) {
    // Transaction rolled back — debit was reverted, no ledger row written.
    // Surface as a hard failure so callers don't proceed with paid work.
    console.error("[spendAtomic] tx failed, debit rolled back:", err);
    return { ok: false, reason: "tx_failed", balanceAfter: 0 };
  }

  if (!outcome.ok) {
    return outcome;
  }
  return {
    ok: true,
    balanceAfter: outcome.balanceAfter,
    transactionId: outcome.transactionId,
    bypassed: false,
  };
}

/**
 * Refund a previously-recorded spend. Restores the balance and writes a
 * compensating "refund" transaction row that references the original.
 *
 * Idempotent: if the refund row already exists for this `originalTransactionId`
 * we no-op and return the existing balance.
 */
export async function refund(
  originalTransactionId: string,
  reason: string,
): Promise<{ ok: boolean; balanceAfter: number; alreadyRefunded?: boolean }> {
  if (!originalTransactionId) {
    return { ok: false, balanceAfter: 0 };
  }

  const [original] = await db.select().from(creditTransactions)
    .where(eq(creditTransactions.id, originalTransactionId));
  if (!original) return { ok: false, balanceAfter: 0 };
  if (original.amount >= 0) return { ok: false, balanceAfter: 0 }; // not a spend

  // Idempotency: did we already refund this exact transaction?
  const [existingRefund] = await db.select({ id: creditTransactions.id })
    .from(creditTransactions)
    .where(and(
      eq(creditTransactions.userId, original.userId),
      eq(creditTransactions.type, "refund"),
      sql`${creditTransactions.metadata}->>'refundOf' = ${originalTransactionId}`,
    ));
  if (existingRefund) {
    // Read balance from the SAME pool as the original spend so the response
    // value is meaningful for both api and report pools (the original spend
    // recorded the pool in metadata.pool; default to api for legacy rows).
    const meta = (original.metadata || {}) as { pool?: CreditPool };
    const origPool: CreditPool = meta.pool === "report" ? "report" : "api";
    if (origPool === "report") {
      const [u] = await db.select({ balance: users.reportCredits })
        .from(users).where(eq(users.id, original.userId));
      return { ok: true, balanceAfter: u?.balance ?? 0, alreadyRefunded: true };
    }
    const [bal] = await db.select({ balance: apiCredits.balance })
      .from(apiCredits).where(eq(apiCredits.userId, original.userId));
    return { ok: true, balanceAfter: bal?.balance ?? 0, alreadyRefunded: true };
  }

  const refundAmount = Math.abs(original.amount);
  // The original spend recorded which pool it touched in metadata.pool.
  // Default to "api" for legacy rows that predate the pool field.
  const originalPool: CreditPool =
    ((original.metadata as Record<string, unknown> | null)?.pool === "report")
      ? "report"
      : "api";

  // DB-enforced idempotency: the partial unique index
  // `credit_transactions_refund_of_unique` (migration 0007) ensures only one
  // refund row per `metadata.refundOf` can exist. We do the balance update +
  // refund-row insert in a transaction so a duplicate insert raises a unique
  // violation and the balance update rolls back atomically — no race possible.
  try {
    const balanceAfter = await db.transaction(async (tx) => {
      let balAfter: number;
      if (originalPool === "report") {
        const updated = await tx.update(users)
          .set({ reportCredits: sql`${users.reportCredits} + ${refundAmount}` })
          .where(eq(users.id, original.userId))
          .returning({ balance: users.reportCredits });
        if (updated.length === 0) throw new Error("REFUND_TARGET_MISSING");
        balAfter = updated[0].balance ?? 0;
      } else {
        const updated = await tx.update(apiCredits)
          .set({
            balance: sql`${apiCredits.balance} + ${refundAmount}`,
            lifetimeUsed: sql`${apiCredits.lifetimeUsed} - ${refundAmount}`,
            updatedAt: new Date(),
          })
          .where(eq(apiCredits.userId, original.userId))
          .returning({ balance: apiCredits.balance });
        if (updated.length === 0) throw new Error("REFUND_TARGET_MISSING");
        balAfter = updated[0].balance;
      }

      await tx.insert(creditTransactions).values({
        userId: original.userId,
        type: "refund",
        amount: refundAmount,
        balanceAfter: balAfter,
        description: `Refund: ${reason}`,
        metadata: { refundOf: originalTransactionId, reason, pool: originalPool },
      });

      return balAfter;
    });

    return { ok: true, balanceAfter };
  } catch (err: unknown) {
    // REFUND_TARGET_MISSING is thrown when the original spend ledger row
    // disappeared between read and refund — surface as "no-op".
    const errMsg = err instanceof Error ? err.message : String(err);
    if (errMsg === "REFUND_TARGET_MISSING") {
      return { ok: false, balanceAfter: 0 };
    }
    // Postgres unique_violation = 23505. Drizzle wraps driver errors in
    // DrizzleQueryError, so the pg code lives on err.cause.code. Triggered
    // when a concurrent refund attempt for the same originalTransactionId
    // already inserted its row. Treat as "already refunded" and return the
    // current pool balance.
    if (!isUniqueViolation(err)) throw err;
    if (originalPool === "report") {
      const [u] = await db.select({ balance: users.reportCredits })
        .from(users).where(eq(users.id, original.userId));
      return { ok: true, balanceAfter: u?.balance ?? 0, alreadyRefunded: true };
    }
    const [bal] = await db.select({ balance: apiCredits.balance })
      .from(apiCredits).where(eq(apiCredits.userId, original.userId));
    return { ok: true, balanceAfter: bal?.balance ?? 0, alreadyRefunded: true };
  }
}

/**
 * Convenience wrapper: spend → run work → refund-on-throw.
 *
 * This is the recommended pattern for paid generation flows because it makes
 * "if AI/PDF/Stripe fails the user gets their credit back" automatic and
 * impossible to forget. The original error is rethrown after the refund.
 *
 * For Pro users (bypassed spend) the wrapper still runs the work but does not
 * attempt to refund anything.
 */
export async function withCreditSpend<T>(
  spec: {
    userId: string;
    amount: number;
    kind: SpendKind;
    description: string;
    metadata?: Record<string, unknown>;
    apiKeyId?: string;
  },
  work: (ctx: { bypassed: boolean; balanceAfter: number }) => Promise<T>,
): Promise<{ result: T; balanceAfter: number; bypassed: boolean; transactionId: string | null }> {
  const spend = await spendAtomic(spec);
  if (!spend.ok) {
    const err = new Error(`InsufficientCredits: ${spec.kind}`) as Error & {
      code: string; reason: string; balanceAfter: number;
    };
    err.code = "INSUFFICIENT_CREDITS";
    err.reason = spend.reason;
    err.balanceAfter = spend.balanceAfter;
    throw err;
  }

  try {
    const result = await work({ bypassed: spend.bypassed, balanceAfter: spend.balanceAfter });
    return {
      result,
      balanceAfter: spend.balanceAfter,
      bypassed: spend.bypassed,
      transactionId: spend.transactionId,
    };
  } catch (workErr) {
    if (!spend.bypassed && spend.transactionId) {
      const reason = workErr instanceof Error ? workErr.message : "unknown_error";
      await refund(spend.transactionId, reason).catch((refundErr) => {
        // Refund failure is logged but does not mask the original error.
        console.error(
          `[credits] refund-on-failure failed for tx=${spend.transactionId}:`,
          refundErr?.message || refundErr,
        );
      });
    }
    throw workErr;
  }
}

/**
 * Idempotent credit grant — typed for Stripe webhook consumption.
 *
 * The combination of (provider, eventId) is uniquely indexed in
 * `stripe_webhook_events`, so a webhook replay (retry, multi-pod, etc.)
 * tries to insert a duplicate, the unique violation aborts, and we surface
 * `duplicate: true` so the caller knows not to grant twice.
 *
 * Both the dedupe insert AND the credit grant happen in the same transaction
 * so a crash between the two cannot leave us with a marked-but-ungranted
 * event (which would silently break replays).
 */
export async function grantIdempotent(args: {
  userId: string;
  amount: number;
  source: "stripe_purchase" | "subscription_allotment" | "promo" | "winback" | "manual";
  eventId: string;        // Stripe event.id or any external unique key
  eventType?: string;
  description?: string;
  stripePaymentIntentId?: string;
  stripeInvoiceId?: string;
  amountUsd?: string;
  metadata?: Record<string, unknown>;
  pool?: CreditPool;      // defaults to "api"
}): Promise<GrantResult> {
  const { userId, amount, source, eventId, eventType, description, metadata,
          stripePaymentIntentId, stripeInvoiceId, amountUsd } = args;
  const pool: CreditPool = args.pool || "api";

  if (!userId) return { ok: false, reason: "no_user", granted: 0 };
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error(`grantIdempotent: amount must be a positive integer (got ${amount})`);
  }
  if (!eventId) throw new Error("grantIdempotent: eventId is required");

  return await db.transaction(async (tx) => grantIdempotentInTx(tx, args));
}

/**
 * Same as grantIdempotent but runs inside a caller-provided transaction.
 *
 * This is the building block that lets higher-level flows (auto-claim of an
 * anonymous purchase, etc.) make the *external* state change (e.g. marking
 * the purchase row as claimed) and the credit grant atomic — if either side
 * fails, the whole transaction rolls back and the purchase remains eligible
 * for retry. No "claimed but never granted" stranded-credit state possible.
 */
// Drizzle transaction handle type — derived from db.transaction() callback
// signature so we never need `any` here. If Drizzle's API changes, TS will
// flag the mismatch instead of silently accepting wrong calls.
type DbTx = Parameters<Parameters<typeof db.transaction>[0]>[0];

function isUniqueViolation(e: unknown): boolean {
  if (typeof e !== "object" || e === null) return false;
  const err = e as { code?: unknown; cause?: { code?: unknown }; message?: unknown };
  const code = err.code ?? err.cause?.code;
  if (code === "23505") return true;
  const msg = typeof err.message === "string" ? err.message : "";
  return /duplicate key|unique constraint/i.test(msg);
}

export async function grantIdempotentInTx(
  tx: DbTx,
  args: Parameters<typeof grantIdempotent>[0],
): Promise<GrantResult> {
  const { userId, amount, source, eventId, eventType, description, metadata,
          stripePaymentIntentId, stripeInvoiceId, amountUsd } = args;
  const pool: CreditPool = args.pool || "api";

  if (!userId) return { ok: false, reason: "no_user", granted: 0 };
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error(`grantIdempotentInTx: amount must be a positive integer (got ${amount})`);
  }
  if (!eventId) throw new Error("grantIdempotentInTx: eventId is required");

  {
    // 1. Confirm the user exists FIRST. Critical: we MUST NOT reserve the
    //    dedupe event id before this check, otherwise a missing-user grant
    //    would permanently consume the event id and block a later retry
    //    after the user record is repaired — stranding paid credits.
    const [user] = await tx.select({ id: users.id }).from(users).where(eq(users.id, userId));
    if (!user) return { ok: false as const, reason: "no_user" as const, granted: 0 as const };

    // 2. Reserve the event id. Unique-violation = already processed.
    try {
      await tx.insert(stripeWebhookEvents).values({
        provider: "stripe",
        eventId,
        eventType: eventType || source,
        resultJson: { userId, amount, source },
      });
    } catch (e: unknown) {
      if (isUniqueViolation(e)) {
        return { ok: false as const, reason: "duplicate" as const, granted: 0 as const };
      }
      throw e;
    }

    // 3. Upsert the credits row in the requested pool.
    let balanceAfter: number;
    if (pool === "report") {
      const [updated] = await tx.update(users)
        .set({ reportCredits: sql`${users.reportCredits} + ${amount}` })
        .where(eq(users.id, userId))
        .returning({ balance: users.reportCredits });
      balanceAfter = updated.balance ?? amount;
    } else {
      // Upsert into api_credits — relies on user_id UNIQUE (migration 0007).
      // Single statement, race-safe with parallel grants for the same user.
      const [row] = await tx.insert(apiCredits).values({
        userId, balance: amount, lifetimePurchased: amount,
      }).onConflictDoUpdate({
        target: apiCredits.userId,
        set: {
          balance: sql`${apiCredits.balance} + ${amount}`,
          lifetimePurchased: sql`${apiCredits.lifetimePurchased} + ${amount}`,
          updatedAt: new Date(),
        },
      }).returning({ balance: apiCredits.balance });
      balanceAfter = row.balance;
    }

    // 4. Ledger row.
    await tx.insert(creditTransactions).values({
      userId,
      type: source === "stripe_purchase" ? "purchase" : source === "subscription_allotment" ? "subscription_allotment" : "bonus",
      amount,
      balanceAfter,
      description: description || `${source} (event ${eventId})`,
      stripePaymentIntentId,
      stripeInvoiceId,
      amountUsd,
      metadata: { eventId, eventType, pool, ...(metadata || {}) },
    });

    return { ok: true as const, granted: amount, balanceAfter, duplicate: false as const };
  }
}

/**
 * Atomically claim an anonymous report_credit_purchase row AND grant the
 * credits to the resolved user, in a single DB transaction.
 *
 * Guarantees:
 *  - If the credit grant fails for any reason (transient DB error, no_user,
 *    constraint violation), the purchase row's user_id stays NULL so a later
 *    claim attempt can retry. No "claimed but never granted" stranded state.
 *  - If the grant returns `duplicate` (webhook already processed this
 *    purchase via another path), we still mark the row claimed because the
 *    credits already exist on the user's account.
 *  - The claim itself uses an optimistic UPDATE guarded by `user_id IS NULL`
 *    so two concurrent claimers cannot both succeed.
 */
export async function claimReportCreditPurchaseAtomic(args: {
  purchaseId: number | string;
  userId: string;
  amount: number;
  email: string;
  eventType: string;
  description: string;
  metadata?: Record<string, unknown>;
}): Promise<{ claimed: boolean; granted: number; reason?: string }> {
  const { userId, amount, email, eventType, description, metadata } = args;
  const purchaseId = typeof args.purchaseId === "string"
    ? Number(args.purchaseId) : args.purchaseId;
  if (!Number.isFinite(purchaseId) || !userId || !Number.isInteger(amount) || amount <= 0) {
    return { claimed: false, granted: 0, reason: "invalid_args" };
  }

  return await db.transaction(async (tx) => {
    // 1. Optimistic claim — only succeeds if row is still unclaimed.
    const linked = await tx.update(reportCreditPurchases)
      .set({ userId })
      .where(and(
        eq(reportCreditPurchases.id, purchaseId),
        sql`${reportCreditPurchases.userId} IS NULL`,
      ))
      .returning({ id: reportCreditPurchases.id });
    if (linked.length === 0) {
      return { claimed: false, granted: 0, reason: "already_claimed" };
    }

    // 2. Grant credits inside the SAME transaction. Any throw rolls back
    //    the claim so the row is eligible for retry.
    const grant = await grantIdempotentInTx(tx, {
      userId,
      amount,
      source: "stripe_purchase",
      eventId: `report_credit_purchase:${purchaseId}`,
      eventType,
      description,
      pool: "report",
      metadata: { purchaseId, email, ...(metadata || {}) },
    });

    if (grant.ok) {
      return { claimed: true, granted: grant.granted };
    }
    if (grant.reason === "duplicate") {
      // Credits already exist on the account from a prior path; safe to
      // commit the claim so this row stops showing up in retry scans.
      return { claimed: true, granted: 0, reason: "duplicate" };
    }
    // no_user (or any other ok:false reason) — force rollback so the
    // purchase row reverts to user_id=NULL and a later call can retry.
    throw new Error(`grant_failed:${grant.reason}`);
  }).catch((err: unknown) => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.startsWith("grant_failed:")) {
      return { claimed: false, granted: 0, reason: msg.slice("grant_failed:".length) };
    }
    // Unknown DB / driver error — re-throw so caller can log & retry.
    throw err;
  });
}

// Wire format the API endpoint returns to MegaMenu / dashboard / Blog Factory.
// Single source of truth for the credit-balance shape on the wire.
// Includes legacy `credits`, `apiCredits`, `reportCredits` aliases so existing
// UI consumers keep working while we migrate them to the new field names.
export interface UnifiedBalanceResponse {
  total: number;
  breakdown: { report: number; api: number; aiMessages: number };
  aiMessagesPerMonth: number;
  proUnlimited: boolean;
  tier: string;
  isAuthenticated: true;
  // Back-compat aliases for callers that still read these field names.
  credits: number;
  apiCredits: number;
  reportCredits: number;
}

const AI_MESSAGE_LIMITS_BY_TIER: Record<string, number> = {
  free: 10,
  pro: 500,
  business: 999_999,
  enterprise: 999_999,
};

/**
 * Compose the wire-format response for /api/credits/balance.
 * Pulls AI-message usage off the users row and bundles it into the breakdown
 * so the MegaMenu credit chip can render "X credits + Y AI msgs" from one call.
 */
export async function buildUnifiedBalance(userId: string): Promise<UnifiedBalanceResponse> {
  const [user] = await db.select({
    aiMessagesUsed: users.aiMessagesUsed,
    tier: users.subscriptionTier,
  }).from(users).where(eq(users.id, userId));

  const bal = await getBalance(userId);
  const tier = bal.tier;
  const aiPerMonth = AI_MESSAGE_LIMITS_BY_TIER[tier] ?? AI_MESSAGE_LIMITS_BY_TIER.free;
  const aiUsed = user?.aiMessagesUsed ?? 0;
  const aiRemaining = bal.proUnlimited ? aiPerMonth : Math.max(0, aiPerMonth - aiUsed);

  return {
    total: bal.total,
    breakdown: {
      report: bal.reportCredits,
      api: bal.apiCredits,
      aiMessages: aiRemaining,
    },
    aiMessagesPerMonth: aiPerMonth,
    proUnlimited: bal.proUnlimited,
    tier,
    isAuthenticated: true,
    credits: bal.total,
    apiCredits: bal.apiCredits,
    reportCredits: bal.reportCredits,
  };
}
