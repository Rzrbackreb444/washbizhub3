'use strict';
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const IMAGE_POOL = {
  dexter_equipment: [
    '/blog-images/dexter-laundromat-interior.jpg',
    '/blog-images/dexter-laundromat-equipment.jpg',
    '/blog-images/dexter-commercial-washers-trio.png',
    '/blog-images/dexter-t450-stack-washer-dryer-express.jpg',
    '/blog-images/dexter-t450-express-stack-washer-dryer-highlights.jpg',
    '/blog-images/aadvantage-dexter-dryer.jpg',
    '/blog-images/aadvantage-dexter-t450-stack.jpg',
    '/blog-images/dexter-built-usa-aadvantage-laundry-systems.png',
    '/blog-images/laundromat-dexter-equipped.png',
    '/blog-images/aadvantage-about.jpg',
    '/blog-images/aadvantage-marketing.jpg',
    '/blog-images/aadvantage-coin-operated-solutions.png',
    '/blog-images/equipment-brand-comparison-table.png',
    '/attached_assets/generated_images/dexter-equipment-showroom.png',
    '/blog-images/laundromat-machines-row.jpg',
    '/blog-images/laundromat-modern-washers-row.png',
    '/blog-images/commercial-washer-controls.png',
    '/blog-images/laundromat-commercial-frontload.png',
    '/blog-images/aadvantage-dexter-usa-made.jpg',
    '/blog-images/washbizhub-aadvantage-laundry-systems-banner.jpg',
  ],
  startup_funding: [
    '/blog-images/financing-options-flowchart.png',
    '/attached_assets/generated_images/sba-loan-documents.png',
    '/attached_assets/generated_images/business-financing.png',
    '/attached_assets/generated_images/rok-financial-laundromat-loans-hero.png',
    '/blog-images/laundromat-startup-costs-chart.png',
    '/blog-images/laundromat-startup-steps.png',
    '/blog-images/laundromat-business-planning.png',
    '/blog-images/laundromat-roi-timeline.png',
    '/attached_assets/generated_images/laundromat-grand-opening.png',
    '/blog-images/laundromat-owner-success.png',
    '/attached_assets/stock_images/professional_busines_50c2d465.jpg',
    '/attached_assets/stock_images/professional_busines_caca5117.jpg',
  ],
  business_financing: [
    '/attached_assets/generated_images/business-financing.png',
    '/blog-images/financing-options-flowchart.png',
    '/attached_assets/generated_images/sba-loan-documents.png',
    '/attached_assets/generated_images/rok-financial-laundromat-loans-hero.png',
    '/blog-images/laundromat-startup-costs-chart.png',
    '/blog-images/laundromat-roi-timeline.png',
    '/blog-images/laundromat-business-planning.png',
    '/blog-images/laundromat-owner-success.png',
    '/attached_assets/stock_images/professional_busines_50c2d465.jpg',
    '/attached_assets/stock_images/professional_busines_caca5117.jpg',
  ],
  sba_financing: [
    '/attached_assets/generated_images/sba-loan-documents.png',
    '/blog-images/financing-options-flowchart.png',
    '/attached_assets/generated_images/business-financing.png',
    '/blog-images/laundromat-startup-costs-chart.png',
    '/attached_assets/generated_images/rok-financial-laundromat-loans-hero.png',
    '/blog-images/laundromat-roi-timeline.png',
    '/blog-images/laundromat-business-planning.png',
    '/attached_assets/stock_images/professional_busines_50c2d465.jpg',
    '/blog-images/laundromat-owner-success.png',
  ],
  atm_placement: [
    '/attached_assets/stock_images/atm-laundromat-stock.jpg',
    '/blog-images/busy-laundromat-customers.png',
    '/blog-images/laundromat-customer.jpg',
    '/blog-images/laundromat-family-customers.png',
    '/blog-images/laundromat-modern-interior.jpg',
    '/blog-images/cornerstone-laundry.jpg',
    '/blog-images/laundromat-spacious-interior.png',
    '/attached_assets/stock_images/commercial_laundroma_1a4f0c52.jpg',
    '/attached_assets/stock_images/modern_laundromat_in_264eaf82.jpg',
  ],
  business_scoring: [
    '/attached_assets/generated_images/cleanbi-location-analysis.png',
    '/blog-images/laundromat-modern-interior.jpg',
    '/blog-images/laundromat-spacious-interior.png',
    '/blog-images/laundromat-machines-row.jpg',
    '/blog-images/cornerstone-laundry.jpg',
    '/attached_assets/stock_images/modern_laundromat_in_264eaf82.jpg',
    '/attached_assets/stock_images/modern_laundromat_in_3ca4e9f2.jpg',
    '/attached_assets/stock_images/modern_laundromat_in_dafcde9b.jpg',
    '/attached_assets/stock_images/modern_laundromat_in_ec407f55.jpg',
    '/attached_assets/stock_images/commercial_laundroma_1a4f0c52.jpg',
    '/attached_assets/stock_images/commercial_laundroma_3cf74d33.jpg',
    '/attached_assets/stock_images/commercial_laundroma_7ce197f8.jpg',
    '/attached_assets/stock_images/commercial_laundroma_93656bd7.jpg',
    '/attached_assets/stock_images/commercial_laundroma_a336f70d.jpg',
    '/attached_assets/stock_images/commercial_laundroma_aa6f59b1.jpg',
    '/attached_assets/stock_images/commercial_laundroma_c772a0f4.jpg',
    '/attached_assets/stock_images/commercial_laundroma_f670bb04.jpg',
    '/attached_assets/stock_images/modern_coin_laundry__14c17bc5.jpg',
    '/attached_assets/stock_images/modern_coin_laundry__3b5bf2d3.jpg',
    '/attached_assets/stock_images/modern_commercial_la_00163675.jpg',
    '/attached_assets/stock_images/modern_commercial_la_6265d953.jpg',
    '/attached_assets/stock_images/modern_commercial_la_a4c798d9.jpg',
    '/blog-images/laundromat-dexter-equipped.png',
    '/blog-images/laundromat-modern-washers-row.png',
    '/blog-images/laundromat-commercial-frontload.png',
    '/blog-images/laundromat-woman-folding.jpg',
    '/blog-images/laundromat-family-customers.png',
    '/blog-images/busy-laundromat-customers.png',
    '/blog-images/laundromat-customer.jpg',
    '/blog-images/modern-laundromat-exterior.png',
  ],
  laundromat: [
    '/blog-images/laundromat-modern-interior.jpg',
    '/blog-images/laundromat-spacious-interior.png',
    '/blog-images/laundromat-machines-row.jpg',
    '/blog-images/cornerstone-laundry.jpg',
    '/blog-images/busy-laundromat-customers.png',
    '/blog-images/laundromat-customer.jpg',
    '/blog-images/laundromat-family-customers.png',
    '/blog-images/laundromat-woman-folding.jpg',
    '/blog-images/modern-laundromat-exterior.png',
    '/blog-images/laundromat-dexter-equipped.png',
    '/blog-images/laundromat-modern-washers-row.png',
    '/attached_assets/stock_images/modern_laundromat_in_264eaf82.jpg',
    '/attached_assets/stock_images/modern_laundromat_in_3ca4e9f2.jpg',
    '/attached_assets/stock_images/modern_laundromat_in_dafcde9b.jpg',
    '/attached_assets/stock_images/modern_coin_laundry__14c17bc5.jpg',
    '/attached_assets/stock_images/commercial_laundroma_1a4f0c52.jpg',
    '/attached_assets/stock_images/commercial_laundroma_93656bd7.jpg',
    '/blog-images/aadvantage-about.jpg',
    '/attached_assets/generated_images/laundromat-grand-opening.png',
    '/blog-images/laundromat-business-planning.png',
  ],
  real_estate: [
    '/attached_assets/generated_images/real-estate-investment.png',
    '/blog-images/laundromat-business-planning.png',
    '/blog-images/laundromat-roi-timeline.png',
    '/blog-images/laundromat-startup-costs-chart.png',
    '/blog-images/modern-laundromat-exterior.png',
    '/blog-images/laundromat-owner-success.png',
    '/attached_assets/stock_images/professional_busines_50c2d465.jpg',
    '/attached_assets/generated_images/business-financing.png',
    '/blog-images/laundromat-modern-interior.jpg',
    '/blog-images/cornerstone-laundry.jpg',
    '/attached_assets/stock_images/commercial_laundroma_a3930149.jpg',
    '/attached_assets/generated_images/laundromat-grand-opening.png',
  ],
  guides: [
    '/blog-images/laundromat-startup-steps.png',
    '/blog-images/laundromat-business-planning.png',
    '/blog-images/financing-options-flowchart.png',
    '/blog-images/laundromat-startup-costs-chart.png',
    '/blog-images/laundromat-owner-success.png',
    '/blog-images/laundromat-roi-timeline.png',
    '/attached_assets/generated_images/wash-dry-fold-service.png',
    '/attached_assets/generated_images/dexter-equipment-showroom.png',
    '/blog-images/laundromat-modern-interior.jpg',
    '/blog-images/laundromat-machines-row.jpg',
    '/blog-images/busy-laundromat-customers.png',
  ],
  location_intelligence: [
    '/attached_assets/generated_images/cleanbi-location-analysis.png',
    '/attached_assets/generated_images/real-estate-investment.png',
    '/blog-images/laundromat-business-planning.png',
    '/blog-images/modern-laundromat-exterior.png',
    '/attached_assets/stock_images/modern_city_skyline__50406b4f.jpg',
    '/attached_assets/stock_images/modern_city_skyline__f719cb12.jpg',
  ],
};

