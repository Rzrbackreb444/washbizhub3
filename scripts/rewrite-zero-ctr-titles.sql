-- Title + meta rewrite for top 16 zero-click pages (May 2026 SEO push, "Play A")
-- Source: GSC 90d pull via scripts/gsc-strategy-pull.mjs — all 16 at pos 5-12 with 0 clicks
-- Strategy: sharper benefit, dollar/year specifics, money-pit hook where intent is buyer
BEGIN;

UPDATE blog_posts SET
  meta_title = 'Laundromat Loans 2026: SBA 7(a) at 10% Down + 6 Lenders',
  meta_description = 'Real 2026 rates from lenders who actually fund laundromats. SBA 7(a) at 10% down, equipment leasing, seller notes, USDA — compare 7 funding paths in 5 minutes.'
WHERE slug = 'laundromat-financing-loans-guide-2026';

UPDATE blog_posts SET
  meta_title = 'Laundromat Valuation 2026: Real SDE Multiples 2.5x–4.5x',
  meta_description = 'What''s a laundromat really worth in 2026? Real SDE multiples with worked dollar examples. Don''t overpay — run the numbers before you make an offer.'
WHERE slug = 'laundromat-valuation-guide-2026';

UPDATE blog_posts SET
  meta_title = 'Best Laundromat Locations 2026: 17 Factors Pros Score First',
  meta_description = 'Renter density, income band, competition, water rates — the 17 site factors pros score before buying. Free CLEANBI tool runs all 17 in 60 seconds.'
WHERE slug = 'laundromat-17-location-factors-site-selection-2026';

UPDATE blog_posts SET
  meta_title = 'Laundromat Buyer Checklist 2026: 47 Items Before You Sign',
  meta_description = 'Don''t sign the LOI until you''ve checked all 47. Equipment age, lease traps, utility surprises, financial red flags. Free PDF download by a 3rd-gen owner.'
WHERE slug = 'laundromat-due-diligence-checklist-2026';

UPDATE blog_posts SET
  meta_title = 'Laundromat Due Diligence 2026: 47 Questions That Save Buyers',
  meta_description = 'The 47 questions every laundromat buyer must ask before signing. Financial traps, lease red flags, equipment time bombs — from 15 years of real deals.'
WHERE slug = 'laundromat-due-diligence-guide-2026';

UPDATE blog_posts SET
  meta_title = 'Laundromat Insurance 2026: Real Costs $2,500–$6,000/Year',
  meta_description = 'What laundromat insurance actually costs in 2026: $2,500–$6,000/yr broken down by liability, property, BOP. Real quotes from a 3rd-gen owner.'
WHERE slug = 'laundromat-insurance-complete-guide-2026';

UPDATE blog_posts SET
  meta_title = 'Wash & Fold Business 2026: How Owners Add $10K/Month',
  meta_description = 'Turn your laundromat into a wash-and-fold profit machine. Pricing per pound, staffing ratios, turnaround systems — how top operators hit $10K+ monthly.'
WHERE slug = 'wash-and-fold-laundry-business-guide-2026';

UPDATE blog_posts SET
  meta_title = 'First Year Owning a Laundromat 2026: Month-by-Month Reality',
  meta_description = 'What year one as a laundromat owner actually looks like — revenue ramp-up, staffing mistakes, equipment surprises, real timeline to profitability.'
WHERE slug = 'laundromat-first-year-operations-guide-2026';

UPDATE blog_posts SET
  meta_title = 'Laundromat Water Bills 2026: 6 Fixes That Cut Costs 30%',
  meta_description = 'Real 2026 utility benchmarks: water $0.85–$1.40/cycle, gas, electric. Six fixes that cut bills 30% — tested in real stores by a 3rd-gen owner.'
WHERE slug = 'laundromat-water-utility-costs-reduce-2026';

UPDATE blog_posts SET
  meta_title = 'Start a Laundromat in Fort Worth TX 2026: Costs + Best Areas',
  meta_description = '2026 guide to starting a laundromat in Fort Worth: startup costs, best neighborhoods, Texas regulations, military demand, stockyards traffic, lender list.'
WHERE slug = 'how-to-start-laundromat-fort-worth-texas-2026';

UPDATE blog_posts SET
  meta_title = 'Laundromat Startup Cost 2026: $200K–$500K Itemized',
  meta_description = 'Exactly what it costs to open a laundromat in 2026 — $200K–$500K split across equipment, build-out, deposits, permits, working capital. From a 3rd-gen owner.'
WHERE slug = 'laundromat-startup-cost-breakdown-2026';

UPDATE blog_posts SET
  meta_title = 'Used vs New Laundromat Equipment 2026: Real Cost Compare',
  meta_description = 'Should you buy used commercial washers and dryers? Real 2026 cost data, lifespan tradeoffs, and the 3 cases where used is a money trap.'
WHERE slug = 'buy-used-laundromat-equipment-guide-new-vs-used';

UPDATE blog_posts SET
  meta_title = '2,500 Sq Ft Laundromat 2026: $300K Plan + Equipment List',
  meta_description = 'Build a 2,500 sq ft laundromat — Dexter equipment layout, $300K cost breakdown, revenue projections, ROI timeline. Room for WDF and vended side by side.'
WHERE slug = '2500-sq-ft-laundromat-startup-guide';

UPDATE blog_posts SET
  meta_title = 'San Francisco Laundromat 2026: Startup Costs + Best Areas',
  meta_description = '2026 guide to opening a laundromat in San Francisco: startup costs, best neighborhoods, California regs, tech-worker WDF demand, Chinatown / Mission picks.'
WHERE slug = 'how-to-start-laundromat-san-francisco-california-2026';

UPDATE blog_posts SET
  meta_title = 'Laundromat Business Plan Template 2026 (Free, Lender-Ready)',
  meta_description = 'Free 2026 laundromat business plan template — executive summary, market analysis, 5-year projections, financing options, SBA-ready format. Download and edit.'
WHERE slug = 'laundromat-business-plan-guide-2026';

UPDATE blog_posts SET
  meta_title = '10,000 Sq Ft Super-Center Laundromat 2026: $1.5M–$3M Plan',
  meta_description = 'Plan a 10,000 sq ft super-center — Dexter equipment, $1.5M–$3M build, layout, and how mega-stores hit 20–35% ROI at scale.'
WHERE slug = '10000-sq-ft-laundromat-startup-guide';

COMMIT;

SELECT slug, length(meta_title) AS t_len, length(meta_description) AS d_len, meta_title FROM blog_posts WHERE slug IN (
  'laundromat-financing-loans-guide-2026','laundromat-valuation-guide-2026',
  'laundromat-17-location-factors-site-selection-2026','laundromat-due-diligence-checklist-2026',
  'laundromat-due-diligence-guide-2026','laundromat-insurance-complete-guide-2026',
  'wash-and-fold-laundry-business-guide-2026','laundromat-first-year-operations-guide-2026',
  'laundromat-water-utility-costs-reduce-2026','how-to-start-laundromat-fort-worth-texas-2026',
  'laundromat-startup-cost-breakdown-2026','buy-used-laundromat-equipment-guide-new-vs-used',
  '2500-sq-ft-laundromat-startup-guide','how-to-start-laundromat-san-francisco-california-2026',
  'laundromat-business-plan-guide-2026','10000-sq-ft-laundromat-startup-guide'
) ORDER BY slug;
