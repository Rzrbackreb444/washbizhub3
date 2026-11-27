/**
 * Cart-abandonment RECOVERY pipeline (Stripe `checkout.session.expired`).
 * ----------------------------------------------------------------------
 * Flow:
 *   1) Webhook calls `recordExpiredCheckout(session)` — inserts a
 *      cart_abandonment_recoveries row keyed UNIQUE by stripe_session_id
 *      (ON CONFLICT DO NOTHING → webhook is idempotent across Stripe replays
 *      AND across server restarts).
 *   2) Webhook enqueues a BullMQ job with `mode: "recovery"` and a ~10min
 *      delay so the user gets a moment to come back on their own.
 *   3) The cart-abandonment worker calls `processRecoveryJob(sessionId)`:
 *        - Suppression: already-purchased / unsubscribed / no-email.
 *        - Sends the email via `sendRecoveryEmail()` (wrapEmail shell).
 *        - Updates row status to `sent` | `suppressed` | `failed`.
 *   4) Recipient clicks the CTA → `GET /api/checkout-recovery/:token`
 *      → `buildFreshCheckoutSession()` mints a NEW Stripe Checkout (the
 *      original is dead) and 303-redirects to it.
 *
 * Why the worker (not the webhook) sends the email:
 *   - Keeps the webhook ack under ~50ms even if Resend is slow.
 *   - Centralizes retry behavior in BullMQ (exponential backoff).
 *   - Lets us dedup re-fires (Stripe replays + admin manual re-runs)
 *     by checking the persisted row state before sending.
 */
import { randomBytes } from "crypto";
import Stripe from "stripe";
import { sql } from "drizzle-orm";
import { db } from "../db";
import {
  ACQUISITION_MEMO_PRICE_DOLLARS,
  SBA_LENDER_PACK_PRICE_DOLLARS,
  BUYER_BUNDLE_PRICE_CENTS,
  DOCTRINE_ACADEMY_PRICE_CENTS,
  LITE_MEMO_PRICE_DOLLARS,
  TIERS,
} from "@shared/subscription-tiers";

const PRO_MONTHLY_PRICE_CENTS = TIERS.pro.monthlyPrice * 100;
const PRO_YEARLY_PRICE_CENTS = TIERS.pro.yearlyPrice * 100;
import {
  sendRecoveryEmail,
  type RecoveryProductKey,
} from "../email/cart-abandonment-recovery";

type ProductKey = RecoveryProductKey;

interface ProductConfig {
  key: ProductKey;
  // dollars * 100 (computed). null for credit_purchase where the amount
  // varies and we read it off the original session.amount_total.
  fixedPriceCents: number | null;
  label: string;
  description: string;
  // 'payment' for one-off SKUs, 'subscription' for Pro recurring.
  checkoutMode: "payment" | "subscription";
  // Build the per-product line_items shape for a fresh Stripe Checkout.
  // Returns price_data so we never have to map env-side Stripe price IDs.
  buildLineItem: (args: { priceCents: number; address: string | null }) => Stripe.Checkout.SessionCreateParams.LineItem;
  // Where Stripe sends the buyer on success/cancel.
  successPath: (sessionId: string) => string;
  cancelPath: string;
  // What metadata.type / metadata.product to embed so downstream
  // fulfillment in server/index.ts recognises the recovered session.
  buildMetadata: (args: { originalMetadata: Record<string, string>; recoveryToken: string; originalSessionId: string }) => Record<string, string>;
}

const PRODUCT_LOGO = "https://washbizhub.com/washbizhub-logo-square.png";

