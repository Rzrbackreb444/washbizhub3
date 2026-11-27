/**
 * Submit pillar guides + new pages to Google Indexing API
 * Uses GOOGLE_SERVICE_ACCOUNT_JSON service account credentials
 * Google Indexing API quota: 200 requests/day per service account
 */

const jwt = require('jsonwebtoken');

const BASE_URL = 'https://washbizhub.com';

const URLS_TO_SUBMIT = [
  // 10 Pillar Guides
  '/blog/laundromat-equipment-guide-2026',
  '/blog/laundromat-financing-complete-guide-2026',
  '/blog/laundromat-valuation-methods-2026',
  '/blog/laundromat-operations-management-guide-2026',
  '/blog/wash-dry-fold-service-guide-2026',
  '/blog/laundromat-due-diligence-checklist-2026',
  '/blog/laundromat-marketing-strategies-2026',
  '/blog/commercial-laundry-water-heating-guide-2026',
  '/blog/laundromat-lease-negotiation-guide-2026',
  '/blog/laundromat-insurance-guide-2026',
  // ROK Financial guide
  '/blog/laundromat-business-loans-complete-guide-2026',
  // 4 newly-verified pages
  '/community',
  '/showcase',
  '/group-deals',
  '/kremers-laundry-equipment',
].map(p => BASE_URL + p);

async function getAccessToken() {
  const serviceAccountJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!serviceAccountJson) throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON not set');

  const credentials = JSON.parse(serviceAccountJson);
  let { client_email, private_key } = credentials;
  private_key = private_key.replace(/\\n/g, '\n');

  console.log(`Using service account: ${client_email}`);

  const now = Math.floor(Date.now() / 1000);
  const jwtToken = jwt.sign(
    {
      iss: client_email,
      scope: 'https://www.googleapis.com/auth/indexing',
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now,
    },
    private_key,
    { algorithm: 'RS256' }
  );

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwtToken,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OAuth2 token exchange failed (${res.status}): ${text}`);
  }

  const data = await res.json();
  if (!data.access_token) throw new Error('No access_token in response');
  return data.access_token;
}

async function submitUrl(url, accessToken) {
  const res = await fetch('https://indexing.googleapis.com/v3/urlNotifications:publish', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ url, type: 'URL_UPDATED' }),
  });

  const data = await res.json();
  if (res.ok) {
    return { success: true, status: res.status };
  } else {
    return { success: false, status: res.status, error: data.error?.message || JSON.stringify(data) };
  }
}

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function main() {
  console.log(`\nGoogle Indexing API — submitting ${URLS_TO_SUBMIT.length} URLs\n`);

  let accessToken;
  try {
    accessToken = await getAccessToken();
    console.log('OAuth2 token obtained\n');
  } catch (err) {
    console.error('FATAL: Could not get OAuth2 token:', err.message);
    process.exit(1);
  }

  let succeeded = 0;
  let failed = 0;

  for (const url of URLS_TO_SUBMIT) {
    const result = await submitUrl(url, accessToken);
    if (result.success) {
      console.log(`✅ ${result.status}  ${url}`);
      succeeded++;
    } else {
      console.log(`❌ ${result.status}  ${url}  — ${result.error}`);
      failed++;
    }
    // Google Indexing API: stay well under rate limits
    await sleep(300);
  }

  console.log(`\nDone: ${succeeded} submitted, ${failed} failed`);
  console.log('Google will crawl and index these URLs within 24-48 hours.');
}

main().catch(err => {
  console.error('Script error:', err);
  process.exit(1);
});
