/**
 * CLEANBI Public API — checkout + post-purchase provisioning.
 *
 * Endpoints (mounted under /api/cleanbi-api):
 *   GET  /pricing                 — public tier + credit-pack catalog
 *   GET  /my-plan                 — auth: current tenant + API keys + balance
 *   POST /checkout                — auth: start Stripe checkout for tier or pack
 *
 * Provisioning is webhook-driven. server/index.ts dispatches on
 *   metadata.type === 'cleanbi_api_subscription' → handleCleanbiApiSubscription()
 *   metadata.type === 'cleanbi_api_credits'      → handleCleanbiApiCreditPack()
 *
 * On first purchase we auto-create a whiteLabelTenant for the user, mint a
 * default API key with cleanbi:* permissions, and email it. On subsequent
 * purchases the existing tenant is reused (one tenant per user for the
 * CLEANBI API product line — separate from any white-label reseller tenant).
 */

import { Router, type Request, type Response } from "express";
import Stripe from "stripe";
import crypto from "crypto";
import { db } from "./db";
import {
  users,
  whiteLabelTenants,
  whiteLabelApiKeys,
} from "@shared/schema";
import { eq } from "drizzle-orm";
import { requireAuth } from "./services/unified-auth";
import {
  CLEANBI_API_MONTHLY_TIERS,
  CLEANBI_API_CREDIT_PACKS,
  getMonthlyTier,
  getCreditPack,
  type CleanbiApiMonthlyTierId,
  type CleanbiApiCreditPackId,
} from "@shared/cleanbi-api-tiers";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2024-06-20" as any,
});

export const cleanbiApiRouter = Router();

// ---------- public pricing catalog ----------
cleanbiApiRouter.get("/pricing", (_req: Request, res: Response) => {
  res.json({
    monthlyTiers: Object.values(CLEANBI_API_MONTHLY_TIERS).map((t) => ({
      id: t.id,
      label: t.label,
      priceMonthly: t.priceMonthly,
      priceYearly: t.priceYearly,
      monthlyCallAllowance: t.monthlyCallAllowance,
      dailyLimit: t.dailyLimit,
      description: t.description,
      monthlyPriceConfigured: !!process.env[t.stripePriceMonthlyEnvKey],
      yearlyPriceConfigured: !!process.env[t.stripePriceYearlyEnvKey],
    })),
    creditPacks: Object.values(CLEANBI_API_CREDIT_PACKS).map((p) => ({
      id: p.id,
      label: p.label,
      price: p.price,
      credits: p.credits,
      pricePerCredit: +(p.price / p.credits).toFixed(2),
      description: p.description,
      priceConfigured: !!process.env[p.stripePriceEnvKey],
    })),
  });
});

// ---------- caller's current API plan ----------
cleanbiApiRouter.get("/my-plan", requireAuth, async (req: Request, res: Response) => {
  const userId = (req.user as any).id;
  const tenant = await getCleanbiApiTenantForUser(userId);
  if (!tenant) {
    return res.json({ tenant: null, apiKeys: [] });
  }
  const keys = await db
    .select({
      id: whiteLabelApiKeys.id,
      name: whiteLabelApiKeys.name,
      keyPrefix: whiteLabelApiKeys.keyPrefix,
      status: whiteLabelApiKeys.status,
      requestsToday: whiteLabelApiKeys.requestsToday,
      requestsThisMonth: whiteLabelApiKeys.requestsThisMonth,
      createdAt: whiteLabelApiKeys.createdAt,
    })
    .from(whiteLabelApiKeys)
    .where(eq(whiteLabelApiKeys.tenantId, tenant.id));
  res.json({
    tenant: {
      id: tenant.id,
      tier: tenant.tier,
      subscriptionStatus: tenant.subscriptionStatus,
      creditBalance: tenant.creditBalance,
      dailyLimit: tenant.dailyLimit,
      monthlyLimit: tenant.monthlyLimit,
      requestsToday: tenant.requestsToday,
      requestsThisMonth: tenant.requestsThisMonth,
    },
    apiKeys: keys,
  });
});

