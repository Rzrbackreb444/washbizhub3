// Cross-sell: Memo buyer → SBA Lender Pack (or upgrade-to-Buyer-Bundle savings)
// Fires from lifecycle-cron 2 days after a Memo purchase if the buyer
// has NOT also purchased an SBA Lender Pack or the Buyer Bundle for
// the same address. Single send per memo; idempotent via
// sent_lifecycle_emails (kind=cross_sell_sba_after_memo).
//
// Strategy: 2-day delay = customer has read their memo and is in
// "now what?" mode. Position SBA Pack as the natural next step
// (lender-ready packet uses the same data) AND surface bundle savings.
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

export async function sendCrossSellSbaAfterMemoEmail(args: {
  to: string;
  firstName?: string;
  address: string;
  memoSlug?: string | null;
}): Promise<boolean> {
  const { to, firstName, address, memoSlug } = args;
  if (!to || !address) return false;
  const name = firstName ? escHtml(firstName) : "there";
  const safeAddr = escHtml(address);
  const sbaUrl = `${BASE}/sba-lender-pack?address=${encodeURIComponent(address)}&intent=memo_cross_sell`;
  const bundleUrl = `${BASE}/buyer-bundle?address=${encodeURIComponent(address)}&intent=memo_cross_sell`;

  const subject = `Next step on ${address} — bank-ready in 24h`;

  const inner = `
    <div style="padding:32px;">
      <h1 style="color:#C8A661; margin:0 0 8px; font-size:22px;">Take ${safeAddr} to your lender</h1>
      <p style="color:#94a3b8; margin:0 0 22px; font-size:13px;">Your memo is the underwriting story. Here's the file your bank actually opens.</p>

      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 18px;">
        Hey ${name},
      </p>
      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 18px;">
        Hope your acquisition memo for <strong style="color:#fff;">${safeAddr}</strong> is doing the work. If it's looking like a yes — or even a "maybe" — the next thing you'll need is the <strong style="color:#C8A661;">SBA Lender Pack</strong>.
      </p>

      <div style="background:#0F2138; border:1px solid #C8A661; border-radius:8px; padding:20px; margin:0 0 18px;">
        <h2 style="color:#C8A661; margin:0 0 8px; font-size:17px;">SBA Lender Pack — $179</h2>
        <p style="color:#ffffffcc; font-size:14px; line-height:1.6; margin:0 0 12px;">
          5-year proforma · DSCR analysis · SBA 7(a) eligibility check · cover memo · BLS + Census-backed market section. Reuses your CLEANBI grade and memo data — same address, no duplicate underwriting work.
        </p>
        <ul style="color:#ffffffcc; font-size:13px; line-height:1.7; padding-left:18px; margin:0 0 14px;">
          <li>Lender-formatted PDF (banks open it without questions)</li>
          <li>Sized for SBA 7(a) up to $5M</li>
          <li>Delivered in under 24 hours</li>
        </ul>
        <a href="${sbaUrl}" style="display:inline-block; padding:12px 24px; background:#C8A661; color:#0A1628; text-decoration:none; border-radius:6px; font-weight:700; font-size:14px;">
          Add SBA Pack for ${safeAddr} →
        </a>
      </div>

      <div style="background:#0F2138; border:1px solid #ffffff22; border-radius:8px; padding:18px; margin:0 0 22px;">
        <p style="color:#fff; font-weight:700; font-size:14px; margin:0 0 6px;">Already planning to do both? Save $59.</p>
        <p style="color:#ffffffcc; font-size:13px; line-height:1.6; margin:0 0 10px;">
          <strong style="color:#C8A661;">Buyer Bundle — $249</strong> packages Memo + SBA Pack for one address. Since you already have the memo, we apply credit toward the bundle if you upgrade.
        </p>
        <a href="${bundleUrl}" style="color:#2BB5B2; text-decoration:none; font-weight:600; font-size:13px;">
          See bundle credit →
        </a>
      </div>

      <p style="color:#ffffff99; font-size:13px; line-height:1.6; margin:0; text-align:center;">
        Don't walk into a money pit — and don't walk into your lender meeting unprepared either.
      </p>
    </div>`;

  const html = wrapEmail(inner, {
    preheader: `Bank-ready packet for ${address} · 24h turnaround`,
    unsubscribeUrl: `${BASE}/account/notifications`,
  });

  try {
    const r = await sendEmail({ to, subject, html, source: "cross_sell_sba_after_memo" });
    return r.success === true;
  } catch (err: any) {
    console.error("[email] cross-sell-sba-after-memo FAILED:", err?.message);
    return false;
  }
}
