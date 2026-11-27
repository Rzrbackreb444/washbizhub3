// Stripe → DB drift detector (production cron).
//
// Third independent safety net behind the 15-min stripe-reconcile and 30-min
// paid-not-delivered alerter. Those two query the DB first (find pending rows,
// find paid rows missing delivery). This one queries STRIPE first: every
// successful charge in the last N hours must have a matching DB fulfillment
// row, OR be linked to a known user via stripeCustomerId. Catches the May
// 2026 class of bug where the webhook silently dropped a checkout and NO DB
// row existed for the other two scanners to find.
//
// Conservative on false positives: subscription renewals fall through to a
// stripeCustomerId check so legit recurring charges don't page the admin.
// Pages once per drift ref per process (in-memory dedupe with TTL prune).

import Stripe from "stripe";
import { eq } from "drizzle-orm";
import { db } from "../db";
import {
  reportPurchases,
  reportCreditPurchases,
  acquisitionMemos,
  sbaLenderPackPurchases,
  cleanbiAddonPurchases,
  oplValuations,
  users,
} from "@shared/schema";
import { sendEmail } from "../resend-client";

const ADMIN_EMAIL = process.env.ADMIN_ALERT_EMAIL || "info@washbizhub.com";
const DRIFT_LOOKBACK_HOURS = 24;

// In-process dedup so we don't page the same drift every run.
const alertedCharges = new Map<string, number>();
const ALERT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const ALERT_MAX = 1000;

function pruneAlerted(): void {
  const cutoff = Date.now() - ALERT_TTL_MS;
  for (const [k, t] of alertedCharges) if (t < cutoff) alertedCharges.delete(k);
  if (alertedCharges.size > ALERT_MAX) {
    const sorted = [...alertedCharges.entries()].sort((a, b) => a[1] - b[1]);
    for (let i = 0; i < sorted.length - ALERT_MAX; i++) alertedCharges.delete(sorted[i][0]);
  }
}

export interface DriftRow {
  chargeId: string;
  paymentIntentId: string | null;
  customerId: string | null;
  email: string | null;
  amountCents: number;
  createdAt: string;
}

export interface DriftSummary {
  ranAt: string;
  hoursScanned: number;
  successfulCharges: number;
  fulfilled: number;
  drifted: number;
  newDrifted: number;
  alertSent: boolean;
  drift: DriftRow[];
}

let lastSummary: DriftSummary | null = null;
export function getLastDriftSummary(): DriftSummary | null {
  return lastSummary;
}

