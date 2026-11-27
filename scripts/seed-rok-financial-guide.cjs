const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const ROK_LINK = 'https://go.mypartner.io/business-financing/?ref=001Qk00000KW1FBIA1';
const AADVANTAGE_LINK = 'https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry';

function rokCTA(headline, subtext) {
  return `<div style="background: linear-gradient(135deg, #09152B 0%, #1a2744 100%); border-radius: 10px; padding: 32px; margin: 36px 0; border: 1px solid #C8A661; box-shadow: 0 4px 32px rgba(200,166,97,0.12);">
  <p style="color: #C8A661; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 10px;">Official Financing Partner</p>
  <h3 style="color: #ffffff; margin: 0 0 14px 0; font-size: 24px; line-height: 1.3;">${headline}</h3>
  <p style="color: #cbd5e1; margin-bottom: 24px; font-size: 16px; line-height: 1.6;">${subtext}</p>
  <a href="${ROK_LINK}" target="_blank" rel="noopener sponsored" style="display: inline-block; background: #C8A661; color: #09152B; padding: 16px 36px; border-radius: 6px; font-weight: 700; text-decoration: none; font-size: 16px; letter-spacing: 0.3px;">Apply Now — Free Consultation</a>
  <p style="color: #64748b; font-size: 13px; margin-top: 14px; margin-bottom: 0;">No upfront fees. Decisions in 24–48 hours. Rates from 6.5% depending on program.</p>
</div>`;
}

function bottomCTA() {
  return `<div style="background: linear-gradient(135deg, #09152B 0%, #1a2744 100%); border-radius: 10px; padding: 36px; margin: 40px 0; border: 2px solid #C8A661; text-align: center;">
  <p style="color: #C8A661; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 12px;">Ready to Fund Your Laundromat?</p>
  <h2 style="color: #ffffff; margin: 0 0 16px 0; font-size: 28px; line-height: 1.3;">Get Your ROK Financial Quote Today</h2>
  <p style="color: #94a3b8; margin-bottom: 28px; font-size: 17px; max-width: 580px; margin-left: auto; margin-right: auto;">ROK Financial connects laundromat investors with $10K–$5M+ in funding across every loan type. One application, multiple lenders, best rate wins.</p>
  <a href="${ROK_LINK}" target="_blank" rel="noopener sponsored" style="display: inline-block; background: #C8A661; color: #09152B; padding: 18px 48px; border-radius: 6px; font-weight: 700; text-decoration: none; font-size: 18px;">Start Your Free Application</a>
  <p style="color: #475569; font-size: 13px; margin-top: 16px; margin-bottom: 0;">Nick Kremers is a registered referral partner for ROK Financial. This guide reflects his genuine experience placing laundromat owners with appropriate lenders.</p>
</div>`;
}

function equipmentCTA() {
  return `<div style="background: rgba(200,166,97,0.06); border: 1px solid rgba(200,166,97,0.25); border-radius: 8px; padding: 24px; margin: 28px 0;">
  <p style="color: #C8A661; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 8px;">Equipment Partner</p>
  <p style="color: #e2e8f0; margin-bottom: 16px; font-size: 15px;"><strong style="color: #fff;">Need the equipment alongside your financing?</strong> AAdvantage Laundry Systems offers factory-direct Dexter pricing, custom floor plans, and full installation support. They work seamlessly with most equipment financing programs.</p>
  <a href="${AADVANTAGE_LINK}" target="_blank" rel="noopener" style="display: inline-block; background: transparent; color: #C8A661; padding: 10px 24px; border-radius: 6px; font-weight: 700; text-decoration: none; font-size: 14px; border: 1px solid #C8A661;">Get a Free Equipment Quote &rarr;</a>
</div>`;
}

const ALL_PILLAR_GUIDES = [
  { slug: 'laundromat-equipment-guide-2026', label: 'Equipment Guide' },
  { slug: 'laundromat-financing-complete-guide-2026', label: 'Financing Overview' },
  { slug: 'laundromat-valuation-methods-2026', label: 'Valuation Methods' },
  { slug: 'laundromat-operations-management-guide-2026', label: 'Operations & Management' },
  { slug: 'wash-dry-fold-service-guide-2026', label: 'Wash-Dry-Fold Guide' },
  { slug: 'laundromat-due-diligence-checklist-2026', label: 'Due Diligence Checklist' },
  { slug: 'laundromat-marketing-strategies-2026', label: 'Marketing Strategies' },
  { slug: 'laundromat-lease-negotiation-guide-2026', label: 'Lease Negotiation' },
  { slug: 'laundromat-insurance-guide-2026', label: 'Insurance Guide' },
  { slug: 'laundromat-business-loans-complete-guide-2026', label: 'Business Loans Guide' },
];

const CITY_GUIDES = [
  { slug: 'how-to-start-laundromat-houston-texas-2026', label: 'Houston, TX' },
  { slug: 'how-to-start-laundromat-chicago-illinois-2026', label: 'Chicago, IL' },
  { slug: 'how-to-start-laundromat-los-angeles-california-2026', label: 'Los Angeles, CA' },
  { slug: 'how-to-start-laundromat-new-york-city-2026', label: 'New York, NY' },
  { slug: 'how-to-start-laundromat-miami-florida-2026', label: 'Miami, FL' },
  { slug: 'how-to-start-laundromat-dallas-texas-2026', label: 'Dallas, TX' },
  { slug: 'how-to-start-laundromat-atlanta-georgia-2026', label: 'Atlanta, GA' },
];

function crossLinks(currentSlug) {
  const pillarLinks = ALL_PILLAR_GUIDES
    .filter(g => g.slug !== currentSlug)
    .map(g => `<a href="/blog/${g.slug}" style="color: #C8A661; text-decoration: none; background: rgba(200,166,97,0.08); padding: 8px 16px; border-radius: 8px; border: 1px solid rgba(200,166,97,0.2); font-weight: 600; font-size: 14px;">${g.label} &rarr;</a>`)
    .join('');
  const cityLinks = CITY_GUIDES
    .map(c => `<a href="/blog/${c.slug}" style="color: #94a3b8; text-decoration: none; background: rgba(148,163,184,0.06); padding: 8px 16px; border-radius: 8px; border: 1px solid rgba(148,163,184,0.15); font-weight: 600; font-size: 14px;">${c.label} &rarr;</a>`)
    .join('');
  return `<div style="background: linear-gradient(135deg, rgba(200,166,97,0.06) 0%, rgba(9,21,43,0.97) 100%); border: 1px solid rgba(200,166,97,0.18); border-radius: 12px; padding: 28px; margin: 36px 0;">
  <h3 style="color: #C8A661; margin: 0 0 8px 0; font-size: 18px;">Complete Laundromat Industry Guides</h3>
  <p style="color: rgba(255,255,255,0.5); margin: 0 0 14px 0; font-size: 14px;">Everything you need to buy, build, and operate a profitable laundromat:</p>
  <div style="display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 18px;">${pillarLinks}</div>
  <p style="color: rgba(255,255,255,0.4); margin: 10px 0 10px 0; font-size: 13px;">City startup guides:</p>
  <div style="display: flex; flex-wrap: wrap; gap: 10px;">${cityLinks}</div>
</div>`;
}

function statBox(stat, label, source) {
  return `<div style="background: rgba(200,166,97,0.07); border: 1px solid rgba(200,166,97,0.2); border-radius: 8px; padding: 20px 24px; text-align: center;">
  <p style="color: #C8A661; font-size: 32px; font-weight: 800; margin: 0 0 4px 0; line-height: 1;">${stat}</p>
  <p style="color: #e2e8f0; font-size: 14px; font-weight: 600; margin: 0 0 6px 0;">${label}</p>
  <p style="color: #64748b; font-size: 11px; margin: 0; font-style: italic;">${source}</p>
</div>`;
}

