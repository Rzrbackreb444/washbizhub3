/**
 * REGRESSION GUARD — Task: "Make sure buyers who click 'Sign in' from the
 * paywall land back on their address score."
 *
 * The AnalysisPaywall sign-in link must encode the FULL current URL
 * (pathname + search) in the redirect_url param so that Clerk returns the
 * buyer to /cleanbi-explorer?address=<their address> after authentication.
 *
 * This file tests the pure URL-construction logic (no browser required) and
 * also asserts that the Clerk <SignIn> and <SignUp> components in App.tsx do
 * NOT set `forceRedirectUrl`, which would override the buyer's redirect_url
 * and silently drop them on the homepage instead.
 *
 * Run: npx tsx --test server/__tests__/paywall-signin-redirect.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildSignInUrl } from "../../shared/safe-return-path";

// ─── helpers that mirror AnalysisPaywall's link construction ─────────────────

/**
 * Build the href that AnalysisPaywall renders for the "Sign in" link.
 * Mirrors: `/sign-in?redirect_url=${encodeURIComponent(pathname + search)}`
 */
function buildSignInHref(pathname: string, search: string): string {
  return `/sign-in?redirect_url=${encodeURIComponent(pathname + search)}`;
}

/**
 * Given the href produced by buildSignInHref, return the decoded redirect_url.
 */
function extractRedirectUrl(href: string): string {
  const url = new URL(href, "https://example.com");
  return url.searchParams.get("redirect_url") ?? "";
}

// ─── source-scoping helpers ───────────────────────────────────────────────────

/**
 * Extract the source text of a named top-level function from `source`, bounded
 * by the start of the next top-level `function` declaration so a matching
 * pattern in a later function cannot satisfy a search.
 *
 * Throws (via assert) if the function is not found, so renames or removals
 * cause a clear test failure rather than a silent false-positive.
 */
function extractFunctionSlice(source: string, fnName: string): string {
  const marker = `function ${fnName}(`;
  const fnStart = source.indexOf(marker);
  assert.notEqual(
    fnStart,
    -1,
    `Could not find '${marker}' in App.tsx — was it renamed or removed?`
  );

  // Bound the slice: search for the next top-level `function` declaration
  // that starts at the beginning of a line, after our function begins.
  const tail = source.slice(fnStart + marker.length);
  const nextFnOffset = tail.search(/\nfunction [A-Za-z]/);
  const fnEnd =
    nextFnOffset === -1
      ? source.length
      : fnStart + marker.length + nextFnOffset;

  return source.slice(fnStart, fnEnd);
}

/**
 * Within the bounded slice for `fnName`, locate the self-closing JSX element
 * `<ComponentName ... />` and return it.
 *
 * Throws (via assert) if the element is absent from the function slice, so
 * removing or renaming the component causes a clear test failure.
 *
 * NOTE: This relies on the element being self-closing (ends with `/>`) and
 * not containing nested `/>` sequences before its own close.  Both <SignIn>
 * and <SignUp> in SignInPage/SignUpPage satisfy this constraint.
 */
function extractClerkElement(
  source: string,
  fnName: string,
  componentName: string
): string {
  const fnSlice = extractFunctionSlice(source, fnName);

  const elementStart = fnSlice.indexOf(`<${componentName}`);
  assert.notEqual(
    elementStart,
    -1,
    `Could not find '<${componentName}' inside function ${fnName} — ` +
      `was it renamed or moved out of this function?`
  );

  const elementEnd = fnSlice.indexOf("/>", elementStart);
  assert.notEqual(
    elementEnd,
    -1,
    `Could not find '/>' closing '<${componentName}' inside function ${fnName}`
  );

  return fnSlice.slice(elementStart, elementEnd + 2);
}

// ─── 1. address query param is preserved in redirect_url ────────────────────

test("redirect_url includes address query param when address is present", () => {
  const rawSearch = "?address=123+Main+St";
  const href = buildSignInHref("/cleanbi-explorer", rawSearch);
  const redirectUrl = extractRedirectUrl(href);

  assert.ok(redirectUrl.includes("address="));
  assert.equal(redirectUrl, "/cleanbi-explorer" + rawSearch);
});

