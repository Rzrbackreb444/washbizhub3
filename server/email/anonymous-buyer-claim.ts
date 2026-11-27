// Day-7 nudge for anonymous Memo / CLEANBI buyers who never created an
// account. We have their email (Stripe captured it) and their purchased
// asset. This email tells them about other platform tools they get access
// to by claiming the account that already exists for their email.
// NOTE: Equipment Vault appraisals and Service Guy AI are paid-gate features;
// do not describe them as "free" — only state their actual free-tier limits.
//
// Wrapped in branded navy/gold layout for consistency.

import { sendEmail } from "../resend-client";
import { wrapEmail } from "./_layout";

function escHtml(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const BASE = "https://washbizhub.com";

export async function sendAnonymousBuyerClaimEmail(args: {
  to: string;
  productLabel: string;     // "Acquisition Memo" or "CLEANBI Report"
  productAddress?: string;
}): Promise<boolean> {
  const { to, productLabel, productAddress } = args;
  if (!to) return false;
  const safeProd = escHtml(productLabel);
  const addrLine = productAddress
    ? `<p style="color:#94a3b8; margin:0 0 16px; font-size:13px;">For: ${escHtml(productAddress)}</p>`
    : "";

  const subject = `Claim your account — your ${productLabel} is just the start`;

  const inner = `
    <div style="padding:32px;">
      <h1 style="color:#C8A661; margin:0 0 6px; font-size:22px;">Your ${safeProd} is just the start</h1>
      ${addrLine}

      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 18px;">
        Quick note — when you bought your ${safeProd}, we created an account for your email but you haven't logged in yet. Claiming it (one click, no card) gives you access to the full platform:
      </p>
      <ul style="color:#ffffffcc; font-size:14px; line-height:1.7; padding-left:18px; margin:0 0 24px;">
        <li><strong style="color:#C8A661;">Hood Reports</strong> — free ZIP-level market intel, 3/week</li>
        <li><strong style="color:#C8A661;">Equipment Vault</strong> — specs for 80+ commercial machine models; appraisal ranges on paid plans</li>
        <li><strong style="color:#C8A661;">Service Guy AI</strong> — AI error-code walkthroughs; 3 per month on the free account, 20 on Pro, unlimited on Business</li>
        <li><strong style="color:#C8A661;">CLEANBI location analysis</strong> — Quick Look $39, Full Buyer Report $79 per address</li>
      </ul>
      <div style="text-align:center; margin:24px 0;">
        <a href="${BASE}/login?email=${encodeURIComponent(to)}" style="display:inline-block; background:#C8A661; color:#09152B; padding:14px 32px; border-radius:6px; text-decoration:none; font-weight:700; font-size:15px;">Claim Your Account →</a>
      </div>
      <p style="color:#ffffff77; font-size:12px; line-height:1.5; margin:0;">
        Already logged in? You can ignore this.
      </p>
    </div>`;

  const html = wrapEmail(inner, {
    preheader: `Your account is waiting — claim it to access the full platform`,
    unsubscribeUrl: `${BASE}/account/notifications`,
  });

  try {
    const r = await sendEmail({ to, subject, html, source: "lifecycle_anon_buyer_claim" });
    return r.success === true;
  } catch (err: any) {
    console.error("[email] anonymous-buyer-claim FAILED:", err?.message);
    return false;
  }
}
