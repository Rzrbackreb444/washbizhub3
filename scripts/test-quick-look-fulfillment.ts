// Regression test: Quick Look buyers get the web result with NO PDF dead end.
// Run: npx tsx scripts/test-quick-look-fulfillment.ts
// Exits non-zero on any failure so it can run in CI.
//
// Covers (task: web-only Quick Look delivery):
//  1. fulfillReportPurchaseFromSession creates a completed, token-accessible
//     purchase for a Quick Look Stripe session (web result available).
//  2. No PDF pipeline state is ever written for Quick Look (no pdfStatus).
//  3. /api/cleanbi/report-pdf-status returns terminal "none" for Quick Look
//     (pollers stop immediately — no indefinite "generating" spinner).
//  4. Full Buyer Report rows do NOT get the "none" short-circuit — they keep
//     the normal PDF-ready path.

import { db } from "../server/db";
import { reportPurchases } from "../shared/schema";
import { eq } from "drizzle-orm";
import { fulfillReportPurchaseFromSession } from "../server/fulfillment/report-purchase";
import { buildCleanbiAccessUrl } from "../server/fulfillment/access-url";
import { buildVerifyCheckoutShape } from "../server/report-purchase-routes";

let failures = 0;
function assert(cond: unknown, label: string): void {
  if (cond) console.log(`  PASS ${label}`);
  else { console.log(`  FAIL ${label}`); failures++; }
}

const BASE_URL = process.env.BASE_URL || "http://localhost:5000";

// Retry transient connection failures so a momentary server hiccup (e.g. a
// boot-time event-loop block) doesn't fail the CI gate spuriously.
async function fetchWithRetry(
  url: string,
  attempts = 5,
  delayMs = 2000,
  init?: RequestInit,
): Promise<Response> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fetch(url, init);
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw lastErr;
}
const RUN = Date.now();
const QL_SESSION = `cs_test_quicklook_${RUN}`;
const FULL_SESSION = `cs_test_fullreport_${RUN}`;

function fakeSession(id: string, reportType: string, offerId: string) {
  return {
    id,
    amount_total: reportType === "cleanbi_quick_look" ? 2900 : 7900,
    payment_intent: `pi_test_${RUN}`,
    created: Math.floor(Date.now() / 1000),
    customer_details: { email: `quicklook-test-${RUN}@test.local` },
    metadata: {
      reportType,
      offerId,
      address: "123 Test St, Testville, TX 75001",
      email: `quicklook-test-${RUN}@test.local`,
      fulfillmentMode: reportType === "cleanbi_quick_look" ? "quick_look" : "full_report",
    },
  } as any;
}

async function cleanup() {
  await db.delete(reportPurchases).where(eq(reportPurchases.stripeSessionId, QL_SESSION));
  await db.delete(reportPurchases).where(eq(reportPurchases.stripeSessionId, FULL_SESSION));
}

