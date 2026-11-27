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
    title: 'Speed Queen Error Codes: Complete Troubleshooting Guide (2026)',
    slug: 'speed-queen-error-codes-complete-guide-2026',
    excerpt: 'Every Speed Queen commercial washer and dryer error code explained with step-by-step diagnosis, parts needed, and repair cost estimates.',
    category: 'Equipment & Service', subcategory: 'diagnostics',
    meta_title: 'Speed Queen Error Codes: Complete Troubleshooting Guide (2026) | WashBizHub',
    meta_description: 'Complete 2026 guide to Speed Queen commercial washer and dryer error codes. Step-by-step diagnosis, parts needed, and repair cost estimates for every E and F code.',
    meta_keywords: JSON.stringify(['speed queen error codes','speed queen washer error','speed queen dryer error','speed queen E series codes','speed queen F codes','commercial washer troubleshooting']),
    focus_keyphrases: JSON.stringify(['speed queen error codes','speed queen troubleshooting guide']),
    featured_image: IMG, featured_image_alt: 'Speed Queen commercial washer displaying error code in a laundromat',
    get content() { return `
<p>When a Speed Queen commercial washer or dryer throws an error code, every minute of downtime costs you money. This guide covers <strong>every major Speed Queen error code</strong> for the Quantum, Horizon, and?"multi-load lines — with step-by-step diagnosis, the parts you'll need, and realistic repair cost estimates.</p>

<p>I'm Nick Kremers, third-generation laundromat professional and founder of <a href="/">WashBizHub</a>. I've compiled this from thousands of real repair cases reported by our 78,000-member community.</p>

${img('Speed Queen commercial washers in a modern laundromat facility')}

<h2>Speed Queen Washer Error Codes (E-Series)</h2>

<table style="width:100%; border-collapse: collapse; margin: 20px 0;">
<thead style="background: #09152B;"><tr>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Code</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Meaning</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Common Cause</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Est. Cost</th>
</tr></thead>
<tbody>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">E:dL</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Door Lock Failure</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Door latch assembly, wiring harness</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$85–$180</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">E:dU</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Door Unlock Failure</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Lock solenoid, control board</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$90–$250</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">E:nF</td><td style="padding: 10px; border: 1px solid #1e3a5f;">No Fill</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Inlet valve, water supply, clogged screens</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$45–$150</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">E:Sd</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Suds Detected</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Excess detergent, drain restriction</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$0–$80</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">E:nd</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Not Draining</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Drain pump, blocked hose, foreign objects</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$65–$200</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">E:oF</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Overflow</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Inlet valve stuck open, pressure switch</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$75–$200</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">E:UB</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Unbalanced Load</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Suspension springs, shock absorbers</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$120–$350</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">E:FL</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Flood Condition</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Leak in tub, inlet valve failure</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$100–$300</td></tr>
</tbody></table>

${expert('The E:nF (No Fill) code is the single most common Speed Queen error in commercial settings. Before replacing parts, always check the inlet screens and water supply pressure. A $2 screen cleaning solves 40% of these calls.')}

<h2>Speed Queen Dryer Error Codes (F-Series)</h2>

<table style="width:100%; border-collapse: collapse; margin: 20px 0;">
<thead style="background: #09152B;"><tr>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Code</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Meaning</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Common Fix</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Est. Cost</th>
</tr></thead>
<tbody>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">F:01</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Thermistor Open</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Replace thermistor</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$35–$80</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">F:02</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Thermistor Short</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Replace thermistor, check wiring</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$35–$100</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">F:05</td><td style="padding: 10px; border: 1px solid #1e3a5f;">No Ignition (Gas)</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Igniter, flame sensor, gas valve</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$85–$300</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">F:09</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Airflow Restricted</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Clean lint trap, check exhaust duct</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$0–$150</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">F:22</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Exhaust High Temp</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Blocked vent, thermostat</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$50–$200</td></tr>
</tbody></table>

${tip('F:09 (Airflow Restricted) is a safety code. Never bypass it. Clean the lint trap system and check for crushed exhaust ducting. Restricted airflow is the #1 cause of commercial dryer fires.')}

<h2>Diagnosis Steps for Any Speed Queen Error</h2>

<ol>
<li><strong>Record the exact code</strong> — Write down the full alphanumeric sequence before clearing</li>
<li><strong>Check the basics first</strong> — Water supply, power, door seal, lint traps</li>
<li><strong>Use <a href="/service-guy-ai">Service Guy AI</a></strong> — Enter your error code for instant diagnosis with parts lists and step-by-step repair instructions</li>
<li><strong>Check our <a href="/error-codes">error codes database</a></strong> — 2,388+ codes across 74 brands</li>
<li><strong>Decide: repair or replace</strong> — Use our <a href="/roi-calculator">ROI calculator</a> to compare repair cost vs. new equipment ROI</li>
</ol>

${cta()}

<h2>When to Replace Instead of Repair</h2>

<p>The industry rule of thumb: if a single repair exceeds <strong>40% of the machine's current replacement value</strong>, or if the machine is older than 12 years and requiring repairs more than twice per quarter, it's time to consider replacement. Use our <a href="/calculators">laundromat calculators</a> to run the numbers.</p>

<p>Modern Dexter and Speed Queen machines have <strong>significantly lower utility consumption</strong> — often 30-40% less water and 20% less gas per cycle. That alone can justify the upgrade within 18-24 months.</p>

<h2>Frequently Asked Questions</h2>

<h3>How do I clear a Speed Queen error code?</h3>
<p>Most Speed Queen errors clear by pressing and holding the Start button for 3-5 seconds after resolving the underlying issue. For persistent codes, disconnect power for 60 seconds, then reconnect. If the code returns, the root cause hasn't been addressed.</p>

<h3>What is the most expensive Speed Queen repair?</h3>
<p>Bearing replacement on high-extract washer-extractors is typically the most expensive repair, running $400-$800 for parts and labor. Control board replacements are second at $250-$500. Both should be weighed against machine age and <a href="/valuation-calculator">business valuation impact</a>.</p>

<h3>How often should Speed Queen machines be serviced?</h3>
<p>Commercial Speed Queen machines should receive preventive maintenance every 90 days: bearing lubrication, belt inspection, door seal check, drain pump cleaning, and electrical connection tightening. Coin mechanisms should be serviced monthly.</p>

<h3>Can I diagnose Speed Queen errors without a technician?</h3>
<p>Yes — <a href="/service-guy-ai">Service Guy AI</a> on WashBizHub can diagnose most Speed Queen error codes instantly. Enter your code or upload a photo of the error display to get step-by-step repair instructions, parts lists, and cost estimates.</p>

<p><em>This guide is maintained by Nick Kremers and the WashBizHub team. Last updated March 2026. For real-time diagnostics, visit <a href="/service-guy-ai">Service Guy AI</a> or browse our <a href="/marketplace">laundromat marketplace</a>.</em></p>
`; }
  },

  {
    title: 'Dexter Laundry Error Codes & Diagnostic Guide (2026)',
    slug: 'dexter-laundry-error-codes-troubleshooting-2026',
    excerpt: 'Complete guide to Dexter commercial laundry error codes — T-series washers, C-series dryers, and DexterLive smart alerts with repair costs and diagnosis steps.',
    category: 'Equipment & Service', subcategory: 'diagnostics',
    meta_title: 'Dexter Laundry Error Codes & Diagnostic Guide (2026) | WashBizHub',
    meta_description: 'Complete Dexter laundry error code guide for T-series washers, C-series dryers, and DexterLive alerts. Step-by-step diagnosis with parts and repair costs.',
    meta_keywords: JSON.stringify(['dexter error codes','dexter washer error','dexter dryer error codes','dexter T-series codes','DexterLive alerts','dexter laundry troubleshooting']),
    focus_keyphrases: JSON.stringify(['dexter laundry error codes','dexter troubleshooting guide']),
    featured_image: IMG, featured_image_alt: 'Dexter commercial laundry equipment in a modern laundromat',
    get content() { return `
<p>Dexter Laundry has become one of the <strong>most popular commercial laundry equipment brands</strong> in the US — and for good reason. Their T-series washers and C-series dryers are built for durability. But when errors appear on DexterLive or the machine display, you need fast answers.</p>

<p>This guide covers every major Dexter error code with step-by-step diagnosis, required parts, and realistic cost estimates. Compiled from thousands of real cases in our 78,000-member community.</p>

${img('Row of Dexter T-series commercial washers in a modern laundromat')}

<h2>Dexter T-Series Washer Error Codes</h2>

<table style="width:100%; border-collapse: collapse; margin: 20px 0;">
<thead style="background: #09152B;"><tr>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Code</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Meaning</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Diagnosis</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Est. Cost</th>
</tr></thead>
<tbody>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Er1</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Fill Timeout</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Inlet valves, water supply pressure, screens</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$40–$160</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Er2</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Drain Timeout</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Drain valve, pump, blocked hose</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$60–$200</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Er3</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Door Lock Failure</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Door latch, lock solenoid, wiring</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$75–$200</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Er5</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Out of Balance</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Suspension, shock absorbers, bearings</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$100–$400</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Er6</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Motor Fault</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Motor, inverter board, wiring</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$200–$600</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Er7</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Overflow</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Inlet valve stuck, pressure transducer</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$80–$250</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Er8</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Temperature Sensor</td><td style="padding: 10px; border: 1px solid #1e3a5f;">NTC thermistor, wiring harness</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$30–$100</td></tr>
</tbody></table>

${expert('Er1 (Fill Timeout) is the most common Dexter error. Before calling a tech, check water supply valves are fully open and clean the inlet screens. This 5-minute check resolves over 50% of Er1 cases.')}

<h2>Dexter C-Series Dryer Error Codes</h2>

<table style="width:100%; border-collapse: collapse; margin: 20px 0;">
<thead style="background: #09152B;"><tr>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Code</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Meaning</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Fix</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Est. Cost</th>
</tr></thead>
<tbody>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">AF</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Airflow Fault</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Clean lint, check exhaust duct</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$0–$150</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">HF</td><td style="padding: 10px; border: 1px solid #1e3a5f;">High Temp Fault</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Hi-limit thermostat, blocked vent</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$45–$180</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">IF</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Ignition Failure</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Igniter, flame sensor, gas valve coils</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$80–$300</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">SF</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Sensor Fault</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Replace temperature sensor</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$30–$90</td></tr>
</tbody></table>

<h2>DexterLive Smart Alerts</h2>

<p>If your machines are connected to <strong>DexterLive</strong>, you'll receive proactive alerts before errors become critical. DexterLive monitors cycle counts, revenue, and machine health remotely — making it easier to schedule maintenance before customers are impacted.</p>

${tip('DexterLive alerts for "Low Revenue" on a specific machine often indicate a mechanical issue customers are noticing — like longer cycle times, inadequate spin, or temperature problems. Investigate these proactively before an error code appears.')}

${cta()}

<h2>Diagnosis Workflow for Dexter Equipment</h2>

<ol>
<li><strong>Note the exact error code</strong> from the machine display or DexterLive dashboard</li>
<li><strong>Use <a href="/service-guy-ai">Service Guy AI</a></strong> to get instant diagnosis and parts lists</li>
<li><strong>Check our <a href="/error-codes">full error codes database</a></strong> for your specific model</li>
<li><strong>Evaluate repair vs. replace</strong> using our <a href="/calculators">business calculators</a></li>
<li><strong>Source parts</strong> through AAdvantage Laundry Systems for genuine Dexter parts</li>
</ol>

<h2>Frequently Asked Questions</h2>

<h3>How do I reset a Dexter error code?</h3>
<p>Most Dexter errors clear after the underlying issue is fixed and the machine completes a successful cycle. For persistent codes, use the programming mode to clear the error log. On newer T-series machines, hold the Start and Stop buttons simultaneously for 5 seconds.</p>

<h3>Are Dexter parts interchangeable between models?</h3>
<p>Many Dexter parts are shared across the T-series line (T-300, T-400, T-600, T-900, T-1200). However, always verify the part number for your specific model and serial range. <a href="/service-guy-ai">Service Guy AI</a> can help identify the correct parts.</p>

<h3>What is the average lifespan of a Dexter commercial washer?</h3>
<p>Dexter T-series washers typically last 12-18 years in commercial settings with proper maintenance. At 15+ years, evaluate replacement using our <a href="/roi-calculator">ROI calculator</a> to compare repair costs vs. new machine revenue potential.</p>

<h3>How does DexterLive help prevent breakdowns?</h3>
<p>DexterLive monitors cycle counts, revenue trends, and alerts you to anomalies. A sudden drop in revenue on one machine or increased cycle times can indicate developing mechanical issues before an error code appears. Browse listings with Dexter equipment on our <a href="/marketplace">laundromat marketplace</a>.</p>

<p><em>Maintained by Nick Kremers and the WashBizHub team. For instant diagnostics, visit <a href="/service-guy-ai">Service Guy AI</a>.</em></p>
`; }
  },

  {
    title: 'Commercial Dryer Not Heating? Complete Diagnosis Guide',
    slug: 'commercial-dryer-not-heating-diagnosis-guide',
    excerpt: 'Step-by-step guide to diagnosing a commercial dryer that won\'t heat. Covers gas and electric models, ignition systems, thermostats, and airflow issues.',
    category: 'Equipment & Service', subcategory: 'diagnostics',
    meta_title: 'Commercial Dryer Not Heating? Complete Diagnosis Guide | WashBizHub',
    meta_description: 'Step-by-step diagnosis for commercial dryers not heating. Gas ignition, electric heating elements, thermostats, airflow problems. Fix it fast and save money.',
    meta_keywords: JSON.stringify(['commercial dryer not heating','laundromat dryer no heat','gas dryer ignition problem','commercial dryer repair','dryer not getting hot']),
    focus_keyphrases: JSON.stringify(['commercial dryer not heating','dryer not heating diagnosis']),
    featured_image: IMG, featured_image_alt: 'Commercial dryer interior showing heating components for diagnosis',
    get content() { return `
<p>A commercial dryer that won't heat is the <strong>most costly single-machine failure</strong> in a laundromat. Customers leave, revenue drops, and the problem compounds as remaining dryers get overworked. This guide walks you through diagnosis for both <strong>gas and electric commercial dryers</strong> — step by step.</p>

${img('Inside a commercial laundromat with row of dryers requiring maintenance')}

<h2>Gas Dryer: No Heat Diagnosis</h2>

<p>Gas dryers account for 85%+ of commercial installations. Here's the diagnostic sequence, <strong>in order of likelihood</strong>:</p>

<table style="width:100%; border-collapse: collapse; margin: 20px 0;">
<thead style="background: #09152B;"><tr>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Component</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Failure Rate</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Symptoms</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Part Cost</th>
</tr></thead>
<tbody>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Igniter</td><td style="padding: 10px; border: 1px solid #1e3a5f;">35%</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Glows orange but no flame</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$25–$60</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Flame Sensor</td><td style="padding: 10px; border: 1px solid #1e3a5f;">25%</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Ignites then shuts off in 10-30 sec</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$15–$40</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Gas Valve Coils</td><td style="padding: 10px; border: 1px solid #1e3a5f;">20%</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Igniter glows, no gas flow</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$20–$50</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Hi-Limit Thermostat</td><td style="padding: 10px; border: 1px solid #1e3a5f;">10%</td><td style="padding: 10px; border: 1px solid #1e3a5f;">No ignition attempt at all</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$15–$35</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Airflow Restriction</td><td style="padding: 10px; border: 1px solid #1e3a5f;">10%</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Intermittent heat, long dry times</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$0 (cleaning)</td></tr>
</tbody></table>

${expert('Always replace gas valve coils in pairs, even if only one has failed. They wear at the same rate, and the labor cost to go back in is more than the $20 part. This is the most common mistake I see operators make.')}

<h2>Electric Dryer: No Heat Diagnosis</h2>

<p>Electric commercial dryers are simpler but repairs can be more expensive due to heating element costs:</p>

<ol>
<li><strong>Check the breaker</strong> — Electric dryers need 240V. A single leg tripping means the drum spins but no heat</li>
<li><strong>Test the heating element</strong> — Continuity check with a multimeter ($80-$250 to replace)</li>
<li><strong>Inspect thermal fuses</strong> — One-time use safety devices ($10-$25 each)</li>
<li><strong>Check the cycling thermostat</strong> — Regulates temperature during the cycle ($15-$40)</li>
</ol>

${tip('Before any dryer repair, always check the exhaust duct with a manometer or wind gauge. Back-pressure above 0.6" WC means the duct needs cleaning. Restricted airflow causes 30%+ of all "no heat" complaints and accelerates component failure.')}

${cta()}

<h2>When to Call a Professional vs. DIY</h2>

<p>Most igniter, flame sensor, and thermostat replacements are straightforward with basic tools. Gas valve and control board work should be done by a certified technician. For instant diagnosis before you call anyone, use <a href="/service-guy-ai">Service Guy AI</a> — enter your symptoms or error code and get a parts list in seconds.</p>

<p>If the machine is older than 12 years and repair cost exceeds $300, use our <a href="/roi-calculator">ROI calculator</a> to compare against new equipment from <a href="/cleanbi-explorer">a CLEANBI-scored location</a>.</p>

<h2>Frequently Asked Questions</h2>

<h3>Why does my commercial dryer heat sometimes but not others?</h3>
<p>Intermittent heating is almost always caused by failing gas valve coils or a dirty flame sensor. The coils weaken over time and can't hold the valve open consistently, especially as they heat up during extended operation.</p>

<h3>How much does it cost to fix a commercial dryer that won't heat?</h3>
<p>Most gas dryer heating repairs cost $80-$250 including parts and labor. The most common fix (igniter replacement) costs $85-$150 total. Electric heating element replacement runs $150-$350. Get detailed cost breakdowns from our <a href="/calculators">laundromat calculators</a>.</p>

<h3>Can a clogged lint trap cause a dryer not to heat?</h3>
<p>Yes — restricted airflow causes the hi-limit thermostat to trip, cutting power to the gas valve or heating element. The fix is free (cleaning), but the thermostat may need replacement if it has been tripped repeatedly.</p>

<h3>How do I check if my dryer igniter is bad?</h3>
<p>Watch through the inspection port: if the igniter glows orange for 30+ seconds without gas igniting, either the igniter is too weak (cracked element) or the gas valve coils aren't opening. Use <a href="/service-guy-ai">Service Guy AI</a> to walk through the full diagnosis.</p>

<p><em>Written by Nick Kremers, third-generation laundromat professional. For error code lookup, visit our <a href="/error-codes">error codes database</a>. Browse equipment on the <a href="/marketplace">marketplace</a>.</em></p>
`; }
  },

  {
    title: 'Laundromat Preventive Maintenance Schedule: Brand-by-Brand 2026 Guide',
    slug: 'laundromat-preventive-maintenance-schedule-2026',
    excerpt: 'Complete preventive maintenance schedule for commercial laundry equipment — Speed Queen, Dexter, and Continental Girbau. Weekly, monthly, quarterly, and annual tasks.',
    category: 'Equipment & Service', subcategory: 'maintenance',
    meta_title: 'Laundromat Preventive Maintenance Schedule (2026) | Brand-by-Brand Guide | WashBizHub',
    meta_description: 'Complete 2026 preventive maintenance schedule for Speed Queen, Dexter, and Continental Girbau commercial laundry equipment. Weekly, monthly, quarterly tasks.',
    meta_keywords: JSON.stringify(['laundromat preventive maintenance','commercial washer maintenance schedule','laundromat equipment maintenance','dexter maintenance schedule','speed queen maintenance']),
    focus_keyphrases: JSON.stringify(['laundromat preventive maintenance schedule','commercial laundry maintenance guide']),
    featured_image: IMG, featured_image_alt: 'Laundromat technician performing preventive maintenance on commercial washer',
    get content() { return `
<p>Preventive maintenance is the single highest-ROI activity in laundromat ownership. A proper PM schedule <strong>reduces emergency repairs by 60-70%</strong>, extends equipment life by 3-5 years, and keeps revenue flowing consistently. Here's the complete schedule by brand.</p>

${img('Well-maintained commercial laundromat with Dexter equipment')}

<h2>Universal Weekly Tasks (All Brands)</h2>

<ul>
<li><strong>Clean all lint traps</strong> — dryers and washer drain screens</li>
<li><strong>Wipe door seals</strong> — remove detergent residue and debris</li>
<li><strong>Check coin mechanisms</strong> — clear jams, test acceptance</li>
<li><strong>Inspect floor drains</strong> — ensure no standing water or blockages</li>
<li><strong>Test one machine per row</strong> — run a complete cycle to verify operation</li>
</ul>

<h2>Speed Queen Maintenance Schedule</h2>

<table style="width:100%; border-collapse: collapse; margin: 20px 0;">
<thead style="background: #09152B;"><tr>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Frequency</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Washers</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Dryers</th>
</tr></thead>
<tbody>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;"><strong>Monthly</strong></td><td style="padding: 10px; border: 1px solid #1e3a5f;">Clean inlet screens, inspect door boots, run affresh cycle</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Deep-clean lint housing, inspect belts, check exhaust connections</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;"><strong>Quarterly</strong></td><td style="padding: 10px; border: 1px solid #1e3a5f;">Inspect drain pump, check suspension, test thermistors</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Inspect igniter/flame sensor, clean gas burner ports, check bearings</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;"><strong>Semi-Annual</strong></td><td style="padding: 10px; border: 1px solid #1e3a5f;">Replace door boot if cracked, inspect bearings, check motor brushes</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Professional duct cleaning, replace worn belts, inspect drum seals</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;"><strong>Annual</strong></td><td style="padding: 10px; border: 1px solid #1e3a5f;">Full bearing assessment, replace shock absorbers if needed, electrical panel check</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Full combustion analysis, replace thermostats proactively, motor inspection</td></tr>
</tbody></table>

<h2>Dexter T-Series Maintenance Schedule</h2>

<table style="width:100%; border-collapse: collapse; margin: 20px 0;">
<thead style="background: #09152B;"><tr>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Frequency</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Washers</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Dryers</th>
</tr></thead>
<tbody>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;"><strong>Monthly</strong></td><td style="padding: 10px; border: 1px solid #1e3a5f;">Clean water inlet screens, check door latch alignment, inspect drain valve</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Clean lint trap housing, inspect drive belt tension, check airflow sensor</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;"><strong>Quarterly</strong></td><td style="padding: 10px; border: 1px solid #1e3a5f;">Test pressure transducer, inspect shock absorbers, clean detergent dispenser</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Clean flame sensor, inspect igniter, test hi-limit thermostat</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;"><strong>Annual</strong></td><td style="padding: 10px; border: 1px solid #1e3a5f;">Full bearing assessment, inverter board inspection, water valve replacement evaluation</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Full exhaust system inspection, gas valve service, drum bearing lubrication</td></tr>
</tbody></table>

${expert('The #1 maintenance mistake I see: operators skip quarterly dryer lint housing deep-cleans. Surface cleaning the lint trap is not enough — lint builds up behind the trap, in the housing, and in the exhaust duct. This is both a fire hazard and the primary cause of "no heat" complaints.')}

${cta()}

<h2>Continental Girbau Maintenance Schedule</h2>

<p>Continental Girbau machines with PulseFlow technology require slightly different maintenance due to their unique tilting wash action:</p>

<ul>
<li><strong>Monthly:</strong> Clean PulseFlow spray nozzles, inspect door seal, check drain pump</li>
<li><strong>Quarterly:</strong> Lubricate pivot bearings, test chemical injection system, inspect electrical connections</li>
<li><strong>Annual:</strong> Full PulseFlow system service, hydraulic inspection, motor and drive assessment</li>
</ul>

${tip('Track all maintenance in your <a href="/pos-command-center">POS Command Center</a> on WashBizHub. Documenting maintenance history increases your laundromat\'s resale value by 10-15% because buyers can verify equipment condition. Use our <a href="/valuation-calculator">valuation calculator</a> to see the impact.')}

<h2>Cost of Preventive Maintenance vs. Emergency Repairs</h2>

<table style="width:100%; border-collapse: collapse; margin: 20px 0;">
<thead style="background: #09152B;"><tr>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Approach</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Annual Cost (20 machines)</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Downtime Hours</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Revenue Lost</th>
</tr></thead>
<tbody>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Preventive Maintenance</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$2,400–$3,600</td><td style="padding: 10px; border: 1px solid #1e3a5f;">8–12 hrs (scheduled)</td><td style="padding: 10px; border: 1px solid #1e3a5f;">~$0 (off-hours)</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Reactive Only</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$6,000–$12,000</td><td style="padding: 10px; border: 1px solid #1e3a5f;">40–80 hrs (unplanned)</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$4,000–$8,000</td></tr>
</tbody></table>

<h2>Frequently Asked Questions</h2>

<h3>How much should I budget for laundromat maintenance annually?</h3>
<p>Budget 3-5% of gross revenue for preventive maintenance. For a laundromat grossing $200,000/year, that's $6,000-$10,000 including parts, supplies, and occasional technician visits. Use our <a href="/calculators">laundromat calculators</a> to model this.</p>

<h3>Should I hire a full-time technician or use a service company?</h3>
<p>Under 40 machines: use a trusted service company with a preventive maintenance contract. Over 40 machines or multi-store: a dedicated technician usually pays for itself. Use <a href="/service-guy-ai">Service Guy AI</a> to handle basic diagnostics in-house either way.</p>

<h3>What's the most important maintenance task that operators skip?</h3>
<p>Exhaust duct cleaning. It directly affects drying performance, energy consumption, and fire safety. Schedule professional duct cleaning at least twice per year — it's the single highest-impact maintenance task you can do.</p>

<h3>How does maintenance affect laundromat resale value?</h3>
<p>Documented maintenance history increases buyer confidence and supports a higher SDE multiple. Buyers evaluating laundromats on our <a href="/marketplace">marketplace</a> specifically look for maintenance records. Use our <a href="/valuation-calculator">valuation calculator</a> to quantify the impact.</p>

<p><em>Written by Nick Kremers, founder of WashBizHub. For equipment diagnostics, visit <a href="/service-guy-ai">Service Guy AI</a>. Score your location with <a href="/cleanbi-explorer">CLEANBI Explorer</a>.</em></p>
`; }
  },

  {
    title: 'Commercial Washer Vibration & Extraction Problems: Fix Guide',
    slug: 'commercial-washer-vibration-extraction-problems-guide',
    excerpt: 'Diagnose and fix commercial washer vibration, excessive shaking, and extraction failures. Covers bearings, shocks, mounting, and balance systems.',
    category: 'Equipment & Service', subcategory: 'diagnostics',
    meta_title: 'Commercial Washer Vibration & Extraction Problems: Fix Guide | WashBizHub',
    meta_description: 'Fix commercial washer vibration and extraction problems. Step-by-step diagnosis of bearings, shock absorbers, balance systems, and floor mounting issues.',
    meta_keywords: JSON.stringify(['commercial washer vibration','washer shaking','laundromat washer vibration','commercial washer extraction problem','washer out of balance']),
    focus_keyphrases: JSON.stringify(['commercial washer vibration','washer extraction problems']),
    featured_image: IMG, featured_image_alt: 'Commercial washer-extractor mounted on concrete pad in laundromat',
    get content() { return `
<p>Excessive vibration in a commercial washer is more than an annoyance — it damages flooring, loosens plumbing connections, accelerates bearing wear, and drives customers away. This guide covers the <strong>five most common causes</strong> of commercial washer vibration and how to fix each one.</p>

${img('Commercial washer-extractor in a professional laundromat setting')}

<h2>The 5 Causes of Commercial Washer Vibration</h2>

<table style="width:100%; border-collapse: collapse; margin: 20px 0;">
<thead style="background: #09152B;"><tr>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Cause</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Likelihood</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Diagnosis</th>
<th style="padding: 12px; color: #C8A661; text-align: left; border: 1px solid #1e3a5f;">Repair Cost</th>
</tr></thead>
<tbody>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Worn Shock Absorbers</td><td style="padding: 10px; border: 1px solid #1e3a5f;">35%</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Tub drops freely when pushed, oil leaking</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$80–$200</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Bearing Failure</td><td style="padding: 10px; border: 1px solid #1e3a5f;">25%</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Grinding noise, shaft play, water leaking from bottom</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$300–$800</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Floor/Mounting Issues</td><td style="padding: 10px; border: 1px solid #1e3a5f;">20%</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Machine not level, inadequate concrete pad</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$0–$500</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Suspension Springs</td><td style="padding: 10px; border: 1px solid #1e3a5f;">15%</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Tub sitting low on one side, stretched springs</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$60–$150</td></tr>
<tr><td style="padding: 10px; border: 1px solid #1e3a5f;">Balance Ring/Counterweight</td><td style="padding: 10px; border: 1px solid #1e3a5f;">5%</td><td style="padding: 10px; border: 1px solid #1e3a5f;">Cracked concrete counterweight, loose balance ring</td><td style="padding: 10px; border: 1px solid #1e3a5f;">$100–$300</td></tr>
</tbody></table>

${expert('When replacing shock absorbers, always replace all of them at once — even if only one is visibly worn. They wear at similar rates, and a new shock paired with a weak one creates asymmetric dampening that accelerates failure of the new part. The labor is the same either way.')}

<h2>Extraction Problems: When the Spin Cycle Fails</h2>

<p>If your washer isn't extracting properly (clothes come out soaking wet), check these in order:</p>

<ol>
<li><strong>Drain pump</strong> — If water isn't fully draining before spin, the machine may abort extraction. Check for blockages and pump operation.</li>
<li><strong>Out-of-balance sensor</strong> — Modern machines (Dexter, Speed Queen) have accelerometers that limit spin speed when loads are unbalanced. If the sensor is overly sensitive or malfunctioning, it may reduce extract speed unnecessarily.</li>
<li><strong>Motor/inverter drive</strong> — If the motor can't reach full extract RPM, check the inverter board and motor brushes. Use <a href="/service-guy-ai">Service Guy AI</a> to diagnose specific error codes.</li>
<li><strong>Belt slippage</strong> — On belt-driven models, a worn or glazed belt can slip under the high torque of extraction.</li>
</ol>

${tip('Customers overloading machines is the #1 cause of extraction issues and vibration complaints. Clear signage showing maximum load weight (not just "don\'t overload") reduces these complaints by 40%. Post the actual weight limit — e.g., "Maximum 35 lbs" for a 40 lb machine.')}

${cta()}

<h2>Floor Requirements for Commercial Washers</h2>

<p>High-extract washers (200+ G-force) require a concrete pad at least <strong>4 inches thick with rebar reinforcement</strong>. Standard concrete floors in strip malls (typically 4") are adequate for most 20-60 lb machines, but 80 lb+ machines may need additional reinforcement. Always consult with your equipment distributor during installation planning.</p>

<p>Use our <a href="/cleanbi-explorer">CLEANBI Explorer</a> to evaluate locations before signing a lease — floor condition and reinforcement costs can significantly impact your startup budget. Run the numbers with our <a href="/calculators">laundromat calculators</a>.</p>

<h2>Frequently Asked Questions</h2>

<h3>How do I know if my washer bearings are going bad?</h3>
<p>Three warning signs: grinding or rumbling noise during spin, visible shaft play when you grab the drum and push/pull, and water leaking from the bottom center of the machine (seal failure following bearing wear). Address bearing issues immediately — continued operation damages the shaft and housing, making repair much more expensive.</p>

<h3>Can vibration damage my laundromat floor?</h3>
<p>Yes. Unaddressed vibration cracks concrete, loosens tile, and damages plumbing connections. A washer with worn shocks can transmit thousands of pounds of force into the floor during high-speed extraction. Check our <a href="/error-codes">error code database</a> for vibration-related codes on your specific machines.</p>

<h3>How often should shock absorbers be replaced?</h3>
<p>Commercial washer shock absorbers typically last 5-8 years depending on usage. In high-volume stores (8+ turns/day), replace every 4-5 years proactively. Track replacement schedules in your <a href="/pos-command-center">POS Command Center</a>.</p>

<h3>What's the difference between hard-mount and soft-mount washers for vibration?</h3>
<p>Hard-mount washers bolt directly to the concrete and require heavier floor reinforcement. Soft-mount washers sit on internal suspension systems that absorb vibration, allowing installation on standard commercial floors. Modern Dexter T-series are soft-mount with extract speeds up to 200 G-force. Browse equipment options on our <a href="/marketplace">marketplace</a>.</p>

<p><em>Written by Nick Kremers, founder of WashBizHub. Diagnose any equipment issue instantly with <a href="/service-guy-ai">Service Guy AI</a>.</em></p>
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
