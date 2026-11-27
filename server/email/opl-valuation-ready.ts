/**
 * Sent when an OPL Valuation finishes generating. PDF attached for valuation
 * + lender_pack tiers; scoping tier gets the viewer link only (memo is short
 * and the PDF is the deliverable).
 *
 * Wrapped in branded navy/gold layout for consistency with all other
 * transactional sends.
 */
import { sendEmail } from "../resend-client";
import { wrapEmail } from "./_layout";

function escHtml(s: string): string {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function getBaseUrl(): string {
  const dev = process.env.REPLIT_DEV_DOMAIN;
  if (dev) return dev.startsWith("http") ? dev : `https://${dev}`;
  return "https://washbizhub.com";
}

export async function sendOplValuationReadyEmail(args: {
  to: string;
  tier: "scoping" | "valuation" | "lender_pack";
  plantName: string;
  slug: string;
  shareToken: string | null;
  oplScore: number;
  grade: string;
  valueLow: number;
  valueMid: number;
  valueHigh: number;
  pdfBuffer: Buffer;
}): Promise<void> {
  const { to, tier, plantName, slug, shareToken, oplScore, grade, valueLow, valueMid, valueHigh, pdfBuffer } = args;
  if (!to || !pdfBuffer) return;

  const baseUrl = getBaseUrl();
  const tokenQs = shareToken ? `?t=${encodeURIComponent(shareToken)}` : "";
  const viewerUrl = `${baseUrl}/oplbi/${slug}${tokenQs}`;
  const tierLabel = tier === "scoping" ? "OPL Scoping Memo" : tier === "lender_pack" ? "OPL SBA Lender Pack" : "OPL Plant Valuation";

  const inner = `
    <div style="padding:32px;">
      <p style="color:#C8A661; margin:0 0 6px; font-size:11px; letter-spacing:0.16em; font-weight:700; text-transform:uppercase;">WashBizHub OPL BI</p>
      <h1 style="color:#ffffff; margin:0 0 6px; font-size:22px;">Your ${escHtml(tierLabel)} is ready</h1>
      <p style="color:#C8A661; margin:0 0 22px; font-size:13px;">${escHtml(plantName)}</p>

      <table role="presentation" style="width:100%; border-collapse:separate; border-spacing:8px 0; margin:0 0 22px;">
        <tr>
          <td style="background:rgba(200,166,97,0.08); border:1px solid rgba(200,166,97,0.25); border-radius:8px; padding:14px; width:33%;">
            <p style="color:#94a3b8; font-size:10px; letter-spacing:0.1em; margin:0 0 6px; font-weight:700;">OPL SCORE</p>
            <p style="color:#ffffff; font-size:24px; font-weight:700; margin:0; line-height:1;">${oplScore}<span style="color:#C8A661; font-size:13px;">/100</span></p>
          </td>
          <td style="background:rgba(200,166,97,0.08); border:1px solid rgba(200,166,97,0.25); border-radius:8px; padding:14px; width:33%;">
            <p style="color:#94a3b8; font-size:10px; letter-spacing:0.1em; margin:0 0 6px; font-weight:700;">GRADE</p>
            <p style="color:#C8A661; font-size:24px; font-weight:700; margin:0; line-height:1;">${escHtml(grade)}</p>
          </td>
          <td style="background:rgba(200,166,97,0.08); border:1px solid rgba(200,166,97,0.25); border-radius:8px; padding:14px; width:34%;">
            <p style="color:#94a3b8; font-size:10px; letter-spacing:0.1em; margin:0 0 6px; font-weight:700;">VALUE RANGE</p>
            <p style="color:#ffffff; font-size:16px; font-weight:700; margin:0; line-height:1.2;">$${(valueLow/1000).toFixed(0)}k – $${(valueHigh/1000).toFixed(0)}k</p>
            <p style="color:#C8A661; font-size:11px; margin:4px 0 0;">mid $${(valueMid/1000).toFixed(0)}k</p>
          </td>
        </tr>
      </table>

      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 22px;">
        Your ${escHtml(tierLabel)} is attached as a PDF and viewable online. It covers OPL_PACK 12-factor scoring, 5-year DCF with sensitivities, comparable transaction multiples, customer-concentration risk, HLAC accreditation gap analysis, equipment in-place value, and a recommended valuation range with walk-away price.
      </p>

      <div style="text-align:center; margin:24px 0;">
        <a href="${escHtml(viewerUrl)}" style="display:inline-block; background:#C8A661; color:#09152B; padding:14px 32px; border-radius:6px; text-decoration:none; font-weight:700; font-size:14px; letter-spacing:0.04em;">
          VIEW REPORT ONLINE
        </a>
      </div>

      <div style="background:rgba(200,166,97,0.06); border:1px solid rgba(200,166,97,0.2); border-radius:8px; padding:14px;">
        <p style="color:#C8A661; font-size:11px; font-weight:700; margin:0 0 6px; letter-spacing:0.06em;">QUESTIONS?</p>
        <p style="color:#ffffffcc; font-size:13px; line-height:1.6; margin:0;">Reply directly to this email — Nick Kremers handles every OPL valuation personally.</p>
      </div>
    </div>`;

  const html = wrapEmail(inner, {
    preheader: `OPL ${oplScore}/100 · Grade ${grade} · $${(valueLow/1000).toFixed(0)}k–$${(valueHigh/1000).toFixed(0)}k · ${plantName}`,
    showAAdvantage: false,
  });

  const filename = `WashBizHub-OPL-${tier}-${slug}.pdf`;
  try {
    await sendEmail({
      to,
      subject: `Your ${tierLabel} for ${plantName.slice(0, 100)} is ready`,
      html,
      source: "opl_valuation_ready",
      replyTo: "info@washbizhub.com",
      attachments: [{ filename, content: pdfBuffer.toString("base64") }],
    });
    console.log(`[email] OPL valuation ready → ${to} tier=${tier} score=${oplScore}`);
  } catch (err: any) {
    console.error(`[email] OPL valuation ready FAILED → ${to}:`, err?.message || err);
  }
}