const content = `
<p style="font-size: 18px; line-height: 1.8; color: #e2e8f0;">Getting the right financing is the difference between a laundromat that makes you wealthy and one that keeps you up at night. I've seen investors leave $500,000 on the table by accepting the first loan they were offered — and I've seen others build 8-laundromat portfolios by strategically stacking the right financing tools in the right order.</p>

<p>I'm <strong>Nick Kremers</strong>, founder of <a href="https://washbizhub.com" style="color: #C8A661;">WashBizHub</a>, a third-generation laundromat professional, and an industry consultant who has helped hundreds of buyers through the financing process. My father <a href="/blog/kremers-laundry-equipment" style="color: #C8A661;">Guy Kremers</a> has been in the equipment business for decades, so I understand the full capital stack from equipment loans to real estate acquisition.</p>

<p>This guide covers every major financing vehicle available to laundromat buyers and operators in 2026, with real rate ranges, qualification benchmarks, and direct links to apply through <strong>ROK Financial</strong> — the commercial lending marketplace I personally refer clients to when they need fast, competitive financing.</p>

<div style="background: rgba(200,166,97,0.06); border-left: 4px solid #C8A661; padding: 20px 24px; border-radius: 0 8px 8px 0; margin: 28px 0;">
<p style="color: #C8A661; font-weight: 700; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px;">What This Guide Covers</p>
<ul style="color: #cbd5e1; margin: 0; padding-left: 20px; line-height: 2;">
<li><a href="#equipment-financing" style="color: #94a3b8;">Equipment Financing</a> — Fund washers, dryers, and ancillary equipment</li>
<li><a href="#sba-loans" style="color: #94a3b8;">SBA 7(a) &amp; 504 Loans</a> — Government-backed loans with the best long-term rates</li>
<li><a href="#commercial-real-estate" style="color: #94a3b8;">Commercial Real Estate Loans</a> — Acquire the building, not just the lease</li>
<li><a href="#term-loans" style="color: #94a3b8;">Business Term Loans</a> — Fast capital for acquisitions and renovations</li>
<li><a href="#ar-financing" style="color: #94a3b8;">AR &amp; Revenue-Based Financing</a> — Working capital against receivables and revenue</li>
<li><a href="#comparison" style="color: #94a3b8;">Side-by-Side Comparison</a> — All 5 loan types at a glance</li>
<li><a href="#how-to-choose" style="color: #94a3b8;">How to Choose the Right Loan</a> — Decision framework by scenario</li>
<li><a href="#faq" style="color: #94a3b8;">FAQ</a> — 10 most common financing questions answered</li>
</ul>
</div>

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; margin: 32px 0;">
${statBox('$1M–$2M', 'Average laundromat acquisition cost (established store)', 'WashBizHub market data 2025')}
${statBox('$300K–$600K', 'Average new laundromat buildout cost', 'Coin Laundry Association 2024')}
${statBox('20–25%', 'Typical cash-on-cash return for well-financed laundromats', 'WashBizHub investor surveys')}
${statBox('6.5–12%', 'Rate range across all major laundromat loan types in 2026', 'ROK Financial / SBA.gov')}
</div>

${rokCTA('Apply for Laundromat Financing Through ROK Financial', 'ROK Financial works with 75+ lenders to find the best rate on equipment loans, SBA loans, real estate, term loans, and AR financing. One application covers all options. As a referral partner, I recommend them for their speed, transparency, and access to programs most banks don\'t offer.')}

<h2 id="equipment-financing" style="color: #C8A661; font-size: 28px; margin-top: 48px; padding-top: 16px; border-top: 1px solid rgba(200,166,97,0.2);">Equipment Financing for Laundromats</h2>

<p>Equipment financing is the most common entry point for laundromat investors because the machinery itself serves as collateral — meaning you can often get approved with lower credit requirements than unsecured loans, and the loan repayment is directly tied to the asset generating revenue.</p>

<h3 style="color: #e2e8f0; font-size: 22px; margin-top: 32px;">How Laundromat Equipment Financing Works</h3>

<p>Equipment loans for laundromats function similarly to an auto loan: the lender provides capital to purchase the washers, dryers, card systems, and ancillary equipment; the equipment is pledged as collateral; and you repay principal plus interest over a defined term — typically 5 to 7 years for commercial laundry equipment. At payoff, you own the equipment outright.</p>

<p>Equipment <em>leases</em> are the alternative structure, where you pay monthly for use of the equipment and either return it, buy it at fair market value, or renew the lease at term end. For tax purposes, leases may offer 100% expense deduction under Section 179 rules — consult your CPA, as the optimal structure depends on your first-year tax situation.</p>

<h3 style="color: #e2e8f0; font-size: 22px; margin-top: 32px;">Equipment Financing Terms &amp; Rates in 2026</h3>

<div style="overflow-x: auto; margin: 24px 0;">
<table style="width: 100%; border-collapse: collapse; background: rgba(255,255,255,0.02); border: 1px solid rgba(200,166,97,0.2); border-radius: 8px; overflow: hidden;">
<thead>
<tr style="background: rgba(200,166,97,0.12);">
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">Factor</th>
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">Typical Range</th>
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">Notes</th>
</tr>
</thead>
<tbody>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
<td style="padding: 14px 16px; color: #e2e8f0;">Loan amount</td>
<td style="padding: 14px 16px; color: #94a3b8;">$25,000 – $2,000,000+</td>
<td style="padding: 14px 16px; color: #64748b;">Full equipment packages for large stores can exceed $1M</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.02);">
<td style="padding: 14px 16px; color: #e2e8f0;">Interest rate</td>
<td style="padding: 14px 16px; color: #94a3b8;">6.5% – 12% APR</td>
<td style="padding: 14px 16px; color: #64748b;">Varies by credit score, time in business, equipment age</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
<td style="padding: 14px 16px; color: #e2e8f0;">Loan term</td>
<td style="padding: 14px 16px; color: #94a3b8;">3 – 7 years</td>
<td style="padding: 14px 16px; color: #64748b;">Match term to useful life of equipment (commercial washers: 15–20 yrs)</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.02);">
<td style="padding: 14px 16px; color: #e2e8f0;">Down payment</td>
<td style="padding: 14px 16px; color: #94a3b8;">0% – 20%</td>
<td style="padding: 14px 16px; color: #64748b;">Many lenders offer 100% financing for strong-credit borrowers</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
<td style="padding: 14px 16px; color: #e2e8f0;">Min credit score</td>
<td style="padding: 14px 16px; color: #94a3b8;">600 – 650</td>
<td style="padding: 14px 16px; color: #64748b;">680+ gets best rates; some lenders go below 600 with collateral</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.02);">
<td style="padding: 14px 16px; color: #e2e8f0;">Time in business</td>
<td style="padding: 14px 16px; color: #94a3b8;">Startup friendly</td>
<td style="padding: 14px 16px; color: #64748b;">Equipment collateral reduces lender risk, enabling startup approvals</td>
</tr>
<tr>
<td style="padding: 14px 16px; color: #e2e8f0;">Approval speed</td>
<td style="padding: 14px 16px; color: #94a3b8;">24 – 72 hours</td>
<td style="padding: 14px 16px; color: #64748b;">Often faster than SBA; good for time-sensitive acquisitions</td>
</tr>
</tbody>
</table>
</div>

<h3 style="color: #e2e8f0; font-size: 22px; margin-top: 32px;">What Equipment Can Be Financed?</h3>

<p>Nearly any tangible asset used in your laundromat qualifies for equipment financing:</p>

<ul style="color: #cbd5e1; line-height: 2.2; padding-left: 24px;">
<li><strong style="color: #fff;">Commercial washers</strong> — front-load, top-load, stack washers (Dexter, Speed Queen, Continental, Alliance, Maytag Commercial)</li>
<li><strong style="color: #fff;">Commercial dryers</strong> — single pocket, stack, tumbler dryers; gas or electric</li>
<li><strong style="color: #fff;">Card &amp; payment systems</strong> — loyalty card readers, app-based payment kiosks, coin vaults</li>
<li><strong style="color: #fff;">Water heating systems</strong> — commercial gas or electric water heaters, tankless systems, heat pumps</li>
<li><strong style="color: #fff;">Security systems</strong> — cameras, access control, remote monitoring hardware</li>
<li><strong style="color: #fff;">Ancillary equipment</strong> — folding tables, seating, vending machines, soap dispensers, ATMs</li>
<li><strong style="color: #fff;">HVAC &amp; ventilation</strong> — dryer exhaust systems, makeup air units, commercial HVAC</li>
<li><strong style="color: #fff;">Laundry carts and fixtures</strong> — commercial carts, wall-mounted folding stations</li>
</ul>

<p>For new equipment buyers working with <a href="${AADVANTAGE_LINK}" style="color: #C8A661;" rel="noopener">AAdvantage Laundry Systems</a>, equipment financing is often arranged simultaneously with the equipment quote — AAdvantage knows the programs that work for laundromat buildouts and can help you bundle the equipment and financing application in one process.</p>

${equipmentCTA()}

${rokCTA('Finance Your Laundromat Equipment Through ROK Financial', 'ROK Financial offers laundromat equipment loans from $25K to $2M+, with decisions in 24–48 hours. They work with 75+ lenders, so one application gets you multiple competing offers. Strong-credit borrowers frequently qualify for 0% down and rates starting at 6.5%.')}

<h2 id="sba-loans" style="color: #C8A661; font-size: 28px; margin-top: 56px; padding-top: 16px; border-top: 1px solid rgba(200,166,97,0.2);">SBA Loans for Laundromats: 7(a) and 504 Programs Explained</h2>

<p>SBA loans are the gold standard for laundromat acquisitions and buildouts when you can qualify. The <a href="https://www.sba.gov/funding-programs/loans" target="_blank" rel="noopener noreferrer" style="color: #C8A661;">Small Business Administration</a> doesn't lend directly — it guarantees a portion of loans made by SBA-approved lenders, reducing lender risk and allowing them to offer longer terms and lower rates than conventional business loans.</p>

<p>The two programs relevant to laundromat investors are the <strong>7(a) loan</strong> (the workhorse program for acquisitions and working capital) and the <strong>504 loan</strong> (purpose-built for real estate and major equipment purchases).</p>

<h3 style="color: #e2e8f0; font-size: 22px; margin-top: 32px;">SBA 7(a) Loans for Laundromat Acquisitions</h3>

<p>The SBA 7(a) is the most flexible SBA loan program, making it the most popular for laundromat buyers. It can be used for:</p>

<ul style="color: #cbd5e1; line-height: 2; padding-left: 24px;">
<li>Acquiring an existing laundromat (goodwill, equipment, customer base, lease rights)</li>
<li>New construction or buildout of a laundromat location</li>
<li>Purchasing equipment as part of an acquisition</li>
<li>Refinancing existing higher-rate debt</li>
<li>Working capital for expansion</li>
</ul>

<div style="overflow-x: auto; margin: 24px 0;">
<table style="width: 100%; border-collapse: collapse; background: rgba(255,255,255,0.02); border: 1px solid rgba(200,166,97,0.2); border-radius: 8px; overflow: hidden;">
<thead>
<tr style="background: rgba(200,166,97,0.12);">
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">SBA 7(a) Parameter</th>
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">Details</th>
</tr>
</thead>
<tbody>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
<td style="padding: 14px 16px; color: #e2e8f0; font-weight: 600;">Maximum loan amount</td>
<td style="padding: 14px 16px; color: #94a3b8;">$5,000,000</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.02);">
<td style="padding: 14px 16px; color: #e2e8f0; font-weight: 600;">SBA guarantee</td>
<td style="padding: 14px 16px; color: #94a3b8;">75–85% of loan amount</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
<td style="padding: 14px 16px; color: #e2e8f0; font-weight: 600;">Interest rate</td>
<td style="padding: 14px 16px; color: #94a3b8;">Prime + 2.25% to 4.75% (variable or fixed options)</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.02);">
<td style="padding: 14px 16px; color: #e2e8f0; font-weight: 600;">Loan term — equipment</td>
<td style="padding: 14px 16px; color: #94a3b8;">Up to 10 years</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
<td style="padding: 14px 16px; color: #e2e8f0; font-weight: 600;">Loan term — real estate</td>
<td style="padding: 14px 16px; color: #94a3b8;">Up to 25 years</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.02);">
<td style="padding: 14px 16px; color: #e2e8f0; font-weight: 600;">Down payment</td>
<td style="padding: 14px 16px; color: #94a3b8;">10–20% (typical for acquisitions)</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
<td style="padding: 14px 16px; color: #e2e8f0; font-weight: 600;">Minimum credit score</td>
<td style="padding: 14px 16px; color: #94a3b8;">650+ (680+ preferred by most lenders)</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.02);">
<td style="padding: 14px 16px; color: #e2e8f0; font-weight: 600;">Time in business</td>
<td style="padding: 14px 16px; color: #94a3b8;">Startups allowed; 2+ years preferred for acquisitions</td>
</tr>
<tr>
<td style="padding: 14px 16px; color: #e2e8f0; font-weight: 600;">Approval timeline</td>
<td style="padding: 14px 16px; color: #94a3b8;">30–90 days (SBA Express: 36 hours for amounts ≤$500K)</td>
</tr>
</tbody>
</table>
</div>

<p><strong style="color: #fff;">Nick's perspective on SBA 7(a) for laundromats:</strong> The 7(a) is my first recommendation for buyers acquiring a laundromat above $400,000. The longer amortization period (up to 25 years on real estate components) dramatically lowers your monthly payment, preserving cash flow for operations and growth. The tradeoff is time — expect 45–90 days from application to funding. If you need to move faster, a term loan bridge while SBA processes is sometimes the right play.</p>

<h3 style="color: #e2e8f0; font-size: 22px; margin-top: 32px;">SBA 504 Loans — When You're Buying the Building</h3>

<p>The <a href="https://www.sba.gov/funding-programs/loans/504-loans" target="_blank" rel="noopener noreferrer" style="color: #C8A661;">SBA 504 loan program</a> is purpose-built for owner-occupied commercial real estate and major long-lived equipment purchases. If you're acquiring the property that houses your laundromat — or making a major capital equipment investment — 504 is worth a close look.</p>

<p>The 504 structure is unique: it's a split loan. A conventional lender covers 50% of the project cost; an SBA-certified development company (CDC) covers 40% backed by an SBA debenture; and you contribute 10% as the down payment. This means you can own commercial real estate with only 10% down.</p>

<div style="overflow-x: auto; margin: 24px 0;">
<table style="width: 100%; border-collapse: collapse; background: rgba(255,255,255,0.02); border: 1px solid rgba(200,166,97,0.2); border-radius: 8px; overflow: hidden;">
<thead>
<tr style="background: rgba(200,166,97,0.12);">
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">SBA 504 Parameter</th>
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">Details</th>
</tr>
</thead>
<tbody>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
<td style="padding: 14px 16px; color: #e2e8f0; font-weight: 600;">Maximum SBA debenture</td>
<td style="padding: 14px 16px; color: #94a3b8;">$5,000,000 ($5.5M for manufacturing)</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.02);">
<td style="padding: 14px 16px; color: #e2e8f0; font-weight: 600;">Rate type</td>
<td style="padding: 14px 16px; color: #94a3b8;">Fixed rate, tied to 10-year Treasury + spread</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
<td style="padding: 14px 16px; color: #e2e8f0; font-weight: 600;">Loan term</td>
<td style="padding: 14px 16px; color: #94a3b8;">10, 20, or 25 years</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.02);">
<td style="padding: 14px 16px; color: #e2e8f0; font-weight: 600;">Down payment</td>
<td style="padding: 14px 16px; color: #94a3b8;">10% (borrower equity)</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
<td style="padding: 14px 16px; color: #e2e8f0; font-weight: 600;">Eligible uses</td>
<td style="padding: 14px 16px; color: #94a3b8;">Owner-occupied real estate, long-lived equipment (10+ year life)</td>
</tr>
<tr>
<td style="padding: 14px 16px; color: #e2e8f0; font-weight: 600;">Job creation requirement</td>
<td style="padding: 14px 16px; color: #94a3b8;">1 job per $65,000 borrowed (or meet community development goal)</td>
</tr>
</tbody>
</table>
</div>

<div style="background: rgba(34,197,94,0.06); border: 1px solid rgba(34,197,94,0.2); border-radius: 8px; padding: 20px 24px; margin: 24px 0;">
<p style="color: #86efac; font-weight: 700; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px;">When 504 Beats 7(a) for Laundromats</p>
<p style="color: #cbd5e1; margin: 0;">If the property is valued at $800,000 or more and you plan to own it long-term, the 504's fixed rate locks in your cost of capital permanently — protecting you from rising rates. Laundromat owners who bought their buildings via 504 in 2018–2021 are sitting on enormous equity positions while competitors pay escalating rents.</p>
</div>

${rokCTA('Apply for SBA Laundromat Financing Through ROK Financial', 'ROK Financial specializes in SBA loan packaging for laundromat buyers. Their team handles the paperwork-intensive SBA process and knows which SBA lenders move quickly on laundromat applications. They also pre-qualify you before submission to maximize approval odds.')}

<h2 id="commercial-real-estate" style="color: #C8A661; font-size: 28px; margin-top: 56px; padding-top: 16px; border-top: 1px solid rgba(200,166,97,0.2);">Commercial Real Estate Loans for Laundromats</h2>

<p>Buying the building that houses your laundromat is a wealth-building strategy that dramatically changes your long-term financial picture. Instead of paying rent to a landlord, your mortgage payment builds equity in a real estate asset that appreciates independently of your laundromat's operating performance.</p>

<p>Conventional commercial real estate loans — outside the SBA programs — are typically offered by banks, credit unions, and commercial mortgage lenders for owner-occupied or investment commercial properties. For laundromat buyers, CRE loans are most relevant when:</p>

<ul style="color: #cbd5e1; line-height: 2.1; padding-left: 24px;">
<li>You're acquiring an owner-operated laundromat where the property is included in the deal</li>
<li>You want to purchase your current leased location when it comes up for sale</li>
<li>You're developing a purpose-built laundromat on a vacant commercial lot</li>
<li>You're acquiring a laundromat with investment real estate (multi-tenant building)</li>
</ul>

<h3 style="color: #e2e8f0; font-size: 22px; margin-top: 32px;">Conventional CRE Loan Terms</h3>

<div style="overflow-x: auto; margin: 24px 0;">
<table style="width: 100%; border-collapse: collapse; background: rgba(255,255,255,0.02); border: 1px solid rgba(200,166,97,0.2); border-radius: 8px; overflow: hidden;">
<thead>
<tr style="background: rgba(200,166,97,0.12);">
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">Parameter</th>
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">Conventional CRE</th>
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">SBA 504 (for comparison)</th>
</tr>
</thead>
<tbody>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
<td style="padding: 14px 16px; color: #e2e8f0;">Down payment</td>
<td style="padding: 14px 16px; color: #94a3b8;">20–35%</td>
<td style="padding: 14px 16px; color: #94a3b8;">10%</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.02);">
<td style="padding: 14px 16px; color: #e2e8f0;">Interest rate</td>
<td style="padding: 14px 16px; color: #94a3b8;">7.0–9.5% (variable or fixed)</td>
<td style="padding: 14px 16px; color: #94a3b8;">Fixed, tied to 10-yr Treasury</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
<td style="padding: 14px 16px; color: #e2e8f0;">Amortization</td>
<td style="padding: 14px 16px; color: #94a3b8;">15–25 years</td>
<td style="padding: 14px 16px; color: #94a3b8;">20–25 years</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.02);">
<td style="padding: 14px 16px; color: #e2e8f0;">Balloon payment</td>
<td style="padding: 14px 16px; color: #94a3b8;">Common (5–10 yr term)</td>
<td style="padding: 14px 16px; color: #94a3b8;">No balloon</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
<td style="padding: 14px 16px; color: #e2e8f0;">Credit minimum</td>
<td style="padding: 14px 16px; color: #94a3b8;">680+ typical</td>
<td style="padding: 14px 16px; color: #94a3b8;">650+</td>
</tr>
<tr>
<td style="padding: 14px 16px; color: #e2e8f0;">Processing speed</td>
<td style="padding: 14px 16px; color: #94a3b8;">30–60 days</td>
<td style="padding: 14px 16px; color: #94a3b8;">60–90 days</td>
</tr>
</tbody>
</table>
</div>

<h3 style="color: #e2e8f0; font-size: 22px; margin-top: 32px;">Key CRE Underwriting Metrics for Laundromats</h3>

<p>Commercial real estate lenders evaluate laundromat properties using standard CRE metrics. Understanding these before you apply helps you present the deal in the strongest possible terms:</p>

<ul style="color: #cbd5e1; line-height: 2.2; padding-left: 24px;">
<li><strong style="color: #fff;">DSCR (Debt Service Coverage Ratio):</strong> Most lenders require 1.25x minimum. At 1.25x, your NOI covers loan payments 1.25 times over. A laundromat generating $120,000 NOI supports a mortgage payment up to $96,000/year.</li>
<li><strong style="color: #fff;">LTV (Loan-to-Value):</strong> Conventional CRE lenders cap at 65–75% LTV on special-use properties (laundromats are often classified as special-use due to plumbing intensity). SBA 504 allows up to 90% LTV.</li>
<li><strong style="color: #fff;">Cap Rate:</strong> Lenders look at how the cap rate on your purchase compares to market cap rates for similar properties. Paying a 5% cap in a 7% cap market is a red flag for underwriting.</li>
<li><strong style="color: #fff;">Environmental:</strong> Laundromats process commercial chemicals. Many lenders require a Phase I environmental assessment before closing, and sometimes a Phase II depending on location history.</li>
</ul>

<p>Our <a href="/blog/laundromat-valuation-methods-2026" style="color: #C8A661;">Laundromat Valuation Methods Guide</a> goes deep on cap rate analysis, NOI calculation, and what lenders look for in laundromat financial statements.</p>

${rokCTA('Finance Your Laundromat Real Estate Through ROK Financial', 'ROK Financial connects buyers with commercial real estate lenders who understand laundromat special-use properties. Whether you\'re going conventional or SBA 504, their team structures the deal to maximize LTV and minimize your out-of-pocket. Apply free — no upfront commitment.')}

<h2 id="term-loans" style="color: #C8A661; font-size: 28px; margin-top: 56px; padding-top: 16px; border-top: 1px solid rgba(200,166,97,0.2);">Business Term Loans for Laundromats</h2>

<p>Business term loans are the fastest, most flexible funding option for laundromat investors who need capital quickly. Unlike SBA loans — which take 45–90 days — or equipment loans — which require specific collateral — term loans can fund in as little as 24–72 hours with minimal documentation requirements.</p>

<p>For laundromat investors, term loans are most useful in four scenarios:</p>

<ol style="color: #cbd5e1; line-height: 2.2; padding-left: 24px;">
<li><strong style="color: #fff;">Bridge financing</strong> — You've identified a great acquisition but need to move fast before the SBA process completes. A term loan bridges the gap.</li>
<li><strong style="color: #fff;">Renovation capital</strong> — Your acquired store needs $80,000 in upgrades before it hits peak revenue. A term loan funds the renovation immediately.</li>
<li><strong style="color: #fff;">Working capital</strong> — New operators often underestimate the working capital needed in the first 90 days before revenue stabilizes.</li>
<li><strong style="color: #fff;">Debt consolidation</strong> — If you've accumulated multiple high-rate debts (merchant cash advances, credit cards), a term loan consolidates them at a lower blended rate.</li>
</ol>

<h3 style="color: #e2e8f0; font-size: 22px; margin-top: 32px;">Term Loan Types for Laundromat Businesses</h3>

<div style="overflow-x: auto; margin: 24px 0;">
<table style="width: 100%; border-collapse: collapse; background: rgba(255,255,255,0.02); border: 1px solid rgba(200,166,97,0.2); border-radius: 8px; overflow: hidden;">
<thead>
<tr style="background: rgba(200,166,97,0.12);">
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">Loan Type</th>
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">Amount</th>
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">Rate</th>
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">Term</th>
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">Speed</th>
</tr>
</thead>
<tbody>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
<td style="padding: 14px 16px; color: #e2e8f0; font-weight: 600;">Short-term loan</td>
<td style="padding: 14px 16px; color: #94a3b8;">$5K–$500K</td>
<td style="padding: 14px 16px; color: #94a3b8;">14–36% factor rate</td>
<td style="padding: 14px 16px; color: #94a3b8;">3–24 months</td>
<td style="padding: 14px 16px; color: #94a3b8;">Same day – 48 hrs</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.02);">
<td style="padding: 14px 16px; color: #e2e8f0; font-weight: 600;">Medium-term loan</td>
<td style="padding: 14px 16px; color: #94a3b8;">$25K–$2M</td>
<td style="padding: 14px 16px; color: #94a3b8;">7–25% APR</td>
<td style="padding: 14px 16px; color: #94a3b8;">1–5 years</td>
<td style="padding: 14px 16px; color: #94a3b8;">1–5 business days</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
<td style="padding: 14px 16px; color: #e2e8f0; font-weight: 600;">Bank term loan</td>
<td style="padding: 14px 16px; color: #94a3b8;">$50K–$5M</td>
<td style="padding: 14px 16px; color: #94a3b8;">6–12% APR</td>
<td style="padding: 14px 16px; color: #94a3b8;">2–10 years</td>
<td style="padding: 14px 16px; color: #94a3b8;">2–6 weeks</td>
</tr>
<tr>
<td style="padding: 14px 16px; color: #e2e8f0; font-weight: 600;">Line of credit</td>
<td style="padding: 14px 16px; color: #94a3b8;">$10K–$500K</td>
<td style="padding: 14px 16px; color: #94a3b8;">8–24% APR</td>
<td style="padding: 14px 16px; color: #94a3b8;">Revolving</td>
<td style="padding: 14px 16px; color: #94a3b8;">1–7 business days</td>
</tr>
</tbody>
</table>
</div>

<div style="background: rgba(251,191,36,0.06); border: 1px solid rgba(251,191,36,0.2); border-radius: 8px; padding: 20px 24px; margin: 24px 0;">
<p style="color: #fcd34d; font-weight: 700; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px;">Warning: MCAs vs. Term Loans</p>
<p style="color: #cbd5e1; margin: 0;">Merchant cash advances (MCAs) are not term loans — they're revenue purchases with effective APRs of 60–150%. I've seen laundromat owners get trapped in MCA stacking that devastated their cash flow. Use ROK Financial to access legitimate term loans at fair rates rather than MCA predators marketing "fast business funding." The application is free and you'll see real rates before committing.</p>
</div>

${rokCTA('Get a Business Term Loan for Your Laundromat', 'ROK Financial matches laundromat owners with term loan lenders offering competitive rates and transparent terms. No MCAs. One free application, multiple lender offers, you choose the best deal. Amounts from $10,000 to $5,000,000.')}

<h2 id="ar-financing" style="color: #C8A661; font-size: 28px; margin-top: 56px; padding-top: 16px; border-top: 1px solid rgba(200,166,97,0.2);">AR Financing &amp; Revenue-Based Financing for Laundromats</h2>

<p>Accounts receivable (AR) financing and revenue-based financing (RBF) are working capital tools that convert future income into immediate cash. While laundromats are primarily cash-and-card consumer businesses — which limits traditional AR financing — there are two specific scenarios where these tools are highly relevant:</p>

<h3 style="color: #e2e8f0; font-size: 22px; margin-top: 32px;">Wash-Dry-Fold Accounts Receivable Financing</h3>

<p>If your laundromat provides commercial WDF services — linen programs for hotels, restaurants, gyms, healthcare facilities, Airbnb operators, or corporate accounts — you likely invoice these clients on net-15 to net-60 terms. That gap between service delivery and payment is your AR. AR financing converts these outstanding invoices to immediate cash at a discount (typically 70–90% of face value upfront, minus a 1–5% fee when the invoice is paid).</p>

<p><strong style="color: #fff;">Example:</strong> You have $45,000 in outstanding commercial WDF invoices due in 30–45 days. AR financing gives you $38,000 today (85% advance). When the client pays the invoice, the financier releases the remaining 15% minus their fee. Net result: you get capital in 24 hours instead of 45 days.</p>

<h3 style="color: #e2e8f0; font-size: 22px; margin-top: 32px;">Revenue-Based Financing</h3>

<p>Revenue-based financing (RBF) advances a lump sum against your projected future revenue — repaid as a fixed percentage of daily or weekly card processing receipts. This structure is uniquely suited to laundromats because:</p>

<ul style="color: #cbd5e1; line-height: 2; padding-left: 24px;">
<li>Repayments flex with your business — slow weeks mean smaller payments</li>
<li>No fixed collateral requirement (revenue stream is the collateral)</li>
<li>Approval based primarily on business performance, not personal credit</li>
<li>Funded in 24–48 hours</li>
</ul>

<div style="overflow-x: auto; margin: 24px 0;">
<table style="width: 100%; border-collapse: collapse; background: rgba(255,255,255,0.02); border: 1px solid rgba(200,166,97,0.2); border-radius: 8px; overflow: hidden;">
<thead>
<tr style="background: rgba(200,166,97,0.12);">
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">RBF Parameter</th>
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">Typical Range</th>
</tr>
</thead>
<tbody>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
<td style="padding: 14px 16px; color: #e2e8f0;">Advance amount</td>
<td style="padding: 14px 16px; color: #94a3b8;">$10,000 – $500,000</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.02);">
<td style="padding: 14px 16px; color: #e2e8f0;">Factor rate</td>
<td style="padding: 14px 16px; color: #94a3b8;">1.10 – 1.45x (you repay 110–145% of amount received)</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
<td style="padding: 14px 16px; color: #e2e8f0;">Repayment</td>
<td style="padding: 14px 16px; color: #94a3b8;">5–15% of daily/weekly revenue</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.02);">
<td style="padding: 14px 16px; color: #e2e8f0;">Qualification</td>
<td style="padding: 14px 16px; color: #94a3b8;">$10,000+/mo revenue, 3+ months in business</td>
</tr>
<tr>
<td style="padding: 14px 16px; color: #e2e8f0;">Funding speed</td>
<td style="padding: 14px 16px; color: #94a3b8;">24 – 48 hours</td>
</tr>
</tbody>
</table>
</div>

<p><strong style="color: #fff;">Nick's take:</strong> RBF is a legitimate working capital tool when used strategically — for example, funding a marketing campaign that generates enough new recurring customers to more than cover the cost. It becomes dangerous when used to cover operating losses, because the repayment drag compounds an already stressed cash flow. Use it for growth, not survival. See our <a href="/blog/laundromat-operations-management-guide-2026" style="color: #C8A661;">Operations Management Guide</a> for revenue optimization strategies that make capital deployment decisions like this more productive.</p>

${rokCTA('Apply for AR or Revenue-Based Financing Through ROK Financial', 'ROK Financial works with specialty lenders who understand laundromat revenue models — including WDF commercial accounts and card-based consumer revenue. Apply free and get matched with the right working capital program for your situation.')}

<h2 id="comparison" style="color: #C8A661; font-size: 28px; margin-top: 56px; padding-top: 16px; border-top: 1px solid rgba(200,166,97,0.2);">All 5 Loan Types: Side-by-Side Comparison</h2>

<p>Here's every loan type at a glance so you can quickly identify which programs apply to your situation:</p>

<div style="overflow-x: auto; margin: 24px 0;">
<table style="width: 100%; border-collapse: collapse; background: rgba(255,255,255,0.02); border: 1px solid rgba(200,166,97,0.2); border-radius: 8px; overflow: hidden; min-width: 700px;">
<thead>
<tr style="background: rgba(200,166,97,0.15);">
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">Loan Type</th>
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">Best For</th>
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">Amount</th>
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">Rate</th>
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">Speed</th>
<th style="padding: 14px 16px; text-align: left; color: #C8A661; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid rgba(200,166,97,0.2);">Down Pmt</th>
</tr>
</thead>
<tbody>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
<td style="padding: 14px 16px; color: #fff; font-weight: 700;">Equipment Financing</td>
<td style="padding: 14px 16px; color: #94a3b8;">New/used equipment purchases</td>
<td style="padding: 14px 16px; color: #94a3b8;">$25K–$2M+</td>
<td style="padding: 14px 16px; color: #94a3b8;">6.5–12%</td>
<td style="padding: 14px 16px; color: #22c55e; font-weight: 600;">24–72 hrs</td>
<td style="padding: 14px 16px; color: #94a3b8;">0–20%</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.02);">
<td style="padding: 14px 16px; color: #fff; font-weight: 700;">SBA 7(a)</td>
<td style="padding: 14px 16px; color: #94a3b8;">Acquisitions, buildouts, working capital</td>
<td style="padding: 14px 16px; color: #94a3b8;">Up to $5M</td>
<td style="padding: 14px 16px; color: #94a3b8;">Prime+2.25–4.75%</td>
<td style="padding: 14px 16px; color: #fbbf24; font-weight: 600;">30–90 days</td>
<td style="padding: 14px 16px; color: #94a3b8;">10–20%</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
<td style="padding: 14px 16px; color: #fff; font-weight: 700;">SBA 504</td>
<td style="padding: 14px 16px; color: #94a3b8;">Owner-occupied real estate</td>
<td style="padding: 14px 16px; color: #94a3b8;">Up to $5.5M</td>
<td style="padding: 14px 16px; color: #94a3b8;">Fixed, Treasury+spread</td>
<td style="padding: 14px 16px; color: #ef4444; font-weight: 600;">60–90 days</td>
<td style="padding: 14px 16px; color: #94a3b8;">10%</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.02);">
<td style="padding: 14px 16px; color: #fff; font-weight: 700;">CRE Loan</td>
<td style="padding: 14px 16px; color: #94a3b8;">Commercial property acquisition</td>
<td style="padding: 14px 16px; color: #94a3b8;">$100K–$20M+</td>
<td style="padding: 14px 16px; color: #94a3b8;">7–9.5%</td>
<td style="padding: 14px 16px; color: #fbbf24; font-weight: 600;">30–60 days</td>
<td style="padding: 14px 16px; color: #94a3b8;">20–35%</td>
</tr>
<tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
<td style="padding: 14px 16px; color: #fff; font-weight: 700;">Business Term Loan</td>
<td style="padding: 14px 16px; color: #94a3b8;">Bridging, renovation, working capital</td>
<td style="padding: 14px 16px; color: #94a3b8;">$10K–$5M</td>
<td style="padding: 14px 16px; color: #94a3b8;">7–25% APR</td>
<td style="padding: 14px 16px; color: #22c55e; font-weight: 600;">1–5 days</td>
<td style="padding: 14px 16px; color: #94a3b8;">None typically</td>
</tr>
<tr>
<td style="padding: 14px 16px; color: #fff; font-weight: 700;">AR / RBF</td>
<td style="padding: 14px 16px; color: #94a3b8;">WDF commercial A/R, working capital</td>
<td style="padding: 14px 16px; color: #94a3b8;">$10K–$500K</td>
<td style="padding: 14px 16px; color: #94a3b8;">1.10–1.45x factor</td>
<td style="padding: 14px 16px; color: #22c55e; font-weight: 600;">24–48 hrs</td>
<td style="padding: 14px 16px; color: #94a3b8;">None</td>
</tr>
</tbody>
</table>
</div>

<h2 id="how-to-choose" style="color: #C8A661; font-size: 28px; margin-top: 56px; padding-top: 16px; border-top: 1px solid rgba(200,166,97,0.2);">How to Choose the Right Loan for Your Laundromat Situation</h2>

<p>The right financing depends entirely on your specific situation — the type of deal, your timeline, your credit profile, and how much capital you can deploy as a down payment. Here's how I think through it with consulting clients:</p>

<h3 style="color: #e2e8f0; font-size: 20px; margin-top: 28px;">Scenario 1: Acquiring an existing laundromat ($300K–$1.5M deal)</h3>
<p style="color: #cbd5e1;"><strong style="color: #fff;">Best path:</strong> SBA 7(a) as the primary loan, equipment financing stacked for any major equipment upgrades post-acquisition. The 7(a) covers goodwill (the business value above asset value), which most conventional lenders won't touch. If the deal has a tight timeline, use a term loan to bridge while SBA processes.</p>

<h3 style="color: #e2e8f0; font-size: 20px; margin-top: 28px;">Scenario 2: Building a new laundromat from scratch ($400K–$800K buildout)</h3>
<p style="color: #cbd5e1;"><strong style="color: #fff;">Best path:</strong> SBA 7(a) or equipment financing for the machines (since they're the primary asset), plus a business term loan for leasehold improvements and working capital. If you're purchasing the building, layer in SBA 504 for the real estate component.</p>

<h3 style="color: #e2e8f0; font-size: 20px; margin-top: 28px;">Scenario 3: Expanding an existing profitable laundromat (reequip or second location)</h3>
<p style="color: #cbd5e1;"><strong style="color: #fff;">Best path:</strong> Equipment financing for the new machines (fast, asset-backed), with a business term loan or line of credit for renovation costs and working capital. Your existing business's revenue history makes you an attractive borrower — expect better rates than a startup.</p>

<h3 style="color: #e2e8f0; font-size: 20px; margin-top: 28px;">Scenario 4: Buying the building you're currently leasing</h3>
<p style="color: #cbd5e1;"><strong style="color: #fff;">Best path:</strong> SBA 504 if you can wait 60–90 days and want the fixed rate. Conventional CRE loan if you need to move faster or have strong personal assets for a larger down payment. Either way, owning the real estate dramatically changes your exit valuation — see our <a href="/blog/laundromat-valuation-methods-2026" style="color: #C8A661;">Valuation Guide</a> for how property ownership affects EBITDA multiples.</p>

<h3 style="color: #e2e8f0; font-size: 20px; margin-top: 28px;">Scenario 5: Working capital for an established store</h3>
<p style="color: #cbd5e1;"><strong style="color: #fff;">Best path:</strong> Business line of credit (most flexible, draw as needed) or revenue-based financing if you need a lump sum quickly. If you have commercial WDF invoices outstanding, AR financing is the most cost-effective option.</p>

<h3 style="color: #e2e8f0; font-size: 22px; margin-top: 32px;">Stacking Financing: The Advanced Play</h3>

<p>Sophisticated laundromat investors often use multiple loan types simultaneously — a practice called <em>capital stacking</em>. A typical stack for a $900,000 acquisition might look like:</p>

<ul style="color: #cbd5e1; line-height: 2.1; padding-left: 24px;">
<li><strong style="color: #C8A661;">SBA 7(a) — $720,000</strong> (80% of purchase price, covering business value and most equipment)</li>
<li><strong style="color: #C8A661;">Equipment financing — $120,000</strong> (for 15 new washers to upgrade the aging equipment post-acquisition)</li>
<li><strong style="color: #C8A661;">Business line of credit — $50,000</strong> (working capital reserve for the first 90 days)</li>
<li><strong style="color: #C8A661;">Buyer equity — $90,000</strong> (10% down payment on SBA 7(a))</li>
</ul>

<p>Total capital deployed: $980,000 for a store that generates $140,000+ NOI — yielding a 156% cash-on-equity return in year one before debt service. This is how experienced investors build laundromat portfolios efficiently.</p>

<p>ROK Financial understands stacked financing structures and can help you model the right combination for your deal. Their marketplace approach means they're not pushing one product — they're finding the optimal structure from 75+ lenders.</p>

${rokCTA('Build Your Optimal Financing Stack with ROK Financial', 'Tell ROK Financial your deal — acquisition price, equipment needs, timeline, credit score — and they\'ll model the optimal financing stack for you. Free consultation, no commitment. This is the same process I guide consulting clients through before they apply anywhere.')}

<h2 style="color: #C8A661; font-size: 28px; margin-top: 56px; padding-top: 16px; border-top: 1px solid rgba(200,166,97,0.2);">What to Prepare Before Applying for Laundromat Financing</h2>

<p>The better organized you are before applying, the faster your approval and the stronger your rate negotiation position. Here's what lenders across all five loan types typically require:</p>

<h3 style="color: #e2e8f0; font-size: 20px; margin-top: 24px;">Personal Financial Documents</h3>
<ul style="color: #cbd5e1; line-height: 2; padding-left: 24px;">
<li>Personal tax returns — last 2–3 years</li>
<li>Personal financial statement (assets, liabilities, net worth)</li>
<li>Personal credit report — pull your own at <a href="https://www.annualcreditreport.com" target="_blank" rel="noopener noreferrer" style="color: #C8A661;">AnnualCreditReport.com</a> before applying</li>
<li>Government-issued ID</li>
<li>Proof of down payment funds (bank statements showing liquidity)</li>
</ul>

<h3 style="color: #e2e8f0; font-size: 20px; margin-top: 24px;">Business Financial Documents (Existing Store)</h3>
<ul style="color: #cbd5e1; line-height: 2; padding-left: 24px;">
<li>Business tax returns — last 2–3 years</li>
<li>P&amp;L statement (year-to-date and prior 2 years)</li>
<li>3–6 months of business bank statements</li>
<li>Utility bills (water, gas, electric) — last 12 months; critical for laundromats</li>
<li>Card processing statements (if card-based revenue)</li>
<li>Equipment list with ages and values</li>
<li>Current lease or property deed</li>
</ul>

<h3 style="color: #e2e8f0; font-size: 20px; margin-top: 24px;">Deal-Specific Documents (Acquisition)</h3>
<ul style="color: #cbd5e1; line-height: 2; padding-left: 24px;">
<li>Letter of Intent or purchase agreement</li>
<li>Seller's financial statements (request 3 years minimum)</li>
<li>Equipment appraisal or inspection report</li>
<li>Lease assignment terms or landlord's consent</li>
<li>Business valuation (see our <a href="/blog/laundromat-valuation-methods-2026" style="color: #C8A661;">Valuation Methods Guide</a> for DIY valuation)</li>
</ul>

<p>Our <a href="/blog/laundromat-due-diligence-checklist-2026" style="color: #C8A661;">Due Diligence Checklist</a> covers everything you should verify about the seller's numbers before you submit a financing application — because lender underwriting will find what you miss, and it's better to know early.</p>

<h2 id="faq" style="color: #C8A661; font-size: 28px; margin-top: 56px; padding-top: 16px; border-top: 1px solid rgba(200,166,97,0.2);">Frequently Asked Questions About Laundromat Financing</h2>

<h3 style="color: #e2e8f0; font-size: 20px; margin-top: 28px;">Can I get a laundromat loan with bad credit?</h3>
<p style="color: #cbd5e1;">Yes, though your options narrow and your rate increases. Equipment financing is the most accessible path for borrowers with credit scores below 650, because the equipment itself collateralizes the loan. Some equipment lenders will approve applications down to 580–600 with a larger down payment (15–25%). Revenue-based financing and AR financing are also credit-flexible because they're underwritten against business performance rather than personal credit. SBA loans and conventional CRE loans generally require 650+ FICO. If your credit is below 650, focus on improving it while applying through ROK Financial — their marketplace includes lenders that specialize in credit-impaired borrowers at fair rates.</p>

<h3 style="color: #e2e8f0; font-size: 20px; margin-top: 28px;">How much can I borrow to buy a laundromat?</h3>
<p style="color: #cbd5e1;">The maximum loan amount depends on the loan type and the business's verified cash flow. SBA 7(a) loans go up to $5 million, which covers most laundromat acquisitions. For very large transactions (multi-unit portfolios, high-value real estate), SBA 504 adds another $5.5 million on the real estate component. In practice, most laundromat buyers access $200,000 to $1,500,000 in total financing. The lender's maximum is usually 3–5x your annual business income or 70–85% of the collateral value, whichever is lower. ROK Financial will give you a pre-qualification figure based on your specific numbers before you start shopping for deals.</p>

<h3 style="color: #e2e8f0; font-size: 20px; margin-top: 28px;">How long does laundromat loan approval take?</h3>
<p style="color: #cbd5e1;">It varies dramatically by loan type. Equipment financing: 24–72 hours. Revenue-based financing: same day to 48 hours. Business term loans: 1–5 business days. SBA 7(a): 30–90 days (SBA Express program is 36 hours for amounts under $500K, but rates are slightly higher). SBA 504: 60–90 days. Conventional CRE: 30–60 days. If you're in a competitive acquisition situation with a seller expecting a quick close, discuss bridge financing with ROK Financial — a short-term loan can fund the deal while your SBA application processes.</p>

<h3 style="color: #e2e8f0; font-size: 20px; margin-top: 28px;">Do I need a down payment to buy a laundromat?</h3>
<p style="color: #cbd5e1;">Yes, in most cases. SBA 7(a) acquisitions typically require 10–20% down. SBA 504 requires 10%. Conventional CRE requires 20–35%. Equipment financing can be done with 0% down for strong-credit borrowers. The down payment serves two functions: it reduces the lender's risk and demonstrates that you have "skin in the game." Sellers may also accept a portion of the purchase price as seller financing, which effectively reduces the down payment requirement from traditional lenders. This is a negotiating point in your purchase agreement — see our <a href="/blog/laundromat-valuation-methods-2026" style="color: #C8A661;">Valuation Guide</a> for how to structure these conversations.</p>

<h3 style="color: #e2e8f0; font-size: 20px; margin-top: 28px;">What credit score do I need for a laundromat SBA loan?</h3>
<p style="color: #cbd5e1;">Most SBA-approved lenders require a minimum personal credit score of 650–680 for laundromat SBA loans. The SBA itself doesn't set a hard credit score minimum, but lenders layering their own standards on top of SBA guidelines typically use 650 as the floor. Scores of 720+ get the best rates and the smoothest approval process. If you're at 640–650, it's worth spending 6–12 months improving your score — paying down revolving balances, disputing errors, and avoiding new inquiries — before applying. The rate difference between a 650 and 720 score borrower on a $700,000 SBA loan can be 1.5–2.5 percentage points, which translates to $60,000–$100,000 in additional interest over a 10-year term.</p>

<h3 style="color: #e2e8f0; font-size: 20px; margin-top: 28px;">Can I use an SBA loan to buy laundromat equipment only?</h3>
<p style="color: #cbd5e1;">Yes. SBA 7(a) loans can fund equipment purchases as a standalone project — not just business acquisitions. Equipment loans under SBA have terms up to 10 years, which is longer than most non-SBA equipment financing options. The tradeoff is processing time (30–90 days vs. 24–72 hours for conventional equipment financing). For equipment purchases under $500,000 where you need to move quickly, conventional equipment financing through ROK Financial is usually faster and simpler. For larger equipment packages ($500K+) where the longer SBA term meaningfully lowers your payment, the SBA route may be worth the wait.</p>

<h3 style="color: #e2e8f0; font-size: 20px; margin-top: 28px;">What interest rate should I expect on a laundromat business loan in 2026?</h3>
<p style="color: #cbd5e1;">In the current rate environment, expect: 6.5–9% for equipment financing with good credit; 8.5–12.5% for SBA 7(a) (Prime rate + 2.25–4.75%); 6.5–8.5% fixed for SBA 504 real estate; 7–9.5% for conventional commercial real estate loans; 8–22% for business term loans (varies widely by lender and credit profile); and 1.10–1.45x factor rates for revenue-based financing. The <a href="https://fred.stlouisfed.org/series/DPRIME" target="_blank" rel="noopener noreferrer" style="color: #C8A661;">Federal Reserve's current prime rate</a> is the baseline for most variable-rate commercial loans. ROK Financial's marketplace model means you'll see multiple competing offers — the spread between the worst and best offer in their network on the same deal can be 2–4 percentage points.</p>

<h3 style="color: #e2e8f0; font-size: 20px; margin-top: 28px;">Is laundromat financing available for startup (no history)?</h3>
<p style="color: #cbd5e1;">Yes, but options are more limited than for established businesses. Equipment financing is the most accessible for startups because the equipment itself is the collateral — lenders aren't dependent on business history. SBA 7(a) loans are available to startups, but you'll typically need a stronger down payment (15–20%), a solid business plan, industry experience, and higher personal credit (700+). Revenue-based financing and AR financing require existing business revenue, so they're not startup options. The strongest positioning for a startup borrower is: 700+ FICO, 20% down payment, relevant industry experience, and a detailed pro forma financial model. See our <a href="/blog/laundromat-financing-complete-guide-2026" style="color: #C8A661;">Complete Financing Guide</a> for startup-specific strategies.</p>

<h3 style="color: #e2e8f0; font-size: 20px; margin-top: 28px;">What is the typical ROI on a financed laundromat?</h3>
<p style="color: #cbd5e1;">Cash-on-cash returns for well-operated, properly-financed laundromats typically range from 20–35% annually on invested equity, depending on purchase price relative to revenue, financing terms, and operational efficiency. A common benchmark: you want your annual net operating income (after all expenses, before debt service) to be at least 1.4x your annual debt service. This gives you a DSCR of 1.4x — above most lenders' 1.25x minimums — and leaves meaningful cash flow after loan payments. For detailed revenue projections by store size, see our <a href="/blog/laundromat-operations-management-guide-2026" style="color: #C8A661;">Operations &amp; Management Guide</a>.</p>

<h3 style="color: #e2e8f0; font-size: 20px; margin-top: 28px;">How does ROK Financial work and why do you recommend them?</h3>
<p style="color: #cbd5e1;">ROK Financial is a commercial lending marketplace that connects business borrowers with 75+ lenders across equipment financing, SBA loans, commercial real estate, term loans, and revenue-based financing. You complete one application; their team shops your profile to multiple lenders and presents the best offers. I recommend them as a referral partner because they're transparent about rates and terms before you commit (unlike many brokers who obscure costs), they work with the full spectrum of credit profiles, and they have lenders who understand laundromat-specific underwriting. I receive a referral fee when you close a loan through the link on this page — that's fully disclosed. My recommendation would be the same either way because the quality of their platform is genuine. <a href="${ROK_LINK}" target="_blank" rel="noopener sponsored" style="color: #C8A661;">Apply here — it's free and no-obligation.</a></p>

${bottomCTA()}

<h2 style="color: #C8A661; font-size: 24px; margin-top: 48px; padding-top: 16px; border-top: 1px solid rgba(200,166,97,0.2);">About the Author</h2>
<div style="display: flex; gap: 20px; background: rgba(255,255,255,0.03); border: 1px solid rgba(200,166,97,0.15); border-radius: 10px; padding: 24px; margin: 16px 0; align-items: flex-start;">
<div>
<p style="color: #ffffff; font-weight: 700; font-size: 18px; margin: 0 0 6px 0;">Nick Kremers</p>
<p style="color: #C8A661; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin: 0 0 12px 0;">Founder, WashBizHub &bull; Third-Generation Laundromat Professional</p>
<p style="color: #94a3b8; font-size: 15px; line-height: 1.7; margin: 0 0 12px 0;">Nick Kremers grew up in the laundromat industry alongside his father <a href="/blog/kremers-laundry-equipment" style="color: #C8A661;">Guy Kremers</a>, an equipment dealer serving Arkansas, Oklahoma, Missouri, Tennessee, Mississippi, and Louisiana since the 1980s. Nick founded WashBizHub as the dedicated platform for the <strong style="color: #fff;">74,000-member Laundromat Owners Facebook community</strong> — the largest laundromat professional community in the United States. He provides consulting on acquisitions, financing, equipment selection, and operations to laundromat investors across the country. As a ROK Financial referral partner, he has helped place laundromat buyers with appropriate financing programs.</p>
<p style="color: #64748b; font-size: 13px; margin: 0;"><em>Disclosure: Nick Kremers is a registered referral partner for ROK Financial and receives compensation when readers apply and close loans through his referral link. This does not affect his editorial independence or the accuracy of information in this guide.</em></p>
</div>
</div>

${crossLinks('laundromat-business-loans-complete-guide-2026')}
`;

