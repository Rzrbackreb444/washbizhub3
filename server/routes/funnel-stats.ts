// Conversion funnel stats — admin-only. Reads existing tables (no new
// instrumentation needed yet) so we have a baseline funnel TODAY:
//
//   Visitors (GA4 — link out)
//   ↓
//   Free CLEANBI grades (usage_quotas: cleanbi_letter)
//   ↓
//   Lead-captured (leads + acquisition_memo_preview source)
//   ↓
//   Paywall-shown (paywall_events — if exists, else null)
//   ↓
//   Paid: $49 reports + $129 memos + Pro trials + Pro paid
//
// Returns 7d + 30d windows. Frontend renders sparkline + drop-off rates.

import type { Express, Request, Response } from "express";
import { db } from "../db";
import { sql } from "drizzle-orm";
import { requireAdmin } from "../services/unified-auth";
import { getCleanbiPaidGateMode } from "../lib/cleanbi-gate";
import { buildContentSecurityPolicy } from "../security-middleware";
import { CLEANBI_OFFERS } from "@shared/cleanbi-offers";

function rows<T = any>(r: any): T[] {
  return (r?.rows ?? r ?? []) as T[];
}

async function safeCount(query: any): Promise<number> {
  try {
    const r = rows<any>(await db.execute(query));
    return Number(r[0]?.n ?? 0);
  } catch {
    return 0;
  }
}

async function getWindow(days: number) {
  // Parameterized interval — safer than `sql.raw` even for constants.
  const cutoff = sql`NOW() - make_interval(days => ${days})`;

  const freeGrades = await safeCount(sql`
    SELECT COALESCE(SUM(count), 0)::int AS n FROM usage_quotas
    WHERE feature IN ('cleanbi_letter','sitescore','hood_report')
      AND updated_at > ${cutoff}
  `);

  // Source of truth for lead captures is the live `leads` table — same
  // source the homepage-analytics conversion FILTER uses (Task #20/#24).
  // The legacy `lead_captures` table never existed in this DB; pointing
  // both reports at `leads` keeps numbers consistent.
  const leadCaptured = await safeCount(sql`
    SELECT count(*)::int AS n FROM leads WHERE created_at > ${cutoff}
  `);

  const memoPreviewLeads = await safeCount(sql`
    SELECT count(*)::int AS n FROM leads
    WHERE created_at > ${cutoff} AND source = 'acquisition_memo_preview'
  `);

  const reportsPaid = await safeCount(sql`
    SELECT count(*)::int AS n FROM report_purchases
    WHERE status IN ('paid', 'completed') AND created_at > ${cutoff}
  `);

  const cleanbiOffers = rows<any>(await db.execute(sql`
    SELECT
      CASE
        WHEN report_context->>'offerId' IS NOT NULL THEN report_context->>'offerId'
        WHEN report_type = 'cleanbi' THEN 'cleanbi_full_report'
        WHEN report_type = 'cleanbi_quick_look' THEN 'cleanbi_quick_look'
        ELSE report_type
      END AS offer_id,
      count(*)::int AS purchases,
      COALESCE(SUM(amount), 0)::int AS revenue_cents
    FROM report_purchases
    WHERE status IN ('paid', 'completed')
      AND created_at > ${cutoff}
      AND report_type IN ('cleanbi', 'cleanbi_location', 'cleanbi_quick_look')
    GROUP BY 1
    ORDER BY purchases DESC
  `).catch(() => ({ rows: [] }) as any));

  const memosGenerated = await safeCount(sql`
    SELECT count(*)::int AS n FROM acquisition_memos
    WHERE status = 'ready' AND (is_showcase IS NULL OR is_showcase = false)
      AND created_at > ${cutoff}
  `);

  const proTrialsStarted = await safeCount(sql`
    SELECT count(*)::int AS n FROM users
    WHERE subscription_status = 'trialing'
      AND trial_ends_at > NOW()
      AND COALESCE(subscription_updated_at, created_at) > ${cutoff}
  `);

  const proPaid = await safeCount(sql`
    SELECT count(*)::int AS n FROM users
    WHERE subscription_tier IN ('pro','business','enterprise')
      AND subscription_status = 'active'
      AND COALESCE(subscription_updated_at, created_at) > ${cutoff}
  `);

  // Revenue from report purchases + addons (cents)
  const reportRev = await safeCount(sql`
    SELECT COALESCE(SUM(amount), 0)::int AS n FROM report_purchases
    WHERE status IN ('paid', 'completed') AND created_at > ${cutoff}
  `);

  return {
    days,
    freeGrades,
    leadCaptured,
    memoPreviewLeads,
    reportsPaid,
    memosGenerated,
    proTrialsStarted,
    proPaid,
    revenueCents: reportRev,
    cleanbiOffers,
    // Conversion ratios — gracefully handle div by zero
    leadCaptureRate: freeGrades > 0 ? Math.round((leadCaptured / freeGrades) * 1000) / 10 : 0,
    paywallToPaidRate: leadCaptured > 0 ? Math.round((reportsPaid / leadCaptured) * 1000) / 10 : 0,
    trialToPaidRate: proTrialsStarted > 0 ? Math.round((proPaid / proTrialsStarted) * 1000) / 10 : 0,
  };
}

