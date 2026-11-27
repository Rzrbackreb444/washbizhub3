// Day-5 Pro trial nudge — fires when a user is 5 days into their 7-day
// free trial and hasn't generated a meaningful artifact yet (no CLEANBI
// PDF, no memo, no saved analyses). Lifecycle cron in server/index.ts
// scans nightly and calls this.
//
// One send per user per trial — `sent_lifecycle_emails` table prevents
// re-sends if cron runs twice or the user re-enters trial later.
//
// Wrapped in shared branded layout (server/email/_layout.ts).

import { sendEmail } from "../resend-client";
import { wrapEmail } from "./_layout";

function escHtml(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const BASE = "https://washbizhub.com";

export async function sendProTrialDay5Email(args: {
  to: string;
  firstName?: string;
  trialEndsAt: Date;
}): Promise<boolean> {
  const { to, firstName, trialEndsAt } = args;
  if (!to) return false;
  const name = firstName ? escHtml(firstName) : "there";
  const daysLeft = Math.max(1, Math.ceil((trialEndsAt.getTime() - Date.now()) / (24 * 3600 * 1000)));

  const subject = `${daysLeft} days left on your Pro trial — here's the fastest win`;
  const inner = `
    <div style="padding:28px 24px 8px; text-align:center;">
      <h1 style="color:#C8A661; margin:0 0 6px; font-size:22px;">${daysLeft} days left on your Pro trial</h1>
      <p style="color:#94a3b8; margin:0; font-size:14px;">Make it pay before it converts.</p>
    </div>
    <div style="padding:8px 24px 24px;">
      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 18px;">
        Hi ${name} — most Pro members get their first 10× moment in under 30 minutes. If you haven't yet, here's the order I'd run on your trial today:
      </p>
      <ol style="color:#ffffffcc; font-size:14px; line-height:1.7; padding-left:18px; margin:0 0 24px;">
        <li><strong style="color:#C8A661;">Generate one Acquisition Memo</strong> on a deal you're actively considering — this alone is the $495/yr value of Pro.</li>
        <li><strong style="color:#C8A661;">Save a buy box</strong> in Deal Alerts — every 4 hours we email you matches.</li>
        <li><strong style="color:#C8A661;">Run CLEANBI on 3 listings</strong> you've been on the fence about. The grade gap will surprise you.</li>
      </ol>
      <div style="text-align:center; margin:24px 0;">
        <a href="${BASE}/acquisition-memo-landing" style="display:inline-block; background:#C8A661; color:#09152B; padding:14px 32px; border-radius:6px; text-decoration:none; font-weight:700; font-size:15px;">Generate Your First Memo →</a>
      </div>
      <p style="color:#ffffff99; font-size:13px; line-height:1.6; margin:0;">
        Trial cancels in one click — no card hold, no surprise charge. We only earn the renewal if Pro actually changed how you decide.
      </p>
    </div>
  `;

  const html = wrapEmail(inner, {
    preheader: `${daysLeft} days left — three moves to get Pro to pay for itself before it converts.`,
    unsubscribeUrl: `${BASE}/account/notifications`,
    footerNote: `Reply to this email if anything's blocking you. — Nick`,
  });

  try {
    await sendEmail({ to, subject, html, source: "lifecycle_pro_trial_day5" });
    return true;
  } catch (err: any) {
    console.error("[email] pro-trial-day-5 FAILED:", err?.message);
    return false;
  }
}
