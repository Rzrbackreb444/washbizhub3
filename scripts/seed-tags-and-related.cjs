'use strict';

const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// ── State/region lookup ───────────────────────────────────────────────────
const STATE_INFO = {
  'alabama': { abbr: 'alabama', region: 'south' },
  'alaska': { abbr: 'alaska', region: 'west' },
  'arizona': { abbr: 'arizona', region: 'west' },
  'arkansas': { abbr: 'arkansas', region: 'south' },
  'california': { abbr: 'california', region: 'west' },
  'colorado': { abbr: 'colorado', region: 'west' },
  'connecticut': { abbr: 'connecticut', region: 'northeast' },
  'delaware': { abbr: 'delaware', region: 'northeast' },
  'florida': { abbr: 'florida', region: 'south' },
  'georgia': { abbr: 'georgia', region: 'south' },
  'hawaii': { abbr: 'hawaii', region: 'west' },
  'idaho': { abbr: 'idaho', region: 'west' },
  'illinois': { abbr: 'illinois', region: 'midwest' },
  'indiana': { abbr: 'indiana', region: 'midwest' },
  'iowa': { abbr: 'iowa', region: 'midwest' },
  'kansas': { abbr: 'kansas', region: 'midwest' },
  'kentucky': { abbr: 'kentucky', region: 'south' },
  'louisiana': { abbr: 'louisiana', region: 'south' },
  'maine': { abbr: 'maine', region: 'northeast' },
  'maryland': { abbr: 'maryland', region: 'northeast' },
  'massachusetts': { abbr: 'massachusetts', region: 'northeast' },
  'michigan': { abbr: 'michigan', region: 'midwest' },
  'minnesota': { abbr: 'minnesota', region: 'midwest' },
  'mississippi': { abbr: 'mississippi', region: 'south' },
  'missouri': { abbr: 'missouri', region: 'midwest' },
  'montana': { abbr: 'montana', region: 'west' },
  'nebraska': { abbr: 'nebraska', region: 'midwest' },
  'nevada': { abbr: 'nevada', region: 'west' },
  'new-hampshire': { abbr: 'new-hampshire', region: 'northeast' },
  'new-jersey': { abbr: 'new-jersey', region: 'northeast' },
  'new-mexico': { abbr: 'new-mexico', region: 'west' },
  'new-york': { abbr: 'new-york', region: 'northeast' },
  'north-carolina': { abbr: 'north-carolina', region: 'south' },
  'north-dakota': { abbr: 'north-dakota', region: 'midwest' },
  'ohio': { abbr: 'ohio', region: 'midwest' },
  'oklahoma': { abbr: 'oklahoma', region: 'south' },
  'oregon': { abbr: 'oregon', region: 'west' },
  'pennsylvania': { abbr: 'pennsylvania', region: 'northeast' },
  'rhode-island': { abbr: 'rhode-island', region: 'northeast' },
  'south-carolina': { abbr: 'south-carolina', region: 'south' },
  'south-dakota': { abbr: 'south-dakota', region: 'midwest' },
  'tennessee': { abbr: 'tennessee', region: 'south' },
  'texas': { abbr: 'texas', region: 'south' },
  'utah': { abbr: 'utah', region: 'west' },
  'vermont': { abbr: 'vermont', region: 'northeast' },
  'virginia': { abbr: 'virginia', region: 'south' },
  'washington': { abbr: 'washington', region: 'west' },
  'washington-dc': { abbr: 'washington-dc', region: 'northeast' },
  'west-virginia': { abbr: 'west-virginia', region: 'south' },
  'wisconsin': { abbr: 'wisconsin', region: 'midwest' },
  'wyoming': { abbr: 'wyoming', region: 'west' },
};