/**
 * Live event funnel — last 7 days of analytics_events.
 *
 * Reads the new fire-and-forget event stream so admin sees the full
 * checkout funnel for each instrumented product (memo / sba / buyer-bundle
 * / subscriptions): clicked → session_created → completed, plus the
 * checkout→paid conversion rate.
 */
/**
 * Per-product checkout funnel for the last N days.
 *
 * IMPORTANT: `clicked` and `sessions` come from `analytics_events` (the
 * drop-off signal — that's where this data lives). But `completed` is
 * read from the Stripe-authoritative purchase tables (`report_purchases`,
 * `sba_lender_pack_purchases`) keyed by `status='paid'`, so the dashboard
 * matches the Stripe dashboard within ±1 over a 30d window. We never
 * trust the `purchase_completed` analytics event for the paid count.
 */
async function getEventFunnel(days: number) {
  // Parameterized interval (no string interpolation into raw SQL).
  const interval = sql`make_interval(days => ${days})`;

  const eventsP = db.execute(sql`
    SELECT event,
           COALESCE(meta->>'product', 'unknown') AS product,
           count(*)::int AS n
    FROM analytics_events
    WHERE created_at > NOW() - ${interval}
      AND event IN ('checkout_clicked','checkout_session_created')
    GROUP BY 1, 2
  `).catch(() => ({ rows: [] }) as any);

  // Stripe-authoritative paid counts, bucketed to the same product keys
  // the analytics_events `meta.product` field uses.
  const reportsP = db.execute(sql`
    SELECT
    CASE
      WHEN report_context->>'offerId' IS NOT NULL THEN report_context->>'offerId'
      WHEN report_type = 'cleanbi' THEN 'cleanbi_full_report'
      WHEN report_type = 'cleanbi_quick_look' THEN 'cleanbi_quick_look'
      ELSE report_type
    END AS product,
    count(*)::int AS n
    FROM report_purchases
    WHERE status IN ('paid', 'completed')
      AND created_at > NOW() - ${interval}
    GROUP BY 1
  `).catch(() => ({ rows: [] }) as any);

  const sbaP = db.execute(sql`
    SELECT 'sba_lender_pack' AS product, count(*)::int AS n
    FROM sba_lender_pack_purchases
    WHERE status = 'paid'
      AND created_at > NOW() - ${interval}
  `).catch(() => ({ rows: [] }) as any);

  // Buyer Bundle: a single Stripe checkout produces one row in
  // `report_purchases` AND one in `sba_lender_pack_purchases` (sharing
  // `stripe_checkout_session_id`). Count it from the report_purchases side
  // only — `report_context->>'bundle' = 'true'` — and subtract it from
  // any plain memo bucket so we don't double-count.
  const bundleP = db.execute(sql`
    SELECT count(*)::int AS n FROM report_purchases
    WHERE status = 'paid'
      AND created_at > NOW() - ${interval}
      AND report_context->>'bundle' = 'true'
  `).catch(() => ({ rows: [] }) as any);

  const [eventsRes, reportsRes, sbaRes, bundleRes] = await Promise.all([
    eventsP, reportsP, sbaP, bundleP,
  ]);

  const byProduct: Record<string, { clicked: number; sessions: number; completed: number }> = {};
  const ensure = (p: string) => {
    if (!byProduct[p]) byProduct[p] = { clicked: 0, sessions: 0, completed: 0 };
    return byProduct[p];
  };

  // Drop-off signal — analytics_events
  for (const row of rows<any>(eventsRes)) {
    const p = row.product || "unknown";
    const bucket = ensure(p);
    if (row.event === "checkout_clicked") bucket.clicked = row.n;
    else if (row.event === "checkout_session_created") bucket.sessions = row.n;
  }

  // Stripe-authoritative completed counts
  for (const row of rows<any>(reportsRes)) {
    const p = row.product || "unknown";
    ensure(p).completed = row.n;
  }
  const sbaRow = rows<any>(sbaRes)[0];
  if (sbaRow?.n) ensure("sba_lender_pack").completed = sbaRow.n;

  const bundleN = Number(rows<any>(bundleRes)[0]?.n ?? 0);
  if (bundleN > 0) {
    ensure("buyer_bundle").completed = bundleN;
    // A bundle checkout writes BOTH a `report_purchases` row (memo) AND a
    // `sba_lender_pack_purchases` row sharing the same Stripe session, so
    // it's currently been counted three times (memo + sba + bundle). Back
    // it out of both halves so the bundle is counted exactly once.
    for (const key of ["acquisition_memo", "sba_lender_pack"]) {
      if (byProduct[key]) {
        byProduct[key].completed = Math.max(0, byProduct[key].completed - bundleN);
      }
    }
  }

  return Object.entries(byProduct).map(([product, counts]) => ({
    product,
    ...counts,
    sessionToPaidRate: counts.sessions > 0
      ? Math.round((counts.completed / counts.sessions) * 1000) / 10
      : 0,
  })).sort((a, b) => b.completed - a.completed);
}

