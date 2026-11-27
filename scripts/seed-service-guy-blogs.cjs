const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const SERVICE_GUY_CTA = `<div style="background: linear-gradient(135deg, #0A1628 0%, #09152B 100%); border-radius: 12px; padding: 32px; margin: 40px 0; border: 1px solid #C8A661; text-align: center;">
<p style="color: #C8A661; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 6px;">AI-Powered Diagnostics</p>
<h3 style="color: #ffffff; margin: 0 0 12px 0; font-size: 24px; font-weight: 800;">Try Service Guy AI Free — 2,388+ Error Codes, 74 Brands</h3>
<p style="color: #cbd5e1; margin-bottom: 24px; max-width: 600px; margin-left: auto; margin-right: auto; line-height: 1.6;">Stop guessing. Get instant AI-powered diagnostics for Speed Queen, Dexter, Maytag, Continental, Huebsch, and 69 more brands. Photo diagnosis, voice input, guided troubleshooting flows, cost estimates, and safety protocols — all in one tool.</p>
<a href="https://washbizhub.com/service-guy-ai" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 16px 40px; border-radius: 8px; font-weight: 800; text-decoration: none; font-size: 17px; letter-spacing: 0.5px;">Diagnose an Error Code Free</a>
<p style="color: #64748b; font-size: 12px; margin-top: 14px;">5 free lookups/month. No credit card required.</p>
</div>`;

const EQUIPMENT_CTA = `<div style="background: linear-gradient(135deg, #0A1628 0%, #09152B 100%); border-radius: 12px; padding: 32px; margin: 40px 0; border: 1px solid #C8A661; text-align: center;">
<p style="color: #C8A661; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 6px;">Trusted Equipment Partner</p>
<h3 style="color: #ffffff; margin: 0 0 12px 0; font-size: 24px; font-weight: 800;">Need Replacement Equipment? Get Factory-Direct Pricing</h3>
<p style="color: #cbd5e1; margin-bottom: 24px; max-width: 600px; margin-left: auto; margin-right: auto; line-height: 1.6;">AAdvantage Laundry Systems provides factory-direct Dexter equipment pricing, free store layout design, professional installation, and lifetime service support.</p>
<a href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" target="_blank" rel="noopener" style="display: inline-block; background: #C8A661; color: #0A1628; padding: 16px 40px; border-radius: 8px; font-weight: 800; text-decoration: none; font-size: 17px; letter-spacing: 0.5px;">Get Your Free Equipment Quote</a>
<p style="color: #64748b; font-size: 12px; margin-top: 14px;">No obligation. Factory-direct pricing. Community-exclusive.</p>
</div>`;

const PRO_CTA = `<div style="background: linear-gradient(135deg, #0A1628 0%, #09152B 100%); border-radius: 12px; padding: 32px; margin: 40px 0; border: 1px solid #22C55E; text-align: center;">
<p style="color: #22C55E; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 6px;">Go Unlimited</p>
<h3 style="color: #ffffff; margin: 0 0 12px 0; font-size: 24px; font-weight: 800;">Upgrade to Service Guy AI Pro — $49/month</h3>
<p style="color: #cbd5e1; margin-bottom: 24px; max-width: 600px; margin-left: auto; margin-right: auto; line-height: 1.6;">Unlimited lookups, AI photo diagnosis, PDF report exports, predictive maintenance, parts cross-reference, and white-label branding. Everything a service tech needs.</p>
<a href="https://washbizhub.com/service-guy-pricing" style="display: inline-block; background: #22C55E; color: #0A1628; padding: 16px 40px; border-radius: 8px; font-weight: 800; text-decoration: none; font-size: 17px; letter-spacing: 0.5px;">Start Pro Free Trial</a>
<p style="color: #64748b; font-size: 12px; margin-top: 14px;">Cancel anytime. Annual plan saves $120/year.</p>
</div>`;

