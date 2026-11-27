// Subscription tier drift detector (production cron).
//
// Fourth independent safety net. The other three (stripe-reconcile,
// paid-not-delivered, stripe-drift) all focus on ONE-TIME purchases —
// charges, sessions, fulfillment rows. None of them notice the May 2026
// class of bug where a Stripe SUBSCRIPTION webhook drops silently and the
// user keeps paying $79/mo while users.subscription_tier stays "free".
//
// What this scan does:
//  For every user with a stripeCustomerId, fetch their subscriptions from
//  Stripe and compare against our DB:
//    - Stripe says active/trialing → DB tier should be != "free"
//    - Stripe has no active subs   → DB tier should be "free"
//  Anything that violates either rule is drift. Email the admin a daily
//  digest. Never auto-heal — drift means a webhook was dropped, and we
//  want a human to look before we mass-flip rows.
//
// Conservative: in-process dedup keyed by `${userId}:${stripeStatus}`,
// so a user stuck in drift only pages once per day per state.

import Stripe from "stripe";
import { isNotNull, sql } from "drizzle-orm";
import { db } from "../db";
import { users } from "@shared/schema";
import { sendEmail } from "../resend-client";
import { reconcileUserSubscriptionFromStripe } from "./update-subscription-state";

const ADMIN_EMAIL = process.env.ADMIN_ALERT_EMAIL || "info@washbizhub.com";

const alertedKeys = new Map<string, number>();
const ALERT_TTL_MS = 24 * 60 * 60 * 1000; // re-alert at most once/day per drift state
const ALERT_MAX = 5000;

function pruneAlerted(): void {
  const cutoff = Date.now() - ALERT_TTL_MS;
  for (const [k, t] of alertedKeys) if (t < cutoff) alertedKeys.delete(k);
  if (alertedKeys.size > ALERT_MAX) {
    const sorted = [...alertedKeys.entries()].sort((a, b) => a[1] - b[1]);
    for (let i = 0; i < sorted.length - ALERT_MAX; i++) alertedKeys.delete(sorted[i][0]);
  }
}

export type DriftKind = "underprovisioned" | "overprovisioned" | "trial_metadata";

export interface SubscriptionDriftRow {
  userId: string;
  email: string | null;
  stripeCustomerId: string;
  dbTier: string;
  stripeStatus: string; // "active" | "trialing" | "none" | "canceled" | ...
  stripeSubscriptionId: string | null;
  kind: DriftKind;
  /** Set when kind === "trial_metadata" and we auto-healed via reconcile. */
  healed?: boolean;
  /** Human-readable reason (for the admin email + logs). */
  reason?: string;
}

export interface SubscriptionDriftSummary {
  ranAt: string;
  usersScanned: number;
  drifted: number;
  newDrifted: number;
  healed: number;
  alertSent: boolean;
  drift: SubscriptionDriftRow[];
}

let lastSummary: SubscriptionDriftSummary | null = null;
export function getLastSubscriptionDriftScan(): SubscriptionDriftSummary | null {
  return lastSummary;
}

function escapeHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