const PRODUCT_REGISTRY: Record<ProductKey, ProductConfig> = {
  acquisition_memo: {
    key: "acquisition_memo",
    fixedPriceCents: ACQUISITION_MEMO_PRICE_DOLLARS * 100,
    label: "Acquisition Memo",
    description:
      "15-section investment-grade Acquisition Memo with full underwriting, comps, deal score, and PDF email delivery.",
    buildLineItem: ({ priceCents }) => ({
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: priceCents,
        product_data: {
          name: "Acquisition Memo",
          description:
            "Investment-grade Acquisition Memo (15 sections, PDF emailed in ~2 minutes).",
          images: [PRODUCT_LOGO],
        },
      },
    }),
    checkoutMode: "payment",
    successPath: (sid) => `/acquisition-memo/success?session_id=${encodeURIComponent(sid)}`,
    cancelPath: "/acquisition-memo?canceled=true",
    buildMetadata: ({ originalMetadata, recoveryToken, originalSessionId }) => ({
      ...originalMetadata,
      type: "report_purchase",
      reportType: "acquisition_memo",
      recovery_of: originalSessionId,
      recovery_token: recoveryToken,
    }),
  },
  sba_lender_pack: {
    key: "sba_lender_pack",
    fixedPriceCents: SBA_LENDER_PACK_PRICE_DOLLARS * 100,
    label: "SBA Lender Pack",
    description: "Bank-ready loan packet: 5-yr proforma, DSCR, sources & uses, cover memo.",
    buildLineItem: ({ priceCents }) => ({
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: priceCents,
        product_data: {
          name: "SBA Lender Pack",
          description: "Bank-ready SBA loan packet — 5-year proforma, DSCR, sources & uses, cover memo.",
          images: [PRODUCT_LOGO],
        },
      },
    }),
    checkoutMode: "payment",
    successPath: (sid) => `/sba-lender-pack/success?session_id=${encodeURIComponent(sid)}`,
    cancelPath: "/sba-lender-pack?canceled=true",
    buildMetadata: ({ originalMetadata, recoveryToken, originalSessionId }) => ({
      ...originalMetadata,
      product: "sba_lender_pack",
      recovery_of: originalSessionId,
      recovery_token: recoveryToken,
    }),
  },
  buyer_bundle: {
    key: "buyer_bundle",
    fixedPriceCents: BUYER_BUNDLE_PRICE_CENTS,
    label: "Buyer Bundle",
    description: "Acquisition Memo + SBA Lender Pack for the same address.",
    buildLineItem: ({ priceCents }) => ({
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: priceCents,
        product_data: {
          name: "Buyer Bundle — Memo + SBA Lender Pack",
          description: "Acquisition Memo AND SBA Lender Pack for the same address — buying separately costs more.",
          images: [PRODUCT_LOGO],
        },
      },
    }),
    checkoutMode: "payment",
    successPath: (sid) => `/buyer-bundle/success?session_id=${encodeURIComponent(sid)}`,
    cancelPath: "/buyer-bundle?canceled=true",
    buildMetadata: ({ originalMetadata, recoveryToken, originalSessionId }) => ({
      ...originalMetadata,
      product: "buyer_bundle",
      recovery_of: originalSessionId,
      recovery_token: recoveryToken,
    }),
  },
  doctrine_academy: {
    key: "doctrine_academy",
    fixedPriceCents: DOCTRINE_ACADEMY_PRICE_CENTS,
    label: "Doctrine Academy",
    description: "12-chapter operator playbook + underwriting templates + 1 year of WashBizHub Pro.",
    buildLineItem: ({ priceCents }) => ({
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: priceCents,
        product_data: {
          name: "The Laundromat Doctrine Academy",
          description: "Operator playbook + underwriting templates + 1 year of WashBizHub Pro.",
          images: [PRODUCT_LOGO],
        },
      },
    }),
    checkoutMode: "payment",
    successPath: () => `/doctrine?success=true`,
    cancelPath: "/doctrine?canceled=true",
    buildMetadata: ({ originalMetadata, recoveryToken, originalSessionId }) => ({
      ...originalMetadata,
      type: "doctrine_academy",
      recovery_of: originalSessionId,
      recovery_token: recoveryToken,
    }),
  },
  cleanbi_report: {
    key: "cleanbi_report",
    fixedPriceCents: LITE_MEMO_PRICE_DOLLARS * 100,
    label: "CLEANBI Report",
    description: "Full 17-factor CLEANBI PDF report for a single address.",
    buildLineItem: ({ priceCents }) => ({
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: priceCents,
        product_data: {
          name: "CLEANBI 17-Factor PDF Report",
          description: "Full 17-factor location scoring report — emailed PDF.",
          images: [PRODUCT_LOGO],
        },
      },
    }),
    checkoutMode: "payment",
    successPath: (sid) => `/cleanbi-explorer?session_id=${encodeURIComponent(sid)}&recovered=1`,
    cancelPath: "/cleanbi-explorer?canceled=true",
    buildMetadata: ({ originalMetadata, recoveryToken, originalSessionId }) => ({
      ...originalMetadata,
      type: "report_purchase",
      recovery_of: originalSessionId,
      recovery_token: recoveryToken,
    }),
  },
  credit_purchase: {
    key: "credit_purchase",
    fixedPriceCents: null, // variable — taken from original session
    label: "CLEANBI Credit Pack",
    description: "Report credits that never expire.",
    buildLineItem: ({ priceCents }) => ({
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: priceCents,
        product_data: {
          name: "CLEANBI Credit Pack",
          description: "Report credits that never expire — work across CLEANBI, Vault, and Listing Analyzer.",
          images: [PRODUCT_LOGO],
        },
      },
    }),
    checkoutMode: "payment",
    successPath: (sid) => `/credits/success?session_id=${encodeURIComponent(sid)}`,
    cancelPath: "/pricing?canceled=true",
    buildMetadata: ({ originalMetadata, recoveryToken, originalSessionId }) => ({
      ...originalMetadata,
      type: "credit_purchase",
      recovery_of: originalSessionId,
      recovery_token: recoveryToken,
    }),
  },
  pro_subscription: {
    key: "pro_subscription",
    // Resolved per-row from metadata_snapshot.billingInterval — see
    // recordExpiredCheckout where fixedPriceCents is overridden for Pro.
    fixedPriceCents: PRO_MONTHLY_PRICE_CENTS,
    label: "WashBizHub Pro",
    description: "Pro subscription — unlimited CLEANBI + 5 Memos/mo + Deal Alerts.",
    checkoutMode: "subscription",
    buildLineItem: ({ priceCents }) => {
      // Interval is encoded in the unit amount: yearly price >= yearly
      // threshold → 'year', else 'month'. This avoids threading a second
      // arg through the registry signature for one product.
      const isYearly = priceCents >= PRO_YEARLY_PRICE_CENTS;
      return {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: priceCents,
          recurring: { interval: isYearly ? "year" : "month" },
          product_data: {
            name: isYearly ? "WashBizHub Pro (Annual)" : "WashBizHub Pro (Monthly)",
            description:
              "Unlimited CLEANBI, 5 Acquisition Memos/month, Deal Alerts, My Laundromat dashboard, Equipment Vault, and 500 API calls/month.",
            images: [PRODUCT_LOGO],
          },
        },
      };
    },
    successPath: (sid) => `/subscription-success?session_id=${encodeURIComponent(sid)}`,
    cancelPath: "/pricing?canceled=true",
    buildMetadata: ({ originalMetadata, recoveryToken, originalSessionId }) => {
      // Preserve original billing interval so downstream subscription
      // fulfillment sees the same metadata shape Pro checkouts produce
      // (tierId, tier, billingInterval — see server/routes.ts Pro flow).
      const billingInterval =
        originalMetadata?.billingInterval === "year" ? "year" : "month";
      return {
        ...originalMetadata,
        type: "pro_subscription",
        tierId: "pro",
        tier: "pro",
        billingInterval,
        recovery_of: originalSessionId,
        recovery_token: recoveryToken,
      };
    },
  },
};

