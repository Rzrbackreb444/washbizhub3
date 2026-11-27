/**
 * GSC AUDIT — pulls real indexing state from Google Search Console and
 * writes a categorized report we can act on.
 *
 *   1) Top URLs from Search Analytics (last 90d)  — what Google knows
 *   2) Sitemap submission status                  — what we declared
 *   3) URL inspection on a sample                 — current coverage state
 *
 * Output: writes JSON to .local/gsc-audit-<timestamp>.json + human summary.
 *
 * Run:   node scripts/gsc-audit.mjs [--inspect=N]
 */
import { google } from "googleapis";
import { writeFileSync, mkdirSync } from "fs";

const SITE = process.env.GSC_SITE_URL || "sc-domain:washbizhub.com";
const ORIGIN = "https://washbizhub.com";
const INSPECT_LIMIT = Number(
  (process.argv.find((a) => a.startsWith("--inspect=")) || "").split("=")[1] || 100,
);

function authClient() {
  const creds = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
  return new google.auth.JWT(
    creds.client_email,
    undefined,
    creds.private_key,
    [
      "https://www.googleapis.com/auth/webmasters",
      "https://www.googleapis.com/auth/indexing",
    ],
  );
}

const auth = authClient();
const sc = google.searchconsole({ version: "v1", auth });

function ymd(d) {
  return d.toISOString().slice(0, 10);
}

async function pullTopUrls() {
  const end = new Date();
  const start = new Date(Date.now() - 90 * 86400 * 1000);
  const r = await sc.searchanalytics.query({
    siteUrl: SITE,
    requestBody: {
      startDate: ymd(start),
      endDate: ymd(end),
      dimensions: ["page"],
      rowLimit: 5000,
    },
  });
  return (r.data.rows || []).map((row) => ({
    url: row.keys[0],
    clicks: row.clicks || 0,
    impressions: row.impressions || 0,
    ctr: row.ctr || 0,
    position: row.position || 0,
  }));
}

async function pullSitemaps() {
  try {
    const r = await sc.sitemaps.list({ siteUrl: SITE });
    return (r.data.sitemap || []).map((s) => ({
      path: s.path,
      lastSubmitted: s.lastSubmitted,
      lastDownloaded: s.lastDownloaded,
      isPending: s.isPending,
      errors: s.errors,
      warnings: s.warnings,
      contents: s.contents,
    }));
  } catch (e) {
    return { error: e?.message };
  }
}

async function inspectOne(url) {
  try {
    const r = await sc.urlInspection.index.inspect({
      requestBody: { inspectionUrl: url, siteUrl: SITE },
    });
    const idx = r.data.inspectionResult?.indexStatusResult || {};
    return {
      url,
      verdict: idx.verdict,
      coverageState: idx.coverageState,
      robotsTxtState: idx.robotsTxtState,
      indexingState: idx.indexingState,
      lastCrawlTime: idx.lastCrawlTime,
      pageFetchState: idx.pageFetchState,
      googleCanonical: idx.googleCanonical,
      userCanonical: idx.userCanonical,
      sitemap: idx.sitemap,
      referringUrls: idx.referringUrls?.length || 0,
    };
  } catch (e) {
    return { url, error: e?.message };
  }
}

async function inspectBatch(urls) {
  // Run with concurrency 8 — well under the 600 QPM project quota and
  // dramatically faster than serial (each inspect takes 2-4s).
  const out = new Array(urls.length);
  let next = 0;
  let done = 0;
  async function worker() {
    while (true) {
      const i = next++;
      if (i >= urls.length) return;
      out[i] = await inspectOne(urls[i]);
      done++;
      if (done % 10 === 0) process.stdout.write(`  inspected ${done}/${urls.length}\n`);
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker));
  return out;
}

