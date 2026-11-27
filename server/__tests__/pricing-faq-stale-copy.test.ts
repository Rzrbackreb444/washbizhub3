/**
 * REGRESSION GUARD — Task: "Catch stale 'Broker / Elite' or 'Day Pass' copy
 * returning to the pricing FAQ."
 *
 * The pricing FAQ was updated to use simplified Free Score / CLEANBI Score /
 * Pro tier language. These tests assert that old tier names can never silently
 * re-appear in the FAQ constant via a refactor or merge.
 *
 * Patterns are intentionally standalone so a partial phrase (e.g. just "Elite"
 * or just "Broker" used as a tier name) is also caught. The word-boundary
 * anchors preserve legitimate plural-noun use like "brokers" (which does not
 * have a word boundary after the final "r").
 *
 * Run: npx tsx --test server/__tests__/pricing-faq-stale-copy.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const PRICING_FILE = resolve("client/src/pages/pricing.tsx");

// Read the source file once.
const source = readFileSync(PRICING_FILE, "utf8");

// Extract just the FAQ constant block so we don't accidentally flag comments
// or surrounding code that legitimately mention legacy terms.
// The constant starts at `const FAQ = [` and ends at `];` on its own line.
const faqMatch = source.match(/const FAQ\s*=\s*\[[\s\S]*?\n\];/);
assert.ok(
  faqMatch,
  "Could not locate the `const FAQ` block in pricing.tsx — the guard regex needs updating if the constant was renamed or restructured."
);
const faqBlock = faqMatch[0];

// ─── banned strings ───────────────────────────────────────────────────────────
//
// Each pattern is checked against the full FAQ block.
//
// Rationale for word-boundary approach on Broker/Elite:
//   \bBroker\b (case-insensitive) matches "Broker" or "broker" as a full word
//   but NOT "brokers" (the plural common noun used legitimately in the FAQ
//   question "higher-volume options for brokers or chains").
//
// "Elite" has no common-noun plural form in the pricing context, so \bElite\b
// is sufficient to catch any tier-label re-introduction.

const BANNED: Array<{ pattern: RegExp; description: string }> = [
  {
    // Catches the combined phrase AND either half used as a tier label.
    pattern: /\bBroker\b/i,
    description:
      '"Broker" as a standalone tier label — retired tier name (plural "brokers" is still allowed)',
  },
  {
    pattern: /\bElite\b/i,
    description: '"Elite" — retired tier label',
  },
  {
    pattern: /Day Pass/i,
    description: '"Day Pass" — retired one-day access tier',
  },
  {
    pattern: /four[- ]tier/i,
    description: '"four tier" / "four-tier" — old four-tier framing (now three tiers)',
  },
];

for (const { pattern, description } of BANNED) {
  test(`FAQ must not contain ${description}`, () => {
    assert.ok(
      !pattern.test(faqBlock),
      `Stale copy found in the FAQ constant of pricing.tsx: ${description}. ` +
        `Remove or update the offending entry so it uses the current tier language ` +
        `(Free Score / CLEANBI Score / Pro).`
    );
  });
}