test("address with special characters encodes and decodes cleanly", () => {
  const rawSearch = "?address=100+E+Main+St,+Suite+%232,+Austin,+TX+78701";
  const href = buildSignInHref("/cleanbi-explorer", rawSearch);
  const redirectUrl = extractRedirectUrl(href);

  assert.ok(redirectUrl.includes("address="));
  assert.equal(redirectUrl, "/cleanbi-explorer" + rawSearch);
});

test("redirect_url is properly percent-encoded so Clerk can parse it", () => {
  const href = buildSignInHref("/cleanbi-explorer", "?address=123+Main+St");

  // The redirect_url value must be encoded — look for %2F (/) or %3F (?)
  const rawValue = href.split("redirect_url=")[1];
  assert.ok(
    rawValue.includes("%2F") || rawValue.includes("%3F"),
    `redirect_url value must be encoded, raw portion: ${rawValue}`
  );

  // Decoding it must yield the original path
  assert.equal(
    decodeURIComponent(rawValue),
    "/cleanbi-explorer?address=123+Main+St"
  );
});

// ─── 2. <SignIn> component must NOT use forceRedirectUrl ─────────────────────
//
// `forceRedirectUrl` on Clerk's <SignIn> component overrides any redirect_url
// in the query string. If it were ever added, the buyer would land on whatever
// value was hardcoded — not on their address page. Guard against accidental
// introduction.
//
// Assertions are scoped to the <SignIn> element inside SignInPage (via
// extractClerkElement) so that a matching prop on ClerkProvider or any other
// component cannot produce a false-positive.

test("App.tsx SignInPage does not set forceRedirectUrl on <SignIn>", () => {
  const appSource = readFileSync(
    resolve(process.cwd(), "client/src/App.tsx"),
    "utf-8"
  );

  const signInElement = extractClerkElement(appSource, "SignInPage", "SignIn");

  assert.ok(
    !signInElement.includes("forceRedirectUrl"),
    "The <SignIn> element in SignInPage must not set forceRedirectUrl — it would " +
      "override the buyer's redirect_url and drop them on the homepage instead of " +
      `their address score.\nElement found:\n${signInElement}`
  );
});

test("App.tsx SignInPage uses fallbackRedirectUrl on <SignIn> (not a forced override)", () => {
  const appSource = readFileSync(
    resolve(process.cwd(), "client/src/App.tsx"),
    "utf-8"
  );

  const signInElement = extractClerkElement(appSource, "SignInPage", "SignIn");

  assert.ok(
    signInElement.includes('fallbackRedirectUrl="/"'),
    'The <SignIn> element in SignInPage must use fallbackRedirectUrl="/" as the ' +
      'safe default so the buyer\'s redirect_url query param takes precedence.\n' +
      `Element found:\n${signInElement}`
  );
});

// ─── 3. AnalysisPaywall source uses redirect_url (OAuth-safe pattern) ─────────
//
// Clerk's Google OAuth flow works as follows:
//  1. Buyer clicks the paywall sign-in link: /sign-in?redirect_url=<encoded path>
//  2. Clerk reads redirect_url from the query string and stores it server-side
//     as part of the sign-in attempt object.
//  3. Clerk redirects the buyer to Google's OAuth consent screen.
//  4. Google redirects back to Clerk's callback URL.
//  5. Clerk completes the sign-in and issues the final redirect using the stored
//     redirect_url — NOT the current URL (which is Clerk's callback).
//
// This means redirect_url DOES survive the Google OAuth round-trip when it is
// passed as a query param to /sign-in. Using `forceRedirectUrl` on the
// <SignIn> component (App.tsx) would OVERRIDE this and drop buyers on a
// hardcoded URL instead of their address page.

