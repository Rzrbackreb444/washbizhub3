const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const ALL_CITIES = [
  { slug: 'how-to-start-laundromat-houston-texas-2026', label: 'Houston, TX' },
  { slug: 'how-to-start-laundromat-chicago-illinois-2026', label: 'Chicago, IL' },
  { slug: 'how-to-start-laundromat-los-angeles-california-2026', label: 'Los Angeles, CA' },
  { slug: 'how-to-start-laundromat-dallas-texas-2026', label: 'Dallas, TX' },
  { slug: 'how-to-start-laundromat-atlanta-georgia-2026', label: 'Atlanta, GA' },
  { slug: 'how-to-start-laundromat-miami-florida-2026', label: 'Miami, FL' },
  { slug: 'how-to-start-laundromat-phoenix-arizona-2026', label: 'Phoenix, AZ' },
  { slug: 'how-to-start-laundromat-philadelphia-pennsylvania-2026', label: 'Philadelphia, PA' },
  { slug: 'how-to-start-laundromat-san-antonio-texas-2026', label: 'San Antonio, TX' },
  { slug: 'how-to-start-laundromat-new-york-city-2026', label: 'New York, NY' },
  { slug: 'how-to-start-laundromat-denver-colorado-2026', label: 'Denver, CO' },
  { slug: 'how-to-start-laundromat-seattle-washington-2026', label: 'Seattle, WA' },
  { slug: 'how-to-start-laundromat-detroit-michigan-2026', label: 'Detroit, MI' },
  { slug: 'how-to-start-laundromat-charlotte-north-carolina-2026', label: 'Charlotte, NC' },
  { slug: 'how-to-start-laundromat-nashville-tennessee-2026', label: 'Nashville, TN' },
  { slug: 'how-to-start-laundromat-las-vegas-nevada-2026', label: 'Las Vegas, NV' },
  { slug: 'how-to-start-laundromat-san-diego-california-2026', label: 'San Diego, CA' },
  { slug: 'how-to-start-laundromat-minneapolis-minnesota-2026', label: 'Minneapolis, MN' },
  { slug: 'how-to-start-laundromat-austin-texas-2026', label: 'Austin, TX' },
  { slug: 'how-to-start-laundromat-tampa-florida-2026', label: 'Tampa, FL' },
  { slug: 'how-to-start-laundromat-portland-oregon-2026', label: 'Portland, OR' },
  { slug: 'how-to-start-laundromat-san-francisco-california-2026', label: 'San Francisco, CA' },
  { slug: 'how-to-start-laundromat-indianapolis-indiana-2026', label: 'Indianapolis, IN' },
  { slug: 'how-to-start-laundromat-columbus-ohio-2026', label: 'Columbus, OH' },
  { slug: 'how-to-start-laundromat-jacksonville-florida-2026', label: 'Jacksonville, FL' },
  { slug: 'how-to-start-laundromat-memphis-tennessee-2026', label: 'Memphis, TN' },
  { slug: 'how-to-start-laundromat-baltimore-maryland-2026', label: 'Baltimore, MD' },
  { slug: 'how-to-start-laundromat-milwaukee-wisconsin-2026', label: 'Milwaukee, WI' },
  { slug: 'how-to-start-laundromat-oklahoma-city-oklahoma-2026', label: 'Oklahoma City, OK' },
  { slug: 'how-to-start-laundromat-louisville-kentucky-2026', label: 'Louisville, KY' },
  { slug: 'how-to-start-laundromat-raleigh-north-carolina-2026', label: 'Raleigh, NC' },
  { slug: 'how-to-start-laundromat-tucson-arizona-2026', label: 'Tucson, AZ' },
  { slug: 'how-to-start-laundromat-cleveland-ohio-2026', label: 'Cleveland, OH' },
  { slug: 'how-to-start-laundromat-kansas-city-missouri-2026', label: 'Kansas City, MO' },
  { slug: 'how-to-start-laundromat-st-louis-missouri-2026', label: 'St. Louis, MO' },
  { slug: 'how-to-start-laundromat-virginia-beach-virginia-2026', label: 'Virginia Beach, VA' },
  { slug: 'how-to-start-laundromat-sacramento-california-2026', label: 'Sacramento, CA' },
  { slug: 'how-to-start-laundromat-washington-dc-2026', label: 'Washington, DC' },
  { slug: 'how-to-start-laundromat-new-orleans-louisiana-2026', label: 'New Orleans, LA' },
  { slug: 'how-to-start-laundromat-orlando-florida-2026', label: 'Orlando, FL' },
  { slug: 'how-to-start-laundromat-pittsburgh-pennsylvania-2026', label: 'Pittsburgh, PA' },
  { slug: 'how-to-start-laundromat-cincinnati-ohio-2026', label: 'Cincinnati, OH' },
  { slug: 'how-to-start-laundromat-honolulu-hawaii-2026', label: 'Honolulu, HI' },
  { slug: 'how-to-start-laundromat-salt-lake-city-utah-2026', label: 'Salt Lake City, UT' },
  { slug: 'how-to-start-laundromat-san-jose-california-2026', label: 'San Jose, CA' },
  { slug: 'how-to-start-laundromat-el-paso-texas-2026', label: 'El Paso, TX' },
  { slug: 'how-to-start-laundromat-albuquerque-new-mexico-2026', label: 'Albuquerque, NM' },
  { slug: 'how-to-start-laundromat-omaha-nebraska-2026', label: 'Omaha, NE' },
  { slug: 'how-to-start-laundromat-fort-worth-texas-2026', label: 'Fort Worth, TX' },
  { slug: 'how-to-start-laundromat-boise-idaho-2026', label: 'Boise, ID' },
];

