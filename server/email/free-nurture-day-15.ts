// Free-tier long-term nurture, fired around day 15-30 after signup.
// Targets: free-tier users who DID try the product (have at least one
// claim or analysis) but haven't paid. Different from dormancy (which
// targets never-tried users at day 3-14).
//
// Goal: re-engage with a fresh angle (deal alerts, simulator, group deals)
// and a clear "credits or Pro" path. Single send per user ever.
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

export async function sendFreeNurtureDay15Email(args: {
  to: string;
  firstName?: string;
}): Promise<boolean> {
  const { to, firstName } = args;
  if (!to) return false;
  const name = firstName ? escHtml(firstName) : "there";

  const subject = `3 things you haven't tried yet (you'd probably like #2)`;

  const inner = `
    <div style="padding:32px;">
      <h1 style="color:#C8A661; margin:0 0 22px; font-size:22px;">3 things you haven't tried</h1>

      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 18px;">Hey ${name},</p>
      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 18px;">
        You've poked around — that's a great start. Most of our power users tell us these three are what made the platform "click":
      </p>

      <div style="background:#0F2138; border:1px solid #ffffff15; border-radius:8px; padding:18px; margin:0 0 14px;">
        <p style="color:#C8A661; font-weight:700; font-size:13px; margin:0 0 6px; letter-spacing:0.5px;">1 · DEAL SIMULATOR</p>
        <p style="color:#ffffffcc; font-size:14px; line-height:1.6; margin:0 0 10px;">
          Watch a year of cash flow run on any address — DCF, DSCR, IRR in 10 seconds.
        </p>
        <a href="${BASE}/simulator" style="color:#2BB5B2; text-decoration:none; font-weight:600; font-size:13px;">Try the simulator →</a>
      </div>

      <div style="background:#0F2138; border:1px solid #C8A661; border-radius:8px; padding:18px; margin:0 0 14px;">
        <p style="color:#C8A661; font-weight:700; font-size:13px; margin:0 0 6px; letter-spacing:0.5px;">2 · DEAL ALERTS (PRO)</p>
        <p style="color:#ffffffcc; font-size:14px; line-height:1.6; margin:0 0 10px;">
          Save your buy box once. Get emailed the moment a matching listing hits the market — often before your competition sees it.
        </p>
        <a href="${BASE}/deal-alerts" style="color:#C8A661; text-decoration:none; font-weight:600; font-size:13px;">Set up your buy box →</a>
      </div>

      <div style="background:#0F2138; border:1px solid #ffffff15; border-radius:8px; padding:18px; margin:0 0 18px;">
        <p style="color:#C8A661; font-weight:700; font-size:13px; margin:0 0 6px; letter-spacing:0.5px;">3 · THE COMMUNITY</p>
        <p style="color:#ffffffcc; font-size:14px; line-height:1.6; margin:0 0 10px;">
          89,000-operator buying power on equipment, financing, and supplies. Free to browse.
        </p>
        <a href="${BASE}/community" style="color:#2BB5B2; text-decoration:none; font-weight:600; font-size:13px;">Explore the community →</a>
      </div>

      <p style="color:#ffffffcc; font-size:14px; line-height:1.6; margin:0 0 16px;">
        When you're ready to go all-in: Pro is <strong style="color:#fff;">$149/mo</strong> (or $124/mo billed annually) and unlocks unlimited CLEANBI, 5 acquisition memos a month, dashboards, and the alerts above.
      </p>

      <div style="text-align:center; margin:18px 0 0;">
        <a href="${BASE}/pricing?intent=nurture15" style="display:inline-block; padding:12px 28px; background:#C8A661; color:#0A1628; text-decoration:none; border-radius:8px; font-weight:700; font-size:14px;">
          See what Pro unlocks →
        </a>
      </div>
    </div>`;

  const html = wrapEmail(inner, {
    preheader: `Deal simulator · alerts · group deals — 3 free things to try`,
    unsubscribeUrl: `${BASE}/account/notifications`,
  });

  const r = await sendEmail({ to, subject, html, source: "lifecycle_free_nurture_day15" });
  return r.success === true;
}
