import { sendEmail } from "../resend-client";
import { wrapEmail } from "./_layout";

function getBaseUrl(): string {
  const dev = process.env.REPLIT_DEV_DOMAIN;
  if (dev) return dev.startsWith("http") ? dev : `https://${dev}`;
  return "https://washbizhub.com";
}

export async function sendCleanbiApiKeyReadyEmail(args: {
  to: string;
  apiKey: string;
  planLabel: string;
  isCreditPack?: boolean;
  credits?: number;
}): Promise<void> {
  const { to, apiKey, planLabel, isCreditPack, credits } = args;
  if (!to || !apiKey) return;

  const baseUrl = getBaseUrl();
  const docsUrl = `${baseUrl}/developer-portal`;
  const subject = `Your CLEANBI API key — ${planLabel}`;
  const headline = isCreditPack
    ? `${credits?.toLocaleString() || ""} credits added`
    : `${planLabel} is live`;

  const inner = `
    <div style="padding:28px 24px 8px; text-align:center;">
      <h1 style="color:#C8A661; margin:0 0 6px; font-size:22px;">${headline}</h1>
      <p style="color:#94a3b8; margin:0; font-size:14px;">Your API key is below. Save it now — we can't show it again.</p>
    </div>
    <div style="padding:8px 24px 24px;">
      <div style="background:#0A1628; border:1px solid rgba(200,166,97,0.35); border-radius:8px; padding:18px; margin:18px 0;">
        <p style="color:#94a3b8; font-size:11px; font-weight:700; margin:0 0 8px; letter-spacing:0.06em;">YOUR API KEY</p>
        <code style="display:block; color:#5EEAD4; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:13px; word-break:break-all; line-height:1.5;">${apiKey}</code>
      </div>
      <p style="color:#ffffffcc; font-size:14px; line-height:1.6; margin:0 0 14px;">
        Store this somewhere safe (1Password, your secrets manager, your .env file). For security we only show the raw key once — after this email it's hashed in our database.
      </p>
      <p style="color:#ffffffcc; font-size:14px; line-height:1.6; margin:0 0 18px;">
        Pass it as <code style="color:#5EEAD4;">X-API-Key: ${apiKey.slice(0, 20)}…</code> on requests to
        <code style="color:#5EEAD4;">/api/v1/cleanbi/score</code>, <code style="color:#5EEAD4;">/analyze</code>, <code style="color:#5EEAD4;">/competitors</code>, and <code style="color:#5EEAD4;">/demographics</code>.
      </p>
      <div style="text-align:center; margin:22px 0;">
        <a href="${docsUrl}" style="display:inline-block; background:#C8A661; color:#09152B; padding:14px 32px; border-radius:6px; text-decoration:none; font-weight:700; font-size:15px;">Open API Docs</a>
      </div>
      <div style="background:rgba(43,181,178,0.08); border:1px solid rgba(43,181,178,0.25); border-radius:8px; padding:14px; margin:18px 0;">
        <p style="color:#5EEAD4; font-size:12px; font-weight:700; margin:0 0 6px; letter-spacing:0.04em;">LOST THE KEY?</p>
        <p style="color:#ffffffcc; font-size:13px; line-height:1.6; margin:0;">Reply to this email and we'll rotate it. You'll get a new one and the old one stops working immediately.</p>
      </div>
    </div>`;

  const html = wrapEmail(inner, {
    preheader: "Your CLEANBI API key — save it now, we can't show it again.",
  });

  try {
    await sendEmail({
      to,
      subject,
      html,
      source: "cleanbi_api_key_ready",
    });
    console.log(`[email] CLEANBI API key delivery sent → ${to}`);
  } catch (err: any) {
    console.error(`[email] CLEANBI API key delivery FAILED → ${to}:`, err?.message || err);
  }
}
