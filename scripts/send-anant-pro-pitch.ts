import { sendEmail } from "../server/resend-client";
import { wrapEmail } from "../server/email/_layout";

const PRO_URL =
  "https://washbizhub.com/pricing?upgrade=pro&utm_source=email&utm_medium=founder_personal&utm_campaign=anant_pro_pitch";
const PRO_ANNUAL_URL =
  "https://washbizhub.com/pricing?upgrade=pro&billing=annual&utm_source=email&utm_medium=founder_personal&utm_campaign=anant_pro_pitch";

async function main() {
  const inner = `
    <div style="padding:32px 28px 8px;">
      <p style="color:#ffffffee; font-size:16px; line-height:1.65; margin:0 0 18px;">
        Hey Anant,
      </p>
      <p style="color:#ffffffcc; font-size:15px; line-height:1.7; margin:0 0 16px;">
        Larry here. I noticed you ran the CLEANBI report on the Lewisville location
        a couple weeks back &mdash; sorry again about the delivery hiccup, glad we got
        the corrected link out.
      </p>
      <p style="color:#ffffffcc; font-size:15px; line-height:1.7; margin:0 0 16px;">
        That $49 PDF is the surface layer. If you're seriously hunting deals (or
        underwriting the Lewisville one further), <strong>WashBizHub Pro</strong>
        is what changes the math. You get unlimited CLEANBI runs, the full My
        Laundromat dashboard (live valuation, financials, equipment, comp set),
        the Deal Simulator, Equipment Vault, and Deal Alerts when listings hit
        your buy box.
      </p>

      <div style="background:rgba(200,166,97,0.06); border:1px solid rgba(200,166,97,0.25); border-radius:8px; padding:18px 20px; margin:22px 0;">
        <p style="color:#C8A661; font-size:12px; font-weight:700; letter-spacing:0.08em; margin:0 0 10px; text-transform:uppercase;">
          Pro Annual &mdash; $1,490 / yr
        </p>
        <p style="color:#ffffffdd; font-size:14px; line-height:1.6; margin:0 0 14px;">
          Works out to <strong>$124/mo</strong> &mdash; one avoided money-pit
          deal pays for it 100&times; over. This is the tier I'd pick if I were
          you.
        </p>
        <div style="text-align:center; margin:8px 0 4px;">
          <a href="${PRO_ANNUAL_URL}" style="display:inline-block; background:#C8A661; color:#09152B; padding:14px 32px; border-radius:6px; text-decoration:none; font-weight:700; font-size:15px;">
            Start Pro Annual &rarr;
          </a>
        </div>
      </div>

      <p style="color:#ffffff99; font-size:14px; line-height:1.6; margin:0 0 16px; text-align:center;">
        Want to test-drive first? <a href="${PRO_URL}" style="color:#C8A661; text-decoration:none; font-weight:600;">Pro Monthly is $149/mo</a> &mdash; cancel anytime.
      </p>

      <p style="color:#ffffffcc; font-size:15px; line-height:1.7; margin:22px 0 12px;">
        Reply to this email with the address you're looking at next and I'll
        personally tell you whether it's worth your time before you spend
        another dollar on diligence.
      </p>
      <p style="color:#ffffffee; font-size:15px; line-height:1.7; margin:0;">
        &mdash; Larry<br/>
        <span style="color:#ffffff77; font-size:13px;">Founder, WashBizHub</span>
      </p>
    </div>`;

  const html = wrapEmail(inner, {
    preheader:
      "Hey Anant — your $49 CLEANBI was the surface layer. Pro is what changes the math.",
    showAAdvantage: false,
  });

  await sendEmail({
    to: "anant187@gmail.com",
    subject: "Anant — quick thought on the Lewisville deal (and Pro)",
    html,
    source: "founder_personal_anant_pro_pitch",
    replyTo: "larry@washbizhub.com",
    dedupeWindowMinutes: 60 * 24 * 7,
  });

  console.log("✅ Sent Pro pitch to anant187@gmail.com");
}

main().catch((err) => {
  console.error("❌ Send failed:", err?.message || err);
  process.exit(1);
});
