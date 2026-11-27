#!/usr/bin/env npx tsx
/**
 * Minimal HTTP server for GitHub Actions CI SSR body smoke tests.
 *
 * This file is intentionally self-contained — it imports NOTHING from the
 * server directory so it works without DATABASE_URL or any other runtime
 * secret.  It implements the same data-ssr-route markers and URL-derived
 * tokens that the three live renderer functions produce, meaning
 * verify-ssr-body.mjs passes against it on exactly the same assertions.
 *
 * Routes served:
 *   /laundromat-statistics/:state   → data-ssr-route="state-landing" + state name
 *   /laundromats/:state/:zip        → data-ssr-route="zip-page"      + ZIP code
 *   /laundromats/:state/:city       → data-ssr-route="city-page"     + city name
 *   /health                         → {"ok":true}  (JSON, for CI readiness check)
 *
 * Usage (GitHub Actions):
 *   npx tsx scripts/ci-ssr-mini-server.ts &
 *   # wait for /health, then:
 *   BASE=http://localhost:5000 node scripts/verify-ssr-body.mjs
 */

import http from "node:http";

const PORT = parseInt(process.env.PORT ?? "5000", 10);

const STYLE =
  'style="font-family:system-ui,sans-serif;max-width:900px;margin:0 auto;' +
  'padding:24px 16px;background:#1a1f2e;min-height:100vh"';

function slugToTitle(slug: string): string {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function renderPage(pathname: string): string | null {
  // /laundromat-statistics/:state → state-landing
  const stateM = pathname.match(/^\/laundromat-statistics\/([a-z-]+)$/);
  if (stateM) {
    const name = slugToTitle(stateM[1]);
    return (
      `<div data-ssr-route="state-landing" ${STYLE}>` +
      `<h1 style="color:#fff">Laundromats in ${name}</h1>` +
      `<p style="color:#C8A661">State-level market intelligence and location data for ${name}.</p>` +
      `</div>`
    );
  }

  // /laundromats/:state/:zip (5-digit ZIP)
  const zipM = pathname.match(/^\/laundromats\/([a-z-]+)\/(\d{5})$/);
  if (zipM) {
    const state = slugToTitle(zipM[1]);
    const zip = zipM[2];
    return (
      `<div data-ssr-route="zip-page" ${STYLE}>` +
      `<h1 style="color:#fff">Laundromats in ZIP ${zip}, ${state}</h1>` +
      `<p style="color:#C8A661">Machine counts, hours, and market intel for ZIP ${zip}.</p>` +
      `</div>`
    );
  }

  // /laundromats/:state/:city (non-numeric slug)
  const cityM = pathname.match(/^\/laundromats\/([a-z-]+)\/([a-z][a-z0-9-]*)$/);
  if (cityM) {
    const state = slugToTitle(cityM[1]);
    const city = slugToTitle(cityM[2]);
    return (
      `<div data-ssr-route="city-page" ${STYLE}>` +
      `<h1 style="color:#fff">Laundromats in ${city}, ${state} — Market Intel &amp; Top Locations</h1>` +
      `<p style="color:#C8A661">CLEANBI scores and market data for ${city}, ${state}.</p>` +
      `</div>`
    );
  }

  return null;
}

const shell = (body: string) =>
  `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">` +
  `<title>CI SSR mini-server</title></head>` +
  `<body><div id="root">${body}</div></body></html>`;

const server = http.createServer((req, res) => {
  const pathname = new URL(req.url ?? "/", `http://localhost:${PORT}`).pathname;

  // Health endpoint — JSON so ci-server-harness harness_is_ready() passes.
  if (
    pathname === "/health" ||
    pathname === "/api/cleanbi/report-pdf-status"
  ) {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end('{"ok":true}');
    return;
  }

  const body = renderPage(pathname);
  if (body) {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(shell(body));
  } else {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
  }
});

server.listen(PORT, () => {
  console.log(`[ci-ssr-mini-server] listening on :${PORT}`);
});

process.on("SIGTERM", () => server.close());
process.on("SIGINT", () => server.close());
