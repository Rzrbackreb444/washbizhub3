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
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
  });
  return (await r.json()).access_token as string;
}

async function fetchSitemapUrls(sitemapUrl: string): Promise<string[]> {
  try {
    const r = await fetch(sitemapUrl);
    const xml = await r.text();
    // pick child sitemaps OR url locs
    const childSitemaps = [...xml.matchAll(/<sitemap>\s*<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
    if (childSitemaps.length > 0) {
      const all: string[] = [];
      for (const cs of childSitemaps) all.push(...await fetchSitemapUrls(cs));
      return all;
    }
    return [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  } catch (e: any) {
    console.error(`  sitemap fetch fail ${sitemapUrl}: ${e?.message}`);
    return [];
  }
}

const SITE = "sc-domain:washbizhub.com";
const fmt = (d: Date) => d.toISOString().split("T")[0];
const norm = (u: string) => u.replace(/\/$/, "").toLowerCase();

(async () => {
  const sitemaps = [
    "https://washbizhub.com/sitemap.xml",
    "https://washbizhub.com/sitemap-blog.xml",
    "https://washbizhub.com/sitemap-laundromat-cities.xml",
    "https://washbizhub.com/sitemap-laundromat-zips.xml",
    "https://washbizhub.com/sitemap-resources.xml",
    "https://washbizhub.com/sitemap-error-codes.xml",
    "https://washbizhub.com/sitemap-listings.xml",
  ];
  console.log(`\n=== FETCHING SITEMAPS ===`);
  const allUrls = new Set<string>();
  const byMap: Record<string, number> = {};
  for (const sm of sitemaps) {
    const urls = await fetchSitemapUrls(sm);
    byMap[sm.split("/").pop()!] = urls.length;
    for (const u of urls) allUrls.add(norm(u));
    console.log(`  ${sm.split("/").pop()}: ${urls.length} urls`);
  }
  console.log(`\n  TOTAL UNIQUE URLs in sitemaps: ${allUrls.size}`);

  console.log(`\n=== PULLING GSC IMPRESSIONS (90d) ===`);
  const token = await getToken();
  const end = new Date(Date.now() - 2 * 86400000);
  const start = new Date(Date.now() - 92 * 86400000);
  const rows = await fetchSearchPerformance(token, SITE, fmt(start), fmt(end), ["page"]);
  const impressionsBy = new Map<string, number>();
  for (const r of rows) impressionsBy.set(norm(r.page), r.impressions);
  console.log(`  Pages with impressions: ${impressionsBy.size}`);

  // Categorize
  const buckets: Record<string, { total: number; live: number; dead: number; samples: string[] }> = {};
  function bucket(url: string) {
    const path = url.replace(/^https?:\/\/[^/]+/, "");
    if (path.startsWith("/blog/")) return "blog";
    if (path.startsWith("/laundromats-for-sale/")) return "laundromats-for-sale (city/zip)";
    if (path.startsWith("/laundromat-statistics/")) return "laundromat-statistics";
    if (path.startsWith("/error-codes/") || path.startsWith("/laundromat-machine-error-codes/")) return "error-codes";
    if (path.startsWith("/listings/") || path.startsWith("/listing/")) return "listings";
    if (path.startsWith("/places/")) return "places";
    if (path.startsWith("/forum/")) return "forum";
    if (path.startsWith("/vault/")) return "vault";
    if (path.startsWith("/search-result")) return "search-result";
    if (path === "" || path === "/") return "root";
    return "core (tools, marketing, etc)";
  }

  for (const u of allUrls) {
    const b = bucket(u);
    buckets[b] ??= { total: 0, live: 0, dead: 0, samples: [] };
    buckets[b].total++;
    const hasImp = (impressionsBy.get(u) ?? 0) > 0;
    if (hasImp) buckets[b].live++;
    else {
      buckets[b].dead++;
      if (buckets[b].samples.length < 3) buckets[b].samples.push(u);
    }
  }

  console.log(`\n=== DEAD-PAGE ANALYSIS BY BUCKET ===`);
  console.log(`(dead = in sitemap, ZERO impressions in 90d)\n`);
  const sorted = Object.entries(buckets).sort((a, b) => b[1].dead - a[1].dead);
  let totalDead = 0, totalLive = 0;
  for (const [name, d] of sorted) {
    const pctDead = d.total > 0 ? (d.dead / d.total * 100).toFixed(0) : "0";
    console.log(`  ${name.padEnd(35)}  total=${String(d.total).padStart(5)}  live=${String(d.live).padStart(4)}  dead=${String(d.dead).padStart(5)}  (${pctDead}% dead)`);
    if (d.samples.length > 0) console.log(`    samples: ${d.samples.join(", ")}`);
    totalDead += d.dead;
    totalLive += d.live;
  }
  console.log(`\n  TOTAL: live=${totalLive}  dead=${totalDead}  (${(totalDead/(totalDead+totalLive)*100).toFixed(0)}% dead weight)`);
})().catch(e => { console.error("ERR:", e?.message || e); process.exit(1); });
