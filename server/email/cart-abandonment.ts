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

export interface CartAbandonmentArgs {
  to: string;
  productName: string;
  priceLabel?: string;
  checkoutUrl: string;
  source?: string;
}

export function renderCartAbandonmentEmail(args: CartAbandonmentArgs): {
  subject: string;
  html: string;
} {
  const baseUrl = getBaseUrl();
  const safeProduct = escHtml(args.productName);
  const safePrice = args.priceLabel ? escHtml(args.priceLabel) : null;
  const safeCheckout = safeUrl(args.checkoutUrl, baseUrl);
  const subject = `Did your browser crash? Your ${args.productName.slice(0, 120)} is waiting.`;

  const inner = `
    <div style="padding:32px 24px 8px; text-align:center;">
      <div style="display:inline-block; padding:6px 14px; background:rgba(200,166,97,0.12); border:1px solid rgba(200,166,97,0.3); border-radius:999px; color:#C8A661; font-size:11px; font-weight:700; letter-spacing:0.12em; text-transform:uppercase;">
        Cart Saved
      </div>
      <h1 style="color:#ffffff; margin:18px 0 10px; font-size:24px; line-height:1.25;">
        Did your browser crash?
      </h1>
      <p style="color:#C8A661; margin:0; font-size:16px; font-weight:600;">
        Your ${safeProduct} is waiting.
      </p>
    </div>
    <div style="padding:8px 24px 28px;">
      <p style="color:#ffffffcc; font-size:15px; line-height:1.65; margin:18px 0 22px; text-align:center;">
        We saved your spot. Pick up right where you left off — no need to re-enter anything.
      </p>

      <div style="text-align:center; margin:24px 0 18px;">
        <a href="${escHtml(safeCheckout)}" style="display:inline-block; background:#C8A661; color:#09152B; padding:16px 38px; border-radius:6px; text-decoration:none; font-weight:700; font-size:16px; letter-spacing:0.01em;">
          Resume Checkout${safePrice ? ` — ${safePrice}` : ""}
        </a>
      </div>

      <p style="color:#ffffff66; font-size:12px; line-height:1.5; margin:8px 0 24px; text-align:center;">
        Link expires in 24 hours. Secured by Stripe.
      </p>

      <div style="background:rgba(200,166,97,0.06); border:1px solid rgba(200,166,97,0.2); border-radius:8px; padding:16px 18px; margin:8px 0 0;">
        <p style="color:#C8A661; font-size:12px; font-weight:700; margin:0 0 6px; letter-spacing:0.06em;">SECOND-GUESSING?</p>
        <p style="color:#ffffffcc; font-size:13px; line-height:1.6; margin:0;">
          Every WashBizHub product is built on real laundromat data, not guesswork. If something doesn't deliver, reply to this email and we'll make it right.
        </p>
      </div>
    </div>`;

  const html = wrapEmail(inner, {
    preheader: `Your ${args.productName} cart is still saved — finish in one click.`,
    showAAdvantage: false,
    footerNote: `You're receiving this because you started a checkout at WashBizHub. We won't keep nagging you.`,
  });

  return { subject, html };
}

export async function sendCartAbandonmentEmail(
  args: CartAbandonmentArgs,
): Promise<void> {
  const { to } = args;
  if (!to || !args.checkoutUrl) return;

  const { subject, html } = renderCartAbandonmentEmail(args);

  // NOTE: do NOT swallow send errors here. The BullMQ worker relies on a
  // thrown error to trigger its exponential-backoff retry policy. The 24h
  // dedupe window in resend-client prevents accidental duplicate deliveries
  // even if a retry races with a successful send.
  await sendEmail({
    to,
    subject,
    html,
    source: args.source || "cart_abandonment",
    dedupeWindowMinutes: 60 * 24,
  });
  console.log(`[email] Cart abandonment sent → ${to} (${args.productName})`);
}
