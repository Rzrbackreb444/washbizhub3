// CLEANBI refund-spike alerter — post-launch safety net.
//
// After CLEANBI_PAID_GATE_MODE=on a data-source outage can trigger automatic
// refunds on every purchase without anyone noticing. This alerter runs hourly,
// counts refunds in the last window, and emails ADMIN_ALERT_EMAIL when either
// threshold is breached:
//
//   • absolute:   > REFUND_COUNT_THRESHOLD refunds in the last WINDOW_HOURS
//   • rate:       refund% of recent purchases > REFUND_RATE_THRESHOLD_PCT
//
// Follows the same pattern as paid-not-delivered-alerter.ts:
//   - In-process dedupe keyed by alert period so a single breach doesn't fire
//     every tick until the hour rolls over.
//   - Exported summary getter for the admin status endpoint.

import { db } from "../db";
import { sql } from "drizzle-orm";
import { sendEmail } from "../resend-client";

const ADMIN_EMAIL = process.env.ADMIN_ALERT_EMAIL || "info@washbizhub.com";

// ── Thresholds ─────────────────────────────────────────────────────────────
// Alert when EITHER condition is true within the look-back window.
const WINDOW_HOURS = 1;                  // look-back window for both count and rate
const REFUND_COUNT_THRESHOLD = 2;        // >2 refunds in WINDOW_HOURS
const REFUND_RATE_THRESHOLD_PCT = 20;    // >20 % of purchases in WINDOW_HOURS are refunded

// CLEANBI report_type values — must match the three product slugs used at
// checkout time in cleanbi-refund.ts / report-checkout route.
const CLEANBI_REPORT_TYPES = ["cleanbi", "cleanbi_location", "cleanbi_quick_look"] as const;

// ── In-process dedupe ──────────────────────────────────────────────────────
// Keyed by the UTC hour-bucket string ("2026-08-12T14") so one alert per
// breach window — not one per tick.
const alerted = new Map<string, number>(); // key -> firstAlertedMs
const ALERTED_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const ALERTED_MAX = 1000;

function pruneAlerted(): void {
  const cutoff = Date.now() - ALERTED_TTL_MS;
  Array.from(alerted.entries()).forEach(([k, t]) => {
    if (t < cutoff) alerted.delete(k);
  });
  if (alerted.size > ALERTED_MAX) {
    const sorted = Array.from(alerted.entries()).sort((a, b) => a[1] - b[1]);
    for (let i = 0; i < sorted.length - ALERTED_MAX; i++) alerted.delete(sorted[i][0]);
  }
}

function hourBucketKey(): string {
  return new Date().toISOString().slice(0, 13); // e.g. "2026-08-12T14"
}

// ── Helper ─────────────────────────────────────────────────────────────────
function rows<T = any>(result: any): T[] {
  return (result?.rows ?? result ?? []) as T[];
}

function escapeHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

// ── Summary type ───────────────────────────────────────────────────────────
export interface RefundSpikeSummary {
  ranAt: string;
  windowHours: number;
  refundCount: number;
  purchaseCount: number;
  refundRatePct: number;
  thresholdBreached: boolean;
  alertSent: boolean;
  deduped: boolean;
}

let lastSummary: RefundSpikeSummary | null = null;

export function getLastRefundSpikeScan(): RefundSpikeSummary | null {
  return lastSummary;
}

// ── Email renderer ─────────────────────────────────────────────────────────
interface SpikeData {
  windowHours: number;
  refundCount: number;
  purchaseCount: number;
  refundRatePct: number;
  recentRefunds: Array<{ id: number; email: string | null; offerId: string | null; reason: string | null; refundedAt: string | null }>;
  analyticsEventCount: number;
}

