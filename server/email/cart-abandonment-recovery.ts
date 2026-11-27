/**
 * Cart Abandonment RECOVERY email
 * -------------------------------
 * Fired off the Stripe `checkout.session.expired` webhook (after a ~10min
 * BullMQ delay). Distinct from the existing `cart-abandonment.ts` template
 * (which is the 1h/24h scheduled nudge sent BEFORE expiry).
 *
 * Design notes:
 *   - Uses the shared wrapEmail() shell so it matches the rest of the brand.
 *   - Single tap to pay: the CTA links to /api/checkout-recovery/:token
 *     which mints a FRESH Stripe Checkout Session (the original is dead).
 *   - One product-specific social-proof line + one price line. No fluff.
 *   - Prices are passed in (cents) by the caller, which sources them from
 *     shared/subscription-tiers.ts — no copy-time hard-coding.
 */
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

function formatPrice(cents: number): string {
  const dollars = Math.round(cents / 100);
  return `$${dollars.toLocaleString("en-US")}`;
}

export type RecoveryProductKey =
  | "cleanbi_report"
  | "acquisition_memo"
  | "sba_lender_pack"
  | "buyer_bundle"
  | "doctrine_academy"
  | "credit_purchase"
  | "pro_subscription";

export interface RecoveryCopy {
  subject: string;
  headline: string;
  subline: string;
  socialProof: string;
  ctaLabel: string;
}

/**
 * Per-product copy. Address is interpolated into subline when relevant.
 * Prices live in priceCents and are formatted at render time so this map
 * stays the only place we write product narrative.
 */
function getCopy(productKey: RecoveryProductKey, address: string | null, priceCents: number): RecoveryCopy {
  const priceLabel = formatPrice(priceCents);
  const safeAddress = address ? escHtml(address) : null;
  const addressClause = safeAddress ? ` on <strong>${safeAddress}</strong>` : "";

  switch (productKey) {
    case "acquisition_memo":
      return {
        subject: "Still want that Acquisition Memo?",
        headline: "Still want that Acquisition Memo?",
        subline: `You started checkout for the full 15-section Acquisition Memo${addressClause} but didn't finish. It generates in about two minutes once you complete payment.`,
        socialProof:
          "Boutique laundromat consultants charge $3,000–$5,000 and take 2–3 weeks for the same depth. The Memo lands in your inbox in minutes.",
        ctaLabel: `Resume Checkout — ${priceLabel}`,
      };
    case "sba_lender_pack":
      return {
        subject: "Your SBA Lender Pack is one click away.",
        headline: "Your SBA Lender Pack is one click away.",
        subline: `You started checkout for the bank-ready SBA loan packet${addressClause} but didn't finish. Lenders expect a 5-year proforma, DSCR, sources & uses, and a cover memo — we generate all of it.`,
        socialProof:
          "SBA prep services charge $1,500–$3,500 for a comparable packet and take 2–4 weeks. WashBizHub's pack is ready in 60 seconds.",
        ctaLabel: `Resume Checkout — ${priceLabel}`,
      };
    case "buyer_bundle":
      return {
        subject: "Your Buyer Bundle is still on the table.",
        headline: "Your Buyer Bundle is still on the table.",
        subline: `You started checkout for the Buyer Bundle${addressClause} but didn't finish. Both the Acquisition Memo AND the SBA Lender Pack for one bundled price — buying them separately costs more.`,
        socialProof:
          "Buyers who walk into a lender meeting already underwritten close 3× more deals. One checkout, both deliverables, same address.",
        ctaLabel: `Resume Checkout — ${priceLabel}`,
      };
    case "doctrine_academy":
      return {
        subject: "Doctrine Academy enrollment — still open.",
        headline: "Doctrine Academy enrollment — still open.",
        subline:
          "You started checkout for the Doctrine Academy but didn't finish. The 12-chapter operator playbook plus underwriting templates is still waiting — and enrollment includes 1 full year of WashBizHub Pro.",
        socialProof:
          "Most operators recover the cost on their first deal — one avoided bad-acquisition saves $200K+. Pro alone runs $1,490/yr.",
        ctaLabel: `Resume Checkout — ${priceLabel}`,
      };
    case "pro_subscription":
      return {
        subject: "Your WashBizHub Pro subscription — still open.",
        headline: "Pick up your Pro subscription.",
        subline:
          "You started checkout for WashBizHub Pro but didn't finish. Unlimited CLEANBI, 5 Acquisition Memos a month ($495 value), Deal Alerts, and the full operator dashboard. One avoided bad deal pays for the year.",
        socialProof:
          "Pro pays for itself the first time it stops you buying a money-pit laundromat. 30-day money-back guarantee — cancel anytime.",
        ctaLabel: `Resume Checkout`,
      };
    case "credit_purchase":
      return {
        subject: "Still want those report credits?",
        headline: "Still want those report credits?",
        subline:
          "You started checkout for a CLEANBI credit pack but didn't finish. Credits never expire and work across CLEANBI, Equipment Vault, and Listing Analyzer.",
        socialProof:
          "Credits are the fastest way to score multiple deals without committing to a subscription. They stack with Pro.",
        ctaLabel: `Resume Checkout — ${priceLabel}`,
      };
    case "cleanbi_report":
    default:
      return {
        subject: "Still want that CLEANBI report?",
        headline: "Still want that CLEANBI report?",
        subline: `You started checkout for the full 17-factor CLEANBI PDF${addressClause} but didn't finish. The report's still waiting — one click to pick up where you left off.`,
        socialProof:
          "RE consultants charge $500–$2,000 for the same depth. The CLEANBI PDF pays for itself the first time it stops you from buying a bad location.",
        ctaLabel: `Resume Checkout — ${priceLabel}`,
      };
  }
}

