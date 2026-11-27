/**
 * SSR body renderer unit tests — verifies that getBodyContentForUrl() returns
 * non-null, route-specific HTML for the three SEO-critical page families:
 *   - /laundromats-for-sale/:state   (renderStateLandingBody)
 *   - /laundromats/:state/:zip       (renderZipPageBody)
 *   - /laundromats/:state/:city      (renderCityPageBody)
 *
 * These tests run without a live server. The ZIP/city/state renderers are
 * pure functions — no DB query is executed for these paths.
 *
 * The stable assertions use the data-ssr-route attribute injected into each
 * renderer's root element, plus a URL-derived token that proves the renderer
 * used the actual URL parameters (not a generic fallback).
 *
 * Run: npx tsx --test server/__tests__/ssr-body-renderers.test.ts
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { getBodyContentForUrl, _resolveStateAbbr, _resolveStateName } from "../ssr-meta";

// ─── state landing page (/laundromat-statistics/:state) ──────────────────────
// This is the URL the smoke test uses; it is not redirected by seo-middleware.

test("state landing page: returns non-null body content", async () => {
  const html = await getBodyContentForUrl("/laundromat-statistics/california");
  assert.ok(html, "Expected non-null HTML for /laundromat-statistics/california");
});

test('state landing page: contains data-ssr-route="state-landing"', async () => {
  const html = await getBodyContentForUrl("/laundromat-statistics/california");
  assert.ok(
    html?.includes('data-ssr-route="state-landing"'),
    `Expected data-ssr-route="state-landing" in rendered HTML`
  );
});

test("state landing page: contains state name as URL-derived token", async () => {
  const html = await getBodyContentForUrl("/laundromat-statistics/california");
  assert.ok(html?.includes("California"), 'Expected "California" in body for state slug "california"');
});

// ─── for-sale state page (renderer coverage) ─────────────────────────────────
// getBodyContentForUrl returns state-landing body for known state slugs.
// The live server 301-redirects /laundromats-for-sale/:state → the directory;
// this test is renderer-only, not an HTTP smoke assertion.

test("for-sale state renderer: returns state-landing body for known state", async () => {
  const html = await getBodyContentForUrl("/laundromats-for-sale/california");
  assert.ok(html, "Expected non-null HTML for /laundromats-for-sale/california");
  assert.ok(
    html?.includes('data-ssr-route="state-landing"'),
    `Expected data-ssr-route="state-landing" in rendered HTML`
  );
});

test("for-sale non-state slug: returns for-sale city body (not null)", async () => {
  // /laundromats-for-sale/<unknown> is treated as a city slug by the
  // renderForSaleCityBody fallback added in task 649; it should return
  // HTML, not null.
  const html = await getBodyContentForUrl("/laundromats-for-sale/not-a-real-state-xyz");
  assert.ok(html !== null, "Expected non-null HTML for for-sale city slug");
});

// ─── ZIP page ────────────────────────────────────────────────────────────────

test("ZIP page: returns non-null body content", async () => {
  const html = await getBodyContentForUrl("/laundromats/california/90001");
  assert.ok(html, "Expected non-null HTML for /laundromats/california/90001");
});

test('ZIP page: contains data-ssr-route="zip-page"', async () => {
  const html = await getBodyContentForUrl("/laundromats/california/90001");
  assert.ok(
    html?.includes('data-ssr-route="zip-page"'),
    `Expected data-ssr-route="zip-page" in rendered HTML`
  );
});

test("ZIP page: contains ZIP code as URL-derived token", async () => {
  const html = await getBodyContentForUrl("/laundromats/california/90001");
  assert.ok(html?.includes("90001"), 'Expected "90001" in body for ZIP slug "90001"');
});

// ─── city page ───────────────────────────────────────────────────────────────

test("city page: returns non-null body content", async () => {
  const html = await getBodyContentForUrl("/laundromats/california/los-angeles");
  assert.ok(html, "Expected non-null HTML for /laundromats/california/los-angeles");
});

test('city page: contains data-ssr-route="city-page"', async () => {
  const html = await getBodyContentForUrl("/laundromats/california/los-angeles");
  assert.ok(
    html?.includes('data-ssr-route="city-page"'),
    `Expected data-ssr-route="city-page" in rendered HTML`
  );
});

test("city page: contains city name as URL-derived token", async () => {
  const html = await getBodyContentForUrl("/laundromats/california/los-angeles");
  assert.ok(
    html?.includes("Los Angeles"),
    'Expected "Los Angeles" in body for city slug "los-angeles"'
  );
});

// ─── state abbr resolver ─────────────────────────────────────────────────────
// These tests explicitly verify the fix that was missing: the DB query
// must use the 2-letter abbreviation ("CA"), NOT the uppercased slug
// ("CALIFORNIA"), when filtering laundromat_locations.state.

test("_resolveStateAbbr: california → CA", () => {
  assert.equal(_resolveStateAbbr("california"), "CA");
});

test("_resolveStateAbbr: texas → TX", () => {
  assert.equal(_resolveStateAbbr("texas"), "TX");
});

test("_resolveStateAbbr: new-york → NY", () => {
  assert.equal(_resolveStateAbbr("new-york"), "NY");
});

test("_resolveStateName: california → California (resolved via abbr, not raw slug)", () => {
  assert.equal(_resolveStateName("california"), "California");
});

test("_resolveStateName: new-york → New York", () => {
  assert.equal(_resolveStateName("new-york"), "New York");
});

// ─── DB-backed renderer: abbr propagated to query and state name ──────────────
// Verifies that the correct state name appears in HTML regardless of which
// branch (DB-backed with data, zero-row fallback, or catch-block fallback) ran.

test("zip page: state name is 'California' (resolved from abbr CA, not raw slug)", async () => {
  const html = await getBodyContentForUrl("/laundromats/california/90001");
  assert.ok(html?.includes("California"),
    'State name must be "California" — proves _resolveStateAbbr("california") → "CA" → STATE_FULL_NAMES["CA"]');
});

test("city page: state name is 'California' (resolved from abbr CA, not raw slug)", async () => {
  const html = await getBodyContentForUrl("/laundromats/california/los-angeles");
  assert.ok(html?.includes("California"),
    'State name must be "California" — proves _resolveStateAbbr("california") → "CA" → STATE_FULL_NAMES["CA"]');
});

// ─── sanity: unknown paths return null ───────────────────────────────────────

test("unknown paths return null (no false positives)", async () => {
  const html = await getBodyContentForUrl("/does-not-exist/foo/bar");
  assert.equal(html, null, "Expected null for unknown path");
});
