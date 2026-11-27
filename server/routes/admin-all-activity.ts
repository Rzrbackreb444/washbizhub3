import { Router, type Request, type Response } from "express";
import { db } from "../db";
import { sql } from "drizzle-orm";
import { requireAdmin } from "../services/unified-auth";

const router = Router();

type ActivityType =
  | "cleanbi_run"
  | "memo"
  | "report_purchase"
  | "credit_purchase"
  | "addon_purchase"
  | "sba_purchase"
  | "user_signup"
  | "lead"
  | "service_guy"
  | "subscription";

interface ActivityEvent {
  id: string;
  type: ActivityType;
  timestamp: string;
  status?: string | null;
  amountUsd?: number | null;
  email?: string | null;
  userId?: string | null;
  label: string;
  detail?: string | null;
  meta?: Record<string, any>;
}

function rows<T = any>(r: any): T[] {
  return (r?.rows ?? r ?? []) as T[];
}

/**
 * GET /api/admin/all-activity
 *
 * Returns a unified, time-sorted feed of every meaningful event across the
 * platform: CLEANBI runs, memo generations, all purchase attempts (any
 * status), user signups, leads, Service Guy lookups, and subscription
 * activations.
 *
 * Query params:
 *   limit (default 100, max 500)
 *   hours (default 168 = 7d, max 720 = 30d)
 *   type  (optional — comma-separated filter by ActivityType)
 */
/**
 * GET /api/admin/acquisition-memo-funnel
 *
 * Top-down counts at every step of the $129 Acquisition Memo funnel — the only
 * way to see where prospects are leaking. Defaults to last 30 days.
 *
 * Steps tracked (in order):
 *   1. preview_email_capture — email captures from the free Executive Verdict
 *      lever (newsletter_subscribers WHERE source LIKE 'acquisition_memo_%')
 *   2. checkout_started     — Stripe checkout sessions created (report_purchases
 *      WHERE report_type='acquisition_memo' regardless of status)
 *   3. checkout_completed   — successfully paid (status='completed')
 *   4. memo_generated       — actually delivered (acquisition_memos WHERE
 *      status='ready' AND is_showcase != true)
 *   5. memo_failed          — generation broke after payment (so we can spot
 *      systemic generator outages — these are paying customers who never got
 *      their deliverable and need a manual hand-off)
 *
 * Returns conversion rates between adjacent steps so the leak is obvious.
 */
