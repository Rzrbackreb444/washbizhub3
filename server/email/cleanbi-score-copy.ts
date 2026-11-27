// Immediate transactional email sent when a visitor submits an address
// and enters their email into the lead-capture form. The paid gate means
// no free grade is shown — this email bridges to the paid $79 Full Buyer
// Report. The 24h followup (cleanbi-score-followup.ts) nudges if they
// don't act on this.
//
// Sent from server/routes.ts -> POST /api/cleanbi/lead-capture.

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
  grade?: string | null;
  score?: number | null;
  firstName?: string | null;
}

export async function sendCleanbiScoreCopyEmail(args: Args): Promise<boolean> {
  const { to, address, grade, score, firstName } = args;
  if (!to || !address) return false;

  const safeAddr = escHtml(address);
  const safeGrade = grade ? escHtml(grade) : null;
  const greet = firstName ? `Hi ${escHtml(firstName)},` : "Hi —";

  const reportUrl = `${BASE}/cleanbi-explorer?address=${encodeURIComponent(address)}&utm_source=email&utm_campaign=score_copy`;
  const buyUrl = `${BASE}/cleanbi-explorer?address=${encodeURIComponent(address)}&buy=1&utm_source=email&utm_campaign=score_copy`;

  const gradeBadge = safeGrade
    ? `<div style="display:inline-block;background:#C8A661;color:#0A1628;font-weight:700;font-size:18px;padding:8px 20px;border-radius:6px;margin:0 0 8px;letter-spacing:0.5px;">Grade: ${safeGrade}${typeof score === "number" ? ` · ${score}/100` : ""}</div>`
    : "";

  const subject = safeGrade
    ? `Your copy: ${safeGrade}-grade for ${address}`
    : `Your copy: CLEANBI grade for ${address}`;

  const html = wrapEmail(`
    <div style="padding:28px 24px 8px;text-align:center;">
      <h1 style="color:#C8A661;margin:0 0 4px;font-size:20px;">Here's your CLEANBI grade</h1>
      <p style="color:#94a3b8;margin:0;font-size:13px;">${safeAddr}</p>
    </div>
    <div style="padding:8px 24px 24px;">
      <p style="color:#ffffffcc;font-size:15px;line-height:1.6;margin:0 0 16px;">${greet}</p>
      <div style="text-align:center;margin:0 0 24px;">${gradeBadge}</div>
      <p style="color:#ffffffcc;font-size:15px;line-height:1.65;margin:0 0 18px;">
        You submitted this address for analysis — here's how to unlock it.
        CLEANBI runs <strong style="color:#fff;">17 demographic, traffic, and competition factors</strong>
        and gives you a verdict: pursue, reprice, or walk away — before you sign an LOI.
      </p>
      <p style="color:#ffffffcc;font-size:15px;line-height:1.65;margin:0 0 24px;">
        A bad laundromat acquisition runs $150K–$300K in capital you don't get back.
        The full $79 report is the cheapest insurance you can buy against that mistake.
      </p>
      <div style="background:#0f1f3d;border-left:3px solid #C8A661;padding:18px 20px;margin:0 0 24px;border-radius:4px;">
        <p style="color:#C8A661;font-weight:700;font-size:13px;margin:0 0 8px;text-transform:uppercase;letter-spacing:0.1em;">What the full report adds</p>
        <ul style="color:#ffffffcc;font-size:14px;line-height:1.8;padding-left:18px;margin:0;">
          <li>Every laundromat within 1.5mi — machine counts, age, who they serve</li>
          <li>Demographic deep-dive — household income, renter%, density 1/3/5mi</li>
          <li>Revenue projection modeled against demo + competition</li>
          <li>The 17-factor breakdown — exactly which factors carried this grade</li>
          <li>AI buy/pass call + operational lift opportunities</li>
        </ul>
      </div>
      <div style="text-align:center;margin:24px 0 12px;">
        <a href="${buyUrl}" style="background:#C8A661;color:#0A1628;text-decoration:none;font-weight:700;font-size:15px;padding:14px 28px;border-radius:6px;display:inline-block;">
          Get the Full Buyer Report — $79
        </a>
        <p style="color:#94a3b8;font-size:11px;margin:10px 0 0;">One-time. PDF + web viewer. 30-day money-back guarantee if it doesn't help.</p>
      </div>
      <p style="color:#94a3b8;font-size:13px;line-height:1.6;text-align:center;margin:18px 0 0;">
        Or revisit the grade screen any time:
        <a href="${reportUrl}" style="color:#C8A661;">open this address on CLEANBI</a>.
      </p>
      <hr style="border:none;border-top:1px solid #1f2a3d;margin:24px 0;" />
      <p style="color:#94a3b8;font-size:12px;line-height:1.5;margin:0;">
        Buying more than one location? <a href="${BASE}/pricing?utm_source=email&utm_campaign=score_copy" style="color:#C8A661;">Pro is $149/mo for unlimited reports</a> with a 30-day money-back guarantee.
      </p>
    </div>
  `, {
    preheader: safeGrade ? `Your CLEANBI grade for ${address}: ${safeGrade}` : `Your CLEANBI grade for ${address}`,
    unsubscribeUrl: `${BASE}/unsubscribe?email=${encodeURIComponent(to)}`,
    footerNote: `You're getting this because you asked us to email you a copy of the CLEANBI grade for ${safeAddr}.`,
  });

  const text = `${greet}\n\nYou submitted ${address} for CLEANBI analysis${safeGrade ? ` — grade: ${safeGrade}${typeof score === "number" ? ` (${score}/100)` : ""}` : ""}.\n\nCLEANBI runs 17 demographic, traffic, and competition factors and gives you a verdict — pursue, reprice, or walk away — before you sign an LOI.\n\nA bad laundromat acquisition runs $150K–$300K in capital you don't get back. The Full Buyer Report at $79 is the cheapest insurance you can buy against that mistake.\n\nWhat the full report includes:\n- Every laundromat within 1.5mi — machine counts, age, who they serve\n- Demographic deep-dive (income, renter%, density 1/3/5mi)\n- Revenue projection modeled against demo + competition\n- The 17-factor breakdown\n- AI buy/pass call + operational lift opportunities\n\nGet the Full Buyer Report — $79: ${buyUrl}\nOne-time. PDF + web viewer. 30-day money-back guarantee.\n\nBuying more than one? Pro is $149/mo unlimited with a 30-day money-back guarantee: ${BASE}/pricing\n\nUnsubscribe: ${BASE}/unsubscribe?email=${encodeURIComponent(to)}\n`;

  const result = await sendEmail({
    to,
    subject,
    html,
    text,
    source: "cleanbi_score_copy",
  });
  return result.success === true;
}
