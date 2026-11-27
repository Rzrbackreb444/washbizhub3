// Generic post-purchase Resend receipt for any paid product whose
// fulfillment is not the CLEANBI PDF flow (which has its own dedicated
// `cleanbi-pdf-ready.ts` template — keep that one for the highest-volume
// CLEANBI buyers, use this for everything else).
//
// Style mirrors `cleanbi-pdf-ready.ts`: navy/gold WashBizHub brand,
// AAdvantage cross-sell footer, sanitized HTML. One template parametrized
// by product so we don't fan out a file per SKU.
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

function safeUrl(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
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

export interface PaidProductReceiptArgs {
  to: string;
  /** Display name of the product/SKU — e.g. "SBA Lender Pack". */
  productName: string;
  /** One-line description shown under the H1. */
  productSubtitle?: string;
  /** Primary CTA label — e.g. "Download PDF", "Open Report", "Open Template". */
  ctaLabel: string;
  /** Primary CTA destination URL. */
  ctaUrl: string;
  /** Body paragraph between the H1 and CTA. Defaults to a generic thank-you. */
  bodyText?: string;
  /** Optional secondary link block ({label, url}) — e.g. live report link. */
  secondaryLink?: { title: string; description: string; label: string; url: string };
  /** Optional amount in cents to print on the receipt. */
  amountCents?: number;
  /** Resend tagging for logs. */
  source: string;
  /**
   * Optional companion-product cross-sell.
   *  - "memo": shown to SBA Lender Pack buyers — sells the missing Acquisition Memo.
   *  - "sba":  shown to standalone Acquisition Memo buyers — sells the missing SBA Lender Pack.
   * Pair-half buyers (Buyer Bundle) should NOT pass this flag.
   */
  addOnUpsell?: "memo" | "sba";
}

export async function sendPaidProductReceiptEmail(
  args: PaidProductReceiptArgs,
): Promise<void> {
  const {
    to,
    productName,
    productSubtitle,
    ctaLabel,
    ctaUrl,
    bodyText,
    secondaryLink,
    amountCents,
    source,
    addOnUpsell,
  } = args;
  if (!to || !productName) return;

  const baseUrl = getBaseUrl();
  const safeCta = safeUrl(ctaUrl, baseUrl);
  const safeSecondary = secondaryLink ? safeUrl(secondaryLink.url, baseUrl) : null;
  const safeProduct = escHtml(productName);
  const safeSubtitle = productSubtitle ? escHtml(productSubtitle) : "";
  const subject = `Your ${productName} is ready`;

  const amountLine =
    typeof amountCents === "number" && amountCents > 0
      ? `<p style="color: #94a3b8; margin: 6px 0 0; font-size: 12px;">Receipt: $${(amountCents / 100).toFixed(2)} USD</p>`
      : "";

  const body = bodyText
    ? escHtml(bodyText)
    : `Thanks for your purchase — your ${escHtml(productName)} is ready below. If you ever need help, just reply to this email.`;

  const secondary = safeSecondary && secondaryLink
    ? `
        <div style="background: rgba(200,166,97,0.06); border: 1px solid rgba(200,166,97,0.2); border-radius: 8px; padding: 16px; margin: 20px 0;">
          <p style="color: #C8A661; font-size: 12px; font-weight: 700; margin: 0 0 6px; letter-spacing: 0.04em;">${escHtml(secondaryLink.title.toUpperCase())}</p>
          <p style="color: #ffffffcc; font-size: 13px; line-height: 1.6; margin: 0 0 10px;">${escHtml(secondaryLink.description)}</p>
          <a href="${escHtml(safeSecondary)}" style="color: #C8A661; font-size: 13px; font-weight: 600; text-decoration: none;">${escHtml(secondaryLink.label)} →</a>
        </div>`
    : "";

  // Companion-product cross-sell. SBA buyers see the Memo upsell; standalone
  // Memo buyers see the SBA upsell. Bundle buyers don't pass addOnUpsell.
  const addOnBlock = (() => {
    if (addOnUpsell === "memo") {
      const url = `${baseUrl}/acquisition-memo?utm_source=email&utm_medium=sba_receipt&utm_campaign=memo_addon`;
      const bundleUrl = `${baseUrl}/buyer-bundle?utm_source=email&utm_medium=sba_receipt&utm_campaign=bundle_upgrade`;
      return `
        <div style="background: linear-gradient(135deg, rgba(200,166,97,0.12) 0%, rgba(200,166,97,0.04) 100%); border: 1px solid rgba(200,166,97,0.35); border-radius: 8px; padding: 18px; margin: 24px 0;">
          <p style="color: #C8A661; font-size: 11px; font-weight: 700; margin: 0 0 8px; letter-spacing: 0.06em;">★ ADD THE ACQUISITION MEMO — $129</p>
          <p style="color: #ffffff; font-size: 14px; font-weight: 600; margin: 0 0 8px;">The 15-section investment memo that decides BUY vs PASS.</p>
          <p style="color: #ffffffcc; font-size: 13px; line-height: 1.55; margin: 0 0 12px;">Executive verdict, 17-factor scorecard, demographics, competition atlas, financial model with NOI math, risk register, max-offer cap, negotiation playbook, 90-day plan. PDF emailed in ~2 minutes for the same address.</p>
          <a href="${escHtml(url)}" style="display: inline-block; background: #C8A661; color: #09152B; padding: 9px 18px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 13px;">Add the Memo →</a>
          <p style="color: #ffffff99; font-size: 12px; line-height: 1.55; margin: 12px 0 0;">Or grab the <a href="${escHtml(bundleUrl)}" style="color:#C8A661; text-decoration:none; font-weight:600;">Buyer Bundle ($249, save $59)</a> if you wish you'd done both upfront.</p>
        </div>`;
    }
    if (addOnUpsell === "sba") {
      const url = `${baseUrl}/sba-lender-pack?utm_source=email&utm_medium=memo_receipt&utm_campaign=sba_addon`;
      const bundleUrl = `${baseUrl}/buyer-bundle?utm_source=email&utm_medium=memo_receipt&utm_campaign=bundle_upgrade`;
      return `
        <div style="background: linear-gradient(135deg, rgba(200,166,97,0.12) 0%, rgba(200,166,97,0.04) 100%); border: 1px solid rgba(200,166,97,0.35); border-radius: 8px; padding: 18px; margin: 24px 0;">
          <p style="color: #C8A661; font-size: 11px; font-weight: 700; margin: 0 0 8px; letter-spacing: 0.06em;">★ ADD THE SBA LENDER PACK — $179</p>
          <p style="color: #ffffff; font-size: 14px; font-weight: 600; margin: 0 0 8px;">Walk into your lender meeting with a complete file.</p>
          <p style="color: #ffffffcc; font-size: 13px; line-height: 1.55; margin: 0 0 12px;">Bank-ready SBA packet for the same address: 5-yr proforma + DSCR, sources & uses, BLS employment + Census demographics with citations, SBA 7(a) eligibility checklist, banker cover memo. Ready in 60 seconds.</p>
          <a href="${escHtml(url)}" style="display: inline-block; background: #C8A661; color: #09152B; padding: 9px 18px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 13px;">Add the SBA Pack →</a>
          <p style="color: #ffffff99; font-size: 12px; line-height: 1.55; margin: 12px 0 0;">Or grab the <a href="${escHtml(bundleUrl)}" style="color:#C8A661; text-decoration:none; font-weight:600;">Buyer Bundle ($249, save $59)</a> — applies credit for what you already bought.</p>
        </div>`;
    }
    return "";
  })();

  // Canonical S4 Pro cross-sell — fires on EVERY paid-product receipt so we never
  // miss a high-intent buyer moment. Mirrors the outcome triplet shown on
  // pricing.tsx, credit-success.tsx, report-success.tsx, UpgradeModal.tsx.
  const proCrossSellUrl = `${baseUrl}/pricing?utm_source=email&utm_medium=paid_receipt&utm_campaign=pro_cross_sell`;
  const proCrossSell = `
        <div style="background: linear-gradient(135deg, rgba(200,166,97,0.10) 0%, rgba(200,166,97,0.04) 100%); border: 1px solid rgba(200,166,97,0.3); border-radius: 8px; padding: 18px; margin: 24px 0;">
          <p style="color: #C8A661; font-size: 11px; font-weight: 700; margin: 0 0 8px; letter-spacing: 0.06em; text-transform: uppercase;">★ Pro pays for itself in 2 reports</p>
          <p style="color: #ffffff; font-size: 14px; font-weight: 600; margin: 0 0 12px; line-height: 1.5;">Three outcomes you can't get from a one-off purchase:</p>
          <ol style="color: #ffffffcc; font-size: 13px; line-height: 1.7; margin: 0 0 14px; padding-left: 18px;">
            <li style="margin-bottom: 4px;"><strong style="color: #ffffff;">Avoid the $200K mistake</strong> — score every deal before you offer (unlimited CLEANBI + competitor maps)</li>
            <li style="margin-bottom: 4px;"><strong style="color: #ffffff;">Be first on good deals</strong> — Deal Alerts email you when new listings match your buy box</li>
            <li><strong style="color: #ffffff;">Underwrite with confidence</strong> — full PDFs, Hood Reports, My Laundromat dashboard</li>
          </ol>
          <a href="${escHtml(proCrossSellUrl)}" style="display: inline-block; background: #C8A661; color: #09152B; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 13px;">Get Pro — $149/mo after</a>
        </div>`;

  const inner = `
    <div style="padding:28px 24px 8px; text-align:center;">
      <h1 style="color:#C8A661; margin:0 0 6px; font-size:22px;">${safeProduct}</h1>
      ${safeSubtitle ? `<p style="color:#94a3b8; margin:0; font-size:14px;">${safeSubtitle}</p>` : ""}
      ${amountLine}
    </div>
    <div style="padding:8px 24px 24px;">
      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 20px;">${body}</p>
      <div style="text-align:center; margin:24px 0;">
        <a href="${escHtml(safeCta)}" style="display:inline-block; background:#C8A661; color:#09152B; padding:14px 32px; border-radius:6px; text-decoration:none; font-weight:700; font-size:15px;">
          ${escHtml(ctaLabel)}
        </a>
      </div>
      ${secondary}
      ${addOnBlock}
      ${proCrossSell}
      <div style="background:rgba(16,185,129,0.08); border:1px solid rgba(16,185,129,0.35); border-radius:8px; padding:14px 16px; margin:24px 0;">
        <p style="color:#34d399; font-size:12px; font-weight:700; margin:0 0 6px; letter-spacing:0.04em;">✓ 30-DAY NO-QUESTIONS-ASKED GUARANTEE</p>
        <p style="color:#ffffffcc; font-size:13px; line-height:1.55; margin:0;">If ${escHtml(productName)} didn't help you make a smarter decision, just reply to this email — we refund same hour. Funds back on your card in 5–10 business days (Stripe's timeline, not ours). <a href="${getBaseUrl()}/refund-policy" style="color:#34d399; text-decoration:underline;">Full policy</a>.</p>
      </div>
    </div>
  `;
  const html = wrapEmail(inner, {
    preheader: `Your ${productName} is ready inside.`,
    footerNote: `Editorially independent — recommendations stand whether or not you buy equipment, service, or financing from us. <a href="${getBaseUrl()}/transparency" style="color:#C8A661; text-decoration:none;">How we make money →</a>`,
  });

  try {
    // sendEmail returns {success:false} on failure rather than throwing — so we
    // MUST check the return value, otherwise a failed Resend call is reported as
    // success in logs and the operator never knows the buyer didn't get the
    // email. The previous "log sent immediately after await" was a silent-fail.
    const result = await sendEmail({ to, subject, html, source });
    if (result.success) {
      console.log(`[email] paid-product receipt sent (${source}) → ${to} (${productName}) id=${result.messageId}`);
    } else {
      console.error(`[email] paid-product receipt FAILED (${source}) → ${to} (${productName}): ${result.error}`);
    }
  } catch (err: any) {
    console.error(
      `[email] paid-product receipt THREW (${source}) → ${to} (${productName}):`,
      err?.message || err,
    );
  }
}