router.get("/admin/acquisition-memo-funnel", requireAdmin, async (req: Request, res: Response) => {
  try {
    const days = Math.min(Math.max(parseInt(String(req.query.days ?? "30"), 10) || 30, 1), 365);
    const sinceIso = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

    const [previewLeads, checkoutsAll, checkoutsPaid, memosReady, memosFailed, recentPurchases] = await Promise.all([
      // Read from email_subscribers — the canonical lead store written by
      // storage.createEmailSubscriber. newsletter_subscribers receives a
      // mirror row only via enrollLeadInDrip (for the drip processor), so
      // it's NOT the right table for top-of-funnel volume counts.
      db.execute(sql`
        SELECT COUNT(*)::int AS c
        FROM email_subscribers
        WHERE source LIKE 'acquisition_memo_%'
          AND subscribed_at >= ${sinceIso}::timestamptz
      `).then(rows),
      db.execute(sql`
        SELECT COUNT(*)::int AS c
        FROM report_purchases
        WHERE report_type = 'acquisition_memo'
          AND created_at >= ${sinceIso}::timestamptz
      `).then(rows),
      db.execute(sql`
        SELECT COUNT(*)::int AS c, COALESCE(SUM(amount_paid_cents), 0)::int AS revenue
        FROM report_purchases
        WHERE report_type = 'acquisition_memo'
          AND status = 'completed'
          AND created_at >= ${sinceIso}::timestamptz
      `).then(rows),
      // Filter delivery counts to purchase_source='stripe' so Pro and showcase
      // memos don't pollute the PAID-funnel delivery rate. The funnel below
      // measures stripe checkout → stripe-fulfilled memo, end to end.
      db.execute(sql`
        SELECT COUNT(*)::int AS c
        FROM acquisition_memos
        WHERE status = 'ready'
          AND purchase_source = 'stripe'
          AND (is_showcase IS NULL OR is_showcase != true)
          AND created_at >= ${sinceIso}::timestamptz
      `).then(rows),
      db.execute(sql`
        SELECT COUNT(*)::int AS c
        FROM acquisition_memos
        WHERE status = 'failed'
          AND purchase_source = 'stripe'
          AND created_at >= ${sinceIso}::timestamptz
      `).then(rows),
      db.execute(sql`
        SELECT id, status, address, email, created_at, amount_paid_cents
        FROM report_purchases
        WHERE report_type = 'acquisition_memo'
          AND created_at >= ${sinceIso}::timestamptz
        ORDER BY created_at DESC
        LIMIT 25
      `).then(rows),
    ]);

    const previewLeadsN = Number((previewLeads as any[])[0]?.c ?? 0);
    const checkoutsAllN = Number((checkoutsAll as any[])[0]?.c ?? 0);
    const checkoutsPaidN = Number((checkoutsPaid as any[])[0]?.c ?? 0);
    const memosReadyN = Number((memosReady as any[])[0]?.c ?? 0);
    const memosFailedN = Number((memosFailed as any[])[0]?.c ?? 0);
    const revenueCents = Number((checkoutsPaid as any[])[0]?.revenue ?? 0);

    const rate = (numerator: number, denominator: number) =>
      denominator === 0 ? null : Math.round((numerator / denominator) * 1000) / 10; // one decimal

    return res.json({
      windowDays: days,
      steps: {
        preview_email_capture: previewLeadsN,
        checkout_started: checkoutsAllN,
        checkout_completed: checkoutsPaidN,
        memo_generated: memosReadyN,
        memo_failed: memosFailedN,
      },
      conversionRates: {
        // % of preview leads who started checkout
        previewToCheckout: rate(checkoutsAllN, previewLeadsN),
        // % of started checkouts that paid
        checkoutToPaid: rate(checkoutsPaidN, checkoutsAllN),
        // % of paid orders that successfully delivered
        paidToDelivered: rate(memosReadyN, checkoutsPaidN),
      },
      revenue: {
        completedUsd: revenueCents / 100,
        avgOrderUsd: checkoutsPaidN === 0 ? 0 : Math.round(revenueCents / checkoutsPaidN) / 100,
      },
      recentOrders: (recentPurchases as any[]).map((r) => ({
        id: r.id,
        status: r.status,
        address: r.address,
        email: r.email,
        amountUsd: r.amount_paid_cents == null ? null : Number(r.amount_paid_cents) / 100,
        createdAt: r.created_at,
      })),
    });
  } catch (err: any) {
    console.error("[admin-funnel] error:", err?.message || err);
    return res.status(500).json({ error: "funnel_query_failed", message: err?.message });
  }
});

