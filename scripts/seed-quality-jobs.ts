import { db } from "../server/db";
import { communityJobs } from "@shared/schema";
import { eq, sql } from "drizzle-orm";

async function main() {
  // Belt-and-braces: ensure images column exists in case schema push hasn't run.
  await db.execute(sql`ALTER TABLE community_jobs ADD COLUMN IF NOT EXISTS images text[]`);

  const samples = [
    {
      title: "Service Technician — Commercial Laundry Equipment",
      jobType: "technician",
      description:
        "Kremers Laundry Equipment is hiring a full-time service technician in the Dallas-Fort Worth metro area. You'll diagnose, repair, and maintain commercial washers and dryers (Dexter, Speed Queen, Continental Girbau) across multiple laundromat locations.\n\nMust have strong mechanical aptitude, reliable transportation, and the ability to work independently. We offer competitive pay, benefits, a company vehicle, and ongoing factory training. Join a team that's been serving the laundromat industry for decades.",
      storeName: "Kremers Laundry Equipment",
      city: "Dallas",
      state: "TX",
      compensation: "$28-38/hr + benefits",
      compensationType: "hourly",
      contactName: "Nick Kremers",
      contactEmail: "nick@washbizhub.com",
      contactPhone: "(214) 555-0100",
      requirements:
        "3+ years commercial laundry equipment experience. Must know Dexter and Speed Queen platforms. EPA 608 certification preferred. Valid TX driver's license. Able to lift 75 lbs. Own basic hand tools.",
      images: [
        "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1604335399105-a0c585fd81a1?auto=format&fit=crop&w=1200&q=80",
      ],
      featured: true,
      status: "active",
    },
    {
      title: "Community Manager — WashBizHub (Remote)",
      jobType: "other",
      description:
        "WashBizHub is looking for a part-time Community Manager to help moderate and grow our 80,000+ member laundromat professional community. This is a remote, flexible role perfect for a current or former laundromat owner who loves helping others in the industry.\n\nYou'll answer member questions, create weekly engagement posts, welcome new members, flag spam, and help surface high-quality discussions. You'll also assist with content ideas for our blog and newsletter.\n\nThis is a paid part-time role (~15 hrs/week) with potential to grow. You'll have direct access to our founder and team, and get to shape one of the laundry industry's most trusted platforms.",
      storeName: "WashBizHub Community",
      city: "Remote",
      state: "FL",
      compensation: "$20-28/hr (part-time, ~15 hrs/week)",
      compensationType: "hourly",
      contactName: "Nick Kremers",
      contactEmail: "careers@washbizhub.com",
      contactPhone: "",
      requirements:
        "Active laundromat owner or industry professional strongly preferred. Excellent written communication. Comfortable with Facebook Groups and basic online tools. Self-directed with strong follow-through. Previous community management experience a plus but not required.",
      images: [
        "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=1200&q=80",
      ],
      featured: true,
      status: "active",
    },
  ];

  let inserted = 0;
  for (const s of samples) {
    const existing = await db.select({ id: communityJobs.id }).from(communityJobs).where(eq(communityJobs.title, s.title)).limit(1);
    if (existing.length > 0) {
      // Refresh images on existing rows so the gallery shows up even if the
      // listing was created earlier without photos.
      await db.update(communityJobs)
        .set({ images: s.images, featured: s.featured, status: s.status })
        .where(eq(communityJobs.id, existing[0].id));
      console.log(`↻ Updated existing: ${s.title}`);
      continue;
    }
    const postedAt = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000); // 2 days ago — feels fresh
    await db.insert(communityJobs).values({
      ...s,
      postedAt,
      expiresAt: new Date(postedAt.getTime() + 60 * 24 * 60 * 60 * 1000),
    });
    console.log(`✅ Inserted: ${s.title}`);
    inserted++;
  }
  console.log(`\nDone. Inserted ${inserted} new, refreshed the rest.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
