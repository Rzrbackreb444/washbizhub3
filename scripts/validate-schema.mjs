#!/usr/bin/env node
/**
 * JSON-LD validator — fetches a representative sample of WashBizHub URLs,
 * extracts every <script type="application/ld+json"> block, parses it, and
 * confirms it has @context and @type (or @graph with valid items).
 *
 * Usage:
 *   node scripts/validate-schema.mjs              # default 15 URLs against http://localhost:5000
 *   BASE=https://washbizhub.com node scripts/validate-schema.mjs
 */

const BASE = process.env.BASE || "http://localhost:5000";
import { fetchHtml, awaitServer } from "./lib/ci-fetch.mjs";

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
  "/equipment",
  "/aadvantage-equipment",
  "/cleanbi-explorer/pricing",
];

function extractJsonLdBlocks(html) {
  const blocks = [];
  const re = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) blocks.push(m[1].trim());
  return blocks;
}

// Required-field expectations by schema.org @type. Conservative — only
// fields Google's rich-result tests actually flag. Strings can be string or
// reference object ({"@id": "..."}). Reference is acceptable when the node
// is composed in an @graph bundle.
const TYPE_REQUIRED_FIELDS = {
  Article: ["headline", "author", "datePublished"],
  NewsArticle: ["headline", "author", "datePublished"],
  BlogPosting: ["headline", "author", "datePublished"],
  Product: ["name", "image"],
  Person: ["name"],
  Organization: ["name"],
  WebSite: ["name", "url"],
  WebPage: ["name"],
  BreadcrumbList: ["itemListElement"],
  FAQPage: ["mainEntity"],
  HowTo: ["name", "step"],
  SoftwareApplication: ["name", "applicationCategory"],
  LocalBusiness: ["name"],
  RealEstateListing: ["name"],
  Service: ["name"],
  VideoObject: ["name", "description", "thumbnailUrl", "uploadDate"],
};

// Track per-type counts and failures so the summary shows what was emitted.
// Re-initialised at the start of each runChecks() call so batch retries don't
// accumulate stale counts from earlier attempts.
let typeStats = {};

function noteType(type, ok, reason) {
  const t = Array.isArray(type) ? type[0] : type;
  if (!t) return;
  const e = (typeStats[t] = typeStats[t] || { total: 0, ok: 0, failures: [] });
  e.total++;
  if (ok) e.ok++;
  else e.failures.push(reason);
}

function hasField(node, field) {
  const v = node[field];
  if (v === undefined || v === null) return false;
  if (Array.isArray(v) && v.length === 0) return false;
  if (typeof v === "string" && v.trim() === "") return false;
  return true;
}

function validateNode(node) {
  if (!node || typeof node !== "object") return { ok: false, reason: "Not an object" };
  const type = node["@type"];
  if (!type) return { ok: false, reason: "Missing @type" };
  const types = Array.isArray(type) ? type : [type];
  for (const t of types) {
    const required = TYPE_REQUIRED_FIELDS[t];
    if (!required) continue;
    for (const f of required) {
      if (!hasField(node, f)) {
        const reason = `${t} missing required field "${f}"`;
        noteType(t, false, reason);
        return { ok: false, reason };
      }
    }
    noteType(t, true);
  }
  // Lint: AggregateRating must have ratingValue + reviewCount (or ratingCount)
  if (node.aggregateRating && typeof node.aggregateRating === "object") {
    const ar = node.aggregateRating;
    if (!ar.ratingValue || (!ar.reviewCount && !ar.ratingCount)) {
      const reason = `AggregateRating on ${types[0]} missing ratingValue or review/ratingCount`;
      noteType("AggregateRating", false, reason);
      return { ok: false, reason };
    }
    noteType("AggregateRating", true);
  }
  return { ok: true };
}

function validateBlock(raw) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    return { ok: false, reason: `Invalid JSON: ${err.message}` };
  }

  const items = Array.isArray(parsed) ? parsed : [parsed];
  for (const item of items) {
    if (!item || typeof item !== "object") return { ok: false, reason: "Not an object" };
    if (!item["@context"]) return { ok: false, reason: "Missing @context" };

    if (item["@graph"] && Array.isArray(item["@graph"])) {
      for (const g of item["@graph"]) {
        if (!g["@type"]) return { ok: false, reason: "@graph item missing @type" };
        const r = validateNode(g);
        if (!r.ok) return r;
      }
      continue;
    }
    if (!item["@type"]) return { ok: false, reason: "Missing @type" };
    const r = validateNode(item);
    if (!r.ok) return r;
  }
  return { ok: true, count: items.length };
}

