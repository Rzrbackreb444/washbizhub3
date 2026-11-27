/**
 * Self-serve Stripe checkout for SiteScore API plans.
 *
 *   POST /api/v1/sitescore/checkout — public, returns a Stripe Checkout URL.
 *
 * On `checkout.session.completed` the main webhook handler in server/index.ts
 * looks for `metadata.product === "sitescore_api"` and calls
 * `provisionSitescoreApiAccess()` (exported below) to create the tenant +
 * API key and email it to the buyer.
 *
 * Pricing is created via inline `price_data` so we don't have to keep Stripe
 * Price IDs in env vars and we can't accidentally charge the wrong amount.
 */

import { Router, type Request, type Response, type Express } from "express";
import { z } from "zod";
import crypto from "crypto";
import Stripe from "stripe";
import { db } from "./db";
import { whiteLabelTenants, whiteLabelBranding, whiteLabelApiKeys, users } from "@shared/schema";
import { and, desc, eq, like, sql } from "drizzle-orm";
import { buildStripeMetadata, parseUtmFromBody, getStripeConsent } from "./lib/stripe-metadata";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2024-06-20" as Stripe.LatestApiVersion,
});

type Tier = "starter" | "professional" | "enterprise";

interface PlanConfig {
  tier: Tier;
  priceCents: number;
  productName: string;
  productDescription: string;
  monthlyCredits: number;
  rateLimit: number;
  dailyLimit: number;
  monthlyLimit: number;
  permissions: string[];
}

const PLANS: Record<Tier, PlanConfig> = {
  starter: {
    tier: "starter",
    priceCents: 7900,
    productName: "SiteScore API — Starter",
    productDescription: "1,000 calls/day · 10,000/month · sitescore:score + sitescore:analyze",
    monthlyCredits: 10000,
    rateLimit: 60,
    dailyLimit: 1000,
    monthlyLimit: 10000,
    permissions: ["sitescore:score", "sitescore:analyze"],
  },
  professional: {
    tier: "professional",
    priceCents: 24900,
    productName: "SiteScore API — Professional",
    productDescription: "5,000 calls/day · 50,000/month · adds cleanbi:score + cleanbi:demographics",
    monthlyCredits: 50000,
    rateLimit: 180,
    dailyLimit: 5000,
    monthlyLimit: 50000,
    permissions: ["sitescore:score", "sitescore:analyze", "cleanbi:score", "cleanbi:demographics"],
  },
  enterprise: {
    tier: "enterprise",
    priceCents: 69900,
    productName: "SiteScore API — Enterprise",
    productDescription: "20,000 calls/day · 200,000/month · all sitescore + cleanbi permissions",
    monthlyCredits: 200000,
    rateLimit: 600,
    dailyLimit: 20000,
    monthlyLimit: 200000,
    permissions: ["sitescore:score", "sitescore:analyze", "cleanbi:score", "cleanbi:analyze", "cleanbi:competitors", "cleanbi:demographics"],
  },
};

export function getSitescorePlan(tier: string): PlanConfig | null {
  return (PLANS as any)[tier] || null;
}

const checkoutSchema = z.object({
  tier: z.enum(["starter", "professional", "enterprise"]),
  email: z.string().email("A valid email is required"),
  businessName: z.string().max(200).optional(),
});

const router = Router();

// Lightweight in-memory IP rate limiter for the public checkout endpoint.
// Stops scripted abuse from spamming Stripe session creation (which is free
// to us but creates operational noise + fraud-detector hits). Best-effort —
// for true anti-abuse we'd want Redis, but a Map is sufficient for the
// expected volume (a handful of legit signups/day).
const checkoutAttempts = new Map<string, { count: number; resetAt: number }>();
const CHECKOUT_WINDOW_MS = 60 * 60 * 1000; // 1h
const CHECKOUT_MAX_PER_WINDOW = 5;

function checkoutRateLimit(req: Request): { ok: boolean; retryAfter?: number } {
  const ip = (req.ip || req.socket.remoteAddress || "unknown").slice(0, 64);
  const now = Date.now();
  const entry = checkoutAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    checkoutAttempts.set(ip, { count: 1, resetAt: now + CHECKOUT_WINDOW_MS });
    // Sweep occasionally to keep the Map bounded.
    if (checkoutAttempts.size > 5000) {
      for (const [k, v] of checkoutAttempts) if (v.resetAt < now) checkoutAttempts.delete(k);
    }
    return { ok: true };
  }
  if (entry.count >= CHECKOUT_MAX_PER_WINDOW) {
    return { ok: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
  }
  entry.count += 1;
  return { ok: true };
}

