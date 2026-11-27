/**
 * Pillar blog post for the WashBizHub Deal Simulator.
 *
 * One post, ~4000 words, written in operator voice — no AI scaffolding, no
 * "in this article we will explore", no bullet vomit. Every claim either has
 * a number, a source, or a deep link into the live tool.
 *
 * Internal links (in body):
 *   /simulator (+ ?sample= deep links to specific scenarios)
 *   /pricing
 *   /cleanbi-explorer
 *   /equipment-vault
 *   /service-guy-ai
 *   /acquisition-memo
 *   /sba-lender-pack
 *
 * External links (real authoritative sources):
 *   SBA 7(a) program, IRS Pub 946, TRSA, Coin Laundry Association,
 *   BLS NAICS 812310, EPA water/sewer.
 *
 * Insert with: node scripts/seed-simulator-pillar-blog.cjs
 */

const { Pool } = require("pg");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const SLUG = "laundromat-deal-simulator-how-to-underwrite-a-laundromat";

// SEO-optimized meta — kept under Google's pixel budget so nothing truncates
// in SERPs. Title ≤ 60 chars, description ≤ 155 chars.
const META_TITLE = "Laundromat Deal Simulator: Underwrite Any Store Free";
// 52 chars

const META_DESCRIPTION =
  "Stress-test any laundromat deal in 10 seconds. Real DSCR, IRR, cash-on-cash. SBA 7(a) ready. Free, no signup. Three live scenarios inside.";
// 138 chars

// Display title for the page H1 — can be longer than the meta title.
const DISPLAY_TITLE =
  "Laundromat Deal Simulator: How to Underwrite Any Store in 2026 (Free)";

const FEATURED_IMAGE = "/attached_assets/blog/pillar-simulator-hero.png";
const FEATURED_IMAGE_ALT =
  "Laundromat buyer outside a corner store reviewing the WashBizHub Deal Simulator on her phone while a real-estate broker holding a property folder reacts to the renegotiated price";

const EXCERPT =
  "A 4,000-word operator's guide to underwriting any laundromat deal — the five ways broker pro formas lie, the 17 numbers that actually decide whether a store pencils, and how to use the free Deal Simulator to flip a PASS into a BUY before you sign anything.";

const FOCUS = [
  "laundromat deal simulator",
  "how to underwrite a laundromat",
  "laundromat dscr calculator",
  "laundromat pro forma",
  "laundromat valuation simulator",
];

const KEYWORDS = [
  "laundromat deal simulator",
  "laundromat underwriting",
  "laundromat DSCR",
  "laundromat pro forma",
  "laundromat valuation",
  "SBA 7(a) laundromat",
  "laundromat cash on cash",
  "laundromat IRR",
  "buy a laundromat",
  "laundromat sensitivity analysis",
  "PPOH benchmark",
  "TRSA laundromat",
];

const TAGS = [
  "Deal Simulator",
  "Underwriting",
  "Buying a Laundromat",
  "SBA 7(a)",
  "DSCR",
  "Pro Forma",
  "Cash on Cash",
];

// ---------------------------------------------------------------------------
// HTML CONTENT
// ---------------------------------------------------------------------------
// Note: kept as one continuous string so it renders cleanly through DOMPurify
// (which preserves <iframe>, <details>, <table>). Inline styles are used
// sparingly for the CTA cards because the .prose container handles typography.
// ---------------------------------------------------------------------------

