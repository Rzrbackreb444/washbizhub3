/**
 * One-time claim nonces for post-Stripe-checkout verification.
 *
 * Problem: putting a durable `accessToken` in a success URL makes the URL a
 * permanent bearer credential — anyone who sees the URL can replay the claim.
 *
 * Solution: embed a *separate* short-lived, single-use `claimNonce` in the
 * success URL instead.  On first use the nonce is consumed (deleted) and the
 * deliverable is returned in the HTTP response body.  The durable `accessToken`
 * (for /my-reports re-downloads) stays in the DB and is never placed in a URL.
 *
 * Two-stage API because we need the Stripe session ID (unknown until after
 * stripe.checkout.sessions.create() returns) inside the stored payload, but
 * the nonce must appear in the success_url BEFORE the session is created:
 *
 *   1. createNonceValue()           — generate random bytes; embed in success_url
 *   2. storeClaimNonce(nonce, ...)  — call AFTER stripe.checkout.sessions.create()
 *      to persist {type, stripeSessionId} in Redis
 *   3. consumeClaimNonce(nonce)     — called at verify; deletes on first use
 *
 * Storage: Redis with 1-hour TTL.  Falls back to an in-process Map so
 * development environments without Redis still work.
 */

import { randomBytes } from "crypto";
import { getRedis } from "../redis-connection";

interface NoncePayload {
  type: "sba" | "cleanbi_addon" | "report";
  stripeSessionId: string;
  createdAt: number;
}

// In-process fallback for environments without Redis
const localNonces = new Map<string, { payload: NoncePayload; expiresAt: number }>();
const NONCE_TTL_SECONDS = 3600; // 1 hour — covers any redirect delay

function pruneLocalNonces() {
  const now = Date.now();
  for (const [key, entry] of localNonces.entries()) {
    if (entry.expiresAt <= now) localNonces.delete(key);
  }
}

/**
 * Stage 1: generate a random nonce string to embed in the Stripe success URL.
 * Call this BEFORE stripe.checkout.sessions.create() so you can include it
 * in success_url.  The nonce has no storage yet at this point.
 */
export function createNonceValue(): string {
  return randomBytes(32).toString("hex");
}

/**
 * Stage 2: persist the nonce → {type, stripeSessionId} mapping in Redis.
 * Call this AFTER stripe.checkout.sessions.create() returns so you have the
 * real Stripe session ID.  The entry expires after 1 hour.
 */
export async function storeClaimNonce(
  nonce: string,
  type: NoncePayload["type"],
  stripeSessionId: string,
): Promise<void> {
  const payload: NoncePayload = { type, stripeSessionId, createdAt: Date.now() };
  const redisKey = `claim_nonce:${nonce}`;

  const client = getRedis();
  if (client) {
    try {
      await client.set(redisKey, JSON.stringify(payload), { EX: NONCE_TTL_SECONDS });
      return;
    } catch (err) {
      console.warn("[claimNonce] Redis write failed, falling back to in-process Map:", err);
    }
  }

  pruneLocalNonces();
  localNonces.set(nonce, { payload, expiresAt: Date.now() + NONCE_TTL_SECONDS * 1000 });
}

/**
 * Consume a claim nonce.  Returns the payload when valid, null otherwise.
 * Single-use: the nonce is deleted on the first successful consume.
 * The caller MUST additionally verify that payload.stripeSessionId matches
 * the session_id URL param to prevent nonce-swapping attacks.
 */
export async function consumeClaimNonce(nonce: string): Promise<NoncePayload | null> {
  if (!nonce || nonce.length < 32) return null;
  const redisKey = `claim_nonce:${nonce}`;

  const client = getRedis();
  if (client) {
    try {
      const raw = await client.getDel(redisKey);
      if (!raw) return null;
      const payload = JSON.parse(raw) as NoncePayload;
      if (payload.createdAt + NONCE_TTL_SECONDS * 1000 < Date.now()) return null;
      return payload;
    } catch (err) {
      console.warn("[claimNonce] Redis read failed, falling back to in-process Map:", err);
    }
  }

  pruneLocalNonces();
  const entry = localNonces.get(nonce);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    localNonces.delete(nonce);
    return null;
  }
  localNonces.delete(nonce);
  return entry.payload;
}
