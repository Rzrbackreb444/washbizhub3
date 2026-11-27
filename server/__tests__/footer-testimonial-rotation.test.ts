/**
 * Footer testimonial rotation guard.
 *
 * Tests the exported production utility `selectTestimonialIndex` that
 * Footer.tsx calls at module-evaluation time.  By passing explicit timestamps
 * we verify the selection formula without needing to monkey-patch Date.now().
 *
 * Coverage:
 *  1. Weeks 0, 1, and 2 each resolve to the expected index.
 *  2. Every operator appears exactly once across a full N-week cycle.
 *  3. Each week's index points to a real entry with all required fields.
 *  4. A canonical-count guard catches an accidental add/remove before the
 *     cycle-coverage test can catch it.
 *
 * Run with: npx tsx --test server/__tests__/*.test.ts
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { OPERATOR_TESTIMONIALS, OperatorTestimonialSchema } from "../../client/src/lib/operator-testimonials.js";
import { WEEK_MS, selectTestimonialIndex } from "../../client/src/lib/footer-testimonial-rotation.js";

// Midpoint of week N — avoids sensitivity to boundary rounding.
const week = (n: number) => n * WEEK_MS + WEEK_MS / 2;

// ── Index-selection tests ─────────────────────────────────────────────────────

test("footer rotation: week 0 selects testimonial index 0", () => {
  const idx = selectTestimonialIndex(week(0), OPERATOR_TESTIMONIALS.length);
  assert.strictEqual(
    idx,
    0,
    `Week 0 should select index 0 but got ${idx}. ` +
      "Check WEEK_MS or selectTestimonialIndex in footer-testimonial-rotation.ts."
  );
});

test("footer rotation: week 1 selects testimonial index 1", () => {
  const idx = selectTestimonialIndex(week(1), OPERATOR_TESTIMONIALS.length);
  assert.strictEqual(
    idx,
    1,
    `Week 1 should select index 1 but got ${idx}.`
  );
});

test("footer rotation: week 2 selects testimonial index 2", () => {
  const idx = selectTestimonialIndex(week(2), OPERATOR_TESTIMONIALS.length);
  assert.strictEqual(
    idx,
    2,
    `Week 2 should select index 2 but got ${idx}.`
  );
});

// ── Cycle coverage ────────────────────────────────────────────────────────────

test("footer rotation: all testimonials appear exactly once across a full cycle", () => {
  const count = OPERATOR_TESTIMONIALS.length;
  assert.ok(
    count >= 2,
    `OPERATOR_TESTIMONIALS must contain at least 2 entries for rotation to be meaningful — found ${count}.`
  );

  const seen = new Set<number>();
  for (let w = 0; w < count; w++) {
    seen.add(selectTestimonialIndex(week(w), count));
  }

  assert.strictEqual(
    seen.size,
    count,
    `Only ${seen.size} of ${count} testimonials appear in a ${count}-week cycle. ` +
      "Indices seen: " + JSON.stringify([...seen].sort((a, b) => a - b)) + ". " +
      "The rotation math skips at least one entry — check selectTestimonialIndex."
  );
});

// ── Data integrity ────────────────────────────────────────────────────────────

test("footer rotation: each week index points to a defined testimonial with required fields", () => {
  const count = OPERATOR_TESTIMONIALS.length;
  for (let w = 0; w < count; w++) {
    const idx = selectTestimonialIndex(week(w), count);
    const t = OPERATOR_TESTIMONIALS[idx];
    assert.ok(
      t !== undefined,
      `Week ${w} produced index ${idx} which is out of bounds (array length ${count}).`
    );
    for (const field of ["quote", "name", "location", "role", "initials", "color"] as const) {
      assert.ok(
        typeof t[field] === "string" && t[field].trim().length > 0,
        `Testimonial at index ${idx} (week ${w}) has an empty or missing '${field}' field.`
      );
    }
  }
});

// ── Schema validation ─────────────────────────────────────────────────────────
// Runs the Zod schema against every entry in OPERATOR_TESTIMONIALS so CI fails
// immediately if a field is added with a missing or wrong-typed value.

test("footer rotation: every OPERATOR_TESTIMONIALS entry passes the Zod schema", () => {
  const results = OPERATOR_TESTIMONIALS.map((entry, i) => {
    const result = OperatorTestimonialSchema.safeParse(entry);
    if (!result.success) {
      return `Entry ${i}: ${result.error.issues.map((iss) => `${iss.path.join(".")}: ${iss.message}`).join("; ")}`;
    }
    return null;
  }).filter(Boolean);

  assert.deepStrictEqual(
    results,
    [],
    `Schema validation failed for ${results.length} testimonial(s):\n${results.join("\n")}`
  );
});

// ── Canonical count guard ─────────────────────────────────────────────────────
// Encodes the expected entry count so CI flags an accidental add or remove
// before the cycle-coverage test has a chance to surface it.

test("footer rotation: OPERATOR_TESTIMONIALS currently has exactly 3 entries", () => {
  assert.strictEqual(
    OPERATOR_TESTIMONIALS.length,
    3,
    `Expected 3 testimonials but found ${OPERATOR_TESTIMONIALS.length}. ` +
      "If you intentionally added or removed an entry, update this expected count " +
      "and verify the rotation cycle test above still passes."
  );
});
