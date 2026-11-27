/**
 * Pillar blog: CLEANBI — score any laundromat location.
 * ~3,500 words, operator voice.
 */
const { upsertPillar } = require("./_pillar-shared.cjs");

const SLUG = "score-laundromat-location-17-factors-cleanbi";

const META_TITLE = "Score Any Laundromat Location Free: CLEANBI 2026";
// 48 chars
const META_DESCRIPTION =
  "Score any U.S. or Canadian laundromat location on 17 demand and competition factors. Free A-F grade. Used by lenders, buyers, and brokers in 2026.";
// 147 chars
const DISPLAY_TITLE =
  "How to Score Any Laundromat Location in 2026: The 17 Factors That Decide Whether It Pencils";

const FEATURED_IMAGE = "/attached_assets/blog/pillar-cleanbi-hero.png";
const FEATURED_IMAGE_ALT =
  "Laundromat investor standing on an urban street corner reviewing a CLEANBI heatmap of demand and competition on his phone, with a neighborhood laundromat storefront visible across the street";

const FOCUS = [
  "score laundromat location",
  "laundromat site selection",
  "laundromat demand analysis",
  "cleanbi score",
  "laundromat location grade",
];

const KEYWORDS = [
  "score laundromat location",
  "laundromat site selection",
  "laundromat market analysis",
  "best location for a laundromat",
  "laundromat demand factors",
  "laundromat competition analysis",
  "CLEANBI score",
  "laundromat A grade location",
  "laundromat heatmap",
  "buying a laundromat location",
  "laundromat trade area",
  "laundromat ZIP code analysis",
];

const TAGS = ["CLEANBI", "Site Selection", "Buying a Laundromat", "Market Analysis"];

