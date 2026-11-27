// P4.4 — Resend webhook receiver. Updates email_log row status as Resend
// fires email.sent / email.delivered / email.bounced / email.complained /
// email.opened. Verifies the svix-style signature so attackers can't forge
// "delivered" rows for emails we never sent.
//
// Webhook setup (one-time):
//   1. Resend dashboard → Webhooks → Add Endpoint
//   2. URL: https://washbizhub.com/api/webhooks/resend
//   3. Events: email.sent, email.delivered, email.bounced, email.complained, email.opened
//   4. Copy the signing secret (`whsec_…`) into env var RESEND_WEBHOOK_SECRET.
//
// Security: if RESEND_WEBHOOK_SECRET is missing, the route returns 503 — never
// silently accepts unsigned payloads (forgery vector).
import type { Request, Response } from "express";
import crypto from "crypto";
import { db } from "../db";
import { sql } from "drizzle-orm";

// 5-minute clock-skew tolerance — also rejects replay attacks beyond that.
const SVIX_TIMESTAMP_TOLERANCE_MS = 5 * 60 * 1000;

function verifySvixSignature(
  rawBody: string,
  headers: Record<string, string | string[] | undefined>,
  secretRaw: string,
): boolean {
  const id = headers["svix-id"];
  const timestamp = headers["svix-timestamp"];
  const signatureHeader = headers["svix-signature"];

  if (typeof id !== "string" || typeof timestamp !== "string" || typeof signatureHeader !== "string") {
    return false;
  }

  // Reject replays: timestamp is unix seconds.
  const tsMs = parseInt(timestamp, 10) * 1000;
  if (Number.isNaN(tsMs) || Math.abs(Date.now() - tsMs) > SVIX_TIMESTAMP_TOLERANCE_MS) {
    return false;
  }

  // Resend secrets are stored as `whsec_<base64>` — strip the prefix.
  const base64Secret = secretRaw.startsWith("whsec_") ? secretRaw.slice(6) : secretRaw;
  let key: Buffer;
  try {
    key = Buffer.from(base64Secret, "base64");
  } catch {
    return false;
  }

  const signedPayload = `${id}.${timestamp}.${rawBody}`;
  const expectedSig = crypto.createHmac("sha256", key).update(signedPayload).digest("base64");

  // Header format: "v1,<base64> v1,<base64> …" — any one matching is sufficient.
  return signatureHeader.split(" ").some((sig) => {
    const [, b64] = sig.split(",");
    if (!b64) return false;
    try {
      const a = Buffer.from(b64, "base64");
      const b = Buffer.from(expectedSig, "base64");
      if (a.length !== b.length) return false;
      return crypto.timingSafeEqual(a, b);
    } catch {
      return false;
    }
  });
}

// Map Resend event types → our status column. Anything we don't recognize is
// stored verbatim so future Resend event types still show up in the log.
function eventToStatus(event: string): string {
  switch (event) {
    case "email.sent": return "sent";
    case "email.delivered": return "delivered";
    case "email.bounced": return "bounced";
    case "email.complained": return "complained";
    case "email.opened": return "opened";
    case "email.clicked": return "clicked";
    case "email.delivery_delayed": return "delayed";
    default: return event.replace(/^email\./, "").slice(0, 32);
  }
}

export async function handleResendWebhook(req: Request, res: Response): Promise<void> {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) {
    // Don't 200 unsigned — that would let anyone POST fake delivery rows.
    console.error("[resend-webhook] RESEND_WEBHOOK_SECRET not set — rejecting webhook (set env var to enable)");
    res.status(503).json({ error: "webhook_not_configured" });
    return;
  }

  // express.raw() leaves req.body as a Buffer.
  const rawBody = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : String(req.body || "");

  if (!verifySvixSignature(rawBody, req.headers as any, secret)) {
    console.error("[resend-webhook] signature verification failed");
    res.status(401).json({ error: "invalid_signature" });
    return;
  }

  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    res.status(400).json({ error: "invalid_json" });
    return;
  }

  const event = payload?.type as string | undefined;
  const messageId = payload?.data?.email_id as string | undefined;
  if (!event || !messageId) {
    // Acknowledge so Resend doesn't retry forever, but log for debugging.
    console.warn("[resend-webhook] payload missing type or email_id:", JSON.stringify(payload).slice(0, 200));
    res.status(200).json({ ok: true, ignored: true });
    return;
  }

  const status = eventToStatus(event);
  const bounceReason: string | undefined = payload?.data?.bounce?.message
    || payload?.data?.complaint?.feedback_type
    || undefined;

  try {
    // UPDATE-only — never INSERT here. If we don't already have the row from
    // sendEmail, this event is for a message we didn't send (or the row was
    // pruned), and we don't want webhook traffic to seed the table.
    await db.execute(sql`
      UPDATE email_log
      SET status = ${status},
          last_event_at = NOW(),
          error_message = COALESCE(${bounceReason || null}, error_message)
      WHERE message_id = ${messageId}
    `);
    console.log(`[resend-webhook] ${event} → ${messageId} (${status})`);
  } catch (err: any) {
    console.error(`[resend-webhook] DB update failed for ${messageId}:`, err?.message || err);
    // Still 200 — we don't want Resend to retry a row we couldn't update.
  }

  res.status(200).json({ ok: true });
}
