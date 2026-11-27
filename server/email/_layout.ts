/**
 * Branded email layout wrapper. Wraps any inner HTML body with the
 * WashBizHub navy/gold header and footer (logo, tagline, AAdvantage CTA,
 * legal/contact lines, unsubscribe link).
 *
 * Used by transactional + lifecycle emails so every send shares the same
 * "multi-million-dollar enterprise" feel. Existing per-email senders
 * (banker-report-ready, acquisition-memo-ready, etc.) can opt-in
 * incrementally — pass their HTML body to wrapEmail().
 */

const AADVANTAGE_URL =
  "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

export interface WrapEmailOptions {
  preheader?: string; // Hidden inbox preview text (~80 chars)
  unsubscribeUrl?: string;
  showAAdvantage?: boolean;
  footerNote?: string;
}

export function wrapEmail(innerHtml: string, opts: WrapEmailOptions = {}): string {
  const {
    preheader = "",
    unsubscribeUrl,
    showAAdvantage = true,
    footerNote,
  } = opts;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="dark light">
<meta name="supported-color-schemes" content="dark light">
<title>WashBizHub</title>
</head>
<body style="margin:0; padding:0; background:#0A1628; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
${preheader ? `<div style="display:none; font-size:1px; color:#0A1628; line-height:1px; max-height:0; max-width:0; opacity:0; overflow:hidden;">${escHtml(preheader)}</div>` : ""}
<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background:#0A1628;">
  <tr>
    <td align="center" style="padding:24px 12px;">
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="max-width:600px; width:100%; background:#0A1628; border-radius:12px; overflow:hidden; border:1px solid rgba(200,166,97,0.15);">
        <!-- HEADER -->
        <tr>
          <td align="center" style="padding:28px 24px 18px; border-bottom:2px solid #C8A661;">
            <a href="https://washbizhub.com" style="text-decoration:none;">
              <img src="https://washbizhub.com/washbizhub-logo.png" alt="WashBizHub" width="180" style="display:block; max-width:180px; height:auto; margin:0 auto;" />
            </a>
            <div style="color:#C8A661; font-size:11px; letter-spacing:0.2em; margin-top:10px; text-transform:uppercase; font-weight:700;">
              The Laundromat Operator's Edge
            </div>
          </td>
        </tr>
        <!-- BODY -->
        <tr>
          <td style="padding:0;">
            ${innerHtml}
          </td>
        </tr>
        <!-- AADVANTAGE CTA (optional) -->
        ${showAAdvantage ? `
        <tr>
          <td style="padding:0 24px 8px;">
            <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background:rgba(200,166,97,0.06); border:1px solid rgba(200,166,97,0.18); border-radius:8px;">
              <tr>
                <td style="padding:14px 16px;">
                  <div style="color:#C8A661; font-size:11px; font-weight:700; letter-spacing:0.08em; text-transform:uppercase; margin-bottom:6px;">Equipment & Funding</div>
                  <div style="color:#ffffffcc; font-size:13px; line-height:1.5;">
                    Buying a laundromat or upgrading equipment? Our partner AAdvantage Laundry handles equipment financing and SBA-friendly packages.
                    <a href="${AADVANTAGE_URL}" style="color:#C8A661; text-decoration:none; font-weight:600;">Get a quote →</a>
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>` : ""}
        <!-- FOOTER -->
        <tr>
          <td style="padding:24px; border-top:1px solid rgba(255,255,255,0.06); text-align:center;">
            ${footerNote ? `<p style="color:#ffffff66; font-size:12px; line-height:1.6; margin:0 0 14px;">${footerNote}</p>` : ""}
            <p style="color:#ffffff80; font-size:12px; line-height:1.5; margin:0 0 8px;">
              <a href="https://washbizhub.com/cleanbi-explorer" style="color:#C8A661; text-decoration:none;">CLEANBI</a>
              &nbsp;·&nbsp;
              <a href="https://washbizhub.com/my-laundromat" style="color:#C8A661; text-decoration:none;">My Laundromat</a>
              &nbsp;·&nbsp;
              <a href="https://washbizhub.com/acquisition-memo" style="color:#C8A661; text-decoration:none;">Memo</a>
              &nbsp;·&nbsp;
              <a href="https://washbizhub.com/sba-lender-pack" style="color:#C8A661; text-decoration:none;">SBA Pack</a>
            </p>
            <p style="color:#ffffff55; font-size:11px; line-height:1.5; margin:8px 0 0;">
              WashBizHub &nbsp;·&nbsp; <a href="mailto:info@washbizhub.com" style="color:#ffffff77; text-decoration:none;">info@washbizhub.com</a>
              ${unsubscribeUrl ? ` &nbsp;·&nbsp; <a href="${unsubscribeUrl}" style="color:#ffffff77; text-decoration:underline;">Unsubscribe</a>` : ""}
            </p>
            <p style="color:#ffffff44; font-size:10px; line-height:1.5; margin:8px 0 0;">
              © ${new Date().getFullYear()} WashBizHub. Real data. Real tools. No fluff.
            </p>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}

function escHtml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
