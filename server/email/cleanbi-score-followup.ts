// 24-48h follow-up email for someone who submitted an address on CLEANBI
// and left without buying the $79 Full Buyer Report. Tells them what's
// inside the paid report and links them back to the same address.
// Dedupe via sent_lifecycle_emails so a person+address only gets one nudge ever.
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

interface Args {
  to: string;
  address: string;
  grade?: string | null;   // "A" | "B" | "C" | "Needs Work" | null
  firstName?: string | null;
}

export async function sendCleanbiScoreFollowupEmail(args: Args): Promise<boolean> {
  const { to, address, grade, firstName } = args;
  if (!to || !address) return false;

  const safeAddr = escHtml(address);
  const safeGrade = grade ? escHtml(grade) : null;
  const greet = firstName ? `Hi ${escHtml(firstName)},` : "Hi —";

  const reportUrl = `${BASE}/cleanbi-explorer?address=${encodeURIComponent(address)}&utm_source=email&utm_campaign=score_followup`;

  const gradeBadge = safeGrade
    ? `<div style="display:inline-block; background:#C8A661; color:#0A1628; font-weight:700; font-size:13px; padding:4px 12px; border-radius:4px; margin:0 0 12px;">Grade: ${safeGrade}</div>`
    : "";

  const subject = safeGrade
    ? `${safeGrade} grade at ${address} — don't make the $200K mistake`
    : `Your CLEANBI grade at ${address} — don't make the $200K mistake`;

  const inner = `
    <div style="padding:28px 32px;">
      <h1 style="color:#C8A661; margin:0 0 6px; font-size:20px;">You scored a location yesterday — and didn't pull the report</h1>
      <p style="color:#94a3b8; margin:0 0 18px; font-size:13px;">${safeAddr}</p>

      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 14px;">${greet}</p>
      ${gradeBadge}
      <p style="color:#ffffffcc; font-size:15px; line-height:1.65; margin:0 0 14px;">
        A laundromat that looks like a deal but isn't will cost you between
        <strong style="color:#fff;">$150,000 and $300,000</strong> — equipment you can't move,
        a lease you can't break, and revenue that never shows up.
      </p>
      <p style="color:#ffffffcc; font-size:15px; line-height:1.65; margin:0 0 18px;">
        The <strong style="color:#C8A661;">Full Buyer Report at $79</strong> tells you
        <em>why</em> this location works or doesn't — and that's where the $200K mistakes hide:
      </p>
      <div style="background:#0f1f3d; border-left:3px solid #ef4444; padding:16px 20px; margin:0 0 22px; border-radius:4px;">
        <p style="color:#ef4444; font-weight:700; font-size:13px; margin:0 0 8px; text-transform:uppercase; letter-spacing:0.1em;">Things buyers find out too late</p>
        <ul style="color:#ffffffcc; font-size:14px; line-height:1.8; padding-left:18px; margin:0;">
          <li>A new build going up 0.6mi away that will halve your turns</li>
          <li>Demographic decline already showing in the 3-mile renter %</li>
          <li>Existing operator under-reporting revenue 30–40% on the P&amp;L</li>
          <li>Utility costs the seller "forgot" to include in the trailing 12</li>
          <li>An equipment fleet 14+ years old facing $90K+ in replacements</li>
        </ul>
      </div>
      <p style="color:#ffffffcc; font-size:14px; line-height:1.65; margin:0 0 22px;">
        The full report opens the 17 factors behind your grade: complete competition map,
        demographic deep-dive, revenue projection, property data, the factor breakdown,
        and AI buy/pass guidance.
      </p>
      <div style="text-align:center; margin:24px 0 12px;">
        <a href="${reportUrl}" style="background:#C8A661; color:#0A1628; text-decoration:none; font-weight:700; font-size:15px; padding:14px 28px; border-radius:6px; display:inline-block;">
          Get the Full Buyer Report — $79
        </a>
        <p style="color:#94a3b8; font-size:11px; margin:10px 0 0;">One-time. PDF + web viewer. 30-day money-back guarantee. $79 vs the $200K mistake.</p>
      </div>
      <hr style="border:none; border-top:1px solid #1f2a3d; margin:22px 0 14px;" />
      <p style="color:#94a3b8; font-size:12px; line-height:1.5; margin:0;">
        Buying more than one location? <a href="${BASE}/pricing?utm_source=email&utm_campaign=score_followup" style="color:#C8A661;">Pro is $149/mo for unlimited reports</a> with a 30-day money-back guarantee.
      </p>
    </div>`;

  const html = wrapEmail(inner, {
    preheader: safeGrade
      ? `Grade ${safeGrade} at ${address} — see what's behind the score`
      : `See what's behind the CLEANBI grade for ${address}`,
    unsubscribeUrl: `${BASE}/unsubscribe?email=${encodeURIComponent(to)}`,
  });

  const text = `${greet}\n\nYou submitted ${address} on CLEANBI yesterday${safeGrade ? ` and it graded ${safeGrade}` : ""} — and didn't pull the full report.\n\nA laundromat that looks like a deal but isn't will cost you $150K–$300K. Equipment you can't move, a lease you can't break, and revenue that never shows up.\n\nThings buyers find out too late:\n- A new build going up 0.6mi away that halves your turns\n- Demographic decline showing in the 3-mile renter %\n- Existing operator under-reporting revenue 30–40% on the P&L\n- Utility costs the seller "forgot" to include in the trailing 12\n- An equipment fleet 14+ years old facing $90K+ in replacements\n\nThe Full Buyer Report opens all 17 factors: complete competition map, demographic deep-dive, revenue projection, property data, the factor breakdown, and AI buy/pass guidance.\n\n$79 vs the $200K mistake.\n\nGet it here: ${reportUrl}\n\nOne-time, PDF + web viewer, 30-day money-back guarantee.\n\nBuying more than one location? Pro is $149/mo unlimited with a 30-day money-back guarantee: ${BASE}/pricing\n\nUnsubscribe: ${BASE}/unsubscribe?email=${encodeURIComponent(to)}\n`;

  const result = await sendEmail({
    to,
    subject,
    html,
    text,
    source: "cleanbi_score_followup",
  });
  return result.success === true;
}
