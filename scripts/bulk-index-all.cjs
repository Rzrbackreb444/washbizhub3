/**
 * BULK INDEXING SCRIPT — WashBizHub
 * Submits all URLs to IndexNow (Bing/Yahoo/DuckDuckGo/Yandex) + Google sitemap ping
 * Run: node scripts/bulk-index-all.cjs
 */

const { Pool } = require('pg');
const https = require('https');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const BASE_URL = 'https://washbizhub.com';
const INDEXNOW_KEY = 'washbizhub2024indexnow';

const INDEXNOW_ENDPOINTS = [
  'https://api.indexnow.org/indexnow',
  'https://www.bing.com/indexnow',
];

// All static pages
const STATIC_PAGES = [
  '/', '/pricing', '/blog', '/cleanbi-explorer', '/cleanbi-auto', '/cleanbi-reports',
  '/calculators', '/calculators-suite', '/valuation-calculator', '/roi-calculator',
  '/roi-calculator-advanced', '/utility-calculator', '/labor-calculator', '/loan-calculator',
  '/tpd-calculator', '/laundromat-startup-guides', '/courses', '/academy',
  '/laundromat-listings', '/equipment-marketplace', '/marketplace', '/buy-laundromat',
  '/funding', '/funding-wizard', '/equipment-financing', '/real-estate-funding',
  '/acquisitions-funding', '/startup-funding', '/fast-cash-funding',
  '/aadvantage-equipment', '/equipment-hub', '/equipment-configurator',
  '/equipment-guides', '/equipment-builder', '/equipment-matcher',
  '/error-codes', '/error-code-scanner', '/service-guy-ai', '/service-guy-demo',
  '/machine-scanner', /* Equipment Vault */
  '/consultation', '/consultation-landing', '/about-us', '/why-washbizhub',
  '/partner', '/advertising', '/community', '/jobs', '/events',
  '/directory', '/join-directory',
  '/superstore', '/group-deals', '/laundromat-startup-guides',
  '/larrys-academy', '/distributor-locator', '/distributor-command-center',
  '/opl-solutions-hub', '/design-studio', '/our-partnership',
  '/kremers-laundry-equipment', '/buyers-guides', '/for-owners', '/operate',
  '/evaluate', '/size-guides-hub', '/equipment-funding',
];

async function fetchJson(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const reqOptions = {
      hostname: urlObj.hostname,
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: options.headers || {},
    };

    const req = https.request(reqOptions, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({ status: res.statusCode, body: data });
      });
    });

    req.on('error', reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}

async function submitToIndexNow(urls) {
  const payload = JSON.stringify({
    host: 'washbizhub.com',
    key: INDEXNOW_KEY,
    keyLocation: `${BASE_URL}/${INDEXNOW_KEY}.txt`,
    urlList: urls,
  });

  let successCount = 0;
  for (const endpoint of INDEXNOW_ENDPOINTS) {
    try {
      const res = await fetchJson(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Length': Buffer.byteLength(payload),
        },
        body: payload,
      });
      if (res.status === 200 || res.status === 202) {
        console.log(`  ✅ ${endpoint.split('/')[2]}: ${urls.length} URLs accepted (HTTP ${res.status})`);
        successCount++;
      } else {
        console.log(`  ⚠️  ${endpoint.split('/')[2]}: HTTP ${res.status} — ${res.body.substring(0, 120)}`);
      }
    } catch (err) {
      console.log(`  ❌ ${endpoint.split('/')[2]}: ${err.message}`);
    }
  }
  return successCount;
}

async function submitSitemapToGoogle(sitemapUrl) {
  // Google Indexing API ping (deprecated but still processed)
  const pingUrl = `https://www.google.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`;
  try {
    const res = await fetchJson(pingUrl);
    if (res.status === 200) {
      console.log(`  ✅ Google ping: ${sitemapUrl}`);
    } else {
      console.log(`  ℹ️  Google ping HTTP ${res.status}: ${sitemapUrl}`);
    }
  } catch (err) {
    console.log(`  ⚠️  Google ping error: ${err.message}`);
  }
}

async function getAllBlogSlugs() {
  const result = await pool.query(
    `SELECT slug FROM blog_posts WHERE status = 'published' ORDER BY date_modified DESC`
  );
  return result.rows.map(r => `${BASE_URL}/blog/${r.slug}`);
}