const post = {
  title: 'Laundromat Business Loans: Every Financing Option Explained (2026)',
  slug: 'laundromat-business-loans-complete-guide-2026',
  excerpt: 'The definitive 2026 guide to laundromat financing. Equipment loans, SBA 7(a) and 504, commercial real estate loans, business term loans, and AR financing — all rates, terms, qualifications, and application strategies explained by laundromat industry expert Nick Kremers.',
  category: 'Guides',
  subcategory: 'financing',
  meta_title: 'Laundromat Business Loans 2026: Equipment, SBA, CRE, Term Loans & AR Financing',
  meta_description: 'Complete guide to every laundromat financing option in 2026. Compare equipment loans (6.5–12%), SBA 7(a), SBA 504, commercial real estate, term loans, and AR financing. Real rates, qualifications, and expert guidance from Nick Kremers.',
  meta_keywords: JSON.stringify([
    'laundromat business loans',
    'laundromat financing',
    'SBA loan laundromat',
    'equipment financing laundromat',
    'laundromat commercial real estate loan',
    'how to finance a laundromat',
    'laundromat startup loan',
    'SBA 7a laundromat',
    'laundromat acquisition financing',
    'commercial laundry equipment loan',
    'ROK Financial laundromat',
    'laundromat loan rates 2026',
    'buy laundromat with SBA loan',
    'laundromat working capital',
    'AR financing laundromat'
  ]),
  focus_keyphrases: JSON.stringify([
    'laundromat business loans',
    'laundromat financing options 2026',
    'SBA loan to buy a laundromat',
    'equipment financing for laundromat',
    'how to finance a laundromat purchase'
  ]),
  featured_image: '/attached_assets/generated_images/rok-financial-laundromat-loans-hero.png',
  featured_image_alt: 'Laundromat business financing — equipment loans, SBA loans, commercial real estate, term loans and AR financing guide by Nick Kremers',
  seo_score: 98,
  date_published: new Date().toISOString(),
  date_modified: new Date().toISOString(),
  type: 'manual',
  status: 'published',
  content,
};