(async () => {
  console.log(`\nGSC AUDIT for ${SITE}`);
  console.log(`Inspecting up to ${INSPECT_LIMIT} URLs\n`);

  console.log("→ Search Analytics (last 90d)…");
  const topUrls = await pullTopUrls();
  console.log(`  ${topUrls.length} URLs returned`);

  console.log("\n→ Sitemap status…");
  const sitemaps = await pullSitemaps();
  if (Array.isArray(sitemaps)) {
    for (const s of sitemaps) {
      const flag = s.errors > 0 ? " ⚠ ERR" : (s.isPending ? " ⏳ PENDING" : "");
      console.log(
        `  ${s.path}  err=${s.errors || 0} warn=${s.warnings || 0}${flag}`,
      );
    }
  } else {
    console.log("  ERROR:", sitemaps.error);
  }

  // Persist intermediate state so we don't lose data if inspection times out
  mkdirSync(".local", { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const partialPath = `.local/gsc-audit-${stamp}.partial.json`;
  writeFileSync(partialPath, JSON.stringify({ topUrls, sitemaps }, null, 2));

  // Build inspection target list: top URLs by impressions (catches both
  // ranked + visible-but-low-CTR pages). We dedupe + cap at INSPECT_LIMIT.
  const sortedByImp = [...topUrls].sort(
    (a, b) => b.impressions - a.impressions,
  );
  const inspectTargets = [];
  const seen = new Set();
  for (const r of sortedByImp) {
    if (seen.has(r.url)) continue;
    seen.add(r.url);
    inspectTargets.push(r.url);
    if (inspectTargets.length >= INSPECT_LIMIT) break;
  }

  console.log(`\n→ URL Inspection (${inspectTargets.length} URLs)…`);
  const inspections = await inspectBatch(inspectTargets);

  // Categorize
  const buckets = {};
  for (const i of inspections) {
    const key = i.error ? `error:${i.error.slice(0, 60)}` : i.coverageState || "unknown";
    (buckets[key] ||= []).push(i.url);
  }

  const summary = Object.entries(buckets)
    .map(([k, v]) => ({ state: k, count: v.length, examples: v.slice(0, 5) }))
    .sort((a, b) => b.count - a.count);

  // Identify ACTIONABLE problems — buckets we can actually fix
  const ACTIONABLE = [
    "Soft 404",
    "Submitted URL not found (404)",
    "Submitted URL has crawl issue",
    "Submitted URL seems to be a Soft 404",
    "Server error (5xx)",
    "Submitted URL returned 403",
    "Page with redirect",
    "Submitted URL marked 'noindex'",
    "Submitted URL has been blocked by robots.txt",
    "Duplicate without user-selected canonical",
    "Duplicate, Google chose different canonical than user",
    "Crawled - currently not indexed",
    "Discovered - currently not indexed",
    "Alternate page with proper canonical tag",
  ];

  const actionable = summary.filter((b) => ACTIONABLE.includes(b.state));

  const outPath = `.local/gsc-audit-${stamp}.json`;
  writeFileSync(
    outPath,
    JSON.stringify(
      {
        site: SITE,
        ranAt: new Date().toISOString(),
        analyticsUrlCount: topUrls.length,
        sitemaps,
        coverageBuckets: summary,
        inspections,
      },
      null,
      2,
    ),
  );

  console.log("\n=========== COVERAGE SUMMARY ===========");
  for (const b of summary) {
    const flag = ACTIONABLE.includes(b.state) ? " ⚠ FIXABLE" : "";
    console.log(`  ${String(b.count).padStart(4)}  ${b.state}${flag}`);
  }

  console.log("\n=========== TOP ACTIONABLE BUCKETS ===========");
  for (const b of actionable) {
    console.log(`\n[${b.state}]  ${b.count} URLs`);
    for (const u of b.examples) console.log(`  • ${u}`);
  }

  console.log(`\nFull report: ${outPath}`);
})().catch((e) => {
  console.error("FATAL:", e?.message || e);
  process.exit(1);
});
