/**
 * Cart-abandonment recovery — public click endpoint + admin stats.
 *
 * Public:
 *   GET /api/checkout-recovery/:token
 *     → mints a fresh Stripe Checkout (the original session is dead)
 *     → 303 redirects to the new Checkout URL
 *     → on any error, sends the user to /pricing with a friendly notice
 *
 * Admin:
 *   GET /api/admin/cart-recovery-stats?days=30
 *     → totals + per-product breakdown for the email-ops dashboard
 */
import { Router, type Request, type Response } from "express";
import Stripe from "stripe";
import {
  buildFreshCheckoutSession,
  getRecoveryStats,
} from "../lib/cart-abandonment-recovery";
import { requireAdmin } from "../admin-routes";

const router = Router();

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2024-09-30.acacia" as any })
  : null;

router.get("/api/checkout-recovery/:token", async (req: Request, res: Response) => {
  const token = String(req.params.token || "").trim();
  // Tokens are 48-char hex (24 random bytes). Reject anything wildly off
  // before hitting Stripe / the DB.
  if (!/^[a-f0-9]{32,128}$/i.test(token)) {
    return res.redirect(303, "/pricing?recovery=invalid");
  }
  if (!stripe) {
    return res.redirect(303, "/pricing?recovery=unavailable");
  }
  try {
    const result = await buildFreshCheckoutSession(token, stripe);
    if (!result) {
      return res.redirect(303, "/pricing?recovery=expired");
    }
    return res.redirect(303, result.url);
  } catch (err: any) {
    console.error("[checkout-recovery] click handler failed:", err?.message || err);
    return res.redirect(303, "/pricing?recovery=error");
  }
});

router.get(
  "/api/admin/cart-recovery-stats",
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      const days = Math.max(1, Math.min(365, Number(req.query.days) || 30));
      const stats = await getRecoveryStats(days);
      res.json({ success: true, ...stats });
    } catch (err: any) {
      console.error("[admin/cart-recovery-stats] failed:", err?.message || err);
      res.status(500).json({ success: false, error: "stats query failed" });
    }
  },
);

export default router;
