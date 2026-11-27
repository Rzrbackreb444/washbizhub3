export interface AuthorProfile {
  slug: string;
  matchNames: string[];
  name: string;
  jobTitle: string;
  shortBio: string;
  longBio: string;
  image: string;
  url: string;
  knowsAbout: string[];
  sameAs: string[];
  credentialBadge?: string;
}

export const AUTHORS: AuthorProfile[] = [
  {
    slug: "nick-kremers",
    matchNames: ["nick", "nick kremers", "nick @ washbizhub", "washbizhub research team"],
    name: "Nick Kremers",
    jobTitle: "Founder & Third-Generation Laundromat Professional",
    shortBio: "Founder of WashBizHub. Third-generation laundromat pro and admin of the 80,000+ member WashBizHub Facebook group.",
    longBio: "Third-generation laundromat professional and 7-year stroke survivor. Founder of WashBizHub.com — the #1 laundromat business intelligence platform — and admin of the WashBizHub Facebook group (est. 2015). Creator of the CLEANBI location scoring methodology. Author of 'The Laundromat Doctrine.'",
    image: "/blog-images/nick-kremers-author.jpg",
    url: "/author-nick-kremers",
    knowsAbout: [
      "Laundromat Business Operations",
      "Laundromat Startup Consulting",
      "Commercial Laundry Equipment",
      "CLEANBI Location Scoring",
      "Laundromat Valuation",
      "Laundromat Investment Analysis",
      "SBA Loans for Laundromats",
      "Laundromat Equipment Installation",
      "Coin Laundry Operations",
      "Wash-Dry-Fold Services",
    ],
    sameAs: [
      "https://www.facebook.com/groups/thelaundromat",
      "https://washbizhub.com/about",
    ],
  },
  {
    slug: "larry-larsen",
    matchNames: ["larry", "larry larsen", "laundromat larry", "larry 'laundromat larry' larsen"],
    name: "Larry Larsen",
    jobTitle: "Industry Veteran & Senior Consultant — 50+ Years",
    shortBio: '"Laundromat Larry" — 50+ years in the industry. 135+ stores designed, 50+ stores owned, 300+ deals brokered. CA DRE License #49460.',
    longBio: "Larry 'Laundromat Larry' Larsen has spent over five decades in the coin-op and card-op laundromat industry. He has personally owned 50+ stores, designed and built 135+ laundromats, and brokered 300+ acquisitions and sales across the United States. Based in Orange County, California (CA DRE License #49460). Specialties: due diligence, lease analysis, equipment evaluation, store design, valuations, and acquisition consulting.",
    image: "/larry-larsen-author.jpg",
    url: "/larry-larsen",
    knowsAbout: [
      "Laundromat Due Diligence",
      "Laundromat Acquisitions",
      "Laundromat Valuation",
      "Lease Analysis & Negotiation",
      "Laundromat Store Design",
      "Commercial Laundry Equipment Evaluation",
      "Laundromat Brokerage",
      "Coin Laundry Operations",
      "Laundromat Insurance",
      "Expert Witness Testimony",
    ],
    sameAs: [
      "https://washbizhub.com/larry-larsen",
      "https://washbizhub.com/washbizhub-consulting",
    ],
    credentialBadge: "CA DRE License #49460",
  },
];

export const DEFAULT_AUTHOR: AuthorProfile = {
  slug: "washbizhub-research-team",
  matchNames: [],
  name: "WashBizHub Research Team",
  jobTitle: "Laundromat Industry Research Team",
  shortBio: "Combining decades of industry experience with data-driven analysis.",
  longBio: "The WashBizHub Research Team combines decades of operating, brokerage, and technical experience with the platform's CLEANBI scoring engine and 35,000+ U.S. laundromat dataset.",
  image: "/blog-images/wbh-team-author.jpg",
  url: "/about",
  knowsAbout: ["Laundromat Industry Research", "Laundromat Business Intelligence"],
  sameAs: ["https://washbizhub.com"],
};

export function resolveAuthor(authorName: string | null | undefined): AuthorProfile {
  const norm = (authorName ?? "").trim().toLowerCase();
  if (!norm) return DEFAULT_AUTHOR; // blank/missing → research team, not Nick
  const match = AUTHORS.find((a) => a.matchNames.includes(norm));
  return match ?? DEFAULT_AUTHOR;
}

export function authorPersonSchema(author: AuthorProfile, baseUrl: string) {
  return {
    "@type": "Person",
    name: author.name,
    url: `${baseUrl}${author.url}`,
    jobTitle: author.jobTitle,
    description: author.longBio,
    image: author.image.startsWith("http") ? author.image : `${baseUrl}${author.image}`,
    knowsAbout: author.knowsAbout,
    sameAs: author.sameAs,
    worksFor: { "@type": "Organization", name: "WashBizHub", url: "https://washbizhub.com" },
  };
}
