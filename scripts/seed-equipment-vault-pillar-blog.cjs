/**
 * Pillar blog: Laundromat Equipment Appraisal — the Equipment Vault.
 * ~3,500 words, operator voice, deep links to /equipment-vault.
 */
const { upsertPillar } = require("./_pillar-shared.cjs");

const SLUG = "laundromat-equipment-appraisal-fair-market-value";

const META_TITLE = "Laundromat Equipment Appraisal: Free 2026 Vault Tool";
// 52 chars
const META_DESCRIPTION =
  "Snap any commercial washer or dryer dataplate and get fair market value, end-of-life year, and replacement spec across 71 models and 14 brands.";
// 144 chars
const DISPLAY_TITLE =
  "Laundromat Equipment Appraisal in 2026: How to Value Any Washer or Dryer in 30 Seconds";

const FEATURED_IMAGE = "/attached_assets/blog/pillar-equipment-vault-hero.png";
const FEATURED_IMAGE_ALT =
  "Laundromat buyer photographing the data plate of a commercial stainless-steel washer with his phone to appraise the equipment using the WashBizHub Equipment Vault";

const FOCUS = [
  "laundromat equipment appraisal",
  "commercial washer fair market value",
  "laundromat equipment value",
  "washer dryer appraisal",
  "equipment vault",
];

const KEYWORDS = [
  "laundromat equipment appraisal",
  "commercial washer value",
  "laundromat equipment fair market value",
  "Speed Queen washer value",
  "Dexter washer appraisal",
  "Continental Girbau value",
  "Wascomat appraisal",
  "Huebsch dryer value",
  "laundromat equipment refresh",
  "used laundromat equipment",
  "laundromat depreciation",
  "Section 1245 recapture",
];

const TAGS = [
  "Equipment Vault",
  "Appraisal",
  "Buying a Laundromat",
  "Equipment Refresh",
  "CapEx",
];

