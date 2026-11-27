// "Your acquisition memo is ready" — premium delivery email with PDF attached.
// Sent immediately after async memo generation completes. Wrapped in the
// branded navy/gold layout (server/email/_layout.ts) so header/footer/AAdvantage
// CTA are consistent across every transactional send.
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

interface AcquisitionMemoReadyArgs {
  to: string;
  address: string;
  slug: string;
  score: number;
  grade: string;
  recommendation: "BUY" | "PASS" | "NEGOTIATE";
  pdfBuffer: Buffer;
  shareToken?: string | null;
  tier?: "full" | "lite";
  /** True when this memo was purchased as part of the Buyer Bundle (memo + SBA Pack).
   * Suppresses the post-purchase SBA upsell since the buyer already has it. */
  purchasedBundle?: boolean;
}

export async function sendAcquisitionMemoEmail(
  args: AcquisitionMemoReadyArgs,
): Promise<void> {
  const { to, address, slug, score, grade, recommendation, pdfBuffer, shareToken } = args;
  if (!to || !pdfBuffer) return;

  const tier = args.tier || "full";
  const isLite = tier === "lite";
  const productLabel = isLite ? "Acquisition Memo Lite" : "Acquisition Memo";
  const sectionsLine = isLite
    ? "Your Lite memo includes the three sections that drive the buy decision: <strong>Executive Verdict</strong> (BUY/PASS/NEGOTIATE + bottom line), <strong>Maximum Offer Cap</strong> (with walk-away price + comparable logic), and the <strong>Risk Register</strong>. View it online below. Upgrade to the full 15-section memo for $200 anytime within 14 days — the additional sections (financials, competition atlas, negotiation playbook, 90-day plan, SWOT) unlock instantly."
    : "Your full 15-section memo is attached as a PDF. It covers executive verdict, 17-factor scorecard, demographic deep-dive, competition atlas, financial model, risk register, maximum offer cap, negotiation playbook, 90-day operational plan, and methodology appendix.";

  const baseUrl = getBaseUrl();
  // Append the buyer share token so anonymous Stripe buyers (no account) can
  // open the viewer + download the PDF from their inbox without auth.
  const tokenQs = shareToken ? `?t=${encodeURIComponent(shareToken)}` : "";
  const viewerUrl = `${baseUrl}/acquisition-memo/${slug}${tokenQs}`;
  const safeAddr = escHtml(address);
  const safeViewer = escHtml(viewerUrl);
  const subject = `Your ${productLabel} for ${address.slice(0, 200)} is ready`;

  const verdictColor =
    recommendation === "BUY" ? "#16a34a" : recommendation === "PASS" ? "#dc2626" : "#d97706";

  const inner = `
    <div style="padding: 32px;">
      <p style="color:#C8A661; margin:0 0 6px; font-size:11px; letter-spacing:0.16em; font-weight:700; text-transform:uppercase;">WashBizHub Intelligence</p>
      <h1 style="color:#ffffff; margin:0 0 6px; font-size:22px;">Your ${escHtml(productLabel)} is Ready</h1>
      <p style="color:#C8A661; margin:0 0 22px; font-size:13px;">${safeAddr}</p>

      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin:0 0 24px;">
        <tr>
          <td style="background:rgba(200,166,97,0.08); border:1px solid rgba(200,166,97,0.25); border-radius:8px; padding:14px; width:33%;">
            <p style="color:#94a3b8; font-size:10px; letter-spacing:0.1em; margin:0 0 6px; font-weight:700;">SCORE</p>
            <p style="color:#ffffff; font-size:26px; font-weight:700; margin:0; line-height:1;">${score}<span style="color:#C8A661; font-size:13px;">/100</span></p>
          </td>
          <td style="width:8px;"></td>
          <td style="background:rgba(200,166,97,0.08); border:1px solid rgba(200,166,97,0.25); border-radius:8px; padding:14px; width:33%;">
            <p style="color:#94a3b8; font-size:10px; letter-spacing:0.1em; margin:0 0 6px; font-weight:700;">GRADE</p>
            <p style="color:#C8A661; font-size:26px; font-weight:700; margin:0; line-height:1;">${escHtml(grade)}</p>
          </td>
          <td style="width:8px;"></td>
          <td style="background:rgba(200,166,97,0.08); border:1px solid rgba(200,166,97,0.25); border-radius:8px; padding:14px; width:34%;">
            <p style="color:#94a3b8; font-size:10px; letter-spacing:0.1em; margin:0 0 6px; font-weight:700;">VERDICT</p>
            <p style="color:${verdictColor}; font-size:20px; font-weight:700; margin:0; line-height:1;">${escHtml(recommendation)}</p>
          </td>
        </tr>
      </table>

      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 22px;">
        ${sectionsLine}
      </p>

      <div style="text-align:center; margin:24px 0;">
        <a href="${safeViewer}" style="display:inline-block; background:#C8A661; color:#09152B; padding:14px 32px; border-radius:6px; text-decoration:none; font-weight:700; font-size:14px; letter-spacing:0.04em;">
          VIEW MEMO ONLINE
        </a>
      </div>

      ${isLite ? `<div style="background:rgba(200,166,97,0.08); border:1px solid rgba(200,166,97,0.3); border-radius:8px; padding:18px; margin:0 0 18px;">
        <p style="color:#C8A661; font-size:11px; font-weight:700; margin:0 0 8px; letter-spacing:0.06em;">UPGRADE TO FULL MEMO — $200</p>
        <p style="color:#ffffffcc; font-size:13px; line-height:1.55; margin:0 0 12px;">Unlock all 15 sections: 17-factor scorecard, financial model, competition atlas, negotiation playbook, 90-day plan, SWOT, and analyst notes. Same address — no need to start over.</p>
        <a href="${safeViewer}" style="color:#C8A661; font-size:13px; font-weight:700; text-decoration:none;">Open your memo to upgrade →</a>
      </div>` : ""}

      ${!isLite && !args.purchasedBundle ? `<div style="background:linear-gradient(135deg, rgba(200,166,97,0.12) 0%, rgba(200,166,97,0.04) 100%); border:1px solid rgba(200,166,97,0.35); border-radius:8px; padding:18px; margin:0 0 18px;">
        <p style="color:#C8A661; font-size:11px; font-weight:700; margin:0 0 8px; letter-spacing:0.06em;">★ ADD THE SBA LENDER PACK — $179</p>
        <p style="color:#ffffff; font-size:14px; font-weight:600; margin:0 0 8px;">Walk into your lender meeting with a complete file.</p>
        <p style="color:#ffffffcc; font-size:13px; line-height:1.55; margin:0 0 12px;">Bank-ready SBA packet for the same address: 5-yr proforma + DSCR, sources & uses, BLS employment + Census demographics with citations, SBA 7(a) eligibility checklist, banker cover memo. Ready in 60 seconds.</p>
        <a href="${escHtml(baseUrl)}/sba-lender-pack?utm_source=email&utm_medium=memo_receipt&utm_campaign=sba_addon&address=${encodeURIComponent(address)}" style="display:inline-block; background:#C8A661; color:#09152B; padding:9px 18px; border-radius:6px; text-decoration:none; font-weight:700; font-size:13px;">Add the SBA Pack →</a>
        <p style="color:#ffffff99; font-size:12px; line-height:1.55; margin:12px 0 0;">Or grab the <a href="${escHtml(baseUrl)}/buyer-bundle?utm_source=email&utm_medium=memo_receipt&utm_campaign=bundle_upgrade&address=${encodeURIComponent(address)}" style="color:#C8A661; text-decoration:none; font-weight:600;">Buyer Bundle ($249, save $59)</a> — applies credit for this memo if you upgrade.</p>
      </div>` : ""}

      <div style="background:rgba(200,166,97,0.06); border:1px solid rgba(200,166,97,0.2); border-radius:8px; padding:14px;">
        <p style="color:#C8A661; font-size:11px; font-weight:700; margin:0 0 6px; letter-spacing:0.06em;">QUESTIONS?</p>
        <p style="color:#ffffffcc; font-size:13px; line-height:1.6; margin:0;">Reply to this email — every memo gets a real human response within 24 hours.</p>
      </div>
    </div>`;

  const html = wrapEmail(inner, {
    preheader: `Score ${score}/100 · Grade ${grade} · ${recommendation} · ${address}`,
  });

  const filename = `WashBizHub-Acquisition-Memo-${slug}.pdf`;
  try {
    // CRITICAL: Lite tier MUST NOT receive the full PDF as an email attachment —
    // doing so trivially bypasses the server-side paywall (sections-filtering at
    // /api/acquisition-memo/:slug + 402 at /pdf). Lite buyers get the viewer
    // link only; the viewer is gated to 3 sections + an upgrade CTA. Full
    // buyers still get the PDF attached for offline access.
    await sendEmail({
      to,
      subject,
      html,
      source: "acquisition_memo_ready",
      replyTo: "info@washbizhub.com",
      attachments: isLite
        ? undefined
        : [{ filename, content: pdfBuffer.toString("base64") }],
    });
    console.log(`[email] Acquisition memo sent → ${to} (${address}) tier=${tier} attachedPdf=${!isLite}`);
  } catch (err: any) {
    console.error(`[email] Acquisition memo FAILED → ${to}:`, err?.message || err);
  }
}