router.get("/admin/all-activity", requireAdmin, async (req: Request, res: Response) => {
  try {
    const limit = Math.min(parseInt(String(req.query.limit ?? "100"), 10) || 100, 500);
    const hours = Math.min(parseInt(String(req.query.hours ?? "168"), 10) || 168, 720);
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);
    const typeFilter = String(req.query.type ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const [
      cleanbi,
      memos,
      reports,
      credits,
      addons,
      sba,
      signups,
      leads,
      serviceGuy,
      subs,
    ] = await Promise.all([
      db.execute(sql`
        SELECT id, user_id, address_scored, report_type, ip_hash, metadata, created_at
        FROM cleanbi_usage
        WHERE created_at > ${since}
        ORDER BY created_at DESC LIMIT ${limit}
      `),
      db.execute(sql`
        SELECT id, slug, user_id, email, address, status, score, grade,
               purchase_source, is_showcase, created_at
        FROM acquisition_memos
        WHERE created_at > ${since}
        ORDER BY created_at DESC LIMIT ${limit}
      `),
      db.execute(sql`
        SELECT id, user_id, email, report_type, amount_cents, status, created_at
        FROM report_purchases
        WHERE created_at > ${since}
        ORDER BY created_at DESC LIMIT ${limit}
      `),
      db.execute(sql`
        SELECT id, user_id, email, pack_type, credits_added, amount_cents, status, created_at
        FROM report_credit_purchases
        WHERE created_at > ${since}
        ORDER BY created_at DESC LIMIT ${limit}
      `),
      db.execute(sql`
        SELECT id, user_id, email, address, addon_type, amount_cents, status, created_at
        FROM cleanbi_addon_purchases
        WHERE created_at > ${since}
        ORDER BY created_at DESC LIMIT ${limit}
      `),
      db.execute(sql`
        SELECT id, user_id, email, address, amount_cents, status, created_at
        FROM sba_lender_pack_purchases
        WHERE created_at > ${since}
        ORDER BY created_at DESC LIMIT ${limit}
      `),
      db.execute(sql`
        SELECT id, email, first_name, last_name, subscription_tier, is_admin, google_id, created_at
        FROM users
        WHERE created_at > ${since}
        ORDER BY created_at DESC LIMIT ${limit}
      `),
      db.execute(sql`
        SELECT id, email, name, source, persona, lead_score, created_at
        FROM leads
        WHERE created_at > ${since}
        ORDER BY created_at DESC LIMIT ${limit}
      `),
      db.execute(sql`
        SELECT id, user_id, session_id, lookup_count, last_lookup_at, updated_at
        FROM service_guy_usage
        WHERE COALESCE(last_lookup_at, updated_at) > ${since}
        ORDER BY COALESCE(last_lookup_at, updated_at) DESC LIMIT ${limit}
      `),
      db.execute(sql`
        SELECT id, customer_id, plan_name, monthly_price, status, created_at
        FROM subscriptions
        WHERE created_at > ${since}
        ORDER BY created_at DESC LIMIT ${limit}
      `),
    ]);

    const events: ActivityEvent[] = [];

    for (const r of rows<any>(cleanbi)) {
      events.push({
        id: `cb-${r.id}`,
        type: "cleanbi_run",
        timestamp: r.created_at,
        userId: r.user_id ?? null,
        label: r.user_id ? "CLEANBI run (user)" : "CLEANBI run (anon)",
        detail: r.address_scored ?? null,
        meta: {
          reportType: r.report_type,
          ipHashShort: typeof r.ip_hash === "string" ? r.ip_hash.slice(0, 8) : null,
        },
      });
    }

    for (const r of rows<any>(memos)) {
      events.push({
        id: `memo-${r.id}`,
        type: "memo",
        timestamp: r.created_at,
        status: r.status,
        userId: r.user_id ?? null,
        email: r.email ?? null,
        label: r.is_showcase
          ? "Memo (showcase)"
          : r.purchase_source === "pro"
          ? "Memo (Pro-included)"
          : r.purchase_source === "stripe"
          ? "Memo ($129 paid)"
          : "Memo generated",
        detail: r.address ?? null,
        meta: { slug: r.slug, score: r.score, grade: r.grade, source: r.purchase_source },
      });
    }

    for (const r of rows<any>(reports)) {
      events.push({
        id: `rp-${r.id}`,
        type: "report_purchase",
        timestamp: r.created_at,
        status: r.status,
        userId: r.user_id ?? null,
        email: r.email ?? null,
        amountUsd: r.amount_cents ? Number(r.amount_cents) / 100 : null,
        label: `Report purchase (${r.report_type ?? "unknown"})`,
        detail: r.status === "completed" ? null : `status: ${r.status}`,
      });
    }

    for (const r of rows<any>(credits)) {
      events.push({
        id: `cp-${r.id}`,
        type: "credit_purchase",
        timestamp: r.created_at,
        status: r.status,
        userId: r.user_id ?? null,
        email: r.email ?? null,
        amountUsd: r.amount_cents ? Number(r.amount_cents) / 100 : null,
        label: `Credit pack (${r.pack_type ?? "?"}, +${r.credits_added ?? "?"} credits)`,
        detail: r.status === "completed" ? null : `status: ${r.status}`,
      });
    }

    for (const r of rows<any>(addons)) {
      events.push({
        id: `ap-${r.id}`,
        type: "addon_purchase",
        timestamp: r.created_at,
        status: r.status,
        userId: r.user_id ?? null,
        email: r.email ?? null,
        amountUsd: r.amount_cents ? Number(r.amount_cents) / 100 : null,
        label: `CLEANBI add-on (${r.addon_type ?? "?"})`,
        detail: r.address ?? (r.status === "completed" ? null : `status: ${r.status}`),
      });
    }

    for (const r of rows<any>(sba)) {
      events.push({
        id: `sba-${r.id}`,
        type: "sba_purchase",
        timestamp: r.created_at,
        status: r.status,
        userId: r.user_id ?? null,
        email: r.email ?? null,
        amountUsd: r.amount_cents ? Number(r.amount_cents) / 100 : null,
        label: "SBA Lender Pack",
        detail: r.address ?? (r.status === "completed" ? null : `status: ${r.status}`),
      });
    }

    for (const r of rows<any>(signups)) {
      const name = [r.first_name, r.last_name].filter(Boolean).join(" ").trim();
      events.push({
        id: `usr-${r.id}`,
        type: "user_signup",
        timestamp: r.created_at,
        userId: r.id,
        email: r.email ?? null,
        label: r.is_admin
          ? "Admin signup"
          : r.google_id
          ? "User signup (Google)"
          : "User signup (email/OTP)",
        detail: name || null,
        meta: { tier: r.subscription_tier },
      });
    }

    for (const r of rows<any>(leads)) {
      events.push({
        id: `lead-${r.id}`,
        type: "lead",
        timestamp: r.created_at,
        email: r.email ?? null,
        label: `Lead captured (${r.source ?? "unknown"})`,
        detail: r.name ?? null,
        meta: { persona: r.persona, score: r.lead_score },
      });
    }

    for (const r of rows<any>(serviceGuy)) {
      const ts = r.last_lookup_at ?? r.updated_at;
      events.push({
        id: `sg-${r.id}`,
        type: "service_guy",
        timestamp: ts,
        userId: r.user_id ?? null,
        label: r.user_id ? "Service Guy lookup (user)" : "Service Guy lookup (anon)",
        detail: `${r.lookup_count ?? 0} lookups in window`,
      });
    }

    for (const r of rows<any>(subs)) {
      events.push({
        id: `sub-${r.id}`,
        type: "subscription",
        timestamp: r.created_at,
        status: r.status,
        amountUsd: r.monthly_price ? Number(r.monthly_price) : null,
        label: `Subscription (${r.plan_name ?? "?"})`,
        detail: r.status,
      });
    }

    const filtered = typeFilter.length
      ? events.filter((e) => typeFilter.includes(e.type))
      : events;

    filtered.sort((a, b) => {
      const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0;
      const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0;
      return tb - ta;
    });

    const sliced = filtered.slice(0, limit);

    const totals = sliced.reduce(
      (acc, e) => {
        acc.byType[e.type] = (acc.byType[e.type] ?? 0) + 1;
        if (typeof e.amountUsd === "number") {
          if (e.status === "completed") acc.revenueCompletedUsd += e.amountUsd;
          else if (e.status === "pending") acc.revenuePendingUsd += e.amountUsd;
        }
        return acc;
      },
      {
        byType: {} as Record<string, number>,
        revenueCompletedUsd: 0,
        revenuePendingUsd: 0,
        total: sliced.length,
        windowHours: hours,
      },
    );

    res.json({ totals, events: sliced });
  } catch (err: any) {
    console.error("[Admin] all-activity error:", err);
    res.status(500).json({ error: "Failed to fetch activity feed" });
  }
});