// ── CITY SLUG → city name ─────────────────────────────────────────────────
const CITY_KEYWORDS = [
  'houston','chicago','los-angeles','dallas','atlanta','miami','phoenix',
  'philadelphia','san-antonio','new-york-city','new-york','charlotte','baltimore',
  'minneapolis','pittsburgh','louisville','raleigh','portland','austin',
  'washington-dc','san-diego','omaha','denver','seattle','boston','detroit',
  'nashville','memphis','oklahoma-city','louisville','las-vegas','sacramento',
  'kansas-city','columbus','indianapolis','jacksonville','san-francisco',
  'el-paso','albuquerque','tucson','fresno','mesa','long-beach','omaha',
  'colorado-springs','raleigh','virginia-beach','miami','oakland','minneapolis',
  'tulsa','wichita','new-orleans','arlington','bakersfield','honolulu',
  'anaheim','aurora','santa-ana','corpus-christi','riverside','lexington',
  'stockton','henderson','saint-paul','st-paul','cincinnati','anchorage',
  'greensboro','plano','newark','toledo','lincoln','orlando','jersey-city',
  'laredo','madison','durham','lubbock','winston-salem','garland','norfolk',
  'reno','scottsdale','chandler','baton-rouge','des-moines','spokane',
  'birmingham','fremont','richmond','san-bernardino','rochester','gilbert',
  'tacoma','huntington-beach','irving','glendale','madison','grand-rapids',
  'fort-worth','shreveport','montgomery','jackson','salt-lake-city','tampa',
  'buffalo','portland','columbus','providence','fayetteville','springfield',
  'fort-lauderdale','akron','cape-coral','mobile','huntsville','little-rock',
  'knoxville','worcester','peoria','oxnard','augusta','sioux-falls',
];

// ── Category → base tags ──────────────────────────────────────────────────
const CATEGORY_TAGS = {
  'Guides':                ['guide', 'laundromat', '2026'],
  'Laundromat Guides':     ['guide', 'laundromat', 'how-to'],
  'Due Diligence':         ['due-diligence', 'buying', 'checklist'],
  'Education':             ['education', 'cleanbi', 'scoring'],
  'Industry Insights':     ['industry', 'market-data', 'trends'],
  'Industry News':         ['news', 'industry', 'trends'],
  'Location Analysis':     ['location', 'cleanbi', 'market-analysis'],
  'Location Intelligence': ['location', 'cleanbi', 'demographics'],
  'Product Features':      ['platform', 'washbizhub', 'tools'],
  'Tutorials':             ['how-to', 'tutorial', 'walkthrough'],
  'real_estate':           ['real-estate', 'investment', 'property', 'market-analysis'],
  'sba_financing':         ['financing', 'sba-loan', 'funding', 'startup-funding'],
  'business_scoring':      ['cleanbi', 'location-analysis', 'scoring', 'investment'],
  'atm_placement':         ['atm', 'passive-income', 'revenue', 'investment'],
  'dexter_equipment':      ['equipment', 'dexter', 'commercial-laundry', 'washers'],
  'startup_funding':       ['funding', 'startup', 'financing', 'capital'],
  'equipment':             ['equipment', 'commercial-laundry', 'washers', 'dryers'],
  'laundromat':            ['laundromat', 'coin-laundry', 'business'],
  'business_financing':    ['financing', 'business-loan', 'capital'],
  'general':               ['laundromat', 'business', 'industry'],
  'operations':            ['operations', 'management', 'efficiency'],
  'finance':               ['finance', 'accounting', 'roi'],
  'valuation':             ['valuation', 'appraisal', 'worth'],
  'buying':                ['buying', 'acquisition', 'due-diligence'],
  'sponsored_content':     ['sponsored', 'partner'],
};

// ── Subcategory → additional tags ────────────────────────────────────────
const SUBCATEGORY_TAGS = {
  'startup':     ['startup', 'how-to', 'city-guide', 'new-laundromat', 'opening'],
  'equipment':   ['equipment', 'dexter', 'washers', 'dryers', 'roi', 'commercial-laundry'],
  'financing':   ['financing', 'sba', 'funding', 'capital', 'loan'],
  'operations':  ['operations', 'management', 'staffing', 'efficiency'],
  'services':    ['wash-dry-fold', 'wdf', 'drop-off-laundry', 'services'],
  'Selling':     ['selling', 'marketplace', 'exit-strategy', 'brokers'],
  'Valuation':   ['valuation', 'appraisal', 'selling', 'worth'],
  'buying':      ['buying', 'acquisition', 'due-diligence', 'investment'],
  'insurance':   ['insurance', 'risk', 'liability'],
  'lease':       ['lease', 'real-estate', 'negotiation'],
  'marketing':   ['marketing', 'seo', 'google', 'growth'],
  'water':       ['water-heating', 'utilities', 'energy'],
  'due-diligence': ['due-diligence', 'checklist', 'buying'],
};

