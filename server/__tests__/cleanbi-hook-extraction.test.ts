/**
 * REGRESSION GUARD — Task: "Confirm the paywall gate and checkout flow still
 * trigger correctly after the hook extraction."
 *
 * Task #776 moved all state, effects, and checkout handlers out of
 * CleanBIExplorerContent into `useCleanbiExplorer`. These tests confirm that
 * the four product-critical paths are still correctly wired after the
 * extraction, without requiring a browser:
 *
 *  1. Submitting an address triggers POST /api/cleanbi-explorer/analyze
 *  2. Paywall gate renders for anonymous/free-tier users; absent for paid users
 *  3. Quick Look and Full Report checkout buttons call their respective handlers
 *  4. A successful analysis saves the address to the recent-grades strip
 *
 * Approach:
 *  • resolveCleanbiAccessLevel  — imported directly from shared/cleanbi-access
 *  • buildAnalyzePayload / buildCheckoutPayload — imported from shared/cleanbi-payloads
 *  • getRecentGradesFrom / saveRecentGradeTo — imported from shared/cleanbi-recent-grades
 *  • Hook wiring — scoped source guards bounded to the relevant function bodies
 *
 * Run: npx tsx --test server/__tests__/cleanbi-hook-extraction.test.ts
 */
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// ── Real production imports ───────────────────────────────────────────────────

import { resolveCleanbiAccessLevel } from "../../shared/cleanbi-access.js";
import {
  buildAnalyzePayload,
  buildCheckoutPayload,
  CLEANBI_ANALYZE_ENDPOINT,
  CLEANBI_CHECKOUT_ENDPOINT,
} from "../../shared/cleanbi-payloads.js";
import {
  getRecentGradesFrom,
  saveRecentGradeTo,
  type GradeStorage,
} from "../../shared/cleanbi-recent-grades.js";

// ── Source files (for wiring assertions) ─────────────────────────────────────

import { readdirSync } from "node:fs";

const hookSource = readFileSync(
  resolve("client/src/hooks/useCleanbiExplorer.tsx"),
  "utf-8",
);
const pageSource = readFileSync(
  resolve("client/src/pages/cleanbi-explorer.tsx"),
  "utf-8",
);

// After Task #778, JSX is split across named section components in cleanbi/.
// UI-element assertions (testids, offer constants, prop wiring) must search
// the full source set, not just the orchestration page file.
const cleanbiComponentDir = resolve("client/src/components/cleanbi");
const allCleanbiSource = [pageSource, ...readdirSync(cleanbiComponentDir)
  .filter(f => f.endsWith(".tsx") || f.endsWith(".ts"))
  .map(f => readFileSync(resolve(cleanbiComponentDir, f), "utf-8")),
].join("\n");

// ── Source-scope helpers ──────────────────────────────────────────────────────

/**
 * Extract the body of a `const <name> = ...` or `const <name>: ... =` arrow
 * function / useCallback from source, bounded approximately by the next
 * top-level `const ` declaration so later matches don't bleed in.
 *
 * Returns the raw slice — asserts (throws) when the declaration is not found.
 */
function extractFnBody(source: string, declaration: string): string {
  const idx = source.indexOf(declaration);
  assert.notEqual(
    idx,
    -1,
    `Declaration "${declaration}" not found in source — was it renamed or removed?`,
  );
  // Bound: next `  const ` at the top level (two-space indent matches hook body)
  const tail = source.slice(idx + declaration.length);
  const nextConst = tail.search(/\n  const /);
  const end = nextConst === -1 ? source.length : idx + declaration.length + nextConst;
  return source.slice(idx, end);
}

