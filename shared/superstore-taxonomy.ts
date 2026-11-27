export interface ProductCategory {
  id: string;
  label: string;
  description: string;
  icon?: string;
  aadvantageOnly?: boolean;
  subcategories?: ProductSubcategory[];
  amazonSearches: string[];
  seoKeywords: string[];
}

export interface ProductSubcategory {
  id: string;
  label: string;
  amazonSearches: string[];
}

export const SUPERSTORE_TAXONOMY: ProductCategory[] = [
  {
    id: "vending",
    label: "Vending Laundry Supplies",
    description: "Pre-portioned vend packs of Tide, All Free Clear, Bounce dryer sheets, OxiClean, and PowerPax capsules — the highest-margin per-square-foot revenue in your store. Cases of 156 designed for coin-op vending machines.",
    icon: "package-open",
    subcategories: [
      { id: "tide-vend", label: "Tide Vend Packs", amazonSearches: ["tide vending powder laundry detergent case 156", "P&G professional tide vend packs"] },
      { id: "pods-capsules", label: "Pods & Capsules", amazonSearches: ["laundry detergent capsules vending retail pack", "PowerPax 5-in-1 capsules"] },
      { id: "softener-vend", label: "Dryer Sheets & Softener", amazonSearches: ["bounce dryer sheets vend case 156", "fabric softener dryer sheets vending"] },
      { id: "oxi-vend", label: "OxiClean & Stain Removers", amazonSearches: ["oxiclean coin vend pack 156", "stain remover vending packs"] },
      { id: "bulk-liquid", label: "Bulk Liquid (WDF Use)", amazonSearches: ["tide professional commercial liquid bulk", "laundry detergent 5 gallon bulk 640 loads"] },
    ],
    amazonSearches: [
      "vending machine laundry supplies detergent",
      "tide vending powder laundry detergent case 156",
      "laundry vending products coin operated"
    ],
    seoKeywords: ["vending laundry supplies", "tide vend packs", "coin vend detergent", "laundromat vending revenue", "bounce dryer sheets vend case"]
  },
  {
    id: "supplies",
    label: "Bulk Commercial Detergents",
    description: "Industrial-strength bulk detergents, sanitizers, and bleach for WDF operations and operator use. 18–40 lb pails, 5-gallon drums, and commercial concentrated formulas built for high-volume laundromats.",
    icon: "droplets",
    subcategories: [
      { id: "powder-bulk", label: "Powder Bulk (Pails)", amazonSearches: ["arm hammer powder 18lb pail industrial", "boardwalk low suds 40lb pail laundry"] },
      { id: "bleach-bulk", label: "Bleach & Sanitizers", amazonSearches: ["clorox commercial bleach 121oz pack 3", "lysol laundry sanitizer 90oz"] },
      { id: "eco-natural", label: "Eco & Natural Options", amazonSearches: ["puracy natural laundry detergent refill 192 loads", "plant based commercial laundry detergent"] },
    ],
    amazonSearches: [
      "commercial laundry detergent bulk pail",
      "industrial laundry detergent 40lb pail",
      "commercial bleach sanitizer bulk"
    ],
    seoKeywords: ["bulk laundry detergent", "commercial detergent pail", "WDF detergent", "industrial laundry cleaner", "laundromat bleach bulk"]
  },
  {
    id: "parts",
    label: "Parts & Repair Components",
    description: "Genuine-compatible replacement parts for Speed Queen, Alliance, and Whirlpool commercial washers and dryers. Drain pump kits, belts, heating elements, hoses, machine service keys, and dryer vent cleaners — the repair toolkit every operator needs.",
    icon: "wrench",
    subcategories: [
      { id: "pump-belt-kits", label: "Pump & Belt Kits", amazonSearches: ["RB150003 drain pump belt kit Alliance Speed Queen", "commercial washer pump kit"] },
      { id: "speed-queen-parts", label: "Speed Queen Parts", amazonSearches: ["Speed Queen washer parts accessories", "speed queen dryer parts belts rollers"] },
      { id: "hoses-fittings", label: "Hoses & Fittings", amazonSearches: ["stainless steel washing machine hoses 4ft burst proof", "universal drain hose 6ft washer"] },
      { id: "machine-keys", label: "Service Keys", amazonSearches: ["GR777 GR800 GR888 commercial washer dryer keys Speed Queen", "greenwald service keys laundromat"] },
      { id: "vent-cleaning", label: "Vent & Lint Cleaning", amazonSearches: ["holikme dryer vent cleaner kit lint brush vacuum", "commercial dryer lint trap cleaning"] },
      { id: "heating-elements", label: "Heating Elements", amazonSearches: ["commercial dryer heating element kit thermostat fuse", "dryer element replacement commercial"] },
    ],
    amazonSearches: [
      "speed queen washer dryer replacement parts",
      "commercial washer drain pump belt kit",
      "dryer vent cleaner kit commercial"
    ],
    seoKeywords: ["Speed Queen parts", "Alliance washer parts", "commercial washer repair", "dryer belt kit", "drain pump replacement", "laundromat repair parts"]
  },
  {
    id: "carts",
    label: "Commercial Carts & Baskets",
    description: "Heavy-duty rolling laundry carts, canvas hampers, and collapsible baskets for WDF operations and customer use. 420L commercial rolling carts, waterproof liners, and lockable wheels built to survive daily commercial laundromat environments.",
    icon: "shopping-basket",
    subcategories: [
      { id: "rolling-carts", label: "Heavy-Duty Rolling Carts", amazonSearches: ["commercial laundry cart 420L rolling heavy duty", "storage maniac laundry cart wheels"] },
      { id: "folding-tables", label: "Laundry Folding Tables", amazonSearches: ["laundry folding table wheels commercial portable", "laundromat folding station heavy duty"] },
      { id: "customer-baskets", label: "Customer Baskets", amazonSearches: ["collapsible laundry basket bulk handles commercial", "foldable laundry basket customer use"] },
    ],
    amazonSearches: [
      "commercial laundry cart heavy duty rolling wheels",
      "laundry folding table commercial portable",
      "laundry basket bulk commercial customer"
    ],
    seoKeywords: ["commercial laundry cart", "rolling laundry cart", "WDF carts", "laundry folding table", "laundromat baskets"]
  },
  {
    id: "signage",
    label: "Signs, Posters & Rules",
    description: "LED neon open signs, OSHA-style metal rules signs (English/Spanish bilingual), laundry room rules posters, and WDF service indicators. Professional signage that attracts customers, reduces conflicts, and communicates your brand.",
    icon: "lightbulb",
    subcategories: [
      { id: "neon-signs", label: "LED Neon Open Signs", amazonSearches: ["laundromat open LED neon sign dimmable", "wash dry fold neon sign LED"] },
      { id: "rules-signs", label: "Rules & Compliance Signs", amazonSearches: ["laundromat rules metal sign english spanish OSHA", "laundry room rules poster 16x36"] },
      { id: "wdf-signs", label: "WDF Service Signs", amazonSearches: ["wash dry fold laundry service sign", "laundry drop off service sign"] },
    ],
    amazonSearches: [
      "laundromat open LED neon sign",
      "laundromat rules metal sign english spanish",
      "laundry room rules poster signage"
    ],
    seoKeywords: ["laundromat neon sign", "laundry rules sign", "laundromat open sign", "WDF service sign", "laundry room signage"]
  },
  {
    id: "decals",
    label: "Machine Decals & Labels",
    description: "Vinyl peel-and-stick wall decals, machine operating instruction labels (bilingual English/Spanish), vending machine product labels, and decorative laundry room art. Professional machine labeling reduces customer confusion and increases vend sales.",
    icon: "sticker",
    subcategories: [
      { id: "wall-decals", label: "Wall & Door Decals", amazonSearches: ["laundry room vinyl decal wash dry fold wall peel stick", "laundromat wall art decal"] },
      { id: "machine-labels", label: "Machine Instruction Labels", amazonSearches: ["laundry machine instruction decal english spanish bilingual", "laundromat machine operating labels"] },
      { id: "vending-labels", label: "Vending Machine Labels", amazonSearches: ["laundromat vending machine decal soap detergent label", "laundry vending product labels"] },
    ],
    amazonSearches: [
      "laundry room vinyl wall decals wash dry fold",
      "laundromat machine instruction labels bilingual",
      "laundry room decals signs stickers"
    ],
    seoKeywords: ["laundry room decals", "machine instruction labels", "laundromat stickers", "wash dry fold decal", "vending machine labels"]
  },
  {
    id: "dog-wash",
    label: "Dog & Pet Wash Stations",
    description: "Stainless steel elevated dog washing tubs, pet grooming stations, ramp-equipped commercial baths, and foldable entry-level options. Pet wash stations generate $3–$8 per session with minimal ongoing cost — one of the highest-ROI laundromat add-ons available.",
    icon: "paw-print",
    subcategories: [
      { id: "commercial-tubs", label: "Commercial Steel Tubs", amazonSearches: ["VEVOR dog washing station stainless steel 34 38 inch", "46 inch dog washing station with ramp commercial"] },
      { id: "portable-tubs", label: "Portable & Foldable", amazonSearches: ["furesh dog bath tub elevated foldable stairs", "portable dog grooming tub folding"] },
    ],
    amazonSearches: [
      "dog washing station commercial stainless steel",
      "pet grooming tub elevated heavy duty commercial",
      "self service dog wash station laundromat"
    ],
    seoKeywords: ["dog wash station", "pet wash laundromat", "commercial dog grooming tub", "self-service dog wash", "laundromat pet wash revenue"]
  },
  {
    id: "change-machines",
    label: "Change & Coin Machines",
    description: "Bill-to-coin changers and quarter dispensers — essential for self-service laundromats. Wall-mount and free-standing models accepting $1–$20 bills with single or dual hopper capacity. The backbone of coin-operated revenue collection.",
    icon: "coins",
    subcategories: [
      { id: "bill-changers", label: "Bill-to-Coin Changers", amazonSearches: ["bill changer machine coin laundromat", "change machine bill to coin quarter dispenser"] },
      { id: "coin-hoppers", label: "Coin Hoppers & Parts", amazonSearches: ["coin hopper laundromat change machine parts", "coin dispenser hopper commercial"] },
    ],
    amazonSearches: [
      "change machines coin changers laundromat",
      "coin change machine bill changer",
      "bill changer machine quarter dispenser self service"
    ],
    seoKeywords: ["change machine laundromat", "bill changer", "coin dispenser", "quarter machine laundromat", "self-service coin changer"]
  },
  {
    id: "trash",
    label: "Trash Bags & Cans",
    description: "Commercial-grade 55-gallon trash bags (1.5–2 mil thick, tear-resistant) and heavy-duty step-on and wheeled trash cans for laundromat floors. High-traffic laundromats go through 3–5 trash bags daily — bulk buying dramatically reduces cost.",
    icon: "trash-2",
    subcategories: [
      { id: "trash-bags", label: "Commercial Trash Bags", amazonSearches: ["Plasticplace 55 gallon trash bags 1.5 mil black 50 case", "commercial trash bags bulk 55 gallon heavy duty"] },
      { id: "trash-cans", label: "Heavy-Duty Trash Cans", amazonSearches: ["Rubbermaid commercial slim jim trash can 23 gallon", "commercial trash cans heavy duty step on"] },
    ],
    amazonSearches: [
      "commercial trash bags bulk 55 gallon heavy duty",
      "trash bags commercial bulk laundromat",
      "commercial trash cans heavy duty step on"
    ],
    seoKeywords: ["commercial trash bags bulk", "laundromat trash bags", "55 gallon trash bags heavy duty", "commercial trash cans", "laundromat waste management"]
  },
  {
    id: "janitorial",
    label: "Janitorial & Cleaning Kits",
    description: "Mop buckets with wringers, nitrile disposable gloves, disinfecting wipes, brooms, and daily maintenance kits. Commercial-grade janitorial supplies to keep your laundromat spotless — cleanliness is the #1 factor driving repeat visits.",
    icon: "spray-can",
    subcategories: [
      { id: "mop-buckets", label: "Mop Systems & Buckets", amazonSearches: ["O-Cedar commercial mop bucket wringer 35 quart", "commercial mop bucket wringer system"] },
      { id: "gloves-ppe", label: "Gloves & PPE", amazonSearches: ["AmazonCommercial nitrile disposable gloves 100 box", "commercial nitrile gloves powder free bulk"] },
      { id: "disinfectants", label: "Disinfecting Wipes & Sprays", amazonSearches: ["Clorox disinfecting wipes bulk 700 count", "commercial disinfecting wipes surface sanitizer bulk"] },
      { id: "brooms-brushes", label: "Brooms & Brushes", amazonSearches: ["commercial broom dustpan set heavy duty laundromat", "industrial push broom commercial floor"] },
    ],
    amazonSearches: [
      "janitorial supplies commercial cleaning laundromat",
      "commercial mop bucket wringer system",
      "commercial cleaning supplies bulk disinfecting"
    ],
    seoKeywords: ["janitorial supplies commercial", "mop bucket wringer commercial", "commercial cleaning supplies", "laundromat janitorial", "disposable gloves bulk"]
  },
  {
    id: "pos-systems",
    label: "POS & Cash Registers",
    description: "Touchscreen POS systems, cash registers with drawers, and card readers for laundromat WDF drop-off transactions. Square, CASIO, and EOM-POS setups for small business payment processing with receipt printers and cash drawers.",
    icon: "monitor",
    subcategories: [
      { id: "touchscreen-pos", label: "Touchscreen POS Systems", amazonSearches: ["Square register kit touchscreen cash drawer printer small business", "touchscreen POS system small business laundromat"] },
      { id: "cash-registers", label: "Traditional Cash Registers", amazonSearches: ["CASIO SE-S700 cash register drawer thermal printer", "commercial cash register drawer small business"] },
    ],
    amazonSearches: [
      "cash registers for small business laundromat",
      "commercial cash registers drawer printer",
      "small business POS system touchscreen"
    ],
    seoKeywords: ["POS system laundromat", "cash register small business", "laundromat point of sale", "WDF payment system", "cash drawer register"]
  },
  {
    id: "arcade-entertainment",
    label: "Arcade & Entertainment",
    description: "Coin-op arcade games, claw machines, and coin pushers for laundromat waiting areas. Entertainment machines generate $15–$50/week in passive coin revenue while dramatically improving customer wait-time experience and dwell time.",
    icon: "gamepad-2",
    subcategories: [
      { id: "arcade-games", label: "Arcade Cabinets", amazonSearches: ["arcade games for business waiting area", "Arcade1Up commercial arcade machine"] },
      { id: "claw-machines", label: "Claw & Prize Machines", amazonSearches: ["claw machine arcade commercial business", "prize claw machine commercial LED"] },
      { id: "coin-pushers", label: "Coin Pushers", amazonSearches: ["coin pusher machines business commercial", "coin pusher arcade machine LED prize"] },
      { id: "air-hockey", label: "Air Hockey & Tables", amazonSearches: ["commercial air hockey game table 84 inch LED", "ESPN air hockey table commercial business"] },
    ],
    amazonSearches: [
      "arcade games for business waiting room",
      "claw machine commercial business",
      "coin pusher machine commercial LED"
    ],
    seoKeywords: ["arcade games laundromat", "claw machine business", "coin pusher machine", "waiting area entertainment", "laundromat revenue streams"]
  },
  {
    id: "racks-hangers",
    label: "Racks & Hangers",
    description: "Z-base rolling garment racks, wall-mount clothing rails, and bulk hangers for WDF folding and hanging areas. Commercial Z-racks hold 400+ lbs. Hangers in 100–500 packs for drop-off laundry, dry cleaning, and customer pickup stations.",
    icon: "shirt",
    subcategories: [
      { id: "garment-racks", label: "Commercial Z-Racks", amazonSearches: ["Simple Houseware Z base garment rack heavy duty 400 lbs rolling", "commercial clothing rack rolling heavy duty"] },
      { id: "hangers-bulk", label: "Bulk Hangers", amazonSearches: ["HANGERWORLD wooden hangers pack 100", "Amazon Basics slim velvet hangers 50 pack non-slip"] },
    ],
    amazonSearches: [
      "clothing racks commercial Z base heavy duty rolling",
      "commercial garment racks laundromat",
      "hangers bulk commercial 100 pack"
    ],
    seoKeywords: ["garment rack commercial", "Z-rack laundromat", "bulk hangers 100 pack", "WDF clothing rack", "laundry rack rolling commercial"]
  },
  {
    id: "snack-vending",
    label: "Snack & Drink Vending",
    description: "Coin-operated snack vending machines, drink dispensers, and combo vending units for laundromat waiting areas. A single snack vending machine generates $100–$300/month in incremental revenue with minimal maintenance.",
    icon: "coffee",
    subcategories: [
      { id: "snack-machines", label: "Snack Vending Machines", amazonSearches: ["vending machines for business snack commercial", "VEVOR triple head candy vending machine"] },
      { id: "drink-machines", label: "Drink & Coffee Dispensers", amazonSearches: ["commercial drink vending machine business", "coffee vending machine commercial office"] },
      { id: "combo-units", label: "Combo Snack+Drink Units", amazonSearches: ["combo vending machine snack drink business commercial", "combination vending machine business"] },
    ],
    amazonSearches: [
      "vending machines for business snack drink",
      "commercial vending machines coin operated",
      "VEVOR candy vending machine triple head commercial"
    ],
    seoKeywords: ["snack vending machine laundromat", "vending machine business revenue", "commercial vending machine", "laundromat vending machine", "coin-op snack machine"]
  },
  {
    id: "soap-dispensers",
    label: "Soap & Hygiene Dispensers",
    description: "Touch-free foam soap dispensers, commercial paper towel holders, and hand sanitizer stations for laundromat restrooms and sinks. GOJO, Simplehuman, and commercial-grade options. Required in most laundromat restrooms by health code.",
    icon: "hand-helping",
    subcategories: [
      { id: "foam-dispensers", label: "Foam Soap Dispensers", amazonSearches: ["GOJO foam soap dispenser commercial touch free", "commercial soap dispenser wall mount touchless"] },
      { id: "paper-towel", label: "Paper Towel & Hand Dryers", amazonSearches: ["commercial paper towel dispenser wall mount", "commercial hand dryer high speed wall mount"] },
      { id: "sanitizer-stations", label: "Hand Sanitizer Stations", amazonSearches: ["commercial hand sanitizer station floor stand", "hand sanitizer dispenser commercial stand"] },
    ],
    amazonSearches: [
      "soap dispensers commercial touchless foam",
      "GOJO commercial soap dispenser wall mount",
      "commercial hand sanitizer station laundromat"
    ],
    seoKeywords: ["commercial soap dispenser", "touch-free soap dispenser laundromat", "GOJO foam dispenser", "laundromat restroom supplies", "hand sanitizer station commercial"]
  },
  {
    id: "utility-carts",
    label: "Utility & Storage Carts",
    description: "Multi-shelf rolling utility carts for linens, supplies, and tools. Commercial 3-shelf metal carts (500 lb capacity), wire metro-style shelving, and supply trolleys for organizing your backroom and operational workflow.",
    icon: "package",
    subcategories: [
      { id: "rolling-shelves", label: "Rolling Storage Shelves", amazonSearches: ["Rubbermaid commercial utility cart 3 shelf 500 lbs", "commercial utility cart rolling shelves heavy duty"] },
      { id: "wire-metro", label: "Wire Metro Shelving", amazonSearches: ["wire shelving unit commercial heavy duty metro", "commercial wire shelving 5 tier rolling"] },
    ],
    amazonSearches: [
      "utility carts commercial multi-shelf rolling heavy duty",
      "Rubbermaid commercial utility cart 3 shelf",
      "commercial wire shelving rolling heavy duty"
    ],
    seoKeywords: ["utility cart commercial", "rolling utility cart laundromat", "supply cart 3 shelf", "commercial wire shelving", "laundromat storage cart"]
  },
  {
    id: "cleaning",
    label: "Cleaning & Mold Treatment",
    description: "Floor scrubbers, wet/dry vacuums, Zep mold remover, Folex spot cleaner, and washing machine cleaning brushes. Keep your laundromat spotless — cleanliness is the #1 driver of Google reviews and customer retention.",
    icon: "sparkles",
    amazonSearches: [
      "commercial floor cleaner machine mop",
      "zep mold stain mildew remover 32oz pack",
      "folex carpet spot remover commercial"
    ],
    seoKeywords: ["laundromat cleaning supplies", "floor cleaner commercial", "mold remover laundry", "Zep commercial cleaner", "Folex stain remover"]
  },
  {
    id: "security",
    label: "Security & Surveillance",
    description: "Commercial security camera systems, NVR recorders, safe boxes, coin acceptors, and alarm systems. Protect your investment with 24/7 monitoring and anti-theft measures built for coin-operated environments.",
    icon: "shield",
    amazonSearches: [
      "commercial security camera system 8 channel NVR",
      "business safe drop box commercial",
      "coin acceptor selector programmable commercial"
    ],
    seoKeywords: ["security camera laundromat", "coin acceptor", "commercial surveillance", "laundromat safe", "business alarm system"]
  },
  {
    id: "hvac",
    label: "HVAC & Climate Control",
    description: "Portable air conditioners, commercial exhaust fans, dehumidifiers, and ventilation systems for laundromat environments. High-humidity spaces need industrial-grade climate control to protect equipment and keep customers comfortable.",
    icon: "thermometer",
    amazonSearches: [
      "commercial portable air conditioner 14000 BTU",
      "commercial exhaust fan industrial laundromat",
      "commercial dehumidifier industrial 70 pint"
    ],
    seoKeywords: ["laundromat ventilation", "commercial exhaust fan", "commercial dehumidifier", "laundromat AC", "HVAC laundromat"]
  },
  {
    id: "seating",
    label: "Seating & Waiting Area",
    description: "Commercial waiting room chairs, tandem seating, and benches built for high-traffic laundromat environments. Easy-to-clean upholstery, durable frames, and stackable options.",
    icon: "armchair",
    amazonSearches: [
      "commercial waiting room chairs heavy duty upholstered",
      "tandem seating commercial lobby",
      "commercial bench waiting area heavy duty"
    ],
    seoKeywords: ["laundromat waiting room chairs", "commercial seating", "waiting area bench", "laundromat furniture"]
  },
  {
    id: "tools",
    label: "Tools & Maintenance",
    description: "Professional appliance repair tool kits, digital multimeters, terminal cleaning kits, and specialized equipment for in-house washer and dryer service. Reduce tech dependency with the right tools on hand.",
    icon: "hammer",
    amazonSearches: [
      "appliance repair tool kit professional 120 piece",
      "digital multimeter commercial HVAC fluke",
      "terminal pin removal tool kit electrical"
    ],
    seoKeywords: ["appliance repair tools", "multimeter commercial", "laundromat maintenance tools", "washer repair kit"]
  },
  {
    id: "washers",
    label: "Commercial Washers",
    description: "Speed Queen, Dexter, Continental Girbau, and Maytag commercial washers require distributor purchasing — they're not sold on Amazon. WashBizHub's preferred equipment partner AAdvantage Laundry Systems offers factory-direct Dexter pricing with professional store design and installation.",
    icon: "washing-machine",
    aadvantageOnly: true,
    amazonSearches: [
      "commercial washing machine coin operated portable",
      "speed queen commercial washer"
    ],
    seoKeywords: ["commercial washer", "coin-op washer", "laundromat washer", "Speed Queen washer", "Dexter commercial washer"]
  },
  {
    id: "dryers",
    label: "Commercial Dryers",
    description: "Speed Queen, Dexter, Huebsch, and Continental Girbau commercial dryers are distributor-only items — not available through Amazon. For full equipment packages with factory-direct Dexter pricing, professional layout, and installation, see AAdvantage Laundry Systems.",
    icon: "wind",
    aadvantageOnly: true,
    amazonSearches: [
      "commercial dryer coin operated stack",
      "speed queen commercial dryer"
    ],
    seoKeywords: ["commercial dryer", "coin-op dryer", "stacked dryer", "Dexter commercial dryer", "Speed Queen dryer"]
  },
];

export function getAllAmazonSearches(): string[] {
  const searches: string[] = [];
  for (const category of SUPERSTORE_TAXONOMY) {
    searches.push(...category.amazonSearches);
    if (category.subcategories) {
      for (const sub of category.subcategories) {
        searches.push(...sub.amazonSearches);
      }
    }
  }
  return searches;
}

export function getCategoryById(id: string): ProductCategory | undefined {
  return SUPERSTORE_TAXONOMY.find(c => c.id === id);
}

export function getAllSEOKeywords(): string[] {
  return SUPERSTORE_TAXONOMY.flatMap(c => c.seoKeywords);
}
