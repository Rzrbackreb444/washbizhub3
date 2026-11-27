/**
 * Create a pricing experiment from the command line.
 *
 * Usage:
 *   npx tsx scripts/create-pricing-experiment.ts <slug>
 *
 * Edits the experiment definition below in code, runs the script, then flip
 * status='active' via either the admin UI or this SQL:
 *   UPDATE pricing_experiments SET status='active' WHERE slug='<slug>';
 *
 * Always start with status='draft' so the variant + price-id wiring can be
 * sanity-checked before traffic gets bucketed.
 */
import { db } from "../server/db";
import { pricingExperiments, pricingExperimentVariants } from "../shared/schema";
import { eq } from "drizzle-orm";

const slug = process.argv[2];
if (!slug) {
  console.error("usage: tsx scripts/create-pricing-experiment.ts <slug>");
  process.exit(1);
}

async function main() {
  const existing = await db.select().from(pricingExperiments).where(eq(pricingExperiments.slug, slug)).limit(1);
  if (existing.length > 0) {
    console.error(`Experiment ${slug} already exists (id=${existing[0].id}).`);
    process.exit(1);
  }

  // ============================================================================
  // EDIT BELOW for each new experiment.
  //
  // Example: test Pro monthly at $129 vs control $149. Stripe price IDs MUST
  // exist in your Stripe account before flipping status='active' — otherwise
  // checkouts in the treatment cohort will fail. Set displayCents to match
  // the price the env Stripe price ID will charge.
  // ============================================================================
  const experiment = {
    slug,
    name: "Pro monthly: $149 control vs $129 test",
    description: "Test if a $20/mo discount on Pro monthly improves paid conversion enough to lift RPV.",
    status: "draft" as const,
    surfaces: ["pricing_page"],
    primaryMetric: "checkout_paid_rate",
  };

  const variants = [
    {
      slug: "control",
      label: "Control — $149/mo",
      weight: 50,
      overrides: {}, // empty -> base TIERS + env Stripe price IDs
    },
    {
      slug: "test_129",
      label: "Test — $129/mo",
      weight: 50,
      overrides: {
        pro: {
          month: {
            displayCents: 12900,
            // IMPORTANT: replace with the real Stripe price ID for $129/mo
            // before flipping status='active'. Leaving it as the env default
            // would charge $149 while showing $129 — refund city.
            stripePriceId: process.env.STRIPE_TEST_PRO_MONTHLY_129_PRICE_ID,
          },
        },
      },
    },
  ];

  const totalWeight = variants.reduce((s, v) => s + v.weight, 0);
  if (totalWeight !== 100) throw new Error(`weights must sum to 100, got ${totalWeight}`);

  const [created] = await db.insert(pricingExperiments).values(experiment).returning();
  await db.insert(pricingExperimentVariants).values(variants.map((v) => ({ ...v, experimentId: created.id })));

  console.log(`Created experiment id=${created.id} slug=${slug} (status=draft)`);
  console.log(`  Variants: ${variants.map((v) => `${v.slug}@${v.weight}%`).join(", ")}`);
  console.log(`  Activate when ready:`);
  console.log(`    UPDATE pricing_experiments SET status='active' WHERE id=${created.id};`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
