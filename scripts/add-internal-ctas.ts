import { db } from "../server/db";
import { blogPosts } from "../shared/schema";
import { eq, sql } from "drizzle-orm";

const APPLY = process.argv.includes("--apply");

// One-ask doctrine: ONE next-step CTA per post, mapped by topic.
// Funnel: CLEANBI (free wedge) → Memo → SBA → Pro/Dashboard.
const CTA_MAP: Record<string, { url: string; headline: string; body: string; cta: string }> = {
  // City startup posts — buyer has chosen a city, next step is memo on a specific deal
  "how-to-start-laundromat-atlanta-georgia-2026": { url: "/acquisition-memo", headline: "Found an Atlanta laundromat for sale?", body: "Get a 15-section investment memo on the exact address in 24 hours. $129 one-time — the same memo brokers charge $2-3K for.", cta: "Get the memo" },
  "how-to-start-laundromat-austin-texas-2026": { url: "/acquisition-memo", headline: "Found an Austin laundromat for sale?", body: "Get a 15-section investment memo on the exact address in 24 hours. $129 one-time — the same memo brokers charge $2-3K for.", cta: "Get the memo" },
  "how-to-start-laundromat-baltimore-maryland-2026": { url: "/acquisition-memo", headline: "Found a Baltimore laundromat for sale?", body: "Get a 15-section investment memo on the exact address in 24 hours. $129 one-time — the same memo brokers charge $2-3K for.", cta: "Get the memo" },
  "how-to-start-laundromat-chicago-illinois-2026": { url: "/acquisition-memo", headline: "Found a Chicago laundromat for sale?", body: "Get a 15-section investment memo on the exact address in 24 hours. $129 one-time — the same memo brokers charge $2-3K for.", cta: "Get the memo" },
  "how-to-start-laundromat-fort-worth-texas-2026": { url: "/acquisition-memo", headline: "Found a Fort Worth laundromat for sale?", body: "Get a 15-section investment memo on the exact address in 24 hours. $129 one-time — the same memo brokers charge $2-3K for.", cta: "Get the memo" },
  "how-to-start-laundromat-jacksonville-florida-2026": { url: "/acquisition-memo", headline: "Found a Jacksonville laundromat for sale?", body: "Get a 15-section investment memo on the exact address in 24 hours. $129 one-time — the same memo brokers charge $2-3K for.", cta: "Get the memo" },
  "how-to-start-laundromat-orlando-florida-2026": { url: "/acquisition-memo", headline: "Found an Orlando laundromat for sale?", body: "Get a 15-section investment memo on the exact address in 24 hours. $129 one-time — the same memo brokers charge $2-3K for.", cta: "Get the memo" },
  "how-to-start-laundromat-salt-lake-city-utah-2026": { url: "/acquisition-memo", headline: "Found a Salt Lake City laundromat for sale?", body: "Get a 15-section investment memo on the exact address in 24 hours. $129 one-time — the same memo brokers charge $2-3K for.", cta: "Get the memo" },
  "how-to-start-laundromat-san-antonio-texas-2026": { url: "/acquisition-memo", headline: "Found a San Antonio laundromat for sale?", body: "Get a 15-section investment memo on the exact address in 24 hours. $129 one-time — the same memo brokers charge $2-3K for.", cta: "Get the memo" },
  "how-to-start-laundromat-san-diego-california-2026": { url: "/acquisition-memo", headline: "Found a San Diego laundromat for sale?", body: "Get a 15-section investment memo on the exact address in 24 hours. $129 one-time — the same memo brokers charge $2-3K for.", cta: "Get the memo" },

  // Generic startup
  "laundromat-startup-costs-complete-guide-2026": { url: "/acquisition-memo", headline: "Looking at a specific listing?", body: "Skip the spreadsheet. Get a 15-section investment memo with real numbers on the exact address — $129, 24 hours.", cta: "Get the memo" },
  "laundromat-startup-cost-breakdown-2026": { url: "/acquisition-memo", headline: "Have a specific listing in mind?", body: "Get the full underwriting on that address — proforma, valuation, risks, all 15 sections. $129 one-time, 24 hours.", cta: "Get the memo" },
  "laundromat-first-year-operations-guide-2026": { url: "/acquisition-memo", headline: "Pressure-test the deal before you sign.", body: "15-section investment memo on the exact address — proforma, valuation, risks, lease analysis. $129 one-time, 24 hours.", cta: "Get the memo" },

  // Valuation / financing
  "laundromat-valuation-guide-2026": { url: "/acquisition-memo", headline: "Skip the math — get the full valuation done for you.", body: "15-section investment memo on the exact address: SDE multiple, cap rate, asset-build comparison, all the numbers. $129 one-time.", cta: "Get the memo" },
  "laundromat-financing-loans-guide-2026": { url: "/sba-lender-pack", headline: "Bank-ready in 48 hours, not weeks.", body: "Full SBA 7(a) loan packet: 5-year proforma, DSCR analysis, eligibility check, founder-signed cover memo. $179 one-time.", cta: "Get the SBA pack" },

  // Due diligence → SBA pack
  "laundromat-due-diligence-guide-2026": { url: "/sba-lender-pack", headline: "Turn the DD checklist into a loan packet.", body: "We package the 47-point check into what your SBA lender actually wants: proforma, DSCR, eligibility, founder memo. $179 one-time.", cta: "Get the SBA pack" },
  "laundromat-due-diligence-checklist-2026": { url: "/sba-lender-pack", headline: "Already running the checklist?", body: "Bundle it with the SBA lender packet — proforma, DSCR, eligibility, founder-signed cover memo. Bank-ready in 48 hours. $179.", cta: "Get the SBA pack" },

  // Lease → memo (memo includes lease analysis)
  "laundromat-lease-negotiation-guide-2026": { url: "/acquisition-memo", headline: "Stress-test the lease before you sign.", body: "Our investment memo includes full lease-economics analysis: escalators, options, percentage-rent clauses, exit risk. $129, 24 hours.", cta: "Get the memo" },

  // Location → cleanbi (free wedge) — most already link, push specific address
  "laundromat-17-location-factors-site-selection-2026": { url: "/cleanbi-explorer", headline: "Score the exact address you're looking at.", body: "Plug in any U.S. address and get the 17-factor grade in 30 seconds. Free, no signup.", cta: "Score an address" },
  "laundromat-location-selection-guide-2026": { url: "/cleanbi-explorer", headline: "Have an address in mind?", body: "Run the 17-factor location score on it in 30 seconds. Free, no signup, instant grade.", cta: "Score the address" },

  // Insurance / utility / wash-and-fold → operator dashboard
  "laundromat-insurance-complete-guide-2026": { url: "/my-laundromat", headline: "Running a laundromat already?", body: "Track insurance, financials, valuation, equipment, and competition in one dashboard. $79/mo with 30-day money-back.", cta: "Try My Laundromat" },
  "laundromat-water-utility-costs-reduce-2026": { url: "/my-laundromat", headline: "Track every utility dollar.", body: "My Laundromat dashboard tracks water, gas, and electric against revenue per cycle — spot leaks before they cost you. $79/mo.", cta: "Try My Laundromat" },
  "wash-and-fold-laundry-business-guide-2026": { url: "/my-laundromat", headline: "Wash-and-fold revenue tracking, built in.", body: "My Laundromat dashboard tracks WDF revenue, margin per pound, customer LTV. $79/mo with 30-day money-back.", cta: "Try My Laundromat" },

  // Equipment → Equipment Vault
  "buy-used-laundromat-equipment-guide-new-vs-used": { url: "/equipment-vault", headline: "Appraise any used machine in 30 seconds.", body: "Snap a photo of the data plate. Our OCR appraises 71 models across 14 brands — fair-market value, parts availability, EOL date. Free first appraisal.", cta: "Appraise a machine" },
  "dexterlive-review-remote-laundromat-management-2026": { url: "/equipment-vault", headline: "Appraise your current fleet.", body: "Snap a photo of any machine's data plate. We appraise 71 models across 14 brands — value, parts, EOL. Free first appraisal.", cta: "Appraise your fleet" },
};

