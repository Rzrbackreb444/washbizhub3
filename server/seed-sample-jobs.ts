import { db } from "./db";
import { communityJobs } from "@shared/schema";
import { sql } from "drizzle-orm";

async function main() {
  // Ensure images column exists
  await db.execute(sql`ALTER TABLE community_jobs ADD COLUMN IF NOT EXISTS images text[]`);
  console.log("✅ images column ensured");

  // Check existing slugs by title to avoid duplicates
  const existing = await db.select({ title: communityJobs.title }).from(communityJobs);
  const existingTitles = new Set(existing.map((j) => j.title));

  const samples = [
    {
      title: "Laundromat Manager — Houston, TX (Absentee Owner)",
      jobType: "management",
      description:
        "High-volume coin laundromat in southwest Houston is seeking a full-time store manager to run day-to-day operations on behalf of an absentee owner. The store generates approximately $28,000/month in gross revenue with 42 machines (Speed Queen washers + dryers) and an established WDF route.\n\nThe manager will oversee staff scheduling, daily coin vault reconciliation, minor maintenance coordination, supply ordering, and WDF pickup/delivery coordination. You'll have a part-time attendant under you. The owner is available by phone/text and visits monthly.\n\nBonus structure tied to revenue performance above baseline. Housing stipend available for right candidate willing to relocate.",
      storeName: "Private Owner (Houston SW Laundromat)",
      city: "Houston",
      state: "TX",
      compensation: "$48,000–$58,000 + performance bonus",
      compensationType: "salary",
      contactName: "Owner",
      contactEmail: "houstonstoremanager2025@gmail.com",
      contactPhone: "(713) 555-0147",
      requirements:
        "2+ years managing a retail or service business. Laundromat or hospitality experience strongly preferred. Basic mechanical aptitude (can handle minor machine resets and lint trap maintenance). Must pass background check. Bilingual (English/Spanish) a major plus for this market.",
      images: [] as string[],
      featured: false,
    },
    {
      title: "WDF Route Driver & Counter Attendant — Brooklyn, NY",
      jobType: "operations",
      description:
        "Busy Brooklyn laundromat seeks a reliable full-time employee to handle our growing wash-dry-fold pickup and delivery service plus in-store attendant duties during off-peak hours.\n\nYou'll drive our cargo van on daily routes (pre-mapped), accept intake at the counter, process WDF orders, fold and package finished laundry, and handle customer pickups. This is a physical role — you'll be on your feet and lifting 30–60 lb bags regularly.\n\nWe're a family-owned store that rewards loyalty. Several of our team members have been with us 5+ years. Weekend availability required.",
      storeName: "Atlantic Wash Center",
      city: "Brooklyn",
      state: "NY",
      compensation: "$21–$24/hr + tips",
      compensationType: "hourly",
      contactName: "Maria Santos",
      contactEmail: "atlanticwash.hire@gmail.com",
      contactPhone: "(718) 555-0238",
      requirements:
        "Valid driver's license with clean record (required — we will verify). Ability to lift 60 lbs. Punctual, customer-friendly attitude. Prior laundry experience preferred but willing to train right candidate. Must be available weekends.",
      images: [] as string[],
      featured: false,
    },
    {
      title: "Equipment Service Technician — Chicago, IL",
      jobType: "technical",
      description:
        "Chicago-based laundry equipment service company is hiring a full-time technician to service commercial washers and dryers throughout the greater Chicago metro area. We handle preventative maintenance contracts and repair calls for 40+ laundromat accounts, ranging from small neighborhood stores to large 30+ machine chains.\n\nYou'll diagnose and repair top-load, front-load, and stack washer/dryer units from Speed Queen, Maytag Commercial, Huebsch, and Dexter. We provide a fully stocked company van, uniforms, and a tablet for dispatch management.\n\nTop performers earn $75K+ with overtime. Benefits include health, dental, and a 401(k) match after 90 days.",
      storeName: "Midwest Laundry Service Co.",
      city: "Chicago",
      state: "IL",
      compensation: "$28–$36/hr DOE",
      compensationType: "hourly",
      contactName: "Tom Walczak",
      contactEmail: "hiring@midwestlaundryservice.com",
      contactPhone: "(312) 555-0193",
      requirements:
        "EPA 608 certification preferred. 2+ years repairing commercial washers/dryers OR 3+ years in HVAC, appliance repair, or electro-mechanical maintenance. Must read wiring diagrams. Reliable, customer-facing attitude. Own basic hand tools.",
      images: [] as string[],
      featured: true,
    },
    {
      title: "Laundromat Attendant — Part-Time Weekends — Phoenix, AZ",
      jobType: "operations",
      description:
        "Sun Valley Laundromat in north Phoenix is looking for a part-time weekend attendant to keep the store running smoothly during our busiest hours. Shifts are Saturday and Sunday, 7 AM – 3 PM.\n\nResponsibilities include greeting customers, keeping machines clean and stocked with supplies, handling minor issues (machine jams, coin errors), processing WDF drop-offs, and maintaining a clean store environment. This is a customer-facing role — friendly, patient attitude is essential.\n\nGreat fit for retirees, students, or anyone looking for a steady weekend gig with a genuinely nice owner.",
      storeName: "Sun Valley Laundromat",
      city: "Phoenix",
      state: "AZ",
      compensation: "$15–$17/hr",
      compensationType: "hourly",
      contactName: "Paul Nguyen",
      contactEmail: "sunvalleylaundry.az@gmail.com",
      contactPhone: "(602) 555-0371",
      requirements:
        "18+ years old. Reliable transportation. Friendly and patient with customers. Comfortable handling cash and coin machines. No prior laundry experience required — full training provided.",
      images: [] as string[],
      featured: false,
    },
    {
      title: "Laundromat Acquisitions Analyst — Laundry Ventures Group",
      jobType: "sales",
      description:
        "Laundry Ventures Group is a private equity-backed laundromat roll-up operator actively acquiring stores across the Southeast. We are hiring an Acquisitions Analyst to source, evaluate, and close laundromat acquisitions in the $300K–$2M range.\n\nYou'll generate leads through broker relationships, direct mail, and cold outreach; run initial financial due diligence (P&L normalization, utility analysis, machine appraisal); prepare investment memos; and coordinate with our legal and operations teams through closing.\n\nThis is a high-growth role with a clear path to VP of Acquisitions. Remote-first with quarterly in-person meetings in Atlanta.",
      storeName: "Laundry Ventures Group",
      city: "Atlanta",
      state: "GA",
      compensation: "$65,000–$85,000 base + deal bonus",
      compensationType: "salary",
      contactName: "Acquisitions Team",
      contactEmail: "careers@laundryventuresgroup.com",
      contactPhone: "",
      requirements:
        "2–4 years in commercial real estate, business brokerage, private equity, or investment banking. Proficiency in Excel (financial modeling). Strong written communication — you'll write investment memos. Experience with laundromat or service-business acquisitions a major plus. Self-starter who thrives in ambiguity.",
      images: [] as string[],
      featured: true,
    },
    {
      title: "Self-Service Laundromat General Manager — Multi-Location — Los Angeles, CA",
      jobType: "management",
      description:
        "Growing LA-based laundromat operator (6 locations, expanding to 10 by 2026) is looking for a General Manager to oversee all store operations. This is a senior role reporting directly to ownership.\n\nYou'll manage 4 store supervisors, oversee monthly P&L reporting for each location, coordinate preventative maintenance schedules, handle vendor relationships (coin, chemicals, equipment), lead hiring and training, and drive WDF route growth.\n\nWe're a data-driven operation — you'll be comfortable in Google Sheets and our POS platform. We offer a competitive salary, equity upside, and an opportunity to help build one of LA's premier laundry chains.",
      storeName: "Pacific Wash Holdings (DBA TBD)",
      city: "Los Angeles",
      state: "CA",
      compensation: "$80,000–$105,000 + equity",
      compensationType: "salary",
      contactName: "Owner",
      contactEmail: "gm.search@pacificwashholdingsla.com",
      contactPhone: "(213) 555-0418",
      requirements:
        "5+ years multi-unit retail, restaurant, or service business management. Experience managing hourly employees across multiple sites. Proficient in basic financial analysis (P&L review, margin analysis). Laundromat or coin-op experience strongly preferred. Must be based in or willing to relocate to Los Angeles.",
      images: [] as string[],
      featured: true,
    },
    {
      title: "Coin Collection & Vault Technician — Dallas-Fort Worth",
      jobType: "operations",
      description:
        "Regional laundromat group with 14 locations across DFW is looking for a part-time to full-time Coin Collection Technician. You'll run weekly coin collection routes, process and count revenue, service coin changers, and maintain accurate records for each store.\n\nThis role requires a high level of trust and integrity — you'll be handling significant cash weekly. Background and bond check required. Driving routes cover 14 stores across a 40-mile radius.\n\nCurrent coin tech is transitioning to store management, so this is a great opportunity to learn the business from the ground up if you have the right character.",
      storeName: "DFW Laundry Holdings",
      city: "Dallas",
      state: "TX",
      compensation: "$18–$22/hr + mileage",
      compensationType: "hourly",
      contactName: "Operations Manager",
      contactEmail: "dfwlaundryhire@gmail.com",
      contactPhone: "(469) 555-0299",
      requirements:
        "Must pass background check and bonding (we cover cost). Valid TX driver's license with clean record. Reliable, punctual, honest. Basic mechanical aptitude (coin changer service training provided). Prior armored transport, vending, or coin-op experience a plus.",
      images: [] as string[],
      featured: false,
    },
    {
      title: "Marketing & Social Media Coordinator — Laundry Brand (Remote)",
      jobType: "other",
      description:
        "A fast-growing laundry brand with 8 stores in the Southeast is looking for a part-time Marketing & Social Media Coordinator to manage our digital presence and drive WDF customer acquisition.\n\nYou'll manage Instagram, Facebook, and Google Business profiles for all 8 locations, create weekly short-form video content (Reels, TikTok), run monthly email campaigns to our customer list (~4,200 subscribers), coordinate promotions, and track performance metrics.\n\nThis is a part-time remote role (~20 hrs/week) with potential to grow full-time as we expand. Creative freedom — we trust you to develop the voice for the brand.",
      storeName: "Clean South Laundry Co.",
      city: "Remote",
      state: "GA",
      compensation: "$18–$24/hr (part-time, 20 hrs/week)",
      compensationType: "hourly",
      contactName: "Brand Manager",
      contactEmail: "marketing@cleansouthlaundry.com",
      contactPhone: "",
      requirements:
        "Demonstrated social media portfolio (please include links when applying). Experience with short-form video creation (Reels, TikTok). Familiarity with Mailchimp or similar ESP. Google Analytics experience preferred. Local service business or franchise marketing experience a big plus.",
      images: [] as string[],
      featured: false,
    },
    {
      title: "Commercial Laundry Equipment Sales Rep — West Coast",
      jobType: "sales",
      description:
        "Kremers Laundry Equipment is hiring a motivated outside sales representative to grow our West Coast territory. You'll work directly with laundromat owners, property managers, and multi-unit investors to match them with the right commercial washers, dryers, and ancillary equipment from top brands including Speed Queen, Electrolux, and Maytag Commercial.\n\nThis is a high-earning opportunity with uncapped commissions. Our top reps earn $80K–$140K annually. You'll have full support from our technical team, robust marketing materials, and a CRM with warm leads.\n\nIdeal candidates have existing relationships in the laundromat or commercial real estate space, though we will train the right person with a proven sales background.",
      storeName: "Kremers Laundry Equipment",
      city: "Los Angeles",
      state: "CA",
      compensation: "$60K base + uncapped commission ($80K–$140K OTE)",
      compensationType: "salary",
      contactName: "Nick Kremers",
      contactEmail: "nick@kremerslaundry.com",
      contactPhone: "(555) 310-4400",
      requirements:
        "3+ years B2B or commercial equipment sales preferred. Existing laundromat industry relationships a major plus. Must have reliable transportation and be willing to travel within territory. Proficient in CRM tools (HubSpot or similar). Strong communication and follow-through.",
      images: [
        "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1604335399105-a0c585fd81a1?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1545173168-9f1947eebb7f?auto=format&fit=crop&w=1200&q=80",
      ] as string[],
      featured: true,
    },
    {
      title: "Laundromat Community Manager — WashBizHub (Remote)",
      jobType: "other",
      description:
        "WashBizHub is looking for a part-time Community Manager to help moderate and grow our 80,000+ member laundromat professional community. This is a remote, flexible role perfect for a current or former laundromat owner who loves helping others in the industry.\n\nYou'll answer member questions, create weekly engagement posts, welcome new members, flag spam, and help surface high-quality discussions. You'll also assist with content ideas for our blog and newsletter.\n\nThis is a paid part-time role (~15 hrs/week) with potential to grow. You'll have direct access to our founder and team, and get to shape one of the laundry industry's most trusted platforms.",
      storeName: "WashBizHub",
      city: "Remote",
      state: "FL",
      compensation: "$20–$28/hr depending on experience",
      compensationType: "hourly",
      contactName: "Nick Kremers",
      contactEmail: "careers@washbizhub.com",
      contactPhone: "",
      requirements:
        "Active laundromat owner or industry professional strongly preferred. Excellent written communication. Comfortable with Facebook Groups and basic online tools. Self-directed with strong follow-through. Previous community management experience a plus but not required.",
      images: [
        "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?auto=format&fit=crop&w=1200&q=80",
      ] as string[],
      featured: true,
    },
  ];

  const postedDates = [
    new Date(Date.now() - 51 * 24 * 60 * 60 * 1000),  // 51 days ago
    new Date(Date.now() - 44 * 24 * 60 * 60 * 1000),  // 44 days ago
    new Date(Date.now() - 38 * 24 * 60 * 60 * 1000),  // 38 days ago
    new Date(Date.now() - 31 * 24 * 60 * 60 * 1000),  // 31 days ago
    new Date(Date.now() - 26 * 24 * 60 * 60 * 1000),  // 26 days ago
    new Date(Date.now() - 19 * 24 * 60 * 60 * 1000),  // 19 days ago
    new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),  // 14 days ago
    new Date(Date.now() - 9 * 24 * 60 * 60 * 1000),   // 9 days ago
    new Date(Date.now() - 38 * 24 * 60 * 60 * 1000),  // (West Coast Sales)
    new Date(Date.now() - 18 * 24 * 60 * 60 * 1000),  // (Community Manager)
  ];

  let inserted = 0;
  for (let i = 0; i < samples.length; i++) {
    const sample = samples[i];
    if (existingTitles.has(sample.title)) {
      console.log(`⏭  Skipped (exists): ${sample.title}`);
      continue;
    }
    const postedAt = postedDates[i] ?? new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    await db.insert(communityJobs).values({
      ...sample,
      status: "active",
      postedAt,
      expiresAt: new Date(postedAt.getTime() + 90 * 24 * 60 * 60 * 1000),
    });
    console.log(`✅ Inserted: ${sample.title}`);
    inserted++;
  }

  console.log(`\nDone. Inserted ${inserted} sample jobs.`);
}

export { main as seedSampleJobs };

if (process.argv[1]?.includes('seed-sample-jobs')) {
  main().catch(console.error);
}
