/**
 * REGRESSION GUARD — Task: "Confirm /login, /auth, and /signin still redirect
 * to /sign-in after the legacy pages were removed."
 *
 * The three orphaned auth page files (login.tsx, auth.tsx, unified-auth.tsx)
 * were deleted. Their routes must still redirect to Clerk's canonical /sign-in
 * at both layers:
 *
 *   1. SERVER layer  — CANONICAL_REDIRECTS in seo-middleware.ts emits a 301
 *      before the SPA shell is served, so crawlers and direct HTTP clients get
 *      a real 3xx (not a JS redirect).
 *
 *   2. ROUTER layer  — wouter <Redirect> entries in App.tsx act as a
 *      belt-and-suspenders guard in case the server layer is ever bypassed
 *      (e.g. a CDN serving the SPA shell directly, or a future refactor that
 *      removes the server-side entry by accident).
 *
 * Run: npx tsx --test server/__tests__/legacy-auth-redirects.test.ts
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SEO_MIDDLEWARE_PATH = resolve(process.cwd(), "server/seo-middleware.ts");
const APP_TSX_PATH = resolve(process.cwd(), "client/src/App.tsx");

const seoMiddleware = readFileSync(SEO_MIDDLEWARE_PATH, "utf-8");
const appTsx = readFileSync(APP_TSX_PATH, "utf-8");

// ─── Helper: extract CANONICAL_REDIRECTS object literal from seo-middleware ──

/**
 * Returns the string value a key maps to inside CANONICAL_REDIRECTS.
 * Matches lines of the form: "/key": "/value",
 */
