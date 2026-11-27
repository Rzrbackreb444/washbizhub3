// Account-dormancy first-run nudge. Fires when a user signed up 3+ days ago
// but has never run a CLEANBI / memo / valuation. Single, friendly nudge —
// "you signed up but never tried it; here's the 60-second demo." One send
// per user ever; idempotent via sent_lifecycle_emails.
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

export async function sendDormancyFirstRunEmail(args: {
  to: string;
  firstName?: string;
}): Promise<boolean> {
  const { to, firstName } = args;
  if (!to) return false;
  const name = firstName ? escHtml(firstName) : "there";

  const subject = `Try the 60-second demo — see what your address scores`;

  const inner = `
    <div style="padding:32px;">
      <h1 style="color:#C8A661; margin:0 0 22px; font-size:22px;">You signed up — let's see your address</h1>

      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 16px;">
        Hey ${name},
      </p>
      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 18px;">
        You signed up but haven't tried CLEANBI yet. The fastest way to see what we do: take 60 seconds with the live demo on a real Brooklyn address.
      </p>
      <ul style="color:#ffffffcc; font-size:14px; line-height:1.8; margin:0 0 22px; padding-left:20px;">
        <li>17 factors scored (demographics, competition, traffic, growth)</li>
        <li>Threat-mapped competitors within 3 miles</li>
        <li>Live valuation range with EBITDA multiple</li>
        <li>The same PDF a paying customer gets</li>
      </ul>
      <div style="text-align:center; margin:24px 0;">
        <a href="${BASE}/cleanbi-explorer?demo=1" style="display:inline-block; padding:14px 32px; background:#C8A661; color:#0A1628; text-decoration:none; border-radius:8px; font-weight:700; font-size:15px;">
          See the live demo →
        </a>
      </div>
      <p style="color:#ffffff88; font-size:13px; line-height:1.5; margin:0; text-align:center;">
        Then run it on YOUR address — same 17 factors, your real location.
      </p>
    </div>`;

  const html = wrapEmail(inner, {
    preheader: `60-second demo · score any address in seconds`,
    unsubscribeUrl: `${BASE}/account/notifications`,
  });

  const r = await sendEmail({ to, subject, html, source: "lifecycle_dormancy_first_run" });
  return r.success === true;
}
