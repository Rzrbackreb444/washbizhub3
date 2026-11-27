// AI SDR — drafts personalized B2B outreach via Anthropic, sends via Resend.

import { aiProviderService } from "./ai-providers";
import { sendEmail } from "./resend-client";

interface DraftInput {
  recipientName: string;
  recipientCompany?: string;
  context: string;
  angle: string;
}
interface DraftOutput {
  subject: string;
  body: string;
}

const ANGLES: Record<string, { offer: string; pitch: string; cta: string }> = {
  sba_lender: {
    offer: "the WashBizHub SBA Lender Pack — a $179 underwriter-grade location report for laundromat acquisition loans",
    pitch: "Independently scored 17-factor location grade, demographics, traffic, and head-to-head competitor mapping — the same data your credit committee asks for, in 24 hours.",
    cta: "Want me to send a sample report on a deal you're underwriting this week?",
  },
  broker: {
    offer: "the WashBizHub CLEANBI grade — a 17-factor independent location score brokers attach to their listings",
    pitch: "An A or B grade on your listing photos closes faster and at higher LTV. I'll set you up with a free first report on your hottest active listing.",
    cta: "Which listing should I run first?",
  },
  investor: {
    offer: "WashBizHub Pro at $149/mo — unlimited CLEANBI grades for laundromat acquisitions",
    pitch: "If you screen even one deal a week, you'll save the cost in due-diligence time alone. The 17-factor scoring catches lease, demographic, and competition risks that desktop comps miss.",
    cta: "Worth a 15-minute walkthrough on a target market you're actively in?",
  },
  owner_retool: {
    offer: "the free WashBizHub Retool ROI Calculator and a 30-day Pro trial",
    pitch: "Most owner-operators leave $30-90k/yr on the table by under-running 25-year-old top loaders. The Retool tool models payback under SBA financing — usually 24-36 months on a full conversion.",
    cta: "Want me to run your store's numbers — just need cycle counts and current vend prices.",
  },
  operator_marketing: {
    offer: "Service Guy AI at $29/mo — guided diagnostics for the equipment you already own",
    pitch: "Cuts $200 service calls to a 12-minute self-diagnosis. Tech subscription pays for itself the first time you avoid one trip charge.",
    cta: "Want a 30-day money-back guarantee on a stubborn machine you're fighting right now?",
  },
};

export async function draftOutreach(input: DraftInput): Promise<DraftOutput> {
  const angleSpec = ANGLES[input.angle] || ANGLES.sba_lender;

  const prompt = `You are a senior SDR for WashBizHub, a SaaS for the laundromat industry.

Write a SHORT cold outreach email to:
- Recipient: ${input.recipientName}${input.recipientCompany ? ` at ${input.recipientCompany}` : ""}
- Context I have on them: ${input.context}

You are pitching: ${angleSpec.offer}.
Value to lead with: ${angleSpec.pitch}
End with this CTA: "${angleSpec.cta}"

RULES:
- 90-130 words MAX in body. Tight. No fluff.
- First sentence references something specific from the context above. Earn the read.
- One short paragraph of value. One CTA question.
- No emojis. No "Hope this finds you well." No "I wanted to reach out".
- Sign as "— Nick / WashBizHub"
- Subject line: 5-8 words, specific, no clickbait, no "RE:" or "Quick question".

Return STRICT JSON only:
{ "subject": "...", "body": "..." }`;

  const resp = await aiProviderService.generateWithFallback("anthropic", [{ role: "user", content: prompt }]);
  const text = (resp.content || "").trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end < 0) throw new Error("AI did not return JSON");
  const parsed = JSON.parse(text.slice(start, end + 1));
  const subject = String(parsed.subject || "").trim();
  const body = String(parsed.body || "").trim();
  if (!subject || !body) throw new Error("AI returned empty fields");
  return { subject, body };
}

export async function sendOutreachEmail(opts: { to: string; recipientName?: string; subject: string; body: string; replyTo?: string }) {
  const html = opts.body
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px 0;font-family:Arial,sans-serif;font-size:15px;line-height:1.55;color:#111">${p.replace(/\n/g, "<br/>")}</p>`)
    .join("");
  return sendEmail({
    to: opts.to,
    subject: opts.subject,
    html,
    text: opts.body,
    replyTo: opts.replyTo,
  });
}
