const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const AADVANTAGE_LINK = 'https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry';

function equipmentCTA() {
  return `<div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 8px; padding: 28px; margin: 32px 0; border: 1px solid #C8A661;">
  <p style="color: #C8A661; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 8px;">Preferred Equipment Partner</p>
  <h3 style="color: #ffffff; margin: 0 0 12px 0; font-size: 22px;">Get Factory-Direct Equipment Pricing from AAdvantage Laundry Systems</h3>
  <p style="color: #cbd5e1; margin-bottom: 20px;">AAdvantage provides <strong style="color: #ffffff;">Dexter factory-direct pricing</strong>, custom store design, full installation, and lifetime service support — used by serious operators throughout the WashBizHub community.</p>
  <a href="${AADVANTAGE_LINK}" target="_blank" rel="noopener" style="display: inline-block; background: #C8A661; color: #1a1a2e; padding: 14px 32px; border-radius: 6px; font-weight: 700; text-decoration: none; font-size: 16px;">Request Your Free Equipment Quote</a>
  <p style="color: #94a3b8; font-size: 13px; margin-top: 12px;">No obligation. Includes custom floor plan and ROI projections.</p>
</div>`;
}

function bottomCTA() {
  return `<div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 8px; padding: 28px; margin: 32px 0; border: 1px solid #C8A661;">
  <p style="color: #C8A661; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 8px;">Take the Next Step</p>
  <h3 style="color: #ffffff; margin: 0 0 12px 0; font-size: 22px;">Connect With AAdvantage Laundry Systems</h3>
  <p style="color: #cbd5e1; margin-bottom: 20px;">Get a <strong style="color: #ffffff;">custom equipment package and floor plan</strong> for your laundromat — completely free, no obligation. AAdvantage is the trusted equipment partner for the WashBizHub community.</p>
  <a href="${AADVANTAGE_LINK}" target="_blank" rel="noopener" style="display: inline-block; background: #C8A661; color: #1a1a2e; padding: 14px 32px; border-radius: 6px; font-weight: 700; text-decoration: none; font-size: 16px;">Request Your Free Quote Today</a>
</div>`;
}

function toolCard(name, href, desc) {
  return `<div style="background: rgba(255,255,255,0.04); border: 1px solid rgba(200,166,97,0.2); border-radius: 8px; padding: 18px; margin-bottom: 12px;">
  <strong style="color: #C8A661;">${name}</strong><br/>
  <a href="${href}" style="color: #94a3b8; font-size: 13px; text-decoration: none;">${href}</a>
  <p style="color: #cbd5e1; margin: 8px 0 0 0; font-size: 14px;">${desc}</p>
</div>`;
}

