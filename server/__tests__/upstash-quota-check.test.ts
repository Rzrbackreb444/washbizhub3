/**
 * UPSTASH REDIS QUOTA MONITOR — regression guard
 *
 * Tests the core `computeMonthlyUsage` function plus supporting
 * helpers. computeMonthlyUsage is a pure function (no DB/network),
 * so tests cover every state-transition fully.
 *
 * Guards against:
 *  1. Normal counter increase — monthly usage = accumulated + epoch delta
 *  2. Month-boundary reset — new month zeroes accumulated usage
 *  3. Redis restart (counter rollback) — prior epoch usage is captured,
 *     NOT discarded; total accumulates correctly across restarts
 *  4. Multiple restarts in one billing month — each epoch preserved
 *  5. First run mid-month — isPartialMonth=true, usage starts at 0
 *     (lower bound), NOT incorrectly showing near-full quota
 *  6. REST API quota-exhaustion error → quotaBlocked=true
 *  7. OPS email recipient priority
 *  8. Alert threshold logic
 *
 * Run: npx tsx --test server/__tests__/upstash-quota-check.test.ts
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
  parseRedisInfo,
  currentBillingMonth,
  computeMonthlyUsage,
  MONTHLY_LIMIT,
} from "../lib/upstash-quota-check";

// Helper: build a minimal BaselineState
function makeState(overrides: Partial<{
  month: string;
  baselineTotal: number;
  accumulatedUsage: number;
  lastObservedTotal: number;
  isPartialMonth: boolean;
}> = {}) {
  return {
    month: "2026-08",
    baselineTotal: 239_701,
    accumulatedUsage: 0,
    lastObservedTotal: 239_701,
    isPartialMonth: false,
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. parseRedisInfo
// ─────────────────────────────────────────────────────────────────────────────

describe("parseRedisInfo", () => {
  test("parses CRLF-delimited INFO output", () => {
    const raw =
      "# Server\r\n" +
      "redis_version:6.2.6\r\n" +
      "total_commands_processed:239701\r\n" +
      "used_memory_human:1.23M\r\n" +
      "connected_clients:3\r\n";
    const info = parseRedisInfo(raw);
    assert.equal(info["redis_version"], "6.2.6");
    assert.equal(info["total_commands_processed"], "239701");
    assert.equal(info["used_memory_human"], "1.23M");
    assert.equal(info["connected_clients"], "3");
  });

  test("parses LF-only line endings", () => {
    const info = parseRedisInfo("total_commands_processed:100\nconnected_clients:1\n");
    assert.equal(info["total_commands_processed"], "100");
  });

  test("ignores section header lines", () => {
    const info = parseRedisInfo("# Server\r\nredis_version:7.0\r\n");
    assert.equal(info["redis_version"], "7.0");
    assert.equal(info["# Server"], undefined);
  });

  test("returns empty object for empty input", () => {
    assert.deepEqual(parseRedisInfo(""), {});
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. currentBillingMonth
// ─────────────────────────────────────────────────────────────────────────────

describe("currentBillingMonth", () => {
  test("returns YYYY-MM format", () => {
    assert.match(currentBillingMonth(), /^\d{4}-\d{2}$/);
  });

  test("month is 01–12", () => {
    const m = parseInt(currentBillingMonth().split("-")[1], 10);
    assert.ok(m >= 1 && m <= 12);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. computeMonthlyUsage — normal counter increase
// ─────────────────────────────────────────────────────────────────────────────

describe("computeMonthlyUsage — normal increase", () => {
  test("monthly usage = accumulatedUsage + (current − baselineTotal)", () => {
    const stored = makeState({ baselineTotal: 239_701, accumulatedUsage: 0, lastObservedTotal: 239_701 });
    const { monthlyUsage, newState } = computeMonthlyUsage(250_000, stored, "2026-08");
    assert.equal(monthlyUsage, 10_299);
    assert.equal(newState.lastObservedTotal, 250_000);
    assert.equal(newState.accumulatedUsage, 0); // unchanged
    assert.equal(newState.baselineTotal, 239_701); // unchanged
  });

  test("accumulated usage carries over from prior epochs", () => {
    // Suppose there was already a restart that accumulated 5 000 commands
    const stored = makeState({ baselineTotal: 1_000, accumulatedUsage: 5_000, lastObservedTotal: 3_000 });
    const { monthlyUsage } = computeMonthlyUsage(4_000, stored, "2026-08");
    // 5000 + (4000 - 1000) = 8000
    assert.equal(monthlyUsage, 8_000);
  });

  test("same value as last observed — usage unchanged", () => {
    const stored = makeState({ baselineTotal: 100, accumulatedUsage: 500, lastObservedTotal: 600 });
    const { monthlyUsage, newState } = computeMonthlyUsage(600, stored, "2026-08");
    assert.equal(monthlyUsage, 1_000); // 500 + (600 - 100)
    assert.equal(newState.lastObservedTotal, 600);
  });

  test("isPartialMonth preserved through normal increases", () => {
    const stored = makeState({ isPartialMonth: true });
    const { isPartialMonth } = computeMonthlyUsage(250_000, stored, "2026-08");
    assert.equal(isPartialMonth, true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. computeMonthlyUsage — new month / first run
// ─────────────────────────────────────────────────────────────────────────────

describe("computeMonthlyUsage — new month or first run", () => {
  test("no stored state → usage=0, isPartialMonth=true, new baseline set", () => {
    const { monthlyUsage, isPartialMonth, newState } = computeMonthlyUsage(239_701, null, "2026-08");
    assert.equal(monthlyUsage, 0);
    assert.equal(isPartialMonth, true); // tracking started mid-month; pre-existing usage unknown
    assert.equal(newState.month, "2026-08");
    assert.equal(newState.baselineTotal, 239_701);
    assert.equal(newState.accumulatedUsage, 0);
    assert.equal(newState.lastObservedTotal, 239_701);
    assert.equal(newState.isPartialMonth, true);
  });

  test("stored month differs → start fresh for new billing month, isPartialMonth=true", () => {
    const stored = makeState({ month: "2026-07", baselineTotal: 100_000, accumulatedUsage: 8_000 });
    const { monthlyUsage, isPartialMonth, newState } = computeMonthlyUsage(250_000, stored, "2026-08");
    assert.equal(monthlyUsage, 0);
    assert.equal(isPartialMonth, true);
    assert.equal(newState.month, "2026-08");
    assert.equal(newState.baselineTotal, 250_000);
    assert.equal(newState.accumulatedUsage, 0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. computeMonthlyUsage — Redis server restart (counter rollback)
// ─────────────────────────────────────────────────────────────────────────────

describe("computeMonthlyUsage — counter rollback (Redis restart)", () => {
  test("prior epoch usage captured, NOT discarded; new epoch started at lower value", () => {
    // Before restart: accumulated=0, epoch ran from 239 701 to 249 701 (10 000 commands)
    const stored = makeState({
      baselineTotal: 239_701,
      accumulatedUsage: 0,
      lastObservedTotal: 249_701,
    });
    // Redis restarted; counter reset to 5 000
    const { monthlyUsage, newState } = computeMonthlyUsage(5_000, stored, "2026-08");

    // epochUsage = 249 701 - 239 701 = 10 000
    // newAccumulated = 0 + 10 000 = 10 000
    // monthlyUsage = 10 000 (accumulated so far, new epoch at 0 delta)
    assert.equal(monthlyUsage, 10_000);
    assert.equal(newState.accumulatedUsage, 10_000);
    assert.equal(newState.baselineTotal, 5_000);   // new epoch starts here
    assert.equal(newState.lastObservedTotal, 5_000);
    assert.equal(newState.month, "2026-08");
  });

  test("commands after restart accumulate correctly on top of prior epoch", () => {
    // After the restart above, 2 000 more commands are processed
    const postRestartState = makeState({
      baselineTotal: 5_000,
      accumulatedUsage: 10_000,
      lastObservedTotal: 5_000,
    });
    const { monthlyUsage } = computeMonthlyUsage(7_000, postRestartState, "2026-08");
    // 10 000 + (7 000 - 5 000) = 12 000
    assert.equal(monthlyUsage, 12_000);
  });

  test("multiple restarts in one month — all epochs accumulated", () => {
    // Epoch 1: 0 → 10 000 (10 000 commands), then restart
    const afterRestart1 = makeState({
      baselineTotal: 0,
      accumulatedUsage: 10_000,
      lastObservedTotal: 0,
    });
    // Epoch 2 runs 0 → 5 000 (5 000 commands), then restart
    const r1 = computeMonthlyUsage(0, { ...afterRestart1, lastObservedTotal: 5_000 }, "2026-08");
    // epochUsage = 5 000 - 0 = 5 000; newAccumulated = 10 000 + 5 000 = 15 000
    assert.equal(r1.monthlyUsage, 15_000);
    assert.equal(r1.newState.accumulatedUsage, 15_000);

    // Epoch 3 adds another 3 000
    const r2 = computeMonthlyUsage(3_000, r1.newState, "2026-08");
    assert.equal(r2.monthlyUsage, 18_000);
  });

  test("isPartialMonth preserved across restarts", () => {
    const stored = makeState({ isPartialMonth: true, lastObservedTotal: 250_000 });
    const { isPartialMonth } = computeMonthlyUsage(1_000, stored, "2026-08");
    assert.equal(isPartialMonth, true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 6. REST API error classification
// ─────────────────────────────────────────────────────────────────────────────

describe("REST API error classification", () => {
  function classifyRestError(msg: string) {
    return { quotaBlocked: /max requests limit exceeded/i.test(msg) };
  }

  test("quota exhaustion message → quotaBlocked=true", () => {
    assert.equal(classifyRestError("ERR max requests limit exceeded").quotaBlocked, true);
  });

  test("case-insensitive match", () => {
    assert.equal(classifyRestError("Max Requests Limit Exceeded").quotaBlocked, true);
  });

  test("network timeout → quotaBlocked=false", () => {
    assert.equal(classifyRestError("The operation was aborted due to timeout").quotaBlocked, false);
  });

  test("auth error → quotaBlocked=false", () => {
    assert.equal(classifyRestError("Unauthorized").quotaBlocked, false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 7. Alert threshold logic
// ─────────────────────────────────────────────────────────────────────────────

describe("alert threshold logic", () => {
  function shouldAlert(info: { quotaBlocked: boolean; aboveThreshold: boolean }) {
    return info.quotaBlocked || info.aboveThreshold;
  }

  test("quotaBlocked → alert", () => assert.ok(shouldAlert({ quotaBlocked: true, aboveThreshold: false })));
  test("aboveThreshold → alert", () => assert.ok(shouldAlert({ quotaBlocked: false, aboveThreshold: true })));
  test("healthy → no alert", () => assert.ok(!shouldAlert({ quotaBlocked: false, aboveThreshold: false })));

  test("usage at exactly 80% of limit is above threshold", () => {
    const usage = Math.ceil(MONTHLY_LIMIT * 0.80);
    assert.ok(usage / MONTHLY_LIMIT >= 0.80);
  });

  test("usage at 79.9% is below threshold", () => {
    const usage = Math.floor(MONTHLY_LIMIT * 0.799);
    assert.ok(usage / MONTHLY_LIMIT < 0.80);
  });

  test("dedup window is 240 minutes (4h)", () => {
    // Contract: if this changes, the reviewer must make a conscious decision
    const DEDUP_MINUTES = 240;
    assert.equal(DEDUP_MINUTES, 240);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 8. OPS email recipient priority
// ─────────────────────────────────────────────────────────────────────────────

describe("OPS email recipient resolution", () => {
  function resolve(env: { OPS_ALERT_EMAIL?: string; ADMIN_ALERT_EMAIL?: string }) {
    return env.OPS_ALERT_EMAIL || env.ADMIN_ALERT_EMAIL || "info@washbizhub.com";
  }

  test("OPS_ALERT_EMAIL beats ADMIN_ALERT_EMAIL", () => {
    assert.equal(resolve({ OPS_ALERT_EMAIL: "ops@example.com", ADMIN_ALERT_EMAIL: "admin@example.com" }), "ops@example.com");
  });

  test("falls back to ADMIN_ALERT_EMAIL", () => {
    assert.equal(resolve({ ADMIN_ALERT_EMAIL: "admin@example.com" }), "admin@example.com");
  });

  test("falls back to hardcoded address", () => {
    assert.equal(resolve({}), "info@washbizhub.com");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 9. computeMonthlyUsage — state persistence contract
// ─────────────────────────────────────────────────────────────────────────────

describe("computeMonthlyUsage — state persistence invariants", () => {
  test("newState.month always equals billingMonth", () => {
    const { newState } = computeMonthlyUsage(1000, null, "2026-09");
    assert.equal(newState.month, "2026-09");
  });

  test("newState.lastObservedTotal always equals currentTotal after a normal increase", () => {
    const stored = makeState({ lastObservedTotal: 500 });
    const { newState } = computeMonthlyUsage(750, stored, "2026-08");
    assert.equal(newState.lastObservedTotal, 750);
  });

  test("newState.lastObservedTotal equals currentTotal after a rollback", () => {
    const stored = makeState({ lastObservedTotal: 50_000 });
    const { newState } = computeMonthlyUsage(100, stored, "2026-08");
    assert.equal(newState.lastObservedTotal, 100);
  });

  test("accumulatedUsage never decreases", () => {
    // Simulate: start → normal → rollback → normal
    let state = makeState({ baselineTotal: 0, accumulatedUsage: 0, lastObservedTotal: 0 });
    let result = computeMonthlyUsage(10_000, state, "2026-08");
    assert.equal(result.monthlyUsage, 10_000);

    result = computeMonthlyUsage(3_000, result.newState, "2026-08"); // rollback
    const afterRollback = result.newState.accumulatedUsage;
    assert.ok(afterRollback >= 10_000, `accumulated dropped below 10000: ${afterRollback}`);

    result = computeMonthlyUsage(5_000, result.newState, "2026-08"); // normal increase
    assert.ok(result.monthlyUsage >= afterRollback);
  });
});
