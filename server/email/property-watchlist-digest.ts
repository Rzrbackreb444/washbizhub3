import crypto from "crypto";
import { sendEmail } from "../resend-client";

const AADVANTAGE_LINK = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

const BASE_URL =
  process.env.BASE_URL ||
  (process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : "https://washbizhub.com");

export interface WatchlistPropertySummary {
  propertyId: number;
  name: string;
  address: string;
  currentScore: number | null;
  currentGrade: string | null;
  previousScore: number | null;
  previousGrade: string | null;
  scoreDelta: number | null;
  competitorCount: number | null;
  competitorDelta: number | null;
}

export interface WatchlistDigestPayload {
  to: string;
  firstName: string | null;
  userId: string;
  properties: WatchlistPropertySummary[];
}

/**
 * Token for one-click unsubscribe — HMAC-signed with SESSION_SECRET so we don't
 * need to store per-email tokens in the DB. Expires implicitly when the secret
 * rotates.
 */
export function makeWatchlistUnsubscribeToken(userId: string): string {
  const secret = process.env.SESSION_SECRET || "fallback-watchlist-secret";
  const sig = crypto.createHmac("sha256", secret).update(`watchlist:${userId}`).digest("hex").slice(0, 24);
  return `${userId}.${sig}`;
}

export function verifyWatchlistUnsubscribeToken(token: string): string | null {
  if (!token || !token.includes(".")) return null;
  const [userId, sig] = token.split(".");
  if (!userId || !sig) return null;
  const expected = makeWatchlistUnsubscribeToken(userId).split(".")[1];
  if (sig.length !== expected.length) return null;
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  } catch {
    return null;
  }
  return userId;
}

function deltaBadge(delta: number | null, suffix = ""): string {
  if (delta === null || delta === 0) return `<span style="color:#666;font-size:13px;">no change</span>`;
  const up = delta > 0;
  const color = up ? "#22C55E" : "#EF4444";
  const arrow = up ? "▲" : "▼";
  return `<span style="color:${color};font-weight:bold;font-size:13px;">${arrow} ${Math.abs(delta)}${suffix}</span>`;
}

function gradePill(grade: string | null): string {
  if (!grade) return "";
  const colors: Record<string, string> = { A: "#22C55E", B: "#A3E635", C: "#FBBF24", D: "#F97316", F: "#EF4444" };
  const bg = colors[grade.charAt(0).toUpperCase()] || "#C8A661";
  return `<span style="background:${bg};color:#0A1628;padding:2px 10px;border-radius:4px;font-weight:bold;font-size:12px;">${grade}</span>`;
}

function buildHtml(payload: WatchlistDigestPayload): string {
  const greeting = payload.firstName ? `Hi ${payload.firstName},` : "Hi there,";
  const unsubToken = makeWatchlistUnsubscribeToken(payload.userId);
  const unsubUrl = `${BASE_URL}/api/watchlist/unsubscribe?token=${encodeURIComponent(unsubToken)}`;

  const propertyCards = payload.properties.map((p) => `
    <div style="border:1px solid #eee;border-radius:8px;padding:18px;margin-bottom:14px;">
      <div style="display:flex;justify-content:space-between;align-items:start;gap:12px;flex-wrap:wrap;margin-bottom:8px;">
        <div>
          <div style="font-size:16px;font-weight:bold;color:#0A1628;">${p.name}</div>
          <div style="font-size:13px;color:#666;margin-top:2px;">${p.address}</div>
        </div>
        <div>${gradePill(p.currentGrade)}</div>
      </div>
      <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px;border-top:1px solid #f5f5f5;padding-top:10px;">
        <tr>
          <td style="font-size:13px;color:#666;">CLEANBI score</td>
          <td style="text-align:right;font-size:15px;font-weight:bold;color:#0A1628;">
            ${p.currentScore ?? "—"} ${p.scoreDelta !== null ? deltaBadge(p.scoreDelta) : ""}
          </td>
        </tr>
        ${p.competitorCount !== null ? `<tr>
          <td style="font-size:13px;color:#666;padding-top:6px;">Nearby competitors</td>
          <td style="text-align:right;font-size:15px;font-weight:bold;color:#0A1628;padding-top:6px;">
            ${p.competitorCount} ${p.competitorDelta !== null ? deltaBadge(p.competitorDelta) : ""}
          </td>
        </tr>` : ""}
      </table>
      <a href="${BASE_URL}/my-laundromat?propertyId=${p.propertyId}" style="display:inline-block;margin-top:12px;color:#C8A661;font-weight:bold;text-decoration:none;font-size:13px;">Open in My Laundromat &rarr;</a>
    </div>
  `).join("");

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Your Weekly Watchlist</title></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#333;margin:0;padding:0;background:#f5f5f5;">
  <div style="max-width:600px;margin:0 auto;background:#fff;">
    <div style="background:#0A1628;color:#C8A661;padding:36px 20px;text-align:center;border-bottom:4px solid #C8A661;">
      <div style="font-size:24px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;">WashBizHub</div>
      <div style="color:#fff;font-size:13px;opacity:0.85;margin-top:6px;">YOUR WEEKLY WATCHLIST</div>
    </div>
    <div style="padding:30px 24px;">
      <p style="font-size:15px;color:#333;margin:0 0 16px;">${greeting}</p>
      <p style="font-size:14px;color:#555;line-height:1.6;margin:0 0 22px;">
        Here's what changed at your saved laundromat${payload.properties.length === 1 ? "" : "s"} this week. We re-ran CLEANBI for each location and checked the competitor radar.
      </p>
      ${propertyCards}
      <div style="background:#0A1628;color:#fff;padding:24px 20px;text-align:center;border-radius:8px;margin-top:28px;">
        <div style="font-size:16px;font-weight:bold;margin-bottom:6px;">Need capital or new equipment?</div>
        <div style="font-size:13px;opacity:0.85;margin-bottom:14px;">AAdvantage gets WashBizHub members factory-direct pricing on Dexter & Continental Girbau — financing built in.</div>
        <a href="${AADVANTAGE_LINK}" style="background:#C8A661;color:#0A1628;padding:11px 22px;text-decoration:none;border-radius:5px;font-weight:bold;display:inline-block;">Talk to AAdvantage</a>
      </div>
    </div>
    <div style="padding:18px 20px;text-align:center;font-size:12px;color:#999;background:#fafafa;border-top:1px solid #eee;">
      &copy; ${new Date().getFullYear()} WashBizHub. <a href="${unsubUrl}" style="color:#C8A661;">Unsubscribe from watchlist emails</a>
    </div>
  </div>
</body></html>`;
}

export async function sendWatchlistDigestEmail(payload: WatchlistDigestPayload): Promise<boolean> {
  if (!payload.to || payload.properties.length === 0) return false;
  const subject = payload.properties.length === 1
    ? `Your weekly watchlist: ${payload.properties[0].name}`
    : `Your weekly watchlist: ${payload.properties.length} properties`;
  const result = await sendEmail({
    to: payload.to,
    from: "WashBizHub Watchlist <watchlist@washbizhub.com>",
    subject,
    html: buildHtml(payload),
    source: "watchlist_digest",
  });
  if (!result?.success) {
    console.error("[Watchlist Digest] send failed for", payload.to, result?.error);
    return false;
  }
  return true;
}
