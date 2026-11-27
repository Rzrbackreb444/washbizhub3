import { sendEmail } from "../resend-client";
import { wrapEmail } from "./_layout";

function getBaseUrl(): string {
  const dev = process.env.REPLIT_DEV_DOMAIN;
  if (dev) return dev.startsWith("http") ? dev : `https://${dev}`;
  return "https://washbizhub.com";
}

export async function sendErrorCodeCheatSheetEmail(args: {
  to: string;
}): Promise<void> {
  const { to } = args;
  if (!to) return;

  const baseUrl = getBaseUrl();
  const dexterUrl = `${baseUrl}/error-codes/dexter`;
  const speedQueenUrl = `${baseUrl}/error-codes/speed-queen`;
  const allCodesUrl = `${baseUrl}/error-codes`;
  const subject = "Your Dexter & Speed Queen Error Code Cheat Sheet";

  const inner = `
    <div style="padding:28px 24px 8px; text-align:center;">
      <h1 style="color:#C8A661; margin:0 0 6px; font-size:22px;">Your Error Code Cheat Sheet</h1>
      <p style="color:#94a3b8; margin:0; font-size:14px;">Every Dexter and Speed Queen code, every fix.</p>
    </div>
    <div style="padding:8px 24px 24px;">
      <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 20px;">
        Bookmark these two pages and keep them open the next time a machine throws a code. Tape the printable view to the wall behind your line and stop guessing at 2am service calls.
      </p>
      <div style="text-align:center; margin:24px 0;">
        <a href="${dexterUrl}" style="display:inline-block; background:#C8A661; color:#09152B; padding:14px 32px; border-radius:6px; text-decoration:none; font-weight:700; font-size:15px; margin:0 6px 10px;">
          Open Dexter Codes
        </a>
        <a href="${speedQueenUrl}" style="display:inline-block; background:#C8A661; color:#09152B; padding:14px 32px; border-radius:6px; text-decoration:none; font-weight:700; font-size:15px; margin:0 6px 10px;">
          Open Speed Queen Codes
        </a>
      </div>
      <div style="background:rgba(200,166,97,0.06); border:1px solid rgba(200,166,97,0.2); border-radius:8px; padding:16px; margin:18px 0;">
        <p style="color:#C8A661; font-size:12px; font-weight:700; margin:0 0 6px; letter-spacing:0.04em;">RUN A DIFFERENT BRAND?</p>
        <p style="color:#ffffffcc; font-size:13px; line-height:1.6; margin:0 0 10px;">We also cover Continental Girbau, Huebsch, Maytag, LG Commercial, and Wascomat.</p>
        <a href="${allCodesUrl}" style="color:#C8A661; font-size:13px; font-weight:600; text-decoration:none;">See every brand →</a>
      </div>
      <div style="background:rgba(43,181,178,0.08); border:1px solid rgba(43,181,178,0.25); border-radius:8px; padding:16px; margin:18px 0;">
        <p style="color:#5EEAD4; font-size:12px; font-weight:700; margin:0 0 6px; letter-spacing:0.04em;">STILL STUCK?</p>
        <p style="color:#ffffffcc; font-size:13px; line-height:1.6; margin:0 0 12px;">Service Guy AI walks through the diagnosis step by step and logs the ticket so you can spot repeat offenders.</p>
        <a href="${baseUrl}/service-guy-ai" style="display:inline-block; background:#2BB5B2; color:#0A1628; padding:10px 22px; border-radius:6px; text-decoration:none; font-weight:700; font-size:13px;">Ask Service Guy AI →</a>
      </div>
    </div>`;

  const html = wrapEmail(inner, {
    preheader: "Every Dexter and Speed Queen code, every fix — in one place.",
  });

  try {
    await sendEmail({
      to,
      subject,
      html,
      source: "error_code_cheat_sheet",
      dedupeWindowMinutes: 60 * 24,
    });
    console.log(`[email] Error code cheat sheet sent → ${to}`);
  } catch (err: any) {
    console.error(`[email] Error code cheat sheet FAILED → ${to}:`, err?.message || err);
  }
}