router.post("/sitescore/checkout", async (req: Request, res: Response) => {
  const rl = checkoutRateLimit(req);
  if (!rl.ok) {
    res.setHeader("Retry-After", String(rl.retryAfter || 3600));
    return res.status(429).json({
      error: "rate_limit_exceeded",
      message: "Too many checkout attempts from this IP. Try again later.",
    });
  }

  if (!process.env.STRIPE_SECRET_KEY) {
    console.error("[sitescore-checkout] STRIPE_SECRET_KEY not configured");
    return res.status(503).json({ error: "checkout_unavailable", message: "Payment processing is not configured." });
  }

  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "validation_error",
      message: "Invalid request body",
      details: parsed.error.errors.map((e) => ({ field: e.path.join("."), message: e.message })),
    });
  }
  const { tier, email, businessName } = parsed.data;
  const plan = PLANS[tier];

  const baseUrl = (process.env.PUBLIC_API_BASE_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      payment_method_types: ["card"],
      customer_email: email,
      ...getStripeConsent(),
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: plan.priceCents,
            recurring: { interval: "month" },
            product_data: {
              name: plan.productName,
              description: plan.productDescription,
            },
          },
        },
      ],
      success_url: `${baseUrl}/api/v1/sitescore/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/api/pricing?canceled=1`,
      metadata: buildStripeMetadata({
        product: "sitescore_api",
        funnel: parseUtmFromBody(req.body)?.funnel || "sitescore_pricing",
        userId: null,
        utm: parseUtmFromBody(req.body),
        extras: { tier, email, businessName: businessName || "" },
      }),
      subscription_data: {
        metadata: buildStripeMetadata({
          product: "sitescore_api",
          funnel: parseUtmFromBody(req.body)?.funnel || "sitescore_pricing",
          userId: null,
          utm: parseUtmFromBody(req.body),
          extras: { tier, email },
        }),
      },
    });

    try {
      const { logCheckoutSessionCreated } = await import("./lib/analytics-events");
      logCheckoutSessionCreated({
        product: `sitescore_${tier}`,
        amountCents: plan.priceCents,
        userId: null,
        page: "/sitescore",
        stripeSessionId: session.id,
        funnel: parseUtmFromBody(req.body)?.funnel || "sitescore_pricing",
        extraMeta: { tier, email },
      });
    } catch {}

    return res.json({ checkoutUrl: session.url, sessionId: session.id });
  } catch (err: any) {
    console.error("[sitescore-checkout] Stripe session create failed:", err?.message || err);
    return res.status(500).json({
      error: "checkout_failed",
      message: "Could not create checkout session. Please try again.",
    });
  }
});

// Friendly post-purchase landing — actual provisioning happens via webhook.
router.get("/sitescore/success", (req: Request, res: Response) => {
  const sid = String(req.query.session_id || "");
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(`<!doctype html><html><head><title>API Key on the way</title>
<style>body{font-family:system-ui;background:#0A1628;color:#fff;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:24px}
.card{max-width:520px;padding:32px;border:1px solid rgba(200,166,97,.4);border-radius:12px;background:rgba(255,255,255,.04)}
h1{color:#C8A661;margin:0 0 12px;font-size:28px}
p{line-height:1.6;color:rgba(255,255,255,.8)}
code{background:rgba(0,0,0,.3);padding:2px 6px;border-radius:4px;font-size:12px}</style></head>
<body><div class="card">
<h1>You're in.</h1>
<p>Payment received. Your API key is being provisioned and will arrive in your inbox within 60 seconds.</p>
<p>Once it lands, you can call <code>POST /api/v1/sitescore/score</code> immediately. Full docs: <a href="/api/docs" style="color:#2BB5B2">washbizhub.com/api/docs</a></p>
<p style="font-size:12px;color:rgba(255,255,255,.5);margin-top:24px">Session: ${sid.replace(/[^a-zA-Z0-9_]/g, "").slice(0, 32) || "n/a"}</p>
</div></body></html>`);
});

export default router;

// ─────────────────────────────────────────────────────────────────────────────
// Webhook provisioning helper — called from the main Stripe webhook handler
// when `metadata.product === "sitescore_api"`.
// ─────────────────────────────────────────────────────────────────────────────

