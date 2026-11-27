// Paid-but-not-delivered alerter — production safety net.
//
// Catches the worst-case operational failure: customer paid, Stripe webhook
// fired, but the deliverable never reached them (PDF generation crashed,
// Resend bounced, admin email never sent, fulfillment row stuck).
//
// Runs every 30 min via cron in server/index.ts. Queries each paid product
// table for rows where money cleared but the delivery contract was not met
// within the SLA window. Emails ADMIN_EMAIL with a single grouped summary;
// dedupes already-alerted rows in-process so the same incident does not
// page twice in the same boot.
//
// Conservative: only flags rows that are unambiguously "paid AND past SLA",
// never speculative. False positives erode trust in the alerter.

import { db } from "../db";
import { sql } from "drizzle-orm";
import { sendEmail } from "../resend-client";

const ADMIN_EMAIL = process.env.ADMIN_ALERT_EMAIL || "info@washbizhub.com";

// SLA: how long after payment before we consider non-delivery an incident.
const SLA_MINUTES = 30;

// In-process dedupe so we don't re-page the same row every 30 min.
// Bounded with LRU-style trimming so long-running processes can't grow it
// without bound. The product-row queries already cap at the last 7-14 days,
// so anything older than that drops out of the scan naturally.
const alerted = new Map<string, number>(); // ref -> firstAlertedMs
const ALERTED_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
const ALERTED_MAX = 5000;

function pruneAlerted(): void {
  const cutoff = Date.now() - ALERTED_TTL_MS;
  for (const [k, t] of alerted) {
    if (t < cutoff) alerted.delete(k);
  }
  // Hard cap as a backstop — drop oldest first.
  if (alerted.size > ALERTED_MAX) {
    const sorted = [...alerted.entries()].sort((a, b) => a[1] - b[1]);
    for (let i = 0; i < sorted.length - ALERTED_MAX; i++) alerted.delete(sorted[i][0]);
  }
}

interface Stuck {
  product: string;
  id: number | string;
  email: string | null;
  address: string | null;
  ageMinutes: number;
  reason: string;
  ref: string;
}

function rows<T = any>(result: any): T[] {
  return (result?.rows ?? result ?? []) as T[];
}

async function findStuckMemos(): Promise<Stuck[]> {
  // Tighter "money cleared" predicate: either Stripe one-time (session present
  // AND purchase_source='stripe') OR a Pro-entitlement row (purchase_source='pro').
  // Excludes 'showcase' (demo) and 'admin' (manual) which aren't customer-paid.
  const r = rows<any>(
    await db.execute(sql`
      SELECT id, slug, email, address, status,
        EXTRACT(EPOCH FROM (NOW() - created_at)) / 60 AS age_min
      FROM acquisition_memos
      WHERE purchase_source IN ('stripe','pro')
        AND (purchase_source = 'pro' OR stripe_session_id IS NOT NULL)
        AND status IN ('pending','generating','failed')
        AND created_at < NOW() - INTERVAL '${sql.raw(String(SLA_MINUTES))} minutes'
        AND created_at > NOW() - INTERVAL '7 days'
      ORDER BY created_at DESC LIMIT 50
    `),
  );
  return r.map((x) => ({
    product: "Acquisition Memo",
    id: x.id,
    email: x.email,
    address: x.address,
    ageMinutes: Math.round(Number(x.age_min)),
    reason: `status=${x.status} (paid via Stripe but not delivered)`,
    ref: `acquisition_memos:${x.id}`,
  }));
}

async function findStuckPlans(): Promise<Stuck[]> {
  // Same pattern as memos: only flag rows we know a customer paid for or
  // is entitled to via Pro. Skip showcase/admin rows.
  const r = rows<any>(
    await db.execute(sql`
      SELECT id, slug, email, address, status,
        EXTRACT(EPOCH FROM (NOW() - created_at)) / 60 AS age_min
      FROM laundromat_plans
      WHERE COALESCE(purchase_source, '') IN ('stripe','pro')
        AND status IN ('pending','generating','failed')
        AND created_at < NOW() - INTERVAL '${sql.raw(String(SLA_MINUTES))} minutes'
        AND created_at > NOW() - INTERVAL '7 days'
      ORDER BY created_at DESC LIMIT 50
    `),
  );
  return r.map((x) => ({
    product: "New Build Plan",
    id: x.id,
    email: x.email,
    address: x.address,
    ageMinutes: Math.round(Number(x.age_min)),
    reason: `status=${x.status} (plan not delivered after SLA)`,
    ref: `laundromat_plans:${x.id}`,
  }));
}

