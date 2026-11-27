// Trial ends TOMORROW — high-urgency final warning.
// Fires when a trialing user has < 30 hours left on their Pro trial.
// Lifecycle cron sends once per trial; idempotent via sent_lifecycle_emails.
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

export async function sendTrialEndsTomorrowEmail(args: {
  to: string;
  firstName?: string;
  trialEndsAt: Date;
}): Promise<boolean> {
  const { to, firstName, trialEndsAt } = args;
  if (!to) return false;
  const name = firstName ? escHtml(firstName) : "there";
  const hoursLeft = Math.max(1, Math.round((trialEndsAt.getTime() - Date.now()) / 3600_000));

  const subject = `Your Pro trial ends in ${hoursLeft}h — keep your reports`;

  const inner = `
    <div style="padding:28px 24px 8px; text-align:center;">
      <h1 style="color:#C8A661; margin:0 0 6px; font-size:22px;">${hoursLeft}h left on your Pro trial</h1>
    </div>
    <div style="padding:8px 24px 24px;">
      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 16px;">
        Hey ${name},
      </p>
      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 18px;">
        Your Pro trial ends in about <strong style="color:#fff;">${hoursLeft} hours</strong>. After that, your access to:
      </p>
      <ul style="color:#ffffffcc; font-size:15px; line-height:1.8; margin:0 0 22px; padding-left:20px;">
        <li>Unlimited CLEANBI runs on any address</li>
        <li>Acquisition Memos (5/mo)</li>
        <li>Deal Alerts on your buy box</li>
        <li>My Laundromat dashboard + saved analyses</li>
      </ul>
      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 22px;">
        …drops to free-tier limits. Keep it for <strong style="color:#fff;">$149/mo</strong> (or $124/mo billed annually — save $398/yr).
      </p>
      <div style="text-align:center; margin:24px 0;">
        <a href="${BASE}/pricing?intent=trial-end" style="display:inline-block; padding:14px 32px; background:#C8A661; color:#0A1628; text-decoration:none; border-radius:8px; font-weight:700; font-size:15px;">
          Stay on Pro →
        </a>
      </div>

      <div style="background:#0F2138; border:1px solid #ffffff22; border-radius:8px; padding:18px; margin:18px 0;">
        <p style="color:#fff; font-weight:700; font-size:14px; margin:0 0 6px;">Need 3 more days to decide?</p>
        <p style="color:#ffffffcc; font-size:13px; line-height:1.6; margin:0 0 10px;">
          One-time courtesy extension — adds 3 days to your trial, no card hit. Use it once per account.
        </p>
        <a href="${BASE}/account/subscription?action=extend-trial" style="color:#2BB5B2; text-decoration:none; font-weight:600; font-size:13px;">
          Extend my trial +3 days →
        </a>
      </div>

      <p style="color:#ffffff66; font-size:12px; line-height:1.5; margin:0; text-align:center;">
        No action needed if you'd rather move to free — your saved reports stay accessible read-only.
      </p>
    </div>
  `;

  const html = wrapEmail(inner, {
    preheader: `${hoursLeft}h left on your Pro trial — keep unlimited CLEANBI, memos, and deal alerts.`,
    unsubscribeUrl: `${BASE}/account/notifications`,
  });

  return sendEmail({ to, subject, html });
}