export interface RecoveryEmailArgs {
  to: string;
  productKey: RecoveryProductKey;
  priceCents: number;
  address?: string | null;
  recoveryUrl: string; // /api/checkout-recovery/:token (absolute)
  unsubscribeUrl?: string;
}

export function renderRecoveryEmail(args: RecoveryEmailArgs): { subject: string; html: string } {
  const copy = getCopy(args.productKey, args.address || null, args.priceCents);
  const safeCta = escHtml(args.recoveryUrl);

  const inner = `
    <div style="padding:32px 24px 8px; text-align:center;">
      <div style="display:inline-block; padding:6px 14px; background:rgba(200,166,97,0.12); border:1px solid rgba(200,166,97,0.3); border-radius:999px; color:#C8A661; font-size:11px; font-weight:700; letter-spacing:0.12em; text-transform:uppercase;">
        Checkout Expired
      </div>
      <h1 style="color:#ffffff; margin:18px 0 10px; font-size:24px; line-height:1.3;">
        ${escHtml(copy.headline)}
      </h1>
    </div>
    <div style="padding:0 24px 28px;">
      <p style="color:#ffffffcc; font-size:15px; line-height:1.65; margin:8px 0 22px;">
        ${copy.subline}
      </p>

      <div style="text-align:center; margin:24px 0 14px;">
        <a href="${safeCta}" style="display:inline-block; background:#C8A661; color:#09152B; padding:16px 38px; border-radius:6px; text-decoration:none; font-weight:700; font-size:16px; letter-spacing:0.01em;">
          ${escHtml(copy.ctaLabel)}
        </a>
      </div>

      <p style="color:#ffffff66; font-size:12px; line-height:1.5; margin:6px 0 22px; text-align:center;">
        One tap → fresh Stripe Checkout. Secured by Stripe.
      </p>

      <div style="background:rgba(200,166,97,0.06); border:1px solid rgba(200,166,97,0.2); border-radius:8px; padding:16px 18px; margin:8px 0 0;">
        <p style="color:#C8A661; font-size:12px; font-weight:700; margin:0 0 6px; letter-spacing:0.06em;">A QUICK REMINDER</p>
        <p style="color:#ffffffcc; font-size:13px; line-height:1.6; margin:0;">
          ${escHtml(copy.socialProof)}
        </p>
      </div>
    </div>`;

  const html = wrapEmail(inner, {
    preheader: copy.subline.replace(/<[^>]+>/g, "").slice(0, 140),
    showAAdvantage: false,
    unsubscribeUrl: args.unsubscribeUrl,
    footerNote: "You're receiving this because you started a WashBizHub checkout that expired before completion. We won't keep nagging.",
  });

  return { subject: copy.subject, html };
}

export async function sendRecoveryEmail(args: RecoveryEmailArgs): Promise<{ success: boolean; messageId?: string; deduped?: boolean; error?: string }> {
  if (!args.to || !args.recoveryUrl) return { success: false, error: "missing to/url" };
  const { subject, html } = renderRecoveryEmail(args);
  // 24h dedupe: a Stripe webhook replay or an admin manual re-enqueue must
  // never double-send. Throws on unrecoverable provider errors so the BullMQ
  // worker can retry with exponential backoff.
  return sendEmail({
    to: args.to,
    subject,
    html,
    source: "cart_abandonment_recovery",
    dedupeWindowMinutes: 60 * 24,
  });
}
