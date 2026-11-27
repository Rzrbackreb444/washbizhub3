/**
 * REGRESSION GUARD — Task: "Prove Quick Look buyers can never unlock the
 * Full Buyer Report."
 *
 * Quick Look ($39) must remain strictly weaker than the Full Buyer Report.
 * These tests exercise the pure gate functions in server/lib/cleanbi-gate.ts
 * that every CLEANBI response path (fresh, cached, token, alternate
 * endpoints) flows through. If a change ever lets a Quick Look purchase
 * resolve to a full_report entitlement, or lets full-report data survive the
 * Quick Look reducer, these tests fail.
 *
 * Run: npx tsx --test server/__tests__/cleanbi-quick-look-entitlement.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  resolveCleanbiEntitlementFromPurchase,
  classifyReportAccessTokenType,
  reduceCleanbiPayloadForQuickLook,
  QUICK_LOOK_ANALYSIS_FIELDS,
  QUICK_LOOK_COMPETITOR_FIELDS,
  QUICK_LOOK_TOP_LEVEL_FIELDS,
} from "../lib/cleanbi-gate";

// ───────────────────────────── entitlement mapping ──────────────────────

const QUICK_LOOK_PURCHASE_SHAPES = [
  // canonical checkout row
  { reportType: "cleanbi_quick_look", reportContext: { offerId: "cleanbi_quick_look" } },
  // offerId present but reportType drifted to the full value — must NOT promote
  { reportType: "cleanbi", reportContext: { offerId: "cleanbi_quick_look" } },
  { reportType: "cleanbi_location", reportContext: { offerId: "cleanbi_quick_look" } },
  // webhook insert-on-missing-pending path: context lost, only reportType survives
  { reportType: "cleanbi_quick_look", reportContext: { address: "123 Main St" } },
  { reportType: "cleanbi_quick_look", reportContext: null },
  // adversarial context junk alongside the quick-look marker
  { reportType: "cleanbi_quick_look", reportContext: { offerId: "cleanbi_quick_look", upgraded: true, tier: "full" } },
  { reportType: "cleanbi", reportContext: { offerId: "cleanbi_quick_look", offerid: "cleanbi_full_report" } },
];

test("no Quick Look purchase shape ever resolves to full_report", () => {
  for (const purchase of QUICK_LOOK_PURCHASE_SHAPES) {
    const entitlement = resolveCleanbiEntitlementFromPurchase(purchase as any);
    assert.notEqual(entitlement, "full_report", `LEAK: ${JSON.stringify(purchase)} → full_report`);
    assert.equal(entitlement, "quick_look", `expected quick_look for ${JSON.stringify(purchase)}`);
  }
});

test("full report purchases still resolve to full_report", () => {
  const fullShapes = [
    { reportType: "cleanbi", reportContext: { offerId: "cleanbi_full_report" } },
    { reportType: "cleanbi", reportContext: { address: "123 Main St" } }, // legacy, no offerId
    { reportType: "cleanbi_location", reportContext: {} },
  ];
  for (const purchase of fullShapes) {
    assert.equal(resolveCleanbiEntitlementFromPurchase(purchase as any), "full_report");
  }
});

test("missing/unknown purchases resolve to none (fail closed)", () => {
  assert.equal(resolveCleanbiEntitlementFromPurchase(null), "none");
  assert.equal(resolveCleanbiEntitlementFromPurchase(undefined), "none");
  assert.equal(
    resolveCleanbiEntitlementFromPurchase({ reportType: "valuation", reportContext: {} }),
    "none",
  );
  // offerId of some other product must not unlock CLEANBI
  assert.equal(
    resolveCleanbiEntitlementFromPurchase({ reportType: "acquisition_memo", reportContext: { offerId: "acquisition_memo" } }),
    "none",
  );
});

test("report-access token type: quick look tokens are never labeled as full 'token'", () => {
  for (const purchase of QUICK_LOOK_PURCHASE_SHAPES) {
    assert.equal(classifyReportAccessTokenType(purchase as any), "token_quick_look");
  }
  assert.equal(
    classifyReportAccessTokenType({ reportType: "cleanbi", reportContext: { offerId: "cleanbi_full_report" } }),
    "token",
  );
});

// ───────────────────────────── payload reduction ────────────────────────

/** Full-report payload with every sensitive surface populated, plus a few
 *  fields that don't exist yet — the reducer must drop unknowns too. */
