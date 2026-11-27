// Free-tier long-tail winback. Fires for free users 45-60 days post-signup
// who tried at least one tool but never converted to paid (no Memo, no SBA,
// no Pro). Different from:
//   - dormancy-first-run (3-14d, never tried)
//   - free-nurture-day-15 (15-30d, tried but quiet)
// One send per user ever; idempotent via sent_lifecycle_emails
// (kind=free_winback_day45).
//
// Strategy: at this distance the soft sells didn't land. Lead with a
// concrete risk frame + the marketing hook, then offer a single "buy a
// memo for this one deal" path with no commitment.
//
// Wrapped in branded navy/gold layout.

import { sendEmail } from "../resend-client";
import { wrapEmail } from "./_layout";

function escHtml(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const BASE = "https://washbizhub.com";

export async function sendFreeWinbackDay45Email(args: {
  to: string;
  firstName?: string;
}): Promise<boolean> {
  const { to, firstName } = args;
  if (!to) return false;
  const name = firstName ? escHtml(firstName) : "there";

  const subject = `Still searching for a laundromat? Don't fall into a money pit.`;

  const inner = `
    <div style="padding:32px;">
      <h1 style="color:#C8A661; margin:0 0 8px; font-size:22px;">Still searching for a laundromat to buy?</h1>
      <p style="color:#94a3b8; margin:0 0 22px; font-size:13px;">Run CLEANBI + the Deal Simulator before you sign. Buy with confidence.</p>

      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 18px;">
        Hey ${name},
      </p>
      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 18px;">
        You signed up a while back and explored a bit. We didn't want to keep poking — but we also know what happens next.
      </p>
      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 22px;">
        Most buyers have a deal in front of them right now. Maybe a broker pitched you. Maybe a friend-of-a-friend wants to sell. The seller's pro-forma always looks great. The lease always looks fine. The equipment always looks "newer."
      </p>

      <div style="background:#0F2138; border:1px solid #C8A661; border-radius:8px; padding:20px; margin:0 0 18px;">
        <h2 style="color:#C8A661; margin:0 0 10px; font-size:17px;">Run it through the gauntlet first.</h2>
        <p style="color:#ffffffcc; font-size:14px; line-height:1.7; margin:0 0 14px;">
          Three tools. One address. 5 minutes. Tells you whether to walk away or write the offer:
        </p>
        <ul style="color:#ffffffcc; font-size:14px; line-height:1.8; margin:0 0 16px; padding-left:20px;">
          <li><strong style="color:#fff;">CLEANBI</strong> — 17-factor location grade (from $39)</li>
          <li><strong style="color:#fff;">Deal Simulator</strong> — 10-year cash flow, DSCR, IRR (free)</li>
          <li><strong style="color:#fff;">Acquisition Memo</strong> — 15-section investment-grade decision doc ($129)</li>
        </ul>
        <a href="${BASE}/cleanbi-explorer?intent=winback45" style="display:inline-block; padding:12px 24px; background:#C8A661; color:#0A1628; text-decoration:none; border-radius:6px; font-weight:700; font-size:14px;">
          Score your deal now →
        </a>
      </div>

      <p style="color:#ffffffcc; font-size:14px; line-height:1.6; margin:0 0 14px; text-align:center;">
        The buyers who skip this step are the ones writing us in 6 months asking how to sell.
      </p>
      <p style="color:#ffffff99; font-size:13px; line-height:1.6; margin:0; text-align:center;">
        Don't fall into a money pit. Check with WashBizHub first.
      </p>
    </div>`;

  const html = wrapEmail(inner, {
    preheader: `Run your deal through the gauntlet before you sign`,
    unsubscribeUrl: `${BASE}/account/notifications`,
  });

  try {
    const r = await sendEmail({ to, subject, html, source: "free_winback_day45" });
    return r.success === true;
  } catch (err: any) {
    console.error("[email] free-winback-day-45 FAILED:", err?.message);
    return false;
  }
}
