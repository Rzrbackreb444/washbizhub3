/**
 * Pricing page tier-matrix regression test.
 *
 * Guards against the pricing page reverting to the old
 * Free / Pro / Broker-Elite subscription layout.
 *
 * The current layout is:
 *   - card-tier-free   (Free Score)
 *   - card-tier-score  (CLEANBI Score — $39 / $79 one-time)
 *   - card-tier-pro    (Pro unlimited subscription)
 *
 * "card-tier-business" (the old Broker/Elite card) must NOT appear.
 *
 * Strategy: read the source file statically and extract only the tier-matrix
 * section (between the opening <section data-testid="section-tier-matrix"> and
 * its matching closing </section>). No live server required — runs as part of
 * the standard test suite:
 *   npx tsx --test server/__tests__/*.test.ts
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const PRICING_PATH = resolve("client/src/pages/pricing.tsx");

/**
 * Extract the JSX source of the element whose opening tag contains
 * `data-testid="section-tier-matrix"`.
 *
 * Algorithm:
 *  1. Locate the marker attribute in the source.
 *  2. Walk *back* to find the `<section` that owns the marker.
 *  3. Scan forward from that opening tag, tracking JSX <section> nesting
 *     depth, and stop at the matching </section>.
 */
function loadTierMatrixSection(): string {
  const src = readFileSync(PRICING_PATH, "utf-8");

  const marker = 'data-testid="section-tier-matrix"';
  const markerIdx = src.indexOf(marker);
  assert.notEqual(
    markerIdx,
    -1,
    `data-testid="section-tier-matrix" not found in ${PRICING_PATH} — ` +
      "the tier-matrix section may have been removed or renamed."
  );

  // Walk back to find the <section opening tag that contains the marker.
  const openingIdx = src.lastIndexOf("<section", markerIdx);
  assert.notEqual(
    openingIdx,
    -1,
    `Could not find a <section tag before data-testid="section-tier-matrix" in ${PRICING_PATH}`
  );

  // Scan forward from the opening <section, tracking nesting depth.
  // depth starts at 0; hitting <section increments it; </section decrements it.
  // When depth returns to 0, we've found the matching closing tag.
  let depth = 0;
  let i = openingIdx;
  while (i < src.length) {
    if (
      src.startsWith("<section", i) &&
      // Ensure it's a tag, not a word like <sections (must be followed by space or >)
      (src[i + 8] === " " || src[i + 8] === "\n" || src[i + 8] === ">")
    ) {
      depth++;
      i += 8;
    } else if (src.startsWith("</section", i)) {
      depth--;
      if (depth === 0) {
        const endIdx = src.indexOf(">", i) + 1;
        return src.slice(openingIdx, endIdx);
      }
      i += 9;
    } else {
      i++;
    }
  }

  // Fell off the end — return from opening to EOF so assertions below can
  // still fire (they will fail with a meaningful message).
  return src.slice(openingIdx);
}

let matrixHtml: string;

try {
  matrixHtml = loadTierMatrixSection();
} catch (err: any) {
  test("pricing tier matrix: source file is readable and section is present", () => {
    assert.fail(`Could not load tier-matrix section: ${err.message}`);
  });
  process.exit(1);
}

// ── sanity: extraction captured the section boundaries ────────────────────────

test('tier matrix: extracted region starts with the opening <section tag', () => {
  assert.ok(
    matrixHtml.startsWith("<section"),
    "Extracted region should start with a <section tag — check the extractor."
  );
});

test('tier matrix: extracted region ends with </section>', () => {
  assert.ok(
    matrixHtml.trimEnd().endsWith("</section>"),
    "Extracted region should end with </section> — check the extractor."
  );
});

// ── required cards ────────────────────────────────────────────────────────────

test('tier matrix: contains card-tier-free (Free Score card)', () => {
  assert.ok(
    matrixHtml.includes('data-testid="card-tier-free"'),
    'Expected data-testid="card-tier-free" inside section-tier-matrix — ' +
      "the Free Score tier card is missing."
  );
});

test('tier matrix: contains card-tier-score (CLEANBI Score card)', () => {
  assert.ok(
    matrixHtml.includes('data-testid="card-tier-score"'),
    'Expected data-testid="card-tier-score" inside section-tier-matrix — ' +
      "the CLEANBI Score tier card is missing."
  );
});

test('tier matrix: contains card-tier-pro (Pro subscription card)', () => {
  assert.ok(
    matrixHtml.includes('data-testid="card-tier-pro"'),
    'Expected data-testid="card-tier-pro" inside section-tier-matrix — ' +
      "the Pro tier card is missing."
  );
});

// ── banned card ───────────────────────────────────────────────────────────────

test('tier matrix: does NOT contain card-tier-business (old Broker/Elite card)', () => {
  assert.ok(
    !matrixHtml.includes('data-testid="card-tier-business"'),
    'Found data-testid="card-tier-business" inside section-tier-matrix — ' +
      "the old Broker/Elite subscription card has been reintroduced. " +
      "Remove it or update this test if the pricing layout has intentionally changed."
  );
});

// ── exactly three tier cards ──────────────────────────────────────────────────

test('tier matrix: contains exactly three tier cards (free, score, pro)', () => {
  const cardMatches = [...matrixHtml.matchAll(/data-testid="card-tier-[^"]+"/g)];
  const ids = cardMatches.map((m) => m[0]);
  assert.deepEqual(
    ids.sort(),
    [
      'data-testid="card-tier-free"',
      'data-testid="card-tier-pro"',
      'data-testid="card-tier-score"',
    ],
    `Expected exactly the three canonical tier cards but found: ${ids.join(", ")}`
  );
});
