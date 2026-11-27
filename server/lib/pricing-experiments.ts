/**
 * Pricing Experiments — server-side A/B testing for tier prices.
 *
 * Lifecycle:
 *   1. Admin creates an experiment + variants (e.g. control: $149/mo,
 *      treatment_a: $129/mo) and flips status='active'.
 *   2. Visitor hits /api/pricing/experiment. We look up the active experiment,
 *      deterministically bucket their wbh_cid (and persist the assignment),
 *      and return the merged tier prices.
 *   3. Visitor clicks "Start trial" -> POST /api/create-subscription. Server
 *      re-reads their assignment, swaps the Stripe price ID + amount based on
 *      variant overrides, and stamps {experimentId, variantSlug} into Stripe
 *      session metadata. We also log a 'checkout_started' event.
 *   4. Stripe webhook fires checkout.session.completed -> we read the metadata
 *      back and log a 'checkout_paid' event with amount_total.
 *   5. Admin reads /api/admin/pricing-experiments/:id/stats for per-variant
 *      exposures, checkout_started, checkout_paid, conversion rate, AOV, RPV.
 *
 * Invariants:
 *   - At most one experiment with status='active' at a time. (Enforced in
 *     setExperimentStatus.) Mixing two pricing tests on the same surface is
 *     impossible to read.
 *   - Variant assignments are STICKY per visitorId. Once bucketed, the visitor
 *     stays in that variant for the experiment's lifetime — even after refresh
 *     or login. Switching variants mid-experiment would invalidate the readout.
 *   - Overrides are partial: omit a tier/interval and the base TIERS price +
 *     env-backed Stripe price ID is used as-is. This means an experiment can
 *     test only the Pro monthly price without affecting Business or annuals.
 *   - All writes are best-effort (try/catch + log). A logging or assignment
 *     failure must never break a checkout.
 */

import { db } from "../db";
import { eq, and, sql, desc } from "drizzle-orm";
import {
  pricingExperiments,
  pricingExperimentVariants,
  pricingExperimentAssignments,
  pricingExperimentEvents,
  type PricingExperiment,
  type PricingExperimentVariant,
  type PricingVariantOverrides,
} from "@shared/schema";
import crypto from "crypto";

export type IntervalKey = "month" | "year";

export interface ResolvedExperiment {
  experiment: PricingExperiment;
  variant: PricingExperimentVariant;
  overrides: PricingVariantOverrides;
}

/**
 * Returns the single active experiment + its variants, or null. We cache the
 * result for 60s so the hot path on every pricing page hit doesn't hammer the
 * DB. The cache is invalidated when status is mutated via setExperimentStatus.
 */
let cache: { at: number; value: { exp: PricingExperiment; variants: PricingExperimentVariant[] } | null } | null = null;
const CACHE_TTL_MS = 60_000;

export function invalidateExperimentCache(): void {
  cache = null;
}

export async function getActiveExperiment(): Promise<{
  exp: PricingExperiment;
  variants: PricingExperimentVariant[];
} | null> {
  const now = Date.now();
  if (cache && now - cache.at < CACHE_TTL_MS) return cache.value;

  const exps = await db
    .select()
    .from(pricingExperiments)
    .where(eq(pricingExperiments.status, "active"))
    .limit(1);

  if (exps.length === 0) {
    cache = { at: now, value: null };
    return null;
  }

  const exp = exps[0];
  // Always ORDER BY id so bucketVariant() walks weights in a deterministic
  // sequence across processes — Postgres row order is otherwise unspecified
  // and would let two app instances bucket the same visitor differently
  // before the assignment row's unique index resolves the race.
  const variants = await db
    .select()
    .from(pricingExperimentVariants)
    .where(eq(pricingExperimentVariants.experimentId, exp.id))
    .orderBy(pricingExperimentVariants.id);

  if (variants.length === 0) {
    cache = { at: now, value: null };
    return null;
  }

  cache = { at: now, value: { exp, variants } };
  return cache.value;
}

/**
 * Deterministic bucketing: SHA-256(experimentSlug + ':' + visitorId) -> uint
 * mod sumOfWeights, then walk the variant weight buckets. Same visitor + same
 * experiment always lands in the same variant, so sticky assignment works
 * even if we lose the DB row (e.g. pre-write race). The DB row is the
 * source of truth for analytics, but the hash gives us idempotency.
 */
