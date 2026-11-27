import { getGscPerformance } from "../server/seo/gsc-service";
import { fetchSearchPerformance } from "../server/search-console";
import jwt from "jsonwebtoken";

async function getToken() {
  const creds = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON!);
  const pk = creds.private_key.replace(/\\n/g, "\n");
  const now = Math.floor(Date.now() / 1000);
  const assertion = jwt.sign(
    { iss: creds.client_email, scope: "https://www.googleapis.com/auth/webmasters.readonly", aud: "https://oauth2.googleapis.com/token", exp: now + 3600, iat: now },
    pk, { algorithm: "RS256" }
  );
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
  });
  const d = await r.json();
  if (!d.access_token) { console.error("token fail", d); process.exit(1); }
  return d.access_token as string;
}

function fmtDate(d: Date) { return d.toISOString().split("T")[0]; }

async function summarize(token: string, label: string, startDays: number, endDays: number) {
  const SITE = process.env.GSC_SITE_URL || "sc-domain:washbizhub.com";
  const end = new Date(Date.now() - endDays * 86400000);
  const start = new Date(Date.now() - startDays * 86400000);
  const rows = await fetchSearchPerformance(token, SITE, fmtDate(start), fmtDate(end), ["date"]);
  const tot = rows.reduce((a, r) => ({ c: a.c + r.clicks, i: a.i + r.impressions, p: a.p + r.position * r.impressions, n: a.n + r.impressions }), { c: 0, i: 0, p: 0, n: 0 });
  const avgPos = tot.n > 0 ? tot.p / tot.n : 0;
  console.log(`\n=== ${label} (${fmtDate(start)} → ${fmtDate(end)}) ===`);
  console.log(`  clicks=${tot.c} impressions=${tot.i} avgPos=${avgPos.toFixed(2)} ctr=${(tot.i ? tot.c/tot.i*100 : 0).toFixed(2)}%`);
  return { clicks: tot.c, impressions: tot.i, avgPos, ctr: tot.i ? tot.c/tot.i : 0, rows };
}

async function topQueries(token: string, days: number, label: string) {
  const SITE = process.env.GSC_SITE_URL || "sc-domain:washbizhub.com";
  const end = new Date(Date.now() - 2 * 86400000);
  const start = new Date(Date.now() - (days + 2) * 86400000);
  const rows = await fetchSearchPerformance(token, SITE, fmtDate(start), fmtDate(end), ["query"]);
  const sorted = rows.sort((a, b) => b.impressions - a.impressions).slice(0, 15);
  console.log(`\n=== TOP 15 QUERIES BY IMPRESSIONS (${label}) ===`);
  for (const r of sorted) {
    console.log(`  pos=${r.position.toFixed(1).padStart(5)}  imp=${String(r.impressions).padStart(6)}  clk=${String(r.clicks).padStart(4)}  "${r.query}"`);
  }
  return sorted;
}

async function topPages(token: string, days: number) {
  const SITE = process.env.GSC_SITE_URL || "sc-domain:washbizhub.com";
  const end = new Date(Date.now() - 2 * 86400000);
  const start = new Date(Date.now() - (days + 2) * 86400000);
  const rows = await fetchSearchPerformance(token, SITE, fmtDate(start), fmtDate(end), ["page"]);
  const sorted = rows.sort((a, b) => b.impressions - a.impressions).slice(0, 10);
  console.log(`\n=== TOP 10 PAGES BY IMPRESSIONS (last ${days}d) ===`);
  for (const r of sorted) {
    console.log(`  pos=${r.position.toFixed(1).padStart(5)}  imp=${String(r.impressions).padStart(6)}  clk=${String(r.clicks).padStart(4)}  ${r.page}`);
  }
}

async function dailyTrend(token: string, days: number) {
  const SITE = process.env.GSC_SITE_URL || "sc-domain:washbizhub.com";
  const end = new Date(Date.now() - 2 * 86400000);
  const start = new Date(Date.now() - (days + 2) * 86400000);
  const rows = await fetchSearchPerformance(token, SITE, fmtDate(start), fmtDate(end), ["date"]);
  rows.sort((a: any, b: any) => (a as any).query > (b as any).query ? 1 : -1);
  console.log(`\n=== DAILY POSITION TREND (last ${days}d) ===`);
  // dimension "date" stuffs the date string into the "query" field due to mapping
  const sorted = rows.slice().sort((a: any, b: any) => String((a as any).query).localeCompare(String((b as any).query)));
  for (const r of sorted as any[]) {
    console.log(`  ${r.query}  pos=${r.position.toFixed(2).padStart(5)}  imp=${String(r.impressions).padStart(5)}  clk=${String(r.clicks).padStart(4)}`);
  }
}

(async () => {
  const token = await getToken();
  // Compare last 7d vs prior 7d, last 28d vs prior 28d (GSC has 2-day lag, so offset)
  const a = await summarize(token, "Last 7 days", 9, 2);
  const b = await summarize(token, "Prior 7 days", 16, 9);
  const c = await summarize(token, "Last 28 days", 30, 2);
  const d = await summarize(token, "Prior 28 days", 58, 30);
  console.log(`\n=== DELTAS ===`);
  console.log(`  7d:  pos ${b.avgPos.toFixed(2)} → ${a.avgPos.toFixed(2)} (Δ ${(a.avgPos - b.avgPos).toFixed(2)})  clicks ${b.clicks} → ${a.clicks}  imp ${b.impressions} → ${a.impressions}`);
  console.log(`  28d: pos ${d.avgPos.toFixed(2)} → ${c.avgPos.toFixed(2)} (Δ ${(c.avgPos - d.avgPos).toFixed(2)})  clicks ${d.clicks} → ${c.clicks}  imp ${d.impressions} → ${c.impressions}`);
  await dailyTrend(token, 28);
  await topQueries(token, 7, "last 7d");
  await topQueries(token, 28, "last 28d");
  await topPages(token, 28);
})().catch((e) => { console.error("ERR:", e?.message || e); process.exit(1); });
