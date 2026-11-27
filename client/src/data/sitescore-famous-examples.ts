export interface FamousExample {
  slug: string;
  address: string;
  useCase: string;
  useCaseLabel: string;
  city: string;
  hook: string;
  expectedGrade: "A" | "B" | "C" | "Needs Work";
}

export const FAMOUS_EXAMPLES: FamousExample[] = [
  {
    slug: "apple-park-coffee-shop",
    address: "1 Apple Park Way, Cupertino, CA 95014",
    useCase: "coffee",
    useCaseLabel: "Coffee Shop",
    city: "Cupertino, CA",
    hook: "Could you open a coffee shop next to Apple HQ?",
    expectedGrade: "A",
  },
  {
    slug: "times-square-daycare",
    address: "1560 Broadway, New York, NY 10036",
    useCase: "daycare",
    useCaseLabel: "Daycare",
    city: "New York, NY",
    hook: "A daycare in Times Square — does the math work?",
    expectedGrade: "Needs Work",
  },
  {
    slug: "downtown-austin-restaurant",
    address: "200 W 6th St, Austin, TX 78701",
    useCase: "restaurant",
    useCaseLabel: "Restaurant",
    city: "Austin, TX",
    hook: "Restaurant on Austin's 6th Street — overheated or opportunity?",
    expectedGrade: "B",
  },
  {
    slug: "miami-beach-gym",
    address: "1601 Collins Ave, Miami Beach, FL 33139",
    useCase: "gym",
    useCaseLabel: "Gym / Fitness",
    city: "Miami Beach, FL",
    hook: "Boutique gym on Collins Ave — graded.",
    expectedGrade: "B",
  },
  {
    slug: "denver-dispensary",
    address: "1750 30th St, Boulder, CO 80301",
    useCase: "dispensary",
    useCaseLabel: "Cannabis Dispensary",
    city: "Boulder, CO",
    hook: "Cannabis dispensary in Boulder — buffer rules + foot traffic.",
    expectedGrade: "B",
  },
  {
    slug: "brooklyn-laundromat",
    address: "789 Bedford Ave, Brooklyn, NY 11205",
    useCase: "laundromat",
    useCaseLabel: "Laundromat",
    city: "Brooklyn, NY",
    hook: "Laundromat in Williamsburg — renter density vs competition.",
    expectedGrade: "B",
  },
  {
    slug: "seattle-coffee-shop",
    address: "1912 Pike Pl, Seattle, WA 98101",
    useCase: "coffee",
    useCaseLabel: "Coffee Shop",
    city: "Seattle, WA",
    hook: "Coffee shop next to the original Starbucks — saturated or sweet spot?",
    expectedGrade: "C",
  },
  {
    slug: "phoenix-salon",
    address: "2502 E Camelback Rd, Phoenix, AZ 85016",
    useCase: "salon",
    useCaseLabel: "Salon",
    city: "Phoenix, AZ",
    hook: "Salon at Camelback & 24th — Phoenix's premier corridor.",
    expectedGrade: "A",
  },
  {
    slug: "atlanta-retail",
    address: "3393 Peachtree Rd NE, Atlanta, GA 30326",
    useCase: "retail",
    useCaseLabel: "Retail Store",
    city: "Atlanta, GA",
    hook: "Retail at Lenox Square — anchor tenant boost in action.",
    expectedGrade: "A",
  },
  {
    slug: "rural-real-estate",
    address: "100 Main St, Marfa, TX 79843",
    useCase: "real_estate",
    useCaseLabel: "Real Estate",
    city: "Marfa, TX",
    hook: "Real estate in Marfa — small population, big design draw.",
    expectedGrade: "C",
  },
  {
    slug: "vegas-strip-restaurant",
    address: "3570 S Las Vegas Blvd, Las Vegas, NV 89109",
    useCase: "restaurant",
    useCaseLabel: "Restaurant",
    city: "Las Vegas, NV",
    hook: "Restaurant on the Vegas Strip — daytime population on steroids.",
    expectedGrade: "A",
  },
  {
    slug: "portland-coffee-shop",
    address: "3356 SE Hawthorne Blvd, Portland, OR 97214",
    useCase: "coffee",
    useCaseLabel: "Coffee Shop",
    city: "Portland, OR",
    hook: "Coffee on Hawthorne — Portland's most caffeinated street.",
    expectedGrade: "B",
  },
];

export function getFamousExample(slug: string): FamousExample | undefined {
  return FAMOUS_EXAMPLES.find((e) => e.slug === slug);
}
