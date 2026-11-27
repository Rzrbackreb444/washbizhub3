import { db } from "./db";
import { sql } from "drizzle-orm";

const SAMPLE_EQUIPMENT_LISTINGS = [
  {
    title: "Dexter T-900 80lb Washer — Excellent Condition",
    description: "Dexter T-900 80lb commercial washer in excellent working condition. This machine has been professionally maintained with quarterly service since purchase. Features OPL controls, 200 G-Force extraction, and stainless steel drum. Low-flow water system saves 30% on water costs. Currently coin-operated but easily convertible to card system. Machine is being sold because we are upgrading our entire fleet to Dexter T-950s. All maintenance records available. Buyer responsible for removal and shipping. Machine can be inspected at our facility in Houston.",
    category: "washers",
    brand: "Dexter",
    model: "T-900",
    condition: "excellent",
    year_manufactured: 2019,
    price: "8450.00",
    negotiable: true,
    city: "Houston",
    state: "TX",
    zip_code: "77001",
    contact_name: "Mike Rodriguez",
    contact_email: "mike@houstonlaundry.com",
    contact_phone: "(713) 555-0142",
    capacity: "80lb",
    fuel_type: "electric",
    voltage: "208V",
    vault_verified: true,
    vault_valuation: JSON.stringify({
      valuationEstimate: 8450,
      newPriceRange: { low: 13500, high: 15500 },
      usedMarketRange: { low: 7180, high: 9720 },
      isVerified: true,
    }),
    listing_tier: "free",
    images: [
      "https://images.unsplash.com/photo-1610557892470-55d9e80c0bce?w=800&h=600&fit=crop",
    ],
  },
  {
    title: "Speed Queen SC40 40lb Washer — Fleet of 6 Available",
    description: "Six (6) Speed Queen SC40 commercial washers available as a lot or individually. All machines are in good working condition and have been in continuous commercial use at our 24-hour laundromat. Speed Queen's legendary durability — these machines still have years of service life remaining. Quantum Gold controls with 6 programmable wash cycles. 200 G-Force extraction. Coin-operated. Selling because we are renovating and going to all 60lb machines. Priced per unit. Discount available for lot purchase. Located in Brooklyn, can arrange professional rigging.",
    category: "washers",
    brand: "Speed Queen",
    model: "SC40",
    condition: "good",
    year_manufactured: 2017,
    price: "4200.00",
    negotiable: true,
    city: "Brooklyn",
    state: "NY",
    zip_code: "11201",
    contact_name: "James Chen",
    contact_email: "james@brooklyncleanlaundry.com",
    contact_phone: "(718) 555-0198",
    capacity: "40lb",
    fuel_type: "electric",
    voltage: "208V",
    quantity: 6,
    vault_verified: true,
    vault_valuation: JSON.stringify({
      valuationEstimate: 4200,
      newPriceRange: { low: 8900, high: 10200 },
      usedMarketRange: { low: 3400, high: 5100 },
      isVerified: true,
    }),
    listing_tier: "free",
    images: [
      "https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=800&h=600&fit=crop",
    ],
  },
  {
    title: "Continental Girbau EH040 40lb Dryer — Like New",
    description: "Continental Girbau EH040 commercial dryer, purchased 2022, barely used. This dryer was installed in a new build that ended up converting to a WDF-only model. Machine has under 2,000 cycles — essentially factory fresh. Features moisture sensing technology, reversing drum, and energy-efficient gas burner. Stainless steel drum. Full manufacturer warranty transfers to buyer. Original purchase receipt available. Professional installation recommended — we can coordinate with our installer if needed.",
    category: "dryers",
    brand: "Continental Girbau",
    model: "EH040",
    condition: "like-new",
    year_manufactured: 2022,
    price: "6800.00",
    negotiable: false,
    city: "Phoenix",
    state: "AZ",
    zip_code: "85001",
    contact_name: "Sarah Martinez",
    contact_email: "sarah@azcleanworks.com",
    contact_phone: "(602) 555-0167",
    capacity: "40lb",
    fuel_type: "gas",
    vault_verified: false,
    listing_tier: "free",
    images: [
      "https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?w=800&h=600&fit=crop",
    ],
  },
  {
    title: "Maytag MHN33 Commercial Washer — Coin-Ready",
    description: "Maytag MHN33 commercial front-load washer in good condition. 33lb capacity, perfect for a small to medium laundromat or apartment building. Machine has been well maintained and is ready for immediate installation. Coin drop included. 120V connection — no special electrical needed. Clean stainless drum, no rust. Door gasket replaced 6 months ago. Selling due to location closure. Can deliver within 50 miles for additional fee.",
    category: "washers",
    brand: "Maytag",
    model: "MHN33",
    condition: "good",
    year_manufactured: 2018,
    price: "2800.00",
    negotiable: true,
    city: "Atlanta",
    state: "GA",
    zip_code: "30301",
    contact_name: "David Thompson",
    contact_email: "david@peachtreelaundry.com",
    contact_phone: "(404) 555-0133",
    capacity: "33lb",
    fuel_type: "electric",
    voltage: "120V",
    vault_verified: false,
    listing_tier: "free",
    images: [
      "https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?w=800&h=600&fit=crop",
    ],
  },
  {
    title: "Huebsch HCT060 60lb Stack Dryer — Commercial Gas",
    description: "Huebsch HCT060 60lb commercial stack dryer. Two-pocket configuration saves floor space while doubling drying capacity. Natural gas heated, 120V controls. OPL ready with Galaxy 600 controls. Reversing drums reduce tangling and improve dry time. Both drums are in good working condition. Top drum recently had new bearing installed. Ideal for high-volume laundromats looking to maximize drying capacity in limited space. Buyer must arrange rigging — unit is approximately 7 feet tall.",
    category: "dryers",
    brand: "Huebsch",
    model: "HCT060",
    condition: "good",
    year_manufactured: 2016,
    price: "5500.00",
    negotiable: true,
    city: "Chicago",
    state: "IL",
    zip_code: "60601",
    contact_name: "Robert Kim",
    contact_email: "robert@windycitywash.com",
    contact_phone: "(312) 555-0177",
    capacity: "60lb",
    fuel_type: "gas",
    vault_verified: true,
    vault_valuation: JSON.stringify({
      valuationEstimate: 5500,
      newPriceRange: { low: 12000, high: 14500 },
      usedMarketRange: { low: 4200, high: 6800 },
      isVerified: true,
    }),
    listing_tier: "free",
    images: [
      "https://images.unsplash.com/photo-1545173168-9f1947eebb7f?w=800&h=600&fit=crop",
    ],
  },
  {
    title: "Complete Coin Changer System — Standard Change-Makers",
    description: "Complete coin changer system including two Standard Change-Makers MC-400RL bill changers. Both units accept $1, $5, $10, and $20 bills and dispense quarters. Validators recently calibrated and accepting new-style bills. Includes two spare validator heads. Wall-mount brackets included. Units have been reliable workhorses for 8 years. Selling because we converted to a card-only system. Cash box keys included.",
    category: "coin-op",
    brand: "Standard Change-Makers",
    model: "MC-400RL",
    condition: "good",
    year_manufactured: 2016,
    price: "1800.00",
    negotiable: true,
    city: "Los Angeles",
    state: "CA",
    zip_code: "90001",
    contact_name: "Tony Nguyen",
    contact_email: "tony@lasuds.com",
    contact_phone: "(213) 555-0155",
    quantity: 2,
    vault_verified: false,
    listing_tier: "free",
    images: [
      "https://images.unsplash.com/photo-1559526324-593bc073d938?w=800&h=600&fit=crop",
    ],
  },
  {
    title: "Electrolux Professional W5180H 40lb Washer — Premium",
    description: "Electrolux Professional W5180H high-performance commercial washer. This is the premium tier of commercial laundry equipment. Features Compass Pro microprocessor with programmable cycles, automatic chemical injection, 450 G-Force extraction (best in class), and Certus-certified hygiene cycles. Built-in WiFi for remote monitoring. Machine was used in a hospital laundry facility that upgraded to the newer model. Impeccable maintenance records. This machine retails for over $18,000 new.",
    category: "washers",
    brand: "Electrolux",
    model: "W5180H",
    condition: "excellent",
    year_manufactured: 2020,
    price: "11500.00",
    negotiable: true,
    city: "Miami",
    state: "FL",
    zip_code: "33101",
    contact_name: "Carlos Delgado",
    contact_email: "carlos@miamicommerciallaundry.com",
    contact_phone: "(305) 555-0189",
    capacity: "40lb",
    fuel_type: "electric",
    voltage: "208V",
    vault_verified: true,
    vault_valuation: JSON.stringify({
      valuationEstimate: 11500,
      newPriceRange: { low: 17000, high: 19500 },
      usedMarketRange: { low: 9800, high: 13200 },
      isVerified: true,
    }),
    listing_tier: "free",
    images: [
      "https://images.unsplash.com/photo-1585421514738-01798e348b17?w=800&h=600&fit=crop",
    ],
  },
  {
    title: "Dexter DRN55 55lb Gas Dryer — Ready to Install",
    description: "Dexter DRN55 natural gas commercial dryer. 55lb capacity. Machine is in fair condition — cosmetically worn but mechanically sound. New ignition board installed 3 months ago. Drum bearings replaced last year. Lint screen in perfect condition. This is a workhorse dryer that still has plenty of life left. Would be ideal for a startup laundromat on a budget or as a backup unit. Priced to sell. Located in warehouse, easy access for loading.",
    category: "dryers",
    brand: "Dexter",
    model: "DRN55",
    condition: "fair",
    year_manufactured: 2014,
    price: "2200.00",
    negotiable: true,
    city: "Dallas",
    state: "TX",
    zip_code: "75201",
    contact_name: "Mark Johnson",
    contact_email: "mark@texaslaundryequip.com",
    contact_phone: "(214) 555-0122",
    capacity: "55lb",
    fuel_type: "gas",
    vault_verified: false,
    listing_tier: "free",
    images: [
      "https://images.unsplash.com/photo-1604335399105-a0c585fd81a1?w=800&h=600&fit=crop",
    ],
  },
  {
    title: "IPSO ILC98 100lb Washer — Industrial Grade",
    description: "IPSO ILC98 100lb industrial washer-extractor. This is a serious piece of equipment for high-volume operations. Features IPSO's Intellicontrol Plus with 99 programmable cycles, 350 G-Force extraction, and chemical injection system. Stainless steel inner and outer drums. Machine has been operating in a hotel laundry processing 3,000+ lbs/day. Decommissioned due to facility renovation. All inspection records and maintenance logs available. Buyer must arrange rigging — machine weighs approximately 2,800 lbs. Forklift accessible.",
    category: "washers",
    brand: "IPSO",
    model: "ILC98",
    condition: "good",
    year_manufactured: 2015,
    price: "14000.00",
    negotiable: true,
    city: "Las Vegas",
    state: "NV",
    zip_code: "89101",
    contact_name: "Linda Park",
    contact_email: "linda@vegashospitalitylaundry.com",
    contact_phone: "(702) 555-0144",
    capacity: "100lb",
    fuel_type: "electric",
    voltage: "208V",
    vault_verified: true,
    vault_valuation: JSON.stringify({
      valuationEstimate: 14000,
      newPriceRange: { low: 28000, high: 34000 },
      usedMarketRange: { low: 11000, high: 17000 },
      isVerified: true,
    }),
    listing_tier: "free",
    images: [
      "https://images.unsplash.com/photo-1527515637462-cee1617593f3?w=800&h=600&fit=crop",
    ],
  },
  {
    title: "CCI LaundryCard System — 24-Machine Setup",
    description: "Complete CCI LaundryCard payment system for 24 machines. Includes central server unit, 24 reader modules, 2 value transfer stations (add-value kiosks), networking hardware, and approximately 200 pre-programmed loyalty cards. System supports credit card, debit card, and stored-value payments. Web-based management dashboard with revenue reporting. System was professionally installed and maintained. All components working. Selling because we are switching to a mobile-app payment system. Installation support available for additional fee.",
    category: "card-systems",
    brand: "CCI",
    model: "LaundryCard",
    condition: "good",
    year_manufactured: 2019,
    price: "8500.00",
    negotiable: true,
    city: "Denver",
    state: "CO",
    zip_code: "80201",
    contact_name: "Amy Watkins",
    contact_email: "amy@milehighlaundry.com",
    contact_phone: "(720) 555-0166",
    vault_verified: false,
    listing_tier: "free",
    images: [
      "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&h=600&fit=crop",
    ],
  },
];

