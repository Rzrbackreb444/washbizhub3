/**
 * ANALYTICS EVENTS — single fire-and-forget helper for writing rows
 * into the `analytics_events` table.
 *
 * Used by:
 *  - /api/analytics/track route (frontend events forwarded via useTrackEvent)
 *  - server-side checkout creators (logs `checkout_session_created`)
 *  - Stripe webhook (logs `purchase_completed`)
 *
 * Failures are intentionally swallowed — analytics MUST never break a
 * checkout, fulfillment, or user-facing request. Errors are console-logged
 * so they show up in Sentry / log aggregation without bubbling up.
 */

import { db } from "../db";
import { analyticsEvents } from "@shared/schema";
import type { CleanbiOfferId } from "@shared/cleanbi-offers";
import { scrubAnalyticsMeta, isValidAddressFingerprint, valueContainsPii } from "./scrub-analytics-meta";

export type AnalyticsCategory =
  | "acquisition"
  | "engagement"
  | "revenue"
  | "content"
  | "tools"
  | "email";

export interface LogEventInput {
  event: string;
  category?: AnalyticsCategory | string | null;
  userId?: string | null;
  sessionId?: string | null;
  page?: string | null;
  meta?: Record<string, unknown> | null;
}

export type CleanbiFunnelEvent =
  | "address_validated"
  | "paywall_viewed"
  | "report_checkout_started"
  | "report_unlocked"
  | "report_refund_issued";

/**
 * Insert one analytics event. Fire-and-forget — never throws.
 * Returns void so callers don't accidentally try to await its result.
 *
 * All string fields (event, category, userId, sessionId, page) are scrubbed
 * with valueContainsPii before the row is written. meta is recursively scrubbed
 * with scrubAnalyticsMeta. This centralises the PII invariant so future call
 * sites cannot accidentally bypass it — even callers that already scrub their
 * own fields get idempotent double protection at no cost.
 *
 * If the event name itself appears to contain PII (e.g. "buyer@example.com"
 * supplied by a malicious client), the row is dropped entirely and a warning
 * is logged to prevent PII from being stored in the primary-key equivalent.
 */
export function logEvent(input: LogEventInput): void {
  // Run async without awaiting so the caller's response path isn't slowed.
  void (async () => {
    try {
      const rawEvent = input.event.slice(0, 120);
      // Drop the row if the event name looks like PII — it would be stored as
      // the primary identifier of the row and cannot be safely replaced.
      if (valueContainsPii(rawEvent)) {
        console.warn(`[analytics] logEvent: event name appears to contain PII — row dropped`);
        return;
      }
      await db.insert(analyticsEvents).values({
        event: rawEvent,
        category: scrubCleanbiStr(input.category),
        userId: scrubCleanbiStr(input.userId),
        sessionId: scrubCleanbiStr(input.sessionId),
        page: scrubCleanbiStr(input.page),
        meta: input.meta ? (scrubAnalyticsMeta(input.meta) as Record<string, unknown>) : null,
      });
    } catch (err: any) {
      console.error(`[analytics] logEvent failed:`, err?.message);
    }
  })();
}

export type LogCleanbiEventArgs = {
  event: CleanbiFunnelEvent;
  offerId?: CleanbiOfferId | string | null;
  userId?: string | null;
  sessionId?: string | null;
  page?: string | null;
  addressFingerprint?: string | null;
  funnel?: string | null;
  /** Paid-gate rollout mode at event time ("off" | "shadow" | "on") so shadow traffic can be compared with paid traffic. */
  gateMode?: string | null;
  extraMeta?: Record<string, unknown>;
};

/**
 * Strict per-event allowlist of permitted `extraMeta` keys for each
 * `CleanbiFunnelEvent`. Only keys present in the set for the given event
 * are included in the persisted meta row; all unrecognised keys — including
 * free-text fields that could carry raw addresses or emails under an
 * innocuous name — are silently dropped.
 *
 * Extend this allowlist when a new safe, non-PII field is needed for an
 * event. Never add open-ended string fields without explicit scrubbing.
 */
const CLEANBI_EXTRA_META_ALLOWLIST: Record<CleanbiFunnelEvent, ReadonlySet<string>> = {
  address_validated:       new Set(["analysisAvailable", "cached"]),
  paywall_viewed:          new Set([]),
  report_checkout_started: new Set(["reportType", "stripeSessionId"]),
  report_unlocked:         new Set(["stripeSessionId", "amountCents"]),
  report_refund_issued:    new Set([]),
};

/**
 * Build the `meta` object that logCleanbiEvent persists. Exported so
 * tests can assert the shape without touching the database.
 *
 * Privacy contract:
 *  - `extraMeta` is filtered through a strict per-event allowlist so only
 *    explicitly declared, non-PII keys survive. Unrecognised keys — including
 *    any free-text field that could carry a raw address or email — are dropped
 *    regardless of their name or value. This replaces the previous
 *    regex-based deny-list approach for extraMeta, which could miss
 *    address forms like "12B Main St" or spelled-number addresses.
 *  - Canonical fields (offerId, addressFingerprint, funnel, gateMode) are
 *    written last so extraMeta can never override them.
 *  - Canonical string fields are scrubbed with valueContainsPii as a
 *    second defence against UTM-sourced PII in funnel/gateMode/offerId.
 */