/**
 * Classify the expired Stripe Session into one of our 6 recovery products,
 * or return null when we should NOT send a recovery email (subscriptions,
 * OPL valuations, unknown SKUs).
 */
/**
 * Strict allowlist. Anything not on this list returns null so the recovery
 * pipeline DOES NOT mint a misclassified fresh checkout at the wrong price.
 *
 * Notably:
 *   - Only `doctrine_academy` (not `forensic_academy` / `academy_bundle`)
 *     maps to the Doctrine product. Other academies have different prices
 *     and would be underpriced if collapsed.
 *   - report_purchase types are an EXPLICIT allowlist: cleanbi / lite_memo /
 *     cleanbi_location → cleanbi_report. Higher-priced report SKUs like
 *     laundromat_plan and opl_valuation return null.
 */
export function classifyExpiredSession(
  metadata: Record<string, string | null | undefined>,
  sessionMode?: string | null,
): ProductKey | null {
  const meta = metadata || {};
  const type = String(meta.type || "");
  const product = String(meta.product || "");
  const reportType = String(meta.reportType || "");
  // Subscription metadata in server/routes.ts writes BOTH `tierId` and
  // `tier`. Also accept `plan` as a defensive alias for historical
  // sessions and explicit /pro membership product slugs.
  const rawTier = String(
    meta.tierId || meta.tier_id || meta.tier || meta.plan || "",
  ).toLowerCase();
  // membership_pro / membership_business shape from buildStripeMetadata.
  const productFamily = product.startsWith("membership_") ? product.slice(11) : "";
  const effectiveTier = rawTier || productFamily;

  // Pro subscription: classify when the original Stripe session was in
  // subscription mode AND metadata signals the Pro tier. business and
  // enterprise tiers are out of scope — different fulfillment paths +
  // enterprise needs seat-aware checkout — return null and skip.
  if (sessionMode === "subscription" || type === "pro_subscription" || type === "subscription") {
    // Require an EXPLICIT Pro signal. Empty/unknown tier → skip rather
    // than risk recovering a business/enterprise/legacy session as Pro
    // and minting a wrong-price checkout.
    if (effectiveTier === "pro") return "pro_subscription";
    return null;
  }

  if (type === "doctrine_academy") return "doctrine_academy";
  if (product === "buyer_bundle") return "buyer_bundle";
  if (type === "sba_lender_pack" || product === "sba_lender_pack") return "sba_lender_pack";
  if (type === "credit_purchase") return "credit_purchase";
  if (type === "report_purchase") {
    if (reportType === "acquisition_memo") return "acquisition_memo";
    // Explicit allowlist for $49 CLEANBI-tier reports only.
    if (reportType === "cleanbi" || reportType === "lite_memo" || reportType === "cleanbi_location") {
      return "cleanbi_report";
    }
    return null; // laundromat_plan, opl_*, comp_pack, unknown → skip
  }
  return null;
}

