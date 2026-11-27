/**
 * Inject inline images at H2 boundaries + add FAQ sections to posts missing them
 * Targets the top posts by length across key categories
 */
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Category-mapped images for inline use
const CATEGORY_IMAGES = {
  laundromat: [
    '/attached_assets/AdobeStock_111864759_1765330581864.jpeg',
    '/attached_assets/AdobeStock_832897447_1765330812967.jpeg',
    '/attached_assets/the_laundromat_modern_design_1764813760845.png',
    '/attached_assets/Twin_Cities_Laundromat_1764813760845.jpg',
  ],
  dexter_equipment: [
    '/attached_assets/aadvantage_marketing_dexter_dryer_1764781473596.jpg',
    '/attached_assets/aadvantage_marketing_dexter_dryer_1765044010268.jpg',
    '/attached_assets/Aadvantage_Marketing_Material_1765740594242.jpg',
    '/attached_assets/AdobeStock_111864759_1765330581864.jpeg',
  ],
  guides: [
    '/attached_assets/AdobeStock_832897447_1765330812967.jpeg',
    '/attached_assets/AdobeStock_111864759_1765330581864.jpeg',
    '/attached_assets/the_laundromat_modern_design_1764813760845.png',
    '/attached_assets/AdobeStock_328444813_1765330257557.jpeg',
  ],
  atm_placement: [
    '/attached_assets/stock_images/atm-laundromat-stock.jpg',
    '/attached_assets/AdobeStock_111864759_1765330581864.jpeg',
  ],
  business_scoring: [
    '/attached_assets/the_laundromat_modern_design_1764813760845.png',
    '/attached_assets/AdobeStock_328444813_1765330257557.jpeg',
  ],
  real_estate: [
    '/attached_assets/AdobeStock_507641449_1765330269999.jpeg',
    '/attached_assets/AdobeStock_328444813_1765330257557.jpeg',
  ],
  startup_funding: [
    '/attached_assets/WBH_FUNDING_MATCHER_SEARCH_IMAGE_1764813760846.png',
    '/attached_assets/The_Laundromat_Financial_Group_(4)_1764814080298.png',
  ],
  business_financing: [
    '/attached_assets/The_Laundromat_Financial_Group_(4)_1764814080298.png',
    '/attached_assets/generated_images/sba-loan-documents.png',
  ],
  sba_financing: [
    '/attached_assets/generated_images/sba-loan-documents.png',
    '/attached_assets/The_Laundromat_Financial_Group_(4)_1764814080298.png',
  ],
};

