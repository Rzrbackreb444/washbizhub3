/**
 * CTR-offender title/meta rewrite — 2026-05.
 *
 * Targets the top page-level CTR offenders identified by
 * scripts/gsc-ctr-offenders.ts (90d GSC pull): blog posts ranking page 1
 * (pos 5-10) with 0 clicks because AI Overview / featured snippets are
 * eating the click. New titles:
 *   1. Include "2025-2026" (or relevant year range) to win partial match.
 *   2. Lead with the specific dollar/number that beats the AI summary.
 *   3. Use exact-match wording from the top GSC query for that page.
 *
 * Run with --apply to commit. Default is dry-run.
 */
import { db } from "../server/db";
import { blogPosts } from "../shared/schema";
import { eq } from "drizzle-orm";

type Rewrite = {
  slug: string;
  metaTitle: string;
  metaDescription: string;
  reason: string;
};

const REWRITES: Rewrite[] = [
  {
    slug: "laundromat-valuation-guide-2026",
    metaTitle: "Laundromat Valuation Multiples 2025-2026: 2.5x–4.5x SDE (Real Comps)",
    metaDescription:
      "What a laundromat is actually worth in 2025-2026 — SDE multiples by store size (2.5x–4.5x), worked dollar examples from real deals, 5 red flags that drop value 20%. Free valuation tool.",
    reason: "top query 'laundromat business valuation multiples 2025 2026' pos 4-5, 56 imp, 0 clicks",
  },
  {
    slug: "laundromat-financing-loans-guide-2026",
    metaTitle: "Laundromat Financing 2025-2026: SBA at 10% Down vs 7 Other Paths",
    metaDescription:
      "Real 2025-2026 lender rates: SBA 7(a) at 10% down, equipment leasing 7–9%, seller notes, USDA, ROBS. 7 funding paths compared with monthly payment examples. Free underwriting checklist.",
    reason: "pos 8.3, 3098 imp, 0 clicks — all queries are 'how to finance a laundromat' variants",
  },
  {
    slug: "laundromat-17-location-factors-site-selection-2026",
    metaTitle: "Laundromat Site Selection: 17 Factors Brokers Score Before Bidding (2026)",
    metaDescription:
      "The 17 location factors pro buyers score before making an offer — renter density, water rates, competition radius, daypart traffic. Run all 17 free in 60 seconds with CLEANBI.",
    reason: "pos 6.0, 891 imp, 0 clicks — 'laundromat site selection' query intent match",
  },
  {
    slug: "laundromat-due-diligence-checklist-2026",
    metaTitle: "Laundromat Due Diligence Checklist 2026: 47 Items + Free PDF",
    metaDescription:
      "Free 47-item buyer checklist before you sign the LOI: equipment age audit, lease trap detection, utility surprises, financial red flags. Print it, take it to the walk-through.",
    reason: "top query 'buying a laundromat checklist' / 'due diligence checklist for buying laundromat' — exact match",
  },
  {
    slug: "laundromat-due-diligence-guide-2026",
    metaTitle: "Laundromat Due Diligence 2026: 47 Questions Before You Sign",
    metaDescription:
      "The 47 questions every buyer must ask before signing — financial verification (rent rolls, utility bills, coin drops), lease red flags, equipment time bombs. From 15 years of real deals.",
    reason: "pos 8-10, 669 imp, 0 clicks — query intent same as checklist variant",
  },
  {
    slug: "wash-and-fold-laundry-business-guide-2026",
    metaTitle: "Wash & Fold Business 2025-2026: How Owners Add $5K–$10K/Month",
    metaDescription:
      "Turn your laundromat into a wash-and-fold profit machine in 2025-2026. Real pricing per pound, staffing ratios, turnaround SLAs — how operators add $5K–$10K/month without adding machines.",
    reason: "pos 5.5, 466 imp, 0 clicks — needs $ hook + year range",
  },
  {
    slug: "laundromat-insurance-complete-guide-2026",
    metaTitle: "Laundromat Insurance Cost 2025-2026: $2,500–$6,000/Year (Real Quotes)",
    metaDescription:
      "What laundromat insurance actually costs in 2025-2026: $2,500–$6,000/yr broken down by liability, property, BOP. Real quotes from a 3rd-gen owner, 4 ways to cut your premium.",
    reason: "pos 5-10 across many insurance long-tails — dollar amount in title kills AI Overview",
  },
  {
    slug: "laundromat-lease-negotiation-guide-2026",
    metaTitle: "Laundromat Lease Negotiation 2026: 12 Clauses That Kill Profit",
    metaDescription:
      "The 12 lease clauses that make or break laundromat profitability — real examples of bad language, exact counter-wording, and the 3 deal-breakers no operator should ever sign.",
    reason: "pos 5.5, 424 imp, 1 click — exact match for 'laundromat lease negotiation'",
  },
  {
    slug: "laundromat-location-selection-guide-2026",
    metaTitle: "Laundromat Location Selection 2026: 17-Factor Score (Used by 78K+ Pros)",
    metaDescription:
      "The 17-factor location scoring system 78K+ laundromat pros use before buying. Demographics, competition radius, traffic, income — score any address free in 60 seconds.",
    reason: "pos 5.9, 532 imp, 2 clicks — social proof + exact-match query",
  },
  {
    slug: "laundromat-first-year-operations-guide-2026",
    metaTitle: "First Year Owning a Laundromat: Month-by-Month Reality (2026)",
    metaDescription:
      "Month-by-month playbook for year 1 — revenue ramp, staffing mistakes that cost $20K, equipment surprises, real timeline to profitability. From a 3rd-gen operator.",
    reason: "pos 8.1, 477 imp, 0 clicks — needs concrete dollar hook",
  },
  {
    slug: "laundromat-water-utility-costs-reduce-2026",
    metaTitle: "Laundromat Water Cost 2026: $0.85–$1.40/Cycle (6 Fixes Cut Bills 30%)",
    metaDescription:
      "Real 2026 utility benchmarks: water $0.85–$1.40/cycle, gas, electric. Six fixes that cut bills 30% — tested in real stores by a 3rd-gen owner. Free utility audit calculator.",
    reason: "pos 7.1, 390 imp, 0 clicks — dollar/cycle in title kills AI Overview",
  },
  {
    slug: "laundromat-startup-costs-complete-guide-2026",
    metaTitle: "Laundromat Startup Costs 2025-2026: $200K–$750K (3 Real Budgets)",
    metaDescription:
      "Every cost to open a laundromat in 2025-2026 — equipment, build-out, permits, insurance, cash reserves. 3 real budget scenarios ($200K / $400K / $750K) with financing paths.",
    reason: "pos 12.9, 2326 imp, 5 clicks — pos drop needs stronger hook; dollar range wins",
  },
  {
    slug: "laundromat-insurance-complete-guide-2026", // dup omitted by upsert pattern below
    metaTitle: "Laundromat Insurance Cost 2025-2026: $2,500–$6,000/Year (Real Quotes)",
    metaDescription:
      "What laundromat insurance actually costs in 2025-2026: $2,500–$6,000/yr broken down by liability, property, BOP. Real quotes from a 3rd-gen owner, 4 ways to cut your premium.",
    reason: "dup-safe",
  },
];