function getBaseUrl(): string {
  const explicit = process.env.BASE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  const dev = process.env.REPLIT_DEV_DOMAIN;
  if (dev) return dev.startsWith("http") ? dev : `https://${dev}`;
  return "https://washbizhub.com";
}

function rowsOf(result: any): any[] {
  if (!result) return [];
  if (Array.isArray(result)) return result;
  if (Array.isArray(result.rows)) return result.rows;
  return [];
}

/**
 * Persist the expired-session row and return the recovery token.
 * Idempotent: ON CONFLICT DO NOTHING means Stripe replays + crash-recovery
 * never produce two queue jobs OR two emails per session.
 *
 * Returns:
 *   - `{ created: true,  recoveryToken, productKey }` when the row was newly
 *     inserted and the caller should enqueue the recovery job.
 *   - `{ created: false }` when a row already existed (do not re-enqueue).
 *   - `null` when the session is not eligible for recovery (unknown product
 *     SKU, missing email, etc.).
 */
export async function recordExpiredCheckout(
  session: Stripe.Checkout.Session,
): Promise<
  | { created: boolean; recoveryToken: string; productKey: ProductKey; email: string; priceCents: number; hasEmail: boolean }
  | null
> {
  const metadata = (session.metadata || {}) as Record<string, string>;
  const email = (session.customer_email || metadata.email || "").trim().toLowerCase();

  const productKey = classifyExpiredSession(metadata, session.mode);
  if (!productKey) return null;

  const cfg = PRODUCT_REGISTRY[productKey];
  // Pro subscription: resolve price from billingInterval metadata so the
  // fresh checkout mirrors the original (monthly vs annual). Other
  // products use the fixed dollar constant; credit packs read the live
  // session amount.
  let priceCents: number;
  if (productKey === "pro_subscription") {
    priceCents =
      metadata.billingInterval === "year"
        ? PRO_YEARLY_PRICE_CENTS
        : PRO_MONTHLY_PRICE_CENTS;
  } else {
    priceCents = cfg.fixedPriceCents ?? Number(session.amount_total || 0) ?? 0;
  }
  if (!priceCents || priceCents <= 0) return null;

  const recoveryToken = randomBytes(24).toString("hex");

  // Persist the no-email case as a row with status='suppressed' +
  // suppression_reason='no_email' rather than dropping it. This preserves
  // auditability ("how many expired sessions had no email?") in the same
  // stats surface as the sendable rows. Email column is NOT NULL in the
  // schema, so we store a sentinel address; downstream send code never
  // runs because status is already terminal.
  const hasEmail = email.length > 0;
  const insertEmail = hasEmail ? email.slice(0, 320) : "no-email@stripe.expired.invalid";
  const insertStatus = hasEmail ? "queued" : "suppressed";
  const insertReason = hasEmail ? null : "no_email";

  // ON CONFLICT DO NOTHING + RETURNING is the canonical idempotency pattern.
  // RETURNING populates only when we actually inserted, so a zero-row result
  // means a row already existed — caller must NOT enqueue a second job.
  const result: any = await db.execute(sql`
    INSERT INTO cart_abandonment_recoveries
      (stripe_session_id, recovery_token, email, product_key, price_cents,
       metadata_snapshot, status, suppression_reason, created_at, updated_at)
    VALUES (
      ${session.id},
      ${recoveryToken},
      ${insertEmail},
      ${productKey},
      ${priceCents},
      ${JSON.stringify(metadata)}::jsonb,
      ${insertStatus},
      ${insertReason},
      NOW(),
      NOW()
    )
    ON CONFLICT (stripe_session_id) DO NOTHING
    RETURNING id, recovery_token
  `);

  const rows = rowsOf(result);
  if (rows.length === 0) {
    // Row already existed — webhook replay. Don't re-enqueue.
    return { created: false, recoveryToken, productKey, email, priceCents, hasEmail };
  }
  return {
    created: true,
    recoveryToken: rows[0].recovery_token,
    productKey,
    email,
    priceCents,
    hasEmail,
  };
}