async function getAllListingUrls() {
  const result = await pool.query(
    `SELECT id FROM listings WHERE status IN ('active', 'published') LIMIT 500`
  );
  return result.rows.map(r => `${BASE_URL}/listing/${r.id}`);
}

async function getAllMarketplaceUrls() {
  try {
    const result = await pool.query(
      `SELECT id FROM marketplace_listings WHERE status IN ('active', 'published') LIMIT 500`
    );
    return result.rows.map(r => `${BASE_URL}/marketplace/${r.id}`);
  } catch { return []; }
}

async function getAllErrorCodeUrls() {
  try {
    const result = await pool.query(
      `SELECT slug FROM error_codes LIMIT 1000`
    );
    return result.rows.map(r => `${BASE_URL}/error-codes/${r.slug}`);
  } catch { return []; }
}

async function main() {
  console.log('\n🚀 WashBizHub Bulk Indexing — Starting...\n');
  console.log('━'.repeat(60));

  // 1. Collect all URLs
  console.log('\n📊 Collecting URLs from database...');

  const [blogUrls, listingUrls, marketplaceUrls, errorCodeUrls] = await Promise.all([
    getAllBlogSlugs(),
    getAllListingUrls(),
    getAllMarketplaceUrls(),
    getAllErrorCodeUrls(),
  ]);

  const staticUrls = STATIC_PAGES.map(p => `${BASE_URL}${p}`);

  const allUrls = [...new Set([
    ...staticUrls,
    ...blogUrls,
    ...listingUrls,
    ...marketplaceUrls,
    ...errorCodeUrls,
  ])];

  console.log(`  Blog posts:        ${blogUrls.length}`);
  console.log(`  Listings:          ${listingUrls.length}`);
  console.log(`  Marketplace:       ${marketplaceUrls.length}`);
  console.log(`  Error codes:       ${errorCodeUrls.length}`);
  console.log(`  Static pages:      ${staticUrls.length}`);
  console.log(`  ─────────────────────────`);
  console.log(`  TOTAL:             ${allUrls.length} URLs`);

  // 2. Submit to IndexNow in batches of 10,000
  console.log('\n\n🔵 Submitting to IndexNow (Bing/Yahoo/DuckDuckGo/Yandex)...');
  const BATCH_SIZE = 10000;
  let totalSuccess = 0;

  for (let i = 0; i < allUrls.length; i += BATCH_SIZE) {
    const batch = allUrls.slice(i, i + BATCH_SIZE);
    console.log(`\n  Batch ${Math.floor(i / BATCH_SIZE) + 1}: ${batch.length} URLs`);
    const success = await submitToIndexNow(batch);
    totalSuccess += success;
    if (i + BATCH_SIZE < allUrls.length) {
      await new Promise(r => setTimeout(r, 2000)); // Rate limit pause
    }
  }

  // 3. Submit all 6 sitemaps to Google
  console.log('\n\n🔴 Pinging Google with all sitemaps...');
  const SITEMAPS = [
    `${BASE_URL}/sitemap_index.xml`,
    `${BASE_URL}/sitemap.xml`,
    `${BASE_URL}/sitemap-blog.xml`,
    `${BASE_URL}/sitemap-listings.xml`,
    `${BASE_URL}/sitemap-error-codes.xml`,
    `${BASE_URL}/sitemap-resources.xml`,
  ];

  for (const sitemap of SITEMAPS) {
    await submitSitemapToGoogle(sitemap);
  }

  // 4. Submit sitemaps to IndexNow too
  console.log('\n\n🟡 Submitting sitemap URLs to IndexNow...');
  await submitToIndexNow(SITEMAPS);

  // 5. Summary
  console.log('\n\n' + '━'.repeat(60));
  console.log('✅ BULK INDEXING COMPLETE\n');
  console.log(`  Total URLs submitted:  ${allUrls.length}`);
  console.log(`  IndexNow endpoints:    ${INDEXNOW_ENDPOINTS.length}`);
  console.log(`  Sitemaps pinged:       ${SITEMAPS.length}`);
  console.log('\n📌 Next steps for Google:');
  console.log('  1. Go to Google Search Console → Sitemaps');
  console.log('  2. Submit: https://washbizhub.com/sitemap.xml');
  console.log('  3. Use URL Inspection tool on priority pages');
  console.log('  4. Check Coverage report for indexing errors\n');

  await pool.end();
}

main().catch(err => {
  console.error('Fatal error:', err);
  pool.end();
  process.exit(1);
});
