/**
 * ANNUAL UPSELL ELIGIBILITY ENDPOINT (May 2026 monetization push)
 *
 * Detects monthly Pro/Business subscribers who have been billed for at least
 * 30 days and surfaces a contextual "switch to annual and save" banner. Reads
 * billing interval directly from Stripe (single source of truth) instead of
 * adding columns to the users table.
 *
 * GET /api/billing/annual-upsell-eligibility
 *   → { eligible: false }                                    // not eligible
 *   → { eligible: true, tierId, savingsDollars, yearlyMonthlyEquiv,
 *       monthlyPrice, daysOnMonthly }                        // eligible
 */
import { Router } from "express";
import Stripe from "stripe";
import { TIERS, type TierId } from "@shared/subscription-tiers";
import { storage } from "../storage";

const router = Router();

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2024-09-30.acacia" as any })
  : null;

router.get("/api/billing/annual-upsell-eligibility", async (req: any, res) => {
  try {
    const sessionUser = req.user || (req.session as any)?.user;
    if (!sessionUser || !sessionUser.id) {
      return res.json({ eligible: false, reason: "not_authenticated" });
    }
    if (!stripe) {
      return res.json({ eligible: false, reason: "stripe_not_configured" });
    }

    // Always read the latest user row from the DB — the session user can lag
    // (Stripe webhooks update the DB without re-issuing a session), so trusting
    // sessionUser.stripeSubscriptionId would miss every recently-upgraded user.
    const user = await storage.getUser(sessionUser.id);
    if (!user) {
      return res.json({ eligible: false, reason: "user_not_found" });
    }

    // Need a Stripe customer + subscription to check the interval.
    const stripeCustomerId: string | null = user.stripeCustomerId || null;
    const stripeSubscriptionId: string | null = user.stripeSubscriptionId || null;
    if (!stripeCustomerId || !stripeSubscriptionId) {
      return res.json({ eligible: false, reason: "no_subscription" });
    }

    // Only Pro and Business tiers have an annual SKU worth upselling.
    const tierId = String(user.subscriptionTier || "").toLowerCase() as TierId;
    if (tierId !== "pro" && tierId !== "business") {
      return res.json({ eligible: false, reason: "wrong_tier" });
    }

    let sub: Stripe.Subscription;
    try {
      sub = await stripe.subscriptions.retrieve(stripeSubscriptionId);
    } catch {
      return res.json({ eligible: false, reason: "stripe_lookup_failed" });
    }

    if (sub.status !== "active" && sub.status !== "trialing") {
      return res.json({ eligible: false, reason: "inactive_status" });
    }

    const interval = sub.items?.data?.[0]?.price?.recurring?.interval;
    if (interval !== "month") {
      return res.json({ eligible: false, reason: "already_annual" });
    }

    // Must be at least 30 days into a monthly subscription. We use the
    // start_date of the subscription (Unix seconds).
    const startSec = sub.start_date || sub.created;
    const ageDays = Math.floor((Date.now() / 1000 - startSec) / 86400);
    if (ageDays < 30) {
      return res.json({ eligible: false, reason: "too_new", daysOnMonthly: ageDays });
    }

    const tier = TIERS[tierId];
    const savingsDollars = tier.monthlyPrice * 12 - tier.yearlyPrice;

    return res.json({
      eligible: true,
      tierId,
      tierName: tier.name,
      monthlyPrice: tier.monthlyPrice,
      yearlyMonthlyEquiv: tier.yearlyMonthlyEquiv,
      yearlyPrice: tier.yearlyPrice,
      savingsDollars,
      daysOnMonthly: ageDays,
    });
  } catch (err: any) {
    console.error("[annual-upsell] eligibility error:", err?.message || err);
    return res.json({ eligible: false, reason: "error" });
  }
});

export default router;