interface SuppressionResult {
  suppressed: boolean;
  reason?: "already_purchased" | "unsubscribed" | "no_email";
}

async function checkSuppression(args: {
  email: string;
  productKey: ProductKey;
  originalSessionId: string;
}): Promise<SuppressionResult> {
  const { email, productKey, originalSessionId } = args;
  if (!email) return { suppressed: true, reason: "no_email" };

  // 1. Unsubscribed via email_subscribers (newsletter opt-out applies to
  //    all marketing — recovery email is borderline transactional but we
  //    respect the global opt-out to stay clean.)
  try {
    const r: any = await db.execute(sql`
      SELECT status FROM email_subscribers WHERE email = ${email} LIMIT 1
    `);
    const rows = rowsOf(r);
    if (rows.length > 0 && rows[0].status && rows[0].status !== "subscribed" && rows[0].status !== "active") {
      return { suppressed: true, reason: "unsubscribed" };
    }
  } catch {
    // Default-allow on infra error.
  }

  // 2. Already purchased the same product on a different (completed)
  //    session. Each product type lives in its own fulfillment table —
  //    `report_purchases.report_type` uses concrete values like 'cleanbi',
  //    'lite_memo', 'cleanbi_location', 'acquisition_memo' (NOT the
  //    synthetic productKey). SBA pack has its own table.
  try {
    // Universal "since-expiry" semantics: across every product family we
    // ONLY suppress when the buyer completed the same product AFTER the
    // original session was recorded. Earlier purchases of the same SKU do
    // NOT suppress — a returning buyer who already bought a Memo months
    // ago may legitimately want another for a new address, etc. The join
    // to cart_abandonment_recoveries gives us the row's created_at as the
    // race-safe "since" anchor.
    if (productKey === "sba_lender_pack" || productKey === "buyer_bundle") {
      const r: any = await db.execute(sql`
        SELECT 1 FROM sba_lender_pack_purchases sba
        JOIN cart_abandonment_recoveries car
          ON car.stripe_session_id = ${originalSessionId}
        WHERE sba.email = ${email}
          AND sba.status = 'completed'
          AND sba.stripe_session_id <> ${originalSessionId}
          AND sba.created_at >= car.created_at
        LIMIT 1
      `);
      if (rowsOf(r).length > 0) {
        return { suppressed: true, reason: "already_purchased" };
      }
    }

    if (productKey === "acquisition_memo" || productKey === "buyer_bundle") {
      const r: any = await db.execute(sql`
        SELECT 1 FROM report_purchases rp
        JOIN cart_abandonment_recoveries car
          ON car.stripe_session_id = ${originalSessionId}
        WHERE rp.email = ${email}
          AND rp.status = 'completed'
          AND rp.report_type = 'acquisition_memo'
          AND rp.stripe_checkout_session_id <> ${originalSessionId}
          AND rp.created_at >= car.created_at
        LIMIT 1
      `);
      if (rowsOf(r).length > 0) {
        return { suppressed: true, reason: "already_purchased" };
      }
    }

    if (productKey === "cleanbi_report") {
      const r: any = await db.execute(sql`
        SELECT 1 FROM report_purchases rp
        JOIN cart_abandonment_recoveries car
          ON car.stripe_session_id = ${originalSessionId}
        WHERE rp.email = ${email}
          AND rp.status = 'completed'
          AND rp.report_type IN ('cleanbi', 'lite_memo', 'cleanbi_location')
          AND rp.stripe_checkout_session_id <> ${originalSessionId}
          AND rp.created_at >= car.created_at
        LIMIT 1
      `);
      if (rowsOf(r).length > 0) {
        return { suppressed: true, reason: "already_purchased" };
      }
    }

    if (productKey === "doctrine_academy") {
      const r: any = await db.execute(sql`
        SELECT 1
        FROM enrollments e
        JOIN users u ON u.id = e.user_id
        JOIN cart_abandonment_recoveries car
          ON car.stripe_session_id = ${originalSessionId}
        WHERE LOWER(u.email) = ${email}
          AND e.course_id = 'doctrine-academy'
          AND e.enrolled_at >= car.created_at
        LIMIT 1
      `);
      if (rowsOf(r).length > 0) {
        return { suppressed: true, reason: "already_purchased" };
      }
    }

    if (productKey === "credit_purchase") {
      const r: any = await db.execute(sql`
        SELECT 1
        FROM report_credit_purchases rcp
        JOIN cart_abandonment_recoveries car
          ON car.stripe_session_id = ${originalSessionId}
        WHERE LOWER(rcp.email) = ${email}
          AND rcp.status = 'completed'
          AND rcp.completed_at >= car.created_at
        LIMIT 1
      `);
      if (rowsOf(r).length > 0) {
        return { suppressed: true, reason: "already_purchased" };
      }
    }

    if (productKey === "pro_subscription") {
      // Pro suppression: the buyer is now on a paid tier (pro/business/
      // enterprise) AND their subscription state was written after the
      // expired-checkout row was recorded. subscriptionUpdatedAt is the
      // canonical write timestamp from updateUserSubscriptionState() per
      // replit.md.
      const r: any = await db.execute(sql`
        SELECT 1
        FROM users u
        JOIN cart_abandonment_recoveries car
          ON car.stripe_session_id = ${originalSessionId}
        WHERE LOWER(u.email) = ${email}
          AND u.subscription_tier IN ('pro', 'business', 'enterprise')
          AND COALESCE(u.subscription_updated_at, u.created_at) >= car.created_at
        LIMIT 1
      `);
      if (rowsOf(r).length > 0) {
        return { suppressed: true, reason: "already_purchased" };
      }
    }
  } catch {
    // Default-allow on infra error — better to send a (deduped) email
    // than to silently drop legitimate recoveries.
  }

  return { suppressed: false };
}

