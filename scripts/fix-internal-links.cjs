const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const SLUGS = ["laundromat-valuation-guide-2026","laundromat-marketing-customer-retention-guide-2026","dexter-vs-speed-queen-vs-continental-girbau-2026","laundromat-equipment-guide-2026","2500-sq-ft-laundromat-startup-guide","how-to-start-wash-and-fold-business-2026","cleanbi-grading-system-explained","pfrg-startup-funding-personal-credit-new-jersey-nj","pfrg-startup-funding-personal-credit-north-dakota-nd","laundromat-business-loans-complete-guide-2026","laundromat-insurance-guide-2026","laundromat-first-year-operations-guide-2026","commercial-laundry-water-heating-guide-2026","laundromat-valuation-methods-2026","sell-laundromat-missouri-guide-2025","laundromat-operations-management-guide-2026","wash-dry-fold-service-guide-2026","sell-laundromat-illinois-guide-2025","laundromat-atm-placement-complete-guide-2026","pfrg-startup-funding-personal-credit-alaska-ak","pfrg-startup-funding-personal-credit-nevada-nv","pfrg-startup-funding-personal-credit-maryland-md","pfrg-startup-funding-personal-credit-minnesota-mn","pfrg-startup-funding-personal-credit-montana-mt","pfrg-startup-funding-personal-credit-new-hampshire-nh","cleanbi-laundromat-buyers-due-diligence","pfrg-startup-funding-personal-credit-arkansas-ar","pfrg-startup-funding-personal-credit-missouri-mo","pfrg-startup-funding-personal-credit-ohio-oh","sell-laundromat-louisiana-guide-2025","how-to-start-laundromat-washington-dc-2026","how-to-start-laundromat-new-york-city-2026","laundromat-equipment-dexter-vs-speed-queen-guide-2026","laundromat-equipment-buying-guide-2026","how-to-finance-laundromat-sba-loans-funding-guide-2026","laundromat-pricing-strategy-guide-2026","commercial-laundry-equipment-guide-dexter-continental-speed-queen-2025","2000-sq-ft-laundromat-startup-guide","6000-sq-ft-laundromat-startup-guide","under-1500-sq-ft-laundromat-startup-guide","laundromat-equipment-financing-guide-2025","pfrg-startup-funding-personal-credit-georgia-ga","londr-washbizhub-launch-partner-commercial-laundry-equipment","5000-sq-ft-laundromat-startup-guide","3000-sq-ft-laundromat-startup-guide","pfrg-startup-funding-personal-credit-louisiana-la","pfrg-startup-funding-personal-credit-mississippi-ms","pfrg-startup-funding-personal-credit-new-mexico-nm","pfrg-startup-funding-personal-credit-colorado-co","laundromat-due-diligence-checklist-2026","laundromat-lease-negotiation-guide-2026","10000-sq-ft-laundromat-startup-guide","pfrg-startup-funding-personal-credit-north-carolina-nc","laundromat-intelligence-platform-complete-guide-2026","laundromat-marketing-strategies-2026","pfrg-startup-funding-personal-credit-idaho-id","15000-sq-ft-laundromat-startup-guide","pfrg-startup-funding-personal-credit-oklahoma-ok","wash-and-fold-laundry-business-guide-2026"];

