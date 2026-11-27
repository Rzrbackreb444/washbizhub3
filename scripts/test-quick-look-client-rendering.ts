// Regression test: Quick Look buyers see the metrics they paid for — unblurred.
// Run: npx tsx scripts/test-quick-look-client-rendering.ts
// Exits non-zero on any failure so it can run in CI.
//
// Covers (task: client-rendering guard for Quick Look):
//  1. resolveCleanbiAccessLevel returns "quick_look" for all valid QL access
//     shapes so hasQuickLookAccess is true at render time.
//  2. The metrics grid gate in cleanbi-explorer.tsx includes hasQuickLookAccess
//     (buyers are never shown the blurred locked tile).
//  3. teaser-grade-locked only renders in the ELSE branch — when neither
//     hasAnalysisAccess nor hasQuickLookAccess is true.
//  4. section-quick-look-competitors is gated on hasQuickLookAccess.
//  5. The purchasePdfStatus UI block is only shown when status !== "none",
//     so Quick Look buyers (who always get "none") never see a PDF spinner.
//
// Why source assertions?  The component is too large and framer-motion-heavy
// to run in a headless jsdom environment without a full Vite build.  Verifying
// the conditional guard text in source is fast, deterministic, and catches any
// refactor that silently re-gates paid content — which is exactly the failure
// mode this test defends against.

import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import { resolveCleanbiAccessLevel } from "../shared/cleanbi-access";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let failures = 0;
function assert(cond: unknown, label: string): void {
  if (cond) console.log(`  PASS ${label}`);
  else { console.log(`  FAIL ${label}`); failures++; }
}

// ─── 1. resolveCleanbiAccessLevel unit tests ──────────────────────────────────

console.log("\n[1] resolveCleanbiAccessLevel — Quick Look inputs yield \"quick_look\"");

assert(
  resolveCleanbiAccessLevel({ hasAccess: true, accessType: "cleanbi_quick_look", entitlement: null }) === "quick_look",
  "accessType=cleanbi_quick_look → quick_look",
);
assert(
  resolveCleanbiAccessLevel({ hasAccess: true, accessType: "purchased_quick_look", entitlement: null }) === "quick_look",
  "accessType containing quick_look → quick_look",
);
assert(
  resolveCleanbiAccessLevel({ hasAccess: true, accessType: "purchased", entitlement: "quick_look" }) === "quick_look",
  "entitlement=quick_look → quick_look (wins over purchased accessType)",
);
assert(
  resolveCleanbiAccessLevel({ hasAccess: true, accessType: "token", entitlement: "quick_look" }) === "quick_look",
  "entitlement=quick_look wins over token accessType",
);

console.log("\n[2] resolveCleanbiAccessLevel — full-report inputs yield \"full\"");

assert(
  resolveCleanbiAccessLevel({ hasAccess: true, accessType: "purchased", entitlement: "full_report" }) === "full",
  "entitlement=full_report → full",
);
assert(
  resolveCleanbiAccessLevel({ hasAccess: true, accessType: "admin", entitlement: null }) === "full",
  "accessType=admin → full",
);
assert(
  resolveCleanbiAccessLevel({ hasAccess: true, accessType: "pro_subscription", entitlement: null }) === "full",
  "accessType=pro_subscription → full",
);
assert(
  resolveCleanbiAccessLevel({ hasAccess: true, accessType: "token", entitlement: null }) === "full",
  "accessType=token (no quick_look entitlement) → full",
);

console.log("\n[3] resolveCleanbiAccessLevel — no-access inputs yield \"none\"");

assert(
  resolveCleanbiAccessLevel(null) === "none",
  "null → none",
);
assert(
  resolveCleanbiAccessLevel(undefined) === "none",
  "undefined → none",
);
assert(
  resolveCleanbiAccessLevel({ hasAccess: false, accessType: "purchased" }) === "none",
  "hasAccess=false → none regardless of accessType",
);
assert(
  resolveCleanbiAccessLevel({}) === "none",
  "empty object (no hasAccess field) → none",
);

// ─── 2. Source-structure assertions ───────────────────────────────────────────
// The render block was split into named section components in client/src/components/cleanbi/.
// We scan across the page file AND all component files so the guards are found
// regardless of which file they live in.  Proximity checks (within N lines) are
// evaluated per-file so a match in one file is never falsely "near" a match in
// another file.

const cleanbiDir = path.resolve(__dirname, "../client/src/components/cleanbi");
const explorerPath = path.resolve(__dirname, "../client/src/pages/cleanbi-explorer.tsx");

const cleanbiFiles: string[] = [explorerPath];
for (const f of fs.readdirSync(cleanbiDir)) {
  if (f.endsWith(".tsx") || f.endsWith(".ts")) {
    cleanbiFiles.push(path.join(cleanbiDir, f));
  }
}

// Combined source for simple existence checks (no proximity).
const src = cleanbiFiles.map(f => fs.readFileSync(f, "utf8")).join("\n");

// Per-file line arrays for proximity checks.
const fileLineSets: { file: string; lines: string[] }[] = cleanbiFiles.map(f => ({
  file: f,
  lines: fs.readFileSync(f, "utf8").split("\n"),
}));

// Unified lines array for simple findLine (existence only, not proximity).
const lines = src.split("\n");

// Helper: find the line index (0-based) of the first match after `from` in `lines`.
function findLine(pattern: RegExp | string, from = 0): number {
  const re = typeof pattern === "string" ? new RegExp(pattern) : pattern;
  for (let i = from; i < lines.length; i++) {
    if (re.test(lines[i])) return i;
  }
  return -1;
}