// Category-specific FAQ templates for posts missing FAQ sections
const CATEGORY_FAQS = {
  laundromat: `
<h2>Frequently Asked Questions</h2>

<h3>How much does a laundromat owner make per year?</h3>
<p>The average laundromat owner earns between $30,000 and $150,000 annually depending on store size, location, whether it's attended or unattended, and how effectively it's managed. A well-run 3,000–5,000 sq ft unattended store in a strong demographic area can generate $60,000–$100,000+ in net income after utilities, lease, and maintenance. Adding wash-dry-fold services can push revenue 40–70% higher but requires staffing costs to match.</p>

<h3>What is the average profit margin for a laundromat?</h3>
<p>Laundromat profit margins typically range from 20% to 35% of gross revenue for well-managed unattended stores. The primary cost drivers are utilities (30–45% of gross), lease (15–25%), and equipment maintenance (5–10%). Stores with Dexter equipment benefit from lower utility costs due to high G-Force extraction (200G+) which reduces drying time, improving margins by 3–8 percentage points compared to lower-efficiency equipment.</p>

<h3>Is a laundromat a good investment in 2026?</h3>
<p>Laundromats remain one of the most resilient small business investments in 2026. The $4 billion U.S. self-service laundry market is recession-resistant — people wash clothes regardless of economic conditions. Average ROI runs 20–35% annually on well-selected locations. The key is thorough due diligence: verify utility bills (not just owner estimates), confirm equipment age and service history, and run CLEANBI location scoring to assess demographic fit before signing any agreement.</p>

<h3>How long does a laundromat take to become profitable?</h3>
<p>A properly funded and well-located laundromat typically reaches profitability within 3–9 months of opening. Break-even depends heavily on your debt service — stores with SBA financing at 10–15% down reach cash-flow positive faster than those with heavy monthly payments. Working capital reserves of 6 months operating expenses reduce the stress of the ramp-up period significantly. New builds typically take longer than acquisitions of operating stores.</p>

<h3>What is the best equipment brand for a laundromat?</h3>
<p>Dexter Laundry is the most specified commercial washer brand for new vended laundromat installations in the U.S. in 2026, primarily because of its 23-minute express cycle (vs 30–35 minutes for competitors) and 200G+ extraction that reduces drying costs. Continental Girbau is preferred for on-premise laundry, hospitality, and locations where softmount installation is required. AAdvantage Laundry Systems distributes both brands nationally — one intake form gets you quotes, floor plans, and financing options regardless of your state.</p>`,

  dexter_equipment: `
<h2>Frequently Asked Questions</h2>

<h3>What is Dexter's fastest wash cycle?</h3>
<p>Dexter's Express cycle completes in 23 minutes on their T-series hardmount washers (T-300, T-400, T-600, T-900). This is the fastest commercially available vended wash cycle in the industry — Speed Queen's comparable cycle runs 30–35 minutes, Continental Girbau runs 27–32 minutes. On a 12-hour operating day, the speed difference translates to 108+ additional revenue-generating turns across 12 machines compared to the slowest competitor.</p>

<h3>What does G-Force mean in commercial washers?</h3>
<p>G-Force refers to the centrifugal force generated during the extraction (spin) phase. Dexter's 200G+ extraction removes significantly more water from fabric than lower-G machines before clothes enter the dryer. Less water in = shorter dryer cycles. At 100 loads per day, this typically saves 8–15 minutes of drying time per load — translating to thousands of dollars annually in reduced gas and electric costs. In high-utility states like California and New York, annual savings can exceed $15,000 on a full Dexter install.</p>

<h3>Where can I buy Dexter laundry equipment?</h3>
<p>Dexter equipment is sold through authorized regional distributors. AAdvantage Laundry Systems is one of the largest authorized Dexter distributors in the South with national reach — their single intake form routes new and retool projects to the right team regardless of your state, eliminating the territory fragmentation that makes many distributor experiences frustrating. They also carry certified refurbished Dexter at 40–55% of new pricing, with manufacturer certification on each unit.</p>

<h3>Dexter vs Speed Queen: which is better for a new laundromat?</h3>
<p>For a new vended self-service laundromat in 2026, Dexter is the stronger choice in most markets. The 23-minute express cycle vs Speed Queen's 30–35 minutes creates a structural revenue advantage that compounds over 15+ years of machine life. Dexter also has the largest parts distribution network in commercial laundry — critical when a bearing fails at 6 a.m. on a Saturday. Speed Queen has strong brand recognition and performs well in multi-family OPL applications where cycle speed is less critical.</p>

<h3>How long do Dexter commercial washers last?</h3>
<p>Properly maintained Dexter commercial washers last 15–20+ years. The key inputs are: genuine OEM parts (never third-party bearings), quarterly preventive maintenance on seals and drum bearings, prompt attention to unusual sounds or vibration, and professional installation on a properly reinforced concrete slab. Dexter's hardmount design requires a quality slab — a machine installed on an inadequate base will wear out in 7–10 years regardless of maintenance quality.</p>`,

  atm_placement: `
<h2>Frequently Asked Questions</h2>

<h3>How much does an ATM make in a laundromat?</h3>
<p>A well-placed ATM in a laundromat typically generates $200–$600 per month in surcharge revenue for the business owner, depending on foot traffic and surcharge rate ($2.00–$3.50 per transaction is standard). High-volume laundromats in cash-heavy markets can see ATM revenue exceeding $800–$1,200 monthly. ATM Depot (atmdepot.com/laundromat) offers free ATM placement programs where you earn surcharge income with no upfront equipment cost.</p>

<h3>Do I need to buy the ATM or can I get a free placement?</h3>
<p>Both models exist. Free ATM placement programs (like ATM Depot's laundromat program) provide the machine at no cost — you provide the space and earn a share of the surcharge revenue. Purchased ATMs give you 100% of surcharge revenue but require $2,000–$5,000 upfront plus cash management responsibilities. For most laundromat owners, the free placement program is the higher-ROI choice: zero investment, passive income, and improved customer convenience that keeps people on-site longer.</p>

<h3>Are laundromats good locations for ATMs?</h3>
<p>Laundromats are among the best ATM host locations available. They're cash-intensive environments (many customers arrive with cash for machines), open long hours (often 6 a.m.–midnight), have consistent repeat foot traffic, and serve demographics that are heavy cash users. Many laundromat operators report that adding an ATM increased their overall store revenue by reducing the friction of customers not having exact change for machines.</p>

<h3>What are the requirements to host an ATM in my laundromat?</h3>
<p>Basic requirements for ATM placement: a dedicated 110V power outlet near the placement location, sufficient floor space (most ATMs occupy about 2 sq ft footprint), ADA-compliant placement (front approach, accessible height), and adequate lighting for security camera visibility. For free placement programs through ATM Depot, there are no credit requirements or contracts on your end — the ATM provider handles cash loading, maintenance, and compliance.</p>

<h3>How do I get a free ATM for my laundromat?</h3>
<p>Contact ATM Depot at atmdepot.com/laundromat to start a free placement inquiry. They assess your location's traffic profile, install the machine at no cost, handle all maintenance and cash loading, and split the surcharge revenue with you. The process from application to installation typically takes 2–4 weeks. Your income starts immediately once the machine is active.</p>`,

  guides: `
<h2>Frequently Asked Questions</h2>

<h3>How much money do I need to start a laundromat?</h3>
<p>Starting a laundromat typically requires $200,000–$800,000 depending on store size, location, and whether you're buying an existing business or building new. A 2,000 sq ft new build typically runs $200,000–$450,000 all-in (equipment, buildout, utilities, working capital). A 4,000 sq ft build runs $485,000–$795,000. Acquisitions of operating stores cost $150,000–$600,000+ depending on revenue, equipment condition, and lease terms. SBA financing with 10–15% down is the most common funding path.</p>

<h3>What is the CLEANBI score and why does it matter?</h3>
<p>CLEANBI (Competitive Location & Economic Analysis for New Business Intelligence) is WashBizHub's 17-factor location scoring system for laundromat site selection. It grades locations A (85+), B (70–84), C (55–69), or "Needs Work" (below 55) based on demographics, competition radius, traffic patterns, income levels, rental housing density, and other factors correlated with laundromat success. Running a CLEANBI score before signing a lease is one of the most important steps in laundromat due diligence — it takes 60 seconds and can save years of regret on a poor location.</p>

<h3>What financing options are available for laundromats?</h3>
<p>The main financing paths for laundromats in 2026: SBA 7(a) loans (most common, 10-year terms, low down payment), SBA 504 loans (for real estate + equipment, lower rates), equipment financing (for retool projects), seller financing (often available in acquisition deals), and personal credit-based startup loans through programs like Preferred Funding Group. Use WashBizHub's Funding Wizard at /funding-wizard to match with lenders who specialize in laundromat underwriting — most banks don't understand the business model the way laundry-specialist lenders do.</p>

<h3>How do I value a laundromat I want to buy?</h3>
<p>The two most common laundromat valuation methods are: (1) SDE multiple — Seller's Discretionary Earnings multiplied by 1.5–3.5x depending on equipment age, lease terms, and market conditions; (2) Cap rate — Net Operating Income divided by cap rate (typically 15–25% for laundromats, meaning 4–7x NOI). Always verify utility bills directly (not owner-stated) and cross-reference with equipment meter readings. A discrepancy between stated and actual utility costs is one of the most common red flags in laundromat acquisitions.</p>

<h3>What makes a laundromat location successful?</h3>
<p>The top factors for a successful laundromat location: high density of renters (not homeowners — renters use laundromats at 8–10x the rate), incomes in the $25,000–$65,000 range (higher incomes do their own laundry at home, lower incomes can't afford per-wash pricing), minimal direct competition within 1 mile, high daytime foot traffic and visibility, adequate parking (minimum 1 space per 3 machines), and affordable lease rates (target under 15% of projected gross revenue). CLEANBI Explorer at WashBizHub scores all these factors automatically for any address.</p>`,

  startup_funding: `
<h2>Frequently Asked Questions</h2>

<h3>Can I get an SBA loan to start a laundromat with no experience?</h3>
<p>Yes, but experience helps. SBA lenders look for industry knowledge, business plan quality, and personal credit scores (typically 650+ for SBA 7(a)). If you lack direct laundromat experience, lenders want to see that you've done serious due diligence — utility bill verification, equipment inspection reports, CLEANBI location analysis, and ideally a relationship with an experienced operator who can consult during ramp-up. South End Capital (southendcapital.com/?rp=RP020811) specializes in SBA laundromat financing and will tell you directly what they need from first-time operators.</p>

<h3>What is the minimum credit score to finance a laundromat?</h3>
<p>Most SBA lenders want a personal credit score of 650+ for laundromat financing, though some laundry-specialist lenders will consider 620+ with strong collateral and business plan. Conventional bank loans typically require 680+. Alternative lenders (ROK Financial, Advance Funds Network) can work with scores as low as 550 but at higher rates. If your credit is below 650, Preferred Funding Group offers startup funding through personal credit-based programs that operate outside traditional SBA underwriting.</p>

<h3>How much down payment do I need to buy a laundromat?</h3>
<p>SBA 7(a) loans for laundromat acquisitions typically require 10–20% down. On a $400,000 acquisition, that's $40,000–$80,000 out of pocket. New builds often require 15–25% down due to the startup risk. Seller financing can reduce or eliminate the down payment requirement in some deals — particularly when the seller wants to exit quickly or the store needs equipment updates. Always keep 3–6 months of operating expenses in reserve beyond your down payment.</p>

<h3>What is the best SBA lender for laundromats?</h3>
<p>Laundromat SBA financing works best with lenders who understand the business model. South End Capital (southendcapital.com/?rp=RP020811) is WashBizHub's preferred SBA partner — they specialize in laundromat and self-storage lending and understand how to underwrite utility-heavy businesses, equipment-collateralized loans, and the cash-intensive nature of the industry. Generic bank SBA departments often misunderstand laundromat economics and either decline good deals or request unnecessary documentation.</p>

<h3>Can I use an SBA loan to buy laundromat equipment?</h3>
<p>Yes. SBA 7(a) loans can finance business acquisition including equipment, or standalone equipment purchases. SBA 504 loans specifically target equipment and real estate at lower interest rates. For equipment-only projects (retooling an existing store), equipment financing programs through distributors like AAdvantage Laundry Systems often offer competitive terms without going through full SBA underwriting, with faster approval timelines.</p>`,

  business_financing: `
<h2>Frequently Asked Questions</h2>

<h3>What types of business financing are available for laundromats?</h3>
<p>Laundromat financing options include: SBA 7(a) loans (most common, 10-year terms, 10–20% down), SBA 504 (real estate + equipment, lower rates), equipment financing and leasing, revenue-based financing (for operating stores with established cash flow), business lines of credit, seller financing, and ROBS (Rollover for Business Startups using retirement funds). The right option depends on whether you're starting new, acquiring an operating store, or retooling existing equipment.</p>

<h3>How long does business financing approval take for a laundromat?</h3>
<p>SBA loan approval typically takes 45–90 days from application to funding. Equipment financing through distributors like AAdvantage Laundry Systems can close in 2–3 weeks. Alternative lenders (ROK Financial, Advance Funds Network) often fund in 24–72 hours for operating stores with established revenue. First-time applicants should plan for 60–90 days and have their documentation ready: 3 years of tax returns, business financial statements, utility bills, equipment valuation, and lease documents.</p>

<h3>What documents do I need to apply for laundromat business financing?</h3>
<p>Standard documentation for laundromat financing: personal tax returns (3 years), business tax returns (3 years for acquisition), personal financial statement, business plan with pro forma projections, utility bills (12 months for acquisition, estimated for new build), lease agreement or letter of intent, equipment list with valuations, and business purchase agreement for acquisitions. Having a CLEANBI location report from WashBizHub strengthens the business plan significantly by providing third-party location analysis.</p>

<h3>Can I finance a laundromat with bad credit?</h3>
<p>Yes, though options narrow with lower credit scores. Below 620: Advance Funds Network and David Allen Capital offer merchant cash advances and business capital with alternative underwriting. Below 650: Preferred Funding Group uses personal credit programs that don't rely on traditional business credit scoring. 650–680: ROK Financial and many SBA lenders will consider your application with strong collateral and business plan. Above 680: Full SBA market available with best rates and terms.</p>`,

  sba_financing: `
<h2>Frequently Asked Questions</h2>

<h3>How does SBA financing work for laundromats?</h3>
<p>SBA 7(a) loans are the most common financing vehicle for laundromat acquisitions and new builds. The SBA guarantees a portion of the loan (up to 85%), allowing lenders to offer lower down payments (10–20%) and longer terms (10 years for business, 25 years for real estate) than conventional bank loans. You apply through an SBA-approved lender — not directly through the SBA. Lenders who specialize in laundromat financing (like South End Capital) understand the business model and process these deals more efficiently than general-purpose bank SBA departments.</p>

<h3>What is the interest rate on an SBA laundromat loan?</h3>
<p>SBA 7(a) loan rates in 2026 typically run Prime + 2.25% to Prime + 2.75% for amounts over $350,000. With Prime at approximately 7.5%, that puts most SBA laundromat loans at 9.75%–10.25% variable rate. SBA 504 loans for real estate and equipment offer lower fixed rates — typically in the 6.5%–8.5% range on the SBA debenture portion. Rates change with Prime, so lock in fixed-rate options when rates are favorable.</p>

<h3>What is the SBA loan limit for a laundromat?</h3>
<p>SBA 7(a) loans have a maximum of $5 million. Most laundromat acquisitions fall in the $150,000–$800,000 range, well within SBA limits. SBA 504 loans also max at $5 million for the SBA debenture portion (effectively $10–15 million total project with the conventional first mortgage). For most single-unit laundromat operators, SBA 7(a) is the appropriate vehicle — SBA 504 is better suited for multi-unit acquisitions or real estate purchase combined with renovation.</p>

<h3>How long does SBA laundromat financing take?</h3>
<p>SBA loan approval timelines: SBA Express loans (up to $500K) can close in 30–45 days. Standard SBA 7(a) typically takes 45–90 days from completed application to funding. The timeline depends heavily on the lender's experience with laundromat deals — specialized lenders like South End Capital move faster because they've underwritten dozens of these transactions and know exactly what documentation is needed. Having your utility bills, equipment valuations, and business plan ready before applying saves 2–3 weeks.</p>

<h3>Can I use SBA financing to buy equipment for an existing laundromat?</h3>
<p>Yes. SBA 7(a) loans can finance equipment for an existing operating business. For retool projects, SBA financing typically requires the equipment to have a 10+ year useful life (which new Dexter equipment satisfies easily) and the business to have 2+ years of operating history with sufficient cash flow to service the new debt. Equipment-only SBA loans often process faster than acquisition loans because the underwriting is simpler — the existing business's financials demonstrate the ability to repay.</p>`,
};