export function bucketVariant(
  experimentSlug: string,
  visitorId: string,
  variants: PricingExperimentVariant[],
): PricingExperimentVariant {
  const totalWeight = variants.reduce((s, v) => s + Math.max(0, v.weight), 0);
  if (totalWeight <= 0) {
    // All weights zero — fall back to control if present, else first.
    const control = variants.find((v) => v.slug === "control");
    return control ?? variants[0];
  }
  const h = crypto.createHash("sha256").update(`${experimentSlug}:${visitorId}`).digest();
  // Take first 4 bytes as uint32 to avoid bigint juggling.
  const n = h.readUInt32BE(0) % totalWeight;
  let acc = 0;
  for (const v of variants) {
    acc += Math.max(0, v.weight);
    if (n < acc) return v;
  }
  return variants[variants.length - 1];
}

/**
 * Look up (or create + persist) a sticky assignment for this visitor on the
 * currently active experiment. Returns null if no experiment is active.
 *
 * We use ON CONFLICT DO NOTHING so concurrent first-hit requests from the
 * same visitor land on the same row (the unique index on (experimentId,
 * visitorId) is the lock). Whichever request wins the insert race, the
 * deterministic hash guarantees they all computed the same variant.
 */
export async function getOrAssignVariant(
  visitorId: string,
  userId?: string | null,
): Promise<ResolvedExperiment | null> {
  if (!visitorId) return null;
  const active = await getActiveExperiment();
  if (!active) return null;
  const { exp, variants } = active;

  // Existing assignment?
  const existing = await db
    .select()
    .from(pricingExperimentAssignments)
    .where(
      and(
        eq(pricingExperimentAssignments.experimentId, exp.id),
        eq(pricingExperimentAssignments.visitorId, visitorId),
      ),
    )
    .limit(1);

  let variantSlug: string;
  if (existing.length > 0) {
    variantSlug = existing[0].variantSlug;
    // Backfill userId once they authenticate so we can stitch sessions.
    if (userId && !existing[0].userId) {
      try {
        await db
          .update(pricingExperimentAssignments)
          .set({ userId })
          .where(eq(pricingExperimentAssignments.id, existing[0].id));
      } catch (err: any) {
        console.error("[pricing-exp] backfill userId failed:", err?.message);
      }
    }
  } else {
    const variant = bucketVariant(exp.slug, visitorId, variants);
    variantSlug = variant.slug;
    try {
      await db.insert(pricingExperimentAssignments).values({
        experimentId: exp.id,
        variantSlug,
        visitorId,
        userId: userId || null,
      }).onConflictDoNothing();
      // Re-read in case a concurrent request won the insert race with a
      // different (older) bucketing result. The deterministic hash makes this
      // unlikely, but variants list could have been edited mid-flight.
      const reread = await db
        .select()
        .from(pricingExperimentAssignments)
        .where(
          and(
            eq(pricingExperimentAssignments.experimentId, exp.id),
            eq(pricingExperimentAssignments.visitorId, visitorId),
          ),
        )
        .limit(1);
      if (reread.length > 0) variantSlug = reread[0].variantSlug;
    } catch (err: any) {
      console.error("[pricing-exp] assignment insert error:", err?.message);
    }
  }

  const variant = variants.find((v) => v.slug === variantSlug) ?? variants[0];
  return { experiment: exp, variant, overrides: variant.overrides ?? {} };
}

/**
 * Resolve a tier's effective Stripe price ID + display amount under the
 * resolved variant. Caller passes the env-backed defaults; we override only
 * what the variant explicitly sets.
 */
export function resolveTierPricing(
  resolved: ResolvedExperiment | null,
  tierId: string,
  interval: IntervalKey,
  defaults: { displayCents: number; stripePriceId?: string },
): { displayCents: number; stripePriceId?: string; variantSlug?: string } {
  if (!resolved) return defaults;
  const tierOverrides = resolved.overrides[tierId];
  const intervalOverride = tierOverrides?.[interval];
  if (!intervalOverride) return { ...defaults, variantSlug: resolved.variant.slug };
  return {
    displayCents: intervalOverride.displayCents ?? defaults.displayCents,
    stripePriceId: intervalOverride.stripePriceId ?? defaults.stripePriceId,
    variantSlug: resolved.variant.slug,
  };
}

/**
 * Record an event. Fire-and-forget — we never let a logging failure break
 * the user-facing flow (checkout, page load, etc.).
 */
export async function recordEvent(input: {
  experimentId: number;
  variantSlug: string;
  eventType: "exposure" | "checkout_started" | "checkout_paid";
  visitorId?: string | null;
  userId?: string | null;
  surface?: string | null;
  tierId?: string | null;
  intervalKey?: IntervalKey | null;
  amountCents?: number | null;
  stripeSessionId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await db.insert(pricingExperimentEvents).values({
      experimentId: input.experimentId,
      variantSlug: input.variantSlug,
      visitorId: input.visitorId ?? null,
      userId: input.userId ?? null,
      eventType: input.eventType,
      surface: input.surface ?? null,
      tierId: input.tierId ?? null,
      intervalKey: input.intervalKey ?? null,
      amountCents: input.amountCents ?? null,
      stripeSessionId: input.stripeSessionId ?? null,
      metadata: input.metadata ?? null,
    });
  } catch (err: any) {
    console.error(`[pricing-exp] recordEvent ${input.eventType} failed:`, err?.message);
  }
}