/**
 * POST /api/admin/stripe-reconcile
 *
 * Find every purchase row stuck `pending` for >1 hour and ask Stripe what
 * actually happened. If Stripe says it was paid, run the matching
 * fulfillment helper (which is idempotent and will also send the receipt
 * email + flip the row to `paid`). If Stripe says expired/canceled, mark
 * the row `expired` so it stops cluttering reports.
 *
 * Covers: SBA Lender Pack + CLEANBI Add-ons (the two flows that lacked a
 * webhook safety net before this hardening pass). Report purchases and
 * credit purchases already have webhook fulfillment, so they self-heal.
 */
router.post("/admin/stripe-reconcile", requireAdmin, async (req: Request, res: Response) => {
  // Defense-in-depth CSRF mitigation: require the request Origin (or Referer)
  // to match the host that's actually serving us. The session cookie is
  // SameSite=Lax which already blocks most cross-site POSTs, but admin
  // endpoints in this codebase rely on cookie auth alone — this header
  // check makes a malicious form-submit from an attacker page hard-fail
  // even if a future SameSite regression slips through.
  const origin = (req.headers.origin as string | undefined) || (req.headers.referer as string | undefined) || "";
  const host = (req.headers.host as string | undefined) || "";
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return res.status(403).json({ error: "Cross-origin POST blocked" });
      }
    } catch {
      return res.status(403).json({ error: "Invalid origin header" });
    }
  }
  try {
    // Shared logic — same function the 15-min cron calls (server/index.ts).
    const { runStripeReconcile } = await import("../lib/stripe-reconcile");
    const summary = await runStripeReconcile();
    res.json(summary);
  } catch (err: any) {
    console.error("[Admin] stripe-reconcile error:", err);
    res.status(500).json({ error: err?.message || "Reconcile failed" });
  }
});