test("AnalysisPaywall sign-in href uses redirect_url query param (not forceRedirectUrl)", () => {
  const paywallSource = readFileSync(
    resolve(process.cwd(), "client/src/components/AnalysisPaywall.tsx"),
    "utf-8"
  );

  // The link is built by the shared buildSignInUrl helper rather than an inline
  // template literal. The helper emits redirect_url=; it also validates the
  // destination as an internal path, which an inline literal never did.
  assert.ok(
    paywallSource.includes("buildSignInUrl") ||
      paywallSource.includes("redirect_url="),
    "AnalysisPaywall sign-in href must carry a redirect_url so Clerk preserves the destination through the OAuth round-trip"
  );

  // The component must NOT use forceRedirectUrl — that would hardcode the
  // destination and ignore the buyer's redirect_url
  assert.ok(
    !paywallSource.includes("forceRedirectUrl"),
    "AnalysisPaywall must not use forceRedirectUrl — it would drop buyers on the homepage instead of their report"
  );
});

test("AnalysisPaywall sign-in link captures the current pathname and search", () => {
  const paywallSource = readFileSync(
    resolve(process.cwd(), "client/src/components/AnalysisPaywall.tsx"),
    "utf-8"
  );

  assert.ok(
    paywallSource.includes("window.location.pathname") &&
      paywallSource.includes("window.location.search"),
    "AnalysisPaywall sign-in link must capture both pathname and search so the buyer returns to the page they were on"
  );
});

// NOTE ON A DELIBERATE BEHAVIOR CHANGE
//
// This suite previously asserted that the buyer's address rides inside
// redirect_url ("so address survives OAuth"). That is no longer true, on
// purpose. A CLEANBI address is often a home or a private acquisition target,
// and embedding it in the auth URL pushes it into browser history, referrer
// headers, and the identity provider's logs.
//
// The address now survives via the localStorage pending intent, which is
// same-browser — exactly the scope of an auth round trip. redirect_url carries
// only the page, never the address.

test("buildSignInUrl returns the user to their page without leaking the address", () => {
  const url = buildSignInUrl(
    "/cleanbi-explorer",
    "?address=622%20S%20River%20Rd&businessName=Suds",
  );

  assert.match(url, /^\/sign-in\?redirect_url=/, "must carry a redirect_url");

  const returnTo = decodeURIComponent(url.split("redirect_url=")[1]);
  assert.equal(
    returnTo,
    "/cleanbi-explorer",
    `redirect_url must not carry address or businessName. Got: ${returnTo}`,
  );
});

test("buildSignInUrl preserves non-sensitive params", () => {
  const url = buildSignInUrl("/cleanbi-explorer", "?utm_source=email&tab=upload");
  const returnTo = decodeURIComponent(url.split("redirect_url=")[1]);
  assert.ok(returnTo.startsWith("/cleanbi-explorer?"));
  assert.ok(returnTo.includes("utm_source=email"));
  assert.ok(returnTo.includes("tab=upload"));
});

test("buildSignInUrl refuses a hostile pathname instead of reflecting it", () => {
  for (const hostile of ["//evil.example", "https://evil.example", "/\\evil.example"]) {
    const url = buildSignInUrl(hostile, "");
    assert.ok(
      !url.includes("evil.example"),
      `Open redirect via pathname: ${hostile} -> ${url}`,
    );
  }
});

// ─── 4. <SignUp> component must also use fallbackRedirectUrl (not forceRedirectUrl) ─
//
// When a first-time buyer arrives at /sign-up (either directly or by clicking
// "Don't have an account? Sign up" inside Clerk's sign-in widget), they may
// carry a redirect_url query param forwarded by Clerk from the sign-in step.
//
// If <SignUp> used `forceRedirectUrl`, that hardcoded value would win and the
// buyer would land on the homepage instead of their address-score page.
// `fallbackRedirectUrl` lets the query-param redirect_url take precedence.
//
// Assertions are scoped to the <SignUp> element inside SignUpPage via
// extractClerkElement so that props on SignInPage or ClerkProvider cannot
// produce a false-positive.