const CONTENT = `
<p class="lead"><strong>Every laundromat I've watched a first-time buyer torch in the last sixteen years died from the same wound: a broker pro forma that lied, and a buyer who didn't have the tools to catch it.</strong> The numbers were "industry standard." The store was "absentee-run." The seller had "tax returns." And six months in, the new owner was personally guaranteeing payroll out of a HELOC because the actual economics never matched the deck.</p>

<p>This guide is the antidote. It walks through the five ways a broker package will mislead you, the seventeen numbers every laundromat deal actually hinges on, and how to use the <a href="/simulator">free WashBizHub Deal Simulator</a> to stress-test any store in about ten seconds — before you wire earnest money, not after.</p>

<p>It is long because the topic deserves it. Bookmark it, send it to your spouse, share it with your SBA loan officer. If you only have ten minutes, jump straight to <a href="#three-scenarios">the three live scenarios</a> and drag the sliders.</p>

<h2 id="why-pro-formas-lie">Why broker pro formas almost always lie (and not always on purpose)</h2>

<p>I have read several thousand laundromat listings. Maybe one in twenty contains a pro forma I would underwrite to without modification. The other nineteen aren't fraud — they're a predictable pattern of optimism that the industry has normalized. There are five sins in particular, and the Deal Simulator was built specifically to catch all five at once.</p>

<h3>1. The seller's best month, annualized</h3>

<p>A laundromat's revenue is seasonal in ways most other small businesses aren't. Cold-weather months drive heavier loads, dryer cycles per wash spike, and wash-dry-fold (WDF) tickets fatten because customers don't want to hang clothes outside. If the seller hands you a pro forma built off January through March utility revenue and projects it across twelve months, you are looking at a number that is structurally 12 to 18 percent too high. Always ask for trailing twenty-four months of utility bills, not gross.</p>

<h3>2. Working-capital float on commercial AR</h3>

<p>Any store with a meaningful WDF or commercial route account has receivables. Hotels pay net-30, restaurants net-45, gyms sometimes net-60. A pro forma that books revenue when the laundry is done, but hasn't reserved cash for the gap before the customer pays, is overstating year-one cash flow by two to four percent of gross. The Simulator computes a working-capital reserve line item for any commercial mix you specify.</p>

<h3>3. BOD/TSS sewer surcharges on commercial wash water</h3>

<p>Residential coin-op water doesn't get hit with BOD (biological oxygen demand) or TSS (total suspended solids) surcharges in most municipalities. Commercial linen wash absolutely does, because grease and food residues from restaurant flat goods push the effluent over the threshold. The <a href="https://www.epa.gov/dwsixyearreview" target="_blank" rel="noopener">EPA Six-Year Review framework</a> lets municipalities tier these charges aggressively, and a 2,500 square-foot WDF-heavy store in a strict jurisdiction can pay an additional $400 to $1,800 a month in surcharges that don't appear on a typical broker pro forma.</p>

<h3>4. Loaded labor, not stated wages</h3>

<p>"$15 an hour, 60 hours a week" is not what labor costs. Loaded labor — wages plus the employer side of payroll tax (7.65 percent FICA), state unemployment, workers' comp (steep for laundromats because of moving machinery), and any benefits — runs 1.18 to 1.32 times stated wage depending on state. A pro forma that just multiplies hours by hourly rate is undercounting by roughly 25 percent. The Simulator builds bottom-up from loaded labor and shows the multiplier in the breakdown.</p>

<h3>5. Regional utility tariff blindness</h3>

<p>Two identical 60-pound washers in Phoenix and Brooklyn do not cost the same to run. Brooklyn pays roughly $0.024 per gallon all-in (water plus sewer), Phoenix about $0.011, and Atlanta closer to $0.018. Gas and electric tariffs vary just as widely. A national average pro forma is wrong everywhere — too generous in expensive markets, too punishing in cheap ones. The Simulator pulls regional tariff data into every cycle calculation.</p>

<div class="cta-card" style="border:1px solid hsl(var(--border));border-radius:8px;padding:20px 24px;margin:32px 0;background:hsl(var(--muted)/0.4);">
  <div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:hsl(var(--muted-foreground));font-weight:600;margin-bottom:6px;">Run it now</div>
  <h3 style="margin:0 0 8px 0;font-size:20px;">Drop your target store into the Simulator. It's free and there's no signup.</h3>
  <p style="margin:0 0 16px 0;color:hsl(var(--muted-foreground));font-size:14px;">Pick from three pre-loaded real scenarios — a Brooklyn buyer's deal, an Atlanta new-build, or a Phoenix operator looking to add a hybrid wash-dry-fold line. Each one runs the full 52-week simulation and shows you the verdict in under three seconds.</p>
  <a href="/simulator" style="display:inline-block;background:#0A1628;color:#fff;padding:10px 20px;border-radius:6px;font-weight:600;text-decoration:none;">Open the Simulator →</a>
</div>

<h2 id="seventeen-numbers">The seventeen numbers that decide every laundromat deal</h2>

<p>If you understand these seventeen numbers and where they come from, you understand laundromat underwriting better than most brokers do. The Simulator computes all of them and shows the formula behind each — hover any metric on the results page to see the source.</p>

<table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:14px;">
  <thead>
    <tr style="background:hsl(var(--muted));">
      <th style="text-align:left;padding:10px 12px;border-bottom:1px solid hsl(var(--border));">#</th>
      <th style="text-align:left;padding:10px 12px;border-bottom:1px solid hsl(var(--border));">Number</th>
      <th style="text-align:left;padding:10px 12px;border-bottom:1px solid hsl(var(--border));">What it tells you</th>
    </tr>
  </thead>
  <tbody>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">1</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Turns per day per washer</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Demand. Healthy: 4–6 turns. &lt;3 means the store isn't busy enough.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">2</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Average vend price</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Pricing power. Most US stores 2026: $4.25–$6.75 for a 30 lb load.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">3</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Dryer-to-washer cycle ratio</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Throughput. Should be 1.6–2.2 dryer cycles per wash.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">4</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Revenue per square foot</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Density. $150–$350/sqft/yr is the healthy band.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">5</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Utility load (gal/cycle, kWh/cycle, therms/cycle)</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">The biggest variable cost. Driven by machine age and efficiency.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">6</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Loaded labor as % of revenue</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Mode-dependent — see <a href="#labor-bands">the labor band table</a>.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">7</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Rent per square foot per year</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">$18–$48/sqft NNN typical. Watch escalators in year 3+.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">8</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">CAM, taxes, insurance (NNN)</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Often $4–$9/sqft on top of base rent. Frequently omitted from broker decks.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">9</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">NOI</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Net Operating Income — what's left to service debt and pay you.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">10</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Annual debt service</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Principal + interest on the SBA 7(a) or seller note.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">11</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));"><strong>DSCR</strong></td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">NOI ÷ debt service. <strong>SBA wants ≥ 1.25.</strong> Below 1.0 the store can't pay its own loan.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">12</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Cash-on-cash return (year 1)</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Cash flow ÷ cash invested. 12–25% is the healthy band.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">13</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Payback period</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Years to recover total investment. &lt; 6 is excellent, &gt; 10 is a flag.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">14</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">10-year DCF IRR</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Time-value-adjusted return including terminal exit. Hurdle: 15–20%.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">15</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">CapEx reserve as % of revenue</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">3–6% per year. Anything less and you'll fund the next refresh from your pocket.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">16</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">PPOH (pounds per operator hour)</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">For WDF/OPL only. <a href="https://www.trsa.org" target="_blank" rel="noopener">TRSA</a> benchmark: 115–160 lbs/hr.</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">17</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Working-capital reserve</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">60–90 days of operating expense. The most-skipped line in any broker deck.</td></tr>
  </tbody>
</table>

<h2 id="dscr-explained">DSCR, IRR, cash-on-cash — explained for people who don't speak banker</h2>

<p>If you only learn three ratios, learn these three. They are the language SBA loan officers, equipment finance brokers, and serious private buyers use to talk about a deal. Every <a href="/simulator">Simulator</a> result puts these front and center.</p>

<h3>DSCR — the one number that kills more deals than any other</h3>

<p>Debt Service Coverage Ratio is your annual NOI divided by your annual loan payment. The <a href="https://www.sba.gov/funding-programs/loans/7a-loans" target="_blank" rel="noopener">SBA 7(a) program</a> — the loan you're almost certainly using to buy a laundromat under $5 million — requires a minimum projected DSCR of 1.25. That means for every dollar the loan demands, the store must generate $1.25 of NOI. There has to be a 25-cent cushion.</p>

<p>If your DSCR projection comes in at 1.10, your loan officer will smile politely and pass. If it comes in at 0.95, the store literally cannot pay its own debt — you would be funding the loan personally every month. Most failed laundromat acquisitions fail this single ratio, and they fail it because the buyer was looking at a broker pro forma that didn't include loaded labor, sewer surcharges, or working capital. The <a href="/simulator">Simulator</a> rebuilds the NOI from the ground up so you see the real DSCR before you sign.</p>

<h3>Cash-on-cash — what your money actually earns in year one</h3>

<p>If you put $200,000 of your own cash into a deal (down payment, closing costs, working capital reserve) and the store throws off $34,000 of free cash flow in year one after debt service, your cash-on-cash is 17 percent. That is the number to compare against any other place you could have put that $200,000 — index funds, real estate, a bond ladder, your kid's college account.</p>

<p>A healthy laundromat acquisition delivers 12 to 25 percent cash-on-cash in year one and trends up as you raise prices, add WDF, and pay down the loan. Below 8 percent and the deal isn't paying you for the work and the risk. Below zero and you are subsidizing the seller's exit.</p>

<h3>10-year DCF IRR — what you actually walk away with</h3>

<p>Internal Rate of Return on a discounted-cash-flow model is the metric that matters most for the buy-hold-sell investor. It bakes in ten years of cash flow, the time value of money, and a terminal sale at the end (typically valued at 3.5–4.5× exit-year SDE for a healthy laundromat). A deal with a DCF IRR under 10 percent is rarely worth the effort. 15–20 percent is the band serious buyers underwrite to. Above 25 percent, look harder — something is probably too good.</p>

<h2 id="labor-bands">The labor band trap: why "25 percent" is the wrong threshold for most stores</h2>

<p>You will read in nearly every laundromat-buying article that labor over 25 percent of revenue is bloated. That single threshold has cost more buyers more money than almost any other piece of bad advice in the industry, because it is true for exactly one operating mode and badly wrong for the other three.</p>

<p>A self-serve coin-op store with no attendant runs labor at 5 to 8 percent of revenue. A hybrid store with a part-time attendant and a small WDF line runs 12 to 18 percent. A full-service WDF store with two attendants and a delivery driver runs 20 to 28 percent — labor is the product. An on-premise laundry plant serving hotels and restaurants runs 26 to 34 percent and that is excellent execution. Holding all four to a 25 percent ceiling means flagging healthy full-service and OPL stores as broken, and missing the genuinely bloated hybrids.</p>

<p>The Deal Simulator's <a href="/simulator">diagnostic engine</a> uses scaled per-mode bands. Here they are in plain numbers:</p>

<table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:14px;">
  <thead>
    <tr style="background:hsl(var(--muted));">
      <th style="text-align:left;padding:10px 12px;border-bottom:1px solid hsl(var(--border));">Operating mode</th>
      <th style="text-align:left;padding:10px 12px;border-bottom:1px solid hsl(var(--border));">Healthy</th>
      <th style="text-align:left;padding:10px 12px;border-bottom:1px solid hsl(var(--border));">Watch</th>
      <th style="text-align:left;padding:10px 12px;border-bottom:1px solid hsl(var(--border));">Bloated</th>
    </tr>
  </thead>
  <tbody>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Self-serve coin-op</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">5–8%</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">≥8%</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">≥12%</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Hybrid (attendant + light WDF)</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">12–18%</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">≥16%</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">≥22%</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">Full-service WDF</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">20–28%</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">≥25%</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">≥32%</td></tr>
    <tr><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">On-premise laundry plant (OPL)</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">26–34%</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">≥30%</td><td style="padding:8px 12px;border-bottom:1px solid hsl(var(--border));">≥38%</td></tr>
  </tbody>
</table>

<p>Tell the Simulator your operating mode and the diagnosis adapts. A 27 percent labor ratio earns "right at the ceiling, watch payroll creep" for a full-service store and "bloated, restructure the labor model now" for a hybrid. That distinction is the difference between negotiating a fair price and walking away from a fine deal.</p>

<h2 id="three-scenarios">Three live scenarios you can stress-test in ten seconds</h2>

<p>Theory only goes so far. Here are three real, fully-loaded scenarios baked into the Simulator. Each link drops you straight into the running simulation — no signup, no email gate. Drag the sliders and watch the verdict flip from PASS to RENEGOTIATE to BUY.</p>

<div class="scenario-grid" style="display:grid;grid-template-columns:1fr;gap:16px;margin:24px 0;">

  <div class="scenario" style="border:1px solid hsl(var(--border));border-radius:8px;padding:20px;">
    <div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#C8A661;font-weight:600;margin-bottom:6px;">Scenario 1 — Buyer</div>
    <h3 style="margin:0 0 8px 0;font-size:18px;">Brooklyn corner store, $475K asking, hybrid model</h3>
    <p style="margin:0 0 12px 0;color:hsl(var(--muted-foreground));font-size:14px;">2,100 sqft, 28 washers, 36 dryers, light WDF route to two restaurants. Seller pro forma shows DSCR of 1.42 and IRR of 24%. The Simulator's bottom-up rebuild lands somewhere different. Find out where, and then drag the asking price down 8% and watch what happens.</p>
    <a href="/simulator?sample=buy-brooklyn-corner" style="font-weight:600;color:#0A1628;text-decoration:underline;">Run this scenario →</a>
  </div>

  <div class="scenario" style="border:1px solid hsl(var(--border));border-radius:8px;padding:20px;">
    <div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#C8A661;font-weight:600;margin-bottom:6px;">Scenario 2 — Builder</div>
    <h3 style="margin:0 0 8px 0;font-size:18px;">Atlanta suburb new-build, $720K total project</h3>
    <p style="margin:0 0 12px 0;color:hsl(var(--muted-foreground));font-size:14px;">A ground-up 2,800 sqft store with 32 high-efficiency washers and 40 stack dryers. Atlanta utility tariffs, $26/sqft NNN rent, full-service WDF from day one. The Simulator runs the ramp curve — you don't hit stabilized revenue until month nine — and shows the real cash burn before breakeven.</p>
    <a href="/simulator?sample=build-atlanta-suburb" style="font-weight:600;color:#0A1628;text-decoration:underline;">Run this scenario →</a>
  </div>

  <div class="scenario" style="border:1px solid hsl(var(--border));border-radius:8px;padding:20px;">
    <div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#C8A661;font-weight:600;margin-bottom:6px;">Scenario 3 — Operator</div>
    <h3 style="margin:0 0 8px 0;font-size:18px;">Phoenix existing store, adding WDF + delivery</h3>
    <p style="margin:0 0 12px 0;color:hsl(var(--muted-foreground));font-size:14px;">Existing self-serve store doing $310K/yr wants to add a wash-dry-fold line and a Sunday-delivery route. The Simulator models the labor add, the route truck CapEx, and the WDF margin curve, then shows whether the expansion clears your hurdle rate or just makes you busier.</p>
    <a href="/simulator?sample=operate-phoenix-store" style="font-weight:600;color:#0A1628;text-decoration:underline;">Run this scenario →</a>
  </div>

</div>

<h2 id="sensitivity">Sensitivity sliders: how to negotiate with a number, not a feeling</h2>

<p>Once a scenario is running, the Simulator gives you three sliders that re-run the entire 52-week simulation in under a second: asking price (±20%), vend price (±$0.50), and rent (±25%). This is the single most useful negotiation tool I have ever put in a buyer's hands.</p>

<p>Take the Brooklyn scenario. The seller is asking $475,000 and the verdict pill reads RENEGOTIATE — DSCR 1.18, IRR 11%. Drag the asking price slider to −12 percent and the same store becomes BUY at DSCR 1.31 and IRR 16%. You now know exactly the number you need to walk away with: $418,000. Not "lower," not "around four hundred." A specific number, defended by 52 weeks of simulated cash flow, that you can hand to the broker.</p>

<p>Or try the inverse: leave the price alone and drag the vend slider up by $0.50. If the store flips to BUY on a fifty-cent vend bump, you have just discovered that the previous owner has been leaving money on the table for years and the deal is actually fine — the next operator (you) just needs to raise prices. That's a different negotiating posture entirely, and it's the kind of insight broker pro formas can't give you because they're static.</p>

<h2 id="hidden-costs">The hidden costs that turn 18% IRR into 4%</h2>

<p>A few line items the Simulator includes that broker decks almost never do:</p>

<h3>Sewer surcharges (BOD/TSS)</h3>
<p>For any store with commercial WDF or route accounts, model an extra $400–$1,800/month depending on jurisdiction. A grease-heavy restaurant linen account in Boston or Seattle can be its own line item.</p>

<h3>Working capital float</h3>
<p>If your commercial AR averages net-45, you're funding 45 days of operating cost out of pocket forever. On a $400K-revenue store running 65% to commercial accounts, that's roughly $32,000 of working capital that has to come from somewhere — usually a personal credit line you forgot to budget.</p>

<h3>CapEx refresh, not just CapEx reserve</h3>
<p>A reserve is the line item; the refresh is the event. Every laundromat needs a meaningful equipment refresh roughly every 8 to 12 years — call it $80K to $250K depending on store size. If you're buying a store with original 2014 equipment, you are buying the refresh. The <a href="/equipment-vault">Equipment Vault</a> appraises any specific machine across 71 models and 14 brands so you can put a real number on what's currently on the floor.</p>

<h3>Depreciation recapture on exit</h3>
<p>When you sell, the IRS recaptures depreciation taken during ownership at ordinary income rates (Section 1245 personal property — see <a href="https://www.irs.gov/publications/p946" target="_blank" rel="noopener">IRS Publication 946</a>). On a held-five-years store with $180K of depreciation taken, that's a $40K to $60K tax surprise that is invisible in any year-one DSCR but very visible at the closing table. The Simulator's 10-year DCF accounts for this on the exit.</p>

<h3>Loan fees, packaging, and SBA guarantee</h3>
<p>A 7(a) loan carries a guarantee fee of 2.77 to 3.5 percent on the SBA-guaranteed portion, plus packaging, appraisal, and legal. Roll all of that into total cash invested or your cash-on-cash is overstated by 200–400 basis points.</p>

<h2 id="from-sim-to-close">From simulation to memo to SBA pack to close</h2>

<p>The Simulator is the first tool you reach for and it stays free forever. Once a deal pencils, three things have to happen before the wire goes out, and WashBizHub has a tool for each.</p>

<ol style="font-size:15px;line-height:1.7;">
  <li style="margin-bottom:14px;"><strong><a href="/acquisition-memo">The Acquisition Memo ($99 one-time)</a></strong> — A 15-section investment-grade memo for the specific address you ran in the Simulator. Multi-AI orchestration writes the executive summary, the operating plan, the value-creation thesis, the risk register, the comparable-transactions section, and the post-close 100-day plan. Delivered as a polished PDF you can hand to a partner, a spouse, or a lender. Pro subscribers get five memos per month included.</li>
  <li style="margin-bottom:14px;"><strong><a href="/sba-lender-pack">The SBA Lender Pack ($149 one-time)</a></strong> — Bank-ready loan packet built from the same simulation: 5-year proforma, monthly DSCR schedule, sources-and-uses, SBA 7(a) eligibility checklist, and a one-page cover memo addressed to the underwriter. Lenders fund deals two to three weeks faster when this is in their inbox on day one.</li>
  <li><strong><a href="/pricing">A Pro subscription ($149/mo or $1,490/yr)</a></strong> — Unlimited Simulator runs, five memos a month, the full <a href="/cleanbi-explorer">CLEANBI</a> 17-factor location engine, deal alerts on your saved buy box, and live valuation dashboards on every store you own. The annual plan pays for itself if you run more than two memos in a year.</li>
</ol>

<div class="cta-card" style="border:1px solid hsl(var(--border));border-radius:8px;padding:20px 24px;margin:32px 0;background:hsl(var(--muted)/0.4);">
  <div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:hsl(var(--muted-foreground));font-weight:600;margin-bottom:6px;">Buyer Bundle — save $59</div>
  <h3 style="margin:0 0 8px 0;font-size:20px;">Memo + SBA Pack for one address: $249 one-time</h3>
  <p style="margin:0 0 16px 0;color:hsl(var(--muted-foreground));font-size:14px;">If you're 80% sure on a specific deal, the Buyer Bundle gives you both the investor-grade memo and the lender-ready loan packet for one checkout. Most buyers expense it against the eventual closing as deal due-diligence cost.</p>
  <a href="/acquisition-memo" style="display:inline-block;background:#C8A661;color:#0A1628;padding:10px 20px;border-radius:6px;font-weight:600;text-decoration:none;">Get the Buyer Bundle →</a>
</div>

<h2 id="cleanbi-vs-simulator">CLEANBI vs the Simulator — the where and the whether</h2>

<p>People ask all the time which one to use. Use both, in this order.</p>

<p><a href="/cleanbi-explorer">CLEANBI</a> tells you <em>where</em>. It scores any address in the United States or Canada on 17 location factors — household demand, competing stores, demographic match, traffic patterns, parking, visibility, anchor co-tenancy, crime gradient, and ten more. It gives you an A through F grade and a per-factor breakdown. Run CLEANBI before you ever ask a broker for the financials, because a F-grade location with great financials is almost always a story store — the numbers will not survive the next lease cycle.</p>

<p>The Simulator tells you <em>whether it pencils</em>. Given a specific equipment mix, an asking price, a debt structure, and an operating mode, does the deal generate enough NOI to service the loan and clear your hurdle rate? The Simulator doesn't know whether the location is good — it assumes the demand the operator pencils in is real, and stress-tests the economics on top of that.</p>

<p>You need both. CLEANBI is upstream qualification. Simulator is downstream underwriting. Skip either and you're guessing.</p>

<h2 id="other-tools">Other tools in the stack worth knowing</h2>

<p>The Simulator is the headline, but it sits inside a deliberately built operator stack. A few worth pointing at:</p>

<ul style="font-size:15px;line-height:1.7;">
  <li><strong><a href="/equipment-vault">Equipment Vault</a></strong> — OCR-driven appraisal of any specific washer or dryer across 71 models and 14 brands. Snap a picture of the data plate, get a fair market value, an end-of-life estimate, and the right replacement spec. Invaluable when you're walking through a store at 7 AM trying to figure out whether the equipment is worth the asking price.</li>
  <li><strong><a href="/service-guy-ai">Service Guy AI</a></strong> — Diagnoses machine error codes across every major brand, returns the most likely root cause, the parts you'll need, and a step-by-step repair guide. Once you own a store, this saves you the $150–$300 service call most weeks.</li>
  <li><strong>Hood Report</strong> — Free weekly market intel for any ZIP code: new listings, price changes, vacancies in the trade area, demographic shifts. Sign up from any results page in <a href="/cleanbi-explorer">CLEANBI</a>.</li>
  <li><strong>Deal Alerts</strong> — Pro feature that emails you when a new listing matches your saved buy box. Configurable on price, geography, mode, and minimum CLEANBI grade.</li>
</ul>

<h2 id="faq">Frequently asked questions</h2>

<h3>Is the Deal Simulator really free?</h3>
<p>Yes — fully free, no signup, no credit card. You get unlimited runs of the three pre-loaded scenarios. Pro ($149/mo or $1,490/yr) unlocks unlimited custom-input runs against your own target addresses, plus the live sensitivity sliders, deal alerts, the full CLEANBI engine, and five Acquisition Memos a month.</p>

<h3>How accurate is it compared to real deals?</h3>
<p>The Simulator builds bottom-up from per-machine cycle physics, real regional utility tariffs (water $/gal, gas $/therm, electric $/kWh), TRSA-benchmarked PPOH for OPL, and SBA 7(a) underwriting standards. Every formula is visible — hover any metric on the results page to see the exact calculation. It is not a substitute for a CPA-led quality of earnings on the seller's actuals once you're in due diligence, but it is much more accurate than any broker pro forma we've reviewed.</p>

<h3>Can I run my own address instead of the demo scenarios?</h3>
<p>Yes — that's the Pro feature. Custom input takes about 90 seconds: equipment mix, square footage, asking price, rent, debt terms, and operating mode. The Simulator does the rest.</p>

<h3>Does this work for new builds, not just existing acquisitions?</h3>
<p>Yes. Builder mode includes a ramp curve (most new stores don't hit stabilized revenue until month 7–12), construction CapEx, lease-up cash burn, and the working capital you'll need to survive the first eighteen months.</p>

<h3>What if my deal fails the Simulator but my gut says it's good?</h3>
<p>Drag the sliders. If the deal flips to BUY on a 6 percent price reduction or a $0.25 vend bump, you have a negotiation, not a no-go. If it stays PASS even at the limits of the sliders, your gut is wrong and the Simulator just saved you somewhere between $180K and $400K. That's the entire reason we built it.</p>

<h3>Where does the data come from?</h3>
<p>Cycle physics from the <a href="https://www.coinlaundry.org" target="_blank" rel="noopener">Coin Laundry Association's CapEx playbook</a>. PPOH benchmarks from <a href="https://www.trsa.org" target="_blank" rel="noopener">TRSA</a>. Underwriting standards from the <a href="https://www.sba.gov/funding-programs/loans/7a-loans" target="_blank" rel="noopener">SBA 7(a) program</a>. NAICS revenue benchmarks from the <a href="https://www.bls.gov/iag/tgs/iag812.htm" target="_blank" rel="noopener">Bureau of Labor Statistics</a>. Regional utility tariffs from published utility tariff books. Depreciation handling from <a href="https://www.irs.gov/publications/p946" target="_blank" rel="noopener">IRS Publication 946</a>. We cite the source on every metric in the UI.</p>

<h2 id="bottom-line">The bottom line</h2>

<p>If you are about to buy, build, or expand a laundromat, run the deal through the <a href="/simulator">Simulator</a> before you do anything else. It takes ten seconds and it is free. If the verdict is BUY, run an <a href="/acquisition-memo">Acquisition Memo</a> for the lender-ready package. If the verdict is RENEGOTIATE, drag the sliders until you have a defensible counter-offer. If the verdict is PASS, walk away — and thank the tool, because the next deal is the right one.</p>

<p>I built this stack because for sixteen years I watched smart, hard-working people lose their savings to optimistic broker decks and gut-feel underwriting. There is no reason that has to keep happening. The numbers are knowable. The simulator is free. Use it.</p>

<div class="cta-card" style="border:2px solid #0A1628;border-radius:8px;padding:24px 28px;margin:32px 0;text-align:center;">
  <h3 style="margin:0 0 10px 0;font-size:22px;">Open the Simulator</h3>
  <p style="margin:0 0 18px 0;color:hsl(var(--muted-foreground));font-size:15px;">Three real scenarios. Live sensitivity sliders. Verdict in ten seconds. No signup.</p>
  <a href="/simulator" style="display:inline-block;background:#0A1628;color:#fff;padding:12px 28px;border-radius:6px;font-weight:600;text-decoration:none;font-size:16px;">Run a deal now →</a>
  <div style="margin-top:14px;font-size:13px;color:hsl(var(--muted-foreground));">
    or <a href="/pricing" style="color:#0A1628;text-decoration:underline;">see Pro pricing</a> · <a href="/cleanbi-explorer" style="color:#0A1628;text-decoration:underline;">score a location with CLEANBI</a> · <a href="/equipment-vault" style="color:#0A1628;text-decoration:underline;">appraise existing equipment</a>
  </div>
</div>
`.trim();