// ── Slug keyword → tags ───────────────────────────────────────────────────
const SLUG_KEYWORD_TAGS = {
  'valuation':         ['valuation', 'appraisal', 'worth', 'selling'],
  'due-diligence':     ['due-diligence', 'buying', 'checklist'],
  'equipment':         ['equipment', 'washers', 'dryers', 'dexter'],
  'financing':         ['financing', 'loan', 'funding', 'capital'],
  'marketing':         ['marketing', 'growth', 'seo', 'google'],
  'insurance':         ['insurance', 'liability', 'coverage'],
  'lease':             ['lease', 'real-estate', 'commercial-lease'],
  'water-heating':     ['water-heating', 'utilities', 'energy-efficiency'],
  'water-heater':      ['water-heating', 'utilities', 'energy-efficiency'],
  'operations':        ['operations', 'management', 'efficiency'],
  'wash-dry-fold':     ['wash-dry-fold', 'wdf', 'services'],
  'wdf':               ['wash-dry-fold', 'wdf', 'services'],
  'management':        ['management', 'operations', 'efficiency'],
  'startup':           ['startup', 'opening', 'new-laundromat'],
  'start-a-laundromat':['startup', 'opening', 'how-to'],
  'how-to-start':      ['startup', 'how-to', 'opening'],
  'sell-laundromat':   ['selling', 'marketplace', 'exit-strategy'],
  'buy-laundromat':    ['buying', 'acquisition', 'investment'],
  'sba':               ['sba-loan', 'financing', 'government-loan'],
  'roi':               ['roi', 'return-on-investment', 'profitability'],
  'cleanbi':           ['cleanbi', 'location-analysis', 'scoring'],
  'atm':               ['atm', 'passive-income', 'ancillary-revenue'],
  'dexter':            ['dexter', 'equipment', 'commercial-laundry'],
  'speed-queen':       ['speed-queen', 'equipment', 'commercial-laundry'],
  'coin-laundry':      ['coin-laundry', 'laundromat', 'vended'],
  'real-estate':       ['real-estate', 'property', 'investment'],
  'checklist':         ['checklist', 'due-diligence', 'guide'],
  'profit':            ['profitability', 'roi', 'revenue'],
  'revenue':           ['revenue', 'income', 'profitability'],
  'pricing':           ['pricing', 'strategy', 'revenue'],
  'opening':           ['opening', 'startup', 'grand-opening'],
  'permit':            ['permits', 'licensing', 'compliance'],
  'license':           ['licensing', 'permits', 'compliance'],
  'staffing':          ['staffing', 'employees', 'management'],
  'security':          ['security', 'safety', 'surveillance'],
  'iot':               ['iot', 'technology', 'automation'],
  'pos':               ['pos', 'technology', 'payments'],
  'route':             ['route-optimization', 'operations'],
  'brand':             ['branding', 'marketing'],
  'franchise':         ['franchise', 'business-model'],
  'broker':            ['brokers', 'selling', 'marketplace'],
  'funding':           ['funding', 'capital', 'financing'],
  '2026':              ['2026'],
  '2025':              ['2025'],
};

