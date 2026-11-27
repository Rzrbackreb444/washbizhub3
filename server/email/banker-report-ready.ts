// Email the Banker Report PDF as an attachment to the Pro owner.
// Triggered manually from the My Laundromat → Valuation card "Email" button.
// Reuses the same buildBankerReportPDF() the download route uses, so the
// emailed PDF is byte-identical to the one a user would download.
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

interface BankerReportEmailArgs {
  to: string;
  propertyName: string;
  address: string;
  pdf: Buffer;
  filename: string;
  shareUrl?: string;
}

export async function sendBankerReportEmail(args: BankerReportEmailArgs): Promise<void> {
  const { to, propertyName, address, pdf, filename, shareUrl } = args;
  if (!to || !pdf?.length) return;

  const baseUrl = getBaseUrl();
  const safeName = escHtml(propertyName || address);
  const safeAddress = escHtml(address);
  const subject = `Banker Report — ${(propertyName || address).slice(0, 200)}`;

  const html = wrapEmail(`
    <div style="padding: 28px 24px 8px;">
      <h1 style="color: #C8A661; margin: 0 0 6px; font-size: 22px;">Your Banker Report is Attached</h1>
      <p style="color: #94a3b8; margin: 0; font-size: 14px;">${safeName}</p>
      <p style="color: #64748b; margin: 4px 0 0; font-size: 12px;">${safeAddress}</p>
    </div>
    <div style="padding: 8px 24px 24px;">
      <p style="color: #ffffffcc; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">
        The PDF attached covers the cover page, executive summary, valuation methods, twelve-month financial trend, equipment schedule, and risk notes — bank-ready underwriting in one document.
      </p>
      ${shareUrl ? `
      <div style="background: rgba(200,166,97,0.08); border: 1px solid rgba(200,166,97,0.25); border-radius: 8px; padding: 16px; margin: 20px 0;">
        <p style="color: #C8A661; font-size: 12px; font-weight: 700; margin: 0 0 6px; letter-spacing: 0.04em;">SHARE WITH A LENDER OR BUYER</p>
        <p style="color: #ffffffcc; font-size: 13px; line-height: 1.6; margin: 0 0 10px;">Forward this link — they can download the same PDF directly, no WashBizHub account required. Link expires in 30 days.</p>
        <a href="${escHtml(shareUrl)}" style="color: #C8A661; font-size: 13px; font-weight: 600; text-decoration: none; word-break: break-all;">${escHtml(shareUrl)}</a>
      </div>` : ""}
      <div style="border-top: 1px solid rgba(255,255,255,0.08); margin-top: 28px; padding-top: 20px;">
        <p style="color: #ffffff99; font-size: 13px; line-height: 1.6; margin: 0;">
          Need to update financials or equipment values? Open <a href="${baseUrl}/my-laundromat" style="color: #C8A661; text-decoration: none;">My Laundromat</a> and the next Banker Report you generate will reflect the changes.
        </p>
      </div>
    </div>
  `, {
    preheader: `Bank-ready underwriting PDF for ${propertyName || address}`,
    footerNote: "Questions? Reply to this email or contact info@washbizhub.com",
  });

  try {
    await sendEmail({
      to,
      subject,
      html,
      source: "banker_report_ready",
      attachments: [{ filename, content: pdf }],
    } as any);
    console.log(`[email] Banker Report sent → ${to} (${address})`);
  } catch (err: any) {
    console.error(`[email] Banker Report FAILED → ${to}:`, err?.message || err);
    throw err;
  }
}