function generateApiKey(prefix: string): { key: string; hash: string; keyPrefix: string } {
  const random = crypto.randomBytes(32).toString("hex");
  const fullKey = `${prefix}_live_${random}`;
  const hash = crypto.createHash("sha256").update(fullKey).digest("hex");
  return { key: fullKey, hash, keyPrefix: fullKey.substring(0, 20) };
}

export interface ProvisionResult {
  tenantId: string;
  apiKeyId: string;
  apiKey: string; // plaintext — caller must email this and never persist it
  tier: Tier;
}

/**
 * Idempotent, transactional provisioning.
 *
 * Idempotency: the Stripe `session.id` is embedded in the API key's `name`
 * field (`session=<id>`). Before minting we look for an existing key with
 * that marker; if found, we return null so the caller skips the email.
 * This survives webhook redelivery across process restarts (unlike the
 * existing in-memory event-id cache).
 *
 * Owner user: schema requires `ownerUserId NOT NULL`. We find-or-create a
 * minimal user row keyed off the buyer's email so unauth API buyers can
 * still own a tenant.
 *
 * Tier safety: when an existing tenant changes tier, we REVOKE all prior
 * auto-provisioned active keys so a customer who downgrades cannot keep
 * using their old higher-tier key.
 *
 * The whole flow runs inside a single DB transaction.
 */
