/**
 * Guards the CLEANBI logged-out funnel against a silent total outage.
 *
 * Background
 * ----------
 * /api/cleanbi-explorer/analyze applies three gates, in this order:
 *
 *   1. checkExplorerRateLimit()      <- abuse guard
 *   2. paid-gate pre-purchase branch <- returns the $39 / $79 offers
 *   3. monthly usage_quotas ceiling  <- 3 free score-letter previews / month
 *
 * Gates 2 and 3 are the monetization gates and both behave correctly. Gate 1 is
 * only meant to stop scraping.
 *
 * The outage: TIER_RATE_LIMITS.free was set to { perMinute: 0, perDay: 0 } to
 * express "no free custom analysis — paid gate only". Because gate 1 runs
 * first and `usedCount >= 0` is true on the very first request, EVERY anonymous
 * visitor was rejected before reaching gate 2 or 3. They saw a dead-end
 * "Analysis limit reached" toast with no score and no purchase offer.
 *
 * getCleanbiPaidGateMode() returns "on" in dev and "off" in production, so this
 * closed the funnel in both environments — in production it also made the
 * advertised "3 free previews / month" unreachable dead code.
 *
 * These tests pin the invariant: the abuse guard must never be tight enough to
 * pre-empt the gate that actually serves free users.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const routesSource = readFileSync(
  join(process.cwd(), "server", "cleanbi-explorer-routes.ts"),
  "utf8",
);

/** Parse the free tier's configured limits out of TIER_RATE_LIMITS. */
function readFreeTierLimits(): { perMinute: number; perDay: number } {
  const match = routesSource.match(
    /free:\s*\{\s*perMinute:\s*(\d+)\s*,\s*perDay:\s*(\d+)\s*\}/,
  );
  assert.ok(
    match,
    "Could not find the `free:` entry in TIER_RATE_LIMITS in server/cleanbi-explorer-routes.ts.",
  );
  return { perMinute: Number(match![1]), perDay: Number(match![2]) };
}

test("free tier allows at least one analysis request per day", () => {
  const { perDay } = readFreeTierLimits();
  assert.ok(
    perDay > 0,
    `TIER_RATE_LIMITS.free.perDay is ${perDay}.\n\n` +
      "A value of 0 closes the entire logged-out funnel: the rate-limit check runs\n" +
      "BEFORE the paid gate and before the monthly free-preview quota, so every\n" +
      "anonymous visitor is rejected on their first request and never sees a score\n" +
      "OR a purchase offer.\n\n" +
      "To sell instead of score, leave this as an abuse guard and let the paid gate\n" +
      "return the offers. Do not express monetization policy here.",
  );
});

test("free tier allows at least one analysis request per minute", () => {
  const { perMinute } = readFreeTierLimits();
  assert.ok(
    perMinute > 0,
    `TIER_RATE_LIMITS.free.perMinute is ${perMinute}, which rejects the first\n` +
      "request of every anonymous visitor before any monetization gate can run.",
  );
});

test("free tier abuse guard stays tight enough to deter bulk scraping", () => {
  const { perDay } = readFreeTierLimits();
  assert.ok(
    perDay <= 100,
    `TIER_RATE_LIMITS.free.perDay is ${perDay}, which is high enough to allow\n` +
      "bulk scraping of scored addresses. This is an abuse guard — keep it modest.",
  );
});

test("rate-limit message uses ?? so a configured limit of 0 is not misreported", () => {
  // `TIER_RATE_LIMITS[tier]?.perDay || 5` renders "5" when the real limit is 0,
  // because 0 is falsy. That told users a number unrelated to the limit they hit.
  assert.ok(
    !/TIER_RATE_LIMITS\[tier\]\?\.perDay\s*\|\|/.test(routesSource),
    "Use `?? 5` not `|| 5` for perDay in the rate-limit message: a configured\n" +
      "limit of 0 is a real value, and `||` silently reports the fallback instead.",
  );
  assert.ok(
    !/TIER_RATE_LIMITS\[tier\]\?\.perMinute\s*\|\|/.test(routesSource),
    "Use `?? 3` not `|| 3` for perMinute in the rate-limit message.",
  );
});

test("the rate-limit check still runs before the paid gate (ordering is intentional)", () => {
  // This documents the ordering the tests above depend on. If someone moves the
  // paid gate above the rate limiter, the free-tier limits could safely be 0
  // again — and these tests should be revisited rather than blindly satisfied.
  const rateLimitIdx = routesSource.indexOf("const rateCheck = await checkExplorerRateLimit");
  const paidGateIdx = routesSource.indexOf('if (paidGateMode === "on" && entitlement === "none")');
  assert.ok(rateLimitIdx > 0, "Could not locate the rate-limit check.");
  assert.ok(paidGateIdx > 0, "Could not locate the paid-gate branch.");
  assert.ok(
    rateLimitIdx < paidGateIdx,
    "The paid gate now runs before the rate-limit check. Revisit the free-tier\n" +
      "limit assertions in this file — they exist because the rate limiter used to\n" +
      "pre-empt the paid gate.",
  );
});
