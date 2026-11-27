import { db } from "./db";
import { communityJobs } from "@shared/schema";
import { sql, eq } from "drizzle-orm";

const SEED_JOBS = [
  {
    title: "Experienced Commercial Laundry Technician — Speed Queen & Dexter",
    jobType: "technician",
    description: `<p>Kremers Laundry Equipment is hiring an experienced commercial laundry technician to join our growing service team in the greater Houston area.</p>
<h3>What You'll Do</h3>
<ul>
<li>Install, maintain, and repair commercial washers, dryers, and ancillary equipment (coin/card systems, water heaters, boilers)</li>
<li>Diagnose mechanical, electrical, and plumbing issues on Speed Queen, Dexter, Continental Girbau, and Wascomat machines</li>
<li>Perform preventive maintenance on route accounts and respond to emergency service calls</li>
<li>Maintain detailed service logs and parts inventory</li>
</ul>
<h3>Requirements</h3>
<ul>
<li>3+ years experience servicing commercial laundry equipment</li>
<li>Familiarity with Speed Queen and/or Dexter product lines (factory certification preferred)</li>
<li>Valid driver's license and clean driving record</li>
<li>Own basic hand tools; company provides specialty diagnostic equipment</li>
<li>Strong troubleshooting skills — electrical, gas, plumbing, and mechanical</li>
</ul>
<h3>Benefits</h3>
<ul>
<li>Competitive pay ($28-$42/hr based on experience)</li>
<li>Company service vehicle and fuel card</li>
<li>Health insurance, 401(k), paid time off</li>
<li>Factory training and ongoing certification opportunities</li>
</ul>`,
    storeName: "Kremers Laundry Equipment",
    city: "Houston",
    state: "TX",
    compensation: "$28-$42/hr",
    compensationType: "hourly",
    contactName: "Nick Kremers",
    contactEmail: "nick@washbizhub.com",
    contactPhone: null,
    requirements: "3+ years commercial laundry experience, Speed Queen/Dexter knowledge, valid driver's license",
    images: [
      "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=800&q=80",
    ] as string[],
    status: "active",
    featured: true,
  },
  {
    title: "Laundromat Store Manager — Full-Time, Growing Multi-Store Operation",
    jobType: "manager",
    description: `<p>WashBizHub community member expanding to a 3rd location in DFW is looking for a reliable, detail-oriented store manager to oversee daily operations at our busiest store.</p>
<h3>Responsibilities</h3>
<ul>
<li>Manage day-to-day store operations including opening/closing, cash handling, and customer service</li>
<li>Supervise 2-3 attendants per shift and manage scheduling</li>
<li>Monitor machine performance, report maintenance issues, and coordinate with technicians</li>
<li>Oversee wash-dry-fold (WDF) service quality, turnaround times, and order accuracy</li>
<li>Handle customer complaints and maintain a clean, welcoming environment</li>
<li>Track daily revenue, vend counts, and supply usage</li>
</ul>
<h3>Ideal Candidate</h3>
<ul>
<li>2+ years management experience (laundromat or retail/hospitality preferred)</li>
<li>Comfortable with POS systems, basic reporting, and light bookkeeping</li>
<li>Bilingual English/Spanish a plus</li>
<li>Strong leadership skills and a customer-first mindset</li>
<li>Reliable, punctual, and able to work weekends as needed</li>
</ul>
<h3>What We Offer</h3>
<ul>
<li>$48,000-$55,000/yr salary + quarterly performance bonus</li>
<li>Clear path to area manager as we grow</li>
<li>Supportive owner who invests in training and equipment</li>
<li>Modern store with card payment systems and new Speed Queen equipment</li>
</ul>`,
    storeName: "Clean Spin Laundry (WashBizHub Community)",
    city: "Dallas",
    state: "TX",
    compensation: "$48K-$55K/yr + bonus",
    compensationType: "salary",
    contactName: "WashBizHub Community",
    contactEmail: "jobs@washbizhub.com",
    contactPhone: null,
    requirements: "2+ years management experience, POS familiarity, bilingual English/Spanish preferred",
    images: [
      "https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1567113463300-102a7eb3cb26?auto=format&fit=crop&w=800&q=80",
    ] as string[],
    status: "active",
    featured: true,
  },
];

async function seedJobs() {
  for (const job of SEED_JOBS) {
    const existing = await db.select().from(communityJobs)
      .where(eq(communityJobs.title, job.title))
      .limit(1);

    if (existing.length > 0) {
      console.log(`  Already exists: ${job.title.slice(0, 60)}...`);
      continue;
    }

    const [created] = await db.insert(communityJobs).values(job).returning();
    console.log(`  Seeded: "${created.title}" (${created.id})`);
  }
  console.log(`Done — ${SEED_JOBS.length} quality sample listings checked.`);
}

export { seedJobs };
