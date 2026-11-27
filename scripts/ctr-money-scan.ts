import { fetchSearchPerformance } from "../server/search-console";
import jwt from "jsonwebtoken";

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
function expCTR(p:number){if(p<=1.5)return .32;if(p<=2.5)return .16;if(p<=3.5)return .10;if(p<=4.5)return .07;if(p<=5.5)return .054;if(p<=6.5)return .043;if(p<=7.5)return .033;if(p<=8.5)return .027;if(p<=9.5)return .022;if(p<=10.5)return .019;if(p<=20)return .012;return .005;}

(async () => {
  const token = await getToken();
  const end = new Date(Date.now() - 2*86400000);
  const start = new Date(Date.now() - 92*86400000);
  const pages = await fetchSearchPerformance(token, SITE, fmt(start), fmt(end), ["page"]);

  // Any non-blog page (i.e. money pages, hubs, tools, calculators) with ≥30 impressions
  const candidates = pages
    .map(r => {
      const path = (r.page || "").replace(/^https?:\/\/[^/]+/, "").replace(/\/$/, "") || "/";
      return { ...r, path };
    })
    .filter(r => !r.path.startsWith("/blog/") && r.impressions >= 30 && r.path !== "/")
    .map(r => {
      const e = expCTR(r.position);
      const actualCTR = r.impressions ? r.clicks/r.impressions : 0;
      return { ...r, expected: e, actualCTR, gap: Math.round(r.impressions*e - r.clicks) };
    })
    .filter(r => r.gap >= 2)
    .sort((a,b) => b.gap - a.gap)
    .slice(0, 40);

  console.log("Non-blog pages with missed-click gaps (top 40):");
  console.log(" gap  imp  clk  pos    actCTR expCTR path");
  for (const r of candidates) {
    console.log(`${String(r.gap).padStart(4)} ${String(r.impressions).padStart(5)} ${String(r.clicks).padStart(4)} ${r.position.toFixed(1).padStart(5)}  ${(r.actualCTR*100).toFixed(1).padStart(5)}% ${(r.expected*100).toFixed(1).padStart(5)}%  ${r.path}`);
  }

  require("fs").writeFileSync("/tmp/ctr-nonblog-pages.json", JSON.stringify(candidates, null, 2));
  process.exit(0);
})();
