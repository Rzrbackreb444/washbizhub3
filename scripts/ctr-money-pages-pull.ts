import { fetchSearchPerformance } from "../server/search-console";
import jwt from "jsonwebtoken";
import fs from "fs";

async function getToken() {
  const creds = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON!);
  const pk = creds.private_key.replace(/\\n/g, "\n");
  const now = Math.floor(Date.now() / 1000);
  const assertion = jwt.sign(
    { iss: creds.client_email, scope: "https://www.googleapis.com/auth/webmasters.readonly", aud: "https://oauth2.googleapis.com/token", exp: now + 3600, iat: now },
    pk, { algorithm: "RS256" });
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
  });
  return (await r.json()).access_token as string;
}

const SITE = "sc-domain:washbizhub.com";
const fmt = (d: Date) => d.toISOString().split("T")[0];
function expectedCTR(p: number) { if (p<=1.5)return 0.32;if(p<=2.5)return 0.16;if(p<=3.5)return 0.10;if(p<=4.5)return 0.07;if(p<=5.5)return 0.054;if(p<=6.5)return 0.043;if(p<=7.5)return 0.033;if(p<=8.5)return 0.027;if(p<=9.5)return 0.022;if(p<=10.5)return 0.019;if(p<=20)return 0.012;return 0.005; }

const MONEY_PATHS = new Set([
  "/",
  "/pricing",
  "/cleanbi", "/cleanbi-explorer", "/cleanbi-api",
  "/acquisition-memo",
  "/sba-lender-pack",
  "/buyer-bundle",
  "/landlord-prospectus",
  "/project-binder",
  "/doctrine-academy",
  "/my-laundromat",
  "/equipment-vault",
  "/service-guy",
  "/sitescore",
  "/hood-report",
  "/deal-alerts",
  "/laundromats-for-sale",
]);

async function gscQ(token: string, page: string, start: string, end: string) {
  const r = await fetch(`https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/searchAnalytics/query`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ startDate: start, endDate: end, dimensions: ["query"],
      dimensionFilterGroups: [{ filters: [{ dimension: "page", operator: "equals", expression: page }] }], rowLimit: 10 }),
  });
  const j: any = await r.json();
  return (j.rows||[]).map((row: any) => ({ query: row.keys[0], impressions: row.impressions, clicks: row.clicks, position: row.position })).sort((a:any,b:any)=>b.impressions-a.impressions);
}

(async () => {
  const token = await getToken();
  const end = new Date(Date.now() - 2*86400000);
  const start = new Date(Date.now() - 92*86400000);
  const pages = await fetchSearchPerformance(token, SITE, fmt(start), fmt(end), ["page"]);
  console.log(`${pages.length} URLs in GSC`);

  const money = pages
    .map(r => {
      const path = (r.page || "").replace(/^https?:\/\/[^/]+/, "").replace(/\/$/, "") || "/";
      return { ...r, path };
    })
    .filter(r => MONEY_PATHS.has(r.path) && r.impressions >= 20)
    .map(r => {
      const e = expectedCTR(r.position);
      const actualCTR = r.impressions ? r.clicks/r.impressions : 0;
      return { ...r, expected: e, actualCTR, gap: Math.round(r.impressions*e - r.clicks) };
    })
    .sort((a,b) => b.gap - a.gap);

  console.log(`\n${money.length} money pages with ≥20 impressions`);
  console.log("\nrank gap  imp  clk  pos    actCTR expCTR path");
  for (const r of money) {
    console.log(`${String(r.gap).padStart(4)}  ${String(r.impressions).padStart(5)} ${String(r.clicks).padStart(4)} ${r.position.toFixed(1).padStart(5)}  ${(r.actualCTR*100).toFixed(1).padStart(5)}% ${(r.expected*100).toFixed(1).padStart(5)}%  ${r.path}`);
  }

  // Pull top queries for each money page
  const withQ = [];
  for (const p of money) {
    const queries = await gscQ(token, p.page, fmt(start), fmt(end));
    withQ.push({ ...p, queries });
  }

  fs.writeFileSync("/tmp/ctr-money-pages.json", JSON.stringify(withQ, null, 2));
  console.log(`\nWrote ${withQ.length} entries → /tmp/ctr-money-pages.json`);
  process.exit(0);
})();