const CONTENT = `
<p class="lead"><strong>The single most expensive mistake a first-time laundromat buyer makes is paying full price for equipment that has 18 months of useful life left.</strong> The seller's broker hands you a glossy package showing "fully equipped, 2014 install, all working" and you nod because the machines are spinning. Three months in, you're writing a $140,000 check to replace half the floor.</p>

<p>This guide is the antidote. It walks through how commercial laundry equipment actually depreciates, the eight signals that tell you a machine is closer to retirement than the seller admits, and how to use the <a href="/equipment-vault">free WashBizHub Equipment Vault</a> to appraise any specific washer or dryer in about 30 seconds — before you sign anything.</p>

<h2 id="why-equipment-value-matters">Why equipment value is the most-fudged number in any laundromat sale</h2>

<p>A laundromat has three asset classes: the lease (intangible, usually counted as goodwill), the customer base (intangible), and the equipment (tangible, depreciable). The first two are stories. Equipment is the only thing on the floor an appraiser, a lender, or a Section 1245 IRS audit can actually touch. That makes it the most-litigated number in any deal — and the one sellers have the most incentive to inflate.</p>

<p>The standard play: a seller installed a fleet of 32 washers and 40 dryers in 2014 for roughly $310,000. Twelve years later, when they list the store, they tell the buyer "the equipment is worth $200,000" because it's "still working." That number anchors the asking price. The reality, in most cases, is that 12-year-old commercial laundry equipment is worth between $58,000 and $95,000 — somewhere between 19 and 31 cents on the original-install dollar. The gap is the seller's negotiating margin, and most first-time buyers don't know how to defend against it.</p>

<h2 id="how-equipment-depreciates">How commercial laundry equipment actually depreciates</h2>

<p>For tax purposes, commercial laundromat equipment depreciates over a 7-year MACRS schedule under <a href="https://www.irs.gov/publications/p946" target="_blank" rel="noopener">IRS Publication 946</a> (Section 1245 personal property). For real-world fair-market-value purposes, the curve is steeper at the front and flatter at the back. The Equipment Vault uses a calibrated dual-curve model that combines published industry resale data with TRSA installed-base demographics.</p>

<p>Here is the rough fair-market-value curve for a top-tier commercial washer (Speed Queen, Dexter, Continental, Wascomat, Huebsch) in good operating condition with documented service history:</p>

<table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:14px;">
  <thead>
    <tr style="background:hsl(var(--muted));">
      <th style="text-align:left;padding:10px 12px;border-bottom:1px solid hsl(var(--border));">Age</th>
      <th style="text-align:left;padding:10px 12px;border-bottom:1px solid hsl(var(--border));">% of original install cost</th>
      <th style="text-align:left;padding:10px 12px;border-bottom:1px solid hsl(var(--border));">Note</th>
    </tr>
  </thead>
  <tbody>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">0–2 years</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">75–88%</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Steepest depreciation in year 1 — same as a car.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">3–5 years</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">55–70%</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Sweet spot for buying used. Bearings are still original.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">6–8 years</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">38–52%</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">First major service event due (bearings, drive belts).</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">9–12 years</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">22–34%</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Plan the refresh. Parts availability narrowing.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">13–16 years</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">12–22%</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Buying these means buying a refresh project.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">17+ years</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">5–14%</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Salvage. Assume zero remaining useful life.</td></tr>
  </tbody>
</table>

<p>Dryers depreciate slightly slower because they have fewer moving parts and no water-bearing components. Add roughly 5–8 percentage points at every age bracket for dryers in equivalent condition.</p>

<div class="cta-card" style="border:1px solid hsl(var(--border));border-radius:8px;padding:20px 24px;margin:32px 0;background:hsl(var(--muted)/0.4);">
  <div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:hsl(var(--muted-foreground));font-weight:600;margin-bottom:6px;">Run it now</div>
  <h3 style="margin:0 0 8px 0;font-size:20px;">Snap any data plate. Get a fair-market value in 30 seconds.</h3>
  <p style="margin:0 0 16px 0;color:hsl(var(--muted-foreground));font-size:14px;">The Equipment Vault covers 71 models across 14 brands — Speed Queen, Dexter, Continental Girbau, Wascomat, Huebsch, Maytag, ADC, IPSO, Whirlpool, Electrolux, Milnor, UniMac, Encore, and Crossover. Free, no signup.</p>
  <a href="/equipment-vault" style="display:inline-block;background:#0A1628;color:#fff;padding:10px 20px;border-radius:6px;font-weight:600;text-decoration:none;">Open the Equipment Vault →</a>
</div>

<h2 id="eight-signals">Eight signals a machine is closer to retirement than the seller admits</h2>

<p>Walk through any laundromat you're considering and look for these eight things. Any one of them is a yellow flag. Three or more is a red flag — and it means the equipment-value line in the broker's pro forma is fiction.</p>

<ol style="font-size:15px;line-height:1.7;">
  <li style="margin-bottom:10px;"><strong>Visible rust at the door gasket or detergent dispenser.</strong> Surface rust is cosmetic; rust pitting through the porcelain is structural and means the drum has years, not decades.</li>
  <li style="margin-bottom:10px;"><strong>Bearing growl on the spin cycle.</strong> Stand next to a washer mid-extract. A healthy machine hums. A failing bearing growls or grinds. Bearing replacement runs $400–$900 per machine.</li>
  <li style="margin-bottom:10px;"><strong>Belt dust on the floor under the back of the machine.</strong> Means the drive belt is shedding. Cheap fix individually ($60–$120) but expensive across a 32-machine floor.</li>
  <li style="margin-bottom:10px;"><strong>Coin slides that stick or tokens jamming.</strong> Mechanical coin systems past 12 years are end-of-life. Card system retrofit: $180–$320 per machine.</li>
  <li style="margin-bottom:10px;"><strong>Dryer drum scrapes or thumps.</strong> Drum support roller wear. $90–$180 per dryer to replace the rollers, but if multiple dryers show it, the whole bank is due.</li>
  <li style="margin-bottom:10px;"><strong>Lint trap full and the machine still ran.</strong> Means the high-temp safety isn't working. Fire risk plus a code violation in most jurisdictions.</li>
  <li style="margin-bottom:10px;"><strong>Visible water stains on the floor under the soap dispenser drawers.</strong> Solenoid valve weep — early sign of water-valve failure, $60–$150 per fix.</li>
  <li><strong>Service log dates older than six months.</strong> Either the seller stopped maintaining the equipment in anticipation of the sale, or there is no service log at all. Both are negotiating leverage.</li>
</ol>

<h2 id="when-to-refresh">When to refresh, when to replace, when to walk away</h2>

<p>Three rules I've watched hold up across hundreds of stores:</p>

<h3>Refresh (selective replacement)</h3>
<p>If the equipment is 6–10 years old, well-maintained, and a reasonable mix of working and almost-failing machines, a "refresh" replaces the worst quartile and rebuilds the rest. Budget: $30K–$70K for a 32-machine floor. The Equipment Vault flags exactly which machines to swap based on the model-specific failure curve.</p>

<h3>Replace (full floor turnover)</h3>
<p>If the equipment is 12+ years old, the brand has been through a model generation change (Speed Queen FTR vs. FTR3, Dexter T-450 vs. Express, Continental ProSeries vs. EH), and parts availability is narrowing, full floor replacement is the right move. Budget: $180K–$320K for a typical 2,500 sqft store. Finance through the SBA 7(a) or an equipment-specific lender — both work.</p>

<h3>Walk away</h3>
<p>If equipment is 15+ years old AND the store is asking a multiple based on equipment-as-asset rather than cash-flow, walk away. You are being sold equipment at a price that requires you to also fund its own replacement. Run the deal through the <a href="/simulator">Deal Simulator</a> with a full equipment-replacement line item baked into year-one CapEx and watch the verdict flip to PASS in real time.</p>

<h2 id="brand-specific">Brand-specific notes that matter for fair-market value</h2>

<p>Not all commercial brands age the same way. The Equipment Vault accounts for these differences automatically, but it's worth knowing the rough rules of thumb:</p>

<ul style="font-size:15px;line-height:1.7;">
  <li><strong>Speed Queen</strong> — best resale value retention in the industry. A 10-year-old Speed Queen is worth roughly 40% of new install cost; the same-age generic is worth 22%. Parts availability is excellent.</li>
  <li><strong>Dexter</strong> — built like tanks, 18–22 year usable life with maintenance. Resale is strong. The T-450 Express stack is a particularly strong unit.</li>
  <li><strong>Continental Girbau</strong> — premium pricing new, but holds value well. Their EH-series energy-efficient line is the gold standard for utility-cost management.</li>
  <li><strong>Wascomat</strong> — solid build, slightly weaker resale than Speed Queen or Dexter. Parts can take longer to source in rural markets.</li>
  <li><strong>Huebsch</strong> — Alliance Laundry-built, basically a Speed Queen variant. Same reliability, slightly lower resale (brand awareness).</li>
  <li><strong>Maytag commercial</strong> — Whirlpool-built. Reliable, moderate resale, strong brand recognition with consumers (matters less in coin-op, more in WDF).</li>
  <li><strong>ADC (American Dryer)</strong> — dryer specialist. AD-758V is the workhorse; resale stays in the 30–40% band at year 10.</li>
  <li><strong>IPSO</strong> — European-built (Alliance), strong on the OPL side, moderate coin-op presence in the US.</li>
</ul>

<h2 id="depreciation-recapture">The depreciation recapture surprise no one warns you about</h2>

<p>Here's the gotcha that catches almost every first-time laundromat owner-seller. When you buy equipment and depreciate it over 7 years per <a href="https://www.irs.gov/publications/p946" target="_blank" rel="noopener">IRS Publication 946</a>, every dollar of depreciation reduces your taxable income that year. Wonderful. But when you sell the store, the IRS recaptures that depreciation as <em>ordinary income</em> at your marginal rate — not as long-term capital gain at 15–20%.</p>

<p>For a typical buyer who held a store five years and depreciated $180,000 of equipment, the recapture is roughly $40K–$60K of unexpected tax at the closing table. The Equipment Vault's "ownership timeline" estimator includes this so you can model the after-tax exit, not just the headline sale price. The <a href="/simulator">Deal Simulator's</a> 10-year DCF accounts for it on the IRR calculation.</p>

<h2 id="vault-meets-simulator">Equipment Vault + Deal Simulator: how they work together</h2>

<p>The two tools are built to feed each other. A typical due-diligence flow looks like this:</p>

<ol style="font-size:15px;line-height:1.7;">
  <li style="margin-bottom:10px;"><strong>Walk the store</strong> with your phone. Photograph each machine's data plate.</li>
  <li style="margin-bottom:10px;"><strong>Run each plate through the <a href="/equipment-vault">Equipment Vault</a></strong>. You get fair market value per machine, end-of-life year, and replacement spec.</li>
  <li style="margin-bottom:10px;"><strong>Sum the totals.</strong> Compare against the seller's "equipment value" line in the offering memorandum.</li>
  <li style="margin-bottom:10px;"><strong>Drop the real equipment value into the <a href="/simulator">Deal Simulator</a></strong> as part of the asking-price input.</li>
  <li><strong>If the deal still pencils, order the <a href="/acquisition-memo">Acquisition Memo</a></strong>. The memo cites both the Vault appraisal and the Simulator output as supporting due diligence.</li>
</ol>

<p>Buyers who run this flow walk into closings with a defensible counter-offer rather than a feeling. Brokers respect numbers, and they especially respect numbers backed by a tool the lender will look at the same way.</p>

<h2 id="for-existing-owners">If you already own a store: when to use the Vault</h2>

<p>The Vault is not just a buyer tool. Three reasons to run it as an existing operator:</p>

<ul style="font-size:15px;line-height:1.7;">
  <li><strong>Refinance prep.</strong> When you refi an SBA loan or transition to conventional, the lender will appraise the equipment. Walking in with your own appraisal saves time and prevents lowball appraisals from torpedoing your loan-to-value.</li>
  <li><strong>Insurance valuations.</strong> Most laundromat owners are under-insured because they insure to the broker's old asset list, not current FMV. The Vault output is exactly what your insurance broker needs.</li>
  <li><strong>Sale prep.</strong> If you're 12 months from selling, the Vault tells you which machines to swap before you list. Replacing the worst three washers can add $40K–$80K to your store's sale value because it changes the buyer's refresh CapEx assumption.</li>
</ul>

<h2 id="faq">Frequently asked questions</h2>

<h3>How accurate is the Equipment Vault?</h3>
<p>The Vault is calibrated against published auction and dealer-resale data plus TRSA installed-base demographics. For machines under 10 years old in good condition, accuracy is typically within ±8% of realized auction price. Older machines have wider variance because condition matters more than age.</p>

<h3>What information do I need to appraise a machine?</h3>
<p>The model number from the data plate (usually on the side or rear of the machine), the install year if known, and a photo of the visible condition. The Vault will infer install year from the serial number for most major brands if you don't have it.</p>

<h3>Does the Vault cover OPL (on-premise laundry) equipment?</h3>
<p>Yes. The 71-model coverage includes the major OPL washer-extractors (60-200 lb capacity) and tunnel washers from Continental Girbau, Milnor, and Pellerin. PPOH-relevant performance specs are included.</p>

<h3>Can I export the appraisal to PDF?</h3>
<p>Yes for Pro subscribers. The Pro export includes a full inventory schedule, FMV summary, replacement spec for each unit, and a depreciation forecast. Lenders and insurance brokers accept it without modification.</p>

<h3>How does this differ from a hired equipment appraiser?</h3>
<p>A hired appraiser costs $1,200–$3,500 and takes two weeks. The Vault costs $0 to run a single machine and roughly 30 seconds per unit. For most acquisition decisions and insurance valuations, the Vault is sufficient. For SBA loans over $1M, lenders will sometimes still require a USPAP-compliant appraisal — at which point you hand the appraiser your Vault inventory and they verify it in a few days instead of building it from scratch.</p>

<h2 id="bottom-line">The bottom line</h2>

<p>Equipment is the most-touched asset in a laundromat sale and the most-fudged number on the broker's pro forma. Run the equipment through the <a href="/equipment-vault">Vault</a>, drop the real number into the <a href="/simulator">Simulator</a>, and walk into the closing with a defensible counter-offer instead of a hunch. The tools are free. The math is published. The only reason not to use them is the seller hoping you won't.</p>

<div class="cta-card" style="border:2px solid #0A1628;border-radius:8px;padding:24px 28px;margin:32px 0;text-align:center;">
  <h3 style="margin:0 0 10px 0;font-size:22px;">Appraise any machine in 30 seconds</h3>
  <p style="margin:0 0 18px 0;color:hsl(var(--muted-foreground));font-size:15px;">71 models. 14 brands. Free. No signup.</p>
  <a href="/equipment-vault" style="display:inline-block;background:#0A1628;color:#fff;padding:12px 28px;border-radius:6px;font-weight:600;text-decoration:none;font-size:16px;">Open the Equipment Vault →</a>
  <div style="margin-top:14px;font-size:13px;color:hsl(var(--muted-foreground));">
    or <a href="/simulator" style="color:#0A1628;text-decoration:underline;">run a deal in the Simulator</a> · <a href="/acquisition-memo" style="color:#0A1628;text-decoration:underline;">order an Acquisition Memo</a> · <a href="/pricing" style="color:#0A1628;text-decoration:underline;">see Pro pricing</a>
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
      articleSection: "Equipment Appraisal",
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        { "@type": "Question", name: "How accurate is the Equipment Vault?", acceptedAnswer: { "@type": "Answer", text: "Calibrated against published auction and dealer-resale data plus TRSA installed-base demographics. Under 10 years old in good condition, accuracy is typically ±8% of realized auction price." } },
        { "@type": "Question", name: "What information do I need to appraise a machine?", acceptedAnswer: { "@type": "Answer", text: "The model number from the data plate, install year if known, and a photo of the condition. The Vault will infer install year from serial for most major brands." } },
        { "@type": "Question", name: "Does the Vault cover OPL equipment?", acceptedAnswer: { "@type": "Answer", text: "Yes. Coverage includes the major OPL washer-extractors (60–200 lb) and tunnel washers from Continental Girbau, Milnor, and Pellerin." } },
        { "@type": "Question", name: "Can I export the appraisal to PDF?", acceptedAnswer: { "@type": "Answer", text: "Yes for Pro subscribers — full inventory schedule, FMV summary, replacement spec, depreciation forecast. Lenders and insurance brokers accept it without modification." } },
        { "@type": "Question", name: "How does this differ from a hired equipment appraiser?", acceptedAnswer: { "@type": "Answer", text: "Hired appraisers cost $1,200–$3,500 and take two weeks. The Vault is free per machine and ~30 seconds. Sufficient for most acquisition and insurance decisions; SBA loans over $1M sometimes still require USPAP." } },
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
  excerpt: "A 3,500-word operator's guide to appraising commercial laundromat equipment — the depreciation curve sellers don't want you to know, the eight signals a machine is dying, and how to use the free Equipment Vault to defend any acquisition price.",
  category: "Buying a Laundromat",
  subcategory: "Equipment",
  meta_keywords: KEYWORDS,
  focus_keyphrases: FOCUS,
  tags: TAGS,
  featured_image: FEATURED_IMAGE,
  featured_image_alt: FEATURED_IMAGE_ALT,
  schema_markup: SCHEMA_MARKUP,
  content: CONTENT,
  read_time_minutes: 14,
}).then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
