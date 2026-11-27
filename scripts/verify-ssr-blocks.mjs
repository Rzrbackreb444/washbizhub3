#!/usr/bin/env node
/**
 * Verify that ZIP, city, and for-sale-city laundromat pages return non-empty
 * SSR body blocks (i.e. getBodyContentForUrl() rendered HTML that replaced
 * <!--SSR_BODY_CONTENT--> in the page shell).
 *
 * Uses ci-fetch.mjs to handle the Clerk dev-handshake redirect loop.
 *
 * Usage (via ci-with-server.sh):
 *   bash scripts/ci-with-server.sh node scripts/verify-ssr-blocks.mjs
 */

import { fetchHtml } from "./lib/ci-fetch.mjs";

const BASE_URL = process.env.BASE_URL || "http://localhost:5000";

const checks = [
  // ── ZIP page (/laundromats/:state/:zip) ──────────────────────────────────
  // 90001 is one of the most laundromat-dense ZIPs in the US (Los Angeles, CA).
  {
    label: "ZIP page /laundromats/ca/90001 — Market Snapshot section",
    path: "/laundromats/ca/90001",
    marker: "Market Snapshot",
  },
  {
    label: "ZIP page /laundromats/ca/90001 — FAQ schema markup",
    path: "/laundromats/ca/90001",
    marker: "schema.org/FAQPage",
  },
  {
    label: "ZIP page /laundromats/ca/90001 — H1 contains ZIP number",
    path: "/laundromats/ca/90001",
    marker: "90001",
  },
  // ── City page (/laundromats/:state/:city) ─────────────────────────────────
  {
    label: "City page /laundromats/ca/los-angeles — Market Intel heading",
    path: "/laundromats/ca/los-angeles",
    marker: "Market Intel",
  },
  {
    label: "City page /laundromats/ca/los-angeles — FAQ schema markup",
    path: "/laundromats/ca/los-angeles",
    marker: "schema.org/FAQPage",
  },
  {
    label: "City page /laundromats/ca/los-angeles — Top Locations section",
    path: "/laundromats/ca/los-angeles",
    marker: "Top Locations",
  },
  // ── For-sale city page (/laundromats-for-sale/:city-slug) ─────────────────
  // "los-angeles" is not a state slug → renderForSaleCityBody() fires.
  {
    label: "For-sale city /laundromats-for-sale/los-angeles — Deal Velocity heading",
    path: "/laundromats-for-sale/los-angeles",
    marker: "Deal Velocity",
  },
  {
    label: "For-sale city /laundromats-for-sale/los-angeles — FAQ schema markup",
    path: "/laundromats-for-sale/los-angeles",
    marker: "schema.org/FAQPage",
  },
];

let pass = 0;
let fail = 0;

for (const { label, path, marker } of checks) {
  const url = `${BASE_URL}${path}`;
  try {
    const res = await fetchHtml(url);
    const body = await res.text();
    if (body.includes(marker)) {
      console.log(`[PASS] ${label}`);
      pass++;
    } else {
      console.log(`[FAIL] ${label}`);
      console.log(`       URL    : ${url}`);
      console.log(`       Marker : ${marker}`);
      console.log(`       Body preview (first 500 chars):`);
      console.log(body.slice(0, 500));
      fail++;
    }
  } catch (err) {
    console.log(`[FAIL] ${label} — fetch error: ${err.message}`);
    console.log(`       URL: ${url}`);
    fail++;
  }
}

console.log(`\nResults: ${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);
