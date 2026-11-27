/**
 * One-shot SEO submission:
 *  1. Resubmit all 6 canonical sitemaps to Google Search Console (sitemaps.submit).
 *  2. Push every live URL (core + blog + listings + error-codes + resources)
 *     to IndexNow (Bing / Yandex / DuckDuckGo et al).
 *
 * Run: npx tsx scripts/seo-submit-all.ts
 */
import { google } from "googleapis";
import { submitToIndexNow } from "../server/auto-indexing";

const ORIGIN = "https://washbizhub.com";
const SITE = process.env.GSC_SITE_URL || "sc-domain:washbizhub.com";

const SITEMAPS = [
  "sitemap_index.xml",
  "sitemap.xml",
  "sitemap-blog.xml",
  "sitemap-listings.xml",
  "sitemap-error-codes.xml",
  "sitemap-resources.xml",
];

// Child sitemaps that actually contain <url><loc> entries (index just points to others)
const URL_SITEMAPS = SITEMAPS.filter((s) => s !== "sitemap_index.xml");

async function fetchLocs(sitemap: string): Promise<string[]> {
  try {
    const res = await fetch(`${ORIGIN}/${sitemap}`);
    const xml = await res.text();
    const locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1]);
    return locs;
  } catch (e: any) {
    console.log(`  ! failed to fetch ${sitemap}: ${e?.message}`);
    return [];
  }
}

async function submitSitemapsToGsc() {
  console.log(`\n=== 1. Google Search Console — sitemaps.submit (${SITE}) ===\n`);
  const creds = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON!);
  const auth = new google.auth.JWT(
    creds.client_email,
    undefined,
    (creds.private_key as string).replace(/\\n/g, "\n"),
    ["https://www.googleapis.com/auth/webmasters"],
  );
  const sc = google.searchconsole({ version: "v1", auth });

  for (const sm of SITEMAPS) {
    const feedpath = `${ORIGIN}/${sm}`;
    try {
      await sc.sitemaps.submit({ siteUrl: SITE, feedpath });
      console.log(`  ✓ submitted ${feedpath}`);
    } catch (e: any) {
      console.log(`  ! failed ${feedpath}: ${e?.message}`);
    }
  }

  // Show GSC's current view (errors / pending)
  try {
    const list = await sc.sitemaps.list({ siteUrl: SITE });
    console.log(`\n  GSC now lists ${(list.data.sitemap || []).length} sitemaps:`);
    for (const s of list.data.sitemap || []) {
      const flag = Number(s.errors) > 0 ? " ⚠ ERR" : s.isPending ? " ⏳ pending" : "";
      console.log(`    ${s.path}${flag}`);
    }
  } catch (e: any) {
    console.log(`  ! list failed: ${e?.message}`);
  }
}

async function submitUrlsToIndexNow() {
  console.log(`\n=== 2. IndexNow — Bing / Yandex / DuckDuckGo ===\n`);
  const all = new Set<string>();
  for (const sm of URL_SITEMAPS) {
    const locs = await fetchLocs(sm);
    locs.forEach((u) => all.add(u));
    console.log(`  ${sm}: ${locs.length} urls`);
  }
  const urls = [...all];
  console.log(`\n  Total unique URLs: ${urls.length}`);

  // IndexNow allows 10k/request; we have ~1k so a single batch is fine,
  // but chunk defensively at 10k.
  for (let i = 0; i < urls.length; i += 10000) {
    await submitToIndexNow(urls.slice(i, i + 10000));
  }
}

(async () => {
  await submitSitemapsToGsc();
  await submitUrlsToIndexNow();
  console.log("\nDone.\n");
})().catch((e) => {
  console.error("Fatal:", e?.message || e);
  process.exit(1);
});
