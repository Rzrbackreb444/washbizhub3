// server/utils/webhook-cache.ts
//
// DB-backed Stripe webhook idempotency. Replaces the previous in-memory Map
// implementation so dedupe survives pod restarts and works across horizontally
// scaled instances. Backed by `stripe_webhook_events` (see shared/schema.ts)
// with a unique index on (provider, event_id).
//
// CONTRACT CHANGE (May 2026): both helpers are now async. Callers that used
// the sync API (`if (isEventProcessed(id))`) must `await` them. This is a
// breaking change but the only call sites in the repo are in
// server/index.ts (the main Stripe webhook dispatcher), which has been
// updated.
//
// We keep an in-process LRU cache as a hot-path optimization so repeat checks
// for the same event id within a single process don't hit the DB twice. The
// DB is the source of truth on cold-cache misses.

import { db } from "../db";
import { stripeWebhookEvents } from "@shared/schema";
import { and, eq, sql } from "drizzle-orm";

const HOT_CACHE = new Map<string, number>();
const HOT_CACHE_MAX = 5000;
const HOT_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes — DB is source of truth

function pruneHotCache(): void {
  if (HOT_CACHE.size <= HOT_CACHE_MAX) return;
  const cutoff = Date.now() - HOT_CACHE_TTL_MS;
  for (const [id, ts] of HOT_CACHE.entries()) {
    if (ts < cutoff) HOT_CACHE.delete(id);
    if (HOT_CACHE.size <= HOT_CACHE_MAX * 0.8) break;
  }
  // If we couldn't shrink enough by TTL, evict oldest insertion-ordered.
  if (HOT_CACHE.size > HOT_CACHE_MAX) {
    const overflow = HOT_CACHE.size - Math.floor(HOT_CACHE_MAX * 0.8);
    let i = 0;
    for (const id of HOT_CACHE.keys()) {
      if (i++ >= overflow) break;
      HOT_CACHE.delete(id);
    }
  }
}

/**
 * Returns true if this Stripe event id has already been processed.
 * Reads through the in-process hot cache first; falls back to the DB.
 */
export async function isEventProcessed(eventId: string): Promise<boolean> {
  if (!eventId) return false;
  if (HOT_CACHE.has(eventId)) {
    console.log(`⚠️ Duplicate webhook event detected (hot cache): ${eventId}`);
    return true;
  }
  const [row] = await db.select({ id: stripeWebhookEvents.id })
    .from(stripeWebhookEvents)
    .where(and(
      eq(stripeWebhookEvents.provider, "stripe"),
      eq(stripeWebhookEvents.eventId, eventId),
    ))
    .limit(1);
  if (row) {
    HOT_CACHE.set(eventId, Date.now());
    pruneHotCache();
    console.log(`⚠️ Duplicate webhook event detected (db): ${eventId}`);
    return true;
  }
  return false;
}

/**
 * Marks a Stripe event id as processed. Safe to call concurrently — duplicate
 * inserts are absorbed by the unique index. Callers should call this AFTER
 * the webhook handler has succeeded (Stripe will retry on a 5xx).
 *
 * Note: callers that grant credits via `grantIdempotent` from server/lib/credits.ts
 * do NOT need to also call this — that function reserves the event id inside
 * its own transaction. This helper is for non-credit-granting handlers
 * (subscription state changes, payouts, etc.) that still want replay safety.
 */
export async function markEventProcessed(eventId: string, eventType?: string): Promise<void> {
  if (!eventId) return;
  HOT_CACHE.set(eventId, Date.now());
  pruneHotCache();

  try {
    await db.insert(stripeWebhookEvents).values({
      provider: "stripe",
      eventId,
      eventType: eventType || null,
    }).onConflictDoNothing({
      target: [stripeWebhookEvents.provider, stripeWebhookEvents.eventId],
    });
  } catch (err: any) {
    // Unique violation is fine — another worker beat us to it. Anything else
    // we log but don't throw (we don't want webhook acknowledgment to fail
    // because the dedupe write hiccuped).
    const code = err?.code || err?.cause?.code;
    if (code !== "23505" && !/duplicate key/i.test(String(err?.message || ""))) {
      console.error(`[webhook-cache] markEventProcessed failed for ${eventId}:`, err?.message || err);
    }
  }
}
