/**
 * CTR Offender audit — pulls 90d GSC data and finds pages/queries where
 * CTR is significantly below the expected rate for their average position.
 *
 * Run: GOOGLE_SERVICE_ACCOUNT_JSON='{...}' npx tsx scripts/gsc-ctr-offenders.ts
 */
import { fetchSearchPerformance } from "../server/search-console";
import jwt from "jsonwebtoken";
import fs from "fs";
import path from "path";

async function getToken() {
  const creds = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON!);
  const pk = creds.private_key.replace(/\\n/g, "\n");
  const now = Math.floor(Date.now() / 1000);
  const assertion = jwt.sign(
    {
      iss: creds.client_email,
      scope: "https://www.googleapis.com/auth/webmasters.readonly",
      aud: "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    },
    pk,
    { algorithm: "RS256" }
  );
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  const d = await r.json();
  if (!d.access_token) {
    console.error("token fail", d);
    process.exit(1);
  }
  return d.access_token as string;
}

// Industry-standard CTR-by-position curve (advanced web ranking, sistrix avg)
function expectedCTR(pos: number): number {
  if (pos <= 1.5) return 0.32;
  if (pos <= 2.5) return 0.16;
  if (pos <= 3.5) return 0.10;
  if (pos <= 4.5) return 0.07;
  if (pos <= 5.5) return 0.054;
  if (pos <= 6.5) return 0.043;
  if (pos <= 7.5) return 0.033;
  if (pos <= 8.5) return 0.027;
  if (pos <= 9.5) return 0.022;
  if (pos <= 10.5) return 0.019;
  if (pos <= 20) return 0.012;
  return 0.005;
}

const fmt = (d: Date) => d.toISOString().split("T")[0];
const SITE = "sc-domain:washbizhub.com";

(async () => {
  const token = await getToken();
  const end = new Date(Date.now() - 2 * 86400000);
  const start = new Date(Date.now() - 92 * 86400000);

  console.log(`\n${"=".repeat(80)}`);
  console.log(`CTR OFFENDER AUDIT — last 90d (${fmt(start)} → ${fmt(end)})`);
  console.log(`${"=".repeat(80)}\n`);

  // ====== PAGE-LEVEL CTR ANALYSIS ======
  const pages = await fetchSearchPerformance(token, SITE, fmt(start), fmt(end), ["page"]);
  const totals = pages.reduce(
    (a, r) => ({ c: a.c + r.clicks, i: a.i + r.impressions, wp: a.wp + r.position * r.impressions }),
    { c: 0, i: 0, wp: 0 }
  );
  const sitewideCTR = totals.i ? totals.c / totals.i : 0;
  const sitewideAvgPos = totals.i ? totals.wp / totals.i : 0;
  console.log(`Sitewide:  ${totals.c.toLocaleString()} clicks / ${totals.i.toLocaleString()} impressions`);
  console.log(`Sitewide CTR: ${(sitewideCTR * 100).toFixed(2)}%   |   avg pos: ${sitewideAvgPos.toFixed(2)}\n`);

  type Row = { page: string; clicks: number; impressions: number; position: number; expected: number; gap: number; actualCTR: number };
  const scored: Row[] = pages
    .filter((r) => r.impressions >= 100) // signal threshold
    .map((r) => {
      const expected = expectedCTR(r.position);
      const actualCTR = r.clicks / r.impressions;
      const expectedClicks = r.impressions * expected;
      const gap = expectedClicks - r.clicks; // missed clicks
      return { page: r.page, clicks: r.clicks, impressions: r.impressions, position: r.position, expected, gap, actualCTR };
    });

  const offenders = scored
    .filter((r) => r.gap > 5 && r.actualCTR < r.expected * 0.5) // <50% of expected & missing >5 clicks
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 40);

  console.log(`${"=".repeat(80)}`);
  console.log(`TOP 40 PAGE-LEVEL CTR OFFENDERS  (sorted by missed clicks)`);
  console.log(`${"=".repeat(80)}`);
  console.log(
    "missed".padStart(7) +
      "  imp".padStart(7) +
      "  clk".padStart(5) +
      "  pos".padStart(6) +
      "  ctr".padStart(7) +
      "  exp".padStart(7) +
      "  page"
  );
  console.log("-".repeat(80));
  for (const r of offenders) {
    console.log(
      `${r.gap.toFixed(0).padStart(7)}` +
        `  ${String(r.impressions).padStart(5)}` +
        `  ${String(r.clicks).padStart(3)}` +
        `  ${r.position.toFixed(1).padStart(4)}` +
        `  ${(r.actualCTR * 100).toFixed(1).padStart(5)}%` +
        `  ${(r.expected * 100).toFixed(1).padStart(5)}%` +
        `  ${r.page.replace("https://washbizhub.com", "")}`
    );
  }

  // ====== QUERY-LEVEL CTR ANALYSIS ======
  const queries = await fetchSearchPerformance(token, SITE, fmt(start), fmt(end), ["query"]);
  const qScored: Row[] = queries
    .filter((r: any) => r.impressions >= 100)
    .map((r: any) => {
      const expected = expectedCTR(r.position);
      const actualCTR = r.clicks / r.impressions;
      const expectedClicks = r.impressions * expected;
      const gap = expectedClicks - r.clicks;
      return { page: r.query, clicks: r.clicks, impressions: r.impressions, position: r.position, expected, gap, actualCTR };
    });
  const qOffenders = qScored
    .filter((r) => r.gap > 5 && r.actualCTR < r.expected * 0.5)
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 30);

  console.log(`\n${"=".repeat(80)}`);
  console.log(`TOP 30 QUERY-LEVEL CTR OFFENDERS  (sorted by missed clicks)`);
  console.log(`${"=".repeat(80)}`);
  console.log(
    "missed".padStart(7) +
      "  imp".padStart(7) +
      "  clk".padStart(5) +
      "  pos".padStart(6) +
      "  ctr".padStart(7) +
      "  exp".padStart(7) +
      "  query"
  );
  console.log("-".repeat(80));
  for (const r of qOffenders) {
    console.log(
      `${r.gap.toFixed(0).padStart(7)}` +
        `  ${String(r.impressions).padStart(5)}` +
        `  ${String(r.clicks).padStart(3)}` +
        `  ${r.position.toFixed(1).padStart(4)}` +
        `  ${(r.actualCTR * 100).toFixed(1).padStart(5)}%` +
        `  ${(r.expected * 100).toFixed(1).padStart(5)}%` +
        `  "${r.page}"`
    );
  }

  // Save to file for next-step page-level title/meta audit
  const out = {
    sitewide: { clicks: totals.c, impressions: totals.i, ctr: sitewideCTR, avgPos: sitewideAvgPos },
    pageOffenders: offenders,
    queryOffenders: qOffenders,
  };
  const outPath = path.join("/tmp", "gsc-ctr-offenders.json");
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2));
  console.log(`\nSaved → ${outPath}\n`);
})();