const posts = [
  {
    slug: "complete-guide-commercial-washer-error-codes-2026",
    title: "The Complete Guide to Commercial Washer Error Codes (2026)",
    metaTitle: "Commercial Washer Error Codes: Complete Guide for Every Brand (2026)",
    metaDescription: "Master 2,388+ commercial washer error codes across 74 brands. Speed Queen, Dexter, Maytag, Continental & more. Free lookup tool + step-by-step troubleshooting guides.",
    excerpt: "The definitive reference guide to commercial washer error codes across every major manufacturer. Covers Speed Queen, Dexter, Maytag, Continental Girbau, Huebsch, and 69 more brands with step-by-step troubleshooting.",
    focusKeyphrases: ["commercial washer error codes", "Speed Queen error codes", "Dexter washer error codes", "Maytag commercial washer troubleshooting", "laundromat washer repair"],
    metaKeywords: ["commercial washer error codes", "Speed Queen error codes list", "Dexter washer troubleshooting", "Maytag MHN33 error codes", "Continental Girbau fault codes", "Huebsch washer diagnostics", "commercial laundry equipment repair", "coin washer error codes", "washer not draining error", "washer door lock error code"],
    category: "equipment_repair",
    subcategory: "error_codes",
    content: `
<article>
<p style="font-size: 18px; line-height: 1.8; color: #e2e8f0;">Every service technician knows the frustration: a commercial washer throws an error code, and you're standing in a noisy laundromat trying to remember if "E3" means a door lock issue on a <strong>Dexter</strong> or a water level sensor failure on a <strong>Speed Queen</strong>. The answer depends entirely on the manufacturer — and getting it wrong costs you time, money, and credibility.</p>

<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;">This guide covers the most common commercial washer error codes across the top manufacturers used in laundromats today. We've compiled data from <strong>2,388+ diagnostic codes across 74 brands</strong> to create the most comprehensive reference available anywhere.</p>

<h2 style="color: #C8A661; font-size: 28px; margin: 40px 0 20px 0; font-weight: 800;">Speed Queen Error Codes</h2>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>Speed Queen</strong> dominates the laundromat industry with their hardmount and softmount washers. Here are the error codes you'll encounter most frequently:</p>

<div style="background: rgba(200,166,97,0.08); border: 1px solid rgba(200,166,97,0.2); border-radius: 8px; padding: 24px; margin: 20px 0;">
<h3 style="color: #C8A661; margin: 0 0 16px 0;">Most Common Speed Queen Washer Errors</h3>
<ul style="color: #cbd5e1; line-height: 2;">
<li><strong>Ed (Door Lock Error)</strong> — Door switch or lock mechanism failure. Check: door latch alignment, lock solenoid, wiring harness. Fix time: 15-30 min.</li>
<li><strong>E2 (Overflow Error)</strong> — Water level exceeded maximum. Check: water inlet valve, pressure switch, air dome hose. Fix time: 20-45 min.</li>
<li><strong>E5 (Motor Error)</strong> — Motor overload or communication failure. Check: motor connections, inverter board, belt tension. Fix time: 30-60 min.</li>
<li><strong>E35 (Door Not Locked)</strong> — Door lock circuit interrupted. Check: door strike, lock assembly, control board relay. Fix time: 15-45 min.</li>
<li><strong>nF (No Fill)</strong> — Machine not filling with water. Check: water supply valves, inlet valve screens, water pressure (min 20 PSI). Fix time: 10-30 min.</li>
<li><strong>Lr (Locked Rotor)</strong> — Motor cannot rotate. Check: foreign objects in drum, bearing failure, motor windings. Fix time: 30-90 min.</li>
</ul>
</div>

<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;">Speed Queen's Quantum and Quantum Gold controls use different code formats than their older mechanical controls. Always verify which control generation you're working with before diagnosing.</p>

${SERVICE_GUY_CTA}

<h2 style="color: #C8A661; font-size: 28px; margin: 40px 0 20px 0; font-weight: 800;">Dexter Error Codes</h2>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>Dexter Laundry</strong> equipment is a cornerstone of modern laundromats. Their C-Series and T-Series machines use a consistent diagnostic system:</p>

<div style="background: rgba(200,166,97,0.08); border: 1px solid rgba(200,166,97,0.2); border-radius: 8px; padding: 24px; margin: 20px 0;">
<h3 style="color: #C8A661; margin: 0 0 16px 0;">Critical Dexter Washer Error Codes</h3>
<ul style="color: #cbd5e1; line-height: 2;">
<li><strong>E1 (Thermistor Open/Short)</strong> — Temperature sensor failure. Check: thermistor resistance (should read ~10K ohms at 77°F), wiring, connector. Fix time: 15-30 min.</li>
<li><strong>E2 (Overflow)</strong> — Water exceeds safe level. Check: drain valve, pressure transducer, inlet valve sticking open. Fix time: 20-40 min.</li>
<li><strong>E3 (Door Lock Failure)</strong> — Door switch circuit problem. Check: door lock solenoid, switch contacts, interlock wiring. Fix time: 15-30 min.</li>
<li><strong>E4 (Fill Timeout)</strong> — Machine didn't fill within expected time. Check: water supply pressure, inlet valve coils, flow meter. Fix time: 15-45 min.</li>
<li><strong>E9 (Drain Timeout)</strong> — Water didn't drain within 3 minutes. Check: drain pump, drain hose kink, lint filter, sump blockage. Fix time: 20-45 min.</li>
</ul>
</div>

<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><em>Pro Tip:</em> Dexter's DexterLive system provides remote diagnostics, but Service Guy AI gives you <strong>instant answers without waiting for cloud connectivity</strong> — critical when you're in a basement with no signal.</p>

<h2 style="color: #C8A661; font-size: 28px; margin: 40px 0 20px 0; font-weight: 800;">Maytag Commercial Error Codes</h2>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>Maytag Commercial Laundry</strong> (MHN/MFR series) uses "F" prefix codes for most faults:</p>

<div style="background: rgba(200,166,97,0.08); border: 1px solid rgba(200,166,97,0.2); border-radius: 8px; padding: 24px; margin: 20px 0;">
<h3 style="color: #C8A661; margin: 0 0 16px 0;">Maytag Commercial Washer Fault Codes</h3>
<ul style="color: #cbd5e1; line-height: 2;">
<li><strong>F1 (Main Control Board)</strong> — EEPROM error or control board failure. Check: power cycle first, then inspect board for burn marks. Fix time: 10-60 min.</li>
<li><strong>F5 (Door Lock)</strong> — Door lock/unlock failure. Check: lock motor, switch, wiring harness. Fix time: 15-30 min.</li>
<li><strong>F21 (Long Drain)</strong> — Drain time exceeded 8 minutes. Check: drain pump, filter, drain hose height (<96"). Fix time: 20-40 min.</li>
<li><strong>F2 E1 (Stuck Key)</strong> — Control panel button stuck. Check: control panel membrane, connector. Fix time: 15-30 min.</li>
<li><strong>Sd (Suds Detected)</strong> — Excessive suds detected. Not a hardware failure — educate the customer on HE detergent use. Fix time: 5 min (education).</li>
</ul>
</div>

<h2 style="color: #C8A661; font-size: 28px; margin: 40px 0 20px 0; font-weight: 800;">Continental Girbau Error Codes</h2>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>Continental Girbau</strong> equipment is increasingly popular in newer laundromat builds. Their Inteli controls display alphanumeric codes:</p>

<div style="background: rgba(200,166,97,0.08); border: 1px solid rgba(200,166,97,0.2); border-radius: 8px; padding: 24px; margin: 20px 0;">
<ul style="color: #cbd5e1; line-height: 2;">
<li><strong>AL01 (Door Not Closed)</strong> — Door interlock not engaged. Check: door latch, interlock switch, hydraulic closer. Fix time: 10-20 min.</li>
<li><strong>AL02 (Water Level)</strong> — Water level sensor malfunction. Check: pressure transducer, air trap, wiring. Fix time: 20-40 min.</li>
<li><strong>AL04 (Motor Overtemp)</strong> — Motor thermal protection tripped. Let cool 30 min, check ventilation, belt tension. Fix time: 30-60 min.</li>
<li><strong>AL10 (Inverter Fault)</strong> — Variable frequency drive error. Check: power supply, inverter board, motor insulation. Fix time: 30-90 min.</li>
</ul>
</div>

${EQUIPMENT_CTA}

<h2 style="color: #C8A661; font-size: 28px; margin: 40px 0 20px 0; font-weight: 800;">When to Repair vs. Replace</h2>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;">Not every error code means an expensive repair. Here's the decision framework experienced technicians use:</p>

<div style="background: rgba(34,197,94,0.08); border: 1px solid rgba(34,197,94,0.2); border-radius: 8px; padding: 24px; margin: 20px 0;">
<h3 style="color: #22C55E; margin: 0 0 16px 0;">Replace the Machine When:</h3>
<ul style="color: #cbd5e1; line-height: 2;">
<li>Machine is past 80% of expected lifespan (12 years for washers, 14 for dryers)</li>
<li>Repair cost exceeds 50% of replacement cost</li>
<li>Same error code recurring 3+ times in 6 months</li>
<li>Bearing or spider arm failure on machines over 8 years old</li>
<li>Control board failure on discontinued models (parts availability)</li>
</ul>
</div>

<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;">Service Guy AI's <strong>Predictive Maintenance</strong> feature analyzes cycle counts, machine age, telemetry, and service history to give you Replace/Repair/Expand recommendations with confidence scores — so you can make data-driven decisions instead of guessing.</p>

<h2 style="color: #C8A661; font-size: 28px; margin: 40px 0 20px 0; font-weight: 800;">Safety First: Lockout/Tagout for Every Repair</h2>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;">Before touching any commercial laundry equipment, follow proper <strong>LOTO (Lockout/Tagout)</strong> procedures:</p>
<ol style="color: #cbd5e1; line-height: 2;">
<li><strong>Notify</strong> — Inform the owner/attendant you're shutting down the machine</li>
<li><strong>Shut Down</strong> — Use the normal stop procedure</li>
<li><strong>Isolate</strong> — Disconnect power at the breaker, not just the machine switch</li>
<li><strong>Lock Out</strong> — Apply your personal lock to the breaker</li>
<li><strong>Verify</strong> — Test the machine start button to confirm zero energy</li>
<li><strong>For Gas Dryers</strong> — Also shut off the gas supply valve and verify with a combustible gas detector</li>
</ol>

<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;">Service Guy AI includes <strong>automated safety alerts</strong> that display the correct LOTO procedure based on the machine type, power source, and repair type — so you never skip a critical safety step.</p>

${PRO_CTA}

<h2 style="color: #C8A661; font-size: 28px; margin: 40px 0 20px 0; font-weight: 800;">Frequently Asked Questions</h2>
<div style="margin: 20px 0;">
<h3 style="color: #e2e8f0; font-size: 18px; margin: 20px 0 8px 0;">What is the most common commercial washer error code?</h3>
<p style="color: #cbd5e1; line-height: 1.8;">Door lock errors (Ed on Speed Queen, E3 on Dexter, F5 on Maytag) are the single most common error code across all commercial washer brands. In most cases, the fix is a simple door latch adjustment or lock solenoid replacement — a 15-30 minute repair costing $15-40 in parts.</p>

<h3 style="color: #e2e8f0; font-size: 18px; margin: 20px 0 8px 0;">How do I look up error codes for my specific washer brand?</h3>
<p style="color: #cbd5e1; line-height: 1.8;">Use <a href="https://washbizhub.com/service-guy-ai" style="color: #C8A661;">Service Guy AI</a> — it covers 2,388+ error codes across 74 manufacturers. Enter your error code, select the manufacturer, and get instant step-by-step troubleshooting with parts lists, cost estimates, and safety protocols. You can also snap a photo of the error display or use voice input for hands-free diagnosis.</p>

<h3 style="color: #e2e8f0; font-size: 18px; margin: 20px 0 8px 0;">What does a drain error code mean on a commercial washer?</h3>
<p style="color: #cbd5e1; line-height: 1.8;">A drain error (F21 on Maytag, E9 on Dexter, or "nd" on Speed Queen) means the machine couldn't drain water within the expected timeframe (typically 3-8 minutes). Check the drain pump for blockages, inspect the drain hose for kinks, clean the lint filter/sump, and verify the drain hose isn't installed higher than 96 inches.</p>

<h3 style="color: #e2e8f0; font-size: 18px; margin: 20px 0 8px 0;">How much does it cost to repair a commercial washer?</h3>
<p style="color: #cbd5e1; line-height: 1.8;">Most commercial washer repairs cost between $50-$400 depending on the issue. Door locks and valves are $15-60 in parts plus 30 min labor. Motors and control boards are $80-400 in parts plus 1-2 hours labor. Service Guy AI includes a <strong>Repair Cost Estimator</strong> that gives you instant price ranges for any repair type.</p>
</div>
</article>`
  },
  {
    slug: "speed-queen-error-codes-complete-list-troubleshooting",
    title: "Speed Queen Error Codes: Complete List & Troubleshooting Guide",
    metaTitle: "Speed Queen Error Codes: Complete List + Step-by-Step Fixes (2026)",
    metaDescription: "Every Speed Queen commercial washer and dryer error code explained. Ed, E2, E5, E35, nF, Lr and more. Step-by-step troubleshooting, parts lists, and repair times from certified technicians.",
    excerpt: "The definitive Speed Queen error code reference. Every code explained with causes, step-by-step fixes, required parts, estimated repair times, and when to call a professional.",
    focusKeyphrases: ["Speed Queen error codes", "Speed Queen washer error codes", "Speed Queen Ed error", "Speed Queen troubleshooting", "Speed Queen commercial washer repair"],
    metaKeywords: ["Speed Queen error codes", "Speed Queen Ed error code", "Speed Queen E2 error", "Speed Queen E5 error", "Speed Queen nF error", "Speed Queen washer not draining", "Speed Queen door lock error", "Speed Queen Quantum error codes", "Speed Queen commercial washer repair guide", "Speed Queen dryer error codes"],
    category: "equipment_repair",
    subcategory: "speed_queen",
    content: `
<article>
<p style="font-size: 18px; line-height: 1.8; color: #e2e8f0;"><strong>Speed Queen</strong> is the most trusted name in commercial laundry equipment, found in thousands of laundromats across America. But even the most reliable machines throw error codes. This guide covers <strong>every Speed Queen error code</strong> for both washers and dryers, with step-by-step troubleshooting procedures used by certified technicians.</p>

<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;">Whether you're a laundromat owner trying to understand what's wrong with your machine, or a service technician looking for a quick reference, this is the most complete Speed Queen error code guide available online.</p>

<div style="background: rgba(200,166,97,0.08); border: 1px solid rgba(200,166,97,0.2); border-radius: 8px; padding: 16px 24px; margin: 20px 0;">
<p style="color: #C8A661; font-size: 14px; margin: 0;"><strong>Quick Lookup:</strong> Need an instant answer? <a href="https://washbizhub.com/service-guy-ai" style="color: #C8A661;">Use Service Guy AI</a> to look up any Speed Queen error code with step-by-step fixes, parts lists, and cost estimates. 5 free lookups/month.</p>
</div>

<h2 style="color: #C8A661; font-size: 28px; margin: 40px 0 20px 0; font-weight: 800;">Speed Queen Washer Error Codes (Quantum Controls)</h2>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;">Speed Queen's Quantum and Quantum Gold controls are the most common in modern laundromats. These codes appear on the LED display during operation:</p>

<h3 style="color: #e2e8f0; font-size: 22px; margin: 30px 0 12px 0;">Ed — Door Lock Error</h3>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>What it means:</strong> The control board cannot verify that the door is locked. This is the #1 most common Speed Queen error code.</p>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>Common causes:</strong></p>
<ul style="color: #cbd5e1; line-height: 2;">
<li>Door latch misalignment — the strike plate has shifted over time</li>
<li>Door lock solenoid failure — the electromagnetic lock is worn</li>
<li>Wiring harness damage — vibration has loosened connectors</li>
<li>Control board relay failure — less common but possible on older units</li>
</ul>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>Step-by-step fix:</strong></p>
<ol style="color: #cbd5e1; line-height: 2;">
<li>Power off the machine and inspect the door latch alignment visually</li>
<li>Open and close the door — does the latch engage smoothly?</li>
<li>Check the door lock solenoid with a multimeter (should show continuity)</li>
<li>Inspect the wiring harness from the lock to the control board for loose connections</li>
<li>If all above check out, the control board relay may need replacement</li>
</ol>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>Parts needed:</strong> Door lock assembly ($25-40), or door strike plate ($8-15)<br/>
<strong>Estimated repair time:</strong> 15-30 minutes<br/>
<strong>Difficulty:</strong> Beginner — no special tools required</p>

<h3 style="color: #e2e8f0; font-size: 22px; margin: 30px 0 12px 0;">nF — No Fill</h3>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>What it means:</strong> The machine attempted to fill with water but didn't detect sufficient water level within the fill timeout period.</p>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>Common causes:</strong></p>
<ul style="color: #cbd5e1; line-height: 2;">
<li>Water supply valves turned off (check both hot and cold)</li>
<li>Inlet valve screen clogged with sediment</li>
<li>Water pressure below minimum 20 PSI</li>
<li>Inlet valve solenoid failure</li>
<li>Pressure switch or air dome tube blockage</li>
</ul>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>Step-by-step fix:</strong></p>
<ol style="color: #cbd5e1; line-height: 2;">
<li>Verify water supply valves are fully open</li>
<li>Disconnect water supply hoses and check inlet screens for sediment buildup</li>
<li>Test water pressure — must be at least 20 PSI (use a gauge on a nearby faucet)</li>
<li>With power off, check inlet valve solenoids with a multimeter (should read 300-1300 ohms)</li>
<li>Inspect the air dome hose connecting the tub to the pressure switch — blow through it to check for blockage</li>
</ol>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>Parts needed:</strong> Inlet valve ($30-55), inlet screens ($5-10), or pressure switch ($25-40)<br/>
<strong>Estimated repair time:</strong> 10-30 minutes<br/>
<strong>Difficulty:</strong> Beginner</p>

<h3 style="color: #e2e8f0; font-size: 22px; margin: 30px 0 12px 0;">Lr — Locked Rotor</h3>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>What it means:</strong> The motor is receiving power but cannot rotate. This is a serious error that should not be ignored.</p>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>Common causes:</strong></p>
<ul style="color: #cbd5e1; line-height: 2;">
<li>Foreign object jammed between the inner and outer drum</li>
<li>Bearing seizure — the main bearing has failed</li>
<li>Drive belt broken or severely worn</li>
<li>Motor winding damage (burnt smell is a telltale sign)</li>
</ul>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>Parts needed:</strong> Motor ($120-250), bearings ($40-80), or belt ($18-35)<br/>
<strong>Estimated repair time:</strong> 30-90 minutes<br/>
<strong>Difficulty:</strong> Intermediate to Advanced</p>

${SERVICE_GUY_CTA}

<h2 style="color: #C8A661; font-size: 28px; margin: 40px 0 20px 0; font-weight: 800;">Speed Queen Dryer Error Codes</h2>

<h3 style="color: #e2e8f0; font-size: 22px; margin: 30px 0 12px 0;">E:tH — Thermistor Error</h3>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>What it means:</strong> The temperature sensor (thermistor) is reading out of range — either open circuit or shorted.</p>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>Fix:</strong> Check thermistor resistance (should read ~10K ohms at room temperature). If out of range, replace. Check wiring connections at both ends. Part cost: $15-30. Fix time: 15-25 min.</p>

<h3 style="color: #e2e8f0; font-size: 22px; margin: 30px 0 12px 0;">E:Af — Airflow Error</h3>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>What it means:</strong> Insufficient airflow detected. This is often a <strong>fire safety concern</strong>.</p>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>Fix:</strong> Clean the lint trap, inspect exhaust duct for blockage, verify duct length doesn't exceed manufacturer maximum (typically 60 feet equivalent). Check the airflow sensor. This error should be taken seriously — restricted airflow is the #1 cause of laundromat dryer fires.</p>

<h3 style="color: #e2e8f0; font-size: 22px; margin: 30px 0 12px 0;">E:oH — Overheat Error</h3>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>What it means:</strong> Exhaust temperature exceeded the safety limit. The machine has shut down to prevent fire.</p>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;"><strong>Fix:</strong> Do NOT restart immediately. Let the machine cool for 30 minutes. Then inspect: exhaust duct blockage, lint buildup in the burner area (gas dryers), heating element for grounding issues (electric dryers), high-limit thermostat. Fix time: 30-60 min.</p>

<div style="background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.3); border-radius: 8px; padding: 24px; margin: 20px 0;">
<h3 style="color: #EF4444; margin: 0 0 12px 0;">Safety Warning: Gas Dryer Repairs</h3>
<p style="color: #cbd5e1; line-height: 1.8; margin: 0;">Before servicing any gas dryer: (1) Shut off gas supply at the machine valve AND the manifold, (2) Disconnect electrical power at the breaker, (3) Ventilate the area for 5 minutes, (4) Test for gas presence with a combustible gas detector before starting work. Never use an open flame to check for gas leaks.</p>
</div>

<h2 style="color: #C8A661; font-size: 28px; margin: 40px 0 20px 0; font-weight: 800;">Speed Queen Preventive Maintenance Schedule</h2>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;">The best way to avoid error codes is to prevent them. Here's the maintenance schedule recommended by Speed Queen and experienced laundromat technicians:</p>

<div style="background: rgba(200,166,97,0.08); border: 1px solid rgba(200,166,97,0.2); border-radius: 8px; padding: 24px; margin: 20px 0;">
<h3 style="color: #C8A661; margin: 0 0 16px 0;">Weekly</h3>
<ul style="color: #cbd5e1; line-height: 2;">
<li>Clean lint traps and screens on all dryers</li>
<li>Wipe door gaskets on washers — remove debris and check for tears</li>
<li>Run a hot wash cycle with machine cleaner on 1-2 washers</li>
</ul>
<h3 style="color: #C8A661; margin: 16px 0 16px 0;">Monthly</h3>
<ul style="color: #cbd5e1; line-height: 2;">
<li>Inspect water inlet hoses for bulges or cracks</li>
<li>Clean water inlet valve screens</li>
<li>Check drain hoses and sump filters</li>
<li>Inspect drive belts for wear (look for glazing or fraying)</li>
<li>Test door locks on all machines</li>
</ul>
<h3 style="color: #C8A661; margin: 16px 0 16px 0;">Quarterly</h3>
<ul style="color: #cbd5e1; line-height: 2;">
<li>Professional exhaust duct cleaning on all dryers</li>
<li>Bearing inspection — listen for grinding during spin cycle</li>
<li>Electrical connection tightening on all machines</li>
<li>Gas connection inspection (gas dryers) — use leak detection fluid</li>
</ul>
</div>

<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;">Service Guy AI's <strong>Seasonal Maintenance Playbooks</strong> and <strong>Predictive Maintenance</strong> features help you stay ahead of equipment failures. The AI analyzes your machines' cycle counts, age, and service history to predict which machines need attention before they break down.</p>

${PRO_CTA}

<h2 style="color: #C8A661; font-size: 28px; margin: 40px 0 20px 0; font-weight: 800;">Speed Queen Error Code FAQ</h2>
<div style="margin: 20px 0;">
<h3 style="color: #e2e8f0; font-size: 18px; margin: 20px 0 8px 0;">How do I reset a Speed Queen error code?</h3>
<p style="color: #cbd5e1; line-height: 1.8;">Power off the machine for 30 seconds, then power back on. If the code returns immediately, the underlying issue hasn't been resolved. Never repeatedly reset without diagnosing — some errors like Lr (locked rotor) can damage the motor if the machine keeps trying to start.</p>

<h3 style="color: #e2e8f0; font-size: 18px; margin: 20px 0 8px 0;">What does the Ed error code mean on a Speed Queen washer?</h3>
<p style="color: #cbd5e1; line-height: 1.8;">Ed means "door error" — the control board can't confirm the door is locked. In 70% of cases, it's a misaligned door strike plate (5-minute fix). In 20% of cases, it's a failed door lock solenoid ($25-40 part). In 10% of cases, it's a wiring issue.</p>

<h3 style="color: #e2e8f0; font-size: 18px; margin: 20px 0 8px 0;">Where can I find Speed Queen error codes online?</h3>
<p style="color: #cbd5e1; line-height: 1.8;"><a href="https://washbizhub.com/service-guy-ai" style="color: #C8A661;">Service Guy AI by WashBizHub</a> has the most comprehensive Speed Queen error code database online, covering all Quantum, Quantum Gold, and legacy control systems. It includes step-by-step troubleshooting, parts lists with pricing, repair time estimates, and safety protocols. 5 free lookups per month.</p>

<h3 style="color: #e2e8f0; font-size: 18px; margin: 20px 0 8px 0;">How long do Speed Queen commercial washers last?</h3>
<p style="color: #cbd5e1; line-height: 1.8;">Speed Queen commercial washers have an expected lifespan of 10-15 years (average 12 years) depending on usage, maintenance, and water quality. In a high-volume laundromat doing 8+ turns per day, expect closer to 10 years. With excellent maintenance, 15+ years is achievable.</p>
</div>
</article>`
  },
  {
    slug: "laundromat-equipment-maintenance-schedule-prevent-breakdowns",
    title: "Laundromat Equipment Maintenance Schedule: How to Prevent 80% of Breakdowns",
    metaTitle: "Laundromat Equipment Maintenance Schedule: Prevent 80% of Breakdowns (2026)",
    metaDescription: "The proven preventive maintenance schedule that cuts laundromat equipment breakdowns by 80%. Daily, weekly, monthly & quarterly checklists for washers, dryers & more. Free downloadable checklist.",
    excerpt: "Follow this proven preventive maintenance schedule to cut equipment breakdowns by 80%. Covers daily, weekly, monthly, and quarterly tasks for commercial washers, dryers, and supporting equipment.",
    focusKeyphrases: ["laundromat equipment maintenance", "commercial washer maintenance schedule", "preventive maintenance laundromat", "laundromat dryer maintenance", "commercial laundry equipment maintenance"],
    metaKeywords: ["laundromat maintenance schedule", "commercial washer maintenance", "preventive maintenance laundromat", "dryer vent cleaning schedule", "laundromat equipment checklist", "commercial laundry preventive maintenance", "washer bearing maintenance", "dryer lint trap cleaning", "laundromat fire prevention", "equipment maintenance checklist"],
    category: "equipment_repair",
    subcategory: "maintenance",
    content: `
<article>
<p style="font-size: 18px; line-height: 1.8; color: #e2e8f0;">Here's a fact that should change how you think about your laundromat: <strong>80% of commercial laundry equipment breakdowns are preventable</strong> with a structured maintenance schedule. The other 20%? Those are the failures that even the best maintenance can't prevent — but you can predict them with the right tools.</p>

<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;">This guide gives you the exact maintenance schedule used by laundromat owners who achieve 95%+ uptime across their fleets. We've compiled best practices from equipment manufacturers (Speed Queen, Dexter, Maytag, Continental), OSHA safety requirements, and real-world experience from the WashBizHub community of 78,000+ laundromat professionals.</p>

<h2 style="color: #C8A661; font-size: 28px; margin: 40px 0 20px 0; font-weight: 800;">The True Cost of Skipping Maintenance</h2>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;">Before we dive into the schedule, let's talk money. Here's what poor maintenance actually costs you:</p>

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin: 20px 0;">
<div style="background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.2); border-radius: 8px; padding: 20px; text-align: center;">
<p style="color: #EF4444; font-size: 28px; font-weight: 800; margin: 0;">$150-400</p>
<p style="color: #cbd5e1; font-size: 14px; margin: 8px 0 0 0;">Average emergency service call</p>
</div>
<div style="background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.2); border-radius: 8px; padding: 20px; text-align: center;">
<p style="color: #EF4444; font-size: 28px; font-weight: 800; margin: 0;">$50-200/day</p>
<p style="color: #cbd5e1; font-size: 14px; margin: 8px 0 0 0;">Lost revenue per down machine</p>
</div>
<div style="background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.2); border-radius: 8px; padding: 20px; text-align: center;">
<p style="color: #EF4444; font-size: 28px; font-weight: 800; margin: 0;">2-5 days</p>
<p style="color: #cbd5e1; font-size: 14px; margin: 8px 0 0 0;">Average wait for parts</p>
</div>
<div style="background: rgba(34,197,94,0.08); border: 1px solid rgba(34,197,94,0.2); border-radius: 8px; padding: 20px; text-align: center;">
<p style="color: #22C55E; font-size: 28px; font-weight: 800; margin: 0;">$15-50</p>
<p style="color: #cbd5e1; font-size: 14px; margin: 8px 0 0 0;">Average preventive maintenance cost</p>
</div>
</div>

<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;">The math is clear: spending $15-50 on preventive maintenance prevents $200-600 in emergency repairs plus lost revenue. Over a year, a 20-machine laundromat saves <strong>$8,000-$15,000</strong> with proper maintenance.</p>

<h2 style="color: #C8A661; font-size: 28px; margin: 40px 0 20px 0; font-weight: 800;">Daily Maintenance Checklist (5 minutes)</h2>
<div style="background: rgba(200,166,97,0.08); border: 1px solid rgba(200,166,97,0.2); border-radius: 8px; padding: 24px; margin: 20px 0;">
<ul style="color: #cbd5e1; line-height: 2.2;">
<li>Walk the floor — visually check every machine for error codes or "Out of Order" signs</li>
<li>Empty lint traps on ALL dryers (this is a fire safety requirement, not optional)</li>
<li>Check for water on the floor around washers (early leak detection)</li>
<li>Verify coin/card payment systems are functioning</li>
<li>Clear any items left in machines from previous customers</li>
</ul>
</div>

<h2 style="color: #C8A661; font-size: 28px; margin: 40px 0 20px 0; font-weight: 800;">Weekly Maintenance Checklist (30 minutes)</h2>
<div style="background: rgba(200,166,97,0.08); border: 1px solid rgba(200,166,97,0.2); border-radius: 8px; padding: 24px; margin: 20px 0;">
<ul style="color: #cbd5e1; line-height: 2.2;">
<li><strong>Washers:</strong> Wipe door gaskets with mild cleaner — check for tears, mold, or debris buildup</li>
<li><strong>Washers:</strong> Run a hot sanitize cycle with machine cleaner on 2-3 machines (rotate each week)</li>
<li><strong>Dryers:</strong> Deep clean lint traps — wash with soap and water to remove fabric softener residue</li>
<li><strong>Dryers:</strong> Check exhaust vents at exterior wall — verify dampers open when dryer runs</li>
<li><strong>All machines:</strong> Test door locks — every machine should lock and unlock smoothly</li>
<li><strong>Facility:</strong> Check water heater temperature (140°F for commercial laundry)</li>
<li><strong>Facility:</strong> Inspect floor drains for clogs</li>
</ul>
</div>

<h2 style="color: #C8A661; font-size: 28px; margin: 40px 0 20px 0; font-weight: 800;">Monthly Maintenance Checklist (2-3 hours)</h2>
<div style="background: rgba(200,166,97,0.08); border: 1px solid rgba(200,166,97,0.2); border-radius: 8px; padding: 24px; margin: 20px 0;">
<ul style="color: #cbd5e1; line-height: 2.2;">
<li><strong>Washers:</strong> Inspect water inlet hoses for bulges, cracks, or weeping</li>
<li><strong>Washers:</strong> Clean water inlet valve screens (remove hoses, pull screens, rinse)</li>
<li><strong>Washers:</strong> Check drain hoses and sump filters for debris</li>
<li><strong>Washers:</strong> Inspect drive belts for glazing, cracking, or fraying</li>
<li><strong>Dryers:</strong> Clean burner area (gas dryers) — remove lint and debris around burner assembly</li>
<li><strong>Dryers:</strong> Check moisture sensor bars — clean with fine sandpaper if clothes aren't drying properly</li>
<li><strong>All machines:</strong> Listen for unusual noises during operation — grinding (bearings), squealing (belt), clicking (relay)</li>
<li><strong>Facility:</strong> Test emergency gas shutoff (gas dryers only)</li>
<li><strong>Facility:</strong> Inspect electrical panels for tripped breakers, loose connections, or burn marks</li>
</ul>
</div>

${SERVICE_GUY_CTA}

<h2 style="color: #C8A661; font-size: 28px; margin: 40px 0 20px 0; font-weight: 800;">Quarterly Maintenance Checklist (Professional Service)</h2>
<div style="background: rgba(200,166,97,0.08); border: 1px solid rgba(200,166,97,0.2); border-radius: 8px; padding: 24px; margin: 20px 0;">
<ul style="color: #cbd5e1; line-height: 2.2;">
<li><strong>Dryers:</strong> Professional exhaust duct cleaning — this is MANDATORY for fire prevention</li>
<li><strong>Washers:</strong> Bearing inspection — spin drums by hand, listen and feel for roughness</li>
<li><strong>All machines:</strong> Tighten all electrical connections (vibration loosens them over time)</li>
<li><strong>Gas dryers:</strong> Gas connection inspection with leak detection fluid at every joint</li>
<li><strong>Washers:</strong> Shock absorber/damper inspection — check for leaking fluid or worn pads</li>
<li><strong>All machines:</strong> Coin mechanism cleaning and calibration</li>
<li><strong>Facility:</strong> Water heater flush and inspection</li>
<li><strong>Facility:</strong> HVAC filter replacement</li>
</ul>
</div>

<h2 style="color: #C8A661; font-size: 28px; margin: 40px 0 20px 0; font-weight: 800;">Seasonal Maintenance: What to Add Each Quarter</h2>

<h3 style="color: #e2e8f0; font-size: 22px; margin: 30px 0 12px 0;">Winter Prep (November)</h3>
<ul style="color: #cbd5e1; line-height: 2;">
<li>Insulate exposed water pipes against freezing</li>
<li>Check heating elements on all dryers before peak demand</li>
<li>Inspect door seals for cold air drafts</li>
<li>Verify water heater can maintain temperature under increased load</li>
</ul>

<h3 style="color: #e2e8f0; font-size: 22px; margin: 30px 0 12px 0;">Spring Refresh (March)</h3>
<ul style="color: #cbd5e1; line-height: 2;">
<li>Deep clean all machines after heavy winter use</li>
<li>Inspect belts and bearings — winter is hardest on moving parts</li>
<li>Professional dryer vent cleaning (if not done in Q1)</li>
<li>Calibrate extractors — winter cold can affect sensor readings</li>
</ul>

<h3 style="color: #e2e8f0; font-size: 22px; margin: 30px 0 12px 0;">Summer Peak (June)</h3>
<ul style="color: #cbd5e1; line-height: 2;">
<li>HVAC servicing — laundromat comfort = customer retention</li>
<li>High-usage bearing inspections (8+ turns/day wears bearings faster)</li>
<li>Water pressure testing — summer water demand can drop pressure below minimum</li>
</ul>

<h3 style="color: #e2e8f0; font-size: 22px; margin: 30px 0 12px 0;">Fall Prevention (September)</h3>
<ul style="color: #cbd5e1; line-height: 2;">
<li>Comprehensive vent cleaning before heating season (fire prevention)</li>
<li>Electrical connection audit — tighten everything before winter vibration increases</li>
<li>Emergency shutoff testing — gas, water, and electrical</li>
</ul>

<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;">Service Guy AI includes <strong>Seasonal Maintenance Playbooks</strong> that automatically detect the current season and present the right checklist with progress tracking, estimated times, and parts ordering links. <a href="https://washbizhub.com/service-guy-ai" style="color: #C8A661;">Try it free</a>.</p>

${EQUIPMENT_CTA}

<h2 style="color: #C8A661; font-size: 28px; margin: 40px 0 20px 0; font-weight: 800;">Predictive Maintenance: The Next Level</h2>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;">Scheduled maintenance catches problems early. <strong>Predictive maintenance catches them before they happen.</strong></p>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;">Service Guy AI's Predictive Maintenance engine analyzes:</p>
<ul style="color: #cbd5e1; line-height: 2;">
<li><strong>Cycle counts</strong> vs. rated lifecycle (30,000 for washers, 35,000 for dryers)</li>
<li><strong>Machine age</strong> vs. expected lifespan (12 years washers, 14 years dryers)</li>
<li><strong>Health scores</strong> from telemetry sensors (temperature, vibration, power draw)</li>
<li><strong>Maintenance history</strong> — machines with overdue maintenance are flagged</li>
</ul>
<p style="font-size: 16px; line-height: 1.8; color: #cbd5e1;">The result: Replace, Repair, Expand, or Monitor recommendations with confidence scores — so you know exactly which machines need attention and when.</p>

${PRO_CTA}

<h2 style="color: #C8A661; font-size: 28px; margin: 40px 0 20px 0; font-weight: 800;">FAQ: Laundromat Equipment Maintenance</h2>
<div style="margin: 20px 0;">
<h3 style="color: #e2e8f0; font-size: 18px; margin: 20px 0 8px 0;">How often should I clean dryer vents in a laundromat?</h3>
<p style="color: #cbd5e1; line-height: 1.8;">At minimum quarterly, but high-volume laundromats (8+ turns/day) should clean vents monthly. The U.S. Fire Administration reports that failure to clean dryer vents is the leading cause of laundromat fires. Professional vent cleaning costs $75-150 per dryer — far less than a fire.</p>

<h3 style="color: #e2e8f0; font-size: 18px; margin: 20px 0 8px 0;">What is the most important maintenance task for commercial washers?</h3>
<p style="color: #cbd5e1; line-height: 1.8;">Door gasket cleaning and inspection. A damaged door gasket leads to water leaks, mold growth, and eventually a door lock error (the #1 error code across all brands). Weekly cleaning takes 2 minutes per machine and prevents the most common washer failure mode.</p>

<h3 style="color: #e2e8f0; font-size: 18px; margin: 20px 0 8px 0;">How do I track maintenance across 20+ machines?</h3>
<p style="color: #cbd5e1; line-height: 1.8;">Use <a href="https://washbizhub.com/service-guy-ai" style="color: #C8A661;">Service Guy AI</a> — it includes a machine registry with QR codes for each machine, maintenance plan scheduling, repair ticket tracking, and predictive maintenance alerts. Every machine gets a digital profile with complete service history accessible by scanning its QR code.</p>
</div>
</article>`
  }
];