/**
 * BullMQ worker entry — called from the cart-abandonment queue when a
 * job has `mode: "recovery"`. Looks up the persisted row, runs suppression,
 * sends the email, and marks status.
 *
 * Throws on Resend send errors so BullMQ's exponential backoff kicks in.
 */
export async function processRecoveryJob(
  stripeSessionId: string,
  attempt?: { attemptsMade: number; maxAttempts: number },
): Promise<void> {
  // Lease-based CAS lock. Two valid claim conditions:
  //   (a) status = 'queued' — fresh job, first attempt
  //   (b) status = 'processing' AND updated_at < NOW() - 10 minutes
  //       — stale lease: a previous worker crashed/restarted between the
  //       queued→processing flip and the terminal write. BullMQ has since
  //       retried; without this reclaim, the row would be stuck forever
  //       and the recovery email would never send.
  // updated_at is touched on every state change so it doubles as the
  // lease heartbeat — no extra column required.
  const lockResult: any = await db.execute(sql`
    UPDATE cart_abandonment_recoveries
    SET status = 'processing', updated_at = NOW()
    WHERE stripe_session_id = ${stripeSessionId}
      AND (
        status = 'queued'
        OR (status = 'processing' AND updated_at < NOW() - INTERVAL '10 minutes')
      )
    RETURNING id, email, product_key, price_cents, recovery_token, metadata_snapshot
  `);
  const rows = rowsOf(lockResult);
  if (rows.length === 0) {
    // Already sent / suppressed / failed previously, OR a sibling worker
    // is actively processing this row (fresh lease) — exit clean.
    return;
  }
  const row = rows[0];
  const productKey = row.product_key as ProductKey;
  const meta = (row.metadata_snapshot || {}) as Record<string, string>;
  const address = meta.address || meta.addressScored || null;
  const email = String(row.email);

  // Suppression
  const suppression = await checkSuppression({
    email,
    productKey,
    originalSessionId: stripeSessionId,
  });
  if (suppression.suppressed) {
    await db.execute(sql`
      UPDATE cart_abandonment_recoveries
      SET status = 'suppressed',
          suppression_reason = ${suppression.reason || "unknown"},
          updated_at = NOW()
      WHERE stripe_session_id = ${stripeSessionId}
    `);
    console.log(`[cart-recovery] Suppressed (${suppression.reason}) for session ${stripeSessionId} → ${email}`);
    return;
  }

  const baseUrl = getBaseUrl();
  const recoveryUrl = `${baseUrl}/api/checkout-recovery/${row.recovery_token}`;
  const unsubscribeUrl = `${baseUrl}/api/newsletter/unsubscribe?email=${encodeURIComponent(email)}`;

  try {
    const result = await sendRecoveryEmail({
      to: email,
      productKey,
      priceCents: Number(row.price_cents),
      address,
      recoveryUrl,
      unsubscribeUrl,
    });

    if (!result.success) {
      throw new Error(result.error || "send failed");
    }

    await db.execute(sql`
      UPDATE cart_abandonment_recoveries
      SET status = 'sent',
          email_message_id = ${result.messageId || null},
          sent_at = NOW(),
          updated_at = NOW()
      WHERE stripe_session_id = ${stripeSessionId}
    `);
    console.log(`[cart-recovery] Sent ${productKey} → ${email} (session ${stripeSessionId})`);
  } catch (err: any) {
    // Terminal failure vs retryable failure:
    //   - If BullMQ has more attempts left, roll back to 'queued' so the
    //     retry re-enters cleanly (and the lease reclaim in the CAS lock
    //     covers worker crashes).
    //   - On the final attempt, mark 'failed' so admin stats reflect a
    //     true delivery outcome (matches the `failed` column in
    //     getRecoveryStats — otherwise that count would always be zero).
    const exhausted =
      !!attempt && attempt.attemptsMade >= Math.max(1, attempt.maxAttempts) - 1;
    await db.execute(sql`
      UPDATE cart_abandonment_recoveries
      SET status = ${exhausted ? "failed" : "queued"},
          error_message = ${String(err?.message || err).slice(0, 1000)},
          updated_at = NOW()
      WHERE stripe_session_id = ${stripeSessionId}
    `);
    throw err;
  }
}

