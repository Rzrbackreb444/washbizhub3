// "Your CLEANBI PDF is ready" email — sent after async PDF generation
// completes for BOTH purchase paths (Stripe-direct $49 and credit redeem).
// Without this email, buyers had to babysit the success page polling loop;
// closing the tab meant they never saw their report.
//
// Wrapped in shared `wrapEmail()` branded layout so every WashBizHub
// transactional email shares one consistent navy/gold header, AAdvantage
// CTA, and footer. Migrated Nov 2026 — see server/email/_layout.ts.
import { sendEmail } from "../resend-client";
import { wrapEmail } from "./_layout";

// Escape user-influenced strings before embedding into email HTML.
// Even though `address` originates from authoritative server-side records,
// those records started as user input. Email clients render HTML, so any
// unescaped string is a phishing/defacement vector (and a few clients still
// execute partial JS contexts). Cheap insurance.
function escHtml(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Validate URLs are safe to embed in href. We allow http(s) only and re-encode
// to neutralize any javascript:/data: payloads.
function safeUrl(raw: string, fallback: string): string {
  try {
    const u = new URL(raw);
    if (u.protocol !== "http:" && u.protocol !== "https:") return fallback;
    return u.toString();
  } catch {
    return fallback;
  }
}

function getBaseUrl(): string {
  const dev = process.env.REPLIT_DEV_DOMAIN;
  if (dev) return dev.startsWith("http") ? dev : `https://${dev}`;
  return "https://washbizhub.com";
}

interface CleanbiPdfReadyArgs {
  to: string;
  address: string;
  pdfUrl: string;
  // Where the buyer can re-open the live report in-app (with accessToken).
  // Optional — falls back to /cleanbi-explorer.
  reportUrl?: string;
  // For logging / Resend tagging
  source: "credit_redeem" | "stripe_direct";
}

export async function sendCleanbiPdfReadyEmail(
  args: CleanbiPdfReadyArgs,
): Promise<void> {
  const { to, address, pdfUrl, reportUrl, source } = args;
  if (!to || !pdfUrl) return;

  const baseUrl = getBaseUrl();
  const liveReportUrlRaw =
    reportUrl || `${baseUrl}/cleanbi-explorer?address=${encodeURIComponent(address)}`;
  // Sanitize before embedding into HTML — see escHtml/safeUrl above.
  const safePdfUrl = safeUrl(pdfUrl, `${baseUrl}/cleanbi-explorer`);
  const safeLiveUrl = safeUrl(liveReportUrlRaw, `${baseUrl}/cleanbi-explorer`);
  const safeAddress = escHtml(address);
  const subject = `Your CLEANBI report for ${address.slice(0, 200)} is ready`;

  const inner = `
    <div style="padding:28px 24px 8px; text-align:center;">
      <h1 style="color:#C8A661; margin:0 0 6px; font-size:22px;">Your CLEANBI Report is Ready</h1>
      <p style="color:#94a3b8; margin:0; font-size:14px;">${safeAddress}</p>
    </div>
    <div style="padding:8px 24px 24px;">
      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 20px;">
        The full 17-factor PDF is generated and ready to download. It covers demographics, competition, traffic, walk/transit/bike scores, AI opportunity assessment, and revenue projection.
      </p>
      <div style="text-align:center; margin:24px 0;">
        <a href="${escHtml(safePdfUrl)}" style="display:inline-block; background:#C8A661; color:#09152B; padding:14px 32px; border-radius:6px; text-decoration:none; font-weight:700; font-size:15px;">
          Download PDF Report
        </a>
      </div>
      <div style="background:rgba(200,166,97,0.06); border:1px solid rgba(200,166,97,0.2); border-radius:8px; padding:16px; margin:18px 0;">
        <p style="color:#C8A661; font-size:12px; font-weight:700; margin:0 0 6px; letter-spacing:0.04em;">PREFER THE INTERACTIVE VERSION?</p>
        <p style="color:#ffffffcc; font-size:13px; line-height:1.6; margin:0 0 10px;">Open the live report in WashBizHub to drill into the map, competitor list, and category breakdowns.</p>
        <a href="${escHtml(safeLiveUrl)}" style="color:#C8A661; font-size:13px; font-weight:600; text-decoration:none;">Open live report →</a>
      </div>
      <div style="background:rgba(43,181,178,0.08); border:1px solid rgba(43,181,178,0.25); border-radius:8px; padding:16px; margin:18px 0;">
        <p style="color:#5EEAD4; font-size:12px; font-weight:700; margin:0 0 6px; letter-spacing:0.04em;">QUESTIONS ABOUT YOUR REPORT?</p>
        <p style="color:#ffffffcc; font-size:13px; line-height:1.6; margin:0 0 12px;">Why this grade? What's dragging the score down? Could the location push to an A? Ask WashBizHub's AI advisor — answers in seconds, grounded in your actual scores.</p>
        <a href="${escHtml(safeLiveUrl)}#ask" style="display:inline-block; background:#2BB5B2; color:#0A1628; padding:10px 22px; border-radius:6px; text-decoration:none; font-weight:700; font-size:13px;">Ask AI About This Report →</a>
      </div>
    </div>`;

  const html = wrapEmail(inner, {
    preheader: `17-factor CLEANBI PDF for ${address.slice(0, 80)} — ready to download.`,
    footerNote: `Editorially independent — CLEANBI scores are produced by the same 17-factor methodology regardless of equipment, service, or financing relationships. <a href="https://washbizhub.com/transparency" style="color:#C8A661; text-decoration:none;">How we make money →</a>`,
  });

  try {
    await sendEmail({ to, subject, html, source: "cleanbi_pdf_ready" });
    console.log(`[email] CLEANBI PDF ready sent (${source}) → ${to} (${address})`);
  } catch (err: any) {
    console.error(
      `[email] CLEANBI PDF ready FAILED (${source}) → ${to}:`,
      err?.message || err,
    );
  }
}