function buildCtaBlock(opt: { url: string; headline: string; body: string; cta: string }) {
  return `\n<div style="margin: 3rem 0 2rem 0; padding: 1.5rem 2rem; background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); border: 1px solid #334155; border-radius: 0.75rem;">
<p style="color: #f1f5f9; font-size: 1.125rem; font-weight: 600; margin: 0 0 0.5rem 0; line-height: 1.4;">${opt.headline}</p>
<p style="color: #cbd5e1; line-height: 1.6; margin: 0 0 1.25rem 0;">${opt.body}</p>
<a href="${opt.url}" style="display: inline-block; padding: 0.625rem 1.25rem; background: #0ea5e9; color: #ffffff; text-decoration: none; border-radius: 0.5rem; font-weight: 600;">${opt.cta} →</a>
</div>`;
}

const MARKER = "<!-- next-step-cta:";

(async () => {
  console.log(`add-internal-ctas ${APPLY ? "(--apply)" : "(dry-run)"}`);
  let added = 0, skipped = 0, missing = 0;

  for (const [slug, opt] of Object.entries(CTA_MAP)) {
    const rows = await db.select({ id: blogPosts.id, content: blogPosts.content }).from(blogPosts).where(eq(blogPosts.slug, slug));
    if (rows.length === 0) { console.log(`  MISSING ${slug}`); missing++; continue; }
    const row = rows[0];
    const content = row.content || "";

    // Idempotency: skip if we've already inserted a CTA for this URL on this post
    const marker = `${MARKER}${opt.url} -->`;
    if (content.includes(marker)) {
      console.log(`  skip ${slug} (already has CTA → ${opt.url})`);
      skipped++;
      continue;
    }

    const ctaBlock = `${marker}${buildCtaBlock(opt)}`;
    const newContent = content.trimEnd() + "\n" + ctaBlock + "\n";

    if (APPLY) {
      await db.update(blogPosts).set({ content: newContent, dateModified: new Date() }).where(eq(blogPosts.id, row.id));
    }
    console.log(`  + ${slug} → ${opt.url}`);
    added++;
  }

  console.log(`\n${APPLY ? "APPLIED" : "DRY"}: added=${added} skipped=${skipped} missing=${missing}`);
  process.exit(0);
})();