const content = `
<div style="background: linear-gradient(135deg, #09152B 0%, #1a1a2e 100%); border-radius: 10px; padding: 28px; margin-bottom: 32px; border: 1px solid rgba(200,166,97,0.3);">
  <p style="color: #C8A661; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 8px;">By Nick Kremers — WashBizHub Founder & CLEANBI Creator</p>
  <p style="color: #cbd5e1; font-size: 16px; line-height: 1.7; margin: 0;">Third-generation laundromat professional. Founder of the 74,000-member Laundromat Owners Facebook community. 15+ years analyzing laundromat acquisitions across the US. This guide is the system I wish I had when I bought my first store.</p>
</div>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">Most people buying or selling a laundromat are working with one number. Maybe a broker gave them an EBITDA multiple. Maybe a seller quoted gross revenue. Maybe someone looked at a comparable sale and picked a number out of thin air.</p>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">That's how people overpay by $150,000. Or walk away from a store worth twice the asking price because the numbers "didn't look right."</p>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">Serious laundromat investors don't use one metric. They use five tools in sequence — and in this guide, I'm going to walk you through exactly how the WashBizHub intelligence platform works, why each tool matters, and how to run them in the right order before you put any number on paper.</p>

<h2 style="color: #ffffff; font-size: 28px; font-weight: 800; margin: 40px 0 16px 0; border-bottom: 1px solid rgba(200,166,97,0.2); padding-bottom: 12px;">Why One Method Is Never Enough</h2>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">Here's the problem with single-method valuation:</p>

<ul style="color: #cbd5e1; font-size: 16px; line-height: 1.9; padding-left: 24px;">
  <li><strong style="color: #ffffff;">Revenue multiples</strong> ignore costs. A store doing $300K in revenue with $280K in expenses isn't worth 1.5x revenue.</li>
  <li><strong style="color: #ffffff;">EBITDA multiples</strong> miss asset value. Two stores with identical EBITDA — one with new Dexter equipment, one with 15-year-old machines — are not worth the same amount.</li>
  <li><strong style="color: #ffffff;">Cap rate analysis</strong> ignores growth. A store in a rapidly gentrifying neighborhood with a low cap rate today might double in value in 5 years.</li>
  <li><strong style="color: #ffffff;">Asset-based valuation</strong> undervalues goodwill and customer relationships in high-reputation stores.</li>
</ul>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">The only reliable answer is to run <em>all four simultaneously</em> — then use the range to anchor your negotiation. The WashBizHub valuation calculator does exactly that.</p>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">But valuation is only step three in the workflow. Before you ever open a spreadsheet, you need to know whether the <em>location</em> is viable — and what the <em>machines</em> are actually worth.</p>

${equipmentCTA()}

<h2 style="color: #ffffff; font-size: 28px; font-weight: 800; margin: 40px 0 16px 0; border-bottom: 1px solid rgba(200,166,97,0.2); padding-bottom: 12px;">Tool 1: CLEANBI Explorer — Score the Location Before Anything Else</h2>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">The single most important thing I learned after analyzing hundreds of laundromat deals: <strong style="color: #ffffff;">most failures are location problems, not operations problems.</strong> A great operator in a bad location will still struggle. A mediocre operator in a great location will often do fine.</p>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">CLEANBI — the <strong style="color: #ffffff;">Commercial Location Evaluation and Analysis for New Business Intelligence</strong> system — is the 17-factor weighted scoring system I built to evaluate any laundromat address on a 0–100 scale. It's the first thing I run on every deal, before I look at a single financial document.</p>

<div style="background: rgba(200,166,97,0.08); border: 1px solid rgba(200,166,97,0.25); border-radius: 8px; padding: 20px; margin: 24px 0;">
  <p style="color: #C8A661; font-weight: 700; margin-bottom: 12px; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">The 7 CLEANBI Categories (100 Points Total)</p>
  <div style="display: grid; gap: 8px;">
    <div style="color: #cbd5e1; font-size: 14px;"><strong style="color: #ffffff;">Customer (20%)</strong> — Population density, median income, renter percentage</div>
    <div style="color: #cbd5e1; font-size: 14px;"><strong style="color: #ffffff;">Location (18%)</strong> — Walk score, transit access, visibility and parking</div>
    <div style="color: #cbd5e1; font-size: 14px;"><strong style="color: #ffffff;">Equipment (15%)</strong> — Market capacity, efficiency potential, machine mix</div>
    <div style="color: #cbd5e1; font-size: 14px;"><strong style="color: #ffffff;">Numbers (15%)</strong> — Revenue potential, cost efficiency, ROI outlook</div>
    <div style="color: #cbd5e1; font-size: 14px;"><strong style="color: #ffffff;">Adaptability (12%)</strong> — Service diversification, market gaps, growth room</div>
    <div style="color: #cbd5e1; font-size: 14px;"><strong style="color: #ffffff;">Brand (10%)</strong> — Review ratings, online presence, local reputation</div>
    <div style="color: #cbd5e1; font-size: 14px;"><strong style="color: #ffffff;">Intelligence (10%)</strong> — Competition density, market saturation, positioning</div>
  </div>
</div>

<h3 style="color: #C8A661; font-size: 20px; font-weight: 700; margin: 28px 0 12px 0;">The CLEANBI Grade Scale</h3>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">CLEANBI uses a positive grading system — A, B, C, or "Needs Work" (never D or F, because every location has potential with the right strategy):</p>

<ul style="color: #cbd5e1; font-size: 16px; line-height: 1.9; padding-left: 24px;">
  <li><strong style="color: #22C55E;">A (85–100) — Gold Mine Zone:</strong> Prime fundamentals, all indicators favorable. These locations are competitive to acquire but lowest risk.</li>
  <li><strong style="color: #A3E635;">B (70–84) — High Opportunity:</strong> Solid investment with minor improvement areas. Standard due diligence is sufficient.</li>
  <li><strong style="color: #FBBF24;">C (55–69) — Good Potential:</strong> Viable with strategic positioning. May require equipment investment or price negotiation.</li>
  <li><strong style="color: #C8A661;">Needs Work (0–54) — Strategic Location:</strong> Requires significant capital or a turnaround strategy. Best for experienced operators.</li>
</ul>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;"><strong style="color: #ffffff;">My personal rule:</strong> First-time buyers should target B+ (70+) locations. If you're acquiring for a turnaround, the CLEANBI score tells you exactly which of the 7 categories need the most work — so you can model your improvement plan before you even sign the LOI.</p>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">The CLEANBI score also directly impacts what multiple a sophisticated buyer will pay. A location scoring 88 (A grade) might command a 4.2x EBITDA multiple. The same financials at a 62 (C grade) might get 3.1x. That's a $100,000+ difference on a typical deal.</p>

<p style="color: #C8A661; font-size: 14px; font-weight: 700;"><a href="/cleanbi-explorer" style="color: #C8A661; text-decoration: none;">→ Run a free CLEANBI score at /cleanbi-explorer</a></p>
<p style="color: #C8A661; font-size: 14px; font-weight: 700;"><a href="/cleanbi-methodology" style="color: #C8A661; text-decoration: none;">→ Full methodology breakdown at /cleanbi-methodology</a></p>

<h2 style="color: #ffffff; font-size: 28px; font-weight: 800; margin: 40px 0 16px 0; border-bottom: 1px solid rgba(200,166,97,0.2); padding-bottom: 12px;">Tool 2: AI Equipment Appraiser — Know What the Machines Are Actually Worth</h2>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">Equipment typically represents 40–60% of total laundromat value. It's also the area where buyers and sellers are most likely to either overpay or leave money on the table — because equipment condition is hard to assess without industry expertise.</p>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">The WashBizHub Equipment Appraiser uses <strong style="color: #ffffff;">Gemini Vision AI</strong> to analyze photos of your washers, dryers, and ancillary equipment. You upload the photos, and the AI returns:</p>

<ul style="color: #cbd5e1; font-size: 16px; line-height: 1.9; padding-left: 24px;">
  <li>Per-machine condition score (1–10)</li>
  <li>Estimated age and remaining useful life</li>
  <li>Fair market value (FMV) for each unit</li>
  <li>Replacement cost estimate</li>
  <li>Maintenance red flags (visible rust, worn seals, dated control panels, etc.)</li>
  <li>Total portfolio FMV — the exact number that feeds your asset-based valuation</li>
</ul>

<h3 style="color: #C8A661; font-size: 20px; font-weight: 700; margin: 28px 0 12px 0;">How Equipment Age Affects Valuation Multiples</h3>

<div style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 20px; margin: 20px 0; overflow-x: auto;">
  <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #cbd5e1;">
    <thead>
      <tr style="border-bottom: 1px solid rgba(200,166,97,0.3);">
        <th style="text-align: left; padding: 10px; color: #C8A661;">Equipment Age</th>
        <th style="text-align: left; padding: 10px; color: #C8A661;">Condition</th>
        <th style="text-align: left; padding: 10px; color: #C8A661;">Multiple Impact</th>
        <th style="text-align: left; padding: 10px; color: #C8A661;">Buyer Attitude</th>
      </tr>
    </thead>
    <tbody>
      <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
        <td style="padding: 10px;">0–5 years</td>
        <td style="padding: 10px; color: #22C55E;">Excellent</td>
        <td style="padding: 10px;">+0.3x to +0.8x</td>
        <td style="padding: 10px;">Minimal negotiation leverage</td>
      </tr>
      <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
        <td style="padding: 10px;">5–10 years</td>
        <td style="padding: 10px; color: #A3E635;">Good</td>
        <td style="padding: 10px;">Neutral</td>
        <td style="padding: 10px;">Standard market pricing</td>
      </tr>
      <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
        <td style="padding: 10px;">10–15 years</td>
        <td style="padding: 10px; color: #FBBF24;">Fair</td>
        <td style="padding: 10px;">-0.2x to -0.5x</td>
        <td style="padding: 10px;">Price reduction or seller financing request</td>
      </tr>
      <tr>
        <td style="padding: 10px;">15+ years</td>
        <td style="padding: 10px; color: #EF4444;">Poor</td>
        <td style="padding: 10px;">-0.5x to -1.0x</td>
        <td style="padding: 10px;">Full equipment replacement budget required</td>
      </tr>
    </tbody>
  </table>
</div>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">The AI appraisal also gives sellers a major advantage: if your equipment is in better shape than the market assumes, you can document it with AI-generated condition reports and defend your asking price. Buyers who come in low based on equipment assumptions will be stopped cold by the data.</p>

<p style="color: #C8A661; font-size: 14px; font-weight: 700;"><a href="/equipment-appraiser" style="color: #C8A661; text-decoration: none;">→ Try the AI Equipment Appraiser at /equipment-appraiser</a></p>

${equipmentCTA()}

<h2 style="color: #ffffff; font-size: 28px; font-weight: 800; margin: 40px 0 16px 0; border-bottom: 1px solid rgba(200,166,97,0.2); padding-bottom: 12px;">Tool 3: Valuation Calculator — 4 Methods Running Simultaneously</h2>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">Now you have the CLEANBI score (location quality) and the equipment FMV (asset value). It's time to run the numbers. The WashBizHub Valuation Calculator runs four professional valuation methods simultaneously and shows you all four answers plus an averaged range.</p>

<h3 style="color: #C8A661; font-size: 20px; font-weight: 700; margin: 28px 0 12px 0;">The 4 Methods Explained</h3>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;"><strong style="color: #ffffff;">1. Revenue Multiple Method</strong><br/>
Multiply annual gross revenue by a market multiple (typically 1.15x–1.78x). This is a quick sanity check — useful for screening but never definitive because it ignores operating costs and efficiency.</p>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;"><strong style="color: #ffffff;">2. EBITDA Multiple Method</strong><br/>
Multiply EBITDA (Earnings Before Interest, Taxes, Depreciation, and Amortization) by a market multiple (typically 3.44x–4.85x). This is the most widely used method by lenders and institutional buyers. Adjust the multiple upward for strong CLEANBI scores and downward for older equipment.</p>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;"><strong style="color: #ffffff;">3. Cap Rate / Income Approach</strong><br/>
Divide Net Operating Income (NOI) by your market capitalization rate (typically 8–12%). Lower cap rates indicate lower-risk, prime locations. This method is especially useful when comparing against other commercial real estate investments.</p>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;"><strong style="color: #ffffff;">4. Asset-Based Method</strong><br/>
Add the equipment FMV (from Tool 2) plus 35% goodwill to get a floor value. This is the conservative baseline — most appropriate for stores with limited operating history or in turnaround situations.</p>

<div style="background: rgba(200,166,97,0.08); border: 1px solid rgba(200,166,97,0.25); border-radius: 8px; padding: 20px; margin: 24px 0;">
  <p style="color: #C8A661; font-weight: 700; margin-bottom: 12px; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">2026 Benchmark Multiples (BizBuySell Data)</p>
  <div style="display: grid; gap: 10px; font-size: 14px; color: #cbd5e1;">
    <div>SDE Multiple (Median): <strong style="color: #ffffff;">3.16x – 4.23x</strong> — most common for owner-operated stores</div>
    <div>EBITDA Multiple: <strong style="color: #ffffff;">3.44x – 4.85x</strong> — institutional and multi-store deals</div>
    <div>Revenue Multiple: <strong style="color: #ffffff;">1.15x – 1.78x</strong> — screen only, not definitive</div>
    <div>Cap Rate Range: <strong style="color: #ffffff;">8% – 12%</strong> — lower for prime urban, higher for suburban/rural</div>
  </div>
</div>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">The calculator outputs a visual bar chart and pie chart comparing all four methods, plus a low/mid/high range. This range is your negotiation anchor. If the seller's asking price is above your high estimate, you have data to negotiate. If it's below your low estimate, you may have found a deal.</p>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">All results export to a professional PDF suitable for SBA loan applications, seller presentations, or investor packages.</p>

<p style="color: #C8A661; font-size: 14px; font-weight: 700;"><a href="/valuation-calculator" style="color: #C8A661; text-decoration: none;">→ Run the 4-method valuation at /valuation-calculator</a></p>
<p style="color: #C8A661; font-size: 14px; font-weight: 700;"><a href="/laundromat-valuation" style="color: #C8A661; text-decoration: none;">→ Full valuation overview at /laundromat-valuation</a></p>

<h2 style="color: #ffffff; font-size: 28px; font-weight: 800; margin: 40px 0 16px 0; border-bottom: 1px solid rgba(200,166,97,0.2); padding-bottom: 12px;">Tool 4: What-If Analysis Engine — Stress-Test Every Assumption</h2>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">You have a valuation range. Now the hard question: are the financials sustainable? And what happens to the value if you make strategic improvements?</p>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">The What-If Analysis Engine lets you model 10 variables simultaneously and see the impact on both cash flow and valuation at 3x and 4x EBITDA multiples. You can run two scenarios side-by-side — essential for comparing an acquisition vs. build-out, or a price increase vs. a utility upgrade.</p>

<h3 style="color: #C8A661; font-size: 20px; font-weight: 700; margin: 28px 0 12px 0;">Common What-If Scenarios That Change the Math</h3>

<ul style="color: #cbd5e1; font-size: 16px; line-height: 1.9; padding-left: 24px;">
  <li><strong style="color: #ffffff;">Price increase scenario:</strong> What does a 15% price increase (replacing coin with card-ready machines) do to annual EBITDA and the exit valuation? Often $80K–$150K in value creation for one pricing round.</li>
  <li><strong style="color: #ffffff;">Energy upgrade scenario:</strong> What if new Dexter equipment cuts utility costs by 25%? Model the capex against the NOI improvement and calculate your payback period.</li>
  <li><strong style="color: #ffffff;">WDF launch scenario:</strong> Adding $40K/year in wash-dry-fold revenue at 35% margin. How does that change the EBITDA multiple at exit?</li>
  <li><strong style="color: #ffffff;">Renegotiate lease scenario:</strong> Getting rent reduced by $500/month for a 5-year extension. What's the NPV of that improvement?</li>
  <li><strong style="color: #ffffff;">Staffing optimization:</strong> Going semi-attended vs. fully attended — labor cost reduction impact on SDE.</li>
</ul>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">This is where buyers find the real opportunity. A store that looks borderline at current financials might be a clear B+ acquisition if you can model a realistic path to higher returns. The What-If engine makes that path visible before you commit capital.</p>

<p style="color: #C8A661; font-size: 14px; font-weight: 700;"><a href="/what-if-analysis" style="color: #C8A661; text-decoration: none;">→ Open the What-If Analysis Engine at /what-if-analysis</a></p>

<h2 style="color: #ffffff; font-size: 28px; font-weight: 800; margin: 40px 0 16px 0; border-bottom: 1px solid rgba(200,166,97,0.2); padding-bottom: 12px;">Tool 5: ROI & Cash Flow Calculator — Your Actual Return on Investment</h2>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">The final piece: what is this investment actually worth to <em>you</em>? The ROI Calculator moves beyond valuation multiples to model your specific investment return based on your financing structure, down payment, and operating projections.</p>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">Key outputs from the advanced ROI calculator:</p>

<ul style="color: #cbd5e1; font-size: 16px; line-height: 1.9; padding-left: 24px;">
  <li><strong style="color: #ffffff;">Cash-on-cash return:</strong> Annual cash flow ÷ total cash invested. Healthy laundromats target 20–35% cash-on-cash in years 1–3.</li>
  <li><strong style="color: #ffffff;">DSCR (Debt Service Coverage Ratio):</strong> Net operating income ÷ annual debt service. SBA lenders require minimum 1.25x DSCR for loan approval.</li>
  <li><strong style="color: #ffffff;">Payback period:</strong> How many years to recover your total investment from operating cash flow.</li>
  <li><strong style="color: #ffffff;">5-year projection:</strong> Modeled revenue growth, expense inflation, and exit valuation at year 5.</li>
  <li><strong style="color: #ffffff;">Total return:</strong> Cumulative cash flow + exit value compared to your initial investment.</li>
</ul>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">This is the calculation that tells you whether to write the check. If the cash-on-cash return clears your personal threshold and the DSCR satisfies your lender — you have a deal worth pursuing. If it doesn't, the ROI calculator tells you exactly where the gap is.</p>

<p style="color: #C8A661; font-size: 14px; font-weight: 700;"><a href="/roi-calculator-advanced" style="color: #C8A661; text-decoration: none;">→ Run the advanced ROI model at /roi-calculator-advanced</a></p>

${equipmentCTA()}

<h2 style="color: #ffffff; font-size: 28px; font-weight: 800; margin: 40px 0 16px 0; border-bottom: 1px solid rgba(200,166,97,0.2); padding-bottom: 12px;">Putting It All Together: The 5-Tool Workflow</h2>

<p style="color: #cbd5e1; font-size: 16px; line-height: 1.8;">Here's how I use all five tools on every deal I evaluate — in this exact order:</p>

<div style="counter-reset: step-counter; margin: 20px 0;">
  <div style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 16px 20px; margin-bottom: 12px; display: flex; align-items: flex-start; gap: 16px;">
    <div style="background: #C8A661; color: #09152B; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 14px; flex-shrink: 0;">1</div>
    <div><strong style="color: #ffffff;">CLEANBI Score the Address</strong><br/><span style="color: #94a3b8; font-size: 14px;">5 minutes. If it scores below 55, I move on unless I'm specifically looking for a turnaround play. If 70+, I request financials.</span></div>
  </div>
  <div style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 16px 20px; margin-bottom: 12px; display: flex; align-items: flex-start; gap: 16px;">
    <div style="background: #C8A661; color: #09152B; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 14px; flex-shrink: 0;">2</div>
    <div><strong style="color: #ffffff;">Request Equipment Photos & AI Appraise</strong><br/><span style="color: #94a3b8; font-size: 14px;">Ask the seller for photos of every machine. Upload to the Equipment Appraiser. If the FMV is well below what the seller is claiming, I know where my negotiation leverage is.</span></div>
  </div>
  <div style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 16px 20px; margin-bottom: 12px; display: flex; align-items: flex-start; gap: 16px;">
    <div style="background: #C8A661; color: #09152B; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 14px; flex-shrink: 0;">3</div>
    <div><strong style="color: #ffffff;">Run All 4 Valuation Methods</strong><br/><span style="color: #94a3b8; font-size: 14px;">Enter the financials into the Valuation Calculator. Compare all four outputs. If asking price is in the upper half of my range, I negotiate. If it's above my high estimate, I counter with data.</span></div>
  </div>
  <div style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 16px 20px; margin-bottom: 12px; display: flex; align-items: flex-start; gap: 16px;">
    <div style="background: #C8A661; color: #09152B; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 14px; flex-shrink: 0;">4</div>
    <div><strong style="color: #ffffff;">Model 3 What-If Scenarios</strong><br/><span style="color: #94a3b8; font-size: 14px;">Base case (current financials), improvement case (price increase + utility upgrade), and downside case (revenue drops 10%). This gives me a floor, a target, and a ceiling.</span></div>
  </div>
  <div style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 16px 20px; margin-bottom: 12px; display: flex; align-items: flex-start; gap: 16px;">
    <div style="background: #C8A661; color: #09152B; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 14px; flex-shrink: 0;">5</div>
    <div><strong style="color: #ffffff;">Calculate True ROI</strong><br/><span style="color: #94a3b8; font-size: 14px;">Plug my specific financing (SBA 7(a) terms, down payment) into the ROI calculator. If cash-on-cash return exceeds 22% in the base case — I write the LOI. Below 15%, I pass unless the upside scenarios are compelling.</span></div>
  </div>
</div>

<h2 style="color: #ffffff; font-size: 28px; font-weight: 800; margin: 40px 0 16px 0; border-bottom: 1px solid rgba(200,166,97,0.2); padding-bottom: 12px;">Frequently Asked Questions</h2>

<h3 style="color: #C8A661; font-size: 18px; font-weight: 700; margin: 24px 0 8px 0;">What is CLEANBI and how does it help me value a laundromat?</h3>
<p style="color: #cbd5e1; font-size: 15px; line-height: 1.8;">CLEANBI is a 17-factor weighted location intelligence scoring system that rates any laundromat address on a 0–100 scale across 7 categories: Customer demographics, Location quality, Equipment capacity, financial Numbers, Adaptability, Brand strength, and market Intelligence. It's the first step in the valuation workflow because location quality directly affects what multiple the market will assign to the financial performance.</p>

<h3 style="color: #C8A661; font-size: 18px; font-weight: 700; margin: 24px 0 8px 0;">How accurate is the WashBizHub valuation calculator?</h3>
<p style="color: #cbd5e1; font-size: 15px; line-height: 1.8;">The valuation calculator uses the same four methodologies that professional business appraisers use: Revenue Multiple, EBITDA Multiple, Cap Rate, and Asset-Based. Our community members who have used the tool before selling report estimates within 5–8% of final sale prices when accurate financial data is entered. The accuracy depends entirely on the quality of the inputs — garbage in, garbage out.</p>

<h3 style="color: #C8A661; font-size: 18px; font-weight: 700; margin: 24px 0 8px 0;">Should I use CLEANBI or the valuation calculator first?</h3>
<p style="color: #cbd5e1; font-size: 15px; line-height: 1.8;">Always CLEANBI first. If a location scores below 55 (Needs Work), you need a very compelling reason to keep looking at the deal. Running detailed financial analysis on a bad location wastes time and can lead you to rationalize a poor investment. The 5-tool sequence exists for a reason: filter by location quality first, then analyze the financials.</p>

<h3 style="color: #C8A661; font-size: 18px; font-weight: 700; margin: 24px 0 8px 0;">What CLEANBI score should first-time buyers target?</h3>
<p style="color: #cbd5e1; font-size: 15px; line-height: 1.8;">For first-time buyers, target a B or higher (70+). A-grade locations (85+) are the safest investments but also the most competitive to acquire — expect multiple buyers and minimal negotiation leverage. B-grade locations often have the best risk-adjusted returns because they're strong enough to succeed but not so obviously great that sellers can demand top-of-range pricing.</p>

<h3 style="color: #C8A661; font-size: 18px; font-weight: 700; margin: 24px 0 8px 0;">How does equipment age affect laundromat valuation?</h3>
<p style="color: #cbd5e1; font-size: 15px; line-height: 1.8;">Equipment typically accounts for 40–60% of a laundromat's total value. Machines under 5 years old can add 0.3x–0.8x to the EBITDA multiple versus aging equipment. Machines over 12 years old typically result in a price reduction or seller financing request, since buyers need to budget for replacement. The AI Equipment Appraiser quantifies this precisely so you have numbers, not guesses.</p>

<h3 style="color: #C8A661; font-size: 18px; font-weight: 700; margin: 24px 0 8px 0;">Can I use these tools when selling my laundromat?</h3>
<p style="color: #cbd5e1; font-size: 15px; line-height: 1.8;">Absolutely — and this is one of the most powerful applications. Run all 5 tools on your own store before you list. You'll know your defensible asking price, your equipment condition documentation (which rebuffs lowball equipment-based offers), and your CLEANBI score (which backs up any location premium). Sellers who come to the table with WashBizHub data reports consistently achieve better outcomes.</p>

<h3 style="color: #C8A661; font-size: 18px; font-weight: 700; margin: 24px 0 8px 0;">What does the What-If Analysis Engine actually model?</h3>
<p style="color: #cbd5e1; font-size: 15px; line-height: 1.8;">The What-If engine models 10 variables simultaneously: revenue growth rate, price increase percentage, utility costs, labor costs, rent changes, equipment replacement timing, WDF revenue addition, delivery service revenue, supply costs, and capex budget. Each variable change flows through to the EBITDA calculation and updates your valuation at 3x and 4x multiples in real time. Run two scenarios side-by-side to compare acquisition vs. build-out, or base case vs. improvement case.</p>

<h3 style="color: #C8A661; font-size: 18px; font-weight: 700; margin: 24px 0 8px 0;">Are these tools free to use?</h3>
<p style="color: #cbd5e1; font-size: 15px; line-height: 1.8;">The basic CLEANBI score, valuation calculator, and ROI calculator are free with a WashBizHub account. The AI Equipment Appraiser, full 17-factor CLEANBI breakdown, PDF export, and What-If Analysis Engine are included with WashBizHub Pro ($79/month or $59/month annually). Pro members also get access to the Saved Analyses dashboard to track multiple deals simultaneously.</p>

<h2 style="color: #ffffff; font-size: 28px; font-weight: 800; margin: 40px 0 16px 0; border-bottom: 1px solid rgba(200,166,97,0.2); padding-bottom: 12px;">The Tool Stack at a Glance</h2>

${toolCard("CLEANBI Explorer", "https://washbizhub.com/cleanbi-explorer", "17-factor location intelligence scoring for any US address. The first step before any financial analysis.")}
${toolCard("CLEANBI Methodology", "https://washbizhub.com/cleanbi-methodology", "Complete technical breakdown of how the 7-category weighted scoring system works.")}
${toolCard("AI Equipment Appraiser", "https://washbizhub.com/equipment-appraiser", "Upload machine photos for Gemini Vision AI condition scores, FMV, and remaining useful life.")}
${toolCard("Valuation Calculator", "https://washbizhub.com/valuation-calculator", "4-method simultaneous valuation: Revenue Multiple, EBITDA, Cap Rate, Asset-Based. PDF export included.")}
${toolCard("What-If Analysis Engine", "https://washbizhub.com/what-if-analysis", "10-variable scenario modeling with side-by-side comparison and valuation impact at 3x/4x EBITDA.")}
${toolCard("Advanced ROI Calculator", "https://washbizhub.com/roi-calculator-advanced", "Multi-year projection with DSCR, cash-on-cash return, payback period, and exit valuation modeling.")}
${toolCard("Saved Analyses", "https://washbizhub.com/saved-analyses", "Deal pipeline management. Save and revisit calculator runs, AI analyses, and CLEANBI scores.")}

${bottomCTA()}

<div style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 8px; padding: 20px; margin-top: 40px;">
  <p style="color: #C8A661; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 12px;">Related Pillar Guides</p>
  <div style="display: flex; flex-direction: column; gap: 8px;">
    <a href="/blog/laundromat-valuation-methods-2026" style="color: #94a3b8; text-decoration: none; font-size: 14px; hover:color: #C8A661;">→ How to Value a Laundromat: 5 Proven Methods (2026)</a>
    <a href="/blog/laundromat-due-diligence-checklist-2026" style="color: #94a3b8; text-decoration: none; font-size: 14px;">→ The Complete Buyer's Due Diligence Checklist (2026)</a>
    <a href="/blog/laundromat-financing-complete-guide-2026" style="color: #94a3b8; text-decoration: none; font-size: 14px;">→ Laundromat Financing: Every Option Explained (2026)</a>
    <a href="/blog/laundromat-equipment-guide-2026" style="color: #94a3b8; text-decoration: none; font-size: 14px;">→ Complete Laundromat Equipment Guide 2026</a>
    <a href="/blog/laundromat-operations-management-guide-2026" style="color: #94a3b8; text-decoration: none; font-size: 14px;">→ Operations & Management: The Owner's Playbook (2026)</a>
  </div>
</div>
`;