function renderSpikeAlertHtml(d: SpikeData): string {
  const rateLabel = d.purchaseCount > 0
    ? `${d.refundRatePct.toFixed(1)}% of ${d.purchaseCount} purchase(s)`
    : "N/A (no purchases in window)";

  const reasonsBreached: string[] = [];
  if (d.refundCount > REFUND_COUNT_THRESHOLD) {
    reasonsBreached.push(`${d.refundCount} refunds in the last ${d.windowHours}h (threshold: >${REFUND_COUNT_THRESHOLD})`);
  }
  if (d.refundRatePct > REFUND_RATE_THRESHOLD_PCT) {
    reasonsBreached.push(`${d.refundRatePct.toFixed(1)}% refund rate (threshold: >${REFUND_RATE_THRESHOLD_PCT}%)`);
  }

  const refundRows = d.recentRefunds
    .map(
      (r) => `
      <tr>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;font-family:monospace;font-size:12px;">#${escapeHtml(String(r.id))}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;">${escapeHtml(r.email || "(no email)")}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;">${escapeHtml(r.offerId || "—")}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;color:#b91c1c;">${escapeHtml(r.reason || "—")}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;font-size:12px;">${escapeHtml(r.refundedAt || "—")}</td>
      </tr>`,
    )
    .join("");

  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:800px;margin:0 auto;padding:24px;">
      <h1 style="font-size:20px;color:#b45309;margin:0 0 8px;">⚠️ CLEANBI refund spike detected</h1>
      <p style="color:#475569;font-size:14px;margin:0 0 16px;">
        In the last <strong>${d.windowHours}h</strong>: <strong>${d.refundCount} refund(s)</strong>
        — ${rateLabel}.
        ${d.analyticsEventCount > 0 ? `(${d.analyticsEventCount} matching analytics event(s) also logged.)` : ""}
      </p>
      <ul style="color:#b91c1c;font-size:14px;margin:0 0 20px;padding-left:20px;">
        ${reasonsBreached.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}
      </ul>
      ${refundRows
        ? `<table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#fef3c7;">
              <th style="padding:8px 10px;text-align:left;border-bottom:2px solid #d97706;">Purchase</th>
              <th style="padding:8px 10px;text-align:left;border-bottom:2px solid #d97706;">Email</th>
              <th style="padding:8px 10px;text-align:left;border-bottom:2px solid #d97706;">Offer</th>
              <th style="padding:8px 10px;text-align:left;border-bottom:2px solid #d97706;">Refund reason</th>
              <th style="padding:8px 10px;text-align:left;border-bottom:2px solid #d97706;">Refunded at</th>
            </tr>
          </thead>
          <tbody>${refundRows}</tbody>
        </table>`
        : "<p style='color:#64748b'>No individual refund rows found in the window.</p>"}
      <p style="color:#475569;font-size:13px;margin-top:20px;">
        A sudden spike usually means a data-source is down (ATTOM, Census, FFIEC) — every purchase auto-refunds when no data loads.
        Check the CLEANBI funnel dashboard refund column and server logs for repeated <code>CLEANBI_DATA_UNAVAILABLE</code> errors.
      </p>
    </div>`;
}

// ── Main scan ──────────────────────────────────────────────────────────────
export async function runRefundSpikeScan(): Promise<RefundSpikeSummary> {
  const summary: RefundSpikeSummary = {
    ranAt: new Date().toISOString(),
    windowHours: WINDOW_HOURS,
    refundCount: 0,
    purchaseCount: 0,
    refundRatePct: 0,
    thresholdBreached: false,
    alertSent: false,
    deduped: false,
  };

  // SQL literal for the CLEANBI type list.
  const typeList = CLEANBI_REPORT_TYPES.map((t) => `'${t}'`).join(", ");

  try {
    // 1a. Count refunds that occurred in the last WINDOW_HOURS.
    //     Use updated_at (the refund event time) so a purchase created earlier
    //     but just auto-refunded is captured. Filter to CLEANBI report types only.
    const refundCountRows = rows<any>(
      await db.execute(sql`
        SELECT COUNT(*)::int AS refund_count
        FROM report_purchases
        WHERE is_test = false
          AND report_type IN (${sql.raw(typeList)})
          AND status = 'refunded'
          AND updated_at > NOW() - INTERVAL '${sql.raw(String(WINDOW_HOURS))} hours'
      `),
    );
    const refundCount = Number(refundCountRows[0]?.refund_count ?? 0);

    // 1b. Denominator: CLEANBI purchases created in the same WINDOW_HOURS so the
    //     rate reflects the current window only (not diluted by prior-day volume).
    const purchaseCountRows = rows<any>(
      await db.execute(sql`
        SELECT COUNT(*)::int AS purchase_count
        FROM report_purchases
        WHERE is_test = false
          AND report_type IN (${sql.raw(typeList)})
          AND status IN ('paid','completed','refunded')
          AND created_at > NOW() - INTERVAL '${sql.raw(String(WINDOW_HOURS))} hours'
      `),
    );
    const purchaseCount = Number(purchaseCountRows[0]?.purchase_count ?? 0);
    const refundRatePct = purchaseCount > 0 ? (refundCount / purchaseCount) * 100 : 0;

    summary.refundCount = refundCount;
    summary.purchaseCount = purchaseCount;
    summary.refundRatePct = refundRatePct;

    // 2. Also count analytics events for corroboration (used in email body only).
    let analyticsEventCount = 0;
    try {
      const evtRows = rows<any>(
        await db.execute(sql`
          SELECT COUNT(*)::int AS cnt
          FROM analytics_events
          WHERE event = 'cleanbi_report_refund_issued'
            AND created_at > NOW() - INTERVAL '${sql.raw(String(WINDOW_HOURS))} hours'
        `),
      );
      analyticsEventCount = Number(evtRows[0]?.cnt ?? 0);
    } catch (evtErr: any) {
      console.warn("[cleanbi-refund-spike] analytics_events query failed (non-fatal):", evtErr?.message);
    }

    // 3. Threshold check.
    const breachedCount = refundCount > REFUND_COUNT_THRESHOLD;
    const breachedRate = refundRatePct > REFUND_RATE_THRESHOLD_PCT;
    const thresholdBreached = breachedCount || breachedRate;
    summary.thresholdBreached = thresholdBreached;

    if (!thresholdBreached) {
      console.log(
        `[cleanbi-refund-spike] ok — ${refundCount} refund(s)/${purchaseCount} purchase(s) in last ${WINDOW_HOURS}h (${refundRatePct.toFixed(1)}%)`,
      );
      lastSummary = summary;
      return summary;
    }

    // 4. Dedupe: one alert per UTC hour-bucket.
    const key = `refund_spike:${hourBucketKey()}`;
    if (alerted.has(key)) {
      console.log(`[cleanbi-refund-spike] threshold breached but already alerted this hour (${key})`);
      summary.deduped = true;
      lastSummary = summary;
      return summary;
    }

    // 5. Fetch the individual refund rows for the email body (up to 20).
    //    Scoped to CLEANBI types and uses updated_at consistent with the count above.
    let recentRefunds: SpikeData["recentRefunds"] = [];
    try {
      const rr = rows<any>(
        await db.execute(sql`
          SELECT id, email,
            (report_context->>'offerId') AS offer_id,
            (report_context->>'refundReason') AS reason,
            (report_context->>'refundedAt') AS refunded_at
          FROM report_purchases
          WHERE status = 'refunded'
            AND is_test = false
            AND report_type IN (${sql.raw(typeList)})
            AND updated_at > NOW() - INTERVAL '${sql.raw(String(WINDOW_HOURS))} hours'
          ORDER BY updated_at DESC
          LIMIT 20
        `),
      );
      recentRefunds = rr.map((r) => ({
        id: Number(r.id),
        email: r.email || null,
        offerId: r.offer_id || null,
        reason: r.reason || null,
        refundedAt: r.refunded_at || null,
      }));
    } catch (rrErr: any) {
      console.warn("[cleanbi-refund-spike] fetching refund details failed (non-fatal):", rrErr?.message);
    }

    // 6. Send alert.
    const reasons: string[] = [];
    if (breachedCount) reasons.push(`${refundCount} refunds (>${REFUND_COUNT_THRESHOLD}/hr threshold)`);
    if (breachedRate) reasons.push(`${refundRatePct.toFixed(1)}% refund rate (>${REFUND_RATE_THRESHOLD_PCT}% threshold)`);

    try {
      const r = await sendEmail({
        to: ADMIN_EMAIL,
        subject: `⚠️ CLEANBI refund spike: ${reasons.join(", ")} in last ${WINDOW_HOURS}h`,
        html: renderSpikeAlertHtml({
          windowHours: WINDOW_HOURS,
          refundCount,
          purchaseCount,
          refundRatePct,
          recentRefunds,
          analyticsEventCount,
        }),
        source: "cleanbi_refund_spike_alert",
      });
      if (r.success) {
        summary.alertSent = true;
        alerted.set(key, Date.now());
        pruneAlerted();
        console.log(`[cleanbi-refund-spike] alert sent — ${reasons.join(", ")}`);
      } else {
        console.error("[cleanbi-refund-spike] alert email failed:", r.error);
      }
    } catch (emailErr: any) {
      console.error("[cleanbi-refund-spike] alert email threw:", emailErr?.message || emailErr);
    }
  } catch (err: any) {
    console.error("[cleanbi-refund-spike] scan failed:", err?.message || err);
  }

  lastSummary = summary;
  return summary;
}