// Determine which links are most relevant per post type
function getLinks(slug) {
  const s = slug.toLowerCase();
  const links = [];

  if (s.includes('equipment') || s.includes('dexter') || s.includes('speed-queen') || s.includes('continental') || s.includes('econ-o-wash') || s.includes('whirlpool') || s.includes('maytag') || s.includes('londr')) {
    links.push({ url: '/superstore', label: 'Shop the WashBizHub Supply Store' });
    links.push({ url: '/laundromat-acquisition-system', label: 'Laundromat Acquisition System — $297 Buyer\'s Bundle' });
  }
  if (s.includes('financ') || s.includes('loan') || s.includes('sba') || s.includes('funding') || s.includes('pfrg') || s.includes('credit') || s.includes('startup-cost')) {
    links.push({ url: '/funding-wizard', label: 'Match With SBA Lenders — Free Funding Wizard' });
    links.push({ url: '/laundromat-acquisition-system', label: 'Laundromat Acquisition System — Complete Buyer\'s Bundle' });
  }
  if (s.includes('valuat') || s.includes('buy') || s.includes('acqui') || s.includes('due-diligence') || s.includes('checklist')) {
    links.push({ url: '/cleanbi-explorer', label: 'CLEANBI Explorer — Score Any Location in 60 Seconds' });
    links.push({ url: '/roi-calculator', label: 'ROI Calculator — Run the Numbers Before You Buy' });
    links.push({ url: '/laundromat-acquisition-system', label: 'Laundromat Acquisition System — $297 Buyer\'s Bundle' });
  }
  if (s.includes('start') || s.includes('sq-ft') || s.includes('startup') || s.includes('new-york') || s.includes('washington-dc') || s.includes('sell-') || s.includes('operations') || s.includes('first-year') || s.includes('marketing') || s.includes('pricing') || s.includes('insurance') || s.includes('lease') || s.includes('atm') || s.includes('wash-and-fold') || s.includes('wdf') || s.includes('wash-dry-fold') || s.includes('water-heat') || s.includes('cleanbi') || s.includes('intelligence')) {
    links.push({ url: '/cleanbi-explorer', label: 'CLEANBI Explorer — Score Any Location Free' });
    links.push({ url: '/funding-wizard', label: 'Funding Wizard — Match With SBA Lenders' });
    links.push({ url: '/laundromat-acquisition-system', label: 'Laundromat Acquisition System — The Complete Buyer\'s Bundle' });
  }

  // Deduplicate by URL
  const seen = new Set();
  return links.filter(l => {
    if (seen.has(l.url)) return false;
    seen.add(l.url);
    return true;
  }).slice(0, 4);
}

function buildCtaBlock(slug) {
  const links = getLinks(slug);
  if (links.length === 0) {
    // fallback for anything not caught
    return buildDefaultCta();
  }

  const items = links.map(l =>
    `<li style="margin-bottom:8px;"><a href="${l.url}" style="color:#C8A661;font-weight:600;text-decoration:none;">${l.label} →</a></li>`
  ).join('\n');

  return `
<div style="background:linear-gradient(135deg,#09152B,#0d1f3c);border:1px solid rgba(200,166,97,0.3);border-radius:10px;padding:28px 32px;margin-top:40px;">
  <div style="color:#C8A661;font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;margin-bottom:12px;">WashBizHub Tools</div>
  <h3 style="color:#ffffff;font-size:20px;font-weight:700;margin:0 0 16px;">Put This Knowledge to Work</h3>
  <ul style="list-style:none;padding:0;margin:0;">
${items}
  </ul>
  <div style="margin-top:20px;padding-top:16px;border-top:1px solid rgba(200,166,97,0.15);">
    <a href="/pricing" style="color:rgba(255,255,255,0.5);font-size:12px;text-decoration:none;">View all WashBizHub Pro tools →</a>
  </div>
</div>`;
}

function buildDefaultCta() {
  return `
<div style="background:linear-gradient(135deg,#09152B,#0d1f3c);border:1px solid rgba(200,166,97,0.3);border-radius:10px;padding:28px 32px;margin-top:40px;">
  <div style="color:#C8A661;font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;margin-bottom:12px;">WashBizHub Tools</div>
  <h3 style="color:#ffffff;font-size:20px;font-weight:700;margin:0 0 16px;">Put This Knowledge to Work</h3>
  <ul style="list-style:none;padding:0;margin:0;">
    <li style="margin-bottom:8px;"><a href="/cleanbi-explorer" style="color:#C8A661;font-weight:600;text-decoration:none;">CLEANBI Explorer — Score Any Location Free →</a></li>
    <li style="margin-bottom:8px;"><a href="/funding-wizard" style="color:#C8A661;font-weight:600;text-decoration:none;">Funding Wizard — Match With SBA Lenders →</a></li>
    <li style="margin-bottom:8px;"><a href="/laundromat-acquisition-system" style="color:#C8A661;font-weight:600;text-decoration:none;">Laundromat Acquisition System — $297 Buyer's Bundle →</a></li>
    <li style="margin-bottom:8px;"><a href="/pricing" style="color:#C8A661;font-weight:600;text-decoration:none;">View All WashBizHub Pro Tools →</a></li>
  </ul>
</div>`;
}

async function run() {
  let updated = 0;
  for (const slug of SLUGS) {
    const cta = buildCtaBlock(slug);
    await pool.query(
      'UPDATE blog_posts SET content = content || $1, date_modified = NOW() WHERE slug = $2',
      [cta, slug]
    );
    updated++;
    process.stdout.write('.');
  }
  console.log(`\nDone. Updated ${updated} posts.`);
  await pool.end();
}

run().catch(e => { console.error(e.message); process.exit(1); });