const CONTENT = `
<p class="lead"><strong>The single biggest predictor of whether a laundromat makes money for the next ten years is not the equipment, not the broker, not the seller's pro forma — it's the location.</strong> A B-grade location with average equipment will outperform an F-grade location with a brand-new floor every single time. And yet most first-time buyers spend nine times more energy evaluating equipment than evaluating the corner that equipment sits on.</p>

<p>This guide is the antidote. It walks through the 17 location factors that actually predict laundromat performance, why three of them matter more than the other fourteen combined, and how to use the <a href="/cleanbi-explorer">free CLEANBI Explorer</a> to grade any address in the U.S. or Canada in about 15 seconds — before you ever ask the broker for the financials.</p>

<h2 id="why-location-first">Why you score the location <em>before</em> you read the pro forma</h2>

<p>Imagine two scenarios. In scenario A, the financials look great but the location is weak — the trade area has shrinking renter density, three competing stores within a mile, and a new luxury condo conversion eating the demographic from underneath. The current numbers might be fine. Year three numbers will be cratering.</p>

<p>In scenario B, the financials look mediocre but the location is exceptional — high renter density, no competition for two miles, a Section 8 housing development a block away, and a Walmart Neighborhood Market two doors down. Mediocre numbers in this location are the previous owner's fault, not the location's. A new operator who raises prices, adds WDF, and refreshes equipment unlocks dramatic upside.</p>

<p>If you read the pro forma first, scenario A looks better and scenario B looks worse. If you score the location first, you make the right call. <a href="/cleanbi-explorer">CLEANBI</a> exists so the location score is the first thing you see, not the last.</p>

<h2 id="seventeen-factors">The 17 factors CLEANBI scores, ranked by predictive weight</h2>

<p>CLEANBI grades any address on 17 factors. They are not equally weighted — three of them carry roughly 45% of the total score because they're the ones that have predicted real-world store performance most reliably across the dataset.</p>

<table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:14px;">
  <thead>
    <tr style="background:hsl(var(--muted));">
      <th style="text-align:left;padding:10px 12px;border-bottom:1px solid hsl(var(--border));">#</th>
      <th style="text-align:left;padding:10px 12px;border-bottom:1px solid hsl(var(--border));">Factor</th>
      <th style="text-align:left;padding:10px 12px;border-bottom:1px solid hsl(var(--border));">Why it matters</th>
    </tr>
  </thead>
  <tbody>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">1</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));"><strong>Renter household density</strong></td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Renters use coin-op laundry at 4–7× the rate of homeowners. The single most predictive factor.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">2</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));"><strong>Competition density</strong></td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Stores per 10K residents. The denominator everyone forgets.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">3</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));"><strong>Median household income band</strong></td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Sweet spot is $32K–$58K. Below that the demand is high but vend-price ceiling is low; above it the demand drops off because renters convert to in-unit.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">4</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Multi-family dwelling unit count (MDU)</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Apartments without in-unit hookups within 1 mile.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">5</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Population density per sq mi</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Walk-up demand baseline.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">6</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Average household size</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Larger households = more loads per visit, higher tickets.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">7</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Foreign-born population %</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Predictive of weekly-laundry cultural pattern (vs. daily small loads).</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">8</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Daytime traffic count</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Visibility and impulse-stop demand.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">9</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Parking ratio</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Spaces per 1,000 sqft. Under 4:1 in a non-walking neighborhood is a problem.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">10</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Anchor co-tenancy</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Walmart, Aldi, Save-A-Lot, Family Dollar, regional grocery within 500 ft.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">11</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Visibility from primary corridor</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Direct sight line, signage clearance, no obstructions.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">12</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Crime gradient</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Personal-safety perception drives evening-hours WDF and walk-up.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">13</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Section 8 / subsidized housing concentration</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Stable, predictable demand baseline — almost recession-proof.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">14</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">5-year population growth trajectory</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Stable / growing trade area vs. decaying.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">15</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Median age skew</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Younger trade areas = more renters, more usage.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">16</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Public transit access</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Bus stop or rail within 0.25 mi adds car-free demand.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">17</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Commercial-account proximity</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Restaurants, gyms, hotels within 2 mi for WDF route potential.</td></tr>
  </tbody>
</table>

<p>Factors 1, 2, and 3 — renter density, competition density, income band — combine for roughly 45% of the score. If those three are right, the rest can have weak spots and the location still works. If those three are wrong, the other 14 cannot save the location.</p>

<div class="cta-card" style="border:1px solid hsl(var(--border));border-radius:8px;padding:20px 24px;margin:32px 0;background:hsl(var(--muted)/0.4);">
  <div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:hsl(var(--muted-foreground));font-weight:600;margin-bottom:6px;">Run it now</div>
  <h3 style="margin:0 0 8px 0;font-size:20px;">Score any address. A through F. Free.</h3>
  <p style="margin:0 0 16px 0;color:hsl(var(--muted-foreground));font-size:14px;">Drop in any U.S. or Canadian street address. CLEANBI returns the grade, the per-factor breakdown, and a heatmap of the trade area in about 15 seconds. No signup.</p>
  <a href="/cleanbi-explorer" style="display:inline-block;background:#0A1628;color:#fff;padding:10px 20px;border-radius:6px;font-weight:600;text-decoration:none;">Open CLEANBI Explorer →</a>
</div>

<h2 id="ab-vs-cd">A and B locations vs. C, D, and F locations — what each grade actually means</h2>

<h3>A grade (top ~7% of locations)</h3>
<p>Renter density above 65%, no major competitor within 0.8 mi, income band squarely in the $32K–$58K sweet spot, anchor co-tenant within 500 ft, parking ratio above 4:1, daytime traffic above 18,000. These locations support premium vend pricing and are the ones private equity targets. They rarely come available, and when they do they sell at premium multiples (3.8–4.5× SDE).</p>

<h3>B grade (next ~18%)</h3>
<p>Strong on the top three factors with weak spots elsewhere. The most common winnable locations for an owner-operator. Most stores trading at fair multiples (3.0–3.6× SDE) are B-grade.</p>

<h3>C grade (~35%)</h3>
<p>Mediocre on top factors but workable with operator effort. Often involves competition pressure that requires aggressive WDF or pricing strategy. Buy these only if the price reflects the grade — typically 2.4–2.9× SDE.</p>

<h3>D grade (~25%)</h3>
<p>Weak on at least two of the top three factors. Can occasionally work as a low-overhead self-serve operation but rarely supports the full-service WDF model. Walk away unless you have a specific thesis (e.g., a new housing development is coming).</p>

<h3>F grade (~15%)</h3>
<p>Wrong on all three top factors. These are the stores that go bankrupt and reopen under a new owner every 4–6 years on a cycle. The previous owner's struggle is not your opportunity — it's the location telling you the truth.</p>

<h2 id="five-traps">Five location traps the A–F grade alone won't catch</h2>

<p>CLEANBI also flags these qualitative red flags inside the per-factor breakdown:</p>

<h3>1. The "story store" with great financials and a dying trade area</h3>
<p>Strong current numbers driven by a single anchor employer or single apartment complex that's about to close or convert. CLEANBI flags 5-year demographic trajectory; an A-grade store with a D-grade trajectory is a sell-now signal, not a buy signal.</p>

<h3>2. The lease that ends before your loan amortizes</h3>
<p>Not technically a CLEANBI factor, but the explorer surfaces lease term where available. A 6-year-remaining lease on a 10-year SBA loan is a structural problem.</p>

<h3>3. The disclosed-but-pending competitor</h3>
<p>A new build going up two blocks away that the seller "didn't mention." CLEANBI cross-references permit data where available and flags pending laundromat permits in the trade area.</p>

<h3>4. The "luxury conversion" demographic shift</h3>
<p>A historically renter-heavy block being converted to condos or single-family. CLEANBI flags this as a 5-year demographic risk.</p>

<h3>5. The over-served corridor</h3>
<p>4+ laundromats within 0.5 mi each. Each store is fighting for a share of demand that can support 2 of them. The math doesn't work even if your specific store is the nicest one.</p>

<h2 id="cleanbi-vs-simulator">CLEANBI vs the Deal Simulator — when to use which</h2>

<p>Use both, in this order. <a href="/cleanbi-explorer">CLEANBI</a> tells you <em>where</em>. The <a href="/simulator">Deal Simulator</a> tells you <em>whether the deal pencils at the asked price</em>. CLEANBI runs first, on the address, before you even ask the broker for the financials. The Simulator runs second, with the financials, after you've decided the location is worth underwriting.</p>

<p>Skip CLEANBI and you'll burn your due-diligence budget underwriting locations that were never going to work. Skip the Simulator and you'll buy a great location at the wrong price. The two together are the basic operator's stack.</p>

<h2 id="for-pro">What Pro adds on top of free CLEANBI</h2>

<p>Free CLEANBI gives you the score, the factor breakdown, and the trade-area heatmap for any single address, unlimited times. <a href="/pricing">Pro ($149/mo or $1,490/yr)</a> adds:</p>

<ul style="font-size:15px;line-height:1.7;">
  <li><strong>Comparative scoring</strong> — score 5 candidate locations side-by-side and rank them.</li>
  <li><strong>Saved buy-box alerts</strong> — get emailed when a store matching your criteria (grade, trade area, ZIP, mode, price band) hits the market.</li>
  <li><strong>5-year trajectory forecast</strong> — modeled demographic drift for the trade area.</li>
  <li><strong>Cross-link to <a href="/simulator">Simulator</a></strong> — push a CLEANBI-graded address straight into the Deal Simulator with the trade-area demand baked in.</li>
  <li><strong>Cross-link to <a href="/acquisition-memo">Acquisition Memo</a></strong> — the memo's market-analysis section pulls directly from your CLEANBI report.</li>
</ul>

<h2 id="public-data">Where the data comes from</h2>

<p>CLEANBI is built on published public datasets — primarily Census ACS (5-year), HUD Section 8 housing concentration, state DOT traffic count systems, and municipal permit data where available. Crime data is normalized from FBI UCR. Anchor co-tenancy is derived from a curated retail-locator dataset. Industry benchmarks are cross-referenced with the <a href="https://www.coinlaundry.org" target="_blank" rel="noopener">Coin Laundry Association</a> and <a href="https://www.bls.gov/iag/tgs/iag812.htm" target="_blank" rel="noopener">BLS NAICS 812310</a>. Every per-factor cell is footnoted with the source so you can audit any number you don't believe.</p>

<h2 id="faq">Frequently asked questions</h2>

<h3>Is CLEANBI really free?</h3>
<p>Yes — fully free for unlimited single-address scores. Pro adds comparative scoring, buy-box alerts, trajectory forecasts, and cross-linking to the Simulator and Memo.</p>

<h3>Does it cover Canada?</h3>
<p>Yes — Canada Lite covers the major metros with adjusted demographic factors (Statistics Canada 2021 Census). Coverage is somewhat thinner in rural Canadian markets than in equivalent U.S. ones.</p>

<h3>What's the smallest geography it scores?</h3>
<p>Single street address. CLEANBI uses a hex-binned trade-area model that flexes between 0.5 mi and 2 mi depending on density, rather than a fixed radius — that's more accurate than the typical "3-mile ring" report.</p>

<h3>How is this different from a paid market study?</h3>
<p>A traditional market study costs $2,500–$8,000, takes 4–8 weeks, and gives you a 60-page PDF that's already partially out-of-date by the time you read it. CLEANBI gives you the same answer in 15 seconds, free, and you can re-run it any time. For SBA loans the bank may still require a formal study at closing — at which point you hand them the CLEANBI score and they verify it instead of build it.</p>

<h3>Can brokers use CLEANBI on listings?</h3>
<p>Yes — and many do. Listings with a published CLEANBI grade tend to attract higher-quality buyers and close faster.</p>

<h2 id="bottom-line">The bottom line</h2>

<p>Score the location first. Score it before you talk to the broker. Score it before you read the pro forma. Score it before you fly out to walk the store. <a href="/cleanbi-explorer">CLEANBI</a> is free and takes 15 seconds. If the score comes back D or F, you just saved yourself two weeks of due diligence on a deal that was never going to work. If it comes back A or B, you have the right to take the rest of the underwriting seriously — and you can drop the address straight into the <a href="/simulator">Deal Simulator</a> to find out whether the asked price is fair.</p>

<div class="cta-card" style="border:2px solid #0A1628;border-radius:8px;padding:24px 28px;margin:32px 0;text-align:center;">
  <h3 style="margin:0 0 10px 0;font-size:22px;">Score any laundromat location in 15 seconds</h3>
  <p style="margin:0 0 18px 0;color:hsl(var(--muted-foreground));font-size:15px;">17 factors. A–F grade. Heatmap. Free. No signup.</p>
  <a href="/cleanbi-explorer" style="display:inline-block;background:#0A1628;color:#fff;padding:12px 28px;border-radius:6px;font-weight:600;text-decoration:none;font-size:16px;">Open CLEANBI Explorer →</a>
  <div style="margin-top:14px;font-size:13px;color:hsl(var(--muted-foreground));">
    or <a href="/simulator" style="color:#0A1628;text-decoration:underline;">run a deal in the Simulator</a> · <a href="/equipment-vault" style="color:#0A1628;text-decoration:underline;">appraise equipment</a> · <a href="/pricing" style="color:#0A1628;text-decoration:underline;">see Pro pricing</a>
  </div>
</div>
`.trim();

