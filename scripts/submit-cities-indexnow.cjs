const ALL_CITY_SLUGS = [
  'how-to-start-laundromat-houston-texas-2026',
  'how-to-start-laundromat-chicago-illinois-2026',
  'how-to-start-laundromat-los-angeles-california-2026',
  'how-to-start-laundromat-dallas-texas-2026',
  'how-to-start-laundromat-atlanta-georgia-2026',
  'how-to-start-laundromat-miami-florida-2026',
  'how-to-start-laundromat-phoenix-arizona-2026',
  'how-to-start-laundromat-philadelphia-pennsylvania-2026',
  'how-to-start-laundromat-san-antonio-texas-2026',
  'how-to-start-laundromat-new-york-city-2026',
  'how-to-start-laundromat-denver-colorado-2026',
  'how-to-start-laundromat-seattle-washington-2026',
  'how-to-start-laundromat-detroit-michigan-2026',
  'how-to-start-laundromat-charlotte-north-carolina-2026',
  'how-to-start-laundromat-nashville-tennessee-2026',
  'how-to-start-laundromat-las-vegas-nevada-2026',
  'how-to-start-laundromat-san-diego-california-2026',
  'how-to-start-laundromat-minneapolis-minnesota-2026',
  'how-to-start-laundromat-austin-texas-2026',
  'how-to-start-laundromat-tampa-florida-2026',
  'how-to-start-laundromat-portland-oregon-2026',
  'how-to-start-laundromat-san-francisco-california-2026',
  'how-to-start-laundromat-indianapolis-indiana-2026',
  'how-to-start-laundromat-columbus-ohio-2026',
  'how-to-start-laundromat-jacksonville-florida-2026',
  'how-to-start-laundromat-memphis-tennessee-2026',
  'how-to-start-laundromat-baltimore-maryland-2026',
  'how-to-start-laundromat-milwaukee-wisconsin-2026',
  'how-to-start-laundromat-oklahoma-city-oklahoma-2026',
  'how-to-start-laundromat-louisville-kentucky-2026',
  'how-to-start-laundromat-raleigh-north-carolina-2026',
  'how-to-start-laundromat-tucson-arizona-2026',
  'how-to-start-laundromat-cleveland-ohio-2026',
  'how-to-start-laundromat-kansas-city-missouri-2026',
  'how-to-start-laundromat-st-louis-missouri-2026',
  'how-to-start-laundromat-virginia-beach-virginia-2026',
  'how-to-start-laundromat-sacramento-california-2026',
  'how-to-start-laundromat-washington-dc-2026',
  'how-to-start-laundromat-new-orleans-louisiana-2026',
  'how-to-start-laundromat-orlando-florida-2026',
  'how-to-start-laundromat-pittsburgh-pennsylvania-2026',
  'how-to-start-laundromat-cincinnati-ohio-2026',
  'how-to-start-laundromat-honolulu-hawaii-2026',
  'how-to-start-laundromat-salt-lake-city-utah-2026',
  'how-to-start-laundromat-san-jose-california-2026',
  'how-to-start-laundromat-el-paso-texas-2026',
  'how-to-start-laundromat-albuquerque-new-mexico-2026',
  'how-to-start-laundromat-omaha-nebraska-2026',
  'how-to-start-laundromat-fort-worth-texas-2026',
  'how-to-start-laundromat-boise-idaho-2026',
];

const INDEXNOW_KEY = 'washbizhub2024indexnow';
const BASE_URL = 'https://washbizhub.com';

const urls = [
  ...ALL_CITY_SLUGS.map(slug => `${BASE_URL}/blog/${slug}`),
  `${BASE_URL}/blog/laundromat-equipment-dexter-vs-speed-queen-guide-2026`,
  `${BASE_URL}/superstore`,
];

const ENDPOINTS = [
  'https://api.indexnow.org/indexnow',
  'https://www.bing.com/indexnow',
  'https://yandex.com/indexnow',
];

async function submit() {
  const payload = {
    host: 'washbizhub.com',
    key: INDEXNOW_KEY,
    urlList: urls
  };

  console.log(`Submitting ${urls.length} city guide URLs to IndexNow...\n`);

  for (const endpoint of ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      console.log(`${endpoint}: ${res.status} ${res.statusText}`);
    } catch (error) {
      console.error(`${endpoint}: FAILED -`, error.message);
    }
  }

  console.log(`\nDone! Submitted ${urls.length} URLs.`);
}

submit().catch(console.error);
