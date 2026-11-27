const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const cities = [
  { slug: 'how-to-start-laundromat-albuquerque-new-mexico-2026', city: 'Albuquerque', st: 'NM', state: 'New Mexico', costLow: 150, costHigh: 450, roiLow: 25, roiHigh: 40 },
  { slug: 'how-to-start-laundromat-atlanta-georgia-2026', city: 'Atlanta', st: 'GA', state: 'Georgia', costLow: 200, costHigh: 600, roiLow: 22, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-austin-texas-2026', city: 'Austin', st: 'TX', state: 'Texas', costLow: 200, costHigh: 600, roiLow: 22, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-baltimore-maryland-2026', city: 'Baltimore', st: 'MD', state: 'Maryland', costLow: 200, costHigh: 550, roiLow: 22, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-boise-idaho-2026', city: 'Boise', st: 'ID', state: 'Idaho', costLow: 150, costHigh: 400, roiLow: 25, roiHigh: 40 },
  { slug: 'how-to-start-laundromat-charlotte-north-carolina-2026', city: 'Charlotte', st: 'NC', state: 'North Carolina', costLow: 200, costHigh: 550, roiLow: 22, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-chicago-illinois-2026', city: 'Chicago', st: 'IL', state: 'Illinois', costLow: 300, costHigh: 800, roiLow: 20, roiHigh: 35 },
  { slug: 'how-to-start-laundromat-cincinnati-ohio-2026', city: 'Cincinnati', st: 'OH', state: 'Ohio', costLow: 150, costHigh: 450, roiLow: 25, roiHigh: 40 },
  { slug: 'how-to-start-laundromat-cleveland-ohio-2026', city: 'Cleveland', st: 'OH', state: 'Ohio', costLow: 150, costHigh: 450, roiLow: 25, roiHigh: 40 },
  { slug: 'how-to-start-laundromat-columbus-ohio-2026', city: 'Columbus', st: 'OH', state: 'Ohio', costLow: 175, costHigh: 500, roiLow: 24, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-dallas-texas-2026', city: 'Dallas', st: 'TX', state: 'Texas', costLow: 200, costHigh: 600, roiLow: 22, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-denver-colorado-2026', city: 'Denver', st: 'CO', state: 'Colorado', costLow: 200, costHigh: 600, roiLow: 22, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-detroit-michigan-2026', city: 'Detroit', st: 'MI', state: 'Michigan', costLow: 150, costHigh: 450, roiLow: 25, roiHigh: 40 },
  { slug: 'how-to-start-laundromat-el-paso-texas-2026', city: 'El Paso', st: 'TX', state: 'Texas', costLow: 150, costHigh: 400, roiLow: 25, roiHigh: 40 },
  { slug: 'how-to-start-laundromat-fort-worth-texas-2026', city: 'Fort Worth', st: 'TX', state: 'Texas', costLow: 175, costHigh: 500, roiLow: 24, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-honolulu-hawaii-2026', city: 'Honolulu', st: 'HI', state: 'Hawaii', costLow: 300, costHigh: 750, roiLow: 20, roiHigh: 35 },
  { slug: 'how-to-start-laundromat-houston-texas-2026', city: 'Houston', st: 'TX', state: 'Texas', costLow: 200, costHigh: 600, roiLow: 22, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-indianapolis-indiana-2026', city: 'Indianapolis', st: 'IN', state: 'Indiana', costLow: 150, costHigh: 450, roiLow: 25, roiHigh: 40 },
  { slug: 'how-to-start-laundromat-jacksonville-florida-2026', city: 'Jacksonville', st: 'FL', state: 'Florida', costLow: 175, costHigh: 500, roiLow: 24, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-kansas-city-missouri-2026', city: 'Kansas City', st: 'MO', state: 'Missouri', costLow: 150, costHigh: 450, roiLow: 25, roiHigh: 40 },
  { slug: 'how-to-start-laundromat-las-vegas-nevada-2026', city: 'Las Vegas', st: 'NV', state: 'Nevada', costLow: 200, costHigh: 550, roiLow: 22, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-los-angeles-california-2026', city: 'Los Angeles', st: 'CA', state: 'California', costLow: 300, costHigh: 800, roiLow: 20, roiHigh: 35 },
  { slug: 'how-to-start-laundromat-louisville-kentucky-2026', city: 'Louisville', st: 'KY', state: 'Kentucky', costLow: 150, costHigh: 400, roiLow: 25, roiHigh: 40 },
  { slug: 'how-to-start-laundromat-memphis-tennessee-2026', city: 'Memphis', st: 'TN', state: 'Tennessee', costLow: 150, costHigh: 450, roiLow: 25, roiHigh: 40 },
  { slug: 'how-to-start-laundromat-miami-florida-2026', city: 'Miami', st: 'FL', state: 'Florida', costLow: 300, costHigh: 800, roiLow: 20, roiHigh: 35 },
  { slug: 'how-to-start-laundromat-milwaukee-wisconsin-2026', city: 'Milwaukee', st: 'WI', state: 'Wisconsin', costLow: 150, costHigh: 450, roiLow: 25, roiHigh: 40 },
  { slug: 'how-to-start-laundromat-minneapolis-minnesota-2026', city: 'Minneapolis', st: 'MN', state: 'Minnesota', costLow: 200, costHigh: 550, roiLow: 22, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-nashville-tennessee-2026', city: 'Nashville', st: 'TN', state: 'Tennessee', costLow: 200, costHigh: 550, roiLow: 22, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-new-orleans-louisiana-2026', city: 'New Orleans', st: 'LA', state: 'Louisiana', costLow: 175, costHigh: 500, roiLow: 24, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-new-york-city-2026', city: 'NYC', st: null, state: 'New York', costLow: 350, costHigh: 800, roiLow: 20, roiHigh: 35, specialTitle: 'How to Start a Laundromat in NYC (2026): Costs, ROI & Best Locations' },
  { slug: 'how-to-start-laundromat-oklahoma-city-oklahoma-2026', city: 'Oklahoma City', st: 'OK', state: 'Oklahoma', costLow: 150, costHigh: 400, roiLow: 25, roiHigh: 40 },
  { slug: 'how-to-start-laundromat-omaha-nebraska-2026', city: 'Omaha', st: 'NE', state: 'Nebraska', costLow: 150, costHigh: 400, roiLow: 25, roiHigh: 40 },
  { slug: 'how-to-start-laundromat-orlando-florida-2026', city: 'Orlando', st: 'FL', state: 'Florida', costLow: 200, costHigh: 550, roiLow: 22, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-philadelphia-pennsylvania-2026', city: 'Philadelphia', st: 'PA', state: 'Pennsylvania', costLow: 250, costHigh: 650, roiLow: 22, roiHigh: 36 },
  { slug: 'how-to-start-laundromat-phoenix-arizona-2026', city: 'Phoenix', st: 'AZ', state: 'Arizona', costLow: 200, costHigh: 550, roiLow: 22, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-pittsburgh-pennsylvania-2026', city: 'Pittsburgh', st: 'PA', state: 'Pennsylvania', costLow: 175, costHigh: 500, roiLow: 24, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-portland-oregon-2026', city: 'Portland', st: 'OR', state: 'Oregon', costLow: 200, costHigh: 600, roiLow: 22, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-raleigh-north-carolina-2026', city: 'Raleigh', st: 'NC', state: 'North Carolina', costLow: 175, costHigh: 500, roiLow: 24, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-sacramento-california-2026', city: 'Sacramento', st: 'CA', state: 'California', costLow: 200, costHigh: 600, roiLow: 22, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-salt-lake-city-utah-2026', city: 'Salt Lake City', st: 'UT', state: 'Utah', costLow: 175, costHigh: 500, roiLow: 24, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-san-antonio-texas-2026', city: 'San Antonio', st: 'TX', state: 'Texas', costLow: 175, costHigh: 500, roiLow: 24, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-san-diego-california-2026', city: 'San Diego', st: 'CA', state: 'California', costLow: 250, costHigh: 650, roiLow: 22, roiHigh: 36 },
  { slug: 'how-to-start-laundromat-san-francisco-california-2026', city: 'San Francisco', st: 'CA', state: 'California', costLow: 350, costHigh: 800, roiLow: 20, roiHigh: 35 },
  { slug: 'how-to-start-laundromat-san-jose-california-2026', city: 'San Jose', st: 'CA', state: 'California', costLow: 250, costHigh: 700, roiLow: 22, roiHigh: 36 },
  { slug: 'how-to-start-laundromat-seattle-washington-2026', city: 'Seattle', st: 'WA', state: 'Washington', costLow: 250, costHigh: 650, roiLow: 22, roiHigh: 36 },
  { slug: 'how-to-start-laundromat-st-louis-missouri-2026', city: 'St. Louis', st: 'MO', state: 'Missouri', costLow: 150, costHigh: 450, roiLow: 25, roiHigh: 40 },
  { slug: 'how-to-start-laundromat-tampa-florida-2026', city: 'Tampa', st: 'FL', state: 'Florida', costLow: 200, costHigh: 550, roiLow: 22, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-tucson-arizona-2026', city: 'Tucson', st: 'AZ', state: 'Arizona', costLow: 150, costHigh: 400, roiLow: 25, roiHigh: 40 },
  { slug: 'how-to-start-laundromat-virginia-beach-virginia-2026', city: 'Virginia Beach', st: 'VA', state: 'Virginia', costLow: 175, costHigh: 500, roiLow: 24, roiHigh: 38 },
  { slug: 'how-to-start-laundromat-washington-dc-2026', city: 'Washington', st: 'DC', state: 'D.C.', costLow: 300, costHigh: 750, roiLow: 20, roiHigh: 35, specialTitle: 'How to Start a Laundromat in Washington, DC (2026): Costs, ROI & Best Locations' },
];

async function main() {
  const client = await pool.connect();
  try {
    let updated = 0;
    for (const c of cities) {
      const metaTitle = c.specialTitle || `How to Start a Laundromat in ${c.city}, ${c.st} (2026): Costs, ROI & Best Locations`;

      const descCity = c.slug === 'how-to-start-laundromat-new-york-city-2026' ? 'New York City' : c.city;
      const metaDescription = `Expert guide: Start a laundromat in ${descCity}, ${c.state}. Startup costs from $${c.costLow}K-$${c.costHigh}K, top neighborhoods by CLEANBI grade, Dexter equipment packages, licensing, and projected ${c.roiLow}-${c.roiHigh}% ROI. By Nick Kremers.`;

      const result = await client.query(
        'UPDATE blog_posts SET meta_title = $1, meta_description = $2 WHERE slug = $3',
        [metaTitle, metaDescription, c.slug]
      );
      if (result.rowCount > 0) {
        console.log(`Updated: ${c.slug}`);
        updated++;
      } else {
        console.log(`NOT FOUND: ${c.slug}`);
      }
    }
    console.log(`\nDone. ${updated} of ${cities.length} posts updated.`);
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(err => { console.error(err); process.exit(1); });