async function chargeHasFulfillment(
  stripe: Stripe,
  charge: Stripe.Charge,
): Promise<{ ok: boolean; where?: string }> {
  const piId =
    typeof charge.payment_intent === "string"
      ? charge.payment_intent
      : charge.payment_intent?.id;
  if (!piId) {
    // Charges without a PaymentIntent in 2026 are almost certainly legacy
    // direct charges — out of scope. Treat as fulfilled to avoid false alerts.
    return { ok: true, where: "no_payment_intent" };
  }

  const [rp] = await db
    .select({ id: reportPurchases.id, status: reportPurchases.status })
    .from(reportPurchases)
    .where(eq(reportPurchases.stripePaymentIntentId, piId))
    .limit(1);
  if (rp && (rp.status === "completed" || rp.status === "paid")) {
    return { ok: true, where: "report_purchases" };
  }

  const [rcp] = await db
    .select({ id: reportCreditPurchases.id, status: reportCreditPurchases.status })
    .from(reportCreditPurchases)
    .where(eq(reportCreditPurchases.stripePaymentIntentId, piId))
    .limit(1);
  if (rcp && rcp.status === "completed") {
    return { ok: true, where: "report_credit_purchases" };
  }

  // acquisition_memos and opl_valuations only persist stripeSessionId, so
  // resolve session id from the PI (single API call, cheap) and cross-check.
  let sessionId: string | null = null;
  try {
    const sessions = await stripe.checkout.sessions.list({ payment_intent: piId, limit: 1 });
    sessionId = sessions.data[0]?.id || null;
  } catch {}

  if (sessionId) {
    try {
      const [memo] = await db
        .select({ id: acquisitionMemos.id })
        .from(acquisitionMemos)
        .where(eq((acquisitionMemos as any).stripeSessionId, sessionId))
        .limit(1);
      if (memo) return { ok: true, where: "acquisition_memos" };
    } catch {}
    try {
      const [opl] = await db
        .select({ id: oplValuations.id })
        .from(oplValuations)
        .where(eq((oplValuations as any).stripeSessionId, sessionId))
        .limit(1);
      if (opl) return { ok: true, where: "opl_valuations" };
    } catch {}
  }

  try {
    const [sba] = await db
      .select({ id: sbaLenderPackPurchases.id, status: sbaLenderPackPurchases.status })
      .from(sbaLenderPackPurchases)
      .where(eq(sbaLenderPackPurchases.stripePaymentIntentId, piId))
      .limit(1);
    if (sba && sba.status === "paid") return { ok: true, where: "sba_lender_pack_purchases" };
  } catch {}

  try {
    const [addon] = await db
      .select({ id: cleanbiAddonPurchases.id, status: cleanbiAddonPurchases.status })
      .from(cleanbiAddonPurchases)
      .where(eq(cleanbiAddonPurchases.stripePaymentIntentId, piId))
      .limit(1);
    if (addon && addon.status === "paid") return { ok: true, where: "cleanbi_addon_purchases" };
  } catch {}

  // Subscription invoice → users.stripeSubscriptionId. Stripe API 2024+ moved
  // invoice.subscription to invoice.parent.subscription_details.subscription.
  let invoiceId: string | null = (charge as any).invoice
    ? typeof (charge as any).invoice === "string"
      ? (charge as any).invoice
      : (charge as any).invoice?.id
    : null;
  if (!invoiceId && piId) {
    try {
      const pi = await stripe.paymentIntents.retrieve(piId);
      const piInvoice = (pi as any).invoice;
      if (piInvoice) invoiceId = typeof piInvoice === "string" ? piInvoice : piInvoice.id;
    } catch {}
  }
  if (invoiceId) {
    try {
      const inv = (await stripe.invoices.retrieve(invoiceId)) as any;
      const subRaw =
        inv.subscription ||
        inv.parent?.subscription_details?.subscription ||
        inv.parent?.subscription;
      const subId = subRaw ? (typeof subRaw === "string" ? subRaw : subRaw?.id) : null;
      if (subId) {
        const [u] = await db
          .select()
          .from(users)
          .where(eq((users as any).stripeSubscriptionId, subId))
          .limit(1);
        if (u) return { ok: true, where: `users.stripeSubscriptionId=${subId}` };
      }
    } catch {}
  }

  // Last-resort: stripeCustomerId match. Subscription renewals where invoice
  // didn't expose a sub still belong to a known user.
  const customerId =
    typeof charge.customer === "string" ? charge.customer : (charge.customer as any)?.id;
  if (customerId) {
    const [u] = await db
      .select()
      .from(users)
      .where(eq((users as any).stripeCustomerId, customerId))
      .limit(1);
    if (u) return { ok: true, where: `users.stripeCustomerId=${customerId}` };
  }

  // Final fallback: email match. Handles the duplicate-Stripe-customer pattern
  // (one human, two cus_xxx ids — common when someone signs up twice). If a
  // user exists with the same email AND already has a stripeCustomerId on
  // file (so we know it's a real paying user, not a passive signup), treat
  // historical charges as fulfilled to prevent infinite drift pages on
  // benign data-merge artifacts. Real drift (no user at all with that
  // email) still pages.
  const email = charge.billing_details?.email || charge.receipt_email || null;
  if (email) {
    const [u] = await db
      .select()
      .from(users)
      .where(eq((users as any).email, email.toLowerCase()))
      .limit(1);
    if (u && (u as any).stripeCustomerId) {
      // Log so silent matches stay visible even though we don't page.
      console.warn(
        `[stripe-drift] email-fallback matched charge=${charge.id} email=${email} ` +
          `userCustomer=${(u as any).stripeCustomerId} chargeCustomer=${customerId || "none"} — ` +
          `treating as fulfilled (likely duplicate Stripe customer for same human).`,
      );
      return { ok: true, where: `users.email=${email} (duplicate-customer fallback)` };
    }
  }

  return { ok: false };
}

function escapeHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

