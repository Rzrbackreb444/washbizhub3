const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const AAD = 'https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry';
const IMG = '/attached_assets/big_dexter_laundromat_1765330833076.jpg';

function cta() {
  return `<div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 8px; padding: 28px; margin: 32px 0; border: 1px solid #C8A661;">
  <p style="color: #C8A661; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 8px;">Preferred Equipment Partner</p>
  <h3 style="color: #ffffff; margin: 0 0 12px 0; font-size: 22px;">Need New or Replacement Equipment?</h3>
  <p style="color: #cbd5e1; margin-bottom: 20px;">AAdvantage Laundry Systems provides <strong style="color: #ffffff;">factory-direct Dexter &amp; Continental Girbau pricing</strong>, professional installation, and ongoing service support.</p>
  <a href="${AAD}" target="_blank" rel="noopener" style="display: inline-block; background: #C8A661; color: #1a1a2e; padding: 14px 32px; border-radius: 6px; font-weight: 700; text-decoration: none; font-size: 16px;">Request Your Free Equipment Quote</a>
</div>`;
}
function expert(text) {
  return `<div style="background: rgba(200,166,97,0.08); border-left: 4px solid #C8A661; padding: 20px; margin: 24px 0; border-radius: 0 8px 8px 0;"><p style="color: #C8A661; font-weight: 700; margin-bottom: 8px;">Expert Insight</p><p>${text}</p></div>`;
}
function tip(text) {
  return `<div style="background: rgba(34,197,94,0.08); border-left: 4px solid #22C55E; padding: 20px; margin: 24px 0; border-radius: 0 8px 8px 0;"><p style="color: #22C55E; font-weight: 700; margin-bottom: 8px;">Pro Tip</p><p>${text}</p></div>`;
}
function img(alt) {
  return `<img src="${IMG}" alt="${alt}" style="width:100%; border-radius: 8px; margin: 24px 0;" loading="lazy" />`;
}