export function buildCleanbiEventMeta(
  args: LogCleanbiEventArgs,
): Record<string, unknown> {
  // Filter extraMeta through the strict per-event allowlist.
  const allowedKeys = CLEANBI_EXTRA_META_ALLOWLIST[args.event] ?? new Set<string>();
  const safeExtra: Record<string, unknown> = {};
  if (args.extraMeta) {
    for (const [k, v] of Object.entries(args.extraMeta)) {
      if (!allowedKeys.has(k)) continue; // unknown key — drop silently
      // Only accept scalar primitives. Objects and arrays are rejected outright
      // — they could contain nested PII that the scalar checks below would miss.
      if (v !== null && typeof v === "object") continue;
      if (Array.isArray(v)) continue;
      // Apply value-based PII guard to string values even when the key is
      // explicitly allowlisted. This blocks `reportType: "buyer@example.com"` or
      // any allowlisted string field carrying unexpected PII content.
      if (typeof v === "string" && valueContainsPii(v)) continue;
      safeExtra[k] = v;
    }
  }

  // Validate addressFingerprint: must not contain email or street-address
  // patterns. The argument is documented as an opaque server-generated hash;
  // if a raw address accidentally reaches this field, drop it rather than
  // persisting PII under a "safe" key name.
  // Accept ONLY the exact format produced by createCleanbiAddressFingerprint:
  // SHA-256 of normalised address, hex-encoded, first 32 lowercase chars.
  // Anything that doesn't match (including raw addresses, emails, or empty
  // strings) is dropped to null rather than persisted under a "safe" key.
  const rawFingerprint = args.addressFingerprint ?? null;
  const safeFingerprint =
    rawFingerprint && isValidAddressFingerprint(rawFingerprint) ? rawFingerprint : null;

  return {
    // extraMeta first — canonical fields written after so they cannot be overridden
    ...safeExtra,
    offerId: scrubCleanbiStr(args.offerId),
    addressFingerprint: safeFingerprint,
    funnel: scrubCleanbiStr(args.funnel),
    gateMode: scrubCleanbiStr(args.gateMode),
  };
}

/**
 * Scrub a single scalar string field before persisting it in an analytics row.
 * Returns null when the value is absent or contains email / street-address PII.
 * Exported so tests can verify that userId, sessionId, page, and canonical
 * extraMeta string fields are all protected without needing a live database.
 */
export function scrubCleanbiStr(s: string | null | undefined): string | null {
  if (s == null) return null;
  return valueContainsPii(s) ? null : s;
}

export function logCleanbiEvent(args: LogCleanbiEventArgs): void {
  // Scrub userId, sessionId, and page — all can carry client-supplied strings
  // that might contain an email or raw address. These fields go directly into
  // the analytics_events row alongside meta, so they are PII sinks too.
  logEvent({
    event: `cleanbi_${args.event}`,
    category: "tools",
    userId: scrubCleanbiStr(args.userId),
    sessionId: scrubCleanbiStr(args.sessionId),
    page: scrubCleanbiStr(args.page),
    meta: buildCleanbiEventMeta(args),
  });
}

/**
 * Convenience: log that a Stripe Checkout Session was just created. Call
 * this immediately after `stripe.checkout.sessions.create()` in any
 * checkout endpoint so we can measure click → Stripe redirect conversion.
 */
export function logCheckoutSessionCreated(args: {
  product: string;
  amountCents?: number | null;
  currency?: string | null;
  userId?: string | null;
  sessionId?: string | null;
  page?: string | null;
  stripeSessionId?: string | null;
  funnel?: string | null;
  extraMeta?: Record<string, unknown>;
}): void {
  // Scrub all client-controlled string fields. `funnel` is sourced from the
  // UTM body (parseUtmFromBody) and could carry email or raw-address PII.
  // userId/sessionId/page are persisted directly in the analytics_events row.
  // `extraMeta` is recursively scrubbed — call sites (e.g. buyer-bundle) pass
  // raw email/address there; the scrubber removes them before the row lands.
  const safeExtra = args.extraMeta
    ? (scrubAnalyticsMeta(args.extraMeta) as Record<string, unknown>)
    : {};
  logEvent({
    event: "checkout_session_created",
    category: "revenue",
    userId: scrubCleanbiStr(args.userId),
    sessionId: scrubCleanbiStr(args.sessionId),
    page: scrubCleanbiStr(args.page),
    meta: {
      product: args.product,
      amountCents: args.amountCents ?? null,
      currency: args.currency ?? "usd",
      stripeSessionId: args.stripeSessionId ?? null,
      funnel: scrubCleanbiStr(args.funnel),
      ...safeExtra,
    },
  });
}

/**
 * Convenience: log a paid purchase (called from the Stripe webhook on
 * `checkout.session.completed`). Closes the funnel: clicked →
 * checkout_session_created → purchase_completed.
 */
export function logPurchaseCompleted(args: {
  product: string;
  amountCents: number;
  currency?: string | null;
  userId?: string | null;
  stripeSessionId?: string | null;
  /** Deprecated compatibility field. Never persisted to analytics metadata. */
  email?: string | null;
  funnel?: string | null;
  extraMeta?: Record<string, unknown>;
}): void {
  // Scrub funnel — sourced from Stripe session metadata which was originally
  // populated from client-controlled UTM input. extraMeta is recursively
  // scrubbed via scrubAnalyticsMeta so any raw email/address passed there
  // (e.g. from webhook replay paths) is stripped before the row is written.
  const safeExtra = args.extraMeta
    ? (scrubAnalyticsMeta(args.extraMeta) as Record<string, unknown>)
    : {};
  logEvent({
    event: "purchase_completed",
    category: "revenue",
    userId: scrubCleanbiStr(args.userId),
    meta: {
      product: args.product,
      amountCents: args.amountCents,
      currency: args.currency ?? "usd",
      stripeSessionId: args.stripeSessionId ?? null,
      funnel: scrubCleanbiStr(args.funnel),
      ...safeExtra,
    },
  });
}
