import { google } from "googleapis";
const SITE = "sc-domain:washbizhub.com";
const creds = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
const auth = new google.auth.JWT(creds.client_email, undefined, creds.private_key,
  ["https://www.googleapis.com/auth/webmasters"]);
const sc = google.searchconsole({ version: "v1", auth });
const end = new Date().toISOString().slice(0,10);
const start = new Date(Date.now() - 90*86400e3).toISOString().slice(0,10);
async function q(dims) {
  const r = await sc.searchanalytics.query({ siteUrl: SITE, requestBody: {
    startDate: start, endDate: end, dimensions: dims, rowLimit: 1000, dataState: "all",
  }});
  return r.data.rows || [];
}
const queries = await q(["query"]);
const pages = await q(["page"]);
const qbypage = await q(["page","query"]);
console.log(`\n=== TRAFFIC LAST 90d (${start} → ${end}) ===`);
const tot = queries.reduce((a,r)=>({clicks:a.clicks+r.clicks,imp:a.imp+r.impressions}), {clicks:0,imp:0});
console.log(`Total: ${tot.clicks} clicks / ${tot.imp.toLocaleString()} impressions / sitewide CTR ${(tot.clicks/tot.imp*100).toFixed(2)}%`);
console.log(`Unique queries: ${queries.length}, Unique pages: ${pages.length}`);

console.log("\n=== TOP 25 QUERIES BY IMPRESSIONS ===");
queries.sort((a,b)=>b.impressions-a.impressions).slice(0,25).forEach(r =>
  console.log(`  imp=${String(r.impressions).padStart(6)} clk=${String(r.clicks).padStart(4)} pos=${r.position.toFixed(1).padStart(5)} ctr=${(r.ctr*100).toFixed(2).padStart(5)}%  ${r.keys[0]}`));

console.log("\n=== STRIKING DISTANCE — pos 5-20, imp>30 (move these first) ===");
queries.filter(r=>r.position>=5 && r.position<=20 && r.impressions>30)
  .sort((a,b)=>b.impressions-a.impressions).slice(0,30).forEach(r =>
  console.log(`  imp=${String(r.impressions).padStart(5)} pos=${r.position.toFixed(1).padStart(5)} clk=${String(r.clicks).padStart(3)}  ${r.keys[0]}`));

console.log("\n=== LOW CTR (pos 1-10, ctr<3%, imp>50) — title/meta rewrite candidates ===");
queries.filter(r=>r.position<=10 && r.ctr<0.03 && r.impressions>50)
  .sort((a,b)=>b.impressions-a.impressions).slice(0,20).forEach(r =>
  console.log(`  imp=${String(r.impressions).padStart(5)} pos=${r.position.toFixed(1).padStart(5)} ctr=${(r.ctr*100).toFixed(2).padStart(5)}%  ${r.keys[0]}`));

console.log("\n=== TOP 20 PAGES BY IMPRESSIONS ===");
pages.sort((a,b)=>b.impressions-a.impressions).slice(0,20).forEach(r =>
  console.log(`  imp=${String(r.impressions).padStart(6)} clk=${String(r.clicks).padStart(4)} pos=${r.position.toFixed(1).padStart(5)}  ${r.keys[0].replace("https://washbizhub.com","")}`));

console.log("\n=== ORPHAN OPPORTUNITY — pages with >100 imp, 0 clicks ===");
pages.filter(r=>r.impressions>100 && r.clicks===0).slice(0,20).forEach(r =>
  console.log(`  imp=${String(r.impressions).padStart(5)} pos=${r.position.toFixed(1).padStart(5)}  ${r.keys[0].replace("https://washbizhub.com","")}`));