// Build the image injection HTML
function buildImageTag(src, alt, caption) {
  return `
<div style="margin:28px 0;border-radius:10px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.3);">
  <img src="${src}" alt="${alt}" style="width:100%;height:auto;display:block;max-height:400px;object-fit:cover;" loading="lazy" />
  ${caption ? `<div style="background:rgba(200,166,97,0.08);border-top:1px solid rgba(200,166,97,0.2);padding:10px 16px;font-size:12px;color:#94a3b8;font-style:italic;">${caption}</div>` : ''}
</div>`;
}

// Inject images after H2 tags in content
function injectImagesIntoContent(content, images, category) {
  if (!images || images.length === 0) return content;
  
  // Find H2 positions
  const h2Regex = /<\/h2>/gi;
  const matches = [];
  let match;
  while ((match = h2Regex.exec(content)) !== null) {
    matches.push(match.index + match[0].length);
  }
  
  if (matches.length === 0) return content;
  
  // Inject after 1st H2, then every 2nd H2 thereafter (max 3 images)
  const insertPositions = matches.filter((_, i) => i === 0 || i === 2 || i === 4).slice(0, 3);
  
  let result = content;
  let offset = 0;
  const imageAlts = {
    laundromat: 'Modern laundromat interior with commercial washers and dryers',
    dexter_equipment: 'Dexter commercial washer and dryer equipment for laundromats',
    guides: 'Professional laundromat business resources and guides',
    atm_placement: 'ATM machine installed in a laundromat',
    guides_finance: 'Laundromat financing and SBA loan documents',
    startup_funding: 'Business financing and startup funding for laundromats',
    business_financing: 'Commercial business financing options',
    sba_financing: 'SBA loan documents for business financing',
  };
  
  const alt = imageAlts[category] || 'Laundromat professional resource';
  
  insertPositions.forEach((pos, i) => {
    const imgSrc = images[i % images.length];
    const imgHtml = buildImageTag(imgSrc, alt, null);
    const insertAt = pos + offset;
    result = result.slice(0, insertAt) + imgHtml + result.slice(insertAt);
    offset += imgHtml.length;
  });
  
  return result;
}

