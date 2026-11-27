/**
 * Homepage testimonial carousel guard.
 *
 * The homepage renders every entry in OPERATOR_TESTIMONIALS directly —
 * no index selection, no rotation — so a single missing or empty field
 * will show `undefined` in the carousel until someone notices in production.
 *
 * This file runs the Zod schema against the full array at CI time so that
 * adding a broken entry fails the build immediately, before the page ships.
 *
 * Coverage:
 *  1. Every entry passes `OperatorTestimonialSchema.safeParse` — catches
 *     wrong types, missing keys, and empty strings in one shot.
 *  2. Every required string field is non-empty for each entry — belt-and-
 *     suspenders check that mirrors what the carousel render relies on.
 *  3. A canonical-count guard encodes the expected number of carousel cards
 *     so an accidental add or remove is flagged before the layout shifts.
 *
 * Run with: npx tsx --test server/__tests__/*.test.ts
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  OPERATOR_TESTIMONIALS,
  OperatorTestimonialSchema,
} from "../../client/src/lib/operator-testimonials.js";

const REQUIRED_FIELDS = [
  "quote",
  "name",
  "location",
  "role",
  "initials",
  "color",
] as const;

// ── Zod schema validation ─────────────────────────────────────────────────────
// One parse per entry; collect all failures so a developer sees every broken
// field in a single CI run rather than one at a time.

test("homepage carousel: every OPERATOR_TESTIMONIALS entry passes the Zod schema", () => {
  const failures = OPERATOR_TESTIMONIALS.map((entry, i) => {
    const result = OperatorTestimonialSchema.safeParse(entry);
    if (!result.success) {
      const issues = result.error.issues
        .map((iss) => `${iss.path.join(".")}: ${iss.message}`)
        .join("; ");
      return `Entry ${i} (${(entry as Record<string, unknown>).name ?? "unnamed"}): ${issues}`;
    }
    return null;
  }).filter(Boolean);

  assert.deepStrictEqual(
    failures,
    [],
    `Zod validation failed for ${failures.length} testimonial(s) used by the homepage carousel:\n` +
      failures.join("\n") +
      "\nFix the listed fields in client/src/lib/operator-testimonials.ts before shipping."
  );
});

// ── Field-level non-empty check ───────────────────────────────────────────────
// Redundant with the schema but produces a precise per-field failure message
// that matches what the carousel render would silently show as `undefined`.

test("homepage carousel: no entry has an empty or whitespace-only field", () => {
  const failures: string[] = [];

  OPERATOR_TESTIMONIALS.forEach((entry, i) => {
    for (const field of REQUIRED_FIELDS) {
      const value = (entry as Record<string, unknown>)[field];
      if (typeof value !== "string" || value.trim().length === 0) {
        failures.push(
          `Entry ${i} (${(entry as Record<string, unknown>).name ?? "unnamed"}): ` +
            `field '${field}' is ${value === undefined ? "missing" : JSON.stringify(value)}`
        );
      }
    }
  });

  assert.deepStrictEqual(
    failures,
    [],
    `Homepage carousel entries have empty/missing fields:\n${failures.join("\n")}`
  );
});

// ── Canonical count guard ─────────────────────────────────────────────────────
// Encodes the expected number of cards so layout regressions (adding a card
// without updating the grid) are caught before the homepage ships.

test("homepage carousel: OPERATOR_TESTIMONIALS currently has exactly 3 entries", () => {
  assert.strictEqual(
    OPERATOR_TESTIMONIALS.length,
    3,
    `Expected 3 testimonials for the homepage carousel but found ${OPERATOR_TESTIMONIALS.length}. ` +
      "If you intentionally added or removed an entry, update this expected count " +
      "and verify the homepage carousel layout accommodates the new number of cards."
  );
});