async function main() {
  await cleanup();

  console.log("\n[1] Quick Look fulfillment — web result available");
  const ql = await fulfillReportPurchaseFromSession(fakeSession(QL_SESSION, "cleanbi_quick_look", "cleanbi_quick_look"));
  assert(ql.firstFulfillment === true, "first fulfillment wins");
  assert(ql.reportType === "cleanbi_quick_look", "reportType is cleanbi_quick_look");
  assert(!!ql.accessToken, "durable accessToken issued (web result reachable)");

  const [row] = await db.select().from(reportPurchases)
    .where(eq(reportPurchases.stripeSessionId, QL_SESSION)).limit(1);
  assert(!!row, "purchase row persisted");
  assert(row?.status === "completed", "purchase completed");
  const ctx = (row?.reportContext || {}) as any;
  assert(ctx.offerId === "cleanbi_quick_look", "offerId recorded for web-only detection");
  assert(!("pdfStatus" in ctx), "no PDF pipeline state written for Quick Look");
  assert(!ctx.pdfUrl, "no pdfUrl for Quick Look");

  console.log("\n[2] Idempotency — replay does not re-fulfill");
  const replay = await fulfillReportPurchaseFromSession(fakeSession(QL_SESSION, "cleanbi_quick_look", "cleanbi_quick_look"));
  assert(replay.firstFulfillment === false, "replay is not first fulfillment");
  assert(replay.accessToken === ql.accessToken, "replay returns same accessToken");

  console.log("\n[3] Full Buyer Report contrast — keeps the PDF path");
  const full = await fulfillReportPurchaseFromSession(fakeSession(FULL_SESSION, "cleanbi", "cleanbi_full_report"));
  assert(full.firstFulfillment === true, "full report fulfillment ok");
  assert(full.reportType === "cleanbi", "reportType is cleanbi");

  console.log("\n[4] /api/cleanbi/report-pdf-status polling contract");
  try {
    const qlRes = await fetchWithRetry(`${BASE_URL}/api/cleanbi/report-pdf-status?token=${encodeURIComponent(ql.accessToken)}`);
    const qlBody = await qlRes.json();
    assert(qlRes.ok, "quick look status endpoint responds");
    assert(qlBody.status === "none", `quick look status is terminal "none" (got "${qlBody.status}") — pollers stop, no PDF wait`);
    assert(qlBody.pdfUrl === null, "quick look pdfUrl is null");

    const fullRes = await fetchWithRetry(`${BASE_URL}/api/cleanbi/report-pdf-status?token=${encodeURIComponent(full.accessToken)}`);
    const fullBody = await fullRes.json();
    assert(fullRes.ok, "full report status endpoint responds");
    assert(fullBody.status !== "none", `full report does NOT short-circuit to "none" (got "${fullBody.status}")`);
  } catch (err: any) {
    console.log(`  FAIL could not reach ${BASE_URL} — start the dev server first (${err?.message})`);
    failures++;
  }

  // ──────────────────────────────────────────────────────────────────────────
  // [5] Post-purchase landing URL — buyers must NOT land on a 404 or paywall
  //
  // Mirrors the access URL the server embeds in the receipt email
  // (server/report-purchase-routes.ts, ~line 1872):
  //   /cleanbi-explorer?accessToken=<token>&address=<addr>&offerId=cleanbi_quick_look
  //
  // Three sub-checks:
  //   a) The URL itself carries the token (a refactor that drops ?accessToken=
  //      would break buyers silently; this catches it at the string level).
  //   b) GET to the landing URL returns HTTP 200 + HTML — not a 404, server
  //      error, or an empty redirect loop.
  //   c) /api/report-access/cleanbi?accessToken=<token> returns hasAccess:true
  //      and entitlement:"quick_look" — the API gate that the explorer page
  //      calls on load matches the purchase the buyer just made.
  // ──────────────────────────────────────────────────────────────────────────
  console.log("\n[5] Post-purchase landing URL — 200 + correct access gate");
  const QL_ADDRESS = "123 Test St, Testville, TX 75001";
  // Build the URL through the REAL server helper — the same function the
  // production webhook calls when it constructs the receipt email link.
  // Passing BASE_URL as baseUrl maps the production origin to the local dev
  // server so the subsequent HTTP checks work in CI.
  const accessUrl = buildCleanbiAccessUrl({
    token: ql.accessToken,
    address: QL_ADDRESS,
    isQuickLook: true,
    baseUrl: BASE_URL,
  });

  // 5a — URL contains the access token (a refactor that drops ?accessToken=
  // from buildCleanbiAccessUrl will fail here, not silently pass)
  const parsedUrl = new URL(accessUrl);
  assert(
    parsedUrl.searchParams.get("accessToken") === ql.accessToken,
    "post-purchase URL (from server builder) contains the access token — buyers won't hit a paywall",
  );
  assert(
    parsedUrl.searchParams.get("offerId") === "cleanbi_quick_look",
    "post-purchase URL (from server builder) carries offerId=cleanbi_quick_look — explorer skips PDF polling",
  );
  // 5d — receipt email link must share the same origin as BASE_URL so buyers
  // in dev/staging are not silently redirected to production.
  assert(
    parsedUrl.origin === new URL(BASE_URL).origin,
    `access URL origin (${parsedUrl.origin}) matches BASE_URL origin (${new URL(BASE_URL).origin}) — receipt email links to the right environment`,
  );

  try {
    // 5b — landing page itself returns 200 + HTML
    const pageRes = await fetchWithRetry(accessUrl);
    assert(pageRes.ok, `GET landing URL → HTTP ${pageRes.status} (expected 200, not a 404 or error page)`);
    const contentType = pageRes.headers.get("content-type") || "";
    assert(
      contentType.includes("text/html"),
      `landing URL content-type is text/html (got "${contentType}") — SPA shell present`,
    );

    // 5c — /api/report-access gate returns hasAccess:true + quick_look entitlement
    const accessApiUrl = `${BASE_URL}/api/report-access/cleanbi?accessToken=${encodeURIComponent(ql.accessToken)}`;
    const accessRes = await fetchWithRetry(accessApiUrl);
    const accessBody = await accessRes.json();
    assert(accessRes.ok, `/api/report-access/cleanbi returned HTTP ${accessRes.status} (expected 200)`);
    assert(
      accessBody.hasAccess === true,
      `report-access hasAccess is true (got ${JSON.stringify(accessBody.hasAccess)}) — Quick Look buyer not locked out`,
    );
    assert(
      accessBody.entitlement === "quick_look",
      `report-access entitlement is "quick_look" (got "${accessBody.entitlement}") — buyer gets exactly Quick Look, not a paywall or full-report unlock`,
    );
  } catch (err: any) {
    console.log(`  FAIL could not reach ${BASE_URL} — start the dev server first (${err?.message})`);
    failures++;
  }

  // ──────────────────────────────────────────────────────────────────────────
  // [6] /api/report-checkout/verify — session-to-token lookup shape
  //
  // After Stripe redirects the buyer to /report-success?session_id=..., the
  // page calls /api/report-checkout/verify?session_id=... to retrieve the
  // accessToken and build the explorer URL.  If the endpoint ever returns the
  // wrong shape (missing accessToken, wrong pdfStatus, wrong reportType),
  // buyers see a broken success page even though fulfillment itself is fine.
  //
  // The endpoint calls stripe.checkout.sessions.retrieve() before the DB
  // lookup, so a synthetic session_id cannot reach the shape logic via HTTP.
  // Instead the endpoint delegates its res.json payload to the exported helper
  // buildVerifyCheckoutShape() (server/report-purchase-routes.ts).  We import
  // and call that helper directly with the seeded DB row so:
  //   - Any rename of accessToken / reportType / pdfStatus / pdfUrl in the
  //     helper immediately breaks this test.
  //   - The endpoint itself calls res.json(buildVerifyCheckoutShape(...)) so
  //     the live response shape is always derived from this same code path.
  //   - No HTTP bypass, no security exposure.
  // ──────────────────────────────────────────────────────────────────────────
  console.log("\n[6] /api/report-checkout/verify — session-to-token lookup shape");
  {
    const [verifyRow] = await db.select().from(reportPurchases)
      .where(eq(reportPurchases.stripeSessionId, QL_SESSION)).limit(1);

    assert(!!verifyRow, "verify: DB row present for seeded session");

    // buildVerifyCheckoutShape is the function the endpoint calls to build its
    // res.json payload.  Passing the same row as both purchase and fresh
    // mirrors what the endpoint does after its refetch (row is already complete
    // so refetch returns the same data).
    const shape = buildVerifyCheckoutShape(verifyRow!, verifyRow!);

    assert(
      typeof shape.accessToken === "string" && shape.accessToken.length > 0,
      "verify shape: accessToken field is present and non-empty",
    );
    assert(
      shape.accessToken === ql.accessToken,
      `verify shape: accessToken matches seeded value (got "${shape.accessToken}", expected "${ql.accessToken}")`,
    );
    assert(
      shape.pdfStatus === "none",
      `verify shape: pdfStatus is "none" for Quick Look (got "${shape.pdfStatus}") — success page must not poll for a PDF`,
    );
    assert(
      shape.pdfUrl === null,
      `verify shape: pdfUrl is null for Quick Look (got ${JSON.stringify(shape.pdfUrl)})`,
    );
    assert(
      shape.reportType === "cleanbi_quick_look",
      `verify shape: reportType is "cleanbi_quick_look" (got "${shape.reportType}")`,
    );
  }

  await cleanup();

  console.log(failures === 0 ? "\nAll Quick Look fulfillment tests passed." : `\n${failures} failure(s).`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => { console.error(err); process.exit(1); });