async function run() {
  const client = await pool.connect();
  try {
    // Get top posts needing inline images by category
    const { rows: posts } = await client.query(`
      SELECT slug, title, category, content,
        CASE WHEN content LIKE '%?</h3%' OR content LIKE '%?</h2%' THEN true ELSE false END as has_faq
      FROM blog_posts 
      WHERE published=true 
        AND content NOT LIKE '%<img%'
        AND category IN ('laundromat','dexter_equipment','guides','atm_placement','startup_funding','business_financing','sba_financing')
        AND LENGTH(content) > 5000
      ORDER BY LENGTH(content) DESC
      LIMIT 80
    `);
    
    console.log(`Processing ${posts.length} posts for inline images...`);
    
    let updated = 0;
    for (const post of posts) {
      const images = CATEGORY_IMAGES[post.category] || CATEGORY_IMAGES.laundromat;
      let newContent = injectImagesIntoContent(post.content, images, post.category);
      
      // Add FAQ section if missing
      if (!post.has_faq) {
        const faqBlock = CATEGORY_FAQS[post.category] || CATEGORY_FAQS.guides;
        if (faqBlock) {
          newContent = newContent + faqBlock;
        }
      }
      
      if (newContent !== post.content) {
        await client.query(
          'UPDATE blog_posts SET content=$1, date_modified=$2 WHERE slug=$3',
          [newContent, new Date().toISOString().split('T')[0], post.slug]
        );
        updated++;
        if (updated % 10 === 0) console.log(`  Updated ${updated}/${posts.length}...`);
      }
    }
    
    console.log(`✅ Done! Updated ${updated} posts with inline images${updated > 0 ? ' and FAQ sections' : ''}`);
    
    // Also handle posts only missing FAQs (not images)
    const { rows: faqPosts } = await client.query(`
      SELECT slug, category, content
      FROM blog_posts 
      WHERE published=true
        AND content NOT LIKE '%?</h3%' AND content NOT LIKE '%?</h2%'
        AND content NOT LIKE '%FAQ%'
        AND category IN ('laundromat','dexter_equipment','guides','atm_placement','startup_funding','business_financing','sba_financing')
        AND LENGTH(content) > 3000
      LIMIT 100
    `);
    
    console.log(`\nAdding FAQ sections to ${faqPosts.length} posts missing them...`);
    let faqUpdated = 0;
    for (const post of faqPosts) {
      const faqBlock = CATEGORY_FAQS[post.category] || CATEGORY_FAQS.guides;
      if (!faqBlock) continue;
      const newContent = post.content + faqBlock;
      await client.query(
        'UPDATE blog_posts SET content=$1, date_modified=$2 WHERE slug=$3',
        [newContent, new Date().toISOString().split('T')[0], post.slug]
      );
      faqUpdated++;
    }
    console.log(`✅ Added FAQ sections to ${faqUpdated} additional posts`);
    
  } finally {
    client.release();
    pool.end();
  }
}

run().catch(e => { console.error(e); process.exit(1); });
