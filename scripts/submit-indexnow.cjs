const BASE = 'https://washbizhub.com';
const KEY = 'washbizhub2024indexnow';

const URLS = [
  // Equipment hub — highest priority
  `${BASE}/equipment`,
  // All 10 pillar guides
  `${BASE}/blog/laundromat-equipment-guide-2026`,
  `${BASE}/blog/laundromat-financing-complete-guide-2026`,
  `${BASE}/blog/laundromat-valuation-methods-2026`,
  `${BASE}/blog/laundromat-operations-management-guide-2026`,
  `${BASE}/blog/wash-dry-fold-service-guide-2026`,
  `${BASE}/blog/laundromat-due-diligence-checklist-2026`,
  `${BASE}/blog/laundromat-marketing-strategies-2026`,
  `${BASE}/blog/commercial-laundry-water-heating-guide-2026`,
  `${BASE}/blog/laundromat-lease-negotiation-guide-2026`,
  `${BASE}/blog/laundromat-insurance-guide-2026`,
  // Equipment blog posts
  `${BASE}/equipment/blog/complete-laundromat-retool-guide-2025-costs-timeline-roi`,
  `${BASE}/equipment/blog/dexter-vs-continental-girbau-commercial-laundry-equipment-comparison-2025`,
  `${BASE}/equipment/blog/hotel-on-premise-laundry-equipment-guide-2025-opl`,
  `${BASE}/equipment/blog/commercial-laundry-equipment-pricing-guide-2025`,
  `${BASE}/equipment/blog/texas-commercial-laundry-equipment-guide-dallas-houston-austin`,
  // Core pages
  `${BASE}/`,
  `${BASE}/blog`,
  `${BASE}/funding-wizard`,
  `${BASE}/jobs`,
];

const ENGINES = [
  'https://www.bing.com/indexnow',
  'https://yandex.com/indexnow',
  'https://api.indexnow.org/indexnow',
];

async function submit() {
  const payload = {
    host: 'washbizhub.com',
    key: KEY,
    keyLocation: `${BASE}/${KEY}.txt`,
    urlList: URLS,
  };

  console.log(`Submitting ${URLS.length} URLs to IndexNow...\n`);

  for (const engine of ENGINES) {
    try {
      const res = await fetch(engine, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(payload),
      });
      const status = res.status;
      if (status === 200 || status === 202) {
        console.log(`✅ ${engine} → ${status} OK`);
      } else {
        const body = await res.text().catch(() => '');
        console.log(`⚠️  ${engine} → ${status} ${body.slice(0, 120)}`);
      }
    } catch (e) {
      console.log(`❌ ${engine} → ${e.message}`);
    }
  }

  console.log('\nURLs submitted:');
  URLS.forEach(u => console.log(' ', u));
}

submit();
