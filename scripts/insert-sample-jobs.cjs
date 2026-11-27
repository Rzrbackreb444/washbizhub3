const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
async function go() {
  const expires = new Date(); expires.setDate(expires.getDate() + 60);
  const client = await pool.connect();
  try {
    await client.query(`
      INSERT INTO community_jobs (title, job_type, description, store_name, city, state, compensation, compensation_type, contact_name, contact_email, contact_phone, requirements, status, featured, expires_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'active',true,$13)
    `, [
      'Certified Laundry Equipment Technician – Multi-Location',
      'technician',
      'Kremers Laundry Equipment is a regional Dexter-authorized distributor serving laundromats across Northwest Arkansas and surrounding states. We are seeking an experienced laundry equipment technician to join our growing service team. You will handle installation, preventive maintenance, and emergency service calls for commercial washers, dryers, payment systems, and ancillary equipment across our client locations. Full-time W2 with benefits, a company service vehicle, and industry-leading training from a third-generation laundromat family.',
      'Kremers Laundry Equipment',
      'Fayetteville', 'AR', '$28-$38/hr DOE', 'hourly',
      'Nick Kremers', 'nick@washbizhub.com', '479-883-4314',
      'Min 2 years commercial appliance or laundry equipment repair experience. Dexter factory certification a strong plus. Valid drivers license with clean record required. Ability to lift 75 lbs. EPA 608 certification preferred.',
      expires
    ]);
    console.log('Job 1 inserted: Kremers Laundry Equipment Technician (Fayetteville, AR)');

    await client.query(`
      INSERT INTO community_jobs (title, job_type, description, store_name, city, state, compensation, compensation_type, contact_name, contact_email, requirements, status, featured, expires_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'active',false,$12)
    `, [
      'Laundromat Attendant / WDF Operator – Full Time',
      'attendant',
      'WashBizHub community member seeking a reliable, customer-focused laundromat attendant for a busy coin-operated and wash-dry-fold laundromat in the Chicago south suburbs. Responsibilities include assisting customers with self-service machines, processing and completing WDF orders on time, maintaining a clean and welcoming store environment, handling cash and card transactions, and performing light equipment checks. Flexible scheduling available including weekend shifts. This is a great entry-level opportunity with room to grow into a management role for the right candidate.',
      'WashBizHub Community Listing',
      'Chicago', 'IL', '$17-$21/hr', 'hourly',
      'WashBizHub Jobs', 'jobs@washbizhub.com',
      'High school diploma or GED preferred. Prior customer service or retail experience helpful. Reliable transportation required. Must be available for at least one weekend day per week.',
      expires
    ]);
    console.log('Job 2 inserted: Chicago Laundromat Attendant / WDF Operator');

    const r = await client.query("SELECT id, title, featured, city, state FROM community_jobs ORDER BY created_at DESC LIMIT 5");
    console.log('\nAll community jobs:', r.rows);
  } finally {
    client.release();
    await pool.end();
  }
}
go().catch(e => { console.error(e.message); process.exit(1); });