// ---------- checkout ----------
cleanbiApiRouter.post("/checkout", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = (req.user as any).id;
    const { productType, productId, billingCycle } = req.body as {
      productType: "subscription" | "credit_pack";
      productId: string;
      billingCycle?: "monthly" | "yearly";
    };

    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user?.email) return res.status(400).json({ error: "User email required" });

    const successBase = `${getOrigin(req)}/developer-portal?api_purchase=success`;
    const cancelUrl = `${getOrigin(req)}/developer-portal?api_purchase=cancel`;

    if (productType === "subscription") {
      const tier = getMonthlyTier(productId);
      if (!tier) return res.status(400).json({ error: "Unknown tier" });
      const cycle = billingCycle === "yearly" ? "yearly" : "monthly";
      const priceEnvKey =
        cycle === "yearly" ? tier.stripePriceYearlyEnvKey : tier.stripePriceMonthlyEnvKey;
      const priceId = process.env[priceEnvKey];
      if (!priceId) {
        return res.status(503).json({
          error: "Pricing not yet configured",
          detail: `Run scripts/create-cleanbi-api-products-2026.ts --apply and set ${priceEnvKey}`,
        });
      }
      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        customer_email: user.email,
        line_items: [{ price: priceId, quantity: 1 }],
        success_url: `${successBase}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: cancelUrl,
        metadata: {
          type: "cleanbi_api_subscription",
          userId,
          tierId: tier.id,
          billingCycle: cycle,
        },
        subscription_data: {
          metadata: {
            type: "cleanbi_api_subscription",
            userId,
            tierId: tier.id,
          },
        },
      });
      return res.json({ url: session.url });
    }

    if (productType === "credit_pack") {
      const pack = getCreditPack(productId);
      if (!pack) return res.status(400).json({ error: "Unknown credit pack" });
      const priceId = process.env[pack.stripePriceEnvKey];
      if (!priceId) {
        return res.status(503).json({
          error: "Credit pack not yet configured",
          detail: `Run scripts/create-cleanbi-api-products-2026.ts --apply and set ${pack.stripePriceEnvKey}`,
        });
      }
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        customer_email: user.email,
        line_items: [{ price: priceId, quantity: 1 }],
        success_url: `${successBase}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: cancelUrl,
        metadata: {
          type: "cleanbi_api_credits",
          userId,
          packId: pack.id,
          credits: String(pack.credits),
        },
      });
      return res.json({ url: session.url });
    }

    res.status(400).json({ error: "productType must be 'subscription' or 'credit_pack'" });
  } catch (e: any) {
    console.error("[cleanbi-api/checkout]", e);
    res.status(500).json({ error: e.message || "Checkout failed" });
  }
});

// ============================================================
// Webhook handlers — invoked from server/index.ts
// ============================================================

/**
 * Provision a CLEANBI API subscription. Called from
 * checkout.session.completed when metadata.type === 'cleanbi_api_subscription'.
 *
 * Idempotent: if this user already has a CLEANBI-API tenant we update it in
 * place rather than creating a duplicate.
 */
export async function handleCleanbiApiSubscription(session: Stripe.Checkout.Session) {
  const userId = session.metadata?.userId;
  const tierId = session.metadata?.tierId as CleanbiApiMonthlyTierId | undefined;
  if (!userId || !tierId) {
    console.warn("[cleanbi-api] subscription session missing userId/tierId", session.id);
    return;
  }
  const tier = getMonthlyTier(tierId);
  if (!tier) {
    console.warn("[cleanbi-api] unknown tierId", tierId);
    return;
  }

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return;

  let tenant = await getCleanbiApiTenantForUser(userId);
  const stripeSubId =
    typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
  const stripeCustomerId =
    typeof session.customer === "string" ? session.customer : session.customer?.id;

  if (!tenant) {
    // First-time CLEANBI API buyer → create dedicated tenant.
    const [created] = await db
      .insert(whiteLabelTenants)
      .values({
        ownerUserId: userId,
        businessName: user.companyName || `${user.firstName || user.email} — CLEANBI API`,
        businessEmail: user.email!,
        tier: `cleanbi_api_${tier.id}`,
        stripeCustomerId,
        stripeSubscriptionId: stripeSubId,
        subscriptionStatus: "active",
        monthlyCredits: tier.monthlyCallAllowance,
        creditBalance: 0, // subscription mode uses dailyLimit/monthlyLimit, not creditBalance
        dailyLimit: tier.dailyLimit,
        monthlyLimit: tier.monthlyLimit,
        rateLimit: tier.rateLimit,
        hmacSecret: crypto.randomBytes(32).toString("hex"),
        apiKeyPrefix: "cleanbi_live_",
        status: "active",
      })
      .returning();
    tenant = created;
    const { rawKey } = await mintDefaultCleanbiKey(tenant.id);
    if (user.email) {
      const { sendCleanbiApiKeyReadyEmail } = await import("./email/cleanbi-api-key-ready");
      await sendCleanbiApiKeyReadyEmail({
        to: user.email,
        apiKey: rawKey,
        planLabel: `CLEANBI API ${tier.id.charAt(0).toUpperCase() + tier.id.slice(1)}`,
      });
    }
    console.log(`[cleanbi-api] provisioned tenant ${tenant.id} for user ${userId} (${tier.id})`);
  } else {
    await db
      .update(whiteLabelTenants)
      .set({
        tier: `cleanbi_api_${tier.id}`,
        stripeCustomerId: stripeCustomerId ?? tenant.stripeCustomerId,
        stripeSubscriptionId: stripeSubId ?? tenant.stripeSubscriptionId,
        subscriptionStatus: "active",
        monthlyCredits: tier.monthlyCallAllowance,
        dailyLimit: tier.dailyLimit,
        monthlyLimit: tier.monthlyLimit,
        rateLimit: tier.rateLimit,
        status: "active",
        updatedAt: new Date(),
      })
      .where(eq(whiteLabelTenants.id, tenant.id));
    console.log(`[cleanbi-api] upgraded tenant ${tenant.id} to ${tier.id}`);
  }
}