function buildCrossLinksHtml(currentSlug) {
  const others = ALL_CITIES.filter(c => c.slug !== currentSlug);
  const links = others.map(c =>
    `<a href="/blog/${c.slug}" style="color: #C8A661; text-decoration: none; background: rgba(200,166,97,0.1); padding: 8px 16px; border-radius: 8px; border: 1px solid rgba(200,166,97,0.2); font-weight: 600;">${c.label} &rarr;</a>`
  ).join('');
  return `<div style="background: linear-gradient(135deg, rgba(200,166,97,0.08) 0%, rgba(9,21,43,0.95) 100%); border: 1px solid rgba(200,166,97,0.2); border-radius: 12px; padding: 24px; margin: 32px 0;">
  <h3 style="color: #C8A661; margin: 0 0 12px 0; font-size: 18px;">Explore Other City Guides</h3>
  <p style="color: rgba(255,255,255,0.6); margin: 0 0 16px 0; font-size: 14px;">City-by-city startup guides with local market data, costs, and regulations:</p>
  <div style="display: flex; flex-wrap: wrap; gap: 12px;">${links}</div>
</div>`;
}

async function updateCrossLinks() {
  const client = await pool.connect();
  try {
    let updated = 0;
    let skipped = 0;

    for (const city of ALL_CITIES) {
      const result = await client.query(
        'SELECT id, content FROM blog_posts WHERE slug = $1',
        [city.slug]
      );

      if (result.rows.length === 0) {
        console.log(`SKIP: ${city.slug} not found in database`);
        skipped++;
        continue;
      }

      const post = result.rows[0];
      let content = post.content;

      const oldCrossLinksStart = content.indexOf('<div style="background: linear-gradient(135deg, rgba(200,166,97,0.08)');
      if (oldCrossLinksStart !== -1) {
        const closingDiv = '</div>\n</div>';
        const oldCrossLinksEnd = content.indexOf(closingDiv, oldCrossLinksStart);
        if (oldCrossLinksEnd !== -1) {
          content = content.substring(0, oldCrossLinksStart) + content.substring(oldCrossLinksEnd + closingDiv.length);
        }
      }

      const newCrossLinks = buildCrossLinksHtml(city.slug);
      content = content.trimEnd() + '\n\n' + newCrossLinks;

      await client.query(
        'UPDATE blog_posts SET content = $1 WHERE id = $2',
        [content, post.id]
      );

      updated++;
      console.log(`UPDATED: ${city.label} (${city.slug})`);
    }

    console.log(`\nDone! Updated ${updated} posts, skipped ${skipped}`);
  } finally {
    client.release();
    await pool.end();
  }
}

updateCrossLinks().catch(console.error);