const FALLBACK_POOL = [
  '/blog-images/laundromat-modern-interior.jpg',
  '/blog-images/laundromat-machines-row.jpg',
  '/blog-images/cornerstone-laundry.jpg',
  '/blog-images/busy-laundromat-customers.png',
  '/blog-images/laundromat-spacious-interior.png',
  '/attached_assets/stock_images/commercial_laundroma_1a4f0c52.jpg',
  '/attached_assets/stock_images/modern_laundromat_in_264eaf82.jpg',
];

async function run() {
  const { rows: posts } = await pool.query(
    `SELECT id, category, featured_image FROM blog_posts ORDER BY category, date_published`
  );

  console.log(`Found ${posts.length} blog posts`);

  const categoryCounters = {};
  const updates = [];

  for (const post of posts) {
    const cat = post.category || 'laundromat';
    const pool_imgs = IMAGE_POOL[cat] || FALLBACK_POOL;

    if (!categoryCounters[cat]) categoryCounters[cat] = 0;
    const idx = categoryCounters[cat] % pool_imgs.length;
    categoryCounters[cat]++;

    const newImage = pool_imgs[idx];
    if (newImage !== post.featured_image) {
      updates.push({ id: post.id, image: newImage });
    }
  }

  console.log(`Updating ${updates.length} posts with diverse images...`);

  let done = 0;
  for (const u of updates) {
    await pool.query(
      `UPDATE blog_posts SET featured_image = $1 WHERE id = $2`,
      [u.image, u.id]
    );
    done++;
    if (done % 50 === 0) console.log(`  ${done}/${updates.length} updated`);
  }

  console.log(`\nDone! ${updates.length} posts updated.`);

  const { rows: dist } = await pool.query(
    `SELECT featured_image, COUNT(*) as cnt FROM blog_posts GROUP BY featured_image ORDER BY cnt DESC LIMIT 15`
  );
  console.log('\nNew image distribution (top 15):');
  dist.forEach(r => console.log(`  ${r.cnt}x  ${r.featured_image}`));

  await pool.end();
}

run().catch(e => { console.error(e.message); process.exit(1); });
