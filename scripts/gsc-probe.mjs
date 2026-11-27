import { google } from 'googleapis';
const creds = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
console.log('SA email:', creds.client_email);
const auth = new google.auth.JWT(
  creds.client_email, undefined, creds.private_key,
  ['https://www.googleapis.com/auth/webmasters', 'https://www.googleapis.com/auth/indexing'],
);
const sc = google.searchconsole({ version: 'v1', auth });
try {
  const sites = await sc.sites.list();
  console.log('Verified sites:');
  for (const s of sites.data.siteEntry || []) console.log(' ', s.siteUrl, '(' + s.permissionLevel + ')');
} catch (e) { console.log('ERROR:', e?.message); }
