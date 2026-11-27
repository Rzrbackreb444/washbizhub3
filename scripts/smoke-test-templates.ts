import { generateTemplatePDF, canGenerateTemplate, type BusinessPlanInputs } from "../server/services/template-generator";
import { TEMPLATE_PRODUCTS } from "../server/template-vault-routes";

type Tpl = { slug: string };

const STUB_INPUTS: Record<string, Record<string, unknown>> = {
  "business-plan-generator": {
    storeName: "Sunshine Laundry",
    location: "Austin, TX",
    storeType: "hybrid",
    machineCount: 50,
    projectedRevenue: 240000,
    purchasePrice: 400000,
    downPayment: 100000,
    targetMarket: "Renters and working families",
    missionStatement: "Reliable, well-lit, clean laundry every visit.",
    ownerName: "Jane Doe",
  } satisfies BusinessPlanInputs as Record<string, unknown>,
};

let failed = 0;
let skipped = 0;
let passed = 0;

const templates = TEMPLATE_PRODUCTS as readonly Tpl[];
console.log(`\nSmoke testing ${templates.length} templates...\n`);

function fmt(buf: Buffer | null): string {
  return buf ? `${(buf.length / 1024).toFixed(1)} KB` : "null";
}

for (const tpl of templates) {
  const slug = tpl.slug;
  if (!canGenerateTemplate(slug)) {
    console.log(`  SKIP  ${slug}  (no generator registered)`);
    skipped++;
    continue;
  }
  try {
    const full = generateTemplatePDF(slug, false);
    const preview = generateTemplatePDF(slug, true);
    if (!full || full.length < 1024) {
      console.error(`  FAIL  ${slug}  (full PDF empty or too small: ${full?.length ?? 0} bytes)`);
      failed++;
      continue;
    }
    if (!preview || preview.length < 1024) {
      console.error(`  FAIL  ${slug}  (preview PDF empty or too small: ${preview?.length ?? 0} bytes)`);
      failed++;
      continue;
    }

    // For input-driven generators, also exercise the populated path and
    // assert the output is materially different from the blank workbook.
    const stub = STUB_INPUTS[slug];
    if (stub) {
      const personalized = generateTemplatePDF(slug, false, stub);
      if (!personalized || personalized.length < 1024) {
        console.error(`  FAIL  ${slug}  (personalized PDF empty: ${personalized?.length ?? 0} bytes)`);
        failed++;
        continue;
      }
      if (personalized.length === full.length && personalized.equals(full)) {
        console.error(`  FAIL  ${slug}  (personalized PDF identical to blank workbook — inputs not applied)`);
        failed++;
        continue;
      }
      console.log(`  PASS  ${slug}  (full ${fmt(full)}, preview ${fmt(preview)}, personalized ${fmt(personalized)})`);
    } else {
      console.log(`  PASS  ${slug}  (full ${fmt(full)}, preview ${fmt(preview)})`);
    }
    passed++;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`  FAIL  ${slug}  →  ${msg}`);
    failed++;
  }
}

console.log(`\nResult: ${passed} passed, ${failed} failed, ${skipped} skipped (no generator)\n`);
process.exit(failed > 0 ? 1 : 0);
