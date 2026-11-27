import { fetchSearchPerformance, getSitemaps } from "../server/search-console";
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
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
  });
  return (await r.json()).access_token as string;
}

const SITE = "sc-domain:washbizhub.com";
const fmt = (d: Date) => d.toISOString().split("T")[0];

(async () => {
  const token = await getToken();
  const end = new Date(Date.now() - 2 * 86400000);
  const start = new Date(Date.now() - 92 * 86400000);

  // Pull all pages with any impressions in last 90d (rowLimit caps at 1000)
  const rows = await fetchSearchPerformance(token, SITE, fmt(start), fmt(end), ["page"]);
  console.log(`\n=== PAGE-LEVEL INDEXING REALITY (90d) ===`);
  console.log(`  Total pages with ANY impressions: ${rows.length}`);
  
  const top3 = rows.filter(r => r.position <= 3);
  const top10 = rows.filter(r => r.position <= 10);
  const top20 = rows.filter(r => r.position <= 20);
  const top100 = rows.filter(r => r.position <= 100);
  const buried = rows.filter(r => r.position > 100);
  
  console.log(`  Pages ranking top 3:    ${top3.length}  (${(top3.length/rows.length*100).toFixed(1)}%)`);
  console.log(`  Pages ranking top 10:   ${top10.length}  (${(top10.length/rows.length*100).toFixed(1)}%)`);
  console.log(`  Pages ranking top 20:   ${top20.length}  (${(top20.length/rows.length*100).toFixed(1)}%)`);
  console.log(`  Pages ranking top 100:  ${top100.length} (${(top100.length/rows.length*100).toFixed(1)}%)`);
  console.log(`  Pages buried >100:      ${buried.length} (${(buried.length/rows.length*100).toFixed(1)}%)`);

  console.log(`\n=== YOUR TOP-3 RANKING PAGES (90d) ===`);
  for (const r of top3.sort((a,b) => b.impressions - a.impressions).slice(0, 25)) {
    console.log(`  pos=${r.position.toFixed(1).padStart(4)}  imp=${String(r.impressions).padStart(5)}  clk=${String(r.clicks).padStart(4)}  ${r.page}`);
  }

  console.log(`\n=== TOP 25 PAGES BY IMPRESSIONS (90d, regardless of position) ===`);
  for (const r of rows.sort((a,b) => b.impressions - a.impressions).slice(0, 25)) {
    console.log(`  pos=${r.position.toFixed(1).padStart(5)}  imp=${String(r.impressions).padStart(5)}  clk=${String(r.clicks).padStart(4)}  ${r.page}`);
  }

  console.log(`\n=== PAGES WITH IMPRESSIONS BUT ZERO CLICKS (top 15 by impressions) ===`);
  const zeroClick = rows.filter(r => r.clicks === 0).sort((a,b) => b.impressions - a.impressions).slice(0, 15);
  for (const r of zeroClick) {
    console.log(`  pos=${r.position.toFixed(1).padStart(5)}  imp=${String(r.impressions).padStart(5)}  ${r.page}`);
  }

  // Query-level: how many queries do we rank top 3 for?
  const qRows = await fetchSearchPerformance(token, SITE, fmt(start), fmt(end), ["query"]);
  console.log(`\n=== QUERY-LEVEL RANKING REALITY (90d) ===`);
  console.log(`  Total queries you appear for: ${qRows.length}`);
  const q3 = qRows.filter(r => r.position <= 3);
  const q10 = qRows.filter(r => r.position <= 10);
  console.log(`  Queries ranking top 3:  ${q3.length}  (${(q3.length/qRows.length*100).toFixed(1)}%)`);
  console.log(`  Queries ranking top 10: ${q10.length}  (${(q10.length/qRows.length*100).toFixed(1)}%)`);
  console.log(`  Queries ranking top 20: ${qRows.filter(r => r.position <= 20).length}`);
  console.log(`\n  Top 25 queries you rank #1-3 for:`);
  for (const r of q3.sort((a,b) => b.impressions - a.impressions).slice(0, 25)) {
    console.log(`    pos=${r.position.toFixed(1).padStart(4)}  imp=${String(r.impressions).padStart(4)}  clk=${String(r.clicks).padStart(3)}  "${r.query}"`);
  }

  // Sitemap submission status
  console.log(`\n=== SUBMITTED SITEMAPS ===`);
  try {
    const sm = await getSitemaps(token, SITE);
    for (const s of sm) {
      console.log(`  ${s.path}  type=${s.type}  errors=${s.errors}  warnings=${s.warnings}  pending=${s.isPending}  lastDl=${s.lastDownloaded}`);
    }
  } catch (e: any) { console.log("  sitemap list failed:", e?.message); }
})().catch(e => { console.error("ERR:", e?.message || e); process.exit(1); });