export async function provisionSitescoreApiAccess(opts: {
  email: string;
  tier: Tier;
  businessName?: string;
  stripeSessionId: string;
  stripeCustomerId?: string | null;
}): Promise<ProvisionResult | null> {
  const plan = PLANS[opts.tier];
  if (!plan) {
    console.error("[provisionSitescoreApiAccess] unknown tier:", opts.tier);
    return null;
  }

  const businessName = (opts.businessName?.trim() || opts.email.split("@")[0] || "API Customer").slice(0, 200);
  const sessionMarker = `session=${opts.stripeSessionId}`;
  const keyName = `${plan.productName} [${sessionMarker}]`;

  // Hash the Stripe session ID into a stable 64-bit int for advisory locking.
  // Concurrent webhook deliveries for the same session will serialize on this
  // lock — only the first runs the SELECT/INSERT pair, the second sees the
  // already-minted key and returns null. Lock auto-releases at tx end.
  const lockHash = parseInt(crypto.createHash("sha256").update(opts.stripeSessionId).digest("hex").slice(0, 15), 16);

  return await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(${lockHash})`);

    // 1. Idempotency check — if we've already minted a key for this exact
    //    Stripe session, bail out. Returning null tells the webhook handler
    //    to skip the email send too. Now race-safe under the advisory lock.
    const [existingKey] = await tx
      .select({ id: whiteLabelApiKeys.id })
      .from(whiteLabelApiKeys)
      .where(like(whiteLabelApiKeys.name, `%${sessionMarker}%`))
      .limit(1);
    if (existingKey) {
      console.log(`[sitescore-checkout] webhook replay ignored for session=${opts.stripeSessionId}`);
      return null;
    }

    // 2. Find-or-create owner user — concurrency-safe via ON CONFLICT on the
    //    unique users.email index. Two webhooks for different sessions of
    //    the same email could otherwise both miss the SELECT and race the
    //    INSERT, throwing a unique violation that aborts the whole tx.
    let ownerUserId: string;
    const upsertResult = await tx
      .insert(users)
      .values({ email: opts.email, firstName: businessName } as any)
      .onConflictDoNothing({ target: users.email })
      .returning({ id: users.id });
    if (upsertResult.length > 0) {
      ownerUserId = upsertResult[0].id;
    } else {
      const [existingUser] = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, opts.email))
        .limit(1);
      if (!existingUser) {
        throw new Error(`[sitescore-checkout] failed to find or create user for ${opts.email}`);
      }
      ownerUserId = existingUser.id;
    }

    // 3. Find-or-create tenant by businessEmail.
    let [tenant] = await tx
      .select()
      .from(whiteLabelTenants)
      .where(eq(whiteLabelTenants.businessEmail, opts.email))
      .limit(1);

    if (!tenant) {
      const apiKeyPrefix = `${businessName.toLowerCase().replace(/[^a-z0-9]/g, "").substring(0, 8) || "wbl"}_`;
      const hmacSecret = crypto.randomBytes(64).toString("hex");
      [tenant] = await tx
        .insert(whiteLabelTenants)
        .values({
          ownerUserId,
          businessName,
          businessEmail: opts.email,
          tier: opts.tier,
          hmacSecret,
          apiKeyPrefix,
          monthlyCredits: plan.monthlyCredits,
          rateLimit: plan.rateLimit,
          dailyLimit: plan.dailyLimit,
          monthlyLimit: plan.monthlyLimit,
          status: "active",
          stripeCustomerId: opts.stripeCustomerId || null,
        } as any)
        .returning();
      await tx
        .insert(whiteLabelBranding)
        .values({
          tenantId: tenant.id,
          companyName: businessName,
          supportEmail: opts.email,
        } as any);
    } else {
      // Existing tenant — sync tier + revoke ALL prior active auto-provisioned
      // keys so a tier change (especially downgrade) doesn't leave higher-
      // permission keys floating around.
      await tx
        .update(whiteLabelApiKeys)
        .set({ status: "revoked", updatedAt: new Date() })
        .where(
          and(
            eq(whiteLabelApiKeys.tenantId, tenant.id),
            eq(whiteLabelApiKeys.status, "active"),
            like(whiteLabelApiKeys.name, "%[session=%"),
          ),
        );

      await tx
        .update(whiteLabelTenants)
        .set({
          tier: opts.tier,
          status: "active",
          monthlyCredits: plan.monthlyCredits,
          rateLimit: plan.rateLimit,
          dailyLimit: plan.dailyLimit,
          monthlyLimit: plan.monthlyLimit,
          stripeCustomerId: opts.stripeCustomerId || tenant.stripeCustomerId,
          updatedAt: new Date(),
        } as any)
        .where(eq(whiteLabelTenants.id, tenant.id));
    }

    // 4. Mint the new key with the right permissions for this tier.
    const prefix = (tenant.apiKeyPrefix || "wbl").replace(/[^a-z0-9_]/g, "") || "wbl";
    const { key, hash, keyPrefix } = generateApiKey(prefix);

    const [created] = await tx
      .insert(whiteLabelApiKeys)
      .values({
        tenantId: tenant.id,
        name: keyName,
        keyHash: hash,
        keyPrefix,
        clientName: businessName,
        clientEmail: opts.email,
        permissions: plan.permissions,
        rateLimit: plan.rateLimit,
        dailyLimit: plan.dailyLimit,
        monthlyLimit: plan.monthlyLimit,
        status: "active",
      } as any)
      .returning();

    console.log(`[sitescore-checkout] provisioned ${opts.tier} for ${opts.email} — keyPrefix=${keyPrefix} session=${opts.stripeSessionId}`);

    return { tenantId: tenant.id, apiKeyId: created.id, apiKey: key, tier: opts.tier };
  });
}

export function registerSitescoreCheckoutRoutes(app: Express): void {
  app.use("/api/v1", router);
}

// ─────────────────────────────────────────────────────────────────────────────
// Lifecycle helpers — called from Stripe webhook handlers to suspend or
// reactivate SiteScore API access when billing events occur.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Suspend the tenant + revoke all active API keys for a SiteScore API
 * subscriber when their subscription is canceled, deleted, or becomes
 * delinquent beyond Stripe's retry period.
 *
 * Pass either `email` OR `stripeCustomerId` — whichever is available from
 * the webhook event. Idempotent: re-running on an already-suspended tenant
 * is a no-op.
 */
export async function suspendSitescoreApiAccess(opts: {
  email?: string | null;
  stripeCustomerId?: string | null;
}): Promise<{ tenantId: string | null; keysRevoked: number }> {
  if (!opts.email && !opts.stripeCustomerId) {
    console.warn("[suspendSitescoreApiAccess] called with no identifier — skipping");
    return { tenantId: null, keysRevoked: 0 };
  }

  try {
    // Locate the tenant row
    let tenant: { id: string } | undefined;
    if (opts.email) {
      [tenant] = await db
        .select({ id: whiteLabelTenants.id })
        .from(whiteLabelTenants)
        .where(eq(whiteLabelTenants.businessEmail, opts.email))
        .limit(1);
    }
    if (!tenant && opts.stripeCustomerId) {
      [tenant] = await db
        .select({ id: whiteLabelTenants.id })
        .from(whiteLabelTenants)
        .where(eq(whiteLabelTenants.stripeCustomerId, opts.stripeCustomerId))
        .limit(1);
    }
    if (!tenant) {
      console.warn(`[suspendSitescoreApiAccess] no tenant found for email=${opts.email} customerId=${opts.stripeCustomerId}`);
      return { tenantId: null, keysRevoked: 0 };
    }

    const tenantId = tenant.id;

    // Revoke all active auto-provisioned keys
    const revokedRows = await db
      .update(whiteLabelApiKeys)
      .set({ status: "revoked", updatedAt: new Date() })
      .where(
        and(
          eq(whiteLabelApiKeys.tenantId, tenantId),
          eq(whiteLabelApiKeys.status, "active"),
        ),
      )
      .returning({ id: whiteLabelApiKeys.id });

    // Suspend the tenant itself
    await db
      .update(whiteLabelTenants)
      .set({ status: "suspended", updatedAt: new Date() } as any)
      .where(eq(whiteLabelTenants.id, tenantId));

    console.log(`[suspendSitescoreApiAccess] tenant ${tenantId} suspended, ${revokedRows.length} key(s) revoked`);
    return { tenantId, keysRevoked: revokedRows.length };
  } catch (err: any) {
    console.error("[suspendSitescoreApiAccess] error:", err?.message || err);
    return { tenantId: null, keysRevoked: 0 };
  }
}

/**
 * Reactivate a SiteScore API tenant after a successful payment recovery
 * (e.g., subscription moves back to "active" or "trialing" after a past_due
 * period ends with a successful charge).
 *
 * Sets the tenant status back to "active" and re-activates the most recently
 * revoked auto-provisioned key.  If there is no revoked key to restore, no
 * key action is taken — the tenant owner will need to provision a new key
 * from their dashboard.
 *
 * Idempotent: safe to call on an already-active tenant.
 */
export async function reactivateSitescoreApiAccess(opts: {
  email?: string | null;
  stripeCustomerId?: string | null;
}): Promise<{ tenantId: string | null; keysRestored: number }> {
  if (!opts.email && !opts.stripeCustomerId) {
    console.warn("[reactivateSitescoreApiAccess] called with no identifier — skipping");
    return { tenantId: null, keysRestored: 0 };
  }

  try {
    let tenant: { id: string; status: string | null } | undefined;
    if (opts.email) {
      [tenant] = await db
        .select({ id: whiteLabelTenants.id, status: whiteLabelTenants.status })
        .from(whiteLabelTenants)
        .where(eq(whiteLabelTenants.businessEmail, opts.email))
        .limit(1);
    }
    if (!tenant && opts.stripeCustomerId) {
      [tenant] = await db
        .select({ id: whiteLabelTenants.id, status: whiteLabelTenants.status })
        .from(whiteLabelTenants)
        .where(eq(whiteLabelTenants.stripeCustomerId, opts.stripeCustomerId))
        .limit(1);
    }
    if (!tenant) {
      console.warn(`[reactivateSitescoreApiAccess] no tenant found for email=${opts.email} customerId=${opts.stripeCustomerId}`);
      return { tenantId: null, keysRestored: 0 };
    }

    const tenantId = tenant.id;

    // Re-activate tenant row (no-op if already active)
    await db
      .update(whiteLabelTenants)
      .set({ status: "active", updatedAt: new Date() } as any)
      .where(eq(whiteLabelTenants.id, tenantId));

    // Restore the most recently revoked auto-provisioned key, if any
    const [revokedKey] = await db
      .select({ id: whiteLabelApiKeys.id })
      .from(whiteLabelApiKeys)
      .where(
        and(
          eq(whiteLabelApiKeys.tenantId, tenantId),
          eq(whiteLabelApiKeys.status, "revoked"),
        ),
      )
      .orderBy(desc(whiteLabelApiKeys.createdAt))
      .limit(1);

    let keysRestored = 0;
    if (revokedKey) {
      await db
        .update(whiteLabelApiKeys)
        .set({ status: "active", updatedAt: new Date() })
        .where(eq(whiteLabelApiKeys.id, revokedKey.id));
      keysRestored = 1;
    }

    console.log(`[reactivateSitescoreApiAccess] tenant ${tenantId} reactivated, ${keysRestored} key(s) restored`);
    return { tenantId, keysRestored };
  } catch (err: any) {
    console.error("[reactivateSitescoreApiAccess] error:", err?.message || err);
    return { tenantId: null, keysRestored: 0 };
  }
}
