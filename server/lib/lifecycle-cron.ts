// Daily lifecycle email scan — runs at startup + once every 24h.
// Three triggers:
//   1. Day-5 Pro trial nudge (user trialing, ≤2 days left, no major artifact yet)
//   2. Day-30 Pro winback (was Pro, now free for 30 days)
//   3. Day-7 anonymous-buyer claim (Stripe purchase but no logged-in account yet)
//
// All sends recorded in `sent_lifecycle_emails` so cron is idempotent and
// re-runs (or process restarts) never re-spam.

import { db } from "../db";
import { sql } from "drizzle-orm";
import { sendProTrialDay5Email } from "../email/pro-trial-day-5";
import { sendProWinback30Email } from "../email/pro-winback-30";
import { sendAnonymousBuyerClaimEmail } from "../email/anonymous-buyer-claim";
import { sendTrialEndsTomorrowEmail } from "../email/trial-ends-tomorrow";
import { sendDormancyFirstRunEmail } from "../email/dormancy-first-run";
import { sendFreeNurtureDay15Email } from "../email/free-nurture-day-15";
import { sendCrossSellSbaAfterMemoEmail } from "../email/cross-sell-sba-after-memo";
import { sendCrossSellMemoAfterSbaEmail } from "../email/cross-sell-memo-after-sba";
import { sendFreeWinbackDay45Email } from "../email/free-winback-day-45";

function rows<T = any>(r: any): T[] {
  return (r?.rows ?? r ?? []) as T[];
}

