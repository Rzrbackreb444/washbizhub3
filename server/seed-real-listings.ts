import { db } from "./db";
import { listings, listingFinancials, listingEquipment, listingMedia } from "@shared/schema";
import { eq } from "drizzle-orm";

// Real verified listings from industry sources with actual images
const realListings = [
  {
    listing: {
      businessType: "laundromat",
      listingType: "owner",
      title: "Brooklyn Coin Laundry - 740 Myrtle Ave",
      description: `Prime Brooklyn laundromat opportunity in high-traffic Myrtle Avenue location! This well-established, recently renovated coin-operated laundromat offers excellent cash flow with approximately $4,000 weekly revenue (~$16,000/month).

PROPERTY HIGHLIGHTS:
• 740 Myrtle Ave, Brooklyn, NY - High-visibility corner location
• Recently renovated interior with clean, welcoming atmosphere
• Basement cleaned out and available for storage/expansion
• Owner selling due to personal reasons - motivated seller!

EQUIPMENT (37 Total Machines):
• 17 Washers: 9 x 18 lb, 6 x 40 lb, 2 x 50 lb capacity
• 20 Commercial Dryers
• All machines refurbished from 2005
• 100% coin-operated for simple, proven cash flow

LEASE TERMS:
• $5,000/month rent
• 10 years remaining on lease - long-term stability
• Excellent terms for new ownership

FINANCIALS:
• Asking Price: $220,000
• Weekly Revenue: ~$4,000
• Monthly Revenue: ~$16,000
• Annual Revenue: ~$208,000

Perfect for first-time buyers or experienced operators looking for a turnkey Brooklyn location with strong demographics and proven revenue.

CONTACT: Steve - 516-669-1814 (call/text for more info)`,
      tagline: "Renovated Brooklyn Laundromat - $4K Weekly Revenue - 10 Year Lease - Motivated Seller",
      priceOriginal: "220000",
      currency: "USD",
      priceInUSD: "220000",
      priceVisibility: "public",
      includesRealEstate: false,
      ownerFinancing: false,
      country: "US",
      region: "NY",
      city: "Brooklyn",
      generalLocation: "Brooklyn - Myrtle Avenue Corridor",
      exactAddress: "740 Myrtle Ave, Brooklyn, NY",
      latitude: "40.6944",
      longitude: "-73.9537",
      addressVisibility: "public",
      featuredImage: "/attached_assets/image_1765731417886.png",
      status: "active",
      featured: true,
      prioritySearch: true,
      visibilityBoost: 3,
      subscriptionTier: "showcase",
      mediaLimit: 30,
      videoLimit: 5,
      seoTitle: "Laundromat For Sale Brooklyn NY - 740 Myrtle Ave | $220K",
      seoDescription: "Brooklyn laundromat for sale on Myrtle Ave. $4K weekly revenue, 37 machines, 10-year lease, recently renovated. Motivated seller asking $220K.",
      seoKeywords: ["laundromat for sale brooklyn", "coin laundry for sale nyc", "brooklyn laundromat investment", "myrtle ave laundromat"],
      slug: "brooklyn-coin-laundry-740-myrtle-ave",
      requiresNDA: false,
      hasValuationReport: false,
      detailLevel: "full",
      completenessScore: 85,
      listedAt: new Date(),
      brokerName: "Steve (Owner)",
      brokerPhone: "516-669-1814",
    },
    financials: {
      grossRevenueOriginal: "208000",
      netRevenueOriginal: "104000",
      averageMonthlyRevenueOriginal: "16000",
      grossRevenueUSD: "208000",
      netRevenueUSD: "104000",
      averageMonthlyRevenueUSD: "16000",
      rentOriginal: "5000",
      utilitiesOriginal: "3000",
      laborOriginal: "0",
      maintenanceOriginal: "800",
      insuranceOriginal: "400",
      otherExpensesOriginal: "800",
      totalExpensesOriginal: "10000",
      rentUSD: "5000",
      utilitiesUSD: "3000",
      laborUSD: "0",
      maintenanceUSD: "800",
      insuranceUSD: "400",
      otherExpensesUSD: "800",
      totalExpensesUSD: "10000",
      netIncomeOriginal: "104000",
      ebitdaOriginal: "104000",
      cashFlowOriginal: "104000",
      netIncomeUSD: "104000",
      ebitdaUSD: "104000",
      cashFlowUSD: "104000",
      profitMargin: "50.00",
      roi: "47.27",
      paybackPeriodMonths: 25,
      financialYear: 2024,
      currency: "USD",
      verified: false,
    },
    equipment: [
      { equipmentType: "washer", brand: "Various", model: "Front Load 18lb", capacity: 18, quantity: 9, condition: "good", yearInstalled: 2005, turnsPerDay: 5, notes: "Refurbished" },
      { equipmentType: "washer", brand: "Various", model: "Front Load 40lb", capacity: 40, quantity: 6, condition: "good", yearInstalled: 2005, turnsPerDay: 4, notes: "Refurbished" },
      { equipmentType: "washer", brand: "Various", model: "Front Load 50lb", capacity: 50, quantity: 2, condition: "good", yearInstalled: 2005, turnsPerDay: 4, notes: "Refurbished" },
      { equipmentType: "dryer", brand: "Various", model: "Commercial Dryer", capacity: 30, quantity: 20, condition: "good", yearInstalled: 2005, turnsPerDay: 5, notes: "Refurbished" },
      { equipmentType: "payment_system", brand: "Coin-Op", model: "Quarter Slots", capacity: 0, quantity: 1, condition: "good", yearInstalled: 2005, notes: "All coin machine operation" },
    ]
  },
  {
    listing: {
      businessType: "laundromat",
      listingType: "broker",
      title: "Modern Coin Laundry - 6226 S. Western Ave",
      description: `Newly remodeled laundromat in prime Los Angeles location with excellent demographics. This 2,070 sq ft facility features state-of-the-art Girbau equipment with Kiosoft card payment system. Located in a high-traffic neighborhood corner with exceptional visibility and parking. Population of 43,000+ within 1-mile radius with 65%+ Hispanic demographics and high renter concentration (45%+). 15-year lease in place with two 5-year options. Site analysis score of 58 points (Excellent Location). Premium opportunity for experienced operators or investors.

EQUIPMENT HIGHLIGHTS:
• 25 Girbau high-efficiency washers (23-80 lb capacity)
• 12 Speed Queen stack dryers (24 pockets)
• Kiosoft card payment system with 2 kiosks
• All equipment installed in 2024 - like new condition

LEASE TERMS:
• 15-year lease with two 5-year options
• $3,000/month base rent (NNN)
• Landlord extremely motivated

FINANCIALS:
• Gross Revenue: $348,000/year ($29,000/month average)
• Net Operating Income: $180,060/year
• Cash Flow After Debt: $127,792/year
• ROI: 63.90%`,
      tagline: "Excellent LA Location with New Equipment & Strong Demographics - $29K Monthly Revenue",
      priceOriginal: "650000",
      currency: "USD",
      priceInUSD: "650000",
      priceVisibility: "public",
      includesRealEstate: false,
      ownerFinancing: true,
      downPaymentPercent: 31,
      interestRate: "8.00",
      financingTermMonths: 120,
      country: "US",
      region: "CA",
      city: "Los Angeles",
      generalLocation: "South Los Angeles - Western Ave Corridor",
      exactAddress: "6226 S. Western Ave, Los Angeles, CA 90047",
      latitude: "33.9825",
      longitude: "-118.3087",
      addressVisibility: "public",
      featuredImage: "/attached_assets/Dexter-Newport_Laundry_1764780894403.png",
      status: "active",
      featured: true,
      prioritySearch: true,
      visibilityBoost: 3,
      subscriptionTier: "showcase",
      mediaLimit: 30,
      videoLimit: 5,
      seoTitle: "Laundromat For Sale Los Angeles - 6226 S Western Ave | $650K",
      seoDescription: "Premium laundromat for sale in South Los Angeles. $29K monthly revenue, new Girbau equipment, Kiosoft payment system. Excellent 58-point location score. 15-year lease.",
      seoKeywords: ["laundromat for sale los angeles", "coin laundry for sale california", "laundromat investment los angeles", "girbau equipment laundromat"],
      slug: "modern-coin-laundry-6226-s-western-los-angeles",
      requiresNDA: false,
      hasValuationReport: true,
      detailLevel: "full",
      completenessScore: 95,
      listedAt: new Date(),
    },
    financials: {
      grossRevenueOriginal: "348000",
      netRevenueOriginal: "180060",
      averageMonthlyRevenueOriginal: "29000",
      grossRevenueUSD: "348000",
      netRevenueUSD: "180060",
      averageMonthlyRevenueUSD: "29000",
      rentOriginal: "3000",
      utilitiesOriginal: "4900",
      laborOriginal: "4320",
      maintenanceOriginal: "450",
      insuranceOriginal: "350",
      otherExpensesOriginal: "975",
      totalExpensesOriginal: "13995",
      rentUSD: "3000",
      utilitiesUSD: "4900",
      laborUSD: "4320",
      maintenanceUSD: "450",
      insuranceUSD: "350",
      otherExpensesUSD: "975",
      totalExpensesUSD: "13995",
      netIncomeOriginal: "180060",
      ebitdaOriginal: "180060",
      cashFlowOriginal: "127792",
      netIncomeUSD: "180060",
      ebitdaUSD: "180060",
      cashFlowUSD: "127792",
      profitMargin: "51.75",
      roi: "63.90",
      paybackPeriodMonths: 43,
      financialYear: 2024,
      currency: "USD",
      verified: false,
    },
    equipment: [
      { equipmentType: "washer", brand: "Speed Queen", model: "Topload", capacity: 25, quantity: 4, condition: "excellent", yearInstalled: 2024, turnsPerDay: 5 },
      { equipmentType: "washer", brand: "Girbau", model: "HS-6023", capacity: 23, quantity: 8, condition: "excellent", yearInstalled: 2024, turnsPerDay: 5 },
      { equipmentType: "washer", brand: "Girbau", model: "HS-6030", capacity: 30, quantity: 3, condition: "excellent", yearInstalled: 2024, turnsPerDay: 5 },
      { equipmentType: "washer", brand: "Girbau", model: "HS-6045", capacity: 45, quantity: 6, condition: "excellent", yearInstalled: 2024, turnsPerDay: 5 },
      { equipmentType: "washer", brand: "Girbau", model: "HS-6060", capacity: 60, quantity: 2, condition: "excellent", yearInstalled: 2024, turnsPerDay: 5 },
      { equipmentType: "washer", brand: "Girbau", model: "HS-6080", capacity: 80, quantity: 2, condition: "excellent", yearInstalled: 2024, turnsPerDay: 5 },
      { equipmentType: "dryer", brand: "Speed Queen", model: "Stack Dryer", capacity: 30, quantity: 12, condition: "excellent", yearInstalled: 2024, turnsPerDay: 5, notes: "24 pockets total" },
      { equipmentType: "payment_system", brand: "Kiosoft", model: "Card Kiosk", capacity: 0, quantity: 2, condition: "excellent", yearInstalled: 2024, notes: "Card-only payment system with initial card inventory" },
      { equipmentType: "vending", brand: "Various", model: "Soap Dispenser", capacity: 0, quantity: 1, condition: "excellent", yearInstalled: 2024 },
      { equipmentType: "vending", brand: "Various", model: "Candy/Soda Machine", capacity: 0, quantity: 1, condition: "excellent", yearInstalled: 2024 },
    ]
  },
  {
    listing: {
      businessType: "laundromat",
      listingType: "broker",
      title: "Turnkey Laundromat - 110 Central Ave N, Laporte",
      description: `Spin your way into steady returns with this turnkey laundromat! Well-maintained and fully operational—perfect for first-time buyers or seasoned investors!

This charming small-town laundromat offers:
• Fully operational coin-op equipment
• Well-maintained facility with wood-paneled interior
• Standalone building with excellent curb appeal
• Steady local customer base in growing community
• Low overhead and easy to manage

MLS #: 6731755
Listed by Kristine Walsh - Dane Arthur Real Estate Agency
Contact: 218-255-0096 | kristinewalshrealestate@gmail.com`,
      tagline: "Turnkey Laundromat - Perfect for First-Time Buyers or Investors - MLS# 6731755",
      priceOriginal: "60000",
      currency: "USD",
      priceInUSD: "60000",
      priceVisibility: "public",
      includesRealEstate: false,
      ownerFinancing: false,
      country: "US",
      region: "MN",
      city: "Laporte",
      generalLocation: "Northern Minnesota - Hubbard County",
      exactAddress: "110 Central Avenue N, Laporte, MN 56461",
      latitude: "47.2108",
      longitude: "-94.7575",
      addressVisibility: "public",
      featuredImage: "/attached_assets/MN_1764782701115.jpg",
      status: "active",
      featured: true,
      prioritySearch: true,
      visibilityBoost: 2,
      subscriptionTier: "showcase",
      mediaLimit: 30,
      videoLimit: 5,
      seoTitle: "Laundromat For Sale Laporte MN - 110 Central Ave | $60K",
      seoDescription: "Turnkey laundromat for sale in Laporte, Minnesota. Well-maintained, fully operational. Perfect for first-time buyers. MLS# 6731755.",
      seoKeywords: ["laundromat for sale minnesota", "coin laundry for sale mn", "laporte laundromat", "small town laundromat for sale"],
      slug: "turnkey-laundromat-110-central-ave-laporte-mn",
      requiresNDA: false,
      hasValuationReport: false,
      detailLevel: "standard",
      completenessScore: 75,
      listedAt: new Date(),
    },
    financials: {
      grossRevenueOriginal: "48000",
      netRevenueOriginal: "24000",
      averageMonthlyRevenueOriginal: "4000",
      grossRevenueUSD: "48000",
      netRevenueUSD: "24000",
      averageMonthlyRevenueUSD: "4000",
      rentOriginal: "800",
      utilitiesOriginal: "600",
      laborOriginal: "0",
      maintenanceOriginal: "200",
      insuranceOriginal: "150",
      otherExpensesOriginal: "250",
      totalExpensesOriginal: "2000",
      rentUSD: "800",
      utilitiesUSD: "600",
      laborUSD: "0",
      maintenanceUSD: "200",
      insuranceUSD: "150",
      otherExpensesUSD: "250",
      totalExpensesUSD: "2000",
      netIncomeOriginal: "24000",
      ebitdaOriginal: "24000",
      cashFlowOriginal: "24000",
      netIncomeUSD: "24000",
      ebitdaUSD: "24000",
      cashFlowUSD: "24000",
      profitMargin: "50.00",
      roi: "40.00",
      paybackPeriodMonths: 30,
      financialYear: 2024,
      currency: "USD",
      verified: false,
    },
    equipment: [
      { equipmentType: "washer", brand: "Various", model: "Front Load", capacity: 20, quantity: 8, condition: "good", yearInstalled: 2018, turnsPerDay: 4 },
      { equipmentType: "dryer", brand: "Various", model: "Commercial Dryer", capacity: 30, quantity: 6, condition: "good", yearInstalled: 2018, turnsPerDay: 4 },
      { equipmentType: "payment_system", brand: "Coin-Op", model: "Quarter Slots", capacity: 0, quantity: 1, condition: "good", yearInstalled: 2018 },
    ]
  },
  {
    listing: {
      businessType: "laundromat",
      listingType: "broker",
      title: "Newport Beach Fluff & Fold Opportunity - 200 30th Street",
      description: `UNIQUE ORANGE COUNTY OPPORTUNITY - Develop a fluff & fold/pickup & delivery business in one of California's most desirable locations!

This is NOT your typical laundromat - this is an opportunity to build a premium wash-and-fold service in affluent Newport Beach. The owner advises current income covers overhead but the REAL opportunity lies in developing fluff & fold services for the high-income demographic.

BROKER: Lawrence Larsen "Laundromat Larry" - 50+ years experience
Phone: 714-390-9969 | CA DRE 49460 | Insurance DOI: 0553938
Larry has owned 50+ laundromats, designed 135+ stores, and distributed millions in equipment nationally.

PROPERTY HIGHLIGHTS:
• Prime Newport Beach location - high-income demographics
• Recently upgraded with new Dexter equipment
• New roof, exterior paint, and signage
• Dual payment system: Coin + PayRange mobile
• Full security camera system with Ubiquiti network
• 20-year lease available for qualified buyers

EQUIPMENT (All Dexter):
• 2 Dexter T800 (80lb) @ $8.50/load
• 6 Dexter T600 (60lb) @ $6.75/load
• 8 Dexter T400 (40lb) @ $5.00/load
• 8 Stack Dryers @ $0.25/4min
• Standard Change Makers (2 hoppers + bill sorter)
• Seaga vending with soap

IT INFRASTRUCTURE:
• Ubiquiti Dream Machine Pro with 11 cameras
• CyberPower battery backup
• Ring doorbell for virtual attendant
• Samsung 43" TV with Loop.Net music/rules

LEASE TERMS (Graduated - landlord motivated):
• Years 1-3: $4,000 + $1,722 NNN = $5,722/mo
• Years 4-6: $4,500 + $1,722 NNN = $6,222/mo
• Years 7-12: $5,400 + $1,722 NNN = $7,122/mo
• Years 13-20+: $5,562 + $1,722 NNN = $7,284/mo

FINANCIALS (8-month verified Jan-Aug):
• Total Income: $82,752 ($10,344/mo avg)
• Cash: $43,263 | PayRange: $39,516
• Gross Profit: $80,410 (after COGS)
• Total Expenses: $69,017
• Net Ordinary Income: $11,393

Owner acquired for $200,000 and invested in new roof, paint, signs, and Dexter equipment upgrade.`,
      tagline: "Prime Newport Beach Location - Fluff & Fold Development Opportunity - 20-Year Lease Available",
      priceOriginal: "250000",
      currency: "USD",
      priceInUSD: "250000",
      priceVisibility: "public",
      includesRealEstate: false,
      ownerFinancing: true,
      country: "US",
      region: "CA",
      city: "Newport Beach",
      generalLocation: "Orange County - Newport Beach",
      exactAddress: "200 30th Street, Newport Beach, CA",
      latitude: "33.6189",
      longitude: "-117.9298",
      addressVisibility: "public",
      featuredImage: "/attached_assets/Dexter-Newport_Laundry_1764784750639.png",
      status: "active",
      featured: true,
      prioritySearch: true,
      visibilityBoost: 3,
      subscriptionTier: "diamond",
      mediaLimit: 50,
      videoLimit: 10,
      seoTitle: "Laundromat For Sale Newport Beach CA - Fluff & Fold Opportunity | Premium Location",
      seoDescription: "Prime Newport Beach laundromat for sale. Dexter equipment, 20-year lease available. Perfect for fluff & fold development in affluent Orange County location.",
      seoKeywords: ["laundromat for sale newport beach", "orange county laundromat for sale", "fluff and fold business for sale", "dexter laundry equipment"],
      slug: "newport-beach-fluff-fold-opportunity-200-30th-street",
      requiresNDA: false,
      hasValuationReport: true,
      detailLevel: "full",
      completenessScore: 90,
      listedAt: new Date(),
      brokerName: "Lawrence Larsen",
      brokerPhone: "714-390-9969",
      brokerEmail: "larry@laundromat123.com",
      brokerLicense: "CA DRE 49460",
    },
    financials: {
      grossRevenueOriginal: "124128",
      netRevenueOriginal: "17089",
      averageMonthlyRevenueOriginal: "10344",
      grossRevenueUSD: "124128",
      netRevenueUSD: "17089",
      averageMonthlyRevenueUSD: "10344",
      rentOriginal: "5722",
      utilitiesOriginal: "1564",
      laborOriginal: "642",
      maintenanceOriginal: "624",
      insuranceOriginal: "200",
      otherExpensesOriginal: "878",
      totalExpensesOriginal: "8627",
      rentUSD: "5722",
      utilitiesUSD: "1564",
      laborUSD: "642",
      maintenanceUSD: "624",
      insuranceUSD: "200",
      otherExpensesUSD: "878",
      totalExpensesUSD: "8627",
      netIncomeOriginal: "17089",
      ebitdaOriginal: "17089",
      cashFlowOriginal: "17089",
      netIncomeUSD: "17089",
      ebitdaUSD: "17089",
      cashFlowUSD: "17089",
      profitMargin: "13.77",
      roi: "6.84",
      paybackPeriodMonths: 175,
      financialYear: 2024,
      currency: "USD",
      verified: true,
    },
    equipment: [
      { equipmentType: "washer", brand: "Dexter", model: "T800", capacity: 80, quantity: 2, condition: "excellent", yearInstalled: 2023, turnsPerDay: 4, notes: "$8.50/load" },
      { equipmentType: "washer", brand: "Dexter", model: "T600", capacity: 60, quantity: 6, condition: "excellent", yearInstalled: 2023, turnsPerDay: 4, notes: "$6.75/load" },
      { equipmentType: "washer", brand: "Dexter", model: "T400", capacity: 40, quantity: 8, condition: "excellent", yearInstalled: 2023, turnsPerDay: 4, notes: "$5.00/load" },
      { equipmentType: "dryer", brand: "Dexter", model: "Stack Dryer", capacity: 45, quantity: 8, condition: "excellent", yearInstalled: 2023, turnsPerDay: 4, notes: "$0.25/4min - $1.00 vend" },
      { equipmentType: "payment_system", brand: "Standard", model: "Change Maker 600", capacity: 0, quantity: 2, condition: "excellent", yearInstalled: 2023, notes: "2 hoppers + bill sorter" },
      { equipmentType: "payment_system", brand: "PayRange", model: "Mobile Payment", capacity: 0, quantity: 1, condition: "excellent", yearInstalled: 2023, notes: "App-based payment" },
      { equipmentType: "vending", brand: "Seaga", model: "N2G4000", capacity: 0, quantity: 1, condition: "excellent", yearInstalled: 2023, notes: "Soap dispenser with side unit" },
      { equipmentType: "security", brand: "Ubiquiti", model: "Dream Machine Pro", capacity: 0, quantity: 1, condition: "excellent", yearInstalled: 2023, notes: "11 cameras - G3/G4 Bullet & Dome" },
    ]
  },
  // Oregon Coast Fresh Coast Laundry Works Chain - 3 Locations
  {
    listing: {
      businessType: "laundromat",
      listingType: "owner",
      title: "Fresh Coast Laundry Works - Coos Bay",
      description: `Premium Oregon Coast laundromat in high-traffic Coos Bay location! Part of a well-established 3-location chain, this Fresh Coast Laundry Works facility offers excellent cash flow with professional Dexter equipment and modern CCI FasCard cashless payment system.

CHAIN OVERVIEW:
• Part of 3-location Fresh Coast Laundry Works chain (Coos Bay, North Bend, Reedsport)
• All locations identically equipped with Dexter commercial equipment
• Combined chain grossing $665,000 annually
• Owner selling business only - favorable lease terms available

PROPERTY HIGHLIGHTS:
• Prime Coos Bay, Oregon location with excellent visibility
• Professional commercial-grade fit-out with modern interior
• Large parking lot with ADA accessibility
• High coastal tourism traffic plus strong local demographics

EQUIPMENT:
• All Dexter commercial washers and dryers
• CCI FasCard cashless payment system
• Professional folding tables and seating
• Modern, well-maintained facility

FINANCIAL OPPORTUNITY:
• Asking Price: $600,000 (this location)
• Combined Chain Price: $1,800,000 for all 3 locations
• Estimated Annual Revenue: ~$222,000 per location
• Owner owns real estate - favorable lease terms for new operator
• No owner financing available

This is an exceptional opportunity to acquire a turnkey coastal laundromat with proven revenue and professional equipment. Owner is motivated and ready to work with qualified buyers on favorable lease terms.

CONTACT: 541-912-6034 (Owner - Direct)`,
      tagline: "Oregon Coast Laundromat - Part of 3-Location Chain - Dexter Equipment - FasCard Payment",
      priceOriginal: "600000",
      currency: "USD",
      priceInUSD: "600000",
      priceVisibility: "public",
      includesRealEstate: false,
      ownerFinancing: false,
      country: "US",
      region: "OR",
      city: "Coos Bay",
      generalLocation: "Oregon Coast - Coos Bay/North Bend Area",
      exactAddress: "Coos Bay, OR 97420",
      latitude: "43.3665",
      longitude: "-124.2179",
      addressVisibility: "public",
      featuredImage: "/attached_assets/IMG_5929_1765289819133.jpeg",
      status: "active",
      featured: true,
      prioritySearch: true,
      visibilityBoost: 3,
      subscriptionTier: "showcase",
      mediaLimit: 30,
      videoLimit: 5,
      seoTitle: "Laundromat For Sale Coos Bay Oregon | Fresh Coast Laundry Works $600K",
      seoDescription: "Established Oregon coast laundromat for sale in Coos Bay. Part of 3-location chain, Dexter equipment, FasCard payment. $222K annual revenue. Favorable lease terms.",
      seoKeywords: ["laundromat for sale oregon", "coos bay laundromat", "oregon coast laundromat", "dexter laundromat for sale"],
      slug: "fresh-coast-laundry-works-coos-bay",
      requiresNDA: false,
      hasValuationReport: false,
      detailLevel: "full",
      completenessScore: 90,
      listedAt: new Date(),
      brokerName: "Owner Direct",
      brokerPhone: "541-912-6034",
    },
    financials: {
      grossRevenueOriginal: "222000",
      netRevenueOriginal: "111000",
      averageMonthlyRevenueOriginal: "18500",
      grossRevenueUSD: "222000",
      netRevenueUSD: "111000",
      averageMonthlyRevenueUSD: "18500",
      rentOriginal: "3500",
      utilitiesOriginal: "2500",
      laborOriginal: "0",
      maintenanceOriginal: "600",
      insuranceOriginal: "400",
      otherExpensesOriginal: "500",
      totalExpensesUSD: "7500",
      netIncomeOriginal: "111000",
      ebitdaOriginal: "111000",
      cashFlowOriginal: "111000",
      netIncomeUSD: "111000",
      ebitdaUSD: "111000",
      cashFlowUSD: "111000",
      profitMargin: "50.00",
      roi: "18.50",
      paybackPeriodMonths: 65,
      financialYear: 2024,
      currency: "USD",
      verified: false,
    },
    equipment: [
      { equipmentType: "washer", brand: "Dexter", model: "T-600", capacity: 60, quantity: 4, condition: "excellent", yearInstalled: 2020, turnsPerDay: 4 },
      { equipmentType: "washer", brand: "Dexter", model: "T-450", capacity: 45, quantity: 6, condition: "excellent", yearInstalled: 2020, turnsPerDay: 5 },
      { equipmentType: "washer", brand: "Dexter", model: "T-300", capacity: 30, quantity: 8, condition: "excellent", yearInstalled: 2020, turnsPerDay: 5 },
      { equipmentType: "dryer", brand: "Dexter", model: "Stack Dryer", capacity: 45, quantity: 10, condition: "excellent", yearInstalled: 2020, turnsPerDay: 5 },
      { equipmentType: "payment_system", brand: "CCI", model: "FasCard", capacity: 0, quantity: 1, condition: "excellent", yearInstalled: 2020, notes: "Cashless card payment system" },
    ]
  },
  {
    listing: {
      businessType: "laundromat",
      listingType: "owner",
      title: "Fresh Coast Laundry Works - North Bend",
      description: `Excellent Oregon Coast laundromat opportunity in North Bend! Part of the successful Fresh Coast Laundry Works chain, this corner location features high visibility with distinctive teal roof and professional signage.

CHAIN OVERVIEW:
• Part of 3-location Fresh Coast Laundry Works chain (Coos Bay, North Bend, Reedsport)
• All locations identically equipped with Dexter commercial equipment
• Combined chain grossing $665,000 annually
• Owner selling business only - favorable lease terms available

PROPERTY HIGHLIGHTS:
• Corner location in North Bend, OR with exceptional visibility
• Distinctive teal roof and professional dual signage
• Fenced property with ample parking
• Modern interior with professional equipment layout

EQUIPMENT:
• All Dexter commercial washers and dryers
• CCI FasCard cashless payment system
• Commercial folding tables
• Well-maintained, clean facility

FINANCIAL OPPORTUNITY:
• Asking Price: $600,000 (this location)
• Combined Chain Price: $1,800,000 for all 3 locations
• Estimated Annual Revenue: ~$222,000 per location
• Owner owns real estate - favorable lease terms for new operator
• No owner financing available

Perfect for an operator looking to acquire a proven coastal business with strong fundamentals and modern equipment. All three locations can be purchased together or individually.

CONTACT: 541-912-6034 (Owner - Direct)`,
      tagline: "Corner Location - Oregon Coast Chain - Dexter Equipment - High Visibility",
      priceOriginal: "600000",
      currency: "USD",
      priceInUSD: "600000",
      priceVisibility: "public",
      includesRealEstate: false,
      ownerFinancing: false,
      country: "US",
      region: "OR",
      city: "North Bend",
      generalLocation: "Oregon Coast - Coos Bay/North Bend Area",
      exactAddress: "North Bend, OR 97459",
      latitude: "43.4065",
      longitude: "-124.2243",
      addressVisibility: "public",
      featuredImage: "/attached_assets/IMG_5930_1765289819133.jpeg",
      status: "active",
      featured: true,
      prioritySearch: true,
      visibilityBoost: 3,
      subscriptionTier: "showcase",
      mediaLimit: 30,
      videoLimit: 5,
      seoTitle: "Laundromat For Sale North Bend Oregon | Fresh Coast Laundry $600K",
      seoDescription: "Oregon coast laundromat for sale in North Bend. Corner location, Dexter equipment, CCI FasCard. Part of 3-location chain. $222K revenue. Owner motivated.",
      seoKeywords: ["laundromat for sale oregon", "north bend laundromat", "oregon coast business for sale", "coin laundry oregon"],
      slug: "fresh-coast-laundry-works-north-bend",
      requiresNDA: false,
      hasValuationReport: false,
      detailLevel: "full",
      completenessScore: 90,
      listedAt: new Date(),
      brokerName: "Owner Direct",
      brokerPhone: "541-912-6034",
    },
    financials: {
      grossRevenueOriginal: "222000",
      netRevenueOriginal: "111000",
      averageMonthlyRevenueOriginal: "18500",
      grossRevenueUSD: "222000",
      netRevenueUSD: "111000",
      averageMonthlyRevenueUSD: "18500",
      rentOriginal: "3500",
      utilitiesOriginal: "2500",
      laborOriginal: "0",
      maintenanceOriginal: "600",
      insuranceOriginal: "400",
      otherExpensesOriginal: "500",
      totalExpensesUSD: "7500",
      netIncomeOriginal: "111000",
      ebitdaOriginal: "111000",
      cashFlowOriginal: "111000",
      netIncomeUSD: "111000",
      ebitdaUSD: "111000",
      cashFlowUSD: "111000",
      profitMargin: "50.00",
      roi: "18.50",
      paybackPeriodMonths: 65,
      financialYear: 2024,
      currency: "USD",
      verified: false,
    },
    equipment: [
      { equipmentType: "washer", brand: "Dexter", model: "T-600", capacity: 60, quantity: 4, condition: "excellent", yearInstalled: 2020, turnsPerDay: 4 },
      { equipmentType: "washer", brand: "Dexter", model: "T-450", capacity: 45, quantity: 6, condition: "excellent", yearInstalled: 2020, turnsPerDay: 5 },
      { equipmentType: "washer", brand: "Dexter", model: "T-300", capacity: 30, quantity: 8, condition: "excellent", yearInstalled: 2020, turnsPerDay: 5 },
      { equipmentType: "dryer", brand: "Dexter", model: "Stack Dryer", capacity: 45, quantity: 10, condition: "excellent", yearInstalled: 2020, turnsPerDay: 5 },
      { equipmentType: "payment_system", brand: "CCI", model: "FasCard", capacity: 0, quantity: 1, condition: "excellent", yearInstalled: 2020, notes: "Cashless card payment system" },
    ]
  },
  {
    listing: {
      businessType: "laundromat",
      listingType: "owner",
      title: "Fresh Coast Laundry Works - Reedsport",
      description: `Southern Oregon Coast laundromat in Reedsport! Part of the established Fresh Coast Laundry Works chain, this location serves the Reedsport/Winchester Bay community with professional Dexter equipment and modern amenities.

CHAIN OVERVIEW:
• Part of 3-location Fresh Coast Laundry Works chain (Coos Bay, North Bend, Reedsport)
• All locations identically equipped with Dexter commercial equipment
• Combined chain grossing $665,000 annually
• Owner selling business only - favorable lease terms available

PROPERTY HIGHLIGHTS:
• Reedsport, Oregon location serving coastal community
• Fresh paved parking lot with clear striping
• Professional signage and curb appeal
• Clean, modern interior with natural lighting

EQUIPMENT:
• All Dexter commercial washers and dryers
• CCI FasCard cashless payment system
• Commercial grade folding stations
• Maintained to high standards

FINANCIAL OPPORTUNITY:
• Asking Price: $600,000 (this location)
• Combined Chain Price: $1,800,000 for all 3 locations
• Estimated Annual Revenue: ~$222,000 per location
• Owner owns real estate - favorable lease terms for new operator
• No owner financing available

Excellent opportunity for a buyer looking to enter the laundromat business with a proven operation. Consider acquiring the entire 3-location chain for enhanced economies of scale.

CONTACT: 541-912-6034 (Owner - Direct)`,
      tagline: "Reedsport Oregon Coast - 3-Location Chain - Dexter Equipment - Turnkey Operation",
      priceOriginal: "600000",
      currency: "USD",
      priceInUSD: "600000",
      priceVisibility: "public",
      includesRealEstate: false,
      ownerFinancing: false,
      country: "US",
      region: "OR",
      city: "Reedsport",
      generalLocation: "Oregon Coast - Douglas County",
      exactAddress: "Reedsport, OR 97467",
      latitude: "43.7026",
      longitude: "-124.0967",
      addressVisibility: "public",
      featuredImage: "/attached_assets/IMG_5931_1765289819133.jpeg",
      status: "active",
      featured: true,
      prioritySearch: true,
      visibilityBoost: 3,
      subscriptionTier: "showcase",
      mediaLimit: 30,
      videoLimit: 5,
      seoTitle: "Laundromat For Sale Reedsport Oregon | Fresh Coast Laundry $600K",
      seoDescription: "Reedsport Oregon laundromat for sale. Part of 3-location coastal chain, Dexter equipment, modern facility. $222K annual revenue. Favorable lease terms available.",
      seoKeywords: ["laundromat for sale oregon", "reedsport laundromat", "oregon coast laundromat for sale", "douglas county business"],
      slug: "fresh-coast-laundry-works-reedsport",
      requiresNDA: false,
      hasValuationReport: false,
      detailLevel: "full",
      completenessScore: 90,
      listedAt: new Date(),
      brokerName: "Owner Direct",
      brokerPhone: "541-912-6034",
    },
    financials: {
      grossRevenueOriginal: "221000",
      netRevenueOriginal: "110500",
      averageMonthlyRevenueOriginal: "18416",
      grossRevenueUSD: "221000",
      netRevenueUSD: "110500",
      averageMonthlyRevenueUSD: "18416",
      rentOriginal: "3500",
      utilitiesOriginal: "2500",
      laborOriginal: "0",
      maintenanceOriginal: "600",
      insuranceOriginal: "400",
      otherExpensesOriginal: "500",
      totalExpensesUSD: "7500",
      netIncomeOriginal: "110500",
      ebitdaOriginal: "110500",
      cashFlowOriginal: "110500",
      netIncomeUSD: "110500",
      ebitdaUSD: "110500",
      cashFlowUSD: "110500",
      profitMargin: "50.00",
      roi: "18.42",
      paybackPeriodMonths: 65,
      financialYear: 2024,
      currency: "USD",
      verified: false,
    },
    equipment: [
      { equipmentType: "washer", brand: "Dexter", model: "T-600", capacity: 60, quantity: 4, condition: "excellent", yearInstalled: 2020, turnsPerDay: 4 },
      { equipmentType: "washer", brand: "Dexter", model: "T-450", capacity: 45, quantity: 6, condition: "excellent", yearInstalled: 2020, turnsPerDay: 5 },
      { equipmentType: "washer", brand: "Dexter", model: "T-300", capacity: 30, quantity: 8, condition: "excellent", yearInstalled: 2020, turnsPerDay: 5 },
      { equipmentType: "dryer", brand: "Dexter", model: "Stack Dryer", capacity: 45, quantity: 10, condition: "excellent", yearInstalled: 2020, turnsPerDay: 5 },
      { equipmentType: "payment_system", brand: "CCI", model: "FasCard", capacity: 0, quantity: 1, condition: "excellent", yearInstalled: 2020, notes: "Cashless card payment system" },
    ]
  },
  {
    listing: {
      businessType: "laundromat",
      listingType: "owner",
      title: "Absentee Brooklyn Laundromat - 17 ISPO Washers & 20 Dexter Dryers",
      description: `Great opportunity in a prime Brooklyn location! Recently renovated, 100% absentee-run laundromat surrounded by apartment buildings — the ideal customer base for consistent, recurring revenue.

PROPERTY HIGHLIGHTS:
• Prime Brooklyn location surrounded by high-density apartment buildings
• Recently renovated interior — move-in ready for a new owner
• 100% absentee operation — no owner presence required
• Perfect for investors or first-time buyers seeking passive income

EQUIPMENT (37 Total Machines):
• 17 ISPO Washers — commercial-grade, recently serviced
• 20 Dexter Dryers — industry-leading reliability and energy efficiency
• All machines in excellent working condition post-renovation

WHY THIS LOCATION WINS:
Brooklyn's dense residential neighborhoods create a built-in, loyal customer base. Apartment dwellers rarely have in-unit laundry, making this location a necessity — not a convenience. High foot traffic, strong repeat business, and recession-resistant cash flow.

TERMS:
• Asking Price: $165,000
• Operation: 100% Absentee — ideal for passive investors
• Asset Sale — buy the business and equipment

CONTACT: (909) 452-1774 (Call Today)`,
      tagline: "100% Absentee Brooklyn Laundromat - 37 Machines - Surrounded by Apartments - $165K",
      priceOriginal: "165000",
      currency: "USD",
      priceInUSD: "165000",
      priceVisibility: "public",
      includesRealEstate: false,
      ownerFinancing: false,
      country: "US",
      region: "NY",
      city: "Brooklyn",
      generalLocation: "Brooklyn, New York City",
      addressVisibility: "general",
      featuredImage: "/listings/brooklyn-laundromat-165k.jpg",
      status: "active",
      featured: true,
      prioritySearch: true,
      visibilityBoost: 3,
      subscriptionTier: "showcase",
      mediaLimit: 30,
      videoLimit: 5,
      isAttended: false,
      primaryCategory: "retail_laundromat",
      dealType: "turnkey",
      seoTitle: "Absentee Laundromat For Sale Brooklyn NY - 37 Machines | $165K",
      seoDescription: "100% absentee Brooklyn laundromat for sale. 17 ISPO washers & 20 Dexter dryers, recently renovated, surrounded by apartments. Asking $165,000. Call (909) 452-1774.",
      seoKeywords: ["laundromat for sale brooklyn", "absentee laundromat brooklyn", "brooklyn laundromat investment", "ispo washers dexter dryers", "nyc laundromat for sale"],
      slug: "absentee-brooklyn-laundromat-ispo-washers-dexter-dryers",
      requiresNDA: false,
      hasValuationReport: false,
      detailLevel: "standard",
      completenessScore: 80,
      listedAt: new Date(),
      brokerName: "Owner Direct",
      brokerPhone: "(909) 452-1774",
    },
    financials: {
      grossRevenueOriginal: "156000",
      netRevenueOriginal: "60000",
      averageMonthlyRevenueOriginal: "13000",
      grossRevenueUSD: "156000",
      netRevenueUSD: "60000",
      averageMonthlyRevenueUSD: "13000",
      rentOriginal: "5500",
      utilitiesOriginal: "2800",
      laborOriginal: "1500",
      maintenanceOriginal: "600",
      insuranceOriginal: "450",
      otherExpensesOriginal: "650",
      totalExpensesOriginal: "11500",
      rentUSD: "5500",
      utilitiesUSD: "2800",
      laborUSD: "1500",
      maintenanceUSD: "600",
      insuranceUSD: "450",
      otherExpensesUSD: "650",
      totalExpensesUSD: "11500",
      netIncomeOriginal: "60000",
      ebitdaOriginal: "60000",
      cashFlowOriginal: "60000",
      netIncomeUSD: "60000",
      ebitdaUSD: "60000",
      cashFlowUSD: "60000",
      profitMargin: "38.46",
      roi: "36.36",
      paybackPeriodMonths: 33,
      financialYear: 2024,
      currency: "USD",
      verified: false,
    },
    equipment: [
      { equipmentType: "washer", brand: "ISPO", model: "Commercial Front Load", capacity: 30, quantity: 17, condition: "excellent", yearInstalled: 2023, turnsPerDay: 5, notes: "Recently serviced post-renovation" },
      { equipmentType: "dryer", brand: "Dexter", model: "Commercial Stack Dryer", capacity: 30, quantity: 20, condition: "excellent", yearInstalled: 2023, turnsPerDay: 5, notes: "Industry-leading reliability" },
      { equipmentType: "payment_system", brand: "Coin-Op", model: "Coin Slots", capacity: 0, quantity: 1, condition: "good", yearInstalled: 2023 },
    ]
  },
  {
    listing: {
      businessType: "laundromat",
      listingType: "broker",
      title: "$160K Net Absentee Laundromat - Brooklyn, NY (Listing #67881)",
      description: `Well-established, absentee-operated Brooklyn laundromat generating $160,000 net cash flow on $490,000 gross revenue. This high-performing business offers multiple income streams and modern infrastructure — an exceptional opportunity for investors seeking stable, passive income in one of New York's most densely populated boroughs.

FINANCIAL HIGHLIGHTS:
• Asking Price: $775,000 (business only) | $2.65M with real estate
• Gross Revenue: $490,000/year ($40,000+/month average)
• Net Cash Flow: $160,000/year
• Cap Rate: ~20.6% — exceptional for NYC market
• Financing Available: 30–40% down

REVENUE STREAMS (Diversified):
• Self-service coin/card laundry (primary)
• Wash & fold service
• Dry cleaning
• Vending machines
• ATM income

EQUIPMENT & SYSTEMS:
• 40 Speed Queen commercial washers
• CCI card-based payment system (cashless + coin)
• Champ POS system supporting all service lines
• Full wash & fold and dry cleaning infrastructure

OPERATIONS:
• 100% absentee-run with experienced staff in place
• Minimal owner involvement required
• Multiple service lines provide recession-resistant diversification
• Strong, proven performance with consistent monthly revenue

DEAL STRUCTURE OPTIONS:
• Business Only: $775,000 (seller notes: also priced at $850K package)
• With Real Estate: $2,650,000
• Financing: Available with 30–40% down for qualified buyers
• Optional real estate purchase adds long-term asset stability

This is a rare Brooklyn laundromat with verified $160K+ net income, modern card systems, multiple revenue lines, and an experienced absentee team. The optional real estate purchase gives serious investors the chance to own both the business and the asset.

BROKER: Donna Barilla — HedgeStone Business Advisors
📧 donna.barilla@hedgestone.com | 📞 (631) 495-6678
Listing ID: 67881`,
      tagline: "$160K Net Cash Flow — 40 Speed Queen Machines — Multi-Revenue Absentee Brooklyn Laundromat",
      priceOriginal: "775000",
      currency: "USD",
      priceInUSD: "775000",
      priceVisibility: "public",
      includesRealEstate: false,
      ownerFinancing: true,
      downPaymentPercent: 35,
      country: "US",
      region: "NY",
      city: "Brooklyn",
      generalLocation: "Brooklyn, New York City",
      addressVisibility: "general",
      featuredImage: "/listings/brooklyn-hedgestone-67881-flyer.png",
      status: "active",
      featured: true,
      prioritySearch: true,
      visibilityBoost: 5,
      subscriptionTier: "diamond",
      mediaLimit: 50,
      videoLimit: 10,
      isAttended: false,
      hasPickupDelivery: true,
      primaryCategory: "hybrid",
      dealType: "turnkey",
      annualRevenue: "490000",
      capRate: "20.65",
      seoTitle: "Brooklyn Laundromat For Sale - $160K Net Cash Flow | HedgeStone #67881",
      seoDescription: "Absentee Brooklyn laundromat for sale. $490K gross, $160K net, 40 Speed Queen washers, CCI card system. Business $775K or $2.65M with real estate. Financing available.",
      seoKeywords: ["brooklyn laundromat for sale", "absentee laundromat new york", "high cash flow laundromat nyc", "speed queen laundromat for sale", "brooklyn business for sale"],
      slug: "absentee-brooklyn-laundromat-160k-net-hedgestone-67881",
      requiresNDA: false,
      hasValuationReport: true,
      detailLevel: "full",
      completenessScore: 95,
      listedAt: new Date(),
      brokerName: "Donna Barilla",
      brokerPhone: "(631) 495-6678",
      brokerEmail: "donna.barilla@hedgestone.com",
      brokerCompany: "HedgeStone Business Advisors",
    },
    financials: {
      grossRevenueOriginal: "490000",
      netRevenueOriginal: "160000",
      averageMonthlyRevenueOriginal: "40833",
      grossRevenueUSD: "490000",
      netRevenueUSD: "160000",
      averageMonthlyRevenueUSD: "40833",
      rentOriginal: "8000",
      utilitiesOriginal: "5500",
      laborOriginal: "6500",
      maintenanceOriginal: "1200",
      insuranceOriginal: "800",
      otherExpensesOriginal: "1333",
      totalExpensesOriginal: "23333",
      rentUSD: "8000",
      utilitiesUSD: "5500",
      laborUSD: "6500",
      maintenanceUSD: "1200",
      insuranceUSD: "800",
      otherExpensesUSD: "1333",
      totalExpensesUSD: "23333",
      netIncomeOriginal: "160000",
      ebitdaOriginal: "160000",
      cashFlowOriginal: "160000",
      netIncomeUSD: "160000",
      ebitdaUSD: "160000",
      cashFlowUSD: "160000",
      profitMargin: "32.65",
      roi: "20.65",
      paybackPeriodMonths: 58,
      financialYear: 2024,
      currency: "USD",
      verified: true,
    },
    equipment: [
      { equipmentType: "washer", brand: "Speed Queen", model: "Commercial Front Load", capacity: 30, quantity: 40, condition: "excellent", yearInstalled: 2022, turnsPerDay: 5, notes: "Modern Speed Queen commercial grade" },
      { equipmentType: "payment_system", brand: "CCI", model: "Card & Coin System", capacity: 0, quantity: 1, condition: "excellent", yearInstalled: 2022, notes: "CCI card-based payment — cashless & coin" },
      { equipmentType: "payment_system", brand: "Champ", model: "POS System", capacity: 0, quantity: 1, condition: "excellent", yearInstalled: 2022, notes: "Full POS supporting self-service, WDF, dry cleaning" },
      { equipmentType: "vending", brand: "Various", model: "Vending & ATM", capacity: 0, quantity: 2, condition: "excellent", yearInstalled: 2022, notes: "Vending machines + ATM income stream" },
    ]
  },
  {
    listing: {
      businessType: "laundromat",
      listingType: "broker",
      title: "Newly Renovated Brooklyn Laundromat - 1,500 Sq Ft + Basement (Listing #6817)",
      description: `Newly renovated, well-established laundromat in prime Brooklyn location. Surrounded by apartment buildings with a built-in, loyal customer base. This turnkey coin-operated laundromat offers huge upside and potential — priced to sell at $140,000 cash offers only.

PROPERTY HIGHLIGHTS:
• Prime Brooklyn location surrounded by apartment buildings
• Approx. 1,500 sq ft plus full basement (same size attached) — rare additional space
• Newly renovated interior — move-in ready
• Open 7 days a week with extended hours — maximized revenue potential
• Coin-operated — simple, proven cash flow model
• Huge upside and potential for new ownership

EQUIPMENT (37 Total Machines):
• 17 ISPO Washers — commercial-grade, recently serviced
• 20 Dexter Dryers — industry-leading reliability and durability
• All machines in excellent working condition post-renovation

WHY THIS LOCATION:
Brooklyn's dense residential neighborhoods create consistent, repeat laundry customers. Apartment dwellers without in-unit machines need this service weekly — year-round, recession-proof demand. The full basement offers exceptional storage, expansion, or wash & fold service potential not found in most comparable laundromats.

TERMS:
• Asking Price: $140,000
• Cash Offers Only — Priced to Sell
• Motivated Seller

BROKER: Kimberly Greene — HedgeStone Business Advisors
📧 kim.greene@hedgestone.com | 📞 724-503-9510
Listing ID: 6817`,
      tagline: "Newly Renovated - 1,500 Sq Ft + Full Basement - 37 Machines - Cash Offers - $140K",
      priceOriginal: "140000",
      currency: "USD",
      priceInUSD: "140000",
      priceVisibility: "public",
      includesRealEstate: false,
      ownerFinancing: false,
      country: "US",
      region: "NY",
      city: "Brooklyn",
      generalLocation: "Brooklyn, New York City",
      addressVisibility: "general",
      featuredImage: "/listings/brooklyn-hedgestone-140k.jpg",
      status: "active",
      featured: true,
      prioritySearch: true,
      visibilityBoost: 4,
      subscriptionTier: "showcase",
      mediaLimit: 30,
      videoLimit: 5,
      isAttended: false,
      squareFootage: 1500,
      primaryCategory: "retail_laundromat",
      dealType: "turnkey",
      seoTitle: "Newly Renovated Laundromat For Sale Brooklyn NY - 1,500 Sq Ft + Basement | $140K",
      seoDescription: "Newly renovated Brooklyn laundromat for sale. 17 ISPO washers, 20 Dexter dryers, 1,500 sq ft + full basement. Cash offers only. Motivated seller. Call 724-503-9510.",
      seoKeywords: ["renovated laundromat for sale brooklyn", "brooklyn laundromat cash offer", "ispo washers dexter dryers brooklyn", "laundromat with basement brooklyn", "nyc laundromat investment"],
      slug: "newly-renovated-brooklyn-laundromat-1500-sqft-hedgestone-6817",
      requiresNDA: false,
      hasValuationReport: false,
      detailLevel: "standard",
      completenessScore: 82,
      listedAt: new Date(),
      brokerName: "Kimberly Greene",
      brokerPhone: "724-503-9510",
      brokerEmail: "kim.greene@hedgestone.com",
      brokerCompany: "HedgeStone Business Advisors",
    },
    financials: {
      grossRevenueOriginal: "120000",
      netRevenueOriginal: "48000",
      averageMonthlyRevenueOriginal: "10000",
      grossRevenueUSD: "120000",
      netRevenueUSD: "48000",
      averageMonthlyRevenueUSD: "10000",
      rentOriginal: "4500",
      utilitiesOriginal: "2800",
      laborOriginal: "0",
      maintenanceOriginal: "600",
      insuranceOriginal: "450",
      otherExpensesOriginal: "650",
      totalExpensesOriginal: "9000",
      rentUSD: "4500",
      utilitiesUSD: "2800",
      laborUSD: "0",
      maintenanceUSD: "600",
      insuranceUSD: "450",
      otherExpensesUSD: "650",
      totalExpensesUSD: "9000",
      netIncomeOriginal: "48000",
      ebitdaOriginal: "48000",
      cashFlowOriginal: "48000",
      netIncomeUSD: "48000",
      ebitdaUSD: "48000",
      cashFlowUSD: "48000",
      profitMargin: "40.00",
      roi: "34.29",
      paybackPeriodMonths: 35,
      financialYear: 2024,
      currency: "USD",
      verified: false,
    },
    equipment: [
      { equipmentType: "washer", brand: "ISPO", model: "Commercial Front Load", capacity: 30, quantity: 17, condition: "excellent", yearInstalled: 2023, turnsPerDay: 5, notes: "Newly serviced post-renovation" },
      { equipmentType: "dryer", brand: "Dexter", model: "Commercial Dryer", capacity: 30, quantity: 20, condition: "excellent", yearInstalled: 2023, turnsPerDay: 5, notes: "Industry-leading reliability" },
      { equipmentType: "payment_system", brand: "Coin-Op", model: "Quarter Slots", capacity: 0, quantity: 1, condition: "good", yearInstalled: 2023, notes: "Coin operated — simple cash flow" },
    ]
  },
  {
    listing: {
      businessType: "laundromat",
      listingType: "broker",
      title: "Westover Laundromat - 327 Holland Ave, WV (Auction - Building & Land Included)",
      description: `CASHFLOWING LAUNDROMAT, BUILDING AND LAND FOR SALE — AUCTION IN PROGRESS!

Current bid: $730,000 (as of March 10, 2026). Reserve price: $800,000. Bidding ends March 26, 2026 at 6:00 PM. All bids are publicly disclosed on the auctioneer's website for full transparency.

📍 LOCATION: 327 Holland Avenue, Westover, WV 26501 — Greater Morgantown area. High-traffic commercial corridor serving West Virginia University (approx. 26,000 students), an ever-expanding WVU Medical Center, Alzheimer's Institute, Cancer Center, Golisano Children's Hospital, flourishing oil & gas headquarters, and surrounding businesses.

🏗️ PROPERTY:
• 7,616 +/- sq ft building (former Rite Aid Pharmacy) — converted to laundromat in 2021
• 0.50 +/- acre parcel of land
• Sale includes building, land, and ALL laundromat equipment

💰 FINANCIALS:
• Conservative, stabilized monthly average income from laundry machines: ~$18,500
• Annual machine revenue: ~$222,000
• Additional ARCADE INCOME from game room on premises
• Additional RENTAL INCOME from separate tenant in building
• Equipment cost at purchase (2021): $429,415.66

⚙️ EQUIPMENT — ALL NEW ELECTROLUX (purchased 2021):
• All-new Electrolux brand washers and dryers (stacked configuration)
• 2,500+ customers registered via Electrolux app for cashless payment
• Full arcade / game room with pool tables and arcade machines (additional revenue)
• Equipment cost: $429,415.66 at purchase — installed 2021, excellent condition

📈 VALUE-ADD OPPORTUNITIES:
• Add wash-dry-fold service for substantial additional revenue
• Subscription plans for local WVU students, businesses, and residents
• Pickup & delivery service model
• Nail/hair salon or other business in available building space
• Multi-revenue model: real estate ownership + laundromat + WDF + rental + salon

WHY SELLING: Sellers are in their mid-70s and desire to liquidate business interests in a timely manner. The transparent auction process discloses all bids publicly — no hidden offers.

Contact: Matt Gutta Auction and Realty Service | mattguttaauctions.com | info@mattguttaauctions.com | 304-288-0531
Matthew S. Gutta, Esq. — Broker & Auctioneer, WV Auctioneer License #2493, WV Real Estate Broker License #WVB240301049`,
      tagline: "Auction: $710K Current Bid — Building + Land + All-New Electrolux Equipment — $18.5K/Mo Machine Revenue",
      priceOriginal: "710000",
      currency: "USD",
      priceInUSD: "710000",
      priceVisibility: "public",
      includesRealEstate: true,
      realEstateValue: "500000",
      ownerFinancing: false,
      country: "US",
      region: "WV",
      city: "Westover",
      generalLocation: "Westover (Greater Morgantown) — WVU Area",
      exactAddress: "327 Holland Avenue, Westover, WV 26501",
      latitude: "39.6472",
      longitude: "-79.9553",
      addressVisibility: "public",
      featuredImage: "/listings/westover-laundromat-exterior.png",
      status: "active",
      featured: true,
      prioritySearch: true,
      visibilityBoost: 4,
      subscriptionTier: "diamond",
      mediaLimit: 999,
      videoLimit: 20,
      seoTitle: "Laundromat For Sale Westover WV — Building & Land Included | Auction",
      seoDescription: "Cashflowing laundromat for sale in Westover WV (Morgantown area). 7,616 sq ft building + 0.50 acre land included. All-new Electrolux equipment, $18,500/mo machine revenue, 2,500+ app customers. Auction ends March 26, 2026.",
      seoKeywords: ["laundromat for sale west virginia", "laundromat building for sale wv", "westover laundromat auction", "morgantown laundromat for sale", "laundromat with real estate wv"],
      slug: "westover-laundromat-327-holland-ave-wv",
      requiresNDA: false,
      hasValuationReport: false,
      detailLevel: "full",
      completenessScore: 95,
      listedAt: new Date(),
      isAttended: true,
      squareFootage: 7616,
      primaryCategory: "retail_laundromat",
      dealType: "turnkey",
      annualRevenue: "246000",
      cleanbiScore: 87,
      cleanbiGrade: "A",
      brokerName: "Matthew S. Gutta, Esq.",
      brokerPhone: "304-288-0531",
      brokerEmail: "info@mattguttaauctions.com",
      brokerCompany: "Matt Gutta Auction and Realty Service",
      brokerLicense: "WV Auctioneer #2493 / RE Broker #WVB240301049",
      carouselFeatured: true,
    },
    financials: {
      grossRevenueOriginal: "246000",
      netRevenueOriginal: "134400",
      averageMonthlyRevenueOriginal: "20500",
      grossRevenueUSD: "246000",
      netRevenueUSD: "134400",
      averageMonthlyRevenueUSD: "20500",
      rentOriginal: "0",
      utilitiesOriginal: "3500",
      laborOriginal: "1500",
      maintenanceOriginal: "1000",
      insuranceOriginal: "700",
      otherExpensesOriginal: "600",
      totalExpensesOriginal: "7300",
      rentUSD: "0",
      utilitiesUSD: "3500",
      laborUSD: "1500",
      maintenanceUSD: "1000",
      insuranceUSD: "700",
      otherExpensesUSD: "600",
      totalExpensesUSD: "7300",
      netIncomeOriginal: "134400",
      ebitdaOriginal: "134400",
      cashFlowOriginal: "134400",
      netIncomeUSD: "134400",
      ebitdaUSD: "134400",
      cashFlowUSD: "134400",
      profitMargin: "54.63",
      roi: "18.93",
      paybackPeriodMonths: 63,
      financialYear: 2025,
      currency: "USD",
      verified: false,
    },
    equipment: [
      { equipmentType: "washer", brand: "Electrolux", model: "Commercial Front Load", capacity: 30, quantity: 12, condition: "excellent", yearInstalled: 2021, turnsPerDay: 5, notes: "All-new 2021, Electrolux app payment" },
      { equipmentType: "dryer", brand: "Electrolux", model: "Stack Dryer", capacity: 30, quantity: 24, condition: "excellent", yearInstalled: 2021, turnsPerDay: 6, notes: "Stacked configuration, all-new 2021" },
      { equipmentType: "payment_system", brand: "Electrolux", model: "Electrolux App / Kiosk", capacity: 0, quantity: 1, condition: "excellent", yearInstalled: 2021, notes: "2,500+ registered app customers" },
      { equipmentType: "ancillary", brand: "Various", model: "Arcade & Game Room", capacity: 0, quantity: 1, condition: "good", yearInstalled: 2021, notes: "Pool tables, arcade machines — additional revenue stream" },
    ],
    media: [
      { type: "image", url: "/listings/westover-laundromat-exterior.png", title: "Westover Laundromat — Exterior (7,616 sq ft building)", sortOrder: 0 },
      { type: "image", url: "/listings/westover-laundromat-machines.png", title: "All-New Electrolux Machines — Installed 2021", sortOrder: 1 },
      { type: "image", url: "/listings/westover-laundromat-arcade.png", title: "Arcade & Game Room — Additional Revenue", sortOrder: 2 },
      { type: "image", url: "/listings/westover-laundromat-survey.png", title: "Plat Survey — 0.50 Acre Parcel, Holland Ave", sortOrder: 3 },
    ]
  },
  {
    listing: {
      businessType: "laundromat",
      listingType: "broker",
      title: "Thriving Absentee-Run Manhattan Laundromat – East Harlem",
      description: `Premium absentee-run laundromat in one of Manhattan's highest-density rental neighborhoods. This turnkey operation runs fully staffed with NO owner involvement required — staff already in place and operations are smooth. Located in East Harlem, NYC with 89% renter occupancy in the immediate trade area and extremely high foot traffic.

HIGHLIGHTS:
• $400,000 gross annual revenue
• $150,000 net income — 37.5% profit margin
• 100% absentee-run with trained staff in place
• High-density East Harlem neighborhood — 89% renters
• Extremely strong recurring customer base

EQUIPMENT (52 Total Machines — All Dexter 2017):
• 26 Dexter commercial washers (2017)
• 26 Dexter commercial dryers (2017)
• Modern, reliable fleet — all same brand for easy parts sourcing
• No deferred maintenance — ready for new ownership

WHY THIS WORKS:
• Manhattan's East Harlem is one of NYC's most laundromat-dependent corridors
• 89% renter concentration = guaranteed recurring need for coin laundry
• Absentee model proven over years — management team is experienced
• Dexter 2017 equipment at mid-life = 5–8 more years of solid performance

FINANCIALS:
• Asking Price: $599,000
• Gross Revenue: $400,000/year
• Net Income: $150,000/year
• CAP Rate: 25%
• Gross Revenue Multiple: 1.5x
• Payback Period: ~4 years

Listed by Hedgestone Business Advisors | Listing ID: 68370
Contact Ryan Greene: Ryan.Greene@hedgestone.com | 724-503-9139`,
      tagline: "Absentee Manhattan Laundromat – $150K Net – 52 Dexter Machines – 89% Renter Market",
      priceOriginal: "599000",
      currency: "USD",
      priceInUSD: "599000",
      priceVisibility: "public",
      includesRealEstate: false,
      ownerFinancing: false,
      country: "US",
      region: "NY",
      city: "New York",
      generalLocation: "East Harlem, Manhattan, NY",
      exactAddress: "East Harlem, Manhattan, NY (exact address provided upon NDA)",
      latitude: "40.7957",
      longitude: "-73.9389",
      addressVisibility: "general",
      featuredImage: "/listing-manhattan-hedgestone-68370.png",
      status: "active",
      featured: true,
      prioritySearch: true,
      visibilityBoost: 4,
      subscriptionTier: "diamond",
      mediaLimit: 999,
      videoLimit: 20,
      seoTitle: "Manhattan Laundromat For Sale – Absentee-Run – $599K Asking – East Harlem NYC",
      seoDescription: "Absentee-run Manhattan laundromat for sale in East Harlem. $400K revenue, $150K net income, 52 Dexter 2017 machines, staff in place. 89% renter market. Asking $599K.",
      seoKeywords: ["manhattan laundromat for sale", "new york laundromat for sale", "absentee laundromat nyc", "east harlem laundromat", "laundromat for sale nyc", "dexter laundromat"],
      slug: "thriving-absentee-manhattan-laundromat-east-harlem-68370",
      requiresNDA: true,
      hasValuationReport: true,
      detailLevel: "full",
      completenessScore: 92,
      listedAt: new Date(),
      brokerName: "Ryan Greene",
      brokerPhone: "724-503-9139",
      brokerEmail: "Ryan.Greene@hedgestone.com",
      brokerCompany: "Hedgestone Business Advisors",
    },
    financials: {
      grossRevenueOriginal: "400000",
      netRevenueOriginal: "150000",
      averageMonthlyRevenueOriginal: "33333",
      grossRevenueUSD: "400000",
      netRevenueUSD: "150000",
      averageMonthlyRevenueUSD: "33333",
      rentOriginal: "54000",
      utilitiesOriginal: "42000",
      laborOriginal: "60000",
      maintenanceOriginal: "9600",
      insuranceOriginal: "7200",
      otherExpensesOriginal: "77200",
      totalExpensesOriginal: "250000",
      rentUSD: "54000",
      utilitiesUSD: "42000",
      laborUSD: "60000",
      maintenanceUSD: "9600",
      insuranceUSD: "7200",
      otherExpensesUSD: "77200",
      totalExpensesUSD: "250000",
      netIncomeOriginal: "150000",
      ebitdaOriginal: "150000",
      cashFlowOriginal: "150000",
      netIncomeUSD: "150000",
      ebitdaUSD: "150000",
      cashFlowUSD: "150000",
      profitMargin: "37.50",
      roi: "25.04",
      paybackPeriodMonths: 48,
      financialYear: 2024,
      currency: "USD",
      verified: false,
    },
    equipment: [
      { equipmentType: "washer", brand: "Dexter", model: "Commercial Washer", capacity: 30, quantity: 26, condition: "good", yearInstalled: 2017, turnsPerDay: 5, notes: "Full fleet Dexter 2017 — mid-life, reliable, easy parts" },
      { equipmentType: "dryer", brand: "Dexter", model: "Commercial Dryer", capacity: 30, quantity: 26, condition: "good", yearInstalled: 2017, turnsPerDay: 5, notes: "Full fleet Dexter 2017 — matched washer set" },
    ],
    media: [
      { type: "image", url: "/listing-manhattan-hedgestone-68370.png", title: "Manhattan Absentee Laundromat – Dexter 2017 Equipment", sortOrder: 0 },
    ]
  },
  {
    listing: {
      businessType: "laundromat",
      listingType: "broker",
      title: "Prime Location Owner-Absentee Laundromat – Houston, TX",
      description: `Prime location owner-absentee laundromat for sale in Houston, Texas! This established operation sits in a high-traffic apartment area with consistent customer flow and strong revenue.

PROPERTY HIGHLIGHTS:
• High-traffic apartment area with dense residential population
• Established operation with consistent customer flow
• Long-term lease and steady income with growth potential
• Owner-absentee model — ideal for investors or semi-passive operators

EQUIPMENT (71 Total Machines):
• 37 Commercial Washers
• 34 Commercial Dryers
• Well-maintained fleet serving high-volume area

FINANCIALS:
• Asking Price: $359,000
• Gross Revenue: $250,000/year
• Net Profit: $92,000/year
• 36.8% profit margin

Excellent opportunity for an investor or operator looking for a proven, absentee-run laundromat in one of Houston's strongest rental corridors.

CONTACT: Trinh Nguyen — The Realty TX
Phone: 832-356-8746
Email: trinh@trinhbroker.com`,
      tagline: "Owner-Absentee Houston Laundromat - $250K Gross - 71 Machines - High-Traffic Apartment Area",
      priceOriginal: "359000",
      currency: "USD",
      priceInUSD: "359000",
      priceVisibility: "public",
      includesRealEstate: false,
      ownerFinancing: false,
      country: "US",
      region: "TX",
      city: "Houston",
      generalLocation: "Houston - High-Traffic Apartment Corridor",
      exactAddress: "Houston, TX",
      latitude: "29.7604",
      longitude: "-95.3698",
      addressVisibility: "general",
      featuredImage: "/attached_assets/image_1772500443062.png",
      status: "active",
      featured: true,
      prioritySearch: true,
      visibilityBoost: 3,
      subscriptionTier: "showcase",
      mediaLimit: 30,
      videoLimit: 5,
      seoTitle: "Laundromat For Sale Houston TX - Owner Absentee | $359K Asking",
      seoDescription: "Houston TX laundromat for sale. $250K gross revenue, 71 machines, owner-absentee, high-traffic apartment area. Asking $359K. Contact Trinh Nguyen at The Realty TX.",
      seoKeywords: ["laundromat for sale houston", "houston laundromat investment", "owner absentee laundromat texas", "coin laundry for sale houston tx"],
      slug: "prime-location-owner-absentee-laundromat-houston-tx",
      requiresNDA: false,
      hasValuationReport: false,
      detailLevel: "full",
      completenessScore: 82,
      listedAt: new Date(),
      brokerName: "Trinh Nguyen — The Realty TX",
      brokerPhone: "832-356-8746",
      brokerEmail: "trinh@trinhbroker.com",
    },
    financials: {
      grossRevenueOriginal: "250000",
      netRevenueOriginal: "92000",
      averageMonthlyRevenueOriginal: "20833",
      grossRevenueUSD: "250000",
      netRevenueUSD: "92000",
      averageMonthlyRevenueUSD: "20833",
      rentOriginal: "6000",
      utilitiesOriginal: "5500",
      laborOriginal: "0",
      maintenanceOriginal: "1500",
      insuranceOriginal: "500",
      otherExpensesOriginal: "500",
      totalExpensesOriginal: "14000",
      rentUSD: "6000",
      utilitiesUSD: "5500",
      laborUSD: "0",
      maintenanceUSD: "1500",
      insuranceUSD: "500",
      otherExpensesUSD: "500",
      totalExpensesUSD: "14000",
      netIncomeOriginal: "92000",
      ebitdaOriginal: "92000",
      cashFlowOriginal: "92000",
      netIncomeUSD: "92000",
      ebitdaUSD: "92000",
      cashFlowUSD: "92000",
      profitMargin: "36.80",
      roi: "25.63",
      paybackPeriodMonths: 47,
      financialYear: 2025,
      currency: "USD",
      verified: false,
    },
    equipment: [
      { equipmentType: "washer", brand: "Commercial", model: "Top/Front Load", capacity: 25, quantity: 37, condition: "good", yearInstalled: 2020, turnsPerDay: 5, notes: "37 washers — high-volume apartment area demand" },
      { equipmentType: "dryer", brand: "Commercial", model: "Stack Dryer", capacity: 30, quantity: 34, condition: "good", yearInstalled: 2020, turnsPerDay: 5, notes: "34 dryers — matched fleet for throughput" },
    ],
    media: [
      { type: "image", url: "/attached_assets/image_1772500443062.png", title: "Houston Owner-Absentee Laundromat — 37 Washers & 34 Dryers", sortOrder: 0 },
    ]
  },
  {
    listing: {
      businessType: "laundromat",
      listingType: "owner",
      title: "Suds On Belcher — Turn-Key Laundromat & WDF Delivery Service — Clearwater, FL",
      description: `Steady growing, cash-flowing opportunity in Clearwater, Florida! Two businesses included: a fully renovated turn-key laundromat with wash-dry-fold (WDF) service AND a separate branded WDF pickup & delivery (PUD) business.

Fully retooled and renovated in April 2023 — this is a modern, move-in-ready operation with clean financial records and strong daily turns.

PROPERTY HIGHLIGHTS:
• Prime Clearwater, FL location with steady foot traffic
• Full overhaul completed April 2023 — like-new condition
• Absentee ownership willing to provide training
• Experienced employees available for retention
• Attractive, below-market lease with renewal options
• Coin/Card & App Enabled Payments

EQUIPMENT (46 Total Machines):
• 22 Commercial Washers
• 24 Commercial Dryers
• All equipment retooled/replaced during 2023 renovation

REVENUE & OPERATIONS:
• Averaging 4.2 daily turns (coin-op alone)
• $360K+ annual revenue with clean financial records
• Established WDF service (residential & commercial)
• Includes a stand-alone pickup and delivery (PUD) operation

TWO BUSINESSES IN ONE SALE:
1. Laundromat with WDF service — proven self-service + drop-off revenue
2. Separate branded WDF PUD business — additional revenue stream with growth potential

NDA required for financial statements & detailed information.
Contact: info@SudsOnBelcher.com`,
      tagline: "Turn-Key Clearwater Laundromat + WDF Delivery — 4.2 Daily Turns — $360K+ Revenue — 2 Businesses Included",
      priceOriginal: "680000",
      currency: "USD",
      priceInUSD: "680000",
      priceVisibility: "public",
      includesRealEstate: false,
      ownerFinancing: false,
      country: "US",
      region: "FL",
      city: "Clearwater",
      generalLocation: "Clearwater, FL — Belcher Road Corridor",
      exactAddress: "Clearwater, FL",
      latitude: "27.9659",
      longitude: "-82.8001",
      addressVisibility: "general",
      featuredImage: "/attached_assets/image_1772589891543.png",
      status: "active",
      featured: true,
      prioritySearch: true,
      visibilityBoost: 3,
      subscriptionTier: "showcase",
      mediaLimit: 30,
      videoLimit: 5,
      seoTitle: "Laundromat For Sale Clearwater FL — Turn-Key + WDF Delivery | $680K",
      seoDescription: "Turn-key Clearwater FL laundromat for sale with WDF pickup & delivery business included. 22 washers, 24 dryers, $360K+ annual revenue, fully renovated 2023. Asking $680K.",
      seoKeywords: ["laundromat for sale clearwater fl", "laundromat for sale florida", "wash dry fold business for sale", "clearwater laundromat investment", "turn-key laundromat florida", "laundromat with delivery service"],
      slug: "suds-on-belcher-clearwater-fl-laundromat-wdf-delivery",
      requiresNDA: true,
      hasValuationReport: false,
      annualRevenue: "360000",
      hasPickupDelivery: true,
      isAttended: true,
      dealType: "turnkey",
      primaryCategory: "hybrid",
      detailLevel: "full",
      completenessScore: 90,
      listedAt: new Date(),
      brokerEmail: "info@SudsOnBelcher.com",
    },
    financials: {
      grossRevenueOriginal: "360000",
      netRevenueOriginal: "180000",
      averageMonthlyRevenueOriginal: "30000",
      grossRevenueUSD: "360000",
      netRevenueUSD: "180000",
      averageMonthlyRevenueUSD: "30000",
      rentOriginal: "0",
      utilitiesOriginal: "0",
      laborOriginal: "0",
      maintenanceOriginal: "0",
      insuranceOriginal: "0",
      otherExpensesOriginal: "0",
      totalExpensesOriginal: "0",
      rentUSD: "0",
      utilitiesUSD: "0",
      laborUSD: "0",
      maintenanceUSD: "0",
      insuranceUSD: "0",
      otherExpensesUSD: "0",
      totalExpensesUSD: "0",
      netIncomeOriginal: "180000",
      ebitdaOriginal: "180000",
      cashFlowOriginal: "180000",
      netIncomeUSD: "180000",
      ebitdaUSD: "180000",
      cashFlowUSD: "180000",
      profitMargin: "50.00",
      roi: "26.47",
      paybackPeriodMonths: 45,
      financialYear: 2025,
      currency: "USD",
      verified: false,
    },
    equipment: [
      { equipmentType: "washer", brand: "Commercial", model: "Front Load", capacity: 30, quantity: 22, condition: "excellent", yearInstalled: 2023, turnsPerDay: 4, notes: "Full fleet retooled April 2023 — averaging 4.2 daily turns" },
      { equipmentType: "dryer", brand: "Commercial", model: "Stack Dryer", capacity: 30, quantity: 24, condition: "excellent", yearInstalled: 2023, turnsPerDay: 4, notes: "Full fleet retooled April 2023 — averaging 4.2 daily turns" },
      { equipmentType: "payment_system", brand: "Multi-Payment", model: "Coin/Card/App", capacity: 0, quantity: 1, condition: "excellent", yearInstalled: 2023, notes: "Coin, card, and app-enabled payments" },
    ],
    media: [
      { type: "image", url: "/attached_assets/image_1772589891543.png", title: "Suds On Belcher — Turn-Key Clearwater FL Laundromat & WDF Delivery Service — $680K", sortOrder: 0 },
    ]
  },
  {
    listing: {
      businessType: "laundromat",
      listingType: "broker",
      title: "East Village Absentee Laundromat with Property — Manhattan, NY (Listing #69690)",
      description: `🧺 RARE MANHATTAN COMBINED BUSINESS + REAL ESTATE OPPORTUNITY

East Village NYC Absentee Laundromat with Mixed-Use Property For Sale — $5,830,000

This is one of the rarest offerings in the New York City laundromat industry: a fully absentee-operated, high-volume laundromat paired with the mixed-use building it occupies, located in Manhattan's East Village — one of the most supply-constrained, high-demand neighborhoods in the country.

📍 LOCATION HIGHLIGHTS:
• East Village, Downtown Manhattan — one of NYC's most desirable neighborhoods
• Extremely supply-constrained location — virtually impossible to open a new laundromat nearby
• High foot traffic, dense renter population, strong demographics
• Walkable neighborhood with limited competition radius

💰 PRICING BREAKDOWN:
• Laundromat Business (approx. 4× cash flow): $1,280,000
• Mixed-Use Building (approx. 7% cap rate): $4,550,000
• Total Combined Offering: $5,830,000

✅ BUSINESS HIGHLIGHTS:
• Absentee-operated, high-volume laundromat — proven cash flow
• Mixed-use building with strong in-place income and approximately 7% cap rate
• Significant unused air rights offering long-term vertical development upside
• Rare Manhattan asset combining current cash flow with future redevelopment potential
• Stable current operations with meaningful long-term appreciation

📈 INVESTMENT THESIS:
This is a rare opportunity to acquire a Manhattan laundromat paired with a cash-flowing building and meaningful development upside. Ideal for investors seeking current income with long-term appreciation potential in one of New York City's most desirable neighborhoods. The unused air rights create significant future value that is not priced into the current offering.

🏦 FUNDING PATHWAYS:
• SBA 7(a) Loan: Up to $5M with 10% down, 25-year terms — ideal for the business component
• Commercial Real Estate Loan: Standard CRE financing at competitive rates for the building
• Portfolio Loan: Combined business + real estate financing through a single lender
• Seller Financing: Inquire about potential seller carry-back options
• 1031 Exchange: Eligible for tax-deferred exchange from another investment property

👤 BROKER CONTACT:
Donna Barilla — Business Advisor, New York
HedgeStone Business Advisors
Phone: (631) 495-6678
Email: donna.barilla@hedgestone.com
Brokered by Creative Deal Makers

Listing ID: 69690`,
      tagline: "Rare Manhattan Combined Deal — Absentee Laundromat + Mixed-Use Building + Air Rights — $5.83M",
      priceOriginal: "5830000",
      currency: "USD",
      priceInUSD: "5830000",
      priceVisibility: "public",
      includesRealEstate: true,
      realEstateValue: "4550000",
      ownerFinancing: false,
      country: "US",
      region: "NY",
      city: "New York",
      generalLocation: "East Village, Downtown Manhattan",
      exactAddress: "East Village, Manhattan, NY",
      latitude: "40.7264",
      longitude: "-73.9818",
      addressVisibility: "general",
      featuredImage: "/listings/east-village-laundromat-property.png",
      status: "active",
      featured: true,
      prioritySearch: true,
      visibilityBoost: 5,
      subscriptionTier: "diamond",
      mediaLimit: 999,
      videoLimit: 20,
      seoTitle: "East Village NYC Absentee Laundromat + Mixed-Use Building For Sale | $5.83M | Manhattan Real Estate Investment",
      seoDescription: "Rare Manhattan investment: absentee-operated East Village laundromat with mixed-use building, ~7% cap rate, significant air rights for development. Business at 4× cash flow ($1.28M) + building ($4.55M). Listing #69690 via HedgeStone.",
      seoKeywords: [
        "east village laundromat for sale",
        "manhattan laundromat for sale",
        "nyc laundromat with property",
        "absentee laundromat new york",
        "laundromat real estate investment nyc",
        "mixed use building manhattan",
        "east village commercial property",
        "laundromat business for sale manhattan",
        "new york city laundromat investment",
        "laundromat with air rights nyc"
      ],
      slug: "east-village-absentee-laundromat-property-manhattan-ny-69690",
      requiresNDA: true,
      hasValuationReport: true,
      detailLevel: "full",
      completenessScore: 92,
      listedAt: new Date(),
      isAttended: false,
      primaryCategory: "retail_laundromat",
      dealType: "turnkey",
      annualRevenue: "320000",
      cleanbiScore: 91,
      cleanbiGrade: "A",
      brokerName: "Donna Barilla",
      brokerPhone: "(631) 495-6678",
      brokerEmail: "donna.barilla@hedgestone.com",
      brokerCompany: "HedgeStone Business Advisors / Creative Deal Makers",
      brokerLicense: "Licensed Business Broker — New York",
      carouselFeatured: true,
    },
    financials: {
      grossRevenueOriginal: "320000",
      netRevenueOriginal: "320000",
      averageMonthlyRevenueOriginal: "26667",
      grossRevenueUSD: "320000",
      netRevenueUSD: "320000",
      averageMonthlyRevenueUSD: "26667",
      rentOriginal: "0",
      utilitiesOriginal: "4000",
      laborOriginal: "3000",
      maintenanceOriginal: "1500",
      insuranceOriginal: "1200",
      otherExpensesOriginal: "1000",
      totalExpensesOriginal: "10700",
      rentUSD: "0",
      utilitiesUSD: "4000",
      laborUSD: "3000",
      maintenanceUSD: "1500",
      insuranceUSD: "1200",
      otherExpensesUSD: "1000",
      totalExpensesUSD: "10700",
      netIncomeOriginal: "191600",
      ebitdaOriginal: "191600",
      cashFlowOriginal: "191600",
      netIncomeUSD: "191600",
      ebitdaUSD: "191600",
      cashFlowUSD: "191600",
      profitMargin: "59.88",
      roi: "3.29",
      paybackPeriodMonths: 365,
      financialYear: 2025,
      currency: "USD",
      verified: false,
    },
    equipment: [
      { equipmentType: "washer", brand: "Commercial", model: "Front Load", capacity: 30, quantity: 15, condition: "good", yearInstalled: 2020, turnsPerDay: 5, notes: "High-volume East Village location — averaging 5+ daily turns" },
      { equipmentType: "dryer", brand: "Commercial", model: "Stack Dryer", capacity: 30, quantity: 18, condition: "good", yearInstalled: 2020, turnsPerDay: 5, notes: "Stack dryers for space efficiency in Manhattan footprint" },
      { equipmentType: "payment_system", brand: "Multi-Payment", model: "Coin/Card", capacity: 0, quantity: 1, condition: "good", yearInstalled: 2020, notes: "Coin and card payment systems" },
    ],
    media: [
      { type: "image", url: "/listings/east-village-laundromat-property.png", title: "East Village NYC Absentee Laundromat with Property — $5.83M — Listing #69690", sortOrder: 0 },
    ]
  },
  {
    listing: {
      businessType: "laundromat",
      listingType: "broker",
      title: "Turnkey New-Build Laundromat – Queens, NY (Listing #68092)",
      description: `Brand-new, fully built-out laundromat in a high-demand Queens neighborhood — opening within the month. This is a rare opportunity to acquire a turnkey asset from day one, with all-new Fagor equipment, a 25-year triple-net lease, and a dense renter-heavy trade area that guarantees immediate foot traffic.

DEAL OVERVIEW:
• Asking Price: $1,388,888 (asset sale)
• Listing ID: 68092
• Business Type: New Build — Turnkey Asset Sale
• Size: 2,800 SF modern layout

EQUIPMENT & SYSTEMS:
• 36 brand-new Fagor commercial washers
• 40 brand-new Fagor dryers
• 100% card-operated cashless payment system
• Modern 2,800 SF open floor plan built for efficiency

LEASE & LOCATION:
• New 25-year triple-net (NNN) lease at $12,000/month
• Dense residential trade area — approximately 55,000 residents within trade radius
• Average household income: $75,000
• Renter occupancy rate: approximately 44%
• Limited nearby competition — most nearby facilities use outdated equipment

MARKET POSITION:
This new-build laundromat enters the Queens market with a significant equipment and technology advantage. The 44% renter rate in the trade area is a proven demand driver for self-service laundry. With all-new Fagor machines and a fully card-operated system, the store is positioned to attract the modern renter demographic from day one.

WHY QUEENS:
Queens is one of the most densely populated boroughs in New York City with one of the highest renter ratios in the country. A new, well-equipped laundromat serving 55,000 residents in a renter-heavy neighborhood has exceptional built-in demand from the moment doors open.

DEAL STRUCTURE:
• Asset sale — purchase the fully built business and lease
• 25-year NNN lease provides long-term occupancy security
• Contact broker to inquire about financing options

BROKER: Donna Barilla — HedgeStone Business Advisors
📧 donna.barilla@hedgestone.com | 📞 (631) 495-6678
Listing ID: 68092`,
      tagline: "Brand-New Build — 36 Fagor Washers & 40 Dryers — 25-Year NNN Lease — Queens, NY",
      priceOriginal: "1388888",
      currency: "USD",
      priceInUSD: "1388888",
      priceVisibility: "public",
      includesRealEstate: false,
      ownerFinancing: false,
      country: "US",
      region: "NY",
      city: "Queens",
      generalLocation: "Queens, New York City",
      addressVisibility: "general",
      featuredImage: "/listings/queens-hedgestone-68092-flyer.png",
      status: "active",
      featured: true,
      prioritySearch: true,
      visibilityBoost: 5,
      subscriptionTier: "diamond",
      mediaLimit: 50,
      videoLimit: 10,
      isAttended: false,
      hasPickupDelivery: false,
      primaryCategory: "self-service",
      dealType: "asset-sale",
      seoTitle: "New-Build Queens Laundromat For Sale – Turnkey Fagor Equipment – 25-Year NNN Lease | #68092",
      seoDescription: "Brand-new turnkey laundromat for sale in Queens, NY. 36 Fagor washers, 40 dryers, 100% card-operated, 2,800 SF, 25-year triple-net lease. Asking $1,388,888. Broker: Donna Barilla, HedgeStone. Listing #68092.",
      seoKeywords: ["queens laundromat for sale", "new build laundromat nyc", "turnkey laundromat queens new york", "fagor laundromat equipment", "laundromat asset sale new york", "triple net laundromat lease", "queens nyc business for sale"],
      slug: "turnkey-new-build-laundromat-queens-ny-hedgestone-68092",
      requiresNDA: false,
      hasValuationReport: false,
      detailLevel: "full",
      completenessScore: 88,
      listedAt: new Date(),
      brokerName: "Donna Barilla",
      brokerPhone: "(631) 495-6678",
      brokerEmail: "donna.barilla@hedgestone.com",
      brokerCompany: "HedgeStone Business Advisors",
    },
    financials: {
      askingPriceOriginal: "1388888",
      askingPriceUSD: "1388888",
      currency: "USD",
      verified: false,
      financialYear: 2025,
    },
    equipment: [
      { equipmentType: "washer", brand: "Fagor", model: "Commercial Front Load", capacity: 20, quantity: 36, condition: "new", yearInstalled: 2025, turnsPerDay: 5, notes: "Brand-new Fagor commercial washers — all-new build-out" },
      { equipmentType: "dryer", brand: "Fagor", model: "Commercial Dryer", capacity: 30, quantity: 40, condition: "new", yearInstalled: 2025, turnsPerDay: 5, notes: "Brand-new Fagor dryers — 40-unit fleet for high-volume throughput" },
      { equipmentType: "payment_system", brand: "Card-Operated", model: "Cashless Payment System", capacity: 0, quantity: 1, condition: "new", yearInstalled: 2025, notes: "100% card-operated cashless system — no coin handling" },
    ],
    media: [
      { type: "image", url: "/listings/queens-hedgestone-68092-flyer.png", title: "Turnkey New-Build Laundromat — Queens, NY — $1,388,888 — Listing #68092", sortOrder: 0 },
    ]
  }
];