async function seedPosts() {
  const client = await pool.connect();
  try {
    for (const post of posts) {
      const existing = await client.query('SELECT id FROM blog_posts WHERE slug = $1', [post.slug]);
      if (existing.rows.length > 0) {
        console.log(`  Already exists: ${post.slug}`);
        continue;
      }

      await client.query(`
        INSERT INTO blog_posts (
          title, slug, content, excerpt,
          meta_title, meta_description, meta_keywords, focus_keyphrases,
          type, category, subcategory, market, language,
          author_name, status, published, featured,
          seo_score, readability_score, ai_quality_score,
          link_to_cleanbi, og_type, twitter_card
        ) VALUES (
          $1, $2, $3, $4,
          $5, $6, $7, $8,
          'manual', $9, $10, 'us', 'en',
          'Nick Kremers', 'published', true, true,
          95, 72, 92,
          true, 'article', 'summary_large_image'
        )
      `, [
        post.title, post.slug, post.content, post.excerpt,
        post.metaTitle, post.metaDescription,
        JSON.stringify(post.metaKeywords),
        JSON.stringify(post.focusKeyphrases),
        post.category, post.subcategory
      ]);
      console.log(`  Created: ${post.slug}`);
    }
    console.log('Service Guy AI blog posts seeded successfully!');
  } finally {
    client.release();
    await pool.end();
  }
}

seedPosts().catch(console.error);