async function run() {
  const slug = 'laundromat-intelligence-platform-complete-guide-2026';
  const title = "The Complete Laundromat Intelligence Platform: How Serious Buyers & Sellers Use CLEANBI, Valuation, and 5 AI Tools (2026)";

  await pool.query(`
    INSERT INTO blog_posts (
      title, slug, content, excerpt, meta_title, meta_description,
      meta_keywords, focus_keyphrases, featured_image, author_name,
      category, type, status, seo_score, date_published, date_modified,
      published
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
    ON CONFLICT (slug) DO UPDATE SET
      title = EXCLUDED.title,
      content = EXCLUDED.content,
      excerpt = EXCLUDED.excerpt,
      meta_title = EXCLUDED.meta_title,
      meta_description = EXCLUDED.meta_description,
      meta_keywords = EXCLUDED.meta_keywords,
      focus_keyphrases = EXCLUDED.focus_keyphrases,
      date_modified = EXCLUDED.date_modified,
      seo_score = EXCLUDED.seo_score
  `, [
    title,
    slug,
    content,
    "Discover how serious laundromat buyers and sellers use the complete 5-tool intelligence stack: CLEANBI location scoring, AI equipment appraisal, 4-method valuation calculator, What-If scenario analysis, and ROI modeling — in the right sequence, before writing a check.",
    "The Complete Laundromat Intelligence Platform: CLEANBI + 5 AI Valuation Tools (2026) | WashBizHub",
    "How serious laundromat buyers and sellers use CLEANBI location intelligence, AI equipment appraisal, 4-method valuation, What-If analysis, and ROI modeling together — the complete 5-tool workflow from Nick Kremers.",
    JSON.stringify(["laundromat valuation", "CLEANBI", "laundromat intelligence platform", "laundromat investment tools", "how to value a laundromat", "laundromat CLEANBI score", "laundromat equipment appraisal", "laundromat ROI calculator", "laundromat what-if analysis", "laundromat buyer tools 2026"]),
    JSON.stringify(["laundromat intelligence platform", "CLEANBI location score", "laundromat valuation system", "how to value a laundromat 2026", "laundromat AI tools"]),
    '/attached_assets/big_dexter_laundromat_1765330833076.jpg',
    'Nick Kremers',
    'Guides',
    'manual',
    'published',
    98,
    new Date('2026-02-25').toISOString(),
    new Date().toISOString(),
    true
  ]);

  console.log('✅ Supreme platform guide seeded:', slug);
  console.log('   Title:', title);
  console.log('   Content length:', content.length, 'chars');
  pool.end();
}

run().catch(e => { console.error('Error:', e.message); pool.end(); });