function buildFullPayload() {
  return {
    success: true,
    cached: false,
    tier: "free",
    remainingDaily: 2,
    scoreType: "location_only",
    inputCompleteness: { financial: false, verifiedWeight: 0.25 },
    analysis: {
      id: "cbi_test",
      address: "123 Main St, Springfield",
      lat: 39.78,
      lng: -89.65,
      cleanbiScore: 82,
      grade: "B",
      competitorCount: 4,
      populationDensity: 3200,
      medianIncome: 61000,
      trafficScore: 55,
      opportunityLevel: "promising",
      walkScore: 71,
      walkDescription: "Very Walkable",
      transitScore: 40,
      transitDescription: "Some Transit",
      bikeScore: 60,
      bikeDescription: "Bikeable",
      createdAt: "2026-08-12T00:00:00.000Z",
      // sensitive extras that must NOT survive
      aerialViewUrl: "https://secret/aerial",
      streetViewUrl: "https://secret/street",
      placeId: "ChIJsecret",
      secretNewFullReportField: "leak-me",
    },
    competitors: [
      {
        id: "comp1",
        name: "Suds City",
        lat: 39.79,
        lng: -89.66,
        rating: 3.2,
        reviewCount: 88,
        distance: 0.4,
        priceLevel: 1,
        address: "456 Oak St", // sensitive extra
      },
    ],
    heatmapData: [{ lat: 39.78, lng: -89.65, weight: 0.9 }],
    deepIntelligence: {
      vacancyRate: 6.1,
      renterPercentage: 44,
      growthScore: { totalPermits: 12 },
      propertyIntelligence: { assessedValue: 410000, hasLiens: false },
    },
    dataQuality: { overallConfidence: 0.91, sourcesUsed: ["census", "places"] },
    dataSources: ["census", "places"],
    locationIntelligence: {
      locationType: "potential_site",
      locationTypeConfidence: 0.8,
      locationTypeSignals: ["signal-a"],
      matchedLaundromat: { name: "Existing Mat", placeId: "ChIJx" },
    },
    sentiment: { positive: 0.7, themes: ["clean"] },
    propertyData: { assessedValue: 410000 },
    futureFullReportOnlyBlock: { veryExpensive: true },
  };
}

test("Quick Look reducer emits ONLY the documented analysis fields", () => {
  const reduced = reduceCleanbiPayloadForQuickLook(buildFullPayload());
  assert.deepEqual(
    Object.keys(reduced.analysis).sort(),
    [...QUICK_LOOK_ANALYSIS_FIELDS].sort(),
  );
  assert.equal((reduced.analysis as any).secretNewFullReportField, undefined);
  assert.equal((reduced.analysis as any).streetViewUrl, undefined);
  assert.equal((reduced.analysis as any).placeId, undefined);
});

test("Quick Look reducer strips competitor coordinates/ids and unknown fields", () => {
  const reduced = reduceCleanbiPayloadForQuickLook(buildFullPayload());
  assert.equal(reduced.competitors.length, 1);
  assert.deepEqual(
    Object.keys(reduced.competitors[0]).sort(),
    [...QUICK_LOOK_COMPETITOR_FIELDS].sort(),
  );
});

test("Quick Look reducer drops every full-report-only surface, known or future", () => {
  const reduced = reduceCleanbiPayloadForQuickLook(buildFullPayload());
  const allowedTopLevel = new Set<string>([
    ...QUICK_LOOK_TOP_LEVEL_FIELDS,
    "analysis",
    "competitors",
    "heatmapData",
    "locationIntelligence",
    "paidOfferId",
    "pdfAvailable",
  ]);
  for (const key of Object.keys(reduced)) {
    assert.ok(allowedTopLevel.has(key), `LEAK: unexpected top-level key "${key}" in Quick Look payload`);
  }
  assert.deepEqual(reduced.heatmapData, []);
  assert.equal(reduced.deepIntelligence, undefined);
  assert.equal(reduced.dataQuality, undefined);
  assert.equal(reduced.dataSources, undefined);
  assert.equal(reduced.sentiment, undefined);
  assert.equal(reduced.propertyData, undefined);
  assert.equal(reduced.futureFullReportOnlyBlock, undefined);
  assert.deepEqual(reduced.locationIntelligence, {
    locationType: "potential_site",
    locationTypeConfidence: 0.8,
  });
  assert.equal(reduced.paidOfferId, "cleanbi_quick_look");
  assert.equal(reduced.pdfAvailable, false);
});

test("Quick Look reducer handles the cached-payload shape identically", () => {
  const cachedPayload = { ...buildFullPayload(), cached: true };
  const reduced = reduceCleanbiPayloadForQuickLook(cachedPayload);
  assert.equal(reduced.cached, true);
  assert.equal(reduced.deepIntelligence, undefined);
  assert.equal((reduced.analysis as any).secretNewFullReportField, undefined);
});

test("Quick Look reducer is idempotent (safe on shared/cached re-serves)", () => {
  const once = reduceCleanbiPayloadForQuickLook(buildFullPayload());
  const twice = reduceCleanbiPayloadForQuickLook(once);
  assert.deepEqual(twice, once);
});