/**
 * POST /api/admin/paid-not-delivered/scan
 * GET  /api/admin/paid-not-delivered/last
 *
 * Manually trigger / inspect the paid-but-not-delivered alerter. The 30-min
 * cron in server/index.ts runs this automatically, but admins can force a
 * scan from the dashboard if they suspect a stuck order.
 */
router.post("/admin/paid-not-delivered/scan", requireAdmin, async (req: Request, res: Response) => {
  const origin = (req.headers.origin as string | undefined) || (req.headers.referer as string | undefined) || "";
  const host = (req.headers.host as string | undefined) || "";
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return res.status(403).json({ error: "Cross-origin POST blocked" });
      }
    } catch {
      return res.status(403).json({ error: "Invalid origin header" });
    }
  }
  try {
    const { runPaidNotDeliveredScan } = await import("../lib/paid-not-delivered-alerter");
    const summary = await runPaidNotDeliveredScan();
    res.json(summary);
  } catch (err: any) {
    console.error("[Admin] paid-not-delivered scan error:", err);
    res.status(500).json({ error: err?.message || "Scan failed" });
  }
});

router.get("/admin/paid-not-delivered/last", requireAdmin, async (_req: Request, res: Response) => {
  const { getLastPaidNotDeliveredScan } = await import("../lib/paid-not-delivered-alerter");
  res.json(getLastPaidNotDeliveredScan() || { ranAt: null, totalStuck: 0, newSinceLastRun: 0, alertSent: false, byProduct: {} });
});

/**
 * GET /api/admin/refund-spike/last
 *
 * Returns the result of the most recent CLEANBI refund-spike scan so ops can
 * confirm the alerter is running and inspect the last findings without digging
 * through server logs. Mirrors the paid-not-delivered/last pattern.
 */