async function runChecks() {
  typeStats = {}; // reset per-run so retries don't accumulate stale counts
  let totalUrls = 0;
  let urlsWithSchema = 0;
  let totalBlocks = 0;
  let validBlocks = 0;
  const failures = [];
  let allConnFailed = true;

  for (const path of URLS) {
    totalUrls++;
    const url = `${BASE}${path}`;
    let html;
    try {
      const r = await fetchHtml(url);
      allConnFailed = false; // got an HTTP response — server is up
      if (!r.ok) {
        failures.push({ url, reason: `HTTP ${r.status}` });
        continue;
      }
      html = await r.text();
    } catch (err) {
      const isConn = err.message?.includes("fetch failed") || err.cause?.code === "ECONNREFUSED";
      if (!isConn) allConnFailed = false;
      failures.push({ url, reason: `Fetch error: ${err.message}` });
      continue;
    }

    const blocks = extractJsonLdBlocks(html);
    if (blocks.length === 0) {
      failures.push({ url, reason: "No JSON-LD found" });
      continue;
    }
    urlsWithSchema++;
    let allOk = true;
    for (const b of blocks) {
      totalBlocks++;
      const v = validateBlock(b);
      if (v.ok) {
        validBlocks++;
      } else {
        allOk = false;
        failures.push({ url, reason: v.reason, snippet: b.substring(0, 120) });
      }
    }
    const status = allOk ? "OK" : "FAIL";
    console.log(`[${status}] ${path} — ${blocks.length} block(s)`);
  }

  console.log("\n=== Summary ===");
  console.log(`URLs checked:        ${totalUrls}`);
  console.log(`URLs with JSON-LD:   ${urlsWithSchema}`);
  console.log(`Blocks total:        ${totalBlocks}`);
  console.log(`Blocks valid:        ${validBlocks}`);
  console.log(`Failures:            ${failures.length}`);

  console.log("\n=== Per-Type Coverage ===");
  const typeNames = Object.keys(typeStats).sort();
  for (const t of typeNames) {
    const s = typeStats[t];
    const tag = s.failures.length === 0 ? "OK  " : "WARN";
    console.log(`  [${tag}] ${t.padEnd(22)} ${s.ok}/${s.total} valid`);
  }

  console.log("\n--- Failure detail ---");
  for (const f of failures) {
    console.log(`  ${f.url}  →  ${f.reason}`);
    if (f.snippet) console.log(`    snippet: ${f.snippet}…`);
  }
  return { failures, allConnFailed };
}

async function main() {
  // Wait for the server to be stable before starting URL checks.  On Replit,
  // concurrent task agents editing server code cause hot-reloads (15-30 s
  // windows where the port is unavailable).  Polling here means we start
  // checks only once the server is actually responding, rather than relying
  // on a fixed sleep that may be too short.
  // Probe "/about-us" (an SSR page) rather than "/" — the homepage short-circuits
  // to a 2-byte probe response that bypasses SSR, so "/" would appear "ready"
  // while all other HTML routes are still cold.
  console.log(`[schema] Waiting for server at ${BASE} to be ready...`);
  await awaitServer(BASE, 90_000, "/about-us");
  console.log(`[schema] Server responding — starting schema checks.`);

  // Batch-level retry: if ALL URLs fail with connection errors the server
  // restarted mid-run (hot-reload).  Wait and retry the whole batch.
  // Cap at 2 attempts with a 30 s re-wait to stay within the validation budget.
  const MAX_BATCH_ATTEMPTS = 2;
  for (let batch = 0; batch < MAX_BATCH_ATTEMPTS; batch++) {
    if (batch > 0) {
      console.log(`\n[schema] All URLs failed with connection errors — ` +
        `re-waiting for server (attempt ${batch + 1}/${MAX_BATCH_ATTEMPTS})...`);
      await awaitServer(BASE, 30_000);
    }

    const { failures, allConnFailed } = await runChecks();

    if (allConnFailed && failures.length > 0 && batch < MAX_BATCH_ATTEMPTS - 1) continue;

    if (failures.length > 0) process.exit(1);
    process.exit(0);
  }

  console.error(`[schema] Server never stabilized after ${MAX_BATCH_ATTEMPTS} attempts.`);
  process.exit(1);
}

main();