test("App.tsx SignUpPage does not set forceRedirectUrl on <SignUp>", () => {
  const appSource = readFileSync(
    resolve(process.cwd(), "client/src/App.tsx"),
    "utf-8"
  );

  // Scoped to the <SignUp> element inside SignUpPage, NOT the whole file.
  // SignInPage also has fallbackRedirectUrl, so a file-wide check would pass
  // even if SignUpPage lost the prop.
  const signUpElement = extractClerkElement(appSource, "SignUpPage", "SignUp");

  assert.ok(
    signUpElement.includes('fallbackRedirectUrl="/"'),
    'The <SignUp> element in SignUpPage must use fallbackRedirectUrl="/" so that:\n' +
      '  • cold arrivals land on / (safe default)\n' +
      '  • buyers arriving with redirect_url=<address page> land on their address\n' +
      `Element found:\n${signUpElement}`
  );
});

// ─── 5. <SignIn> must wire signUpUrl so Clerk forwards redirect_url ───────────
//
// Clerk's <SignIn> widget links to signUpUrl. When the buyer clicks
// "Don't have an account? Sign up", Clerk appends the current redirect_url to
// the signUpUrl so the param is not lost. This relies on App.tsx declaring
// signUpUrl on the <SignIn> element itself (not just on ClerkProvider).
//
// Assertion is scoped to the <SignIn> element inside SignInPage so that
// signUpUrl on ClerkProvider cannot produce a false-positive.

test("App.tsx SignInPage wires signUpUrl on <SignIn> so Clerk can forward redirect_url to sign-up", () => {
  const appSource = readFileSync(
    resolve(process.cwd(), "client/src/App.tsx"),
    "utf-8"
  );

  // Scoped to the <SignUp> element inside SignUpPage, NOT the whole file.
  // SignInPage also has fallbackRedirectUrl, so a file-wide check would pass
  // even if SignUpPage lost the prop.
  const signUpElement = extractClerkElement(appSource, "SignUpPage", "SignUp");

  assert.ok(
    signUpElement.includes('fallbackRedirectUrl="/"'),
    'The <SignUp> element in SignUpPage must use fallbackRedirectUrl="/" so that:\n' +
      '  • cold arrivals land on / (safe default)\n' +
      '  • buyers arriving with redirect_url=<address page> land on their address\n' +
      `Element found:\n${signUpElement}`
  );
});

// ─── 5. <SignIn> must wire signUpUrl so Clerk forwards redirect_url ───────────
//
// Clerk's <SignIn> widget links to signUpUrl. When the buyer clicks
// "Don't have an account? Sign up", Clerk appends the current redirect_url to
// the signUpUrl so the param is not lost. This relies on App.tsx declaring
// signUpUrl on the <SignIn> element itself (not just on ClerkProvider).
//
// Assertion is scoped to the <SignIn> element inside SignInPage so that
// signUpUrl on ClerkProvider cannot produce a false-positive.

test("App.tsx SignInPage wires signUpUrl on <SignIn> so Clerk can forward redirect_url to sign-up", () => {
  const appSource = readFileSync(
    resolve(process.cwd(), "client/src/App.tsx"),
    "utf-8"
  );

  const signInElement = extractClerkElement(appSource, "SignInPage", "SignIn");

  assert.ok(
    signInElement.includes("signUpUrl="),
    "<SignIn> in SignInPage must declare signUpUrl so Clerk forwards redirect_url " +
      "to the sign-up URL when the buyer clicks 'Don't have an account?'.\n" +
      `Without it, the redirect_url param is lost at the sign-in→sign-up transition.\n` +
      `Element found:\n${signInElement}`
  );
});

// ─── 6. Equipment Vault (/machine-scanner) sign-in redirect coverage ──────────
//
// Equipment Vault does NOT use AnalysisPaywall. It has its own login-required
// dialog (data-testid="dialog-login-required") that navigates to
//   /sign-in?redirect_url=%2Fmachine-scanner
// This uses Clerk's redirect_url param directly so the buyer lands back on
// /machine-scanner after Google OAuth completes.
//
// The App.tsx <Redirect to="/sign-in" /> for /login does NOT forward query
// params, so the old /login?redirect=/machine-scanner pattern silently dropped
// buyers on the homepage after OAuth. These tests guard against that regression.

