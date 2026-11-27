/**
 * One-off runner: execute a CLEANBI analysis for a specific address and email
 * the full deal-snapshot report to the requested recipient via Resend.
 *
 * Usage:
 *   npx tsx scripts/run-cleanbi-and-email.ts <email> "<address>" "<businessName>"
 */

import { calculateCLEANBIScore } from "../server/cleanbi-engine-wrapper";
import { sendEmail } from "../server/resend-client";

const BASE = "https://washbizhub.com";

function esc(s: any): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function fmtNum(n: any, opts: Intl.NumberFormatOptions = {}): string {
  if (n === null || n === undefined || isNaN(Number(n))) return "—";
  return Number(n).toLocaleString("en-US", opts);
}

function fmtMoney(n: any): string {
  if (n === null || n === undefined || isNaN(Number(n))) return "—";
  return "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 });
}

function fmtPct(n: any): string {
  if (n === null || n === undefined || isNaN(Number(n))) return "—";
  return Number(n).toFixed(1) + "%";
}

function gradeColor(grade: string): string {
  const g = (grade || "").toUpperCase();
  if (g.startsWith("A")) return "#10b981";
  if (g.startsWith("B")) return "#C8A661";
  if (g.startsWith("C")) return "#f59e0b";
  return "#ef4444";
}

