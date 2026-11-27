/**
 * Transactional SMS notifications — memo-ready, SBA-pack-ready, deal alerts.
 *
 * Wraps the existing low-level `sendSMS()` from twilio-client with three
 * higher-level senders that:
 *   1. Resolve the recipient phone from the users table by userId OR email.
 *   2. Honor TCPA consent: never send unless `users.sms_opt_in = true`.
 *   3. Build a short (~150-char) branded message with a deep link.
 *   4. Always include "Reply STOP to unsubscribe" — required for any
 *      transactional/promotional SMS to U.S. recipients.
 *   5. Fail-soft: any error logs and returns false; never throws into the
 *      caller's email-send / fulfillment path.
 *
 * The Twilio number is provisioned out-of-band; until TWILIO_ACCOUNT_SID +
 * TWILIO_AUTH_TOKEN + TWILIO_PHONE_NUMBER (or the Replit Twilio connector)
 * are live, sendSMS() returns success:false and these helpers no-op cleanly.
 */
import { eq } from "drizzle-orm";
import { db } from "../db";
import { users } from "@shared/schema";
import { sendSMS } from "./twilio-client";

const STOP_FOOTER = "Reply STOP to unsubscribe.";

function getBaseUrl(): string {
  return (
    process.env.BASE_URL ||
    (process.env.REPLIT_DEV_DOMAIN
      ? process.env.REPLIT_DEV_DOMAIN.startsWith("http")
        ? process.env.REPLIT_DEV_DOMAIN
        : `https://${process.env.REPLIT_DEV_DOMAIN}`
      : "https://washbizhub.com")
  );
}

interface RecipientLookup {
  /** Internal user id (preferred when known). */
  userId?: string | null;
  /** Buyer email — used as fallback to find the row for anonymous Stripe buyers. */
  email?: string | null;
}

interface ResolvedRecipient {
  userId: string;
  phone: string;
  optedIn: boolean;
}

/**
 * Resolve a phone number + opt-in status from a user id and/or email.
 * Strategy: try userId FIRST (authoritative), then fall back to email
 * lookup if no row was found. This matters for anonymous Stripe buyers —
 * the memo/SBA flows pass both a (possibly null) userId AND the buyer
 * email; we must never skip SMS just because the userId was empty or
 * stale when an opted-in account exists under that email.
 *
 * Returns null when no matching user exists OR no phone is on file.
 * The opt-in flag is returned alongside so callers can log "skipped:
 * not opted in" for analytics.
 */
async function resolveRecipient(lookup: RecipientLookup): Promise<ResolvedRecipient | null> {
  const { userId, email } = lookup;
  if (!userId && !email) return null;

  const select = (where: any) =>
    db
      .select({ id: users.id, phone: users.phone, smsOptIn: users.smsOptIn })
      .from(users)
      .where(where)
      .limit(1);

  let row: { id: string; phone: string | null; smsOptIn: boolean } | undefined;
  if (userId) {
    [row] = await select(eq(users.id, userId));
  }
  if (!row && email) {
    [row] = await select(eq(users.email, email));
  }
  if (!row || !row.phone) return null;
  return { userId: row.id, phone: row.phone, optedIn: !!row.smsOptIn };
}

/** Internal helper: gate on opt-in and dispatch. */
async function dispatch(
  recipient: ResolvedRecipient | null,
  body: string,
  tag: string,
): Promise<boolean> {
  if (!recipient) {
    console.log(`[sms:${tag}] skipped — no phone on file`);
    return false;
  }
  if (!recipient.optedIn) {
    console.log(`[sms:${tag}] skipped — user ${recipient.userId} has not opted in (TCPA)`);
    return false;
  }
  const fullBody = body.endsWith(STOP_FOOTER) ? body : `${body} ${STOP_FOOTER}`;
  try {
    const r = await sendSMS({ to: recipient.phone, body: fullBody });
    if (r.success) {
      console.log(`[sms:${tag}] sent → user=${recipient.userId} sid=${r.messageSid}`);
      return true;
    }
    // Most common reason in dev: Twilio not configured yet. Quiet success path.
    console.log(`[sms:${tag}] not sent: ${r.error}`);
    return false;
  } catch (err: any) {
    console.error(`[sms:${tag}] error:`, err?.message || err);
    return false;
  }
}

/** SMS: "Your Acquisition Memo for {address} is ready." */
export async function sendMemoReadySms(args: {
  userId?: string | null;
  email?: string | null;
  address: string;
  slug: string;
  shareToken?: string | null;
  recommendation: "BUY" | "PASS" | "NEGOTIATE";
}): Promise<boolean> {
  const recipient = await resolveRecipient({ userId: args.userId, email: args.email });
  const baseUrl = getBaseUrl();
  const tokenQs = args.shareToken ? `?t=${encodeURIComponent(args.shareToken)}` : "";
  // Truncate address aggressively — SMS is char-budget-constrained.
  const shortAddr = args.address.length > 60 ? args.address.slice(0, 57) + "…" : args.address;
  const body =
    `WashBizHub: Your Acquisition Memo for ${shortAddr} is ready (${args.recommendation}). ` +
    `Open: ${baseUrl}/acquisition-memo/${args.slug}${tokenQs}`;
  return dispatch(recipient, body, "memo_ready");
}

/** SMS: "Your SBA Lender Pack for {address} is ready." */
export async function sendSbaPackReadySms(args: {
  userId?: string | null;
  email?: string | null;
  address: string;
}): Promise<boolean> {
  const recipient = await resolveRecipient({ userId: args.userId, email: args.email });
  const baseUrl = getBaseUrl();
  const shortAddr = args.address.length > 70 ? args.address.slice(0, 67) + "…" : args.address;
  const body =
    `WashBizHub: Your SBA Lender Pack for ${shortAddr} is ready. ` +
    `Open: ${baseUrl}/my-reports`;
  return dispatch(recipient, body, "sba_pack_ready");
}

/** SMS: "X new deals matched your buy box." Sent in addition to the email digest. */
export async function sendDealAlertSms(args: {
  userId?: string | null;
  email?: string | null;
  matchCount: number;
  topMatchTitle?: string | null;
}): Promise<boolean> {
  const recipient = await resolveRecipient({ userId: args.userId, email: args.email });
  const baseUrl = getBaseUrl();
  const top = args.topMatchTitle
    ? ` Top match: ${args.topMatchTitle.slice(0, 60)}.`
    : "";
  const plural = args.matchCount === 1 ? "deal" : "deals";
  const body =
    `WashBizHub Deal Alert: ${args.matchCount} new ${plural} match your buy box.${top} ` +
    `Open: ${baseUrl}/laundromat-listings`;
  return dispatch(recipient, body, "deal_alert");
}
