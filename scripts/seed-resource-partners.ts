import { db } from "../server/db";
import { resourcePartners } from "../shared/schema";
import { eq } from "drizzle-orm";

const AADVANTAGE_URL = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

type SeedPartner = {
  name: string;
  category: string;
  tagline: string;
  detail?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  isExternal: boolean;
  isAffiliate: boolean;
  trackingId?: string;
  featured?: boolean;
  status?: string;
  sortOrder: number;
};

const PARTNERS: SeedPartner[] = [
  // ---- Equipment & Infrastructure ----
  {
    name: "AAdvantage Laundry Systems",
    category: "Equipment & Infrastructure",
    tagline: "Turnkey builds, design & distribution",
    detail:
      "Full-service commercial laundry distributor — store design, equipment selection, financing, and installation for new builds and re-tools.",
    ctaLabel: "Get a Free Layout Consultation",
    ctaUrl: AADVANTAGE_URL,
    isExternal: true,
    isAffiliate: true,
    trackingId: "aadvantage",
    featured: true,
    status: "active",
    sortOrder: 10,
  },
  // ---- Capital & Lending ----
  {
    name: "Preferred Funding Group",
    category: "Capital & Lending",
    tagline: "Unsecured working capital ($50K–$500K)",
    detail:
      "Fast, unsecured working capital for equipment, expansion, and acquisitions — no real estate collateral required.",
    ctaLabel: "Explore Funding",
    ctaUrl: AADVANTAGE_URL,
    isExternal: true,
    isAffiliate: true,
    trackingId: "preferred-funding",
    status: "active",
    sortOrder: 20,
  },
  {
    name: "South End Capital",
    category: "Capital & Lending",
    tagline: "Commercial real estate & SBA loans ($1K–$5M)",
    detail:
      "Commercial real estate financing and SBA 7(a) loans for laundromat acquisitions and owner-occupied property.",
    ctaLabel: "Explore Lending",
    ctaUrl: AADVANTAGE_URL,
    isExternal: true,
    isAffiliate: true,
    trackingId: "south-end-capital",
    status: "active",
    sortOrder: 30,
  },
  // ---- In-Store Revenue Hardware ----
  {
    name: "ATM Depot",
    category: "In-Store Revenue Hardware",
    tagline: "ATM sourcing & integration",
    detail:
      "Add a high-margin revenue stream — ATM placement, sourcing, and integration built for unattended retail.",
    ctaLabel: "Add an ATM",
    ctaUrl: "/atm-services",
    isExternal: false,
    isAffiliate: false,
    trackingId: "atm-depot",
    status: "active",
    sortOrder: 40,
  },
  // ---- Risk & Strategy ----
  {
    name: "WashBizHub Advisory",
    category: "Risk & Strategy",
    tagline: "Demographic scoring & advanced analytics",
    detail:
      "Our own 17-factor CLEANBI scoring engine — pressure-test any address before you buy or build.",
    ctaLabel: "Score a Location",
    ctaUrl: "/cleanbi",
    isExternal: false,
    isAffiliate: false,
    trackingId: "washbizhub-advisory",
    status: "active",
    sortOrder: 50,
  },
  {
    name: "Brooks Waterburn Insurance",
    category: "Risk & Strategy",
    tagline: "Specialized laundromat coverage (launching soon)",
    detail:
      "Industry-specific insurance for laundromat operators — property, liability, and business interruption.",
    ctaLabel: "Learn More",
    ctaUrl: "/insurance-partners",
    isExternal: false,
    isAffiliate: false,
    trackingId: "brooks-waterburn",
    status: "coming_soon",
    sortOrder: 60,
  },
  // ---- Open Slots ----
  {
    name: "Card & Mobile Payments",
    category: "In-Store Revenue Hardware",
    tagline: "Open slot for a verified payments partner",
    detail:
      "We're vetting a best-in-class card and mobile payment partner. Want this spot? Apply to join the directory.",
    ctaLabel: "Become a Partner",
    ctaUrl: "/join-directory",
    isExternal: false,
    isAffiliate: false,
    trackingId: "open-payments",
    status: "open_slot",
    sortOrder: 70,
  },
  {
    name: "Bulk Water & HVAC",
    category: "Equipment & Infrastructure",
    tagline: "Open slot for a verified utilities partner",
    detail:
      "We're vetting a water-treatment and HVAC partner for laundromat operators. Want this spot? Apply to join the directory.",
    ctaLabel: "Become a Partner",
    ctaUrl: "/join-directory",
    isExternal: false,
    isAffiliate: false,
    trackingId: "open-water-hvac",
    status: "open_slot",
    sortOrder: 80,
  },
];

async function seed() {
  let created = 0;
  let updated = 0;
  for (const p of PARTNERS) {
    const existing = await db
      .select()
      .from(resourcePartners)
      .where(eq(resourcePartners.name, p.name));
    if (existing.length > 0) {
      await db
        .update(resourcePartners)
        .set({
          category: p.category,
          tagline: p.tagline,
          detail: p.detail ?? null,
          ctaLabel: p.ctaLabel ?? null,
          ctaUrl: p.ctaUrl ?? null,
          isExternal: p.isExternal,
          isAffiliate: p.isAffiliate,
          trackingId: p.trackingId ?? null,
          featured: p.featured ?? false,
          status: p.status ?? "active",
          sortOrder: p.sortOrder,
          active: true,
        })
        .where(eq(resourcePartners.id, existing[0].id));
      updated++;
    } else {
      await db.insert(resourcePartners).values({
        name: p.name,
        category: p.category,
        tagline: p.tagline,
        detail: p.detail,
        ctaLabel: p.ctaLabel,
        ctaUrl: p.ctaUrl,
        isExternal: p.isExternal,
        isAffiliate: p.isAffiliate,
        trackingId: p.trackingId,
        featured: p.featured ?? false,
        status: p.status ?? "active",
        sortOrder: p.sortOrder,
        active: true,
      });
      created++;
    }
  }
  console.log(`Resource partners seeded: ${created} created, ${updated} updated.`);
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
