/**
 * GSC sitemap cleanup — deletes the 13 redundant/broken sitemap entries
 * from Search Console so only the canonical 6 remain.
 *
 * Keepers (must match SITEMAPS list in server/routes/gsc-indexing.ts):
 *   sitemap_index.xml, sitemap.xml, sitemap-blog.xml,
 *   sitemap-listings.xml, sitemap-error-codes.xml, sitemap-resources.xml
 *
 * Run:  node scripts/gsc-cleanup-sitemaps.mjs
 */
import { google } from "googleapis";

const SITE = process.env.GSC_SITE_URL || "sc-domain:washbizhub.com";
const ORIGIN = "https://washbizhub.com";

const KEEP = new Set([
  `${ORIGIN}/sitemap_index.xml`,
  `${ORIGIN}/sitemap.xml`,
  `${ORIGIN}/sitemap-blog.xml`,
  `${ORIGIN}/sitemap-listings.xml`,
  `${ORIGIN}/sitemap-error-codes.xml`,
  `${ORIGIN}/sitemap-resources.xml`,
]);

const creds = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
const auth = new google.auth.JWT(
  creds.client_email,
  undefined,
  creds.private_key,
  ["https://www.googleapis.com/auth/webmasters"],
);
const sc = google.searchconsole({ version: "v1", auth });

const list = await sc.sitemaps.list({ siteUrl: SITE });
const all = (list.data.sitemap || []).map((s) => s.path);

console.log(`Found ${all.length} sitemaps in GSC for ${SITE}\n`);

const toDelete = all.filter((p) => !KEEP.has(p));
const toKeep = all.filter((p) => KEEP.has(p));
const toAdd = [...KEEP].filter((p) => !all.includes(p));

console.log(`KEEP (${toKeep.length}):`);
for (const p of toKeep) console.log(`  ✓ ${p}`);

console.log(`\nDELETE (${toDelete.length}):`);
for (const p of toDelete) console.log(`  ✗ ${p}`);

if (toAdd.length) {
  console.log(`\nADD (${toAdd.length}):`);
  for (const p of toAdd) console.log(`  + ${p}`);
}

console.log("\nExecuting...\n");

let deleted = 0;
let added = 0;
for (const feedpath of toDelete) {
  try {
    await sc.sitemaps.delete({ siteUrl: SITE, feedpath });
    console.log(`  ✗ deleted ${feedpath}`);
    deleted++;
  } catch (e) {
    console.log(`  ! delete failed ${feedpath}: ${e?.message}`);
  }
}

for (const feedpath of toAdd) {
  try {
    await sc.sitemaps.submit({ siteUrl: SITE, feedpath });
    console.log(`  + added ${feedpath}`);
    added++;
  } catch (e) {
    console.log(`  ! add failed ${feedpath}: ${e?.message}`);
  }
}

const final = await sc.sitemaps.list({ siteUrl: SITE });
console.log(
  `\nDone. Deleted ${deleted}, added ${added}. GSC now lists ${(final.data.sitemap || []).length} sitemaps.`,
);
for (const s of final.data.sitemap || []) {
  const flag = s.errors > 0 ? " ⚠ ERR" : (s.isPending ? " ⏳" : "");
  console.log(`  ${s.path}${flag}`);
}
