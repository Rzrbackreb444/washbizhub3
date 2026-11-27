// "Your New Build Plan is ready" — premium delivery email with banker-grade
// PDF attached. Wrapped in the branded navy/gold layout for consistent
// header/footer/AAdvantage CTA across every transactional send.

import { sendEmail } from "../resend-client";
import { wrapEmail } from "./_layout";

function escHtml(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getBaseUrl(): string {
  const dev = process.env.REPLIT_DEV_DOMAIN;
  if (dev) return dev.startsWith("http") ? dev : `https://${dev}`;
  return "https://washbizhub.com";
}

interface LaundromatPlanReadyArgs {
  to: string;
  address: string;
  slug: string;
  totalInvestment: number;
  peakGasBtu: number;
  peakAmps: number;
  peakWaterGpm: number;
  pdfBuffer: Buffer;
  shareToken?: string | null;
}

export async function sendLaundromatPlanEmail(
  args: LaundromatPlanReadyArgs,
): Promise<void> {
  const {
    to,
    address,
    slug,
    totalInvestment,
    peakGasBtu,
    peakAmps,
    peakWaterGpm,
    pdfBuffer,
    shareToken,
  } = args;
  if (!to || !pdfBuffer) return;

  const baseUrl = getBaseUrl();
  const tokenQs = shareToken ? `?t=${encodeURIComponent(shareToken)}` : "";
  const viewerUrl = `${baseUrl}/laundromat-plan/${slug}${tokenQs}`;
  const safeAddr = escHtml(address);
  const safeViewer = escHtml(viewerUrl);
  const fmtMoney = (n: number) => "$" + Math.round(n).toLocaleString();
  const subject = `Your New Build Plan for ${address.slice(0, 200)} is ready`;

  const inner = `
    <div style="padding:32px;">
      <p style="color:#C8A661; margin:0 0 6px; font-size:11px; letter-spacing:0.16em; font-weight:700; text-transform:uppercase;">WashBizHub Engineering</p>
      <h1 style="color:#ffffff; margin:0 0 6px; font-size:22px;">Your New Build Plan is Ready</h1>
      <p style="color:#C8A661; margin:0 0 22px; font-size:13px;">${safeAddr}</p>

      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin:0 0 22px;">
        <tr>
          <td style="background:rgba(200,166,97,0.08); border:1px solid rgba(200,166,97,0.25); border-radius:8px; padding:14px; width:50%;">
            <p style="color:#94a3b8; font-size:10px; letter-spacing:0.1em; margin:0 0 6px; font-weight:700;">TOTAL INVESTMENT</p>
            <p style="color:#C8A661; font-size:20px; font-weight:700; margin:0; line-height:1;">${fmtMoney(totalInvestment)}</p>
          </td>
          <td style="width:8px;"></td>
          <td style="background:rgba(200,166,97,0.08); border:1px solid rgba(200,166,97,0.25); border-radius:8px; padding:14px; width:50%;">
            <p style="color:#94a3b8; font-size:10px; letter-spacing:0.1em; margin:0 0 6px; font-weight:700;">PEAK GAS</p>
            <p style="color:#ffffff; font-size:18px; font-weight:700; margin:0; line-height:1;">${peakGasBtu.toLocaleString()}<span style="color:#94a3b8; font-size:11px; font-weight:400;"> BTU/hr</span></p>
          </td>
        </tr>
      </table>
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin:0 0 22px;">
        <tr>
          <td style="background:rgba(200,166,97,0.08); border:1px solid rgba(200,166,97,0.25); border-radius:8px; padding:14px; width:50%;">
            <p style="color:#94a3b8; font-size:10px; letter-spacing:0.1em; margin:0 0 6px; font-weight:700;">PEAK ELECTRIC</p>
            <p style="color:#ffffff; font-size:18px; font-weight:700; margin:0; line-height:1;">${peakAmps}<span style="color:#94a3b8; font-size:11px; font-weight:400;"> A @ 240V</span></p>
          </td>
          <td style="width:8px;"></td>
          <td style="background:rgba(200,166,97,0.08); border:1px solid rgba(200,166,97,0.25); border-radius:8px; padding:14px; width:50%;">
            <p style="color:#94a3b8; font-size:10px; letter-spacing:0.1em; margin:0 0 6px; font-weight:700;">PEAK WATER</p>
            <p style="color:#ffffff; font-size:18px; font-weight:700; margin:0; line-height:1;">${peakWaterGpm}<span style="color:#94a3b8; font-size:11px; font-weight:400;"> GPM</span></p>
          </td>
        </tr>
      </table>

      <p style="color:#cbd5e1; font-size:14px; line-height:1.6; margin:0 0 22px;">
        Your full plan is attached as a banker-grade PDF. It includes the engineering utility-load
        letter (gas, electric, water, sewer DFU), MEP narrative for your architect/engineer,
        state-specific permit checklist, build-cost roll-up, 3-year revenue projection, and a
        risk register. Hand it to your contractor, your lender, or your city plan reviewer.
      </p>

      <div style="text-align:center; margin:24px 0;">
        <a href="${safeViewer}" style="display:inline-block; background:#C8A661; color:#0A1628; padding:14px 32px; border-radius:8px; text-decoration:none; font-weight:700; font-size:14px;">
          View Online →
        </a>
      </div>
      <p style="color:#94a3b8; font-size:13px; text-align:center; margin:8px 0 18px;">
        Bookmark this link to share with your team or lender anytime.
      </p>

      <div style="background:rgba(200,166,97,0.06); border:1px solid rgba(200,166,97,0.2); border-radius:8px; padding:14px;">
        <p style="color:#C8A661; font-size:11px; font-weight:700; margin:0 0 6px; letter-spacing:0.06em;">QUESTIONS?</p>
        <p style="color:#ffffffcc; font-size:13px; line-height:1.6; margin:0;">Reply to this email or contact info@washbizhub.com — we read every reply.</p>
      </div>
    </div>`;

  const html = wrapEmail(inner, {
    preheader: `${fmtMoney(totalInvestment)} build · ${peakGasBtu.toLocaleString()} BTU/hr · ${peakAmps}A · ${peakWaterGpm} GPM`,
  });

  await sendEmail({
    to,
    subject,
    html,
    attachments: [
      {
        filename: `WashBizHub-NewBuildPlan-${slug}.pdf`,
        content: pdfBuffer,
      },
    ],
  });
}