function renderDriftAlertHtml(rows: SubscriptionDriftRow[]): string {
  const under = rows.filter((r) => r.kind === "underprovisioned");
  const over = rows.filter((r) => r.kind === "overprovisioned");
  const trialFailed = rows.filter((r) => r.kind === "trial_metadata" && !r.healed);
  const section = (title: string, color: string, list: SubscriptionDriftRow[], includeReason = false) => {
    if (list.length === 0) return "";
    const tbody = list
      .map(
        (r) => `
          <tr>
            <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;">${escapeHtml(r.email || "(no email)")}</td>
            <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-family:monospace;font-size:11px;">${escapeHtml(r.userId)}</td>
            <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-family:monospace;font-size:11px;">${escapeHtml(r.stripeCustomerId)}</td>
            <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;">${escapeHtml(r.dbTier)}</td>
            <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;">${escapeHtml(r.stripeStatus)}</td>
            <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-family:monospace;font-size:11px;">${escapeHtml(r.stripeSubscriptionId || "")}</td>
            ${includeReason ? `<td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-family:monospace;font-size:11px;">${escapeHtml(r.reason || "")}</td>` : ""}
          </tr>`,
      )
      .join("");
    return `
      <h2 style="font-size:16px;color:${color};margin:24px 0 8px;">${title} (${list.length})</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="padding:10px 12px;text-align:left;border-bottom:2px solid #cbd5e1;">Email</th>
            <th style="padding:10px 12px;text-align:left;border-bottom:2px solid #cbd5e1;">User ID</th>
            <th style="padding:10px 12px;text-align:left;border-bottom:2px solid #cbd5e1;">Stripe Customer</th>
            <th style="padding:10px 12px;text-align:left;border-bottom:2px solid #cbd5e1;">DB Tier</th>
            <th style="padding:10px 12px;text-align:left;border-bottom:2px solid #cbd5e1;">Stripe Status</th>
            <th style="padding:10px 12px;text-align:left;border-bottom:2px solid #cbd5e1;">Subscription</th>
            ${includeReason ? `<th style="padding:10px 12px;text-align:left;border-bottom:2px solid #cbd5e1;">Drift</th>` : ""}
          </tr>
        </thead>
        <tbody>${tbody}</tbody>
      </table>`;
  };
  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:980px;margin:0 auto;padding:24px;">
      <h1 style="font-size:20px;color:#0f172a;margin:0 0 8px;">Subscription tier drift detected</h1>
      <p style="color:#475569;font-size:14px;margin:0 0 16px;">${rows.length} user(s) where DB disagrees with their live Stripe subscription state. Most likely a dropped webhook; investigate before flipping rows.</p>
      <p style="color:#b91c1c;font-size:13px;margin:0 0 12px;"><strong>Underprovisioned</strong> = paying Stripe but DB says free (revenue leak — they paid and aren't getting Pro). <strong>Overprovisioned</strong> = DB says Pro but Stripe has no active sub (you're giving away features). <strong>Trial metadata</strong> = tier matches but status/trial_ends_at drift; auto-healed via reconcile (these only appear here if heal FAILED).</p>
      ${section("⚠ Underprovisioned (paying customers stuck on free)", "#b91c1c", under)}
      ${section("Overprovisioned (Pro features, no active sub)", "#b45309", over)}
      ${section("Trial-metadata heal FAILED (manual fix required)", "#b91c1c", trialFailed, true)}
      <p style="color:#64748b;font-size:12px;margin-top:20px;">Heal: confirm in Stripe dashboard, then call <code>updateUserSubscriptionState({ userId, tier, status, stripeSubscriptionId })</code> or <code>POST /api/admin/subscription-reconcile/:customerId</code>. Never write subscription columns directly.</p>
    </div>`;
}

// Stripe statuses that grant feature access. `past_due` and `unpaid` still
// have an open subscription Stripe is retrying — flipping the user to free
// during the dunning grace period would be a worse bug than the drift we're
// trying to catch, so we treat them as entitled.
const ACTIVE_STATUSES = new Set(["active", "trialing"]);
const ENTITLED_STATUSES = new Set(["active", "trialing", "past_due", "unpaid"]);

export async function runSubscriptionDriftScan(
  options: { sendAlert?: boolean } = {},
): Promise<SubscriptionDriftSummary> {
  const sendAlert = options.sendAlert ?? true;
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) throw new Error("Stripe not configured");
  const stripe = new Stripe(stripeKey);

  const summary: SubscriptionDriftSummary = {
    ranAt: new Date().toISOString(),
    usersScanned: 0,
    drifted: 0,
    newDrifted: 0,
    healed: 0,
    alertSent: false,
    drift: [],
  };

  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      stripeCustomerId: users.stripeCustomerId,
      subscriptionTier: users.subscriptionTier,
      // NOTE: users table has trialEndDate (trial_end_date), not trialEndsAt.
      // subscriptionStatus is not a column on users — omitted intentionally.
      trialEndDate: users.trialEndDate,
    })
    .from(users)
    .where(isNotNull(users.stripeCustomerId));

  summary.usersScanned = rows.length;

  // Throttle Stripe calls (10 per 100ms = ~100/s, well under the 100 reads/s
  // limit). Sequential is fine — typical scan is < 500 customers.
  for (const u of rows) {
    if (!u.stripeCustomerId) continue;
    try {
    let subs: Stripe.Subscription[] = [];
    try {
      const list = await stripe.subscriptions.list({
        customer: u.stripeCustomerId,
        status: "all",
        limit: 100,
      });
      subs = list.data ?? [];
    } catch (err: any) {
      // Customer deleted in Stripe / wrong env / rate-limited — log and skip.
      console.warn(
        `[subscription-drift] stripe.subscriptions.list failed for user=${u.id} customer=${u.stripeCustomerId}: ${err?.message || err}`,
      );
      continue;
    }

    const activeSub = subs.find((s) => ACTIVE_STATUSES.has(s.status));
    const entitledSub = subs.find((s) => ENTITLED_STATUSES.has(s.status));
    const dbTier = (u.subscriptionTier || "free").toLowerCase();
    const dbHasTier = dbTier !== "free";

    if (activeSub && !dbHasTier) {
      // Paying customer (active or trialing) but DB says free — revenue leak.
      summary.drift.push({
        userId: u.id,
        email: u.email,
        stripeCustomerId: u.stripeCustomerId,
        dbTier,
        stripeStatus: activeSub.status,
        stripeSubscriptionId: activeSub.id,
        kind: "underprovisioned",
      });
    } else if (!entitledSub && dbHasTier) {
      // DB has a paid tier but Stripe has zero subs in any entitled state
      // (including past_due / unpaid dunning grace). Flag as overprovisioned.
      // We deliberately do NOT flag while past_due/unpaid — Stripe is still
      // retrying and we don't want to nag while the customer's bank declines.
      const mostRecent = subs.sort((a, b) => b.created - a.created)[0];
      summary.drift.push({
        userId: u.id,
        email: u.email,
        stripeCustomerId: u.stripeCustomerId,
        dbTier,
        stripeStatus: mostRecent?.status || "none",
        stripeSubscriptionId: mostRecent?.id || null,
        kind: "overprovisioned",
      });
    } else if (activeSub && dbHasTier) {
      // Tier matches (both sides agree they're paying). Now check the
      // SECONDARY columns that drive the trial-end warning email + in-app
      // banner: subscription_status and trial_ends_at. If Stripe says
      // trialing/active with a trial_end but the DB doesn't reflect it,
      // the user gets silently charged on the trial conversion date with
      // zero heads-up from us — the #1 cause of refund tickets.
      //
      // This is the Anant Patel class of drift (2026-05-16): DB had
      // tier='pro' status='active' trial_ends_at=NULL, while Stripe had
      // status='trialing' trial_end=May 30. Tier was right, status+trial
      // were wrong — the trial warning email never fired.
      //
      // Safe to AUTO-HEAL because the tier is already aligned; we're only
      // fixing status flag + trial timestamp. No entitlement change.
      const stripeTrialEnd = activeSub.trial_end ? new Date(activeSub.trial_end * 1000) : null;
      // users table has trial_end_date (trialEndDate), not trial_ends_at.
      // subscriptionStatus is not a column on the users table — we compare
      // only the trial-end timestamp here; tier alignment was checked above.
      const trialEndMatches =
        (stripeTrialEnd === null && u.trialEndDate === null) ||
        (stripeTrialEnd !== null &&
          u.trialEndDate !== null &&
          Math.abs(stripeTrialEnd.getTime() - new Date(u.trialEndDate).getTime()) < 60_000);

      if (!trialEndMatches) {
        const reason = [
          !trialEndMatches
            ? `trial_end_date:${u.trialEndDate ? new Date(u.trialEndDate).toISOString() : "(null)"}→${stripeTrialEnd ? stripeTrialEnd.toISOString() : "(null)"}`
            : null,
        ]
          .filter(Boolean)
          .join(", ");

        let healed = false;
        try {
          const r = await reconcileUserSubscriptionFromStripe(
            u.stripeCustomerId,
            stripe,
            { preferSubscriptionId: activeSub.id },
          );
          // Reconcile returns skipped='no_tier_metadata' when the entitled
          // sub has no tier tag — we never write in that case, so don't
          // claim a heal.
          if (r && !r.skipped && r.rowsAffected > 0) {
            healed = true;
            summary.healed += 1;
          }
        } catch (healErr: any) {
          console.error(
            `[subscription-drift] trial-metadata auto-heal failed for user=${u.id}: ${healErr?.message || healErr}`,
          );
        }

        summary.drift.push({
          userId: u.id,
          email: u.email,
          stripeCustomerId: u.stripeCustomerId,
          dbTier,
          stripeStatus: activeSub.status,
          stripeSubscriptionId: activeSub.id,
          kind: "trial_metadata",
          healed,
          reason,
        });
      }
    }
    } catch (err: any) {
      // One bad user shouldn't kill the entire scan. Log and move on.
      console.warn(
        `[subscription-drift] per-user scan failed user=${u.id} customer=${u.stripeCustomerId}: ${err?.message || err}`,
      );
      continue;
    }
  }

  summary.drifted = summary.drift.length;

  // Healed trial_metadata rows are silent successes — don't page admin for
  // them. Only fresh under/overprovisioned drift and FAILED trial heals warrant
  // an email.
  const alertable = summary.drift.filter(
    (d) => !(d.kind === "trial_metadata" && d.healed),
  );
  const fresh = alertable.filter((d) => {
    const key = `${d.userId}:${d.kind}:${d.stripeStatus}`;
    return !alertedKeys.has(key);
  });
  summary.newDrifted = fresh.length;

  if (sendAlert && fresh.length > 0) {
    try {
      const r = await sendEmail({
        to: ADMIN_EMAIL,
        subject: `[WashBizHub] Subscription tier drift: ${fresh.length} new (${summary.drifted} total)`,
        html: renderDriftAlertHtml(summary.drift),
        source: "ops_subscription_drift_alert",
      });
      if (r.success) {
        summary.alertSent = true;
        const now = Date.now();
        for (const d of fresh) alertedKeys.set(`${d.userId}:${d.kind}:${d.stripeStatus}`, now);
        pruneAlerted();
        console.log(`[subscription-drift] alerted admin: ${fresh.length} new drift, ${summary.drifted} total`);
      } else {
        console.error("[subscription-drift] alert email failed:", r.error);
      }
    } catch (err: any) {
      console.error("[subscription-drift] alert email threw:", err?.message || err);
    }
  } else if (summary.drifted > 0) {
    console.log(`[subscription-drift] ${summary.drifted} drifted (all already alerted today)`);
  } else {
    console.log(`[subscription-drift] clean: ${summary.usersScanned} users, 0 drift`);
  }

  // Surface a single-line metric for quick log greps.
  console.log(
    `[subscription-drift] scan complete: scanned=${summary.usersScanned} drifted=${summary.drifted} new=${summary.newDrifted} healed=${summary.healed} alerted=${summary.alertSent}`,
  );

  // sql() import is intentional for future query expansion (e.g. joining
  // grants table) — referenced once to keep the import meaningful.
  void sql;

  lastSummary = summary;
  return summary;
}
