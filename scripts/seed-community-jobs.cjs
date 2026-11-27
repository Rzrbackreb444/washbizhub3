const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const jobs = [
  {
    id: '00000000-0000-0000-0000-000000000001',
    title: 'Experienced Laundromat Service Technician Wanted',
    job_type: 'technician',
    description: `Kremers Laundry Equipment is hiring a skilled service technician to join our growing team. We service commercial washers and dryers across the greater Northwest Arkansas and surrounding region.

What you'll do:
• Diagnose and repair commercial washers, dryers (gas & electric), and ancillary laundromat equipment
• Perform preventive maintenance on Dexter, Speed Queen, Continental Girbau, and Maytag commercial machines
• Work independently on service calls with minimal supervision
• Maintain accurate service records and parts inventory
• Provide professional, reliable service to laundromat owners and operators

This is a full-time, W2 position with company vehicle, phone, and tool allowance. You'll be joining a family business with deep roots in the laundry industry — not a corporate job shop.`,
    store_name: 'Kremers Laundry Equipment',
    city: 'Fayetteville',
    state: 'AR',
    compensation: '$28-$38/hr DOE + benefits',
    compensation_type: 'hourly',
    contact_name: 'Nick Kremers',
    contact_email: 'info@washbizhub.com',
    contact_phone: null,
    requirements: `• 2+ years commercial laundry equipment repair experience preferred
• Gas appliance certification (or willingness to obtain)
• Valid driver's license with clean MVR
• Ability to lift 75 lbs and work in tight spaces
• Strong troubleshooting skills and attention to detail
• HVAC or electrical background a plus`,
    status: 'active',
    featured: true,
    posted_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    expires_at: new Date(Date.now() + 58 * 24 * 60 * 60 * 1000),
  },
  {
    id: '00000000-0000-0000-0000-000000000002',
    title: 'Laundromat Store Manager — Attended Location (Full-Time)',
    job_type: 'manager',
    description: `WashBizHub Community member operating two attended laundromat locations in the Chicago metro is looking for a reliable, experienced store manager to oversee day-to-day operations at our Cicero location.

This is a great opportunity for someone who wants to grow with an expanding laundry business. The right person will be given real responsibility and treated like a partner, not just an employee.

Day-to-day responsibilities:
• Open/close the store and manage daily cash handling and deposits
• Supervise and schedule 2-3 part-time attendants
• Handle customer service issues professionally and efficiently
• Monitor machine status, report equipment issues promptly
• Maintain cleanliness standards — lead by example
• Track daily revenue vs. targets and report to ownership weekly
• Assist with WDF (wash-dry-fold) service operations during peak hours
• Help screen, hire, and train new attendants as needed

Schedule: Tuesday–Saturday, 9am–6pm (some flexibility possible). Full-time, 40 hours/week.`,
    store_name: 'WashBizHub Community — Chicago Area Operator',
    city: 'Cicero',
    state: 'IL',
    compensation: '$48,000–$58,000/yr + performance bonus',
    compensation_type: 'salary',
    contact_name: 'Hiring Manager',
    contact_email: 'info@washbizhub.com',
    contact_phone: null,
    requirements: `• 1+ years supervising or managing retail, restaurant, or service business
• Laundromat, dry cleaning, or laundry service experience strongly preferred
• Bilingual English/Spanish a significant plus (neighborhood is majority Spanish-speaking)
• Highly organized, trustworthy, and dependable
• Comfortable with basic POS systems and smartphone apps
• Reliable transportation to/from Cicero, IL`,
    status: 'active',
    featured: false,
    posted_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    expires_at: new Date(Date.now() + 55 * 24 * 60 * 60 * 1000),
  },
];

async function run() {
  for (const job of jobs) {
    await pool.query(`
      INSERT INTO community_jobs (
        id, title, job_type, description, store_name,
        city, state, compensation, compensation_type,
        contact_name, contact_email, contact_phone, requirements,
        status, featured, posted_at, expires_at
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17
      )
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        description = EXCLUDED.description,
        featured = EXCLUDED.featured
    `, [
      job.id, job.title, job.job_type, job.description, job.store_name,
      job.city, job.state, job.compensation, job.compensation_type,
      job.contact_name, job.contact_email, job.contact_phone, job.requirements,
      job.status, job.featured, job.posted_at, job.expires_at,
    ]);
    console.log('✓ Inserted:', job.title);
  }
  await pool.end();
  console.log('Done — 2 sample job listings inserted.');
}

run().catch(e => { console.error(e); process.exit(1); });