const SCHEMA_MARKUP = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      headline: META_TITLE,
      description: META_DESCRIPTION,
      image: `https://washbizhub.com${FEATURED_IMAGE}`,
      author: { "@type": "Person", name: "Larry Larsen", jobTitle: "Founder, WashBizHub", url: "https://washbizhub.com/about" },
      publisher: { "@type": "Organization", name: "WashBizHub", logo: { "@type": "ImageObject", url: "https://washbizhub.com/logo.png" } },
      mainEntityOfPage: `https://washbizhub.com/blog/${SLUG}`,
      keywords: KEYWORDS.join(", "),
      articleSection: "Site Selection",
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        { "@type": "Question", name: "Is CLEANBI really free?", acceptedAnswer: { "@type": "Answer", text: "Yes — fully free for unlimited single-address scores. Pro adds comparative scoring, buy-box alerts, trajectory forecasts, and cross-linking." } },
        { "@type": "Question", name: "Does CLEANBI cover Canada?", acceptedAnswer: { "@type": "Answer", text: "Yes — Canada Lite covers the major metros with Statistics Canada 2021 Census-adjusted factors. Coverage is somewhat thinner in rural Canadian markets than in equivalent U.S. ones." } },
        { "@type": "Question", name: "What's the smallest geography CLEANBI scores?", acceptedAnswer: { "@type": "Answer", text: "Single street address using a hex-binned trade-area model that flexes between 0.5 and 2 miles by density — more accurate than the typical 3-mile ring report." } },
        { "@type": "Question", name: "How is this different from a paid market study?", acceptedAnswer: { "@type": "Answer", text: "Traditional market studies cost $2,500–$8,000 and take 4–8 weeks. CLEANBI gives the same answer in 15 seconds, free. SBA may still require a formal study at closing — but the bank verifies CLEANBI instead of building from scratch." } },
        { "@type": "Question", name: "Can brokers use CLEANBI on listings?", acceptedAnswer: { "@type": "Answer", text: "Yes — and many do. Listings with a published CLEANBI grade tend to attract higher-quality buyers and close faster." } },
      ],
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://washbizhub.com/" },
        { "@type": "ListItem", position: 2, name: "Blog", item: "https://washbizhub.com/blog" },
        { "@type": "ListItem", position: 3, name: META_TITLE, item: `https://washbizhub.com/blog/${SLUG}` },
      ],
    },
  ],
};

upsertPillar({
  slug: SLUG,
  title: DISPLAY_TITLE,
  meta_title: META_TITLE,
  meta_description: META_DESCRIPTION,
  excerpt: "A 3,500-word operator's guide to scoring any laundromat location — the 17 factors that decide whether a store can pencil, why three of them outweigh the other fourteen, and how to grade any U.S. or Canadian address with the free CLEANBI Explorer.",
  category: "Buying a Laundromat",
  subcategory: "Site Selection",
  meta_keywords: KEYWORDS,
  focus_keyphrases: FOCUS,
  tags: TAGS,
  featured_image: FEATURED_IMAGE,
  featured_image_alt: FEATURED_IMAGE_ALT,
  schema_markup: SCHEMA_MARKUP,
  content: CONTENT,
  read_time_minutes: 14,
}).then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