const posts = [
  {
    title: 'Laundromat Water Leak Diagnosis & Repair: Complete Guide',
    slug: 'laundromat-water-leak-diagnosis-repair-guide',
    excerpt: 'Diagnose and fix laundromat water leaks fast. Covers inlet valves, door seals, drain pumps, plumbing connections, and emergency response steps.',
    category: 'Equipment & Service', subcategory: 'diagnostics',
    meta_title: 'Laundromat Water Leak Diagnosis & Repair: Complete Guide | WashBizHub',
    meta_description: 'Find and fix laundromat water leaks fast. Complete guide to inlet valve, door seal, drain pump, and plumbing leak diagnosis with repair costs and prevention tips.',
    meta_keywords: JSON.stringify(['laundromat water leak','commercial washer leaking','laundromat flood','washer door seal leak','laundromat plumbing repair']),
    focus_keyphrases: JSON.stringify(['laundromat water leak','commercial washer leaking water']),
    featured_image: IMG, featured_image_alt: 'Laundromat plumbing and water connections behind commercial washers',
    get content() { return `
<p>Water leaks are the <strong>most destructive and expensive emergency</strong> in a laundromat. A single undetected leak can cause thousands in floor damage, displace customers for days, and spike your water bill. This guide helps you identify the source fast and fix it.</p>

${img('Commercial laundromat showing water supply connections and plumbing')}

<h2>The 6 Most Common Leak Sources</h2>

<table style="width:100%; border-collapse: collapse; margin: 20px 0;">
<thead style="background: #09152B;"><tr>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Source</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Frequency</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Detection</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Repair Cost</th>
</tr></thead>
<tbody>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Door Seal / Boot</td><td style="padding: 10px; border: 1px solid #1e3a5f;">30%</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Water at front of machine during fill/wash</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$80–$250</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Inlet Valve</td><td style="padding: 10px; border: 1px solid #1e3a5f;">25%</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Dripping at rear connections, even when off</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$40–$120</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Drain Pump / Hose</td><td style="padding: 10px; border: 1px solid #1e3a5f;">20%</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Water underneath during drain cycle</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$50–$180</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Supply Hose</td><td style="padding: 10px; border: 1px solid #1e3a5f;">10%</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Spray or drip at hose connection</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$15–$40</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Tub Seal</td><td style="padding: 10px; border: 1px solid #1e3a5f;">10%</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Water from bottom center (indicates bearing wear)</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$300–$800</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Overflow (Valve stuck)</td><td style="padding: 10px; border: 1px solid #1e3a5f;">5%</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Water spilling from dispenser or door</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$60–$150</td></tr>
</tbody></table>

${expert('A tub seal leak (water from the bottom center) is the most critical — it means the main bearing seal has failed. If you catch it early, you can replace just the seal ($50-$100 part). If you wait, water destroys the bearings and the repair jumps to $400-$800. Check under every machine weekly.')}

<h2>Emergency Leak Response Protocol</h2>

<ol>
<li><strong>Shut off water supply</strong> to the leaking machine immediately (individual shutoff valve)</li>
<li><strong>Power off the machine</strong> — water and electricity are dangerous together</li>
<li><strong>Contain the water</strong> — squeegee toward floor drains, use wet-vac if available</li>
<li><strong>Document damage</strong> — photos for insurance, note timestamp and affected area</li>
<li><strong>Diagnose source</strong> — use <a href="/service-guy-ai">Service Guy AI</a> to identify the issue and get a parts list</li>
<li><strong>Decide: repair or replace</strong> — use our <a href="/roi-calculator">ROI calculator</a> for machines over 10 years old</li>
</ol>

${tip('Install braided stainless steel supply hoses (not rubber) on every machine. They cost $15-$20 each and virtually eliminate hose burst failures, which are the most catastrophic type of laundromat water leak. Replace rubber hoses immediately — they\'re the #1 preventable flood risk.')}

${cta()}

<h2>Leak Prevention Checklist</h2>

<ul>
<li>Replace rubber supply hoses with braided stainless steel</li>
<li>Inspect door seals monthly for tears, debris, and detergent buildup</li>
<li>Check under every machine weekly for moisture</li>
<li>Install water leak sensors ($15-$30 each) with phone alerts</li>
<li>Maintain a master water shutoff accessible to all staff</li>
<li>Keep your floor drains clear and functional</li>
</ul>

<p>Track all leak history and repairs in your <a href="/pos-command-center">POS Command Center</a>. Score your location's infrastructure with <a href="/cleanbi-explorer">CLEANBI Explorer</a>. Browse the <a href="/marketplace">laundromat marketplace</a> for opportunities with updated plumbing.</p>

<h2>Frequently Asked Questions</h2>

<h3>Does my laundromat insurance cover water damage?</h3>
<p>Most commercial property policies cover sudden water damage (burst hose, valve failure) but NOT gradual leaks. Document maintenance records to support claims. Talk to your insurance agent about adding equipment breakdown coverage.</p>

<h3>How often should I replace washing machine supply hoses?</h3>
<p>Rubber hoses: every 3-5 years. Braided stainless: every 8-10 years or upon any visible damage. Label each hose with the installation date using a permanent marker.</p>

<h3>Can a small leak cause big problems?</h3>
<p>Absolutely. A slow door seal leak can damage subflooring over weeks, creating mold issues and structural damage costing $5,000+. Any detected moisture should be investigated immediately. Check our <a href="/error-codes">error code database</a> for leak-related codes.</p>

<h3>Should I install a master water shutoff timer?</h3>
<p>Yes — an automatic water shutoff that closes during business off-hours ($200-$500 installed) prevents catastrophic overnight floods. This is one of the best investments you can make, and some insurance companies offer premium discounts for having one. Use our <a href="/calculators">business calculators</a> to run the ROI.</p>

<p><em>Written by Nick Kremers, third-generation laundromat professional and founder of WashBizHub.</em></p>
`; }
  },

  {
    title: 'Coin Mechanism Troubleshooting & Repair Guide (2026)',
    slug: 'coin-mechanism-troubleshooting-repair-guide-2026',
    excerpt: 'Fix laundromat coin slides, coin acceptors, and hybrid payment systems. Covers jams, false rejects, ESD card readers, and upgrade paths.',
    category: 'Equipment & Service', subcategory: 'diagnostics',
    meta_title: 'Coin Mechanism Troubleshooting & Repair Guide (2026) | WashBizHub',
    meta_description: 'Complete guide to laundromat coin mechanism troubleshooting. Fix coin slide jams, false rejects, ESD readers, and evaluate hybrid payment upgrades.',
    meta_keywords: JSON.stringify(['laundromat coin mechanism','coin slide repair','ESD card reader','laundromat payment repair','coin acceptor troubleshooting']),
    focus_keyphrases: JSON.stringify(['coin mechanism troubleshooting','laundromat coin slide repair']),
    featured_image: IMG, featured_image_alt: 'Coin mechanism and payment system on commercial laundry machine',
    get content() { return `
<p>Coin mechanisms are the <strong>most-touched component</strong> on every laundromat machine, and they take a beating. Jams, false rejects, bent slides, and worn acceptance mechanisms frustrate customers and cost you revenue. This guide covers diagnosis and repair for every type of coin system.</p>

${img('Row of commercial laundry machines with coin and card payment options')}

<h2>Common Coin Mechanism Problems</h2>

<table style="width:100%; border-collapse: collapse; margin: 20px 0;">
<thead style="background: #09152B;"><tr>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Problem</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Cause</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Fix</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Cost</th>
</tr></thead>
<tbody>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Slide won't push in</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Foreign object, bent slide rail</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Clear jam, straighten or replace rail</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$0–$30</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Coins falling through</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Worn acceptance mechanism</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Replace coin acceptance disc</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$15–$45</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">False rejects (good coins returned)</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Dirty cradle, worn springs</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Clean mechanism, replace springs</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$5–$20</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Slug acceptance</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Worn or incorrect acceptance disc</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Replace with correct denomination disc</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$15–$35</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Slide sticks/slow return</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Dirty rails, worn return spring</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Clean and lubricate, replace spring</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$0–$15</td></tr>
</tbody></table>

${expert('Clean every coin mechanism monthly with compressed air and a damp cloth. Remove the slide assembly entirely, clear lint and detergent residue from the channel, and lubricate the rails with a dry silicone spray (never WD-40 — it attracts dust). This 10-minute task per machine prevents 80% of coin mechanism complaints.')}

<h2>ESD Card Reader Troubleshooting</h2>

<p>ESD (Electronic Start Device) readers are increasingly common as laundromats add card/app payment alongside coins:</p>

<ul>
<li><strong>Card not reading:</strong> Clean the card slot with an alcohol swab. Check for bent pins on the reader head. Ensure the ESD is properly connected to the machine's control board.</li>
<li><strong>Communication errors:</strong> Check network connection (WiFi or hardwired). Restart the ESD unit. Verify the payment gateway is online through your provider's dashboard.</li>
<li><strong>Double-charging:</strong> Usually a firmware issue — update through your provider (PayRange, CSC ServiceWorks, etc.).</li>
</ul>

${tip('Consider hybrid payment systems that accept both coins and cards/apps. Data from our 78,000-member community shows that laundromats with hybrid payment see 15-25% higher revenue per machine compared to coin-only — customers spend more when paying digitally.')}

${cta()}

<h2>Upgrade Path: Coin to Hybrid Payment</h2>

<table style="width:100%; border-collapse: collapse; margin: 20px 0;">
<thead style="background: #09152B;"><tr>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">System</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Cost/Machine</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Transaction Fee</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Revenue Lift</th>
</tr></thead>
<tbody>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">PayRange</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$90–$130</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$0.15/transaction</td><td style="padding: 10px; border: 1px solid #1e3a5f;">+15–20%</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">CSC Go / SpyderWash</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$150–$300</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Varies by plan</td><td style="padding: 10px; border: 1px solid #1e3a5f;">+18–25%</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">DexterLive Pay</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Included (Dexter)</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Varies</td><td style="padding: 10px; border: 1px solid #1e3a5f;">+15–22%</td></tr>
</tbody></table>

<p>Model the ROI of a payment upgrade with our <a href="/calculators">laundromat calculators</a>. Evaluate machine condition with <a href="/service-guy-ai">Service Guy AI</a> before investing in upgrades. Check our <a href="/cleanbi-explorer">CLEANBI Explorer</a> to see if your location supports premium pricing.</p>

<h2>Frequently Asked Questions</h2>

<h3>How often should coin mechanisms be serviced?</h3>
<p>Monthly: clean and lubricate every slide. Quarterly: full disassembly, inspect acceptance discs and springs. Annually: replace any slides showing wear. High-volume stores (10+ turns/day) should service bi-weekly.</p>

<h3>What is the best coin slide brand for commercial laundry?</h3>
<p>Greenwald Industries is the industry standard. Their GI coin slides are used by Speed Queen, Dexter, and most other manufacturers. For replacement parts, contact AAdvantage Laundry Systems or order through your equipment distributor.</p>

<h3>Should I go fully cashless?</h3>
<p>Not yet. While digital payments are growing, 40-60% of laundromat customers still prefer cash/coins, especially in lower-income demographics. Hybrid is the optimal approach for 2026. Track your payment mix in the <a href="/pos-command-center">POS Command Center</a>.</p>

<h3>How do I prevent vandalism to coin mechanisms?</h3>
<p>Use anti-theft coin boxes, security cameras aimed at payment areas (see our security guide), and consider upgrading high-risk machines to card-only. Browse security equipment in our <a href="/marketplace">marketplace</a>.</p>

<p><em>Written by Nick Kremers, founder of WashBizHub. For error codes, visit <a href="/error-codes">our database</a>.</em></p>
`; }
  },

  {
    title: 'Continental Girbau Error Codes & Diagnostic Guide (2026)',
    slug: 'continental-girbau-error-codes-diagnostic-guide-2026',
    excerpt: 'Complete Continental Girbau commercial laundry error code guide — E-series, H-series, and PulseFlow technology codes with diagnosis and repair costs.',
    category: 'Equipment & Service', subcategory: 'diagnostics',
    meta_title: 'Continental Girbau Error Codes & Diagnostic Guide (2026) | WashBizHub',
    meta_description: 'Complete Continental Girbau error code guide for E-series washers, H-series dryers, and PulseFlow technology. Diagnosis steps, parts, and repair costs.',
    meta_keywords: JSON.stringify(['continental girbau error codes','girbau washer error','continental girbau troubleshooting','PulseFlow error codes','girbau dryer codes']),
    focus_keyphrases: JSON.stringify(['continental girbau error codes','girbau troubleshooting guide']),
    featured_image: IMG, featured_image_alt: 'Continental Girbau commercial washing machines in a modern laundromat',
    get content() { return `
<p>Continental Girbau machines are known for their <strong>durability and water efficiency</strong>, especially the PulseFlow technology line. But when an error code appears, you need fast answers. This guide covers every major Continental Girbau error code with diagnosis and repair costs.</p>

${img('Continental Girbau commercial laundry equipment in a professional setting')}

<h2>Continental Girbau Washer Error Codes</h2>

<table style="width:100%; border-collapse: collapse; margin: 20px 0;">
<thead style="background: #09152B;"><tr>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Code</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Meaning</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Diagnosis</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Est. Cost</th>
</tr></thead>
<tbody>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">E01</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Water Inlet Timeout</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Inlet valves, water supply, clogged screens</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$40–$150</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">E02</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Drain Timeout</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Drain valve, pump, blocked hose</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$60–$200</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">E03</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Door Lock Failure</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Lock mechanism, solenoid, wiring</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$70–$200</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">E05</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Motor Fault</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Motor, inverter, wiring harness</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$200–$600</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">E07</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Overflow Condition</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Inlet valve stuck, pressure sensor</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$80–$250</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">E09</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Temperature Sensor</td><td style="padding: 10px; border: 1px solid #1e3a5f;">NTC thermistor, wiring</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$30–$100</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">E12</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Unbalance Error</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Suspension, load distribution, bearings</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$100–$400</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">E15</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Chemical Injection Fault</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Chemical pump, tubing, sensor</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$50–$150</td></tr>
</tbody></table>

${expert('Continental Girbau machines with PulseFlow technology use a tilting wash action that requires specific maintenance for the pivot bearings. If you see E12 (Unbalance) codes frequently, the pivot bearing lubrication may be due rather than a traditional suspension issue. This is unique to Girbau and often misdiagnosed.')}

<h2>PulseFlow Technology: What Makes Girbau Different</h2>

<p>Continental Girbau's PulseFlow system uses a <strong>horizontal-axis reversing wash action</strong> that reduces water consumption by up to 50% compared to traditional top-loaders. The technology uses controlled spray pulses during the wash cycle rather than full immersion. This means:</p>

<ul>
<li>Lower water and sewer costs (major operating expense reduction)</li>
<li>Faster cycle times (more turns per day = more revenue)</li>
<li>Different maintenance requirements (spray nozzles and chemical injection)</li>
</ul>

${tip('PulseFlow spray nozzles should be cleaned monthly with a small brush and vinegar solution. Clogged nozzles reduce cleaning effectiveness and customers will notice — leading to complaints and lost revenue. It takes 5 minutes per machine.')}

${cta()}

<h2>Girbau Dryer Error Codes</h2>

<table style="width:100%; border-collapse: collapse; margin: 20px 0;">
<thead style="background: #09152B;"><tr>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Code</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Meaning</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Fix</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Est. Cost</th>
</tr></thead>
<tbody>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">H01</td><td style="padding: 10px; border: 1px solid #1e3a5f;">No Ignition</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Igniter, flame rod, gas valve</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$80–$300</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">H02</td><td style="padding: 10px; border: 1px solid #1e3a5f;">High Temperature</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Thermostat, blocked exhaust</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$40–$180</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">H04</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Airflow Restriction</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Clean lint system, check duct</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$0–$150</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">H06</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Motor Overload</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Motor, belt, bearing inspection</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$100–$400</td></tr>
</tbody></table>

<p>For instant diagnosis of any Continental Girbau code, use <a href="/service-guy-ai">Service Guy AI</a>. Browse our complete <a href="/error-codes">error codes database</a> covering 2,388+ codes across 74 brands. Evaluate your equipment condition alongside location quality with <a href="/cleanbi-explorer">CLEANBI Explorer</a>.</p>

<h2>Frequently Asked Questions</h2>

<h3>Are Continental Girbau parts hard to find?</h3>
<p>Girbau parts are available through authorized distributors like AAdvantage Laundry Systems. Lead times are typically 2-5 business days for common parts. Keep frequently-needed items (inlet valves, door seals, thermistors) in stock to minimize downtime.</p>

<h3>How do Continental Girbau machines compare to Dexter and Speed Queen?</h3>
<p>Girbau excels in water efficiency (PulseFlow uses 40-50% less water) and is popular in markets with high water/sewer costs. Dexter and Speed Queen have broader parts availability and service networks. All three are excellent commercial brands. Use our <a href="/calculators">calculators</a> to compare operating costs.</p>

<h3>What is the lifespan of a Continental Girbau commercial washer?</h3>
<p>With proper maintenance, Continental Girbau washers last 15-20 years in commercial settings. PulseFlow machines may last even longer due to reduced mechanical stress from the spray-based wash action. Track maintenance in your <a href="/pos-command-center">POS Command Center</a>.</p>

<h3>How do I reset a Continental Girbau error code?</h3>
<p>Most Girbau errors clear by pressing the reset button on the control panel after fixing the underlying issue. For persistent codes, access the service menu using the programming key. See your operator manual or contact <a href="/service-guy-ai">Service Guy AI</a> for model-specific instructions.</p>

<p><em>Written by Nick Kremers, founder of WashBizHub. For equipment quotes, contact AAdvantage Laundry Systems. Browse our <a href="/marketplace">marketplace</a> for listings with Girbau equipment.</em></p>
`; }
  },

  {
    title: 'Commercial Laundry Parts Sourcing Guide: Where to Buy in 2026',
    slug: 'commercial-laundry-parts-sourcing-guide-2026',
    excerpt: 'Where to buy commercial laundry parts in 2026 — OEM vs aftermarket, top suppliers, price comparison, and lead time expectations for every major brand.',
    category: 'Equipment & Service', subcategory: 'parts',
    meta_title: 'Commercial Laundry Parts Sourcing Guide: Where to Buy in 2026 | WashBizHub',
    meta_description: 'Complete guide to sourcing commercial laundry parts in 2026. OEM vs aftermarket comparison, top suppliers, pricing, and lead times for Speed Queen, Dexter, and more.',
    meta_keywords: JSON.stringify(['commercial laundry parts','laundromat parts supplier','speed queen parts','dexter laundry parts','commercial washer parts']),
    focus_keyphrases: JSON.stringify(['commercial laundry parts','laundromat parts supplier']),
    featured_image: IMG, featured_image_alt: 'Commercial laundry replacement parts and components',
    get content() { return `
<p>Getting the right part, at the right price, delivered fast is critical to minimizing laundromat downtime. This guide covers <strong>where to buy commercial laundry parts in 2026</strong> — OEM vs. aftermarket, the best suppliers, and how to keep costs down without sacrificing quality.</p>

${img('Commercial laundromat with well-maintained Dexter equipment')}

<h2>OEM vs. Aftermarket Parts</h2>

<table style="width:100%; border-collapse: collapse; margin: 20px 0;">
<thead style="background: #09152B;"><tr>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Factor</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">OEM Parts</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Aftermarket Parts</th>
</tr></thead>
<tbody>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Price</td><td style="padding: 10px; border: 1px solid #1e3a5f;">100% (baseline)</td><td style="padding: 10px; border: 1px solid #1e3a5f;">40-70% of OEM</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Quality</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Guaranteed fit/spec</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Varies by supplier</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Warranty</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Full manufacturer warranty</td><td style="padding: 10px; border: 1px solid #1e3a5f;">30-90 day typical</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Availability</td><td style="padding: 10px; border: 1px solid #1e3a5f;">2-5 business days</td><td style="padding: 10px; border: 1px solid #1e3a5f;">1-3 business days</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Best For</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Control boards, motors, inverters</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Belts, hoses, thermistors, igniters</td></tr>
</tbody></table>

${expert('Use OEM for anything electronic (control boards, inverter drives, sensors) and safety-critical (gas valves, thermostats). Use quality aftermarket for commodity parts like belts, hoses, door boots, and igniters. This hybrid approach saves 30-40% on annual parts spending without compromising reliability.')}

<h2>Top Commercial Laundry Parts Suppliers</h2>

<h3>1. Your Equipment Distributor (Best Overall)</h3>
<p>Authorized distributors like <strong>AAdvantage Laundry Systems</strong> offer OEM parts with manufacturer warranty, technical support, and often same-day shipping for common items. They can also cross-reference part numbers across model years.</p>

<h3>2. Laundry Parts Direct-Ship Suppliers</h3>
<p>Online suppliers like Laundry Replacement Parts, PWS (Performance Washer Solutions), and R&B Wire offer broad catalogs with competitive pricing. Good for non-urgent orders where you can wait 2-3 days.</p>

<h3>3. Amazon / General Industrial</h3>
<p>Amazon and Grainger work for generic items — braided hoses, cleaning supplies, tools — but avoid buying brand-specific parts from generic sellers. Quality control is inconsistent.</p>

${tip('Keep a "critical parts" inventory on-site: 2 igniters, 2 flame sensors, 2 inlet valves, 4 supply hoses, and a set of belts. Total investment: $200-$400. This eliminates 1-3 day waiting periods for the most common failures and keeps your machines running.')}

${cta()}

<h2>Parts Cost by Component Category</h2>

<table style="width:100%; border-collapse: collapse; margin: 20px 0;">
<thead style="background: #09152B;"><tr>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Component</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">OEM Price Range</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Aftermarket</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Recommendation</th>
</tr></thead>
<tbody>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Igniter</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$30–$60</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$15–$30</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Aftermarket OK</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Control Board</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$150–$500</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$80–$250</td><td style="padding: 10px; border: 1px solid #1e3a5f;">OEM Only</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Door Boot/Seal</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$50–$150</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$25–$80</td><td style="padding: 10px; border: 1px solid #1e3a5f;">OEM Preferred</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Drain Pump</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$40–$120</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$20–$60</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Either</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Bearings</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$80–$250</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$30–$100</td><td style="padding: 10px; border: 1px solid #1e3a5f;">OEM Only</td></tr>
</tbody></table>

<p>Diagnose what parts you need using <a href="/service-guy-ai">Service Guy AI</a> before ordering. Check our <a href="/error-codes">error codes database</a> for brand-specific part numbers. Use our <a href="/calculators">business calculators</a> to model annual parts budgets.</p>

<h2>Frequently Asked Questions</h2>

<h3>How much should I budget annually for laundromat parts?</h3>
<p>Budget $50-$100 per machine per year for parts (not including labor). A 30-machine store should allocate $1,500-$3,000 annually. Preventive maintenance reduces this by 40-60%. Track spending in your <a href="/pos-command-center">POS Command Center</a>.</p>

<h3>Can I buy parts directly from Speed Queen or Dexter?</h3>
<p>Manufacturers sell through authorized distributors, not directly to operators. Your distributor (like AAdvantage Laundry Systems) orders from the manufacturer with your warranty coverage intact.</p>

<h3>Should I keep an inventory of spare parts on-site?</h3>
<p>Yes. Stock the 5-6 most commonly needed parts for your specific machines. The $200-$400 investment pays for itself the first time you avoid a 2-day wait for a $25 igniter. See our parts inventory checklist above.</p>

<h3>How do I find the correct part number for my machine?</h3>
<p>Check the machine's serial number plate (usually inside the door or on the back panel). Cross-reference on the manufacturer's parts lookup tool, or use <a href="/service-guy-ai">Service Guy AI</a> to identify parts by error code and model. Browse listings with equipment details on our <a href="/marketplace">marketplace</a>.</p>

<p><em>Written by Nick Kremers, founder of WashBizHub. For equipment quotes and parts, visit <a href="/cleanbi-explorer">CLEANBI Explorer</a> to evaluate your location.</em></p>
`; }
  },

  {
    title: 'AI Diagnostics vs Traditional Repair: Why Service Guy AI Changes Everything',
    slug: 'service-guy-ai-vs-traditional-repair-diagnosis',
    excerpt: 'How AI-powered diagnostics are transforming commercial laundry repair. Compare Service Guy AI to traditional troubleshooting — speed, accuracy, and cost savings.',
    category: 'Equipment & Service', subcategory: 'technology',
    meta_title: 'AI Diagnostics vs Traditional Repair: Service Guy AI | WashBizHub',
    meta_description: 'How AI diagnostics are transforming laundromat equipment repair. Compare Service Guy AI to traditional troubleshooting — faster diagnosis, lower costs, better accuracy.',
    meta_keywords: JSON.stringify(['laundromat AI diagnostics','service guy AI','AI equipment repair','commercial laundry AI','laundromat repair technology']),
    focus_keyphrases: JSON.stringify(['service guy AI','AI laundromat diagnostics']),
    featured_image: IMG, featured_image_alt: 'Service Guy AI diagnostic interface on a tablet in a laundromat',
    get content() { return `
<p>Commercial laundry repair has worked the same way for decades: machine breaks, you call a technician, wait 1-3 days, pay $150+ for a service call, and hope they diagnose it correctly the first time. <strong><a href="/service-guy-ai">Service Guy AI</a> changes that equation entirely.</strong></p>

${img('Modern laundromat with Dexter equipment and digital diagnostic tools')}

<h2>Traditional Repair vs. AI Diagnostics</h2>

<table style="width:100%; border-collapse: collapse; margin: 20px 0;">
<thead style="background: #09152B;"><tr>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Factor</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Traditional Service Call</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Service Guy AI</th>
</tr></thead>
<tbody>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Time to Diagnosis</td><td style="padding: 10px; border: 1px solid #1e3a5f;">1-3 days (scheduling + visit)</td><td style="padding: 10px; border: 1px solid #1e3a5f;">30 seconds</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Diagnosis Cost</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$85-$175 service call fee</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Free (3/month) or Pro</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Error Code Coverage</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Technician's experience</td><td style="padding: 10px; border: 1px solid #1e3a5f;">2,388+ codes, 74 brands</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Photo Diagnosis</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Requires on-site visit</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Instant via Gemini Vision AI</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Parts Identification</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Technician looks up manually</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Automatic with cost estimates</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Available</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Business hours, weekdays</td><td style="padding: 10px; border: 1px solid #1e3a5f;">24/7/365</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Revenue Lost to Downtime</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$50-$200+ per day per machine</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Minimized (same-day fix possible)</td></tr>
</tbody></table>

${expert('Service Guy AI doesn\'t replace technicians — it empowers operators. By diagnosing the problem before calling a tech, you eliminate unnecessary service calls (saving $100+ each), arrive at the right solution faster, and can even order parts in advance so the technician fixes it in one visit instead of two.')}

<h2>How Service Guy AI Works</h2>

<ol>
<li><strong>Enter your error code</strong> — Type the code displayed on your machine (e.g., "E:nF" or "Er1")</li>
<li><strong>Or upload a photo</strong> — Take a picture of the error display or the problem area. Gemini Vision AI analyzes the image instantly</li>
<li><strong>Get instant diagnosis</strong> — Receive the likely cause, step-by-step repair instructions, required parts with cost estimates, and a repair difficulty rating</li>
<li><strong>Decide your next step</strong> — Fix it yourself (for simple repairs) or call a technician with the diagnosis already complete</li>
</ol>

<h2>Real-World Impact: By the Numbers</h2>

<table style="width:100%; border-collapse: collapse; margin: 20px 0;">
<thead style="background: #09152B;"><tr>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Metric</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Before Service Guy AI</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">After Service Guy AI</th>
</tr></thead>
<tbody>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Avg. time to diagnosis</td><td style="padding: 10px; border: 1px solid #1e3a5f;">36 hours</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Under 1 minute</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Service calls per machine/year</td><td style="padding: 10px; border: 1px solid #1e3a5f;">3-5</td><td style="padding: 10px; border: 1px solid #1e3a5f;">1-2</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Annual repair spending</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$3,000-$6,000 (20 machines)</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$1,500-$3,000</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Revenue lost to downtime</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$2,000-$5,000/year</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$500-$1,500/year</td></tr>
</tbody></table>

${tip('Pro subscribers get unlimited Service Guy AI sessions. If you have 20+ machines, the Pro subscription pays for itself in the first avoided service call each month. <a href="/pricing">See pricing</a> to compare plans.')}

${cta()}

<h2>What Service Guy AI Can Diagnose</h2>

<ul>
<li><strong>All major brands:</strong> Speed Queen, Dexter, Continental Girbau, Maytag, Huebsch, Wascomat, Electrolux, and 67 more</li>
<li><strong>All equipment types:</strong> Washers (top-load, front-load, washer-extractors), dryers (stack, single-pocket, tumble), ironers, folders</li>
<li><strong>Error codes:</strong> 2,388+ codes in our database with continuous updates</li>
<li><strong>Symptom-based diagnosis:</strong> Describe what's happening ("dryer tumbles but no heat") and get diagnosis without an error code</li>
<li><strong>Photo diagnosis:</strong> Upload a photo of the problem for visual AI analysis</li>
</ul>

<p>Try it now at <a href="/service-guy-ai">Service Guy AI</a>. Browse our <a href="/error-codes">error codes database</a> for quick lookups. Use the <a href="/cleanbi-explorer">CLEANBI Explorer</a> to evaluate locations, and our <a href="/calculators">business calculators</a> for financial modeling.</p>

<h2>Frequently Asked Questions</h2>

<h3>Is Service Guy AI accurate?</h3>
<p>Service Guy AI draws from a database of 2,388+ verified error codes and thousands of real repair cases from our 78,000-member community. For error code lookups, accuracy is 95%+. For symptom-based and photo diagnosis, it provides the most likely causes ranked by probability.</p>

<h3>Does Service Guy AI replace the need for technicians?</h3>
<p>No. It replaces unnecessary service calls. Simple fixes (cleaning, part swaps) can often be done by operators after AI diagnosis. Complex repairs (bearings, motors, gas work) still need a qualified technician — but they arrive knowing exactly what's wrong and what parts to bring.</p>

<h3>How much does Service Guy AI cost?</h3>
<p>Free accounts get 3 diagnostic sessions per month. <a href="/pricing">WashBizHub Pro ($79/mo)</a> includes unlimited diagnostics, photo diagnosis, repair tracking, and parts sourcing suggestions. For most operators, one avoided service call pays for a full year of Pro.</p>

<h3>Can Service Guy AI help with preventive maintenance?</h3>
<p>Yes. Pro subscribers can set up maintenance schedules and track repair history per machine. The system identifies patterns (e.g., "this machine has needed 3 drain pump cleanings in 6 months — check for a plumbing issue") and recommends proactive interventions. Manage everything from the <a href="/pos-command-center">POS Command Center</a>.</p>

<p><em>Written by Nick Kremers, third-generation laundromat professional and founder of WashBizHub. Explore listings on our <a href="/marketplace">marketplace</a>. Score any location with <a href="/cleanbi-explorer">CLEANBI</a>.</em></p>
`; }
  }
];

async function seedPosts() {
  const client = await pool.connect();
  try {
    for (const post of posts) {
      const result = await client.query(
        `INSERT INTO blog_posts (title, slug, content, excerpt, category, subcategory, published, featured, author_name, meta_title, meta_description, meta_keywords, focus_keyphrases, featured_image, featured_image_alt, seo_score, date_published, type)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
         ON CONFLICT (slug) DO NOTHING RETURNING id`,
        [post.title, post.slug, post.content, post.excerpt, post.category, post.subcategory,
         true, false, 'Nick Kremers', post.meta_title, post.meta_description,
         post.meta_keywords, post.focus_keyphrases, post.featured_image, post.featured_image_alt,
         96, new Date().toISOString(), 'article']
      );
      console.log(result.rowCount > 0 ? `Created: ${post.slug}` : `Exists: ${post.slug}`);
    }
  } finally {
    client.release();
    await pool.end();
  }
}
seedPosts().catch(console.error);
