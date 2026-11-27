// Run 14+ days after CTR rewrites to measure lift on each of the 25 posts.
// Compares 14d-before-rewrite (baseline) vs 14d-after (post). Flags
// regressions so you can revert any rewrite that lost clicks.
//
// Usage:
//   npx tsx scripts/ctr-measure-lift.ts                  # default: 2026-05-28 rewrite date
//   npx tsx scripts/ctr-measure-lift.ts --date=2026-MM-DD
//   Note: needs ≥14 days of post-rewrite data in GSC (GSC has ~2d lag).
import { db } from "../server/db";
import { blogPosts } from "../shared/schema";
import { sql } from "drizzle-orm";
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

const REWRITE_DATE = (process.argv.find(a => a.startsWith("--date="))?.split("=")[1]) || "2026-05-28";

(async () => {
  const cutoff = new Date(REWRITE_DATE + "T00:00:00Z");
  const today = new Date();
  const postDays = Math.floor((today.getTime() - cutoff.getTime()) / 86400000) - 2; // -2 for GSC lag
  if (postDays < 14) {
    console.log(`Only ${postDays} days of post-rewrite data available (need ≥14). Run again after ${new Date(cutoff.getTime() + 16*86400000).toISOString().slice(0,10)}.`);
    process.exit(0);
  }

  const slugs = await db.select({ slug: blogPosts.slug }).from(blogPosts)
    .where(sql`date_modified::date = ${REWRITE_DATE}`);
  if (slugs.length === 0) { console.log(`No rewritten posts found on ${REWRITE_DATE}.`); process.exit(0); }
  console.log(`Measuring lift for ${slugs.length} posts rewritten on ${REWRITE_DATE}`);

  const postStart = fmt(new Date(cutoff.getTime() + 1*86400000));
  const postEnd = fmt(new Date(today.getTime() - 2*86400000));
  const preStart = fmt(new Date(cutoff.getTime() - 15*86400000));
  const preEnd = fmt(new Date(cutoff.getTime() - 1*86400000));

  console.log(`  pre window:  ${preStart} → ${preEnd}`);
  console.log(`  post window: ${postStart} → ${postEnd}`);

  const token = await getToken();
  const [preRows, postRows] = await Promise.all([
    fetchSearchPerformance(token, SITE, preStart, preEnd, ["page"]),
    fetchSearchPerformance(token, SITE, postStart, postEnd, ["page"]),
  ]);

  const norm = (rows: any[]) => {
    const m = new Map<string, { impressions: number; clicks: number; position: number }>();
    for (const r of rows) {
      const path = (r.page || "").replace(/^https?:\/\/[^/]+/, "").replace(/\/$/, "");
      m.set(path, { impressions: r.impressions || 0, clicks: r.clicks || 0, position: r.position || 99 });
    }
    return m;
  };
  const pre = norm(preRows), post = norm(postRows);

  console.log("\nslug                                              pre_ctr  post_ctr  Δclicks  Δpos");
  console.log("-".repeat(95));

  const winners: any[] = [], losers: any[] = [], flat: any[] = [];
  for (const { slug } of slugs) {
    const path = `/blog/${slug}`;
    const a = pre.get(path) || { impressions: 0, clicks: 0, position: 99 };
    const b = post.get(path) || { impressions: 0, clicks: 0, position: 99 };
    const aCtr = a.impressions ? a.clicks/a.impressions : 0;
    const bCtr = b.impressions ? b.clicks/b.impressions : 0;
    const dClicks = b.clicks - a.clicks;
    const dPos = a.position - b.position; // positive = improved (lower pos number)
    const row = { slug, preImp: a.impressions, preClk: a.clicks, postImp: b.impressions, postClk: b.clicks, preCtr: aCtr, postCtr: bCtr, dClicks, dPos };

    const arrow = dClicks > 1 ? "↑" : dClicks < -1 ? "↓" : "·";
    const slugFmt = slug.slice(0, 48).padEnd(48);
    console.log(`${arrow} ${slugFmt} ${(aCtr*100).toFixed(1).padStart(5)}%  ${(bCtr*100).toFixed(1).padStart(5)}%  ${String(dClicks).padStart(6)}  ${dPos.toFixed(1).padStart(5)}`);

    if (dClicks > 1) winners.push(row);
    else if (dClicks < -1) losers.push(row);
    else flat.push(row);
  }

  console.log(`\nSummary: ${winners.length} winners, ${losers.length} losers, ${flat.length} flat`);
  if (losers.length > 0) {
    console.log(`\n⚠ Losers — review and consider reverting:`);
    for (const l of losers) console.log(`   ${l.slug}  Δclicks=${l.dClicks}  pre=${l.preClk} post=${l.postClk}`);
  }

  fs.writeFileSync("/tmp/ctr-lift-report.json", JSON.stringify({ rewriteDate: REWRITE_DATE, postDays, winners, losers, flat }, null, 2));
  console.log(`\nFull report: /tmp/ctr-lift-report.json`);
  process.exit(0);
})();
