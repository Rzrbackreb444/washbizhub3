#!/usr/bin/env node
/**
 * SSR body-content smoke test — verifies that server-rendered content is
 * present for SEO-critical page types before they ship to production.
 *
 * Checked page types (one representative URL each):
 *   1. state landing page  /laundromat-statistics/california
 *   2. ZIP page            /laundromats/california/90001
 *   3. city page           /laundromats/california/los-angeles
 *
 * Per-page assertions:
 *   (a) HTTP 200 — page is reachable.
 *   (b) data-ssr-route="<expected>" appears in the response — this attribute
 *       is injected only by the route-specific body renderer, so its presence
 *       proves that getBodyContentForUrl() ran the right renderer and that
 *       vite-wrapper injected the result into the root div (not the <main>
 *       fallback that fires when the renderer returns null).
 *   (c) A URL-derived token (ZIP code, city slug) is present in the response —
 *       proves the renderer used the right URL parameters, ruling out a
 *       canned generic fallback accidentally matching.
 *
 * Intentionally does NOT depend on human-readable content strings — the stable
 * markers are the data-ssr-route attribute value and the URL-parameter token.
 *
 * Usage:
 *   node scripts/verify-ssr-body.mjs
 *   BASE=http://localhost:5000 node scripts/verify-ssr-body.mjs
 */

const BASE = process.env.BASE || "http://localhost:5000";
import { fetchHtml, awaitServer } from "./lib/ci-fetch.mjs";

// ─── Test matrix ─────────────────────────────────────────────────────────────
// ssrRoute   — value of data-ssr-route that must appear in the response
// urlToken   — URL-derived string that the renderer must embed in its output
//              (ZIP code, city name from slug, state name). Proves the
//              renderer used the actual URL params, not a generic fallback.
const CASES = [
  {
    label: "state landing page",
    path: "/laundromat-statistics/california",
    ssrRoute: "state-landing",
    urlToken: "California",          // state name injected by renderStateLandingBody
  },
  {
    label: "ZIP page",
    path: "/laundromats/california/90001",
    ssrRoute: "zip-page",
    urlToken: "90001",               // ZIP code injected by renderZipPageBody
  },
  {
    label: "city page",
    path: "/laundromats/california/los-angeles",
    ssrRoute: "city-page",
    urlToken: "Los Angeles",         // city name derived from slug by renderCityPageBody
  },
];

// ─── Per-case checker ────────────────────────────────────────────────────────

async function checkCase({ label, path, ssrRoute, urlToken }) {
  const url = `${BASE}${path}`;
  const failures = [];

  // Fetch — isolated try/catch so one bad page doesn't abort the matrix
  let res;
  try {
    res = await fetchHtml(url);
  } catch (err) {
    return [`[${label}] fetch error: ${err.message}`];
  }

  // (a) HTTP 200
  if (res.status !== 200) {
    failures.push(`[${label}] expected HTTP 200, got ${res.status}`);
    return failures;
  }

  let html;
  try {
    html = await res.text();
  } catch (err) {
    return [`[${label}] body read error: ${err.message}`];
  }

  // (b) data-ssr-route attribute — proves the right renderer ran and was injected
  const routeAttr = `data-ssr-route="${ssrRoute}"`;
  if (!html.includes(routeAttr)) {
    failures.push(
      `[${label}] missing ${routeAttr} in response — ` +
        `getBodyContentForUrl() did not run the expected renderer for "${path}". ` +
        `vite-wrapper fell back to the empty <main> element. ` +
        `Check getBodyContentForUrl() in server/ssr-meta.ts.`
    );
  }

  // (c) URL-derived token — proves the renderer used the actual URL parameters
  if (!html.includes(urlToken)) {
    failures.push(
      `[${label}] URL token "${urlToken}" not found in response — ` +
        `renderer may have returned generic/fallback content for "${path}"`
    );
  }

  return failures;
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  // Wait for the server to be stable before probing SSR routes.  On Replit,
  // concurrent task-agent edits cause hot-reloads (15-30 s downtime windows)
  // that make the port temporarily unavailable.  Polling avoids false failures
  // from catching the server mid-restart.
  // Probe an actual SSR route (not "/") — the homepage short-circuits to a
  // 2-byte probe "ok" that bypasses SSR, so "/" would report "ready" while
  // DB-backed SSR routes are still cold.
  console.log(`[ssr-smoke] Waiting for server at ${BASE} to be ready...`);
  await awaitServer(BASE, 90_000, "/laundromat-statistics/california");
  console.log(`[ssr-smoke] Server responding — starting SSR checks.`);

  // Batch-level retry: if ALL cases fail with connection errors the server
  // has restarted mid-run (hot-reload).  Wait and try the entire batch again.
  // Cap at 2 attempts with a 30 s re-wait to stay within the validation budget.
  const MAX_BATCH_ATTEMPTS = 2;
  for (let batch = 0; batch < MAX_BATCH_ATTEMPTS; batch++) {
    if (batch > 0) {
      console.log(`\n[ssr-smoke] All cases failed with connection errors — ` +
        `re-waiting for server (attempt ${batch + 1}/${MAX_BATCH_ATTEMPTS})...`);
      await awaitServer(BASE, 30_000);
    }

    console.log(`\nSSR body smoke test — ${BASE}\n${"─".repeat(60)}`);

    let totalFails = 0;
    let allConnFailed = true;
    for (const c of CASES) {
      process.stdout.write(`  checking ${c.label} (${c.path}) … `);
      const fails = await checkCase(c);
      if (fails.length === 0) {
        console.log("OK");
        allConnFailed = false;
      } else {
        const isConnFail = fails.some((f) => f.includes("fetch failed") || f.includes("ECONNREFUSED"));
        if (!isConnFail) allConnFailed = false;
        console.log("FAIL");
        for (const f of fails) console.error(`    ✗ ${f}`);
        totalFails += fails.length;
      }
    }

    console.log(`\n${"─".repeat(60)}`);

    // If all failures were connection errors and we have retries left, try again.
    if (allConnFailed && totalFails > 0 && batch < MAX_BATCH_ATTEMPTS - 1) continue;

    if (totalFails > 0) {
      console.error(
        `\n✗ ${totalFails} failure(s). SSR body content is missing on one or more ` +
          `SEO-critical page types — Google will crawl an empty shell.\n`
      );
      process.exit(1);
    }
    console.log(`\n✓ All SSR body checks passed.\n`);
    return;
  }

  // Exhausted all retries with all-connection failures
  console.error(`\n✗ Server never stabilized after ${MAX_BATCH_ATTEMPTS} attempts.\n`);
  process.exit(1);
}

main().catch((err) => {
  console.error("Unexpected error:", err);
  process.exit(1);
});
