/**
 * Deal Alerts digest email — fires when scan-job finds NEW matches against
 * a user's buy box. Mirrors the watchlist digest visual style and includes
 * the standard AAdvantage cross-sell footer.
 */

import crypto from "crypto";
import { sendEmail } from "../resend-client";

const AADVANTAGE_LINK = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

const BASE_URL =
  process.env.BASE_URL ||
  (process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : "https://washbizhub.com");

export interface DealAlertMatchSummary {
  listingId: string;
  sourceTable: "marketplace_listings" | "equipment_listings";
  title: string;
  city: string | null;
  state: string | null;
  price: number | null;
  score: number;
  reasons: string[];
  buyBoxName: string;
}

export interface DealAlertDigestPayload {
  to: string;
  firstName: string | null;
  userId: string;
  matches: DealAlertMatchSummary[];
}

export function makeDealAlertUnsubscribeToken(userId: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    // Fail closed — never sign with a hardcoded fallback.
    throw new Error("SESSION_SECRET is required to sign Deal Alert unsubscribe tokens");
  }
  const sig = crypto.createHmac("sha256", secret).update(`deal-alerts:${userId}`).digest("hex").slice(0, 24);
  return `${userId}.${sig}`;
}

export function verifyDealAlertUnsubscribeToken(token: string): string | null {
  if (!token || !token.includes(".")) return null;
  const [userId, sig] = token.split(".");
  if (!userId || !sig) return null;
  const expected = makeDealAlertUnsubscribeToken(userId).split(".")[1];
  if (sig.length !== expected.length) return null;
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  } catch {
    return null;
  }
  return userId;
}

function listingUrl(m: DealAlertMatchSummary): string {
  if (m.sourceTable === "equipment_listings") {
    return `${BASE_URL}/equipment-marketplace?listing=${encodeURIComponent(m.listingId)}`;
  }
  return `${BASE_URL}/laundromat-listings?listing=${encodeURIComponent(m.listingId)}`;
}

function priceLabel(p: number | null): string {
  if (p == null) return "Price on request";
  return `$${Number(p).toLocaleString()}`;
}

function buildHtml(payload: DealAlertDigestPayload): string {
  const greeting = payload.firstName ? `Hi ${payload.firstName},` : "Hi there,";
  const unsubUrl = payload.userId
    ? `${BASE_URL}/api/deal-alerts/unsubscribe?token=${encodeURIComponent(makeDealAlertUnsubscribeToken(payload.userId))}`
    : `${BASE_URL}/account/subscription`;

  const cards = payload.matches.map(m => {
    const loc = [m.city, m.state].filter(Boolean).join(", ") || "Location TBD";
    const reasonLi = m.reasons.slice(0, 3).map(r => `<li style="font-size:13px;color:#555;margin-bottom:3px;">${r}</li>`).join("");
    return `
      <div style="border:1px solid #eee;border-radius:8px;padding:18px;margin-bottom:14px;">
        <div style="display:flex;justify-content:space-between;align-items:start;gap:12px;flex-wrap:wrap;">
          <div style="flex:1 1 60%;">
            <div style="font-size:11px;color:#999;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px;">${m.buyBoxName}</div>
            <div style="font-size:16px;font-weight:bold;color:#0A1628;line-height:1.3;">${m.title}</div>
            <div style="font-size:13px;color:#666;margin-top:4px;">${loc}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:16px;font-weight:bold;color:#0A1628;">${priceLabel(m.price)}</div>
            <div style="background:#C8A661;color:#0A1628;padding:2px 10px;border-radius:4px;font-weight:bold;font-size:12px;display:inline-block;margin-top:4px;">Match ${m.score}</div>
          </div>
        </div>
        ${reasonLi ? `<ul style="margin:10px 0 0;padding-left:18px;">${reasonLi}</ul>` : ""}
        <div style="margin-top:12px;">
          <a href="${listingUrl(m)}" style="color:#C8A661;font-weight:bold;text-decoration:none;font-size:13px;margin-right:14px;">View listing &rarr;</a>
          <a href="${BASE_URL}/cleanbi-map?address=${encodeURIComponent([m.title, loc].filter(Boolean).join(' '))}" style="color:#0A1628;font-weight:bold;text-decoration:none;font-size:13px;">Score with CLEANBI</a>
        </div>
      </div>
    `;
  }).join("");

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>New deals match your buy box</title></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#333;margin:0;padding:0;background:#f5f5f5;">
  <div style="max-width:600px;margin:0 auto;background:#fff;">
    <div style="background:#0A1628;color:#C8A661;padding:36px 20px;text-align:center;border-bottom:4px solid #C8A661;">
      <div style="font-size:24px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;">WashBizHub</div>
      <div style="color:#fff;font-size:13px;opacity:0.85;margin-top:6px;">DEAL ALERTS</div>
    </div>
    <div style="padding:30px 24px;">
      <p style="font-size:15px;color:#333;margin:0 0 16px;">${greeting}</p>
      <p style="font-size:14px;color:#555;line-height:1.6;margin:0 0 22px;">
        ${payload.matches.length === 1 ? "A new listing" : `${payload.matches.length} new listings`} just hit the market that match your buy box. Move fast — good deals don't stay listed long.
      </p>
      ${cards}
      <div style="background:#0A1628;color:#fff;padding:24px 20px;text-align:center;border-radius:8px;margin-top:28px;">
        <div style="font-size:16px;font-weight:bold;margin-bottom:6px;">Need capital to close?</div>
        <div style="font-size:13px;opacity:0.85;margin-bottom:14px;">AAdvantage gets WashBizHub members factory-direct equipment pricing + financing built into the quote.</div>
        <a href="${AADVANTAGE_LINK}" style="background:#C8A661;color:#0A1628;padding:11px 22px;text-decoration:none;border-radius:5px;font-weight:bold;display:inline-block;">Talk to AAdvantage</a>
      </div>
    </div>
    <div style="padding:18px 20px;text-align:center;font-size:12px;color:#999;background:#fafafa;border-top:1px solid #eee;">
      &copy; ${new Date().getFullYear()} WashBizHub. <a href="${BASE_URL}/deal-alerts" style="color:#C8A661;">Manage your buy boxes</a>${payload.userId ? ` · <a href="${unsubUrl}" style="color:#C8A661;">Unsubscribe</a>` : ""}
    </div>
  </div>
</body></html>`;
}

export async function sendDealAlertDigestEmail(payload: DealAlertDigestPayload): Promise<boolean> {
  if (!payload.to || payload.matches.length === 0) return false;
  const subject = payload.matches.length === 1
    ? `New deal match: ${payload.matches[0].title}`
    : `${payload.matches.length} new deals match your buy box`;
  const result = await sendEmail({
    to: payload.to,
    from: "WashBizHub Deal Alerts <alerts@washbizhub.com>",
    subject,
    html: buildHtml(payload),
    source: "deal_alert_digest",
  });
  if (!result?.success) {
    console.error("[Deal Alerts] Email send failed for", payload.to, result?.error);
    return false;
  }
  return true;
}