function renderDriftAlertHtml(rows: DriftRow[]): string {
  const tbody = rows
    .map(
      (r) => `
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-family:monospace;font-size:12px;">${escapeHtml(r.chargeId)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-family:monospace;font-size:12px;">${escapeHtml(r.paymentIntentId || "")}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;">${escapeHtml(r.email || "(no email)")}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;text-align:right;">$${(r.amountCents / 100).toFixed(2)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-family:monospace;font-size:11px;">${escapeHtml(r.customerId || "")}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-size:11px;">${escapeHtml(r.createdAt)}</td>
        </tr>`,
    )
    .join("");
  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:980px;margin:0 auto;padding:24px;">
      <h1 style="font-size:20px;color:#0f172a;margin:0 0 8px;">⚠ Stripe → DB drift detected</h1>
      <p style="color:#475569;font-size:14px;margin:0 0 16px;">${rows.length} successful Stripe charge(s) in the last ${DRIFT_LOOKBACK_HOURS}h have NO matching DB fulfillment row. Money cleared but our database has no record of who bought what.</p>
      <p style="color:#b91c1c;font-size:13px;margin:0 0 20px;">This is the highest-severity payment alert. Investigate immediately — the customer paid and may have nothing.</p>
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="padding:10px 12px;text-align:left;border-bottom:2px solid #cbd5e1;">Charge</th>
            <th style="padding:10px 12px;text-align:left;border-bottom:2px solid #cbd5e1;">PaymentIntent</th>
            <th style="padding:10px 12px;text-align:left;border-bottom:2px solid #cbd5e1;">Email</th>
            <th style="padding:10px 12px;text-align:right;border-bottom:2px solid #cbd5e1;">Amount</th>
            <th style="padding:10px 12px;text-align:left;border-bottom:2px solid #cbd5e1;">Customer</th>
            <th style="padding:10px 12px;text-align:left;border-bottom:2px solid #cbd5e1;">Created</th>
          </tr>
        </thead>
        <tbody>${tbody}</tbody>
      </table>
      <p style="color:#64748b;font-size:12px;margin-top:20px;">Heal: Stripe Dashboard → look up the session by PaymentIntent → /admin → Stripe Heal, or run <code>scripts/heal-may-2026-stuck-purchases.ts</code> as a template.</p>
    </div>`;
}

export async function runStripeDriftScan(
  options: { hours?: number; sendAlert?: boolean } = {},
): Promise<DriftSummary> {
  const hours = options.hours ?? DRIFT_LOOKBACK_HOURS;
  const sendAlert = options.sendAlert ?? true;
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) throw new Error("Stripe not configured");
  const stripe = new Stripe(stripeKey);

  // Settlement buffer: skip charges < 30min old. The webhook + redirect
  // fulfillment paths can legitimately take a few minutes to complete; without
  // a buffer the drift detector would page the admin for charges that are
  // about to fulfill normally.
  const SETTLEMENT_BUFFER_MS = 30 * 60 * 1000;
  const since = Math.floor((Date.now() - hours * 3600 * 1000) / 1000);
  const until = Math.floor((Date.now() - SETTLEMENT_BUFFER_MS) / 1000);
  const summary: DriftSummary = {
    ranAt: new Date().toISOString(),
    hoursScanned: hours,
    successfulCharges: 0,
    fulfilled: 0,
    drifted: 0,
    newDrifted: 0,
    alertSent: false,
    drift: [],
  };

  const charges: Stripe.Charge[] = [];
  let hasMore = true;
  let starting_after: string | undefined;
  while (hasMore) {
    const page = await stripe.charges.list({
      limit: 100,
      created: { gte: since, lte: until },
      ...(starting_after ? { starting_after } : {}),
    });
    charges.push(...page.data);
    hasMore = page.has_more;
    if (page.data.length) starting_after = page.data[page.data.length - 1].id;
  }
  const successful = charges.filter((c) => c.status === "succeeded" && !c.refunded);
  summary.successfulCharges = successful.length;

  for (const c of successful) {
    const r = await chargeHasFulfillment(stripe, c);
    if (r.ok) {
      summary.fulfilled++;
      continue;
    }
    summary.drifted++;
    summary.drift.push({
      chargeId: c.id,
      paymentIntentId: typeof c.payment_intent === "string" ? c.payment_intent : c.payment_intent?.id || null,
      customerId: typeof c.customer === "string" ? c.customer : (c.customer as any)?.id || null,
      email: c.billing_details?.email || c.receipt_email || null,
      amountCents: c.amount,
      createdAt: new Date(c.created * 1000).toISOString(),
    });
  }

  const fresh = summary.drift.filter((d) => !alertedCharges.has(d.chargeId));
  summary.newDrifted = fresh.length;

  if (sendAlert && fresh.length > 0) {
    try {
      const r = await sendEmail({
        to: ADMIN_EMAIL,
        subject: `[WashBizHub] ⚠ ${fresh.length} Stripe charge(s) with NO DB fulfillment (${hours}h scan)`,
        html: renderDriftAlertHtml(fresh),
        source: "ops_stripe_drift_alert",
      });
      if (r.success) {
        summary.alertSent = true;
        const now = Date.now();
        for (const d of fresh) alertedCharges.set(d.chargeId, now);
        pruneAlerted();
        console.log(`[stripe-drift] alerted admin about ${fresh.length} drifted charge(s)`);
      } else {
        console.error("[stripe-drift] alert email failed:", r.error);
      }
    } catch (err: any) {
      console.error("[stripe-drift] alert email threw:", err?.message || err);
    }
  } else if (summary.drifted > 0) {
    console.log(`[stripe-drift] ${summary.drifted} drifted (all already alerted this process)`);
  } else {
    console.log(`[stripe-drift] clean: ${summary.fulfilled}/${summary.successfulCharges} charges fulfilled in last ${hours}h`);
  }

  lastSummary = summary;
  return summary;
}