test("reducer never marks PDF available for Quick Look, even if input claims it", () => {
  const payload = { ...buildFullPayload(), pdfAvailable: true, paidOfferId: "cleanbi_full_report" };
  const reduced = reduceCleanbiPayloadForQuickLook(payload);
  assert.equal(reduced.pdfAvailable, false);
  assert.equal(reduced.paidOfferId, "cleanbi_quick_look");
});

// ───────────────── documented-shape guard (share/public surfaces) ───────

test("shareable analysis fields are a subset of Quick Look analysis fields", () => {
  // POST /api/cleanbi-explorer/share zod-strips to exactly these keys; if
  // someone widens the share schema beyond the Quick Look allowlist, a
  // public share link could expose more than a Quick Look buyer gets.
  const SHARE_SCHEMA_FIELDS = [
    "id", "address", "lat", "lng", "cleanbiScore", "grade",
    "competitorCount", "populationDensity", "medianIncome",
    "trafficScore", "opportunityLevel",
  ];
  const allowed = new Set<string>(QUICK_LOOK_ANALYSIS_FIELDS);
  for (const f of SHARE_SCHEMA_FIELDS) {
    assert.ok(allowed.has(f), `share field "${f}" exceeds Quick Look allowlist`);
  }
});

// ───────────── /api/report-access → client full-unlock decision ─────────

import {
  describeReportAccessPurchase,
} from "../lib/cleanbi-gate";
import { resolveCleanbiAccessLevel } from "../../shared/cleanbi-access";

test("report-access labels quick-look purchases distinctly on BOTH lookup paths", () => {
  for (const purchase of QUICK_LOOK_PURCHASE_SHAPES) {
    const tokenAccess = describeReportAccessPurchase(purchase as any, "token");
    assert.equal(tokenAccess.accessType, "token_quick_look");
    assert.equal(tokenAccess.entitlement, "quick_look");
    const purchasedAccess = describeReportAccessPurchase(purchase as any, "purchased");
    assert.equal(purchasedAccess.accessType, "purchased_quick_look");
    assert.equal(purchasedAccess.entitlement, "quick_look");
  }
  const full = { reportType: "cleanbi", reportContext: { offerId: "cleanbi_full_report" } };
  assert.deepEqual(describeReportAccessPurchase(full, "token"), { accessType: "token", entitlement: "full_report" });
  assert.deepEqual(describeReportAccessPurchase(full, "purchased"), { accessType: "purchased", entitlement: "full_report" });
});

test("client never enables full-report UI from a Quick Look report-access response", () => {
  // Exact response shapes the server now emits for quick-look purchases
  for (const purchase of QUICK_LOOK_PURCHASE_SHAPES) {
    for (const base of ["token", "purchased"] as const) {
      const access = describeReportAccessPurchase(purchase as any, base);
      const level = resolveCleanbiAccessLevel({ hasAccess: true, ...access });
      assert.equal(level, "quick_look", `LEAK: ${base} quick-look response unlocked "${level}"`);
    }
  }
  // Legacy label (pre-entitlement clients/servers) must also stay limited
  assert.equal(resolveCleanbiAccessLevel({ hasAccess: true, accessType: "token_quick_look" }), "quick_look");
  assert.equal(resolveCleanbiAccessLevel({ hasAccess: true, accessType: "purchased_quick_look" }), "quick_look");
});

test("client full unlock requires an explicit full-grade access state", () => {
  assert.equal(resolveCleanbiAccessLevel({ hasAccess: true, accessType: "admin", entitlement: "full_report" }), "full");
  assert.equal(resolveCleanbiAccessLevel({ hasAccess: true, accessType: "pro_subscription", entitlement: "full_report" }), "full");
  assert.equal(resolveCleanbiAccessLevel({ hasAccess: true, accessType: "purchased", entitlement: "full_report" }), "full");
  assert.equal(resolveCleanbiAccessLevel({ hasAccess: true, accessType: "token", entitlement: "full_report" }), "full");
  // legacy server without entitlement field: known full labels still unlock
  assert.equal(resolveCleanbiAccessLevel({ hasAccess: true, accessType: "purchased" }), "full");
});

test("client fails closed on denied or unknown access responses", () => {
  assert.equal(resolveCleanbiAccessLevel(null), "none");
  assert.equal(resolveCleanbiAccessLevel({ hasAccess: false, accessType: "purchased" }), "none");
  assert.equal(resolveCleanbiAccessLevel({} as any), "none");
  // hasAccess=true with an unrecognized accessType must NOT grant full
  assert.equal(resolveCleanbiAccessLevel({ hasAccess: true, accessType: "mystery_future_type" }), "quick_look");
  // entitlement=quick_look wins even if accessType claims otherwise
  assert.equal(resolveCleanbiAccessLevel({ hasAccess: true, accessType: "purchased", entitlement: "quick_look" }), "quick_look");
});