/**
 * Click-handler: token → fresh Stripe Checkout Session URL.
 * Mints a new session because the original is dead (Stripe expires Checkout
 * Sessions after 24h, and a recovery email may sit in an inbox far longer).
 * Returns null if the token is unknown or the session can't be built.
 */
export async function buildFreshCheckoutSession(
  token: string,
  stripe: Stripe,
): Promise<{ url: string; newSessionId: string } | null> {
  const r: any = await db.execute(sql`
    SELECT stripe_session_id, email, product_key, price_cents, metadata_snapshot
    FROM cart_abandonment_recoveries
    WHERE recovery_token = ${token}
    LIMIT 1
  `);
  const rows = rowsOf(r);
  if (rows.length === 0) return null;
  const row = rows[0];

  const productKey = row.product_key as ProductKey;
  const cfg = PRODUCT_REGISTRY[productKey];
  if (!cfg) return null;

  const priceCents = Number(row.price_cents);
  const email = String(row.email);
  const originalSessionId = String(row.stripe_session_id);
  const meta = (row.metadata_snapshot || {}) as Record<string, string>;
  const address = meta.address || meta.addressScored || null;

  const baseUrl = getBaseUrl();
  const builtMetadata = cfg.buildMetadata({
    originalMetadata: meta,
    recoveryToken: token,
    originalSessionId,
  });
  const session = await stripe.checkout.sessions.create({
    mode: cfg.checkoutMode,
    payment_method_types: ["card"],
    line_items: [cfg.buildLineItem({ priceCents, address })],
    customer_email: email,
    allow_promotion_codes: true,
    success_url: `${baseUrl}${cfg.successPath("{CHECKOUT_SESSION_ID}").replace("%7BCHECKOUT_SESSION_ID%7D", "{CHECKOUT_SESSION_ID}")}`,
    cancel_url: `${baseUrl}${cfg.cancelPath}`,
    metadata: builtMetadata,
    // For subscription mode, also stamp the same metadata on the created
    // subscription so downstream tier-write fulfillment can identify it.
    // Pro: preserve the trial window so a recovered checkout matches
    // /api/create-subscription semantics (hasTrial=true in original
    // metadata → re-apply trial_period_days from TIERS).
    ...(cfg.checkoutMode === "subscription"
      ? {
          subscription_data: {
            metadata: builtMetadata,
            ...(productKey === "pro_subscription" &&
            String(meta.hasTrial || "").toLowerCase() === "true" &&
            TIERS.pro.trialDays > 0
              ? { trial_period_days: TIERS.pro.trialDays }
              : {}),
          },
        }
      : {}),
  });

  // Record the click + the new session id for attribution.
  await db.execute(sql`
    UPDATE cart_abandonment_recoveries
    SET recovery_clicked_at = COALESCE(recovery_clicked_at, NOW()),
        recovered_purchase_session_id = ${session.id},
        updated_at = NOW()
    WHERE recovery_token = ${token}
  `);

  return { url: session.url || `${baseUrl}/pricing`, newSessionId: session.id };
}

/**
 * Admin stats — counts by status over a window. Used by the admin email
 * panel to show "abandoned / sent / clicked / suppressed" at a glance.
 */
