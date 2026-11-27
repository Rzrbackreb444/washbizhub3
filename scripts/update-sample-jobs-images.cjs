const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function go() {
  const client = await pool.connect();
  try {
    await client.query(`
      UPDATE community_jobs SET images = ARRAY[$1, $2]::text[]
      WHERE title = $3
    `, [
      '/attached_assets/aadvantage_marketing_dexter_dryer_1764781473596.jpg',
      '/attached_assets/big_dexter_laundromat_1765330833076.jpg',
      'Certified Laundry Equipment Technician – Multi-Location'
    ]);
    console.log('Updated: Kremers Equipment Technician job with 2 images');

    await client.query(`
      UPDATE community_jobs SET images = ARRAY[$1]::text[]
      WHERE title = $2
    `, [
      '/attached_assets/Commercial_WDF_(Wash-Dry-Fold)_Layout_1767866037465.png',
      'Laundromat Attendant / WDF Operator – Full Time'
    ]);
    console.log('Updated: Chicago WDF Attendant job with 1 image');

    const r = await client.query(
      'SELECT title, array_length(images, 1) AS img_count FROM community_jobs WHERE images IS NOT NULL ORDER BY created_at DESC'
    );
    console.log('\nJobs with images:');
    r.rows.forEach(row => console.log(`  ${row.title} -> ${row.img_count} image(s)`));
  } finally {
    client.release();
    await pool.end();
  }
}
go().catch(e => { console.error(e.message); process.exit(1); });