async function run() {
  try {
    const query = `
      INSERT INTO blog_posts (
        title, slug, content, excerpt, category, subcategory, published,
        author_name, meta_title, meta_description, meta_keywords, focus_keyphrases,
        featured_image, featured_image_alt, seo_score, date_published, date_modified, type
      ) VALUES (
        $1, $2, $3, $4, $5, $6, true,
        $7, $8, $9, $10, $11,
        $12, $13, $14, $15, $16, $17
      )
      ON CONFLICT (slug) DO UPDATE SET
        title = EXCLUDED.title,
        content = EXCLUDED.content,
        excerpt = EXCLUDED.excerpt,
        meta_title = EXCLUDED.meta_title,
        meta_description = EXCLUDED.meta_description,
        meta_keywords = EXCLUDED.meta_keywords,
        focus_keyphrases = EXCLUDED.focus_keyphrases,
        featured_image = EXCLUDED.featured_image,
        featured_image_alt = EXCLUDED.featured_image_alt,
        seo_score = EXCLUDED.seo_score,
        date_modified = NOW()
      RETURNING id, slug
    `;

    const values = [
      post.title, post.slug, post.content, post.excerpt, post.category, post.subcategory,
      'Nick Kremers',
      post.meta_title, post.meta_description, post.meta_keywords, post.focus_keyphrases,
      post.featured_image, post.featured_image_alt, post.seo_score,
      post.date_published, post.date_modified, post.type,
    ];

    const result = await pool.query(query, values);
    console.log('✅ Inserted/updated:', result.rows[0]);
    console.log('   Slug: /blog/' + post.slug);
    console.log('   Content length:', post.content.length, 'characters');
    console.log('   Word count (approx):', Math.round(post.content.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length));
  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await pool.end();
  }
}

run();