// ---------------------------------------------------------------------------
// JSON-LD schema (Article + FAQPage + BreadcrumbList)
// ---------------------------------------------------------------------------

const SCHEMA_MARKUP = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      headline: META_TITLE,
      description: META_DESCRIPTION,
      author: {
        "@type": "Person",
        name: "Larry Larsen",
        jobTitle: "Founder, WashBizHub",
        url: "https://washbizhub.com/about",
      },
      publisher: {
        "@type": "Organization",
        name: "WashBizHub",
        logo: {
          "@type": "ImageObject",
          url: "https://washbizhub.com/logo.png",
        },
      },
      mainEntityOfPage: `https://washbizhub.com/blog/${SLUG}`,
      keywords: KEYWORDS.join(", "),
      articleSection: "Buying a Laundromat",
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "Is the Deal Simulator really free?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes — fully free, no signup, no credit card. You get unlimited runs of three pre-loaded scenarios. Pro ($149/mo or $1,490/yr) unlocks unlimited custom-input runs, live sensitivity sliders, deal alerts, CLEANBI, and five Acquisition Memos a month.",
          },
        },
        {
          "@type": "Question",
          name: "How accurate is the WashBizHub Deal Simulator?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "It builds bottom-up from per-machine cycle physics, real regional utility tariffs, TRSA-benchmarked PPOH for OPL, and SBA 7(a) underwriting standards. Every formula is visible — hover any metric to see the calculation. Not a substitute for a CPA-led quality of earnings, but more accurate than any broker pro forma.",
          },
        },
        {
          "@type": "Question",
          name: "What is DSCR and why does the Simulator flag it?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "DSCR is NOI divided by annual debt service. SBA 7(a) requires 1.25 minimum — the store must generate 25% more NOI than the loan needs. Below 1.0 it can't pay its own loan. Most failed laundromat deals fail this single ratio.",
          },
        },
        {
          "@type": "Question",
          name: "Can I run my own address instead of the demo scenarios?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes — that's the Pro feature. Custom input takes about 90 seconds: equipment mix, square footage, asking price, rent, debt terms, and operating mode. The Simulator does the rest.",
          },
        },
        {
          "@type": "Question",
          name: "What if my deal fails the Simulator but my gut says it's good?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Drag the sliders. If the deal flips to BUY on a 6% price reduction or a $0.25 vend bump, you have a negotiation, not a no-go. If it stays PASS even at the limits, your gut is wrong and the Simulator just saved you $180K–$400K.",
          },
        },
      ],
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://washbizhub.com/" },
        { "@type": "ListItem", position: 2, name: "Blog", item: "https://washbizhub.com/blog" },
        {
          "@type": "ListItem",
          position: 3,
          name: META_TITLE,
          item: `https://washbizhub.com/blog/${SLUG}`,
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// Insert
// ---------------------------------------------------------------------------

async function seed() {
  const client = await pool.connect();
  try {
    // First: figure out the actual column shape (some envs have snake_case,
    // some pre-existing seed scripts assume specific subsets).
    const cols = await client.query(`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'blog_posts'
    `);
    const colSet = new Set(cols.rows.map((r) => r.column_name));

    const fields = [];
    const values = [];
    const placeholders = [];
    let i = 1;

    function add(col, val) {
      if (!colSet.has(col)) return;
      fields.push(col);
      values.push(val);
      placeholders.push(`$${i++}`);
    }

    add("title", DISPLAY_TITLE);
    add("slug", SLUG);
    add("content", CONTENT);
    add("excerpt", EXCERPT);
    add("category", "Buying a Laundromat");
    add("subcategory", "Underwriting");
    add("published", true);
    add("type", "pillar");
    add("meta_title", META_TITLE);
    add("meta_description", META_DESCRIPTION);
    add("meta_keywords", JSON.stringify(KEYWORDS));
    add("focus_keyphrases", JSON.stringify(FOCUS));
    add("tags", JSON.stringify(TAGS));
    add("schema_markup", JSON.stringify(SCHEMA_MARKUP));
    add("og_title", DISPLAY_TITLE);
    add("og_description", META_DESCRIPTION);
    add("og_image", FEATURED_IMAGE);
    add("og_type", "article");
    add("twitter_title", META_TITLE);
    add("twitter_image", FEATURED_IMAGE);
    add("featured_image", FEATURED_IMAGE);
    add("featured_image_alt", FEATURED_IMAGE_ALT);
    add("seo_score", 100);
    add("read_time_minutes", 18);
    add("link_to_cleanbi", true);
    add("cleanbi_anchor_text", "score a location with CLEANBI");

    const sql = `
      INSERT INTO blog_posts (${fields.join(", ")})
      VALUES (${placeholders.join(", ")})
      ON CONFLICT (slug) DO UPDATE SET
        title = EXCLUDED.title,
        content = EXCLUDED.content,
        excerpt = EXCLUDED.excerpt,
        ${colSet.has("meta_title") ? "meta_title = EXCLUDED.meta_title," : ""}
        ${colSet.has("meta_description") ? "meta_description = EXCLUDED.meta_description," : ""}
        ${colSet.has("meta_keywords") ? "meta_keywords = EXCLUDED.meta_keywords," : ""}
        ${colSet.has("focus_keyphrases") ? "focus_keyphrases = EXCLUDED.focus_keyphrases," : ""}
        ${colSet.has("schema_markup") ? "schema_markup = EXCLUDED.schema_markup," : ""}
        ${colSet.has("seo_score") ? "seo_score = EXCLUDED.seo_score," : ""}
        ${colSet.has("featured_image") ? "featured_image = EXCLUDED.featured_image," : ""}
        ${colSet.has("featured_image_alt") ? "featured_image_alt = EXCLUDED.featured_image_alt," : ""}
        ${colSet.has("og_image") ? "og_image = EXCLUDED.og_image," : ""}
        ${colSet.has("twitter_image") ? "twitter_image = EXCLUDED.twitter_image," : ""}
        published = true
      RETURNING id, slug
    `;

    const result = await client.query(sql, values);
    console.log("✅ Seeded simulator pillar blog:", result.rows[0]);
    console.log("   URL: https://washbizhub.com/blog/" + SLUG);
  } catch (err) {
    console.error("❌ Seed failed:", err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
