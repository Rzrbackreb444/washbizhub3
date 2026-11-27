// "Find my purchases" lookup email — sent on demand when a user enters
// their email at /find-my-purchases. Lists every paid asset tied to that
// email with a one-tap deep-link.
//
// Wrapped in branded navy/gold layout for consistency. Each row is a
// muted card so the list reads as a structured receipt.

import { sendEmail } from "../resend-client";
import { wrapEmail } from "./_layout";

export interface PurchaseRecord {
  kind: "acquisition_memo" | "report_purchase" | "cleanbi_addon" | "sba_lender_pack";
  label: string;
  address: string;
  purchasedAt: Date | string | null;
  amountCents: number | null;
  url: string;
}

interface Args {
  to: string;
  baseUrl: string;
  purchases: PurchaseRecord[];
}

function fmtDate(d: Date | string | null): string {
  if (!d) return "";
  const dt = typeof d === "string" ? new Date(d) : d;
  if (isNaN(dt.getTime())) return "";
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function fmtMoney(c: number | null): string {
  if (c == null) return "";
  return `$${(c / 100).toFixed(c % 100 === 0 ? 0 : 2)}`;
}

function escape(s: string): string {
  return String(s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m] as string));
}

export async function sendFindPurchasesEmail({ to, baseUrl, purchases }: Args) {
  const rows = purchases
    .map((p) => {
      const meta = [fmtMoney(p.amountCents), fmtDate(p.purchasedAt)].filter(Boolean).join(" · ");
      return `
        <div style="background:rgba(200,166,97,0.06); border:1px solid rgba(200,166,97,0.2); border-radius:8px; padding:14px; margin:0 0 10px;">
          <div style="font-weight:700; color:#ffffff; font-size:15px;">${escape(p.label)}</div>
          <div style="color:#ffffff99; font-size:13px; margin-top:4px;">${escape(p.address || "—")}</div>
          <div style="color:#ffffff66; font-size:12px; margin-top:4px;">${escape(meta)}</div>
          <a href="${escape(p.url)}" style="display:inline-block; margin-top:10px; background:#C8A661; color:#0A1628; text-decoration:none; font-weight:700; padding:9px 16px; border-radius:6px; font-size:13px;">Open</a>
        </div>`;
    })
    .join("");

  const inner = `
    <div style="padding:32px;">
      <h1 style="color:#ffffff; margin:0 0 12px; font-size:22px; line-height:1.3;">Your purchases on WashBizHub</h1>
      <p style="margin:0 0 24px; color:#ffffffcc; line-height:1.55; font-size:15px;">
        We found ${purchases.length} ${purchases.length === 1 ? "item" : "items"} tied to <strong style="color:#fff;">${escape(to)}</strong>. Each one opens directly — no signup needed, the link is your access pass.
      </p>
      ${rows}
      <p style="margin:24px 0 0; color:#ffffff99; font-size:13px; line-height:1.55;">
        Need anything else? Reply to this email and a real human will help.
      </p>
    </div>`;

  const html = wrapEmail(inner, {
    preheader: `${purchases.length} purchase${purchases.length === 1 ? "" : "s"} found · open links inside`,
    showAAdvantage: false,
    footerNote: `You requested this lookup at ${baseUrl.replace(/^https?:\/\//, "")}/find-my-purchases`,
  });

  const subject = `Your WashBizHub purchases (${purchases.length} ${purchases.length === 1 ? "item" : "items"})`;
  return sendEmail({ to, subject, html, source: "find-purchases" });
}