export async function seedRealListings() {
  console.log("🏪 Seeding real laundromat listings...");
  
  for (const item of realListings) {
    try {
      // Check if listing already exists by slug
      const existing = await db.select().from(listings).where(eq(listings.slug, item.listing.slug));
      
      if (existing.length > 0) {
        console.log(`  ✓ Listing already exists: ${item.listing.title}`);
        continue;
      }
      
      // Create the listing
      const [newListing] = await db.insert(listings).values(item.listing).returning();
      console.log(`  ✓ Created listing: ${newListing.title}`);
      
      // Create financials
      await db.insert(listingFinancials).values({
        ...item.financials,
        listingId: newListing.id,
      });
      console.log(`    ✓ Added financial details`);
      
      // Create equipment
      for (const equip of item.equipment) {
        await db.insert(listingEquipment).values({
          ...equip,
          listingId: newListing.id,
        });
      }
      console.log(`    ✓ Added ${item.equipment.length} equipment items`);

      // Create media records if present
      if ((item as any).media && (item as any).media.length > 0) {
        for (const mediaItem of (item as any).media) {
          await db.insert(listingMedia).values({
            ...mediaItem,
            listingId: newListing.id,
          });
        }
        console.log(`    ✓ Added ${(item as any).media.length} media items`);
      }
      
    } catch (error) {
      console.error(`  ✗ Error seeding listing:`, error);
    }
  }
  
  console.log("✅ Real listings seeding complete!");
}