router.get("/admin/refund-spike/last", requireAdmin, async (_req: Request, res: Response) => {
  const { getLastRefundSpikeScan } = await import("../lib/cleanbi-refund-spike-alerter");
  res.json(getLastRefundSpikeScan() || {
    ranAt: null,
    refundCount: 0,
    purchaseCount: 0,
    refundRatePct: 0,
    thresholdBreached: false,
    alertSent: false,
  });
});

/**
 * POST /api/admin/subscription-drift/scan
 * GET  /api/admin/subscription-drift/last
 *
 * Force a Stripe-vs-DB subscription tier drift scan. Catches the May 2026
 * Nat-class bug where a sub.updated webhook drops and a paying customer
 * stays on the free tier. Daily cron runs in server/index.ts; admins can
 * trigger from the dashboard if they suspect drift.
 */
router.post("/admin/subscription-drift/scan", requireAdmin, async (req: Request, res: Response) => {
  const origin = (req.headers.origin as string | undefined) || (req.headers.referer as string | undefined) || "";
  const host = (req.headers.host as string | undefined) || "";
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return res.status(403).json({ error: "Cross-origin POST blocked" });
      }
    } catch {
      return res.status(403).json({ error: "Invalid origin header" });
    }
  }
  try {
    const { runSubscriptionDriftScan } = await import("../lib/subscription-drift-cron");
    const summary = await runSubscriptionDriftScan({ sendAlert: req.body?.sendAlert !== false });
    res.json(summary);
  } catch (err: any) {
    console.error("[Admin] subscription-drift scan error:", err);
    res.status(500).json({ error: err?.message || "Scan failed" });
  }
});

router.get("/admin/subscription-drift/last", requireAdmin, async (_req: Request, res: Response) => {
  const { getLastSubscriptionDriftScan } = await import("../lib/subscription-drift-cron");
  res.json(getLastSubscriptionDriftScan() || { ranAt: null, usersScanned: 0, drifted: 0, newDrifted: 0, healed: 0, alertSent: false, drift: [] });
});

/**
 * POST /api/admin/subscription-reconcile/:customerId
 *
 * Force a single-user reconcile: pull the live Stripe state for the given
 * customer and write it through updateUserSubscriptionState(). Use when a
 * user reports their trial state is wrong, or when you spot drift in the
 * dashboard and want to heal one row instantly instead of waiting for the
 * 24h cron. customerId is a Stripe customer id (cus_...).
 */
router.post("/admin/subscription-reconcile/:customerId", requireAdmin, async (req: Request, res: Response) => {
  const origin = (req.headers.origin as string | undefined) || (req.headers.referer as string | undefined) || "";
  const host = (req.headers.host as string | undefined) || "";
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return res.status(403).json({ error: "Cross-origin POST blocked" });
      }
    } catch {
      return res.status(403).json({ error: "Invalid origin header" });
    }
  }
  const customerId = String(req.params.customerId || "").trim();
  if (!/^cus_[A-Za-z0-9]+$/.test(customerId)) {
    return res.status(400).json({ error: "Invalid Stripe customer id (must be cus_...)" });
  }
  try {
    const { reconcileUserSubscriptionFromStripe } = await import("../lib/update-subscription-state");
    const result = await reconcileUserSubscriptionFromStripe(customerId);
    if (!result || result.rowsAffected === 0) {
      return res.status(404).json({ error: "No user matched that Stripe customer id", customerId });
    }
    res.json({
      ok: true,
      customerId,
      tier: result.tier,
      status: result.status,
      trialEnd: result.trialEnd ? result.trialEnd.toISOString() : null,
      stripeSubscriptionId: result.stripeSubscriptionId,
      rowsAffected: result.rowsAffected,
    });
  } catch (err: any) {
    console.error("[Admin] subscription-reconcile error:", err);
    res.status(500).json({ error: err?.message || "Reconcile failed" });
  }
});

export default router;