/**
 * CLEANBI paid-gate funnel — validation → paywall → checkout → unlock →
 * completed purchase → automatic refund, keyed by canonical offer and by
 * gate mode (off / shadow / on) so shadow traffic can be compared with
 * paid traffic. Reads `analytics_events` (events carry only fingerprints,
 * never email/address) plus Stripe-authoritative purchase/refund counts
 * from `report_purchases`.
 */
async function getCleanbiGateFunnel(days: number) {
  const interval = sql`make_interval(days => ${days})`;

  const eventsP = db.execute(sql`
    SELECT event,
           COALESCE(meta->>'offerId', 'unknown') AS offer_id,
           COALESCE(meta->>'gateMode', 'unknown') AS gate_mode,
           count(*)::int AS n
    FROM analytics_events
    WHERE created_at > NOW() - ${interval}
      AND event IN (
        'cleanbi_address_validated',
        'cleanbi_paywall_viewed',
        'cleanbi_report_checkout_started',
        'cleanbi_report_unlocked',
        'cleanbi_report_refund_issued'
      )
    GROUP BY 1, 2, 3
  `).catch(() => ({ rows: [] }) as any);

  // Stripe-authoritative completed purchases + refunds, keyed by canonical offer.
  const purchasesP = db.execute(sql`
    SELECT
      CASE
        WHEN report_context->>'offerId' IS NOT NULL THEN report_context->>'offerId'
        WHEN report_type = 'cleanbi' THEN 'cleanbi_full_report'
        WHEN report_type = 'cleanbi_quick_look' THEN 'cleanbi_quick_look'
        ELSE report_type
      END AS offer_id,
      count(*) FILTER (WHERE status IN ('paid', 'completed'))::int AS purchased,
      count(*) FILTER (WHERE status = 'refunded' OR report_context->>'refundStatus' = 'succeeded')::int AS refunded,
      COALESCE(SUM(amount) FILTER (WHERE status IN ('paid', 'completed')), 0)::int AS revenue_cents
    FROM report_purchases
    WHERE created_at > NOW() - ${interval}
      AND report_type IN ('cleanbi', 'cleanbi_location', 'cleanbi_quick_look')
    GROUP BY 1
  `).catch(() => ({ rows: [] }) as any);

  // Same Stripe-authoritative counts split by the gate mode PERSISTED at
  // checkout time (report_context->>'gateMode'), so shadow-mode purchases
  // and paid-mode purchases are compared by what the buyer experienced,
  // not by whatever the env flag is at query time.
  const purchasesByModeP = db.execute(sql`
    SELECT
      COALESCE(report_context->>'gateMode', 'unknown') AS gate_mode,
      count(*) FILTER (WHERE status IN ('paid', 'completed'))::int AS purchased,
      count(*) FILTER (WHERE status = 'refunded' OR report_context->>'refundStatus' = 'succeeded')::int AS refunded,
      COALESCE(SUM(amount) FILTER (WHERE status IN ('paid', 'completed')), 0)::int AS revenue_cents
    FROM report_purchases
    WHERE created_at > NOW() - ${interval}
      AND report_type IN ('cleanbi', 'cleanbi_location', 'cleanbi_quick_look')
    GROUP BY 1
  `).catch(() => ({ rows: [] }) as any);

  const [eventsRes, purchasesRes, purchasesByModeRes] = await Promise.all([eventsP, purchasesP, purchasesByModeP]);

  type FunnelCounts = {
    validated: number; paywallViewed: number; checkoutStarted: number;
    unlocked: number; purchased: number; refunded: number; revenueCents: number;
  };
  const empty = (): FunnelCounts => ({
    validated: 0, paywallViewed: 0, checkoutStarted: 0,
    unlocked: 0, purchased: 0, refunded: 0, revenueCents: 0,
  });
  const byOffer: Record<string, FunnelCounts> = {};
  const byGateMode: Record<string, FunnelCounts> = {};
  const ensure = (map: Record<string, FunnelCounts>, key: string) =>
    (map[key] ??= empty());

  const EVENT_FIELD: Record<string, keyof FunnelCounts> = {
    cleanbi_address_validated: "validated",
    cleanbi_paywall_viewed: "paywallViewed",
    cleanbi_report_checkout_started: "checkoutStarted",
    cleanbi_report_unlocked: "unlocked",
    cleanbi_report_refund_issued: "refunded",
  };

  for (const row of rows<any>(eventsRes)) {
    const field = EVENT_FIELD[row.event];
    if (!field) continue;
    // Validation/paywall events happen before an offer is chosen — count
    // them per gate mode always, per offer only when an offer is known.
    ensure(byGateMode, row.gate_mode)[field] += Number(row.n);
    if (row.offer_id !== "unknown" || field === "checkoutStarted" || field === "unlocked") {
      ensure(byOffer, row.offer_id)[field] += Number(row.n);
    }
  }

  // Overwrite purchased/refunded with Stripe-authoritative counts per offer
  // (events remain the drop-off signal; the purchase table is the truth).
  for (const row of rows<any>(purchasesRes)) {
    const bucket = ensure(byOffer, row.offer_id || "unknown");
    bucket.purchased = Number(row.purchased);
    bucket.refunded = Number(row.refunded);
    bucket.revenueCents = Number(row.revenue_cents);
  }
  for (const row of rows<any>(purchasesByModeRes)) {
    const bucket = ensure(byGateMode, row.gate_mode || "unknown");
    bucket.purchased = Number(row.purchased);
    bucket.refunded = Number(row.refunded);
    bucket.revenueCents = Number(row.revenue_cents);
  }

  const toList = (map: Record<string, FunnelCounts>, key: "offerId" | "gateMode") =>
    Object.entries(map)
      .map(([k, counts]) => ({ [key]: k, ...counts }))
      .sort((a: any, b: any) => (b.purchased - a.purchased) || (b.validated - a.validated));

  return {
    days,
    byOffer: toList(byOffer, "offerId"),
    byGateMode: toList(byGateMode, "gateMode"),
  };
}

