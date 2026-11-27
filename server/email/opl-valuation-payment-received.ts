/**
 * Sent immediately after Stripe checkout for any OPLBI tier completes.
 * Hands the buyer the unguessable intake-form link so they can submit
 * plant data; valuation generation does not start until intake is filled.
 *
 * Wrapped in branded navy/gold layout. AAdvantage CTA suppressed (B2B
 * audience — equipment partner irrelevant).
 */
import { sendEmail } from "../resend-client";
import { wrapEmail } from "./_layout";

const TIER_LABEL: Record<string, string> = {
  scoping: "OPL Scoping Memo + Call",
  valuation: "Full OPL Plant Valuation",
  lender_pack: "OPL SBA Lender-Grade Pack",
};

const TIER_TURNAROUND: Record<string, string> = {
  scoping: "5-7 business days after intake",
  valuation: "7-10 business days after intake",
  lender_pack: "10-14 business days after intake (includes lender Q&A call)",
};

function escHtml(s: string): string {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function getBaseUrl(): string {
  const dev = process.env.REPLIT_DEV_DOMAIN;
  if (dev) return dev.startsWith("http") ? dev : `https://${dev}`;
  return "https://washbizhub.com";
}

export async function sendOplValuationPaymentReceivedEmail(args: {
  to: string;
  tier: "scoping" | "valuation" | "lender_pack";
  intakeToken: string;
  slug: string;
  amountDollars: number;
}): Promise<void> {
  const { to, tier, intakeToken, slug, amountDollars } = args;
  if (!to || !intakeToken) return;

  const baseUrl = getBaseUrl();
  const intakeUrl = `${baseUrl}/oplbi-intake?token=${encodeURIComponent(intakeToken)}&slug=${encodeURIComponent(slug)}`;
  const label = TIER_LABEL[tier] || "OPL Valuation";
  const turnaround = TIER_TURNAROUND[tier] || "7-10 business days";

  const inner = `
    <div style="padding:32px;">
      <p style="color:#C8A661; margin:0 0 6px; font-size:11px; letter-spacing:0.16em; font-weight:700; text-transform:uppercase;">WashBizHub OPL BI</p>
      <h1 style="color:#ffffff; margin:0 0 6px; font-size:22px;">Payment received — let's get your plant data</h1>
      <p style="color:#C8A661; margin:0 0 22px; font-size:13px;">${escHtml(label)} · $${amountDollars.toLocaleString()}</p>

      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 18px;">
        Thanks for your purchase. To start your <strong style="color:#fff;">${escHtml(label)}</strong>, we need a short intake form (~10 minutes) covering plant volume, customer mix, equipment list, financials, and accreditation status.
      </p>
      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 22px;">
        Estimated turnaround once we receive your intake: <strong style="color:#fff;">${escHtml(turnaround)}</strong>. Anything you can't fill out, leave blank — we'll follow up.
      </p>

      <div style="text-align:center; margin:24px 0;">
        <a href="${escHtml(intakeUrl)}" style="display:inline-block; background:#C8A661; color:#09152B; padding:14px 32px; border-radius:6px; text-decoration:none; font-weight:700; font-size:14px; letter-spacing:0.04em;">
          COMPLETE PLANT INTAKE →
        </a>
      </div>

      <div style="background:rgba(200,166,97,0.06); border:1px solid rgba(200,166,97,0.2); border-radius:8px; padding:14px; margin:0 0 14px;">
        <p style="color:#C8A661; font-size:11px; font-weight:700; margin:0 0 6px; letter-spacing:0.06em;">QUESTIONS?</p>
        <p style="color:#ffffffcc; font-size:13px; line-height:1.6; margin:0;">Reply directly to this email. Nick Kremers handles every OPL valuation personally.</p>
      </div>

      <p style="color:#94a3b8; font-size:11px; line-height:1.6; margin:0;">
        Save this email — the intake link is unique to your purchase. If you lose it, reply and we'll resend.
      </p>
    </div>`;

  const html = wrapEmail(inner, {
    preheader: `Plant intake link inside · ${label}`,
    showAAdvantage: false,
  });

  try {
    await sendEmail({
      to,
      subject: `Plant intake form — your ${label} is queued`,
      html,
      source: "opl_valuation_payment_received",
      replyTo: "info@washbizhub.com",
    });
    console.log(`[email] OPL payment-received → ${to} tier=${tier}`);
  } catch (err: any) {
    console.error(`[email] OPL payment-received FAILED → ${to}:`, err?.message || err);
  }
}
