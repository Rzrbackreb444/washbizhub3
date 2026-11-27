#!/usr/bin/env node
/**
 * Image hygiene audit. Crawls a sample of representative URLs, parses every
 * <img> tag, and reports any missing width/height/loading attributes.
 *
 * Why: missing width/height causes Cumulative Layout Shift (CLS), which is a
 * Core Web Vitals signal Google ranks on. Missing loading=lazy below-the-fold
 * wastes bandwidth and slows LCP.
 *
 * Usage:
 *   node scripts/audit-image-hygiene.mjs
 *   BASE=https://washbizhub.com node scripts/audit-image-hygiene.mjs
 */

const BASE = process.env.BASE || "http://localhost:5000";
import { fetchHtml } from "./lib/ci-fetch.mjs";

const URLS = [
  "/",
  "/cleanbi-explorer",
  "/machine-scanner",
  "/service-guy-ai",
  "/laundromats-for-sale",
  "/blog",
  "/author/nick-kremers",
  "/funding",
  "/community",
  "/about-us",
];

function extractImgs(html) {
  const imgs = [];
  const re = /<img\b([^>]*)>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const attrs = m[1] || "";
    const get = (name) => {
      const r = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(attrs);
      return r ? r[1] || r[2] || r[3] || "" : null;
    };
    imgs.push({
      src: get("src") || "",
      alt: get("alt"),
      width: get("width"),
      height: get("height"),
      loading: get("loading"),
      decoding: get("decoding"),
    });
  }
  return imgs;
}

async function main() {
  let totalImgs = 0;
  let missingDims = 0;
  let missingAlt = 0;
  let missingLoading = 0;
  const detail = [];

  for (const path of URLS) {
    const url = `${BASE}${path}`;
    let html;
    try {
      const r = await fetchHtml(url);
      if (!r.ok) {
        console.log(`[SKIP] ${path} — HTTP ${r.status}`);
        continue;
      }
      html = await r.text();
    } catch (err) {
      console.log(`[SKIP] ${path} — ${err.message}`);
      continue;
    }

    const imgs = extractImgs(html);
    let pageMissingDims = 0;
    let pageMissingAlt = 0;
    let pageMissingLoading = 0;
    for (const img of imgs) {
      if (!img.src) continue;
      // Skip data URIs and SVG inline
      if (img.src.startsWith("data:")) continue;
      totalImgs++;
      const noDims = !img.width || !img.height;
      const noAlt = img.alt === null || img.alt === "";
      const noLoading = !img.loading;
      if (noDims) {
        missingDims++;
        pageMissingDims++;
      }
      if (noAlt) {
        missingAlt++;
        pageMissingAlt++;
      }
      if (noLoading) {
        missingLoading++;
        pageMissingLoading++;
      }
      if (noDims || noAlt) {
        detail.push({ path, src: img.src.substring(0, 80), missing: [noDims && "dims", noAlt && "alt", noLoading && "loading"].filter(Boolean) });
      }
    }
    console.log(`[${pageMissingDims === 0 && pageMissingAlt === 0 ? "OK" : "WARN"}] ${path} — ${imgs.length} imgs (no-dims: ${pageMissingDims}, no-alt: ${pageMissingAlt}, no-loading: ${pageMissingLoading})`);
  }

  console.log("\n=== Summary ===");
  console.log(`Total <img>:         ${totalImgs}`);
  console.log(`Missing width/height: ${missingDims}  (CLS risk)`);
  console.log(`Missing alt:          ${missingAlt}   (a11y + SEO)`);
  console.log(`Missing loading:      ${missingLoading} (LCP/perf)`);

  if (detail.length > 0 && process.env.VERBOSE) {
    console.log("\n--- First 25 issues ---");
    for (const d of detail.slice(0, 25)) {
      console.log(`  ${d.path}  ${d.src}  [${d.missing.join(", ")}]`);
    }
  }

  // Exit code 0 always (informational); pass --strict to fail on issues.
  if (process.argv.includes("--strict") && (missingDims > 0 || missingAlt > 0)) {
    process.exit(1);
  }
}

main();