export function registerFunnelStatsRoutes(app: Express) {
  app.get("/api/admin/funnel-stats", requireAdmin, async (_req: Request, res: Response) => {
    try {
      // Spec requires 30/90d; keep 7d for short-term ops visibility.
      const [d7, d30, d90, events7d, events30d, events90d, cleanbi7d, cleanbi30d, cleanbi90d] = await Promise.all([
        getWindow(7),
        getWindow(30),
        getWindow(90),
        getEventFunnel(7),
        getEventFunnel(30),
        getEventFunnel(90),
        getCleanbiGateFunnel(7),
        getCleanbiGateFunnel(30),
        getCleanbiGateFunnel(90),
      ]);
      res.json({
        d7, d30, d90,
        events7d, events30d, events90d,
        cleanbi7d, cleanbi30d, cleanbi90d,
        cleanbiGateMode: getCleanbiPaidGateMode(),
        generatedAt: new Date().toISOString(),
      });
    } catch (err: any) {
      console.error("[funnel-stats] error:", err?.message);
      res.status(500).json({ error: "Funnel stats failed" });
    }
  });

  /**
   * CLEANBI production launch checklist — automated pass/fail checks the
   * admin reviews BEFORE flipping CLEANBI_PAID_GATE_MODE to "on" in
   * production: CSP Stripe directives, Stripe keys/webhook metadata
   * prerequisites, refund alert delivery, and canonical offer pricing.
   */
  app.get("/api/admin/cleanbi-launch-checklist", requireAdmin, async (_req: Request, res: Response) => {
    try {
      const checks: Array<{ id: string; label: string; pass: boolean; detail: string }> = [];
      const add = (id: string, label: string, pass: boolean, detail: string) =>
        checks.push({ id, label, pass, detail });

      // 1. Gate mode
      const gateMode = getCleanbiPaidGateMode();
      add(
        "gate_mode",
        "Paid gate mode",
        true,
        `Currently "${gateMode}". Set CLEANBI_PAID_GATE_MODE=on in production to launch (defaults off).`,
      );

      // 2. CSP — Stripe directives in the exact policy we ship
      const csp = buildContentSecurityPolicy();
      const directive = (name: string) =>
        csp.split(";").map((s) => s.trim()).find((s) => s.startsWith(`${name} `)) || "";
      add("csp_script", "CSP allows Stripe.js",
        directive("script-src").includes("https://js.stripe.com"),
        "script-src must include https://js.stripe.com");
      add("csp_connect", "CSP allows Stripe API",
        directive("connect-src").includes("https://api.stripe.com"),
        "connect-src must include https://api.stripe.com");
      add("csp_frame", "CSP allows Stripe frames",
        directive("frame-src").includes("https://js.stripe.com") &&
          directive("frame-src").includes("https://hooks.stripe.com"),
        "frame-src must include https://js.stripe.com and https://hooks.stripe.com");

      // 3. Stripe configuration — keys + webhook secret (metadata is built
      // by buildStripeMetadata on every checkout; these are the runtime
      // prerequisites for it to reach the webhook and be recorded).
      const stripeKey = process.env.STRIPE_SECRET_KEY || "";
      const isProd = process.env.NODE_ENV === "production";
      add("stripe_key", "Stripe secret key set",
        stripeKey.startsWith("sk_"),
        stripeKey ? `Key present (${stripeKey.startsWith("sk_live") ? "LIVE" : "test"} mode)` : "STRIPE_SECRET_KEY missing");
      add("stripe_live", "Stripe key mode matches environment",
        !isProd || stripeKey.startsWith("sk_live"),
        isProd ? "Production must use an sk_live key" : "Non-production may use a test key");
      add("stripe_webhook", "Stripe webhook secret set",
        Boolean(process.env.STRIPE_WEBHOOK_SECRET),
        "STRIPE_WEBHOOK_SECRET is required for purchase completion + refund metadata to be recorded");

      // 4. Refund alerts — automatic-refund buyer email + admin alert path
      add("refund_email", "Refund email sender configured",
        Boolean(process.env.RESEND_API_KEY || process.env.REPLIT_CONNECTORS_HOSTNAME || process.env.SENDGRID_API_KEY),
        "Automatic refunds email the buyer; an email provider key must be set");
      const emailDeliveryConfigured = Boolean(
        process.env.RESEND_API_KEY || process.env.REPLIT_CONNECTORS_HOSTNAME || process.env.SENDGRID_API_KEY,
      );
      add("refund_admin_alert", "Refund admin alert deliverable",
        emailDeliveryConfigured,
        emailDeliveryConfigured
          ? `Auto-refund ops alerts go to ${process.env.ADMIN_ALERT_EMAIL || "info@washbizhub.com (default)"}`
          : "No email provider configured — auto-refund admin alerts cannot be delivered");

      // 5. Offer pricing — canonical catalog sanity: active paid offers
      // must have a positive price and a matching price label.
      const badOffers = Object.values(CLEANBI_OFFERS)
        .filter((o) => o.active && o.fulfillmentMode !== "sample" && o.fulfillmentMode !== "subscription")
        .filter((o) =>
          o.priceInCents <= 0 ||
          !o.priceLabel.includes(String(Math.round(o.priceInCents / 100))));
      add("offer_pricing", "Canonical offer pricing consistent",
        badOffers.length === 0,
        badOffers.length === 0
          ? "All active paid offers have positive prices with matching labels"
          : `Mismatched offers: ${badOffers.map((o) => `${o.id} (${o.priceLabel} vs ${o.priceInCents}¢)`).join(", ")}`);

      res.json({
        gateMode,
        environment: process.env.NODE_ENV || "development",
        allPassed: checks.every((c) => c.pass),
        checks,
        generatedAt: new Date().toISOString(),
      });
    } catch (err: any) {
      console.error("[cleanbi-launch-checklist] error:", err?.message);
      res.status(500).json({ error: "Launch checklist failed" });
    }
  });
}
