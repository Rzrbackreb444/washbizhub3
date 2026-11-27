const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function run() {
  const client = await pool.connect();
  try {
    const existing = await client.query(
      "SELECT id FROM community_jobs WHERE store_name IN ('AAdvantage Laundry Systems', 'WashBizHub') LIMIT 2"
    );
    if (existing.rows.length >= 2) {
      console.log('Sample listings already exist, skipping.');
      return;
    }

    const expires = new Date();
    expires.setDate(expires.getDate() + 90);
    const expiresISO = expires.toISOString();

    // 1) AAdvantage Laundry Systems — Lead Service Technician
    await client.query(`
      INSERT INTO community_jobs
        (title, job_type, description, store_name, city, state,
         compensation, compensation_type,
         contact_name, contact_email, contact_phone,
         requirements, images, status, featured, expires_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
    `, [
      'Lead Commercial Laundry Service Technician',
      'technician',
      `AAdvantage Laundry Systems — Authorized Dexter & Continental Girbau Distributor — is hiring an experienced Lead Service Technician.

We install, service, and support commercial laundry equipment across the region including washers, dryers, and payment systems for laundromats, multi-housing, and on-premise laundry facilities.

WHAT YOU'LL DO:
• Diagnose and repair commercial washers and dryers (Dexter, Continental Girbau, Electrolux)
• Perform preventive maintenance and equipment inspections
• Complete new equipment installations and commissioning
• Respond to service calls throughout the service territory
• Maintain parts inventory in your service vehicle
• Communicate with customers and document service reports

WHY JOIN US:
• Work with the best laundry equipment brands in the industry
• Competitive pay + overtime opportunities
• Company service vehicle, tools, and uniforms provided
• Ongoing manufacturer training and certifications paid by company
• Medical, dental, vision benefits
• Paid vacation and holidays
• Career growth — we promote from within`,
      'AAdvantage Laundry Systems',
      'Rogers',
      'AR',
      '$28 – $40/hr DOE',
      'hourly',
      'Nick Kremers',
      'info@washbizhub.com',
      null,
      `• 3+ years commercial appliance or laundry equipment repair experience
• Ability to read wiring diagrams and troubleshoot electrical/mechanical systems
• Valid driver's license with clean driving record
• Ability to lift 75+ lbs and work in a variety of environments
• Strong customer service communication skills
• Experience with Dexter, Continental, Electrolux, or Speed Queen preferred`,
      null,
      'active',
      true,
      expiresISO
    ]);
    console.log('Created: AAdvantage Laundry Systems technician listing');

    // 2) WashBizHub / Westover area — Operations Manager
    await client.query(`
      INSERT INTO community_jobs
        (title, job_type, description, store_name, city, state,
         compensation, compensation_type,
         contact_name, contact_email, contact_phone,
         requirements, images, status, featured, expires_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
    `, [
      'Laundromat Operations Manager — Help Wanted',
      'manager',
      `Busy, established laundromat in the Greater Morgantown area is looking for a reliable Operations Manager to oversee daily store operations.

This is an excellent opportunity for someone who wants to grow into ownership — the current owners are semi-retired and looking for a trusted manager who can take on more responsibility.

THE ROLE:
• Manage daily laundromat operations (open/close, cleaning, supply ordering)
• Oversee 2-3 part-time attendants (scheduling, training, accountability)
• Handle customer service and resolve issues promptly
• Track revenue and report weekly to ownership
• Coordinate machine maintenance calls with our equipment vendor
• Monitor coin and card payment system
• Keep the store clean, organized, and fully stocked

THE STORE:
• Well-established, consistently profitable location
• Mix of coin-op and app-based payment (Electrolux system, 2,500+ registered customers)
• Growing WDF (wash-dry-fold) drop-off service
• Clean, modern Electrolux equipment installed 2021 — no deferred maintenance

COMPENSATION:
• $48,000 – $58,000 annual salary DOE
• Performance bonus based on store metrics
• Paid time off`,
      'WashBizHub',
      'Morgantown',
      'WV',
      '$48,000 – $58,000/yr + bonus',
      'salary',
      'Nick Kremers',
      'info@washbizhub.com',
      null,
      `• 2+ years management or supervisory experience in any retail/service environment
• Strong organizational and communication skills
• Dependable and trustworthy — role involves cash handling and open/close
• Comfortable with basic technology (scheduling apps, POS, payment systems)
• Local to Morgantown / Westover WV area preferred`,
      null,
      'active',
      true,
      expiresISO
    ]);
    console.log('Created: WashBizHub operations manager listing');

    console.log('Done! 2 sample job listings inserted.');
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch(console.error);
