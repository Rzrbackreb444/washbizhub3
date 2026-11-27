/**
 * For each top CTR-offender page, pull the queries driving impressions
 * so we can see exactly what intent we're failing to match.
 */
import { fetchSearchPerformance } from "../server/search-console";
import jwt from "jsonwebtoken";

async function getToken() {
  const creds = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON!);
  const pk = creds.private_key.replace(/\\n/g, "\n");
  const now = Math.floor(Date.now() / 1000);
  const assertion = jwt.sign(
    { iss: creds.client_email, scope: "https://www.googleapis.com/auth/webmasters.readonly", aud: "https://oauth2.googleapis.com/token", exp: now + 3600, iat: now },
    pk,
    { algorithm: "RS256" }
  );
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
  });
  return (await r.json()).access_token as string;
}

const SITE = "sc-domain:washbizhub.com";
const fmt = (d: Date) => d.toISOString().split("T")[0];

const PAGES = [
  "https://washbizhub.com/blog/laundromat-valuation-guide-2026",
  "https://washbizhub.com/blog/laundromat-financing-loans-guide-2026",
  "https://washbizhub.com/laundromat-equipment-comparison",
  "https://washbizhub.com/blog/laundromat-17-location-factors-site-selection-2026",
  "https://washbizhub.com/blog/laundromat-due-diligence-checklist-2026",
  "https://washbizhub.com/blog/wash-and-fold-laundry-business-guide-2026",
  "https://washbizhub.com/blog/laundromat-insurance-complete-guide-2026",
];

(async () => {
  const token = await getToken();
  const end = new Date(Date.now() - 2 * 86400000);
  const start = new Date(Date.now() - 92 * 86400000);

  for (const page of PAGES) {
    const r = await fetch(
      `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/searchAnalytics/query`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          startDate: fmt(start),
          endDate: fmt(end),
          dimensions: ["query"],
          dimensionFilterGroups: [{ filters: [{ dimension: "page", operator: "equals", expression: page }] }],
          rowLimit: 10,
        }),
      }
    );
    const j: any = await r.json();
    console.log(`\n=== ${page.replace("https://washbizhub.com", "")} ===`);
    if (!j.rows) {
      console.log("  (no query data)");
      continue;
    }
    for (const row of j.rows.slice(0, 8)) {
      console.log(
        `  imp=${String(row.impressions).padStart(4)}  clk=${String(row.clicks).padStart(3)}  pos=${row.position.toFixed(1).padStart(4)}  "${row.keys[0]}"`
      );
    }
  }
})();