/**
 * Top up a CLEANBI API credit pack. Called from checkout.session.completed
 * when metadata.type === 'cleanbi_api_credits'. Auto-creates a free tenant
 * for the user if they don't have one yet.
 */
export async function handleCleanbiApiCreditPack(session: Stripe.Checkout.Session) {
  const userId = session.metadata?.userId;
  const packId = session.metadata?.packId as CleanbiApiCreditPackId | undefined;
  const credits = Number(session.metadata?.credits || 0);
  if (!userId || !packId || !credits) {
    console.warn("[cleanbi-api] credit session missing userId/packId/credits", session.id);
    return;
  }

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return;

  let tenant = await getCleanbiApiTenantForUser(userId);
  if (!tenant) {
    const [created] = await db
      .insert(whiteLabelTenants)
      .values({
        ownerUserId: userId,
        businessName: user.companyName || `${user.firstName || user.email} — CLEANBI API`,
        businessEmail: user.email!,
        tier: "cleanbi_api_payg",
        subscriptionStatus: "active",
        monthlyCredits: 0,
        creditBalance: credits,
        dailyLimit: 999_999, // disabled; PAYG enforces via creditBalance
        monthlyLimit: 999_999,
        rateLimit: 30,
        hmacSecret: crypto.randomBytes(32).toString("hex"),
        apiKeyPrefix: "cleanbi_live_",
        status: "active",
      })
      .returning();
    tenant = created;
    const { rawKey } = await mintDefaultCleanbiKey(tenant.id);
    if (user.email) {
      const { sendCleanbiApiKeyReadyEmail } = await import("./email/cleanbi-api-key-ready");
      await sendCleanbiApiKeyReadyEmail({
        to: user.email,
        apiKey: rawKey,
        planLabel: "CLEANBI API Credits",
        isCreditPack: true,
        credits,
      });
    }
    console.log(`[cleanbi-api] provisioned PAYG tenant ${tenant.id} with ${credits} credits`);
  } else {
    await db
      .update(whiteLabelTenants)
      .set({
        creditBalance: (tenant.creditBalance ?? 0) + credits,
        status: "active",
        updatedAt: new Date(),
      })
      .where(eq(whiteLabelTenants.id, tenant.id));
    console.log(`[cleanbi-api] topped up tenant ${tenant.id} by ${credits} credits`);
  }
}

// ============================================================
// Helpers
// ============================================================

async function getCleanbiApiTenantForUser(userId: string) {
  // We tag CLEANBI API tenants with a `tier` value that starts with
  // `cleanbi_api_` so they don't collide with the existing white-label
  // reseller tenants (which use 'starter'|'professional'|'enterprise').
  const rows = await db
    .select()
    .from(whiteLabelTenants)
    .where(eq(whiteLabelTenants.ownerUserId, userId));
  return rows.find((t) => (t.tier || "").startsWith("cleanbi_api_")) || null;
}

async function mintDefaultCleanbiKey(tenantId: string): Promise<{ rawKey: string }> {
  const raw = crypto.randomBytes(32).toString("hex");
  const fullKey = `cleanbi_live_${raw}`;
  const hash = crypto.createHash("sha256").update(fullKey).digest("hex");
  await db.insert(whiteLabelApiKeys).values({
    tenantId,
    name: "Default CLEANBI API Key",
    keyHash: hash,
    keyPrefix: fullKey.slice(0, 20),
    permissions: [
      "cleanbi:score",
      "cleanbi:analyze",
      "cleanbi:competitors",
      "cleanbi:demographics",
    ],
    status: "active",
  });
  // NOTE: raw key is only available at creation. For now we log a notice;
  // surfacing it to the user is a follow-up (email + one-time reveal page).
  console.log(`[cleanbi-api] minted default key for tenant ${tenantId} (prefix ${fullKey.slice(0, 20)}…)`);
  return { rawKey: fullKey };
}

function getOrigin(req: Request): string {
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  return `${proto}://${host}`;
}