// ── Build tags for a single post ──────────────────────────────────────────
function buildTags(post) {
  const tagSet = new Set();

  // Always add 'laundromat' as the foundation tag
  tagSet.add('laundromat');

  // Category tags
  const catTags = CATEGORY_TAGS[post.category] || ['laundromat', 'business'];
  catTags.forEach(t => tagSet.add(t));

  // Subcategory tags
  if (post.subcategory) {
    const subTags = SUBCATEGORY_TAGS[post.subcategory] || [];
    subTags.forEach(t => tagSet.add(t));
  }

  const slug = (post.slug || '').toLowerCase();
  const title = (post.title || '').toLowerCase();
  const combined = slug + ' ' + title;

  // Slug keyword matching
  for (const [keyword, tags] of Object.entries(SLUG_KEYWORD_TAGS)) {
    if (combined.includes(keyword)) {
      tags.forEach(t => tagSet.add(t));
    }
  }

  // City detection
  for (const city of CITY_KEYWORDS) {
    if (slug.includes(city)) {
      tagSet.add(city.replace(/-/g, '-'));
      tagSet.add('city-guide');
      break;
    }
  }

  // State detection
  for (const [stateName, info] of Object.entries(STATE_INFO)) {
    if (slug.includes(stateName) || combined.includes(stateName.replace(/-/g, ' '))) {
      tagSet.add(info.abbr);
      tagSet.add(info.region);
      break;
    }
  }

  // ATM content
  if (slug.includes('atm') || post.category === 'atm_placement') {
    tagSet.add('atm');
    tagSet.add('passive-income');
    tagSet.add('ancillary-revenue');
  }

  // Dexter / equipment
  if (slug.includes('dexter') || post.category === 'dexter_equipment') {
    tagSet.add('dexter');
    tagSet.add('equipment');
    tagSet.add('aadvantage');
  }

  // SBA / financing
  if (slug.includes('sba') || post.category === 'sba_financing') {
    tagSet.add('sba-loan');
    tagSet.add('financing');
  }

  // Selling guides
  if (slug.startsWith('sell-laundromat-') || post.subcategory === 'Selling') {
    tagSet.add('selling');
    tagSet.add('exit-strategy');
    tagSet.add('brokers');
    tagSet.add('marketplace');
  }

  // Real estate
  if (post.category === 'real_estate') {
    tagSet.add('real-estate');
    tagSet.add('property');
    tagSet.add('investment');
  }

  // Ensure pillar guides have extra SEO tags
  if (slug.includes('complete-guide') || slug.includes('ultimate-guide')) {
    tagSet.add('complete-guide');
    tagSet.add('resource');
  }

  // Year tag
  if (combined.includes('2026')) tagSet.add('2026');
  if (combined.includes('2025')) tagSet.add('2025');

  return [...tagSet].filter(Boolean).slice(0, 20); // max 20 tags per post
}

// ── Compute related posts (by tag overlap) ────────────────────────────────
function computeRelated(post, allPosts, tagMap) {
  const myTags = new Set(tagMap[post.id] || []);
  if (myTags.size === 0) return [];

  const scored = allPosts
    .filter(p => p.id !== post.id)
    .map(p => {
      const theirTags = new Set(tagMap[p.id] || []);
      let overlap = 0;
      for (const t of myTags) if (theirTags.has(t)) overlap++;
      // Bonus for same category
      if (p.category === post.category) overlap += 2;
      // Bonus for same subcategory
      if (p.subcategory && p.subcategory === post.subcategory) overlap += 3;
      return { id: p.id, slug: p.slug, score: overlap };
    })
    .filter(p => p.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(p => p.id);

  return scored;
}

async function main() {
  console.log('📖 Fetching all blog posts...');
  const { rows: posts } = await pool.query(
    `SELECT id, slug, title, category, subcategory FROM blog_posts ORDER BY created_at`
  );
  console.log(`Found ${posts.length} blog posts.`);

  // Step 1: Build tags for every post
  console.log('\n🏷️  Building tags...');
  const tagMap = {};
  for (const post of posts) {
    tagMap[post.id] = buildTags(post);
  }

  // Step 2: Compute related posts
  console.log('🔗 Computing related posts...');
  const relatedMap = {};
  for (const post of posts) {
    relatedMap[post.id] = computeRelated(post, posts, tagMap);
  }

  // Step 3: Batch update
  console.log('💾 Updating database...');
  let updated = 0;
  const BATCH = 50;

  for (let i = 0; i < posts.length; i += BATCH) {
    const batch = posts.slice(i, i + BATCH);
    await Promise.all(batch.map(post =>
      pool.query(
        `UPDATE blog_posts SET tags = $1, related_posts = $2, updated_at = NOW() WHERE id = $3`,
        [
          JSON.stringify(tagMap[post.id]),
          JSON.stringify(relatedMap[post.id]),
          post.id,
        ]
      )
    ));
    updated += batch.length;
    process.stdout.write(`\r  Updated ${updated}/${posts.length} posts...`);
  }

  console.log(`\n\n✅ Done! ${posts.length} posts updated with tags and related posts.`);

  // Step 4: Print tag distribution summary
  const allTags = {};
  for (const tags of Object.values(tagMap)) {
    for (const t of tags) {
      allTags[t] = (allTags[t] || 0) + 1;
    }
  }
  const topTags = Object.entries(allTags)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 30);

  console.log('\n📊 Top 30 tags:');
  topTags.forEach(([tag, count]) => {
    console.log(`  ${tag.padEnd(30)} ${count} posts`);
  });

  await pool.end();
}

main().catch(err => {
  console.error('❌ Error:', err.message);
  pool.end();
  process.exit(1);
});
