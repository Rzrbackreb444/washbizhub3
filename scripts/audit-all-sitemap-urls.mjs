/**
 * Full SEO link audit: fetch every sitemap (index + children), extract every
 * <loc>, and HEAD-check each URL against production. Reports:
 *   - sitemaps that fail to fetch / are not XML
 *   - URLs that return 4xx / 5xx
 *   - URLs that 3xx-redirect (with destination)
 *
 * Usage:
 *   node scripts/audit-all-sitemap-urls.mjs
 *   node scripts/audit-all-sitemap-urls.mjs --concurrency=30
 *   node scripts/audit-all-sitemap-urls.mjs --sample=500   (per-sitemap cap)
 */
import fs from "node:fs";

const ORIGIN = process.env.ORIGIN || "https://washbizhub.com";
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? "true"];
  }),
);
const CONCURRENCY = Number(args.concurrency || 20);
const SAMPLE = args.sample ? Number(args.sample) : Infinity;

const SEED_SITEMAPS = [
  `${ORIGIN}/sitemap_index.xml`,
  `${ORIGIN}/sitemap.xml`,
  `${ORIGIN}/sitemap-blog.xml`,
  `${ORIGIN}/sitemap-listings.xml`,
  `${ORIGIN}/sitemap-error-codes.xml`,
  `${ORIGIN}/sitemap-resources.xml`,
];

async function fetchText(url, timeoutMs = 30000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { signal: ctrl.signal, redirect: "manual" });
    const body = await r.text();
    return { status: r.status, body, location: r.headers.get("location") };
  } catch (e) {
    return { status: 0, body: "", error: e.message };
  } finally {
    clearTimeout(t);
  }
}

async function head(url, timeoutMs = 20000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    let r = await fetch(url, { method: "HEAD", signal: ctrl.signal, redirect: "manual" });
    // Some servers don't support HEAD — fall back to GET
    if (r.status === 405 || r.status === 501) {
      r = await fetch(url, { method: "GET", signal: ctrl.signal, redirect: "manual" });
    }
    return { status: r.status, location: r.headers.get("location") };
  } catch (e) {
    return { status: 0, error: e.message };
  } finally {
    clearTimeout(t);
  }
}

function extractLocs(xml) {
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
}

async function pool(items, worker, concurrency) {
  const results = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (true) {
        const idx = i++;
        if (idx >= items.length) break;
        results[idx] = await worker(items[idx], idx);
      }
    }),
  );
  return results;
}

console.log(`\n=== SEO LINK AUDIT — ${ORIGIN} ===\n`);
console.log(`Concurrency: ${CONCURRENCY}, Sample cap per sitemap: ${SAMPLE === Infinity ? "all" : SAMPLE}\n`);

const sitemapResults = [];
const allUrls = new Set();
const visitedSitemaps = new Set();

async function processSitemap(url, depth = 0) {
  if (visitedSitemaps.has(url)) return;
  visitedSitemaps.add(url);
  const indent = "  ".repeat(depth);
  process.stdout.write(`${indent}↓ ${url} ... `);
  const r = await fetchText(url);
  if (r.status !== 200) {
    console.log(`✗ HTTP ${r.status}${r.error ? ` (${r.error})` : ""}`);
    sitemapResults.push({ url, status: r.status, urlCount: 0, error: r.error || `HTTP ${r.status}` });
    return;
  }
  const isIndex = /<sitemapindex/i.test(r.body);
  const locs = extractLocs(r.body);
  console.log(`${r.body.length} bytes, ${locs.length} ${isIndex ? "child sitemaps" : "URLs"}`);
  sitemapResults.push({ url, status: 200, urlCount: locs.length, isIndex });
  if (isIndex) {
    for (const child of locs) {
      await processSitemap(child, depth + 1);
    }
  } else {
    let added = 0;
    for (const u of locs) {
      if (added >= SAMPLE) break;
      if (!allUrls.has(u)) {
        allUrls.add(u);
        added++;
      }
    }
  }
}

console.log("--- Phase 1: Fetch sitemaps & collect URLs ---\n");
for (const sm of SEED_SITEMAPS) {
  await processSitemap(sm);
}

const urls = [...allUrls];
console.log(`\n--- Phase 2: HEAD-check ${urls.length} unique URLs (concurrency=${CONCURRENCY}) ---\n`);

let done = 0;
const checkResults = await pool(
  urls,
  async (u) => {
    const r = await head(u);
    done++;
    if (done % 200 === 0) {
      process.stdout.write(`  ... ${done}/${urls.length}\n`);
    }
    return { url: u, ...r };
  },
  CONCURRENCY,
);

console.log(`\n--- Phase 3: Results ---\n`);

const broken = checkResults.filter((r) => r.status >= 400 || r.status === 0);
const redirects = checkResults.filter((r) => r.status >= 300 && r.status < 400);
const ok = checkResults.filter((r) => r.status >= 200 && r.status < 300);

console.log(`Sitemaps: ${sitemapResults.length} fetched`);
const brokenSitemaps = sitemapResults.filter((s) => s.status !== 200);
if (brokenSitemaps.length) {
  console.log(`  ✗ ${brokenSitemaps.length} BROKEN:`);
  for (const s of brokenSitemaps) console.log(`    - ${s.url} → ${s.error}`);
} else {
  console.log(`  ✓ all ${sitemapResults.length} sitemaps healthy`);
}

console.log(`\nURLs: ${urls.length} checked`);
console.log(`  ✓ 2xx OK:       ${ok.length}`);
console.log(`  ↻ 3xx redirect: ${redirects.length}`);
console.log(`  ✗ broken:       ${broken.length}`);

if (broken.length) {
  console.log(`\n=== BROKEN URLS (${broken.length}) ===`);
  // Group by status
  const byStatus = {};
  for (const r of broken) {
    (byStatus[r.status || "ERR"] ??= []).push(r);
  }
  for (const [status, rs] of Object.entries(byStatus).sort()) {
    console.log(`\n  HTTP ${status} (${rs.length}):`);
    for (const r of rs) {
      console.log(`    ${r.url}${r.error ? ` — ${r.error}` : ""}`);
    }
  }
}

if (redirects.length) {
  console.log(`\n=== REDIRECTS (${redirects.length}) ===`);
  // Show only the first 50 to keep output sane
  const slice = redirects.slice(0, 50);
  for (const r of slice) {
    console.log(`  ${r.status} ${r.url} → ${r.location || "?"}`);
  }
  if (redirects.length > slice.length) {
    console.log(`  ... and ${redirects.length - slice.length} more`);
  }
}

const outPath = `.local/audit-all-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
fs.mkdirSync(".local", { recursive: true });
fs.writeFileSync(
  outPath,
  JSON.stringify({ origin: ORIGIN, sitemaps: sitemapResults, broken, redirects: redirects.slice(0, 200) }, null, 2),
);
console.log(`\nFull report: ${outPath}`);