async function main() {
  const [, , recipient, address, businessName] = process.argv;
  if (!recipient || !address) {
    console.error("Usage: tsx run-cleanbi-and-email.ts <email> \"<address>\" \"<businessName>\"");
    process.exit(1);
  }

  console.log(`[runner] address=${address}`);
  console.log(`[runner] business=${businessName || "(none)"}`);
  console.log(`[runner] recipient=${recipient}`);
  console.log(`[runner] running CLEANBI analysis…`);

  const result = await calculateCLEANBIScore({ address });

  const { score, grade, confidence, breakdown, locationProvenance, data } = result;
  const demo = (data as any)?.demographics || {};
  const place = (data as any)?.placeDetails || {};
  const comp = (data as any)?.competition || {};

  const subject = `${businessName ? businessName + " — " : ""}CLEANBI Deal Snapshot · Grade ${grade} · ${address}`;

  const competitorList = Array.isArray(comp.competitors) && comp.competitors.length > 0
    ? comp.competitors.slice(0, 10).map((c: any) => `
        <tr>
          <td style="padding:8px 10px;border-bottom:1px solid #1f2a44;color:#e2e8f0;font-size:13px;">${esc(c.name || "—")}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #1f2a44;color:#94a3b8;font-size:12px;">${esc(c.vicinity || c.address || "—")}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #1f2a44;color:#94a3b8;font-size:12px;text-align:right;">${c.distanceMi ? Number(c.distanceMi).toFixed(2) + " mi" : "—"}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #1f2a44;color:#94a3b8;font-size:12px;text-align:right;">${c.rating ? Number(c.rating).toFixed(1) + "★" : "—"}</td>
        </tr>`).join("")
    : `<tr><td colspan="4" style="padding:14px;color:#94a3b8;font-size:13px;text-align:center;">No competitors detected within search radius.</td></tr>`;

  const scoreRow = (label: string, val: number) => `
    <tr>
      <td style="padding:6px 0;color:#cbd5e1;font-size:13px;">${esc(label)}</td>
      <td style="padding:6px 0;color:#fff;font-size:13px;font-weight:600;text-align:right;">${Math.round(Number(val) || 0)}/100</td>
    </tr>`;

  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:680px;margin:0 auto;background:#0A1628;color:#fff;border-radius:14px;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,.15);">

    <div style="padding:28px 32px;border-bottom:2px solid #C8A661;text-align:center;">
      <div style="color:#C8A661;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:6px;">CLEANBI Deal Snapshot</div>
      <h1 style="margin:0;color:#fff;font-size:22px;line-height:1.3;">${businessName ? esc(businessName) : "Location Analysis"}</h1>
      <div style="margin:6px 0 0;color:#94a3b8;font-size:13px;">${esc(address)}</div>
    </div>

    <div style="padding:28px 32px;text-align:center;border-bottom:1px solid #1f2a44;">
      <div style="display:inline-block;width:120px;height:120px;border-radius:60px;background:${gradeColor(grade)};line-height:120px;font-size:54px;font-weight:800;color:#0A1628;margin-bottom:14px;">${esc(grade)}</div>
      <div style="font-size:38px;font-weight:800;color:#fff;line-height:1;">${Math.round(Number(score) || 0)}<span style="font-size:18px;color:#94a3b8;font-weight:500;">/100</span></div>
      <div style="margin-top:6px;color:#94a3b8;font-size:13px;">CLEANBI score · ${fmtPct((confidence || 0) * 100)} confidence</div>
    </div>

    <div style="padding:24px 32px;border-bottom:1px solid #1f2a44;">
      <h2 style="margin:0 0 12px;color:#C8A661;font-size:14px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;">Score Breakdown</h2>
      <table cellpadding="0" cellspacing="0" border="0" width="100%">
        ${scoreRow("Location (income, density, demand)", breakdown.location)}
        ${scoreRow("Competition (lower count = stronger)", breakdown.competition)}
        ${scoreRow("Reviews (Google rating)", breakdown.reviews)}
        ${scoreRow("Foot Traffic (review volume proxy)", breakdown.footTraffic)}
        ${scoreRow("Visibility (web, phone, photos)", breakdown.visibility)}
      </table>
    </div>

    <div style="padding:24px 32px;border-bottom:1px solid #1f2a44;">
      <h2 style="margin:0 0 12px;color:#C8A661;font-size:14px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;">Demographics (1–3 mi)</h2>
      <table cellpadding="0" cellspacing="0" border="0" width="100%">
        <tr>
          <td style="padding:6px 0;color:#cbd5e1;font-size:13px;">Population density</td>
          <td style="padding:6px 0;color:#fff;font-size:13px;font-weight:600;text-align:right;">${fmtNum(demo.popDensity)} /sq mi</td>
        </tr>
        <tr>
          <td style="padding:6px 0;color:#cbd5e1;font-size:13px;">Median household income</td>
          <td style="padding:6px 0;color:#fff;font-size:13px;font-weight:600;text-align:right;">${fmtMoney(demo.medianIncome)}</td>
        </tr>
        <tr>
          <td style="padding:6px 0;color:#cbd5e1;font-size:13px;">Renter percentage</td>
          <td style="padding:6px 0;color:#fff;font-size:13px;font-weight:600;text-align:right;">${fmtPct(demo.renterPercentage)}</td>
        </tr>
        <tr>
          <td style="padding:6px 0;color:#cbd5e1;font-size:13px;">Source</td>
          <td style="padding:6px 0;color:#94a3b8;font-size:12px;text-align:right;">${esc(demo._source || "—")}</td>
        </tr>
      </table>
    </div>

    <div style="padding:24px 32px;border-bottom:1px solid #1f2a44;">
      <h2 style="margin:0 0 12px;color:#C8A661;font-size:14px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;">Google Place Profile</h2>
      <table cellpadding="0" cellspacing="0" border="0" width="100%">
        <tr><td style="padding:6px 0;color:#cbd5e1;font-size:13px;">Listed name</td><td style="padding:6px 0;color:#fff;font-size:13px;font-weight:600;text-align:right;">${esc(place.name || "—")}</td></tr>
        <tr><td style="padding:6px 0;color:#cbd5e1;font-size:13px;">Rating</td><td style="padding:6px 0;color:#fff;font-size:13px;font-weight:600;text-align:right;">${place.rating ? Number(place.rating).toFixed(1) + " ★" : "—"} (${fmtNum(place.userRatingsTotal)} reviews)</td></tr>
        <tr><td style="padding:6px 0;color:#cbd5e1;font-size:13px;">Phone</td><td style="padding:6px 0;color:#fff;font-size:13px;font-weight:600;text-align:right;">${esc(place.phoneNumber || "—")}</td></tr>
        <tr><td style="padding:6px 0;color:#cbd5e1;font-size:13px;">Website</td><td style="padding:6px 0;color:#fff;font-size:13px;font-weight:600;text-align:right;">${place.website ? '<a style="color:#C8A661;text-decoration:none;" href="' + esc(place.website) + '">' + esc(place.website) + '</a>' : "—"}</td></tr>
        <tr><td style="padding:6px 0;color:#cbd5e1;font-size:13px;">Photos on file</td><td style="padding:6px 0;color:#fff;font-size:13px;font-weight:600;text-align:right;">${fmtNum((place.photos || []).length)}</td></tr>
      </table>
    </div>

    <div style="padding:24px 32px;border-bottom:1px solid #1f2a44;">
      <h2 style="margin:0 0 12px;color:#C8A661;font-size:14px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;">Competition (within search radius)</h2>
      <div style="color:#cbd5e1;font-size:13px;margin-bottom:10px;"><strong style="color:#fff;">${fmtNum(comp.count)}</strong> competing laundromats detected.</div>
      <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border:1px solid #1f2a44;border-radius:8px;overflow:hidden;">
        <thead><tr style="background:#0f1d36;">
          <th style="padding:8px 10px;color:#94a3b8;font-size:11px;text-align:left;text-transform:uppercase;letter-spacing:.5px;">Name</th>
          <th style="padding:8px 10px;color:#94a3b8;font-size:11px;text-align:left;text-transform:uppercase;letter-spacing:.5px;">Address</th>
          <th style="padding:8px 10px;color:#94a3b8;font-size:11px;text-align:right;text-transform:uppercase;letter-spacing:.5px;">Distance</th>
          <th style="padding:8px 10px;color:#94a3b8;font-size:11px;text-align:right;text-transform:uppercase;letter-spacing:.5px;">Rating</th>
        </tr></thead>
        <tbody>${competitorList}</tbody>
      </table>
    </div>

    <div style="padding:24px 32px;border-bottom:1px solid #1f2a44;">
      <h2 style="margin:0 0 12px;color:#C8A661;font-size:14px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;">Data Provenance</h2>
      <div style="color:#cbd5e1;font-size:13px;line-height:1.7;">
        <strong style="color:#fff;">Verified ratio:</strong> ${fmtPct((locationProvenance.verifiedRatio || 0) * 100)}<br>
        <strong style="color:#fff;">Verified fields:</strong> ${(locationProvenance.verifiedFields || []).map(esc).join(", ") || "—"}<br>
        <strong style="color:#fff;">Imputed fields (regional baselines):</strong> ${(locationProvenance.imputedFields || []).map(esc).join(", ") || "none"}
      </div>
    </div>

    <div style="padding:28px 32px;text-align:center;background:#0f1d36;">
      <a href="${BASE}/cleanbi-explorer?address=${encodeURIComponent(address)}&utm_source=email&utm_campaign=manual_snapshot" style="display:inline-block;background:#C8A661;color:#0A1628;font-weight:700;padding:14px 28px;border-radius:8px;text-decoration:none;font-size:15px;">Open Live Report on WashBizHub →</a>
      <div style="color:#64748b;font-size:11px;margin-top:14px;">Want the full 14-section Acquisition Memo (financials, deal structure, valuation range, risks)? Run it from the live report — Pro members get 5/month included.</div>
    </div>

  </div></body></html>`;

  console.log(`[runner] sending email to ${recipient}…`);
  const sendResult = await sendEmail({
    to: recipient,
    subject,
    html,
    source: "manual-cleanbi-snapshot",
  });

  if (!sendResult.success) {
    console.error(`[runner] email failed: ${sendResult.error}`);
    process.exit(2);
  }

  console.log(`[runner] ✅ sent. messageId=${sendResult.messageId}`);
  console.log(`[runner] grade=${grade} score=${score} confidence=${confidence}`);
}

main().catch((err) => {
  console.error("[runner] fatal:", err);
  process.exit(1);
});