export async function seedEquipmentListings() {
  try {
    const existing = await db.execute(sql`SELECT COUNT(*) as count FROM equipment_listings`);
    const count = parseInt(existing.rows?.[0]?.count || "0");
    if (count > 0) {
      console.log(`✅ Equipment marketplace already has ${count} listings`);
      return;
    }

    let inserted = 0;
    for (const listing of SAMPLE_EQUIPMENT_LISTINGS) {
      const slug = `${listing.title}-${listing.city}-${listing.state}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .substring(0, 100);

      const seoTitle = `${listing.title} | $${Number(listing.price).toLocaleString()} — WashBizHub`.substring(0, 60);
      const seoDescription = `Buy ${listing.brand} ${listing.model || listing.category} in ${listing.city}, ${listing.state}. ${listing.negotiable ? "Price negotiable. " : ""}Verified seller on WashBizHub marketplace.`.substring(0, 155);

      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 90);

      try {
        await db.execute(sql`
          INSERT INTO equipment_listings (
            id, user_id, title, description, category, brand, model, condition,
            year_manufactured, price, negotiable, city, state, zip_code,
            contact_name, contact_email, contact_phone, capacity, fuel_type, voltage,
            quantity, images, vault_verified, vault_valuation, listing_tier,
            slug, seo_title, seo_description, expires_at, status
          ) VALUES (
            gen_random_uuid(), 'system',
            ${listing.title}, ${listing.description}, ${listing.category},
            ${listing.brand}, ${listing.model}, ${listing.condition},
            ${listing.year_manufactured}, ${listing.price}, ${listing.negotiable},
            ${listing.city}, ${listing.state}, ${listing.zip_code},
            ${listing.contact_name}, ${listing.contact_email}, ${listing.contact_phone || null},
            ${listing.capacity || null}, ${listing.fuel_type || null}, ${listing.voltage || null},
            ${listing.quantity || 1}, ${sql.raw(`ARRAY[${listing.images.map((img: string) => `'${img.replace(/'/g, "''")}'`).join(',')}]::text[]`)},
            ${listing.vault_verified}, ${listing.vault_valuation || null}::jsonb,
            ${listing.listing_tier}, ${slug}, ${seoTitle}, ${seoDescription},
            ${expiresAt}, 'active'
          )
        `);
        inserted++;
      } catch (e: any) {
        if (!e.message?.includes("duplicate")) {
          console.error(`  Failed to seed: ${listing.title}`, e.message);
        }
      }
    }

    console.log(`📦 Equipment Marketplace: Seeded ${inserted} listings (${SAMPLE_EQUIPMENT_LISTINGS.length - inserted} skipped)`);
  } catch (error: any) {
    console.error("Equipment listing seed error:", error.message);
  }
}