const APPLY = process.argv.includes("--apply");

(async () => {
  console.log(`\n${"=".repeat(80)}`);
  console.log(`CTR offender rewrite — ${APPLY ? "APPLY" : "DRY RUN"}`);
  console.log(`${"=".repeat(80)}\n`);

  const seen = new Set<string>();
  let updated = 0;
  let skipped = 0;
  let missing = 0;

  for (const r of REWRITES) {
    if (seen.has(r.slug)) continue;
    seen.add(r.slug);

    const [existing] = await db
      .select({ id: blogPosts.id, metaTitle: blogPosts.metaTitle })
      .from(blogPosts)
      .where(eq(blogPosts.slug, r.slug))
      .limit(1);

    if (!existing) {
      console.log(`MISSING  ${r.slug}`);
      missing++;
      continue;
    }

    console.log(`${APPLY ? "UPDATE" : "WOULD "}  ${r.slug}`);
    console.log(`  old title: ${existing.metaTitle?.slice(0, 80) || "(none)"}`);
    console.log(`  new title: ${r.metaTitle}`);
    console.log(`  reason:    ${r.reason}`);
    console.log("");

    if (APPLY) {
      await db
        .update(blogPosts)
        .set({ metaTitle: r.metaTitle, metaDescription: r.metaDescription })
        .where(eq(blogPosts.slug, r.slug));
      updated++;
    } else {
      skipped++;
    }
  }

  console.log(`\n${"=".repeat(80)}`);
  console.log(`${APPLY ? `Applied ${updated} rewrites.` : `Dry-run: ${skipped} would update.`}  ${missing} slug(s) missing.`);
  console.log(`${"=".repeat(80)}\n`);
  process.exit(0);
})();