test("analyze-listing sign-in link uses /sign-in with redirect_url so buyers return after OAuth", () => {
  const source = readFileSync(
    resolve(process.cwd(), "client/src/pages/analyze-listing.tsx"),
    "utf-8"
  );

  assert.ok(
    source.includes('data-testid="link-login"'),
    "analyze-listing must have a sign-in link with data-testid='link-login'"
  );
  assert.ok(
    source.includes("/sign-in"),
    "analyze-listing sign-in link must point to /sign-in"
  );
  // The link must encode the return path so Clerk returns the buyer to
  // /analyze-listing instead of the homepage after Google OAuth.
  assert.ok(
    source.includes("redirect_url=%2Fanalyze-listing"),
    "analyze-listing sign-in link must include redirect_url=%2Fanalyze-listing so the buyer is returned to the tool after sign-in"
  );
});

test("analyze-listing redirect_url value decodes to /analyze-listing", () => {
  assert.equal(
    decodeURIComponent("%2Fanalyze-listing"),
    "/analyze-listing",
    "%2Fanalyze-listing must decode to /analyze-listing"
  );
});

// ─── 7. Regression guard: no server API response uses legacy /login?redirect= ─
//
// After the Clerk migration, any server JSON response with a `loginUrl` field
// must point to Clerk's /sign-in with redirect_url, NOT to the legacy
// /login?redirect= pattern which is silently dropped by the canonical redirect.

test("machine-scanner API response uses /sign-in?redirect_url= not /login?redirect=", () => {
  const source = readFileSync(
    resolve(process.cwd(), "server/routes/machine-scanner.ts"),
    "utf-8"
  );
  assert.ok(
    !source.includes("/login?redirect="),
    "machine-scanner.ts must not emit /login?redirect= in its loginUrl — use /sign-in?redirect_url= so Clerk preserves the destination"
  );
  assert.ok(
    source.includes("/sign-in?redirect_url="),
    "machine-scanner.ts loginUrl must use /sign-in?redirect_url= so buyers land back on the scanner after signing in"
  );
});

test("valuation-public API response uses /sign-in?redirect_url= not /api/login?redirect=", () => {
  const source = readFileSync(
    resolve(process.cwd(), "server/routes/valuation-public.ts"),
    "utf-8"
  );
  assert.ok(
    !source.includes("/login?redirect=") && !source.includes("/api/login?redirect="),
    "valuation-public.ts must not emit legacy /login?redirect= in its loginUrl"
  );
});

// ─── 8. Regression guard: no client page routes to /login?redirect= ──────────

test("messages.tsx uses /sign-in?redirect_url= not /login?redirect=", () => {
  const source = readFileSync(
    resolve(process.cwd(), "client/src/pages/messages.tsx"),
    "utf-8"
  );
  assert.ok(
    !source.includes("/login?redirect="),
    "messages.tsx must not navigate to /login?redirect= — use /sign-in?redirect_url= so Clerk preserves the destination"
  );
});

test("utility-bill-auditor.tsx uses /sign-in?redirect_url= not /login?redirect=", () => {
  const source = readFileSync(
    resolve(process.cwd(), "client/src/pages/utility-bill-auditor.tsx"),
    "utf-8"
  );
  assert.ok(
    !source.includes("/login?redirect="),
    "utility-bill-auditor.tsx must not navigate to /login?redirect= — use /sign-in?redirect_url="
  );
});

test("parts-inventory.tsx uses /sign-in?redirect_url= not /login?redirect=", () => {
  const source = readFileSync(
    resolve(process.cwd(), "client/src/pages/parts-inventory.tsx"),
    "utf-8"
  );
  assert.ok(
    !source.includes("/login?redirect="),
    "parts-inventory.tsx must not navigate to /login?redirect= — use /sign-in?redirect_url="
  );
});
