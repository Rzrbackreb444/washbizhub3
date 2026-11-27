// Cross-sell: SBA Lender Pack buyer → Acquisition Memo (or Buyer Bundle)
// Fires from lifecycle-cron 2 days after an SBA Lender Pack purchase if
// the buyer has NOT also purchased an Acquisition Memo or Buyer Bundle
// for the same address. Single send per SBA purchase; idempotent via
// sent_lifecycle_emails (kind=cross_sell_memo_after_sba).
//
// Strategy: SBA Pack buyers are committed buyers. Many skipped the Memo
// thinking they only need lender materials. Position the Memo as the
// "now decide whether to actually buy it" companion piece.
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

export async function sendCrossSellMemoAfterSbaEmail(args: {
  to: string;
  firstName?: string;
  address: string;
}): Promise<boolean> {
  const { to, firstName, address } = args;
  if (!to || !address) return false;
  const name = firstName ? escHtml(firstName) : "there";
  const safeAddr = escHtml(address);
  const memoUrl = `${BASE}/acquisition-memo?address=${encodeURIComponent(address)}&intent=sba_cross_sell`;
  const bundleUrl = `${BASE}/buyer-bundle?address=${encodeURIComponent(address)}&intent=sba_cross_sell`;

  const subject = `Before you sign on ${address} — read this first`;

  const inner = `
    <div style="padding:32px;">
      <h1 style="color:#C8A661; margin:0 0 8px; font-size:22px;">Your lender's covered. Are you?</h1>
      <p style="color:#94a3b8; margin:0 0 22px; font-size:13px;">An SBA Pack proves the deal works on paper. The Memo tells you whether you should actually do it.</p>

      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 18px;">
        Hey ${name},
      </p>
      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 18px;">
        Your SBA Lender Pack for <strong style="color:#fff;">${safeAddr}</strong> hands the bank what they need. But the bank's job is to lend — not to tell you whether the deal is good.
      </p>
      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 22px;">
        That's what the <strong style="color:#C8A661;">Acquisition Memo</strong> does. It's the same artifact a $1B PE shop would put in front of an IC before signing.
      </p>

      <div style="background:#0F2138; border:1px solid #C8A661; border-radius:8px; padding:20px; margin:0 0 18px;">
        <h2 style="color:#C8A661; margin:0 0 8px; font-size:17px;">Acquisition Memo — $129</h2>
        <p style="color:#ffffffcc; font-size:14px; line-height:1.6; margin:0 0 12px;">
          15-section investment-grade memo for the same address. Covers what the SBA pack doesn't: red flags, seller motivation analysis, post-close 90-day plan, comp transactions, exit-value scenarios, owner-operator vs. semi-absentee math.
        </p>
        <ul style="color:#ffffffcc; font-size:13px; line-height:1.7; padding-left:18px; margin:0 0 14px;">
          <li>15 sections — investment-committee format</li>
          <li>Covers risks the seller never volunteers</li>
          <li>Read it before you offer, not after</li>
        </ul>
        <a href="${memoUrl}" style="display:inline-block; padding:12px 24px; background:#C8A661; color:#0A1628; text-decoration:none; border-radius:6px; font-weight:700; font-size:14px;">
          Generate Memo for ${safeAddr} →
        </a>
      </div>

      <div style="background:#0F2138; border:1px solid #ffffff22; border-radius:8px; padding:18px; margin:0 0 22px;">
        <p style="color:#fff; font-weight:700; font-size:14px; margin:0 0 6px;">Want both as a bundle? Save $59.</p>
        <p style="color:#ffffffcc; font-size:13px; line-height:1.6; margin:0 0 10px;">
          <strong style="color:#C8A661;">Buyer Bundle — $249</strong> (Memo + SBA Pack). You already have the SBA Pack — apply credit and finish the bundle.
        </p>
        <a href="${bundleUrl}" style="color:#2BB5B2; text-decoration:none; font-weight:600; font-size:13px;">
          See bundle credit →
        </a>
      </div>

      <p style="color:#ffffff99; font-size:13px; line-height:1.6; margin:0; text-align:center;">
        Searching for a laundromat to buy? Don't fall into a money pit. Check with WashBizHub first.
      </p>
    </div>`;

  const html = wrapEmail(inner, {
    preheader: `SBA done — now read the deal verdict before you sign`,
    unsubscribeUrl: `${BASE}/account/notifications`,
  });

  try {
    const r = await sendEmail({ to, subject, html, source: "cross_sell_memo_after_sba" });
    return r.success === true;
  } catch (err: any) {
    console.error("[email] cross-sell-memo-after-sba FAILED:", err?.message);
    return false;
  }
}
