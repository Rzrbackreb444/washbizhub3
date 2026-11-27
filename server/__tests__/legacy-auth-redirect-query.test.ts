/**
 * Behavioral tests for query preservation on legacy auth redirects.
 *
 * Why these exist separately from legacy-auth-redirects.test.ts: that file
 * asserts against source text, which cannot see this bug. The canonical 301 in
 * canonicalRedirectMiddleware fires BEFORE the SPA boots, so a direct hit on
 * /login?redirect_url=... (stale link, old email, bookmark) never reaches the
 * router-level guard in App.tsx. The server used to drop the query outright,
 * so the buyer signed in and landed on the homepage instead of the tool they
 * came from — while the source-level test happily passed.
 *
 * These drive the real middleware with mock req/res objects.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { canonicalRedirectMiddleware } from "../seo-middleware";

interface RedirectCall {
  status: number;
  location: string;
}

/** Run the middleware against a path+query and capture the redirect it issues. */
function runMiddleware(
  path: string,
  query: Record<string, unknown> = {},
): RedirectCall | null {
  let captured: RedirectCall | null = null;
  const req = { path, query } as any;
  const res = {
    redirect(status: number | string, location?: string) {
      if (typeof status === "number") {
        captured = { status, location: location as string };
      } else {
        captured = { status: 302, location: status };
      }
      return res;
    },
    setHeader() {
      return res;
    },
  } as any;
  canonicalRedirectMiddleware(req, res, () => {});
  return captured;
}

// ─── Query preservation ──────────────────────────────────────────────────────

for (const legacyPath of ["/login", "/auth", "/signin"]) {
  test(`${legacyPath}?redirect_url=... preserves the return destination`, () => {
    const result = runMiddleware(legacyPath, {
      redirect_url: "/cleanbi-explorer",
    });
    assert.ok(result, `${legacyPath} should redirect`);
    assert.match(
      result!.location,
      /^\/sign-in\?redirect_url=/,
      `${legacyPath} must forward redirect_url to /sign-in.\n` +
        `Got: ${result!.location}\n` +
        "Dropping it strands the user on the homepage after sign-in.",
    );
    assert.equal(
      decodeURIComponent(result!.location.split("redirect_url=")[1]),
      "/cleanbi-explorer",
    );
  });
}

test("/login?redirect=... (legacy param name) is still translated", () => {
  const result = runMiddleware("/login", { redirect: "/parts-inventory" });
  assert.ok(result);
  assert.equal(
    decodeURIComponent(result!.location.split("redirect_url=")[1]),
    "/parts-inventory",
  );
});

test("/signup?redirect_url=... forwards to /sign-up, not /sign-in", () => {
  // Non-vacuous on purpose: an earlier version of this test only asserted the
  // target *if* a redirect came back, so it passed while /signup was missing
  // from CANONICAL_REDIRECTS entirely and never reached the middleware.
  const result = runMiddleware("/signup", { redirect_url: "/pricing" });
  assert.ok(result, "/signup must be handled by canonicalRedirectMiddleware");
  assert.equal(result!.status, 302);
  assert.equal(result!.location, "/sign-up?redirect_url=%2Fpricing");
});

test("bare /signup keeps its permanent 301 to /sign-up", () => {
  const result = runMiddleware("/signup");
  assert.ok(result);
  assert.equal(result!.status, 301);
  assert.equal(result!.location, "/sign-up");
});

test("a parameterized auth redirect uses 302, not a cacheable 301", () => {
  const result = runMiddleware("/login", { redirect_url: "/cleanbi-explorer" });
  assert.ok(result);
  assert.equal(
    result!.status,
    302,
    "Must be 302. A 301 lets a browser or CDN cache one visitor's redirect_url\n" +
      "and replay it for every subsequent visitor to the same legacy path.",
  );
});

test("a bare legacy path keeps its permanent 301 (SEO consolidation)", () => {
  const result = runMiddleware("/login");
  assert.ok(result);
  assert.equal(result!.status, 301);
  assert.equal(result!.location, "/sign-in");
});

// ─── Open-redirect protection ────────────────────────────────────────────────
//
// Forwarding an unvalidated redirect_url would let an attacker bounce victims
// off this domain to a phishing page, borrowing the site's credibility.

const HOSTILE_RETURNS = [
  "https://evil.example/steal",
  "http://evil.example",
  "//evil.example",
  "/\\evil.example",
  "//\\evil.example",
  "javascript:alert(1)",
  "data:text/html,<script>alert(1)</script>",
  " https://evil.example",
  // Encoded delimiters: these look like rooted internal paths to a validator
  // that inspects only the raw string, but decode to a protocol-relative
  // "//host" — i.e. a different origin.
  "/%2fevil.example",
  "/%2F%2Fevil.example",
  "/%5cevil.example",
  "/%252fevil.example",   // double-encoded
  "/%25252fevil.example", // triple-encoded
  // CR/LF, raw and encoded — header-injection shaped input.
  "/foo\r\nLocation: https://evil.example",
  "/foo%0d%0aLocation:%20https://evil.example",
  "/foo%00bar",
];

for (const hostile of HOSTILE_RETURNS) {
  test(`rejects hostile redirect_url: ${JSON.stringify(hostile)}`, () => {
    const result = runMiddleware("/login", { redirect_url: hostile });
    assert.ok(result, "should still redirect somewhere");
    assert.ok(
      !result!.location.includes("evil.example"),
      `Open redirect! /login?redirect_url=${hostile} produced ${result!.location}`,
    );
    assert.ok(
      !/javascript:|data:/i.test(result!.location),
      `Dangerous scheme forwarded: ${result!.location}`,
    );
    // Falls back to the plain canonical target.
    assert.equal(result!.location, "/sign-in");
  });
}

test("a non-string redirect_url (duplicated param) is rejected", () => {
  const result = runMiddleware("/login", {
    redirect_url: ["/a", "https://evil.example"],
  });
  assert.ok(result);
  assert.equal(result!.location, "/sign-in");
});
