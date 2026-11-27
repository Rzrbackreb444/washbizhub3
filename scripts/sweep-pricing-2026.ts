/**
 * 2026 pricing sweep — replace legacy price strings with new SoT prices
 * across user-facing UI, emails, SEO meta, and component copy.
 *
 * NEW PRICES:
 *   Pro $149/mo, $1,490/yr  (was $79/mo, $799/yr — annual-equiv $59/mo)
 *   Memo $99 one-time       (was $249)
 *   Annual savings: $298/yr (was $252/yr)
 *   5 memos/mo bundled value: $495 (was $1,245)
 *
 * EXCLUDES: SoT, pivot scripts, seed blog content, pricing.tsx (already done),
 * stripe-catalog-sync, GRANDFATHER constants, and any line literally about
 * "legacy" / "grandfather" pricing.
 */
import { readFileSync, writeFileSync } from "fs";
import { execSync } from "child_process";

const EXCLUDE_FILES = new Set([
  "shared/subscription-tiers.ts",
  "client/src/pages/pricing.tsx",
  "server/stripe-catalog-sync.ts",
  "scripts/sweep-pricing-2026.ts",
]);
const EXCLUDE_PREFIXES = ["scripts/", "server/seed-", "node_modules/", ".local/", "attached_assets/"];

// Substitutions — order matters (longest first to avoid partial overwrites).
const SUBS: Array<[RegExp, string]> = [
  // 5-memo Pro value (5 × $249 = $1,245 → 5 × $99 = $495)
  [/\$1,245\/MO IN MEMOS/g, "$495/MO IN MEMOS"],
  [/\$1,245\/yr value/g, "$495/yr value"],
  [/\$1,245/g, "$495"],
  // Annual savings ($708/yr was 12×$59 = $708, new $1,490)
  [/\$708\/yr/g, "$1,490/yr"],
  [/\$708\/year/g, "$1,490/year"],
  [/Save \$252\/year/g, "Save $298/year"],
  [/save \$252\/year/g, "save $298/year"],
  [/\$252\/year/g, "$298/year"],
  // Pro annual price
  [/\$799\/yr/g, "$1,490/yr"],
  [/\$799\/year/g, "$1,490/year"],
  [/\$799 \/yr/g, "$1,490/yr"],
  [/\$799\/annual/g, "$1,490/annual"],
  [/\$799 annual/g, "$1,490 annual"],
  // Pro annual-equivalent monthly ($59 = $708/12)
  [/\$59\/mo annual/g, "$124/mo annual"],
  [/\$59\/month annual/g, "$124/month annual"],
  [/\$59\/mo with annual/g, "$124/mo with annual"],
  [/\$59\/mo \(/g, "$124/mo ("],
  [/— \$59\/mo/g, "— $124/mo"],
  [/- \$59\/mo/g, "- $124/mo"],
  // Pro monthly
  [/\$79\/mo/g, "$149/mo"],
  [/\$79\/month/g, "$149/month"],
  [/\$79 \/month/g, "$149 /month"],
  [/\$79 \/mo/g, "$149 /mo"],
  // Memo one-time (only when clearly Memo context — match common phrasings)
  [/\$249 memo/g, "$99 memo"],
  [/\$249 Memo/g, "$99 Memo"],
  [/\$249 once/g, "$99 once"],
  [/\$249 one-time/g, "$99 one-time"],
  [/\$249 ask/g, "$99 ask"],
  [/\$249 — /g, "$99 — "],
  [/, \$249\./g, ", $99."],
  [/, \$249,/g, ", $99,"],
  [/Memo · \$249/g, "Memo · $99"],
  [/memo · \$249/g, "memo · $99"],
  [/Memo — \$249/g, "Memo — $99"],
  [/memo — \$249/g, "memo — $99"],
  [/Memo \$249/g, "Memo $99"],
  [/the \$249 memo/g, "the $99 memo"],
  [/at the \$249 memo/g, "at the $99 memo"],
  [/the \$249 ask/g, "the $99 ask"],
  [/whether \$249 is/g, "whether $99 is"],
  [/if \$249 is/g, "if $99 is"],
  [/buy a single memo at \$249/g, "buy a single memo at $99"],
  [/single memo is \$249/g, "single memo is $99"],
  [/Generate the Full Memo — \$249/g, "Generate the Full Memo — $99"],
  [/Get Your Memo — \$249/g, "Get Your Memo — $99"],
  [/Get the memo · \$249/g, "Get the memo · $99"],
  [/get the memo · \$249/g, "get the memo · $99"],
  [/actual \$249 memo/g, "actual $99 memo"],
  [/the \$249 [Mm]emo/g, "the $99 memo"],
  [/\$249 detailed/g, "$99 detailed"],
  [/\$249 one\-shot/g, "$99 one-shot"],
  // Standalone $79 in price-display HTML/JSX patterns
  [/>\$79</g, ">$149<"],
  [/'\$79'/g, "'$149'"],
  [/"\$79"/g, '"$149"'],
  [/price: "\$79"/g, 'price: "$149"'],
  [/price: '\$79'/g, "price: '$149'"],
  [/Start with \$79/g, "Start with $149"],
  [/Pro at \$79/g, "Pro at $149"],
  [/PRO — \$79/g, "PRO — $149"],
  [/Pro — \$79/g, "Pro — $149"],
  [/Go Pro — \$79/g, "Go Pro — $149"],
  [/Pro \$79/g, "Pro $149"],
  [/Your \$79 /g, "Your $149 "],
  [/your \$79\/month/g, "your $149/month"],
  [/your \$79 /g, "your $149 "],
  [/Pro\(\$79\/mo\)/g, "Pro($149/mo)"],
  // AAdvantage member math line: "$79 Becomes $0"
  [/Your \$79 Becomes/g, "Your $149 Becomes"],
];

// LINE-LEVEL skip if line mentions grandfather/legacy explicitly.
const LINE_SKIP_RE = /grandfather|legacy.*(price|pro|memo)|GRANDFATHER_/i;

function listFiles(): string[] {
  const out = execSync(
    `git ls-files | grep -E '\\.(ts|tsx|js|jsx)$'`,
    { encoding: "utf8" }
  );
  return out
    .trim()
    .split("\n")
    .filter((f) => {
      if (EXCLUDE_FILES.has(f)) return false;
      if (EXCLUDE_PREFIXES.some((p) => f.startsWith(p))) return false;
      return true;
    });
}

const apply = process.argv.includes("--apply");
const files = listFiles();
let totalChanges = 0;
const fileChanges: Array<{ file: string; count: number }> = [];

for (const file of files) {
  let src: string;
  try {
    src = readFileSync(file, "utf8");
  } catch {
    continue;
  }
  const lines = src.split("\n");
  let fileCount = 0;
  const newLines = lines.map((line) => {
    if (LINE_SKIP_RE.test(line)) return line;
    let next = line;
    for (const [re, rep] of SUBS) {
      const m = next.match(re);
      if (m) {
        fileCount += m.length;
        next = next.replace(re, rep);
      }
    }
    return next;
  });
  if (fileCount > 0) {
    totalChanges += fileCount;
    fileChanges.push({ file, count: fileCount });
    if (apply) writeFileSync(file, newLines.join("\n"));
  }
}

fileChanges.sort((a, b) => b.count - a.count);
for (const { file, count } of fileChanges) {
  console.log(`${count.toString().padStart(4)}  ${file}`);
}
console.log(
  `\n${apply ? "APPLIED" : "DRY-RUN"}: ${totalChanges} substitutions across ${fileChanges.length} files`
);
console.log(apply ? "" : "Run with --apply to write changes.");
