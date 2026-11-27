// 30-day Pro win-back — fires when a previously-Pro user has been on
// `free` for 30 days. Honest, low-pressure, single CTA.

import { sendEmail } from "../resend-client";
import { wrapEmail } from "./_layout";

function escHtml(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const BASE = "https://washbizhub.com";

export async function sendProWinback30Email(args: {
  to: string;
  firstName?: string;
}): Promise<boolean> {
  const { to, firstName } = args;
  if (!to) return false;
  const name = firstName ? escHtml(firstName) : "there";

  const subject = `What we've shipped since you were last on Pro`;
  const html = wrapEmail(`
    <div style="padding:28px 24px 8px;">
      <h1 style="color:#C8A661;margin:0 0 6px;font-size:22px;">A few things shipped since you left</h1>
    </div>
    <div style="padding:8px 24px 24px;">
      <p style="color:#ffffffcc;font-size:15px;line-height:1.6;margin:0 0 16px;">
        Hi ${name} — quick note, no upsell pressure. You were on Pro a while back. Here's what landed since:
      </p>
      <ul style="color:#ffffffcc;font-size:14px;line-height:1.7;padding-left:18px;margin:0 0 24px;">
        <li><strong style="color:#C8A661;">Acquisition Memo</strong> — investment-grade 15-section memo, $129 each or 5/mo on Pro. The single biggest deliverable we've ever shipped.</li>
        <li><strong style="color:#C8A661;">Deal Alerts</strong> — saved buy box scans every 4 hours, email you the moment a listing matches.</li>
        <li><strong style="color:#C8A661;">CLEANBI Canada (Lite)</strong> — same engine, Canadian addresses.</li>
        <li><strong style="color:#C8A661;">Equipment Vault expanded</strong> — 81 models, 15 brands, OCR appraisal.</li>
      </ul>
      <p style="color:#ffffffcc;font-size:14px;line-height:1.6;margin:0 0 20px;">
        If any of that solves something you're working on right now, every paid plan comes with a 30-day money-back guarantee — no risk to try.
      </p>
      <div style="text-align:center;margin:24px 0;">
        <a href="${BASE}/pricing" style="display:inline-block;background:#C8A661;color:#09152B;padding:14px 32px;border-radius:6px;text-decoration:none;font-weight:700;font-size:15px;">See What's Changed →</a>
      </div>
      <p style="color:#ffffff77;font-size:12px;line-height:1.5;margin:24px 0 0;">
        Either way — happy to hear what made you cancel. Hit reply, I read every one. — Nick
      </p>
    </div>
  `, {
    preheader: "What's new on WashBizHub since your last Pro session",
    unsubscribeUrl: `${BASE}/account/notifications`,
  });

  try {
    await sendEmail({ to, subject, html, source: "lifecycle_pro_winback_30" });
    return true;
  } catch (err: any) {
    console.error("[email] pro-winback-30 FAILED:", err?.message);
    return false;
  }
}