function getCanonicalTarget(source: string, fromPath: string): string | null {
  // Escape the path for use in a regex
  const escaped = fromPath.replace(/\//g, "\\/");
  const match = source.match(new RegExp(`"${escaped}"\\s*:\\s*"([^"]+)"`));
  return match ? match[1] : null;
}

// ─── Helper: check App.tsx wouter router for a <Redirect> entry ──────────────

/**
 * Returns true if App.tsx contains a wouter Route+Redirect pair for fromPath
 * pointing to toPath.
 */
function hasWouterRedirect(source: string, fromPath: string, toPath: string): boolean {
  // Two accepted forms (whitespace-flexible):
  //   1. <Route path="/login"><Redirect to="/sign-in" /></Route>
  //   2. <Route path="/login"><Redirect to={withSearch("/sign-in")} /></Route>
  //
  // Form 2 is preferred: it carries the query string across the hop so a
  // redirect_url attached to a legacy path survives instead of being dropped,
  // which would strand the user on the homepage after signing in. Both are
  // accepted here because this test only guards the destination; the
  // query-preservation guarantee is asserted separately below.
  const escaped = {
    from: fromPath.replace(/\//g, "\\/"),
    to: toPath.replace(/\//g, "\\/"),
  };
  const re = new RegExp(
    `path="${escaped.from}"[^>]*>\\s*<Redirect\\s+to=(?:"${escaped.to}"|\\{withSearch\\("${escaped.to}"\\)\\})\\s*\\/>`
  );
  return re.test(source);
}

// ─── 1. Server-side redirects (CANONICAL_REDIRECTS in seo-middleware.ts) ──────

test('seo-middleware CANONICAL_REDIRECTS maps "/login" to "/sign-in"', () => {
  const target = getCanonicalTarget(seoMiddleware, "/login");
  assert.equal(
    target,
    "/sign-in",
    `Expected CANONICAL_REDIRECTS["/login"] === "/sign-in" but got: ${JSON.stringify(target)}\n` +
    `Add  "/login": "/sign-in",  to CANONICAL_REDIRECTS in server/seo-middleware.ts`
  );
});

test('seo-middleware CANONICAL_REDIRECTS maps "/auth" to "/sign-in"', () => {
  const target = getCanonicalTarget(seoMiddleware, "/auth");
  assert.equal(
    target,
    "/sign-in",
    `Expected CANONICAL_REDIRECTS["/auth"] === "/sign-in" but got: ${JSON.stringify(target)}\n` +
    `Add  "/auth": "/sign-in",  to CANONICAL_REDIRECTS in server/seo-middleware.ts`
  );
});

test('seo-middleware CANONICAL_REDIRECTS maps "/signin" to "/sign-in"', () => {
  const target = getCanonicalTarget(seoMiddleware, "/signin");
  assert.equal(
    target,
    "/sign-in",
    `Expected CANONICAL_REDIRECTS["/signin"] === "/sign-in" but got: ${JSON.stringify(target)}\n` +
    `Add  "/signin": "/sign-in",  to CANONICAL_REDIRECTS in server/seo-middleware.ts`
  );
});

// ─── 2. Belt-and-suspenders: wouter router-level redirects in App.tsx ─────────

test('App.tsx router has <Redirect to="/sign-in"> for path "/login"', () => {
  assert.ok(
    hasWouterRedirect(appTsx, "/login", "/sign-in"),
    `App.tsx is missing a wouter <Route path="/login"><Redirect to="/sign-in" /></Route>.\n` +
    `This belt-and-suspenders guard keeps the SPA redirect intact even if the server layer changes.`
  );
});

test('App.tsx router has <Redirect to="/sign-in"> for path "/auth"', () => {
  assert.ok(
    hasWouterRedirect(appTsx, "/auth", "/sign-in"),
    `App.tsx is missing a wouter <Route path="/auth"><Redirect to="/sign-in" /></Route>.\n` +
    `This belt-and-suspenders guard keeps the SPA redirect intact even if the server layer changes.`
  );
});

test('App.tsx router has <Redirect to="/sign-in"> for path "/signin"', () => {
  assert.ok(
    hasWouterRedirect(appTsx, "/signin", "/sign-in"),
    `App.tsx is missing a wouter <Route path="/signin"><Redirect to="/sign-in" /></Route>.\n` +
    `This belt-and-suspenders guard keeps the SPA redirect intact even if the server layer changes.`
  );
});

// ─── 2b. Legacy hops must preserve the query string ──────────────────────────
//
// A legacy path can carry a redirect_url (e.g.
// /login?redirect_url=%2Fcleanbi-explorer%3Faddress%3D...). If the hop to
// /sign-in drops the query, Clerk has no redirect_url to honour and falls back
// to "/", silently stranding the user on the homepage instead of returning them
// to the page — and the analysis — they started from.

test("App.tsx defines a withSearch helper that appends the current query string", () => {
  assert.ok(
    /function\s+withSearch\s*\(/.test(appTsx),
    "App.tsx must define a withSearch() helper used by the legacy auth redirects.\n" +
      "Without it the query string is dropped on the /login -> /sign-in hop and any\n" +
      "redirect_url is lost."
  );
  assert.ok(
    /window\.location\.search/.test(appTsx),
    "withSearch() must read window.location.search to carry the query across the hop."
  );
});

for (const legacyPath of ["/login", "/auth", "/signin", "/signup"]) {
  test(`legacy path "${legacyPath}" preserves the query string via withSearch`, () => {
    const escaped = legacyPath.replace(/\//g, "\\/");
    const re = new RegExp(
      `path="${escaped}"[^>]*>\\s*<Redirect\\s+to=\\{withSearch\\(`
    );
    assert.ok(
      re.test(appTsx),
      `<Route path="${legacyPath}"> must redirect via withSearch(...) so a\n` +
        `redirect_url query param survives the hop to the canonical Clerk route.\n` +
        `Expected:  <Route path="${legacyPath}"><Redirect to={withSearch("/sign-in")} /></Route>`
    );
  });
}

// ─── 3. /unified-auth must not chain through /login ───────────────────────────
//
// Before this task, /unified-auth → /login → /sign-in was a two-hop chain.
// It is now corrected to go directly to /sign-in so redirected clients only
// see one hop. Guard against reintroducing the chain.

test('seo-middleware CANONICAL_REDIRECTS maps "/unified-auth" directly to "/sign-in" (no chain via /login)', () => {
  const target = getCanonicalTarget(seoMiddleware, "/unified-auth");
  assert.equal(
    target,
    "/sign-in",
    `Expected CANONICAL_REDIRECTS["/unified-auth"] === "/sign-in" but got: ${JSON.stringify(target)}\n` +
    `"/unified-auth" must point directly to "/sign-in", not chain via "/login".`
  );
});