async function ensureTable() {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS sent_lifecycle_emails (
      id SERIAL PRIMARY KEY,
      kind VARCHAR(64) NOT NULL,
      key TEXT NOT NULL,
      sent_at TIMESTAMP NOT NULL DEFAULT NOW(),
      UNIQUE(kind, key)
    )
  `);
}

// Dedupe helpers extracted to ./sent-lifecycle-emails so non-cron paths
// (e.g. Stripe webhook save-offer email) can share the same idempotency table.
import { alreadySent, markSent } from "./sent-lifecycle-emails";

// Block test/seed/example domains from receiving real lifecycle emails.
// Old test scripts (scripts/test-credit-system.ts) created users with
// @test.local addresses that bounce 100%, eroding Resend sender reputation.
// Any send target failing this check is silently dropped.
const TEST_EMAIL_PATTERN = /(@test\.local|@example\.(com|org|net)|@invalid\.|@.*\.test$|@localhost$)/i;
function isTestEmail(email: string | null | undefined): boolean {
  if (!email) return true;
  return TEST_EMAIL_PATTERN.test(email);
}

// Honors per-user marketing opt-out. Gates lifecycle sends so a user who
// unsubscribed from regular email also doesn't get trial nudges or winbacks.
// CAN-SPAM compliance + just plain respectful.
//
// Two checks:
//   1. notification_preferences.email_enabled (false = full email opt-out)
//   2. email_subscribers.status = 'unsubscribed' (newsletter-style opt-out)
// If EITHER is opt-out, skip. Default behavior (no row) = OK to send.
async function isOptedOut(userIdOrEmail: { userId?: string; email?: string }): Promise<boolean> {
  try {
    if (userIdOrEmail.userId) {
      const r = rows<any>(await db.execute(sql`
        SELECT email_enabled FROM notification_preferences
        WHERE user_id = ${userIdOrEmail.userId} LIMIT 1
      `));
      if (r.length > 0 && r[0].email_enabled === false) return true;
    }
    if (userIdOrEmail.email) {
      // email_subscribers.status defaults to "active". Any other value
      // (unsubscribed/bounced/complained/etc) = treat as opted out. Unknown
      // emails (no row) are NOT opted out — default-allow.
      const r = rows<any>(await db.execute(sql`
        SELECT status FROM email_subscribers WHERE email = ${userIdOrEmail.email} LIMIT 1
      `).catch(() => ({ rows: [] })));
      if (r.length > 0 && r[0].status && r[0].status !== "active") return true;
    }
  } catch {
    // Fail-open on infra errors — don't block the cron over a missing table
  }
  return false;
}

interface RunSummary {
  trialDay5: number;
  trialEndsTomorrow: number;
  winback30: number;
  anonClaim: number;
  dormancy: number;
  freeNurture15: number;
  crossSellSbaAfterMemo: number;
  crossSellMemoAfterSba: number;
  freeWinback45: number;
  errors: number;
  ranAt: string;
}

let lastRun: RunSummary | null = null;
export function getLastLifecycleRun(): RunSummary | null { return lastRun; }

export async function runLifecycleScan(): Promise<RunSummary> {
  const summary: RunSummary = { trialDay5: 0, trialEndsTomorrow: 0, winback30: 0, anonClaim: 0, dormancy: 0, freeNurture15: 0, crossSellSbaAfterMemo: 0, crossSellMemoAfterSba: 0, freeWinback45: 0, errors: 0, ranAt: new Date().toISOString() };
  try {
    await ensureTable();

    // 1. Trial day-5 nudge — trialing users with trial_ends_at within next 48h,
    //    AND who haven't generated a memo or full PDF this trial.
    try {
      const trialUsers = rows<any>(await db.execute(sql`
        SELECT u.id, u.email, u.first_name, u.trial_ends_at
        FROM users u
        WHERE u.subscription_status = 'trialing'
          AND u.trial_ends_at IS NOT NULL
          AND u.trial_ends_at > NOW()
          AND u.trial_ends_at < NOW() + INTERVAL '2 days 12 hours'
          AND u.email IS NOT NULL
          AND NOT EXISTS (
            SELECT 1 FROM acquisition_memos m
            WHERE m.user_id = u.id AND m.status = 'ready'
          )
        LIMIT 200
      `));
      for (const u of trialUsers) {
        const key = `trial5:${u.id}`;
        if (await alreadySent("pro_trial_day5", key)) continue;
        if (isTestEmail(u.email)) continue;
        if (await isOptedOut({ userId: u.id, email: u.email })) continue;
        const ok = await sendProTrialDay5Email({
          to: u.email,
          firstName: u.first_name,
          trialEndsAt: new Date(u.trial_ends_at),
        });
        if (ok) { await markSent("pro_trial_day5", key); summary.trialDay5++; } else summary.errors++;
      }
    } catch (e: any) { console.error("[lifecycle] trial5 error:", e?.message); summary.errors++; }

    // 2. Winback 30d — was pro/business, now free, last subscription update >30d ago
    try {
      const winback = rows<any>(await db.execute(sql`
        SELECT id, email, first_name FROM users
        WHERE subscription_tier = 'free'
          AND email IS NOT NULL
          AND stripe_customer_id IS NOT NULL
          AND (subscription_updated_at IS NOT NULL
               AND subscription_updated_at < NOW() - INTERVAL '30 days'
               AND subscription_updated_at > NOW() - INTERVAL '40 days')
        LIMIT 100
      `).catch(() => ({ rows: [] })));
      for (const u of winback) {
        const key = `winback30:${u.id}`;
        if (await alreadySent("pro_winback_30", key)) continue;
        if (isTestEmail(u.email)) continue;
        if (await isOptedOut({ userId: u.id, email: u.email })) continue;
        const ok = await sendProWinback30Email({ to: u.email, firstName: u.first_name });
        if (ok) { await markSent("pro_winback_30", key); summary.winback30++; } else summary.errors++;
      }
    } catch (e: any) { console.error("[lifecycle] winback error:", e?.message); summary.errors++; }

    // 3. Anonymous buyer claim — acquisition_memos rows with email but null userId,
    //    7+ days old, only one nudge ever.
    try {
      const anon = rows<any>(await db.execute(sql`
        SELECT m.id::text AS id, m.email, m.address
        FROM acquisition_memos m
        WHERE m.user_id IS NULL
          AND m.email IS NOT NULL
          AND m.status = 'ready'
          AND m.created_at < NOW() - INTERVAL '7 days'
          AND m.created_at > NOW() - INTERVAL '90 days'
          AND NOT EXISTS (SELECT 1 FROM users u WHERE u.email = m.email AND u.email_verified = true)
        LIMIT 100
      `).catch(() => ({ rows: [] })));
      for (const m of anon) {
        const key = `anon:${m.email}`;
        if (await alreadySent("anon_buyer_claim", key)) continue;
        if (isTestEmail(m.email)) continue;
        if (await isOptedOut({ email: m.email })) continue;
        const ok = await sendAnonymousBuyerClaimEmail({
          to: m.email,
          productLabel: "Acquisition Memo",
          productAddress: m.address,
        });
        if (ok) { await markSent("anon_buyer_claim", key); summary.anonClaim++; } else summary.errors++;
      }
    } catch (e: any) { console.error("[lifecycle] anon error:", e?.message); summary.errors++; }

    // 4. Trial ENDS TOMORROW — high-urgency final warning. Trialing users
    //    with trial_ends_at within next 30 hours, no major artifact yet.
    //    Distinct from day-5 nudge (separate sent_lifecycle_emails kind).
    try {
      const ending = rows<any>(await db.execute(sql`
        SELECT u.id, u.email, u.first_name, u.trial_ends_at
        FROM users u
        WHERE u.subscription_status = 'trialing'
          AND u.trial_ends_at IS NOT NULL
          AND u.trial_ends_at > NOW()
          AND u.trial_ends_at < NOW() + INTERVAL '30 hours'
          AND u.email IS NOT NULL
        LIMIT 200
      `).catch(() => ({ rows: [] })));
      for (const u of ending) {
        const key = `trialend:${u.id}`;
        if (await alreadySent("trial_ends_tomorrow", key)) continue;
        if (isTestEmail(u.email)) continue;
        if (await isOptedOut({ userId: u.id, email: u.email })) continue;
        const ok = await sendTrialEndsTomorrowEmail({
          to: u.email,
          firstName: u.first_name,
          trialEndsAt: new Date(u.trial_ends_at),
        });
        if (ok) { await markSent("trial_ends_tomorrow", key); summary.trialEndsTomorrow++; } else summary.errors++;
      }
    } catch (e: any) { console.error("[lifecycle] trial-ends-tomorrow error:", e?.message); summary.errors++; }

    // 5. Account-dormancy first-run nudge — signed up 3-14 days ago, never
    //    ran a CLEANBI / memo / valuation. Single send per user ever.
    //    NOT sent to trialing or paying users (they get other tracks).
    try {
      const dormant = rows<any>(await db.execute(sql`
        SELECT u.id, u.email, u.first_name
        FROM users u
        WHERE u.email IS NOT NULL
          AND u.created_at < NOW() - INTERVAL '3 days'
          AND u.created_at > NOW() - INTERVAL '14 days'
          AND COALESCE(u.subscription_tier, 'free') = 'free'
          AND COALESCE(u.subscription_status, '') <> 'trialing'
          AND NOT EXISTS (SELECT 1 FROM acquisition_memos m WHERE m.user_id = u.id)
          AND NOT EXISTS (SELECT 1 FROM free_report_claims c WHERE c.email = u.email)
        LIMIT 200
      `).catch(() => ({ rows: [] })));
      for (const u of dormant) {
        const key = `dormancy:${u.id}`;
        if (await alreadySent("dormancy_first_run", key)) continue;
        if (isTestEmail(u.email)) continue;
        if (await isOptedOut({ userId: u.id, email: u.email })) continue;
        const ok = await sendDormancyFirstRunEmail({ to: u.email, firstName: u.first_name });
        if (ok) { await markSent("dormancy_first_run", key); summary.dormancy++; } else summary.errors++;
      }
    } catch (e: any) { console.error("[lifecycle] dormancy error:", e?.message); summary.errors++; }

    // 6. Free-nurture day-15 — free-tier users who DID try the product
    //    (have a claim row or memo) but haven't paid, signed up 15-30 days
    //    ago. Single send per user ever.
    try {
      const nurture = rows<any>(await db.execute(sql`
        SELECT u.id, u.email, u.first_name
        FROM users u
        WHERE u.email IS NOT NULL
          AND u.created_at < NOW() - INTERVAL '15 days'
          AND u.created_at > NOW() - INTERVAL '30 days'
          AND COALESCE(u.subscription_tier, 'free') = 'free'
          AND COALESCE(u.subscription_status, '') <> 'trialing'
          AND (
            EXISTS (SELECT 1 FROM free_report_claims c WHERE c.email = u.email)
            OR EXISTS (SELECT 1 FROM acquisition_memos m WHERE m.user_id = u.id)
          )
        LIMIT 200
      `).catch(() => ({ rows: [] })));
      for (const u of nurture) {
        const key = `nurture15:${u.id}`;
        if (await alreadySent("free_nurture_day15", key)) continue;
        if (isTestEmail(u.email)) continue;
        if (await isOptedOut({ userId: u.id, email: u.email })) continue;
        const ok = await sendFreeNurtureDay15Email({ to: u.email, firstName: u.first_name });
        if (ok) { await markSent("free_nurture_day15", key); summary.freeNurture15++; } else summary.errors++;
      }
    } catch (e: any) { console.error("[lifecycle] free-nurture15 error:", e?.message); summary.errors++; }

    // 7. Cross-sell SBA Lender Pack after Memo purchase. Fires for memo
    //    buyers 2-7 days post-purchase who do NOT also have an SBA Lender
    //    Pack on the SAME address (Buyer Bundle creates rows in BOTH
    //    tables, so bundle buyers naturally skip). Single send per memo.
    try {
      const memoOnly = rows<any>(await db.execute(sql`
        SELECT m.id, m.slug, m.email, m.address, m.user_id, u.first_name
        FROM acquisition_memos m
        LEFT JOIN users u ON u.id = m.user_id
        WHERE m.status = 'ready'
          AND m.email IS NOT NULL
          AND m.is_showcase = false
          AND m.purchase_source IN ('stripe', 'pro')
          AND m.generated_at IS NOT NULL
          AND m.generated_at < NOW() - INTERVAL '2 days'
          AND m.generated_at > NOW() - INTERVAL '7 days'
          AND NOT EXISTS (
            SELECT 1 FROM sba_lender_pack_purchases s
            WHERE (
                  (s.user_id IS NOT NULL AND s.user_id = m.user_id)
              OR  LOWER(TRIM(s.email)) = LOWER(TRIM(m.email))
            )
              AND LOWER(TRIM(s.address)) = LOWER(TRIM(m.address))
              AND s.status = 'paid'
          )
        LIMIT 100
      `).catch(() => ({ rows: [] })));
      for (const m of memoOnly) {
        const key = `xsell_sba:${m.id}`;
        if (await alreadySent("cross_sell_sba_after_memo", key)) continue;
        if (isTestEmail(m.email)) continue;
        if (await isOptedOut({ userId: m.user_id, email: m.email })) continue;
        const ok = await sendCrossSellSbaAfterMemoEmail({
          to: m.email,
          firstName: m.first_name,
          address: m.address,
          memoSlug: m.slug,
        });
        if (ok) { await markSent("cross_sell_sba_after_memo", key); summary.crossSellSbaAfterMemo++; } else summary.errors++;
      }
    } catch (e: any) { console.error("[lifecycle] cross-sell-sba error:", e?.message); summary.errors++; }

    // 8. Cross-sell Memo after SBA Lender Pack purchase. Fires for SBA
    //    buyers 2-7 days post-purchase who do NOT also have a Memo on
    //    the SAME address. Bundle buyers naturally skip (they have both).
    try {
      const sbaOnly = rows<any>(await db.execute(sql`
        SELECT s.id, s.email, s.address, s.user_id, u.first_name
        FROM sba_lender_pack_purchases s
        LEFT JOIN users u ON u.id = s.user_id
        WHERE s.status = 'paid'
          AND s.email IS NOT NULL
          AND s.address IS NOT NULL
          AND s.purchased_at IS NOT NULL
          AND s.purchased_at < NOW() - INTERVAL '2 days'
          AND s.purchased_at > NOW() - INTERVAL '7 days'
          AND NOT EXISTS (
            SELECT 1 FROM acquisition_memos m
            WHERE (
                  (m.user_id IS NOT NULL AND m.user_id = s.user_id)
              OR  LOWER(TRIM(m.email)) = LOWER(TRIM(s.email))
            )
              AND LOWER(TRIM(m.address)) = LOWER(TRIM(s.address))
              AND m.status = 'ready'
              AND m.is_showcase = false
          )
        LIMIT 100
      `).catch(() => ({ rows: [] })));
      for (const s of sbaOnly) {
        const key = `xsell_memo:${s.id}`;
        if (await alreadySent("cross_sell_memo_after_sba", key)) continue;
        if (isTestEmail(s.email)) continue;
        if (await isOptedOut({ userId: s.user_id, email: s.email })) continue;
        const ok = await sendCrossSellMemoAfterSbaEmail({
          to: s.email,
          firstName: s.first_name,
          address: s.address,
        });
        if (ok) { await markSent("cross_sell_memo_after_sba", key); summary.crossSellMemoAfterSba++; } else summary.errors++;
      }
    } catch (e: any) { console.error("[lifecycle] cross-sell-memo error:", e?.message); summary.errors++; }

    // 9. Free-tier long-tail winback day-45. For free users 45-60 days
    //    post-signup who tried at least one tool but never paid (no Memo,
    //    no SBA, no Pro). Distinct from dormancy-first-run (3-14d, never
    //    tried) and free-nurture-day-15 (15-30d, tried but quiet). One
    //    send per user ever.
    try {
      const longTail = rows<any>(await db.execute(sql`
        SELECT u.id, u.email, u.first_name
        FROM users u
        WHERE u.email IS NOT NULL
          AND u.created_at < NOW() - INTERVAL '45 days'
          AND u.created_at > NOW() - INTERVAL '60 days'
          AND COALESCE(u.subscription_tier, 'free') = 'free'
          AND COALESCE(u.subscription_status, '') <> 'trialing'
          AND (
            EXISTS (SELECT 1 FROM free_report_claims c WHERE c.email = u.email)
            OR EXISTS (SELECT 1 FROM acquisition_memos m WHERE m.user_id = u.id AND m.is_showcase = false)
          )
          AND NOT EXISTS (
            SELECT 1 FROM acquisition_memos m
            WHERE m.user_id = u.id
              AND m.is_showcase = false
              AND m.purchase_source IN ('stripe', 'pro')
              AND m.status = 'ready'
          )
          AND NOT EXISTS (
            SELECT 1 FROM sba_lender_pack_purchases s
            WHERE s.email = u.email AND s.status = 'paid'
          )
        LIMIT 200
      `).catch(() => ({ rows: [] })));
      for (const u of longTail) {
        const key = `winback45:${u.id}`;
        if (await alreadySent("free_winback_day45", key)) continue;
        if (isTestEmail(u.email)) continue;
        if (await isOptedOut({ userId: u.id, email: u.email })) continue;
        const ok = await sendFreeWinbackDay45Email({ to: u.email, firstName: u.first_name });
        if (ok) { await markSent("free_winback_day45", key); summary.freeWinback45++; } else summary.errors++;
      }
    } catch (e: any) { console.error("[lifecycle] free-winback45 error:", e?.message); summary.errors++; }

  } catch (e: any) {
    console.error("[lifecycle] fatal:", e?.message);
    summary.errors++;
  }

  lastRun = summary;
  console.log(`[lifecycle] scan complete: trial5=${summary.trialDay5} trialEnd=${summary.trialEndsTomorrow} winback=${summary.winback30} anon=${summary.anonClaim} dormancy=${summary.dormancy} nurture15=${summary.freeNurture15} xsellSba=${summary.crossSellSbaAfterMemo} xsellMemo=${summary.crossSellMemoAfterSba} winback45=${summary.freeWinback45} errors=${summary.errors}`);
  return summary;
}