export async function getRecoveryStats(windowDays = 30): Promise<{
  windowDays: number;
  totals: { queued: number; sent: number; opened: number; suppressed: number; failed: number; clicked: number; converted: number };
  byProduct: Array<{ productKey: string; sent: number; opened: number; clicked: number; suppressed: number; converted: number }>;
}> {
  // Conversion = a recovered_purchase_session_id that became a completed
  // purchase in one of the fulfillment tables:
  //   - report_purchases (memo/bundle/cleanbi-tier)
  //   - sba_lender_pack_purchases (SBA + bundle's SBA half)
  //   - enrollments (doctrine_academy, joined via users.email)
  // EXISTS subqueries keep the join unioned and cheap on small recovery
  // cardinality.
  const convertedExpr = sql`
    COUNT(*) FILTER (
      WHERE recovered_purchase_session_id IS NOT NULL
        AND (
          EXISTS (
            SELECT 1 FROM report_purchases rp
            WHERE rp.stripe_checkout_session_id = recovered_purchase_session_id
              AND rp.status = 'completed'
          )
          OR EXISTS (
            SELECT 1 FROM sba_lender_pack_purchases sba
            WHERE sba.stripe_session_id = recovered_purchase_session_id
              AND sba.status = 'completed'
          )
          OR (
            car.product_key = 'doctrine_academy'
            AND EXISTS (
              SELECT 1 FROM enrollments e
              JOIN users u ON u.id = e.user_id
              WHERE LOWER(u.email) = car.email
                AND e.course_id = 'doctrine-academy'
                AND e.enrolled_at >= car.created_at
            )
          )
          OR (
            -- Pro subscription conversion: the user landed on a paid tier
            -- (pro/business/enterprise) AND the tier write happened after
            -- this recovery row was created. Mirrors the same-product
            -- suppression anchor so attribution is symmetric.
            car.product_key = 'pro_subscription'
            AND EXISTS (
              SELECT 1 FROM users u
              WHERE LOWER(u.email) = car.email
                AND u.subscription_tier IN ('pro', 'business', 'enterprise')
                AND COALESCE(u.subscription_updated_at, u.created_at) >= car.created_at
            )
          )
        )
    ) AS converted
  `;

  // Open tracking: email_log.status is updated to 'opened' by the Resend
  // webhook (server/routes/resend-webhook.ts) keyed by message_id. We join
  // on car.email_message_id and check status='opened' (terminal status set
  // by Resend's email.opened event). Source column equals 'cart_abandonment_recovery'
  // — the canonical key for this template family in email_log
  // (email_log schema exposes `source`, not `template`).
  const openedExpr = sql`
    COUNT(*) FILTER (
      WHERE car.email_message_id IS NOT NULL
        AND EXISTS (
          SELECT 1 FROM email_log el
          WHERE el.message_id = car.email_message_id
            AND el.status = 'opened'
        )
    ) AS opened
  `;

  const totalsRes: any = await db.execute(sql`
    SELECT
      COUNT(*) FILTER (WHERE status = 'queued')      AS queued,
      COUNT(*) FILTER (WHERE status = 'sent')        AS sent,
      COUNT(*) FILTER (WHERE status = 'suppressed')  AS suppressed,
      COUNT(*) FILTER (WHERE status = 'failed')      AS failed,
      COUNT(*) FILTER (WHERE recovery_clicked_at IS NOT NULL) AS clicked,
      ${openedExpr},
      ${convertedExpr}
    FROM cart_abandonment_recoveries car
    WHERE created_at > NOW() - (${windowDays} || ' days')::interval
  `);
  const totalsRow = rowsOf(totalsRes)[0] || {};

  const byProductRes: any = await db.execute(sql`
    SELECT
      product_key,
      COUNT(*) FILTER (WHERE status = 'sent') AS sent,
      COUNT(*) FILTER (WHERE recovery_clicked_at IS NOT NULL) AS clicked,
      COUNT(*) FILTER (WHERE status = 'suppressed') AS suppressed,
      ${openedExpr},
      ${convertedExpr}
    FROM cart_abandonment_recoveries car
    WHERE created_at > NOW() - (${windowDays} || ' days')::interval
    GROUP BY product_key
    ORDER BY sent DESC
  `);

  return {
    windowDays,
    totals: {
      queued: Number(totalsRow.queued || 0),
      sent: Number(totalsRow.sent || 0),
      opened: Number(totalsRow.opened || 0),
      suppressed: Number(totalsRow.suppressed || 0),
      failed: Number(totalsRow.failed || 0),
      clicked: Number(totalsRow.clicked || 0),
      converted: Number(totalsRow.converted || 0),
    },
    byProduct: rowsOf(byProductRes).map((r) => ({
      productKey: String(r.product_key),
      sent: Number(r.sent || 0),
      opened: Number(r.opened || 0),
      clicked: Number(r.clicked || 0),
      suppressed: Number(r.suppressed || 0),
      converted: Number(r.converted || 0),
    })),
  };
}