// Per-file search: returns { fileLines, lineIdx } of the first match in any file,
// or null if not found.
function findLineInFiles(pattern: RegExp | string): { fileLines: string[]; lineIdx: number } | null {
  const re = typeof pattern === "string" ? new RegExp(pattern) : pattern;
  for (const { lines: fileLines } of fileLineSets) {
    for (let i = 0; i < fileLines.length; i++) {
      if (re.test(fileLines[i])) return { fileLines, lineIdx: i };
    }
  }
  return null;
}

console.log("\n[4] Metrics grid gate includes hasQuickLookAccess");

// The paid metrics grid (population/income/competitor/percentile) is uniquely
// identified by a "Population" stat label.  We find ANY occurrence of "Population"
// (across all component files) that has a hasAnalysisAccess || hasQuickLookAccess
// gate within 25 lines before it — guarding against multiple files that use the
// same label string (e.g. demo previews that never gate on access level).
const gateRe = /hasAnalysisAccess\s*\|\|\s*hasQuickLookAccess/;
const populationRe = /"Population"/;

let metricsFileLines: string[] = [];
let metricsGateLineIdx = -1;
let foundPopulation = false;

outer: for (const { lines: fileLines } of fileLineSets) {
  for (let i = 0; i < fileLines.length; i++) {
    if (!populationRe.test(fileLines[i])) continue;
    foundPopulation = true;
    // Scan backwards within the same file up to 25 lines for the gate.
    const start = Math.max(0, i - 25);
    for (let g = i; g >= start; g--) {
      if (gateRe.test(fileLines[g])) {
        metricsFileLines = fileLines;
        metricsGateLineIdx = g;
        break outer;
      }
    }
  }
}

assert(foundPopulation, '"Population" stat label found in file');
assert(
  metricsGateLineIdx >= 0,
  "hasAnalysisAccess || hasQuickLookAccess gate is within 25 lines before the metrics stat block",
);

console.log("\n[5] teaser-grade-locked only renders in the ELSE branch");

// teaser-grade-locked is the blurred lock overlay quick-look buyers must NOT see.
// It must appear AFTER a "} else {" / ternary-else in the same file as the gate.
const lockedMatch = findLineInFiles(/data-testid="teaser-grade-locked"/);
assert(lockedMatch !== null, "teaser-grade-locked test-id exists in file");

if (lockedMatch && metricsGateLineIdx >= 0) {
  const { fileLines: lockedFileLines, lineIdx: lockedLineIdx } = lockedMatch;
  // Must be in the same file as the gate, and after it.
  const sameFile = lockedFileLines === metricsFileLines;
  assert(
    sameFile && lockedLineIdx > metricsGateLineIdx,
    "teaser-grade-locked appears AFTER the OR-gate (i.e. in the else branch)",
  );
  if (sameFile) {
    // Between the gate line and the locked tile there must be an else-style boundary.
    const snippet = lockedFileLines.slice(metricsGateLineIdx, lockedLineIdx + 1).join("\n");
    const hasElseBoundary = /\)\s*:\s*\(/.test(snippet) || /\}\s*else\s*\{/.test(snippet);
    assert(
      hasElseBoundary,
      "an else boundary (') : (' or '} else {') separates the gate from teaser-grade-locked",
    );
  }
}

console.log("\n[6] section-quick-look-competitors is gated on hasQuickLookAccess");

// The wrapper div bearing this test-id must be inside a conditional that
// checks hasQuickLookAccess — not rendered unconditionally or under a
// hasAnalysisAccess-only gate (which full-report buyers would trip).
const qlCompMatch = findLineInFiles(/data-testid="section-quick-look-competitors"/);
assert(qlCompMatch !== null, "section-quick-look-competitors test-id exists in file");

if (qlCompMatch) {
  const { fileLines: qlFileLines, lineIdx: qlLineIdx } = qlCompMatch;
  // Scan back up to 30 lines within the same file for a hasQuickLookAccess check.
  const lookback = qlFileLines.slice(Math.max(0, qlLineIdx - 30), qlLineIdx).join("\n");
  assert(
    /hasQuickLookAccess/.test(lookback),
    "section-quick-look-competitors is preceded by a hasQuickLookAccess condition within 30 lines",
  );
  // Also verify at least one quick-look-competitor-N row test-id exists nearby.
  const lookahead = qlFileLines.slice(qlLineIdx, qlLineIdx + 40).join("\n");
  assert(
    /quick-look-competitor-/.test(lookahead),
    "competitor row test-ids (quick-look-competitor-N) rendered inside the section",
  );
}

console.log("\n[7] purchasePdfStatus UI block only shows when !== \"none\"");

// The PDF download UI must be gated on purchasePdfStatus !== "none" so that
// Quick Look buyers — who always get status "none" from the API — never see
// a PDF spinner or download button.
const pdfUiLine = findLine(/purchasePdfStatus\s*!==\s*"none"/);
assert(
  pdfUiLine >= 0,
  'purchasePdfStatus !== "none" guard exists (PDF UI never shown to "none" buyers)',
);

// Quick Look buyers get status "none" — verify there is no branch that renders
// PDF UI unconditionally for purchasePdfStatus === "none".
const noneRenderMatch = src.match(/purchasePdfStatus\s*===\s*"none"\s*&&\s*[^)]{0,80}pdf/i);
assert(
  !noneRenderMatch,
  'no branch renders PDF content when purchasePdfStatus === "none"',
);

// ─── Summary ──────────────────────────────────────────────────────────────────

console.log(
  failures === 0
    ? "\nAll Quick Look client-rendering regression tests passed."
    : `\n${failures} failure(s).`,
);
process.exit(failures === 0 ? 0 : 1);
