// Find non-blog money-page queries ranking position 11-30.
// Those are 1 backlink or 500 words from page 1 — much higher ROI than
// adding more blog posts.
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

(async () => {
  const token = await getToken();
  const end = new Date(Date.now() - 2*86400000);
  const start = new Date(Date.now() - 92*86400000);

  // Pull all query × page combinations
  const rows = await fetchSearchPerformance(token, SITE, fmt(start), fmt(end), ["query", "page"]);
  console.log(`${rows.length} query×page combos in GSC`);

  // Filter: non-blog page, pos 11-30, ≥10 impressions
  const candidates = rows
    .map(r => {
      const path = (r.page || "").replace(/^https?:\/\/[^/]+/, "").replace(/\/$/, "") || "/";
      return { ...r, path };
    })
    .filter(r =>
      !r.path.startsWith("/blog/") &&
      r.position >= 11 && r.position <= 30 &&
      r.impressions >= 10 &&
      r.path !== "/" &&
      // strip noindex/dynamic surfaces
      !r.path.startsWith("/admin") &&
      !r.path.startsWith("/dashboard") &&
      !r.path.startsWith("/api") &&
      !r.path.startsWith("/cleanbi-score-")
    )
    .map(r => {
      // Page-1 lift potential: impressions * (expected CTR at pos 8 - expected CTR at current pos)
      const expAtPos8 = 0.027;
      const expCurrent = r.position <= 20 ? 0.012 : 0.005;
      const lift = Math.round(r.impressions * (expAtPos8 - expCurrent));
      return { ...r, liftIfPage1: lift };
    })
    .sort((a,b) => b.liftIfPage1 - a.liftIfPage1)
    .slice(0, 50);

  console.log(`\nTop 50 page-2 rescue opportunities (sorted by est. clicks gained if pushed to pos 8):\n`);
  console.log("lift  imp  pos    query → page");
  console.log("----  ---  ---    ----------");
  for (const r of candidates) {
    console.log(`${String(r.liftIfPage1).padStart(4)}  ${String(r.impressions).padStart(4)} ${r.position.toFixed(1).padStart(5)}  "${r.query}" → ${r.path}`);
  }

  // Group by destination page for actionability
  const byPage = new Map<string, any[]>();
  for (const c of candidates) {
    if (!byPage.has(c.path)) byPage.set(c.path, []);
    byPage.get(c.path)!.push(c);
  }
  const grouped = Array.from(byPage.entries())
    .map(([page, items]) => ({ page, totalLift: items.reduce((s, i) => s + i.liftIfPage1, 0), items }))
    .sort((a,b) => b.totalLift - a.totalLift);

  console.log(`\n\nBy destination page (highest leverage targets first):\n`);
  for (const g of grouped) {
    console.log(`\n=== ${g.page}  [+${g.totalLift} clicks if all rescued]`);
    for (const i of g.items) console.log(`     "${i.query}"  pos ${i.position.toFixed(1)}  imp ${i.impressions}`);
  }

  fs.writeFileSync("/tmp/ctr-page2-rescue.json", JSON.stringify({ flat: candidates, grouped }, null, 2));
  console.log(`\nSaved /tmp/ctr-page2-rescue.json`);
  process.exit(0);
})();