async function findStuckOpl(): Promise<Stuck[]> {
  // OPL valuations are intake-gated. Only Stripe-purchased rows are flagged
  // (admin/comp rows aren't customer-paid). Failed = always flag. Generating
  // past SLA after intake submission = flag.
  const r = rows<any>(
    await db.execute(sql`
      SELECT id, slug, email, plant_address AS address, status, tier,
        EXTRACT(EPOCH FROM (NOW() - COALESCE(intake_submitted_at, created_at))) / 60 AS age_min
      FROM opl_valuations
      WHERE COALESCE(purchase_source, '') = 'stripe'
        AND stripe_session_id IS NOT NULL
        AND (
          status = 'failed'
          OR (status = 'generating' AND intake_submitted_at IS NOT NULL
              AND intake_submitted_at < NOW() - INTERVAL '${sql.raw(String(SLA_MINUTES))} minutes')
        )
        AND created_at > NOW() - INTERVAL '14 days'
      ORDER BY created_at DESC LIMIT 50
    `),
  );
  return r.map((x) => ({
    product: `OPL Valuation (${x.tier})`,
    id: x.id,
    email: x.email,
    address: x.address,
    ageMinutes: Math.round(Number(x.age_min)),
    reason: `status=${x.status} (intake submitted, report not delivered)`,
    ref: `opl_valuations:${x.id}`,
  }));
}

async function findStuckSba(): Promise<Stuck[]> {
  // Paid SBA pack rows with no successful email_log delivery.
  const r = rows<any>(
    await db.execute(sql`
      SELECT p.id, p.email, p.address,
        EXTRACT(EPOCH FROM (NOW() - p.created_at)) / 60 AS age_min
      FROM sba_lender_pack_purchases p
      WHERE p.status = 'paid'
        AND p.email IS NOT NULL
        AND p.created_at < NOW() - INTERVAL '${sql.raw(String(SLA_MINUTES))} minutes'
        AND p.created_at > NOW() - INTERVAL '7 days'
        AND NOT EXISTS (
          SELECT 1 FROM email_log e
          WHERE e.to_address = p.email
            AND e.source = 'sba_lender_pack'
            AND e.status = 'sent'
            AND e.created_at >= p.created_at
        )
      ORDER BY p.created_at DESC LIMIT 50
    `),
  );
  return r.map((x) => ({
    product: "SBA Lender Pack",
    id: x.id,
    email: x.email,
    address: x.address,
    ageMinutes: Math.round(Number(x.age_min)),
    reason: "paid but no successful email_log entry",
    ref: `sba_lender_pack_purchases:${x.id}`,
  }));
}

async function findStuckAddon(): Promise<Stuck[]> {
  const r = rows<any>(
    await db.execute(sql`
      SELECT p.id, p.email, p.address, p.addon_type,
        EXTRACT(EPOCH FROM (NOW() - p.created_at)) / 60 AS age_min
      FROM cleanbi_addon_purchases p
      WHERE p.status = 'paid'
        AND p.email IS NOT NULL
        AND p.created_at < NOW() - INTERVAL '${sql.raw(String(SLA_MINUTES))} minutes'
        AND p.created_at > NOW() - INTERVAL '7 days'
        AND NOT EXISTS (
          SELECT 1 FROM email_log e
          WHERE e.to_address = p.email
            AND e.source = 'cleanbi_addon'
            AND e.status = 'sent'
            AND e.created_at >= p.created_at
        )
      ORDER BY p.created_at DESC LIMIT 50
    `),
  );
  return r.map((x) => ({
    product: `CLEANBI Add-on (${x.addon_type})`,
    id: x.id,
    email: x.email,
    address: x.address,
    ageMinutes: Math.round(Number(x.age_min)),
    reason: "paid but no successful email_log entry",
    ref: `cleanbi_addon_purchases:${x.id}`,
  }));
}

function escapeHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

function renderAlertHtml(items: Stuck[]): string {
  const rowsHtml = items
    .map(
      (s) => `
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-family:monospace;font-size:12px;">${escapeHtml(s.ref)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;">${escapeHtml(s.product)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;">${escapeHtml(s.email || "(no email)")}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;">${escapeHtml(s.address || "")}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;text-align:right;">${s.ageMinutes} min</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;color:#b91c1c;">${escapeHtml(s.reason)}</td>
        </tr>`,
    )
    .join("");

  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:880px;margin:0 auto;padding:24px;">
      <h1 style="font-size:20px;color:#0f172a;margin:0 0 8px;">Paid-but-not-delivered alert</h1>
      <p style="color:#475569;font-size:14px;margin:0 0 20px;">${items.length} customer order(s) cleared payment but the deliverable has not been confirmed delivered within ${SLA_MINUTES} minutes. Investigate and heal manually before the customer notices.</p>
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="padding:10px 12px;text-align:left;border-bottom:2px solid #cbd5e1;">Ref</th>
            <th style="padding:10px 12px;text-align:left;border-bottom:2px solid #cbd5e1;">Product</th>
            <th style="padding:10px 12px;text-align:left;border-bottom:2px solid #cbd5e1;">Email</th>
            <th style="padding:10px 12px;text-align:left;border-bottom:2px solid #cbd5e1;">Address</th>
            <th style="padding:10px 12px;text-align:right;border-bottom:2px solid #cbd5e1;">Age</th>
            <th style="padding:10px 12px;text-align:left;border-bottom:2px solid #cbd5e1;">Reason</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <p style="color:#64748b;font-size:12px;margin-top:20px;">Heal options: /admin → Stripe Heal · POST /api/admin/stripe-reconcile · resend the email manually from /admin → Email Log.</p>
    </div>`;
}

interface ScanSummary {
  ranAt: string;
  totalStuck: number;
  newSinceLastRun: number;
  alertSent: boolean;
  byProduct: Record<string, number>;
}

let lastSummary: ScanSummary | null = null;

export function getLastPaidNotDeliveredScan(): ScanSummary | null {
  return lastSummary;
}

export async function runPaidNotDeliveredScan(): Promise<ScanSummary> {
  const summary: ScanSummary = {
    ranAt: new Date().toISOString(),
    totalStuck: 0,
    newSinceLastRun: 0,
    alertSent: false,
    byProduct: {},
  };

  let all: Stuck[] = [];
  for (const fn of [findStuckMemos, findStuckPlans, findStuckOpl, findStuckSba, findStuckAddon]) {
    try {
      const found = await fn();
      all = all.concat(found);
    } catch (err: any) {
      console.error(`[paid-not-delivered] ${fn.name} failed:`, err?.message || err);
    }
  }

  // Silent-webhook detector. The May 2026 outage (webhook URL misconfigured
  // in Stripe Dashboard) went unnoticed for 7+ days because the existing
  // safety nets only catch DOWNSTREAM failures. This catches the UPSTREAM
  // failure: Stripe is healthy and we should be receiving events, but our
  // webhook handler hasn't recorded one in hours.
  //
  // Tuning (May 2026, post first false-positive page):
  //   - SILENT_THRESHOLD_HOURS raised 6h -> 48h. We're a low-volume platform;
  //     6h of webhook silence is normal on weekends and quiet stretches.
  //   - Sanity gate: never fire unless the webhook has ever received an
  //     event in the past 14 days. A truly fresh install or dev-cloned DB
  //     should not page about "webhook broken" - there's no baseline.
  //   - Correlation gate: if there are zero stuck downstream purchases AND
  //     silence is < 7d, suppress. Real outages produce stuck orders within
  //     a couple of days; if nothing is stuck, "no events" usually = "no
  //     traffic". Above 7d of silence we fire regardless as a backstop.
  try {
    const silentRows = rows<any>(
      await db.execute(sql`
        SELECT
          (SELECT MAX(processed_at) FROM stripe_webhook_events
            WHERE event_type NOT LIKE 'goodwill_%') AS last_event_at,
          (SELECT count(*)::int FROM stripe_webhook_events
            WHERE processed_at > NOW() - INTERVAL '24 hours'
              AND event_type NOT LIKE 'goodwill_%') AS events_24h,
          (SELECT count(*)::int FROM stripe_webhook_events
            WHERE processed_at > NOW() - INTERVAL '14 days'
              AND event_type NOT LIKE 'goodwill_%') AS events_14d
      `),
    );
    const lastAt = silentRows[0]?.last_event_at ? new Date(silentRows[0].last_event_at) : null;
    const events24h = Number(silentRows[0]?.events_24h ?? 0);
    const events14d = Number(silentRows[0]?.events_14d ?? 0);
    const SILENT_THRESHOLD_HOURS = 48;
    const HARD_BACKSTOP_HOURS = 24 * 7; // 7d -> fire regardless of stuck count
    const ageHours = lastAt ? (Date.now() - lastAt.getTime()) / 3600000 : Infinity;

    const baselineExists = events14d > 0; // sanity gate
    const stuckPurchaseCount = all.length; // anything added by the downstream scans
    const shouldFire =
      baselineExists &&
      events24h === 0 &&
      ageHours > SILENT_THRESHOLD_HOURS &&
      (stuckPurchaseCount > 0 || ageHours > HARD_BACKSTOP_HOURS);

    if (shouldFire) {
      const dayKey = `silent_webhook:${new Date().toISOString().slice(0, 10)}`;
      if (!alerted.has(dayKey)) {
        all.push({
          product: "Stripe Webhook",
          id: "silent",
          email: null,
          address: null,
          ageMinutes: Math.round(ageHours * 60),
          reason: lastAt
            ? `No Stripe webhook events received in ${Math.round(ageHours)}h (last: ${lastAt.toISOString()}). ${stuckPurchaseCount > 0 ? `${stuckPurchaseCount} downstream order(s) also stuck — likely a real outage. ` : ""}Webhook may be misconfigured or signing-secret mismatched. Check Stripe Dashboard → Webhooks.`
            : `No Stripe webhook events ever recorded. Endpoint or signing secret likely misconfigured.`,
          ref: dayKey,
        });
      }
    }
  } catch (err: any) {
    console.error(`[paid-not-delivered] silent-webhook check failed:`, err?.message || err);
  }

  summary.totalStuck = all.length;
  for (const s of all) {
    summary.byProduct[s.product] = (summary.byProduct[s.product] || 0) + 1;
  }

  // Only alert on rows we have not paged this process lifetime.
  const fresh = all.filter((s) => !alerted.has(s.ref));
  summary.newSinceLastRun = fresh.length;

  if (fresh.length > 0) {
    try {
      const r = await sendEmail({
        to: ADMIN_EMAIL,
        subject: `[WashBizHub] ${fresh.length} paid order(s) not delivered (${SLA_MINUTES}min SLA)`,
        html: renderAlertHtml(fresh),
        source: "ops_paid_not_delivered_alert",
      });
      if (r.success) {
        summary.alertSent = true;
        const now = Date.now();
        for (const s of fresh) alerted.set(s.ref, now);
        pruneAlerted();
        console.log(`[paid-not-delivered] alerted admin about ${fresh.length} stuck order(s)`);
      } else {
        console.error("[paid-not-delivered] alert email failed:", r.error);
      }
    } catch (err: any) {
      console.error("[paid-not-delivered] alert email threw:", err?.message || err);
    }
  } else if (summary.totalStuck > 0) {
    console.log(`[paid-not-delivered] ${summary.totalStuck} stuck (all already alerted this process)`);
  }

  lastSummary = summary;
  return summary;
}