/** In-memory localStorage double for testing storage helpers. */
function makeStorage(): GradeStorage & { _store: Record<string, string> } {
  const _store: Record<string, string> = {};
  return {
    _store,
    getItem: (k) => _store[k] ?? null,
    setItem: (k, v) => { _store[k] = v; },
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// 1. analyzeLocation → POST /api/cleanbi-explorer/analyze
// ═══════════════════════════════════════════════════════════════════════════════

describe("analyzeLocation: payload and endpoint", () => {
  // buildAnalyzePayload is the real production builder now used by the hook.
  test("buildAnalyzePayload produces correct endpoint constant", () => {
    assert.equal(CLEANBI_ANALYZE_ENDPOINT, "/api/cleanbi-explorer/analyze");
  });

  test("buildAnalyzePayload includes address, radius:3, and optional fields", () => {
    const p = buildAnalyzePayload("123 Main St", {
      businessName: "Suds City",
      accessToken: "tok_abc",
    });
    assert.equal(p.address, "123 Main St");
    assert.equal(p.radius, 3, "radius must always be 3");
    assert.equal(p.businessName, "Suds City");
    assert.equal(p.accessToken, "tok_abc");
  });

  test("buildAnalyzePayload omits undefined optional fields when not supplied", () => {
    const p = buildAnalyzePayload("456 Elm Ave");
    assert.equal(p.address, "456 Elm Ave");
    assert.equal(p.radius, 3);
    assert.equal(p.businessName, undefined);
    assert.equal(p.accessToken, undefined);
  });

  test("hook calls CLEANBI_ANALYZE_ENDPOINT (the shared constant) not a raw string", () => {
    const fnBody = extractFnBody(hookSource, "const analyzeLocation");
    assert.ok(
      fnBody.includes("CLEANBI_ANALYZE_ENDPOINT"),
      "analyzeLocation must use CLEANBI_ANALYZE_ENDPOINT, not a raw string literal",
    );
  });

  test("hook calls buildAnalyzePayload inside analyzeLocation", () => {
    const fnBody = extractFnBody(hookSource, "const analyzeLocation");
    assert.ok(
      fnBody.includes("buildAnalyzePayload"),
      "analyzeLocation must delegate payload construction to buildAnalyzePayload",
    );
  });

  test("component triggers analyzeLocation (not a raw fetch) on button click", () => {
    // After the render-block extraction, analyzeLocation() is called inside
    // SearchHeroSection (a component file), not in the orchestration page directly.
    assert.ok(
      allCleanbiSource.includes("analyzeLocation("),
      "The cleanbi component tree must call analyzeLocation() from the hook, not open its own fetch",
    );
    // Neither the page nor any component must bypass the hook with a direct POST.
    assert.ok(
      !allCleanbiSource.includes('"POST", "/api/cleanbi-explorer/analyze"'),
      "Components must not call the analyze endpoint directly — that is the hook's job",
    );
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// 2. Paywall gate: resolveCleanbiAccessLevel (real production function)
// ═══════════════════════════════════════════════════════════════════════════════

describe("paywall gate: resolveCleanbiAccessLevel", () => {
  test("null / undefined → 'none' (paywall visible for anon users)", () => {
    assert.equal(resolveCleanbiAccessLevel(null), "none");
    assert.equal(resolveCleanbiAccessLevel(undefined), "none");
  });

  test("hasAccess=false → 'none' regardless of accessType (free-tier users)", () => {
    assert.equal(
      resolveCleanbiAccessLevel({ hasAccess: false, accessType: "admin" }),
      "none",
    );
    assert.equal(
      resolveCleanbiAccessLevel({ hasAccess: false, accessType: "purchased" }),
      "none",
    );
    assert.equal(resolveCleanbiAccessLevel({ hasAccess: false }), "none");
  });

  test("hasAccess=true, unknown accessType → fails closed to 'quick_look' (not 'full')", () => {
    assert.equal(
      resolveCleanbiAccessLevel({ hasAccess: true, accessType: null }),
      "quick_look",
    );
  });

  test("quick_look entitlement → 'quick_look' (never 'full')", () => {
    assert.equal(
      resolveCleanbiAccessLevel({ hasAccess: true, entitlement: "quick_look" }),
      "quick_look",
    );
    assert.equal(
      resolveCleanbiAccessLevel({ hasAccess: true, accessType: "cleanbi_quick_look" }),
      "quick_look",
    );
  });

  test("quick_look entitlement beats a full accessType — Quick Look can never be promoted", () => {
    assert.equal(
      resolveCleanbiAccessLevel({
        hasAccess: true,
        accessType: "purchased",
        entitlement: "quick_look",
      }),
      "quick_look",
    );
  });

  test("admin accessType → 'full'", () => {
    assert.equal(
      resolveCleanbiAccessLevel({ hasAccess: true, accessType: "admin" }),
      "full",
    );
  });

  test("pro_subscription accessType → 'full'", () => {
    assert.equal(
      resolveCleanbiAccessLevel({ hasAccess: true, accessType: "pro_subscription" }),
      "full",
    );
  });

  test("purchased accessType → 'full'", () => {
    assert.equal(
      resolveCleanbiAccessLevel({ hasAccess: true, accessType: "purchased" }),
      "full",
    );
  });

  test("full_report entitlement → 'full'", () => {
    assert.equal(
      resolveCleanbiAccessLevel({ hasAccess: true, entitlement: "full_report" }),
      "full",
    );
  });
});

describe("paywall gate: component wiring", () => {
  test("hook derives hasAnalysisAccess strictly from analysisAccessLevel === 'full'", () => {
    // Bounded to the hook return-value derivation section.
    const derivation = hookSource.slice(
      hookSource.indexOf("const hasAnalysisAccess"),
      hookSource.indexOf("const hasAnalysisAccess") + 80,
    );
    assert.ok(
      derivation.includes('analysisAccessLevel === "full"'),
      `hasAnalysisAccess must be derived from analysisAccessLevel === "full"; got: ${derivation}`,
    );
  });

  test("hook derives hasQuickLookAccess strictly from analysisAccessLevel === 'quick_look'", () => {
    const derivation = hookSource.slice(
      hookSource.indexOf("const hasQuickLookAccess"),
      hookSource.indexOf("const hasQuickLookAccess") + 90,
    );
    assert.ok(
      derivation.includes('analysisAccessLevel === "quick_look"'),
      `hasQuickLookAccess must be from analysisAccessLevel === "quick_look"; got: ${derivation}`,
    );
  });

  test("page passes hasAnalysisAccess (not a literal) as the hasAccess prop to AnalysisPaywall", () => {
    // After Task #778, AnalysisPaywall is rendered inside PaywallSection — search
    // allCleanbiSource so the guard is found regardless of which component file it's in.
    let found = false;
    let idx = 0;
    while (true) {
      idx = allCleanbiSource.indexOf("<AnalysisPaywall", idx);
      if (idx === -1) break;
      const opening = allCleanbiSource.slice(idx, idx + 200);
      if (opening.includes("hasAccess={hasAnalysisAccess}")) {
        found = true;
        break;
      }
      idx += 1;
    }
    assert.ok(
      found,
      "At least one AnalysisPaywall must receive hasAccess={hasAnalysisAccess} (not a hard-coded literal)",
    );
  });

  test("persistent upgrade bar is gated on !hasAnalysisAccess immediately before the testid", () => {
    // bar-persistent-upgrade lives in PersistentUpgradeBar.tsx after the extraction.
    const barIdx = allCleanbiSource.indexOf('"bar-persistent-upgrade"');
    assert.notEqual(barIdx, -1, "bar-persistent-upgrade testid not found");
    // The component must not render when hasAnalysisAccess is true.
    // Accept either an inline conditional (!hasAnalysisAccess && …) or an early-return
    // guard (if (hasAnalysisAccess …) return null) — both prevent paid users from
    // seeing the bar.  The guard must appear within 500 chars before the testid.
    const preceding = allCleanbiSource.slice(Math.max(0, barIdx - 500), barIdx);
    const hasInlineGuard = preceding.includes("!hasAnalysisAccess");
    const hasEarlyReturn =
      preceding.includes("hasAnalysisAccess") &&
      preceding.includes("return null");
    assert.ok(
      hasInlineGuard || hasEarlyReturn,
      "The persistent upgrade bar must be hidden when hasAnalysisAccess is true " +
        "(either via !hasAnalysisAccess conditional or an early-return guard)",
    );
  });

  test("access-level effect skips the async /api/report-access call for admin/subscriber", () => {
    // The optimistic full-grant must appear BEFORE the async checkAccess helper
    // so admin / pro-subscriber users never hit the network.
    const setFull = hookSource.indexOf('setAnalysisAccessLevel("full")');
    const checkAccess = hookSource.indexOf("const checkAccess = async");
    assert.notEqual(setFull, -1, 'setAnalysisAccessLevel("full") not found');
    assert.notEqual(checkAccess, -1, "checkAccess async fn not found");
    assert.ok(
      setFull < checkAccess,
      "Optimistic full-access grant must appear before the async API call",
    );
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// 3. Checkout handlers — payload builders (real production functions)
// ═══════════════════════════════════════════════════════════════════════════════

describe("Full Report checkout: buildCheckoutPayload", () => {
  test("buildCheckoutPayload produces the correct endpoint constant", () => {
    assert.equal(CLEANBI_CHECKOUT_ENDPOINT, "/api/report-checkout");
  });

  test("buildCheckoutPayload always sets reportType='cleanbi' and offerId='cleanbi_full_report'", () => {
    const p = buildCheckoutPayload("123 Main St", "buyer@test.com");
    assert.equal(p.reportType, "cleanbi");
    assert.equal(p.offerId, "cleanbi_full_report");
    assert.equal(p.address, "123 Main St");
    assert.equal(p.email, "buyer@test.com");
  });

  test("buildCheckoutPayload preserves the address and email from arguments", () => {
    const addr = "789 Oak Blvd, Austin TX 78701";
    const email = "investor@example.com";
    const p = buildCheckoutPayload(addr, email);
    assert.equal(p.address, addr);
    assert.equal(p.email, email);
  });

  test("hook calls CLEANBI_CHECKOUT_ENDPOINT (shared constant) inside initiateReportCheckout", () => {
    const fnBody = extractFnBody(hookSource, "const initiateReportCheckout");
    assert.ok(
      fnBody.includes("CLEANBI_CHECKOUT_ENDPOINT"),
      "initiateReportCheckout must use CLEANBI_CHECKOUT_ENDPOINT, not a raw string",
    );
  });

  test("hook calls buildCheckoutPayload inside initiateReportCheckout", () => {
    const fnBody = extractFnBody(hookSource, "const initiateReportCheckout");
    assert.ok(
      fnBody.includes("buildCheckoutPayload"),
      "initiateReportCheckout must delegate payload construction to buildCheckoutPayload",
    );
  });

  test("page calls initiateReportCheckout(buyEmail) from the email-capture dialog confirm", () => {
    // After Task #778, the buy-email-capture dialog lives in AnalysisDialogs.tsx.
    const dialogStart = allCleanbiSource.indexOf('"dialog-buy-email-capture"');
    assert.notEqual(dialogStart, -1, "dialog-buy-email-capture testid not found");
    const dialogSlice = allCleanbiSource.slice(dialogStart, dialogStart + 1200);
    assert.ok(
      dialogSlice.includes("initiateReportCheckout(buyEmail)"),
      "The email-capture dialog confirm must call initiateReportCheckout(buyEmail)",
    );
  });

  test("persistent upgrade bar button calls handleBuyReport (not a direct checkout)", () => {
    // After Task #778, button-persistent-buy lives in PersistentUpgradeBar.tsx.
    const btnIdx = allCleanbiSource.indexOf('"button-persistent-buy"');
    assert.notEqual(btnIdx, -1, "button-persistent-buy testid not found");
    // Scan within the button element (preceding ~300 chars covers onClick prop).
    const btnContext = allCleanbiSource.slice(Math.max(0, btnIdx - 300), btnIdx + 60);
    assert.ok(
      btnContext.includes("handleBuyReport"),
      "button-persistent-buy must have onClick={handleBuyReport}",
    );
  });

  test("handleBuyReport routes to initiateReportCheckout(user.email) for signed-in users", () => {
    const fnBody = extractFnBody(hookSource, "const handleBuyReport");
    assert.ok(
      fnBody.includes("initiateReportCheckout(user.email)"),
      "handleBuyReport must call initiateReportCheckout(user.email) when user is authenticated",
    );
  });

  test("handleBuyReport opens email capture for anonymous users instead of calling checkout", () => {
    const fnBody = extractFnBody(hookSource, "const handleBuyReport");
    assert.ok(
      fnBody.includes("setShowBuyEmailCapture(true)"),
      "handleBuyReport must show the email-capture form for unauthenticated users",
    );
  });
});

describe("Quick Look checkout: paywall wiring", () => {
  test("hook skips PDF polling when URL offerId is 'cleanbi_quick_look'", () => {
    // Scope to the PDF polling effect.
    const effectStart = hookSource.indexOf("// ── PDF polling effect");
    const effectEnd = hookSource.indexOf("// ── Initial URL params effect");
    const effectBody = hookSource.slice(effectStart, effectEnd);
    assert.ok(
      effectBody.includes('"cleanbi_quick_look"') &&
        effectBody.includes("setPurchasePdfStatus"),
      "PDF polling effect must bail early for cleanbi_quick_look offerId",
    );
  });

  test("page gates Quick Look content on hasQuickLookAccess flag", () => {
    assert.ok(
      pageSource.includes("hasQuickLookAccess"),
      "Page must use hasQuickLookAccess to conditionally reveal Quick Look content",
    );
  });

  test("CLEANBI_OFFERS referenced for Quick Look price (not a hard-coded literal)", () => {
    // After Task #778, CLEANBI_OFFERS is used in CleanbiPageSEO.tsx and PaywallSection.tsx.
    assert.ok(
      allCleanbiSource.includes("CLEANBI_OFFERS.cleanbi_quick_look"),
      "Quick Look price display must reference CLEANBI_OFFERS, not a hard-coded number",
    );
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// 4. Recent-grades strip — saveRecentGradeTo / getRecentGradesFrom
// ═══════════════════════════════════════════════════════════════════════════════

describe("recent-grades: saveRecentGradeTo + getRecentGradesFrom", () => {
  test("saveRecentGradeTo persists address, grade, and score", () => {
    const s = makeStorage();
    saveRecentGradeTo(s, { address: "123 Main St", grade: "A", cleanbiScore: 88 });
    const grades = getRecentGradesFrom(s);
    assert.equal(grades.length, 1);
    assert.equal(grades[0].address, "123 Main St");
    assert.equal(grades[0].grade, "A");
    assert.equal(grades[0].score, 88);
  });

  test("most recently saved address is always first", () => {
    const s = makeStorage();
    saveRecentGradeTo(s, { address: "111 Oak Ave", grade: "B", cleanbiScore: 76 });
    saveRecentGradeTo(s, { address: "222 Elm St", grade: "A", cleanbiScore: 90 });
    assert.equal(getRecentGradesFrom(s)[0].address, "222 Elm St");
  });

  test("re-saving the same address deduplicates and moves it to front", () => {
    const s = makeStorage();
    saveRecentGradeTo(s, { address: "111 Oak Ave", grade: "B", cleanbiScore: 76 });
    saveRecentGradeTo(s, { address: "222 Elm St", grade: "A", cleanbiScore: 90 });
    saveRecentGradeTo(s, { address: "111 Oak Ave", grade: "B+", cleanbiScore: 79 });
    const grades = getRecentGradesFrom(s);
    assert.equal(grades.length, 2, "No duplicate addresses");
    assert.equal(grades[0].address, "111 Oak Ave", "Re-saved address must be first");
  });

  test("list is capped at 8 entries", () => {
    const s = makeStorage();
    for (let i = 1; i <= 10; i++) {
      saveRecentGradeTo(s, { address: `${i * 100} Test Blvd`, grade: "B", cleanbiScore: 70 + i });
    }
    assert.equal(getRecentGradesFrom(s).length, 8);
  });

  test("getRecentGradesFrom returns [] on empty storage", () => {
    assert.deepEqual(getRecentGradesFrom(makeStorage()), []);
  });

  test("businessName is stored when supplied", () => {
    const s = makeStorage();
    saveRecentGradeTo(
      s,
      { address: "100 Water St", grade: "A", cleanbiScore: 91 },
      "Suds City Laundromat",
    );
    assert.equal(getRecentGradesFrom(s)[0].businessName, "Suds City Laundromat");
  });

  test("hook calls saveRecentGrade after a successful analysis (hooks into the shared module)", () => {
    // Verify the hook passes data.analysis to saveRecentGrade inside the
    // success branch of analyzeLocation.
    const fnBody = extractFnBody(hookSource, "const analyzeLocation");
    assert.ok(
      fnBody.includes("saveRecentGrade(data.analysis"),
      "analyzeLocation must call saveRecentGrade(data.analysis, …) on success",
    );
  });

  test("handleRecentSelect calls analyzeLocation with the selected address", () => {
    const fnBody = extractFnBody(hookSource, "const handleRecentSelect");
    assert.ok(
      fnBody.includes("analyzeLocation(addr)"),
      "handleRecentSelect must call analyzeLocation(addr) to re-trigger analysis",
    );
  });

  test("page wires handleRecentSelect to the RecentGradesStrip onSelect prop", () => {
    assert.ok(
      pageSource.includes("handleRecentSelect"),
      "Page must pass handleRecentSelect to RecentGradesStrip",
    );
  });
});