/**
 * Find an experiment + variant by Stripe session id. Used by the webhook to
 * attribute checkout_paid back to the right cohort without trusting metadata
 * alone (we cross-check the previously recorded checkout_started row).
 */
export async function findEventBySessionId(stripeSessionId: string) {
  if (!stripeSessionId) return null;
  const rows = await db
    .select()
    .from(pricingExperimentEvents)
    .where(
      and(
        eq(pricingExperimentEvents.stripeSessionId, stripeSessionId),
        eq(pricingExperimentEvents.eventType, "checkout_started"),
      ),
    )
    .orderBy(desc(pricingExperimentEvents.createdAt))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Per-variant readout: exposures, checkouts started, checkouts paid, paid
 * conversion rate (paid / exposures), revenue, RPV (revenue per visitor),
 * AOV (revenue per paid checkout). All driven by raw event rows; no derived
 * tables to keep stale.
 */
export interface VariantStats {
  variantSlug: string;
  variantLabel: string;
  weight: number;
  visitors: number;          // distinct visitorIds with an exposure
  exposures: number;
  checkoutsStarted: number;
  checkoutsPaid: number;
  paidConversionRate: number; // paid / visitors
  revenueCents: number;
  rpvCents: number;           // revenue / visitors
  aovCents: number;           // revenue / paid
}

export async function getExperimentStats(experimentId: number): Promise<VariantStats[]> {
  const variants = await db
    .select()
    .from(pricingExperimentVariants)
    .where(eq(pricingExperimentVariants.experimentId, experimentId));

  const r = await db.execute(sql`
    SELECT
      variant_slug,
      COUNT(DISTINCT CASE WHEN event_type='exposure' THEN visitor_id END)::int AS visitors,
      COUNT(*) FILTER (WHERE event_type='exposure')::int AS exposures,
      COUNT(*) FILTER (WHERE event_type='checkout_started')::int AS checkouts_started,
      COUNT(*) FILTER (WHERE event_type='checkout_paid')::int AS checkouts_paid,
      COALESCE(SUM(amount_cents) FILTER (WHERE event_type='checkout_paid'), 0)::bigint AS revenue_cents
    FROM pricing_experiment_events
    WHERE experiment_id = ${experimentId}
    GROUP BY variant_slug
  `);
  const rows: any[] = (r as any).rows ?? r ?? [];
  const byVariant = new Map<string, any>();
  for (const row of rows) byVariant.set(row.variant_slug, row);

  return variants.map((v): VariantStats => {
    const row = byVariant.get(v.slug) ?? {};
    const visitors = Number(row.visitors ?? 0);
    const paid = Number(row.checkouts_paid ?? 0);
    const revenueCents = Number(row.revenue_cents ?? 0);
    return {
      variantSlug: v.slug,
      variantLabel: v.label,
      weight: v.weight,
      visitors,
      exposures: Number(row.exposures ?? 0),
      checkoutsStarted: Number(row.checkouts_started ?? 0),
      checkoutsPaid: paid,
      paidConversionRate: visitors > 0 ? paid / visitors : 0,
      revenueCents,
      rpvCents: visitors > 0 ? Math.round(revenueCents / visitors) : 0,
      aovCents: paid > 0 ? Math.round(revenueCents / paid) : 0,
    };
  });
}

/**
 * Status mutator with the "only one active" invariant + cache busting.
 * Setting status='active' will pause any other currently-active experiment
 * (we never silently run two concurrent tests on the same surface).
 */
export async function setExperimentStatus(
  id: number,
  status: "draft" | "active" | "paused" | "concluded",
): Promise<void> {
  if (status === "active") {
    await db.update(pricingExperiments)
      .set({ status: "paused", updatedAt: new Date() })
      .where(and(eq(pricingExperiments.status, "active"), sql`id <> ${id}`));
  }
  const updates: any = { status, updatedAt: new Date() };
  if (status === "active") updates.startedAt = sql`COALESCE(started_at, NOW())`;
  if (status === "concluded") updates.endedAt = new Date();
  await db.update(pricingExperiments).set(updates).where(eq(pricingExperiments.id, id));
  invalidateExperimentCache();
}
