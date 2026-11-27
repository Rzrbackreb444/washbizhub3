/**
 * STRIPE METADATA BUILDER — single source for what we attach to every
 * Stripe Session / Subscription / PaymentIntent we create.
 *
 * Why this exists:
 *  - We want every Stripe object to carry `product`, `funnel`, `userId`,
 *    and any UTM attribution so revenue is sliceable in the Stripe dashboard
 *    by ad campaign, by funnel, by product line, by user.
 *  - Stripe enforces hard limits: each metadata value ≤ 500 chars, ≤ 50 keys
 *    per object, all values must be strings. This helper enforces those so
 *    callers don't accidentally throw a 400 from Stripe with bad metadata.
 *
 * Usage:
 *   import { buildStripeMetadata } from "./lib/stripe-metadata";
 *   const metadata = buildStripeMetadata({
 *     product: "cleanbi_credit_pack",
 *     funnel: "fb_ad_cleanbi_49",
 *     userId: req.user?.id ?? null,
 *     utm: req.body.utm,            // { utm_source, utm_medium, utm_campaign, ... }
 *     extras: { reportId, addressHash },
 *   });
 *   await stripe.checkout.sessions.create({ ...rest, metadata });
 */

const STRIPE_VALUE_LIMIT = 500;
const STRIPE_KEY_LIMIT = 50;

/**
 * Returns the consent_collection block to spread into a Stripe Checkout
 * session creation, gated on STRIPE_REQUIRE_TOS=true.
 *
 * When enabled, Stripe forces the customer to actively accept Terms of
 * Service on the hosted checkout page (in addition to our own AuthModal
 * checkbox). Stripe records the acceptance timestamp, IP, and user-agent
 * on the session — pulled later via webhook for legal evidence.
 *
 * Requires a Terms-of-Service URL configured in the Stripe Dashboard
 * (Settings → Public details). If the URL is missing, Stripe rejects the
 * session create call with a 400 — so we env-gate this rather than turn
 * it on universally and break checkout for misconfigured tenants.
 */
export function getStripeConsent() {
  if (process.env.STRIPE_REQUIRE_TOS !== "true") return {};
  return {
    consent_collection: { terms_of_service: "required" as const },
  };
}

export interface UtmInput {
  funnel?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  referrer?: string;
}

export interface BuildStripeMetadataInput {
  /** Canonical product key — e.g. "cleanbi_credit_pack", "membership_pro", "equipment_vault_report". */
  product: string;
  /** Funnel slug — e.g. "fb_ad_cleanbi_49", "organic_pricing", "in_app_upgrade". Optional. */
  funnel?: string;
  /** Logged-in user id. Pass `null`/`undefined` for anonymous; we record "anonymous". */
  userId?: string | null;
  /** UTM attribution object (typically forwarded from `readUtmAttribution()` on the client). */
  utm?: UtmInput | null;
  /** Anything else product-specific (reportId, listingId, seats, etc.). Coerced to strings. */
  extras?: Record<string, string | number | boolean | null | undefined>;
}

function clip(value: unknown): string {
  if (value === null || value === undefined) return "";
  const s = typeof value === "string" ? value : String(value);
  if (s.length <= STRIPE_VALUE_LIMIT) return s;
  return s.slice(0, STRIPE_VALUE_LIMIT);
}

/**
 * Build Stripe-safe metadata. Always-present keys: `product`, `userId`.
 * `funnel` defaults to "direct" so every session is attributable.
 * Empty values are dropped so we don't waste any of the 50-key budget.
 */
export function buildStripeMetadata(input: BuildStripeMetadataInput): Record<string, string> {
  const { product, funnel, userId, utm, extras } = input;

  const raw: Record<string, string> = {
    product: clip(product || "unknown"),
    funnel: clip(funnel || utm?.funnel || "direct"),
    userId: clip(userId || "anonymous"),
  };

  if (utm) {
    if (utm.utm_source) raw.utm_source = clip(utm.utm_source);
    if (utm.utm_medium) raw.utm_medium = clip(utm.utm_medium);
    if (utm.utm_campaign) raw.utm_campaign = clip(utm.utm_campaign);
    if (utm.utm_term) raw.utm_term = clip(utm.utm_term);
    if (utm.utm_content) raw.utm_content = clip(utm.utm_content);
    if (utm.referrer) raw.referrer = clip(utm.referrer);
  }

  if (extras) {
    for (const [k, v] of Object.entries(extras)) {
      if (v === null || v === undefined || v === "") continue;
      raw[k] = clip(v);
    }
  }

  // Enforce 50-key cap (Stripe will 400 above this). Keep our canonical keys
  // and drop the tail of `extras` if a caller went wild.
  const keys = Object.keys(raw);
  if (keys.length <= STRIPE_KEY_LIMIT) return raw;

  const trimmed: Record<string, string> = {};
  for (const k of keys.slice(0, STRIPE_KEY_LIMIT)) trimmed[k] = raw[k];
  return trimmed;
}

/**
 * Helper for routes that receive UTM attribution in the request body.
 * Validates and shapes it into our internal UtmInput type.
 */
export function parseUtmFromBody(body: unknown): UtmInput | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const nested = (b.utm && typeof b.utm === "object" ? b.utm : {}) as Record<string, unknown>;
  const out: UtmInput = {};
  for (const k of [
    "funnel",
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "referrer",
  ] as const) {
    // Prefer top-level value, fall back to nested utm.{k}. Supports both shapes:
    //  (a) { ...readUtmAttribution() } spread as top-level keys
    //  (b) { funnel, utm: { utm_source, utm_medium, ... } }
    const v = b[k] ?? nested[k];
    if (typeof v === "string" && v.trim()) out[k] = v.trim().slice(0, 500);
  }
  return Object.keys(out).length ? out : null;
}
