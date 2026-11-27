// Cancellation save-offer — fires from the Stripe customer.subscription.deleted
// webhook ALONGSIDE the existing cancellation receipt. Single send per
// cancellation event; idempotent via sent_lifecycle_emails (kind=cancel_save).
//
// Strategy: don't beg, offer real value. Remind them what they had and that
// it's one click away, plus a one-question exit survey link. If they answer the survey
// they self-segment (price / didn't_use / found_alternative / shutting_down)
// and the next nurture track adapts.

import { sendEmail } from "../resend-client";
import { wrapEmail } from "./_layout";

function escHtml(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const BASE = "https://washbizhub.com";

export async function sendCancelSaveOfferEmail(args: {
  to: string;
  firstName?: string;
  tier?: string;
}): Promise<boolean> {
  const { to, firstName, tier } = args;
  if (!to) return false;
  const name = firstName ? escHtml(firstName) : "there";
  const tierLabel = tier === "business" ? "Broker / Elite" : "Pro";

  const subject = `Before you go — everything you had is one click away`;

  const html = wrapEmail(`
    <div style="padding:28px 24px 8px;">
      <h1 style="color:#C8A661;margin:0 0 6px;font-size:22px;">We hate to see you go</h1>
    </div>
    <div style="padding:8px 24px 24px;">
      <p style="color:#ffffffcc;font-size:15px;line-height:1.6;margin:0 0 16px;">Hey ${name},</p>
      <p style="color:#ffffffcc;font-size:15px;line-height:1.6;margin:0 0 18px;">
        Your ${escHtml(tierLabel)} cancellation is processed — you keep access through the end of your current period. No surprises, no re-charges.
      </p>
      <p style="color:#ffffffcc;font-size:15px;line-height:1.6;margin:0 0 18px;">
        Two things before we step back:
      </p>
      <div style="background:#0F2138;border:1px solid #C8A661;border-radius:8px;padding:20px;margin:0 0 18px;">
        <h2 style="color:#C8A661;margin:0 0 10px;font-size:17px;">1. Your tools are still here if you want them back</h2>
        <p style="color:#ffffffcc;font-size:14px;line-height:1.6;margin:0 0 14px;">
          Reactivate any time and your full ${escHtml(tierLabel)} access is restored immediately — unlimited CLEANBI analyses, Acquisition Memos, Deal Alerts, and everything else you had.
        </p>
        <a href="${BASE}/pricing?intent=winback" style="display:inline-block;padding:12px 24px;background:#C8A661;color:#0A1628;text-decoration:none;border-radius:6px;font-weight:700;font-size:14px;">
          Reactivate my account →
        </a>
      </div>
      <div style="background:#0F2138;border:1px solid #ffffff22;border-radius:8px;padding:20px;margin:0 0 18px;">
        <h2 style="color:#fff;margin:0 0 10px;font-size:16px;">2. One question — what happened?</h2>
        <p style="color:#ffffffcc;font-size:14px;line-height:1.6;margin:0 0 14px;">
          We read every reply. If we built the wrong thing or missed your use case, we want to know.
        </p>
        <a href="${BASE}/exit-survey?from=cancel" style="color:#2BB5B2;text-decoration:none;font-weight:600;font-size:14px;">
          Take the 30-second survey →
        </a>
      </div>
      <p style="color:#ffffff88;font-size:13px;line-height:1.5;margin:18px 0 0;text-align:center;">
        Your saved CLEANBI reports, memos, and analyses stay accessible read-only — forever.
      </p>
    </div>
  `, {
    preheader: `Your ${tierLabel} access stays active through the end of your billing period.`,
    unsubscribeUrl: `${BASE}/account/notifications`,
  });

  return sendEmail({ to, subject, html });
}
