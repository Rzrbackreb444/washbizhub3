import { db } from "../server/db";
import { blogPosts } from "../shared/schema";
import { inArray } from "drizzle-orm";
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
  console.log("Phase A: pulling GSC + DB rows…");
  const token = await getToken();
  const end = new Date(Date.now() - 2*86400000);
  const start = new Date(Date.now() - 92*86400000);
  const pages = await fetchSearchPerformance(token, SITE, fmt(start), fmt(end), ["page"]);
  console.log(`  ${pages.length} pages in GSC`);

  const scored = pages
    .filter(r => r.impressions >= 100)
    .map(r => { const e=expectedCTR(r.position); const a=r.clicks/r.impressions; return { ...r, expected:e, actualCTR:a, gap: r.impressions*e - r.clicks }; })
    .filter(r => r.gap > 5 && r.actualCTR < r.expected*0.5)
    .sort((a,b) => b.gap - a.gap)
    .slice(0, 30);
  console.log(`  ${scored.length} offenders selected`);

  // Filter to blog posts only
  const blogOffenders = scored.filter(s => /\/blog\/[^/?#]+$/.test(s.page) || /\/blog\/[^/?#]+\/?$/.test(s.page));
  console.log(`  ${blogOffenders.length} are blog posts`);

  // pull queries in parallel
  const withQ = await Promise.all(blogOffenders.map(async p => ({ ...p, queries: await gscQ(token, p.page, fmt(start), fmt(end)) })));

  const slugs = withQ.map(p => { const m=p.page.match(/\/blog\/([^/?#]+)/); return m?m[1]:null; }).filter((s): s is string => !!s);
  const posts = await db.select({ id: blogPosts.id, slug: blogPosts.slug, title: blogPosts.title, metaTitle: blogPosts.metaTitle, metaDescription: blogPosts.metaDescription, content: blogPosts.content }).from(blogPosts).where(inArray(blogPosts.slug, slugs));
  const bySlug = new Map(posts.map(p => [p.slug!, p]));

  const out = withQ.map(item => {
    const m = item.page.match(/\/blog\/([^/?#]+)/);
    const slug = m?.[1];
    const post = slug ? bySlug.get(slug) : undefined;
    return { ...item, slug, post: post || null };
  }).filter(x => x.post);

  fs.writeFileSync("/tmp/ctr-phase-a.json", JSON.stringify(out, null, 2));
  console.log(`  wrote ${out.length} entries to /tmp/ctr-phase-a.json`);
  process.exit(0);
})();
