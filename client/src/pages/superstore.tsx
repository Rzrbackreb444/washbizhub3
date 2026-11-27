import { useState, useRef } from "react";
import { SEO } from "@/components/SEO";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { trackPartnerClick } from "@/lib/track-click";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
 Search, Star, ChevronRight, ExternalLink, Award, Users, Truck,
 ArrowRight, TrendingUp, ShoppingCart, Filter,
 X, ChevronDown, ChevronUp, CircleDollarSign, BookOpen,
 CheckCircle2, Flame, Zap, Calculator
} from "lucide-react";
import { SUPERSTORE_TAXONOMY } from "@shared/superstore-taxonomy";

import dexterBigImg from "@assets/big_dexter_laundromat_1765330833076.jpg";
import dexterDryerImg from "@assets/aadvantage_marketing_dexter_dryer_1765044010268.jpg";
import rowMachinesImg from "@assets/row-of-washing-machine-of-laundry-business-in-the-public-store_1767670162714.jpg";
import businessLaundryImg from "@assets/business-laundry-machine-public-laundromat-store-laundry-mach_1767670162712.webp";
import wdfLayoutImg from "@assets/Commercial_WDF_(Wash-Dry-Fold)_Layout_1767866037465.png";
import laundrySignImg from "@assets/laundromat_sign_cover_1764705500501.png";
import laundryMoneyImg from "@assets/laundry_money_1764814080296.png";
import cornerstoneImg from "@assets/cornerstone_laundry_3_2024-03-12_1767670162712.jpg";

interface AmazonProduct {
 asin: string;
 title: string;
 brand?: string;
 price?: { displayAmount: string; amount: number };
 image?: string;
 url: string;
 rating?: number;
 reviews?: number;
 category?: string;
 categoryName?: string;
 pick?: boolean;
 operatorNote?: string;
}

interface CatalogData {
 categories: any[];
 products: Record<string, AmazonProduct[]>;
 totalProducts: number;
 totalCategories: number;
 isFallback?: boolean;
}

const CATEGORY_IMAGES: Record<string, string> = {
 "washers": dexterBigImg,
 "dryers": dexterDryerImg,
 "vending": rowMachinesImg,
 "supplies": cornerstoneImg,
 "parts": businessLaundryImg,
 "carts": wdfLayoutImg,
 "signage": laundrySignImg,
 "change-machines": laundryMoneyImg,
 "janitorial": dexterBigImg,
 "cleaning": "https://images.unsplash.com/photo-1563453392212-326f5e854473?w=600&q=75&fit=crop",
 "dog-wash": "https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=600&q=75&fit=crop",
 "security": "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=600&q=75&fit=crop",
 "seating": "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&q=75&fit=crop",
 "hvac": "https://images.unsplash.com/photo-1621905251189-08b45249a6e4?w=600&q=75&fit=crop",
 "tools": "https://images.unsplash.com/photo-1609205807107-62280111a6ec?w=600&q=75&fit=crop",
 "decals": "https://images.unsplash.com/photo-1626785774573-4b799315345d?w=600&q=75&fit=crop",
 "trash": "https://images.unsplash.com/photo-1558346490-a72e53ae2d4f?w=600&q=75&fit=crop",
 "pos-systems": "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=600&q=75&fit=crop",
 "arcade-entertainment": "https://images.unsplash.com/photo-1511882150382-421056c89033?w=600&q=75&fit=crop",
 "racks-hangers": "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=75&fit=crop",
 "snack-vending": "https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?w=600&q=75&fit=crop",
 "soap-dispensers": "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=600&q=75&fit=crop",
 "utility-carts": "https://images.unsplash.com/photo-1616627977083-7a7cae98d066?w=600&q=75&fit=crop",
 "folding-tables": rowMachinesImg,
};

const BUYING_GUIDES: Record<string, {
 headline: string;
 insight: string;
 tips: string[];
 faq: { q: string; a: string }[];
 revenueNote?: string;
}> = {
 vending: {
 headline: "Vending is your highest-margin square footage",
 revenueNote: "$150–$400/mo per machine · Zero labor · Pure margin",
 insight: "A standard 3-slot vending machine stocked with Tide vend packs generates $150–$250/month in pure margin revenue on a $200 investment. It's the only revenue in your store that earns money while you sleep — no labor, no utilities, just restocking every 2 weeks.",
 tips: [
 "Tide powder vend packs outsell every other brand 3-to-1. If you stock one item, make it Tide.",
 "Dryer sheets (Bounce) are the highest impulse-buy — customers forget them constantly. Price at $1.00.",
 "Always stock an unscented option (All Free Clear) — skin sensitivity awareness is growing and these customers are loyal.",
 "Pods command $1.50–$2.00 vs $1.00 for powder. Premium positioning works.",
 "Keep vend prices visible with clean labels. A dirty or unlabeled machine loses 30%+ of potential sales."
 ],
 faq: [
 { q: "What detergent sells best in laundromat vending machines?", a: "Tide powder vend packs (Case of 156) consistently rank as the #1 bestseller in laundromat vending machines — 400+ bought recently on Amazon. Tide's brand recognition drives impulse purchases. Operators report Tide outsells private-label and off-brand vend packs by 3-to-1 in most markets." },
 { q: "How much money can a laundromat make from vending?", a: "A fully stocked 3-slot vending machine generates $600–$1,200/year in gross revenue at an average vend price of $1.00. Cost of goods runs 40–60%, leaving $240–$720 annual profit per machine. The math improves significantly if you move to pods at $1.50–$2.00 per unit." },
 { q: "How often do I need to restock laundromat vending supplies?", a: "A busy 10-machine laundromat typically goes through a case of 156 Tide vend packs every 10–14 days. Order monthly to maintain comfortable stock levels. Keep at minimum one case of backup inventory on site." },
 ]
 },
 supplies: {
 headline: "Your WDF margin lives or dies in your detergent cost",
 revenueNote: "3–5¢/load with commercial bulk vs. 15–20¢ with name-brand",
 insight: "WDF operators typically charge $1.25–$1.75/lb. At 15–20 cents per commercial load, detergent represents 10–15% of your direct costs. Switching to commercial powder (Boardwalk, Arm & Hammer pails) can cut that to 3–5 cents per load — a significant margin improvement at volume.",
 tips: [
 "Bleach is non-negotiable for WDF service. Clorox Commercial in 3-packs is cost-effective and concentrated.",
 "Low-suds formulas are required for HE front-loaders — never use standard detergent in commercial machines.",
 "Lysol Laundry Sanitizer as a final-rinse add-on lets you charge a premium for 'sanitized' WDF.",
 "A 40lb Boardwalk pail handles 400–500 commercial loads. Calculate your per-load cost before ordering."
 ],
 faq: [
 { q: "What detergent should I use for a wash-dry-fold service?", a: "WDF operators need a low-suds, HE-compatible commercial formula. Boardwalk Low Suds Industrial Powder (40 lb pail) provides the lowest cost per load for high-volume operations. For premium branding, Tide Professional Commercial Liquid maintains customer-brand trust while remaining cost-effective at scale." },
 { q: "Do I need to use bleach in a laundromat WDF service?", a: "Bleach is essential for any WDF service handling linens, towels, and whites. Clorox Commercial Solutions (concentrated 121 oz, Pack of 3) is the standard for laundromat operations. Always dilute to appropriate strength and never mix with other chemicals." },
 ]
 },
 parts: {
 headline: "Every in-house repair saves $150–$300 in tech call-out fees",
 revenueNote: "A $50 part vs. a $250–$300 service call — the math is obvious",
 insight: "The average commercial laundromat tech charges $75–$150/hour with a minimum 1-2 hour call-out. Having the right parts on hand — particularly drain pump belt kits and service keys — lets you fix the most common issues in 30–45 minutes instead of waiting 3 days for a tech.",
 tips: [
 "The RB150003 drain pump/belt kit fixes the most common Speed Queen/Alliance washer error (E3). Keep 2 in stock.",
 "Replace rubber washer hoses with stainless steel braided versions proactively — they essentially never fail.",
 "NFPA requires quarterly dryer vent cleaning for commercial dryers. The Holikme kit does it right.",
 "GR777/GR800/GR888 keys open nearly every Greenwald and Speed Queen coin system. Keep a backup set in your safe.",
 "A $17 set of stainless hoses eliminates the single most common source of laundromat water damage."
 ],
 faq: [
 { q: "What are the most common Speed Queen washer repairs?", a: "The three most common Speed Queen/Alliance washer issues: (1) drain pump failure (E3 error) — fixed with RB150003 belt/pump kit; (2) worn drive belt causing no-spin; (3) water inlet valve failure. All three can be addressed in-house — each costs $15–$60 in parts vs. $150–$300+ with a tech." },
 { q: "How often should commercial dryer vents be cleaned?", a: "NFPA 96 and most fire codes require quarterly dryer vent cleaning for commercial dryers. In high-volume laundromats, monthly is safer. Lint buildup is the #1 cause of laundromat fires. The Holikme Dryer Vent Cleaner Kit (stainless steel brush + vacuum attachment) is the recommended DIY tool." },
 { q: "What service keys do I need for a laundromat?", a: "GR777, GR800, and GR888 keys open the service panels and coin boxes on Greenwald coin systems, standard in Speed Queen, Huebsch, and Alliance machines. A set of 5 covers virtually every machine you'll encounter. Keep one set on your person and one in a locked office drawer." },
 ]
 },
 signage: {
 headline: "Visible professional signage drives walk-ins and repeat business",
 revenueNote: "An illuminated OPEN sign pays for itself in one week",
 insight: "Studies of consumer behavior in service businesses show that illuminated exterior signage increases walk-in traffic by 15–40%. For a laundromat, an illuminated 'OPEN' sign pays for itself within one week through incremental customers who drove past and came back.",
 tips: [
 "A bright LED neon 'OPEN' sign is one of the top-3 ROI investments you can make in your store.",
 "Bilingual rules signs (English/Spanish) reduce service calls and customer conflicts in most US markets.",
 "A WDF drop-off service sign at the window communicates a $35–$60 average ticket to every passerby.",
 "Laminated aluminum signs survive laundromat steam, humidity, and detergent splashes indefinitely."
 ],
 faq: [
 { q: "Does signage actually help a laundromat business?", a: "Yes, significantly. Exterior signage — especially illuminated LED signs — is among the highest-ROI investments in any retail or service business. A laundromat 'OPEN' neon sign costs $50–$70 and can be seen from 200+ feet. Operators consistently report adding exterior lighting increased evening walk-in business by 15–30%. Interior rules signs reduce customer conflicts and protect you legally." },
 ]
 },
 "dog-wash": {
 headline: "Pet wash is the highest-ROI add-on service in a laundromat",
 revenueNote: "$150–$400/mo · Zero chemical cost to operator · 6-10 week payback",
 insight: "A single stainless steel dog wash station costs $300–$500 and typically generates $3–$8 per 10-minute session with zero consumable cost to the operator (customers bring their own shampoo or buy it from your vend). A station running 10 sessions per weekend pays for itself in 6–10 weeks.",
 tips: [
 "Go with at least a 34\" station — smaller tubs struggle with medium breeds and generate complaints.",
 "The ramp option is essential for large dogs. Large breeds become your most loyal regulars.",
 "Add a wall-mounted dog dryer for upsell ($1–$2 per use) with minimal additional investment.",
 "Market pet wash on Facebook and neighborhood apps — it's a differentiator that generates organic word-of-mouth."
 ],
 faq: [
 { q: "How profitable is a dog wash station in a laundromat?", a: "A dog wash station generates $3–$8 per session in pure revenue with essentially zero consumable cost. A station running just 2 sessions/day, 5 days/week generates $150–$400/month. The typical station pays for itself in 6–12 weeks. Dog owners are among the most loyal repeat customers in any service business." },
 { q: "What size dog wash station do I need for a laundromat?", a: "For a commercial laundromat, a 34–38\" stainless steel elevated station handles most dog sizes. For a premium setup, 46\" stations with ramps handle large breeds (Labrador, German Shepherd, Goldendoodle) — the most loyal customer segment. Go bigger than you think you need." },
 ]
 },
 carts: {
 headline: "WDF operations should have 6+ carts cycling at all times",
 revenueNote: "Under-investing in carts directly caps your WDF revenue ceiling",
 insight: "The number of carts you own directly caps your WDF throughput. If you run 200 lb/day of WDF, you need enough carts to hold soiled laundry coming in, clean laundry in progress, and finished orders waiting for pickup — simultaneously. Most operators underestimate cart needs and create bottlenecks.",
 tips: [
 "Waterproof canvas liners are non-negotiable — wet laundry soaks through standard canvas and creates sanitation issues.",
 "Lockable wheels prevent carts from rolling in uneven parking areas during loading/unloading.",
 "Place a folding table near every bank of dryers — it directly reduces basket-hogging and customer conflicts.",
 "Label your carts with numbers for WDF order tracking — a sharpie and duct tape works fine."
 ],
 faq: [
 { q: "How many laundry carts does a WDF service need?", a: "A WDF operation processing 100–300 lb/day typically needs 8–12 carts in rotation: 2–3 for soiled intake, 3–4 for in-process laundry, 2–3 for completed orders awaiting pickup, and 1–2 spares. Each cart holds 50–80 lb of laundry. Under-investing in carts creates throughput bottlenecks that limit your revenue ceiling." },
 ]
 },
 decals: {
 headline: "Labels and decals directly affect vending revenue and customer experience",
 revenueNote: "A missing vend label suppresses that slot's sales by 30–50%",
 insight: "Customers will not buy from vending machines they cannot identify. A faded, missing, or unclear label on a vending machine slot suppresses sales of that product by 30–50%. Clean machine instruction labels also reduce 'broken machine' complaints that are actually user error.",
 tips: [
 "Replace all vending machine labels when you restock — a fresh label doubles impulse-buy conversion.",
 "Bilingual instruction labels (English/Spanish) solve the #1 cause of 'machine not working' complaints.",
 "Peel-and-stick wall art costs $15 and makes your store look professionally designed.",
 "Laminate any paper instruction near water or steam — it lasts 10x longer."
 ],
 faq: [
 { q: "Do laundromat machine labels really matter?", a: "Yes — significantly. Research on retail vending behavior shows that unclear or missing product labels reduce vending sales by 30–50% for that slot. Beyond vending, instruction labels on washers and dryers are the single most effective way to reduce improper machine use, customer complaints, and 'machine not working' reports that turn out to be user error." },
 ]
 },
};

const STAFF_PICKS: Array<{
 categoryId: string;
 title: string;
 reason: string;
 brand: string;
 priceRange: string;
 roi: string;
 url: string;
 reviewSlug?: string;
}> = [
 {
 categoryId: "vending",
 title: "P&G Tide Powder Vend Packs — Case of 156",
 reason: "#1 bestseller in laundromat vending. Outsells every competitor 3-to-1. The anchor of any vend operation.",
 brand: "P&G Professional",
 priceRange: "$90–$100",
 roi: "~40% gross margin",
 url: "https://www.amazon.com/P-G-Tide-Powder-Vending-Laundry-Detergent/dp/B009POX60S?tag=nicholaskreme-20"
 },
 {
 categoryId: "parts",
 title: "Speed Queen/Alliance Drain Pump & Belt Kit",
 reason: "Fixes the most common washer error (E3). A $50 part vs. a $250 service call — keep 2 on hand.",
 brand: "RB150003 Compatible",
 priceRange: "$40–$60",
 roi: "Saves $200+ per repair",
 url: "https://www.amazon.com/Upgraded-RB150003-Compatible-Alliance-27001036/dp/B0FJ24VMD5?tag=nicholaskreme-20"
 },
 {
 categoryId: "signage",
 title: "Laundromat Open LED Neon Sign",
 reason: "Highest ROI exterior investment you can make. Draws walk-in traffic and signals 24-hour availability.",
 brand: "LED Commercial",
 priceRange: "$50–$70",
 roi: "Pays back in ~1 week",
 url: "https://www.amazon.com/laundromat-signs/s?k=laundromat+open+LED+neon+sign&tag=nicholaskreme-20"
 },
 {
 categoryId: "dog-wash",
 title: "VEVOR 34–38\" Dog Wash Station",
 reason: "Best ROI of any laundromat add-on after WDF. $3–$8/session, pays for itself in 6–10 weeks.",
 brand: "VEVOR",
 priceRange: "$300–$500",
 roi: "$150–$400/mo revenue",
 url: "https://www.amazon.com/pet-wash-station/s?k=vevor+dog+washing+station+stainless+steel&tag=nicholaskreme-20"
 },
 {
 categoryId: "carts",
 title: "STORAGE MANIAC 420L Commercial Cart",
 reason: "WDF operations need 6+ carts cycling. Waterproof liner, 400 lb capacity, lockable wheels.",
 brand: "STORAGE MANIAC",
 priceRange: "$80–$150",
 roi: "Increases WDF throughput",
 url: "https://www.amazon.com/commercial-laundry-cart/s?k=storage+maniac+commercial+laundry+cart+420l&tag=nicholaskreme-20"
 },
 {
 categoryId: "parts",
 title: "Holikme Dryer Vent Cleaner Kit",
 reason: "Lint buildup is the #1 laundromat fire risk. NFPA requires quarterly commercial dryer cleaning.",
 brand: "Holikme",
 priceRange: "$15–$25",
 roi: "Fire prevention — priceless",
 url: "https://www.amazon.com/laundromat-machine-parts-washers-dryers-replacement/s?k=holikme+dryer+vent+cleaner+kit&tag=nicholaskreme-20"
 },
 {
 categoryId: "carts",
 title: "R&B Wire 100E Heavy-Duty Wire Laundry Cart — 2.5 Bushel",
 reason: "The industry-standard chrome laundromat cart. Steel frame, industrial bumper, 5\" Clean Wheel casters — survives decades of customer abuse.",
 brand: "R&B Wire",
 priceRange: "$150–$220",
 roi: "Lasts 15+ years",
 url: "https://amzn.to/4w3MkGp",
 reviewSlug: "best-commercial-laundry-cart-laundromat-rb-wire-100e"
 },
 {
 categoryId: "signage",
 title: "SpellBrite LED Neon COIN LAUNDRY Sign — 28\" x 15\"",
 reason: "Bright neon-look LED that tells every passing car exactly what you are. Visible from 200+ feet, sips power vs. real neon.",
 brand: "SpellBrite",
 priceRange: "$300–$400",
 roi: "Drives walk-in traffic",
 url: "https://amzn.to/4wJM8gy",
 reviewSlug: "coin-laundry-led-neon-sign-spellbrite-review"
 },
 {
 categoryId: "dog-wash",
 title: "DYTREND 56\" Dog Washing Station — 304 Stainless Steel",
 reason: "600 lb rated with side ramp for large breeds, hot/cold faucet, sprayer, shampoo dispenser, and hair filter. Full pet-wash setup in one unit.",
 brand: "DYTREND",
 priceRange: "$400–$600",
 roi: "$150–$400/mo revenue",
 url: "https://amzn.to/3RzTEeK",
 reviewSlug: "laundromat-dog-wash-station-dytrend-56-review"
 },
 {
 categoryId: "vending",
 title: "HAHA Smart AI Vending Machine — Contactless Grab & Go",
 reason: "App-managed, cashless combo vending. Sell detergent, snacks, and drinks 24/7 with zero staff — modern vend revenue on autopilot.",
 brand: "HAHA Smart",
 priceRange: "$2,000–$3,500",
 roi: "24/7 unattended sales",
 url: "https://amzn.to/4hb2wll",
 reviewSlug: "smart-vending-machine-laundromat-haha-ai-review"
 },
 {
 categoryId: "arcade-entertainment",
 title: "Arcadro Coin Pusher 365 — Tabletop Arcade Machine",
 reason: "Entertainment corner anchor. Keeps customers (and kids) in-store during wash cycles and turns wait time into coin-drop revenue.",
 brand: "Arcadro",
 priceRange: "$100–$200",
 roi: "Turns wait time into revenue",
 url: "https://amzn.to/456zSL2",
 reviewSlug: "laundromat-coin-pusher-arcade-arcadro-365-review"
 },
 {
 categoryId: "supplies",
 title: "Ultra Fresh 3X Platinum Liquid Detergent — 5 Gallon",
 reason: "Bulk liquid workhorse for WDF operations. One 5-gal pail covers hundreds of loads at a fraction of retail per-load cost.",
 brand: "Ultra Fresh",
 priceRange: "$60–$90",
 roi: "Cuts WDF cost per load",
 url: "https://amzn.to/4w1nTcp",
 reviewSlug: "bulk-laundry-detergent-wdf-ultra-fresh-5-gallon-review"
 },
 {
 categoryId: "signage",
 title: "Wash Dry Fold LED Neon Sign — 32\" x 13\"",
 reason: "Advertises your highest-ticket service to every passerby. A WDF sign in the window communicates a $35–$60 average ticket 24/7.",
 brand: "LED Flex Neon",
 priceRange: "$70–$120",
 roi: "Markets WDF around the clock",
 url: "https://amzn.to/4fQ72U5",
 reviewSlug: "wash-dry-fold-neon-sign-led-review"
 },
];

const AFFILIATE_TAG = "nicholaskreme-20";
const AADVANTAGE_URL = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

function calculateMonthlyPayment(price: number, annualRate: number, termMonths: number): number {
 const monthlyRate = annualRate / 100 / 12;
 if (monthlyRate === 0) return price / termMonths;
 return price * (monthlyRate) / (1 - Math.pow(1 + monthlyRate, -termMonths));
}

function InlineFinancingCalc({ price }: { price: number }) {
 const [expanded, setExpanded] = useState(false);
 const [rate, setRate] = useState(7.5);
 const [term, setTerm] = useState(60);

 const monthly = calculateMonthlyPayment(price, rate, term);

 return (
 <div className="mt-2 border-t border-border/50 pt-2">
 <button
 onClick={(e) => { e.preventDefault(); e.stopPropagation(); setExpanded(!expanded); }}
 className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors w-full"
 data-testid="button-financing-toggle"
 >
 <Calculator className="w-3 h-3 text-[#C8A661]" />
 <span>Est. ${Math.round(monthly).toLocaleString()}/mo</span>
 <span className="text-muted-foreground/60 ml-auto">
 {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
 </span>
 </button>
 {expanded && (
 <div className="mt-2 space-y-2" onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>
 <div className="flex items-center gap-2">
 <label className="text-xs text-muted-foreground w-10">Rate</label>
 <Input
 type="number"
 value={rate}
 onChange={(e) => setRate(parseFloat(e.target.value) || 0)}
 className="h-7 text-xs px-2 flex-1"
 step={0.5}
 min={0}
 max={30}
 data-testid="input-financing-rate"
 />
 <span className="text-xs text-muted-foreground">%</span>
 </div>
 <div className="flex items-center gap-2">
 <label className="text-xs text-muted-foreground w-10">Term</label>
 <select
 value={term}
 onChange={(e) => setTerm(parseInt(e.target.value))}
 className="h-7 text-xs px-2 flex-1 rounded-md border border-input bg-background"
 data-testid="select-financing-term"
 >
 <option value={24}>24 months</option>
 <option value={36}>36 months</option>
 <option value={48}>48 months</option>
 <option value={60}>60 months</option>
 <option value={72}>72 months</option>
 <option value={84}>84 months</option>
 </select>
 </div>
 <div className="text-center py-1">
 <p className="text-sm font-bold text-foreground" data-testid="text-monthly-payment">
 ${monthly.toFixed(2)}/mo
 </p>
 <p className="text-xs text-muted-foreground">Estimated at {rate}% for {term} months</p>
 </div>
 <a
 href={AADVANTAGE_URL}
 target="_blank"
 rel="sponsored nofollow noopener noreferrer"
 className="block"
 onClick={(e) => { e.stopPropagation(); trackPartnerClick('aadvantage', 'superstore-financing'); }}
 >
 <Button size="sm" className="w-full text-xs gap-1 bg-gradient-to-r from-[#C8A661] to-[#D4B87A] text-[#1a2332] font-bold" data-testid="button-get-financing">
 Get Financing
 <ExternalLink className="w-3 h-3" />
 </Button>
 </a>
 </div>
 )}
 </div>
 );
}

function getAmazonSearchUrl(query: string): string {
 return `https://www.amazon.com/s?k=${encodeURIComponent(query)}&tag=${AFFILIATE_TAG}`;
}

function StarRating({ rating }: { rating?: number }) {
 if (!rating) return null;
 return (
 <div className="flex items-center gap-1">
 {[1, 2, 3, 4, 5].map((s) => (
 <Star
 key={s}
 className={`w-3 h-3 ${s <= Math.round(rating) ? "fill-[#C8A661] text-[#C8A661]" : "text-gray-600"}`}
 />
 ))}
 <span className="text-xs text-muted-foreground ml-0.5">{rating.toFixed(1)}</span>
 </div>
 );
}

function ProductCard({ product }: { product: AmazonProduct }) {
 return (
 <a
 href={product.url}
 target="_blank"
 rel="sponsored nofollow noopener noreferrer"
 className="group block"
 data-testid={`card-product-${product.asin}`}
 >
 <Card className="h-full flex flex-col hover-elevate transition-all duration-200 border-border/50 overflow-hidden">
 {product.pick && (
 <div className="bg-gradient-to-r from-[#C8A661] to-[#D4B87A] px-3 py-1 flex items-center gap-1.5">
 <Flame className="w-3 h-3 text-[#1a2332]" />
 <span className="text-xs font-bold text-[#1a2332] uppercase tracking-wider">Operator's Pick</span>
 </div>
 )}
 <CardContent className="flex flex-col flex-1 p-4">
 <div className="flex-1 flex flex-col">
 {product.brand && (
 <p className="text-xs text-[#C8A661] font-semibold uppercase tracking-wider mb-1">{product.brand}</p>
 )}
 <h3 className="text-sm font-semibold leading-snug mb-2 line-clamp-3 group-hover:text-[#C8A661] transition-colors">
 {product.title}
 </h3>

 {product.operatorNote && (
 <p className="text-xs text-muted-foreground leading-relaxed mb-3 line-clamp-3 italic border-l-2 border-[#C8A661]/40 pl-2">
 {product.operatorNote}
 </p>
 )}

 <div className="mt-auto">
 <StarRating rating={product.rating} />
 {product.price && (
 <p className="text-base font-bold text-foreground mt-1">{product.price.displayAmount}</p>
 )}
 {product.price && product.price.amount >= 100 && (
 <InlineFinancingCalc price={product.price.amount} />
 )}
 <Button
 className="w-full mt-3 bg-gradient-to-r from-[#C8A661] to-[#D4B87A] text-[#1a2332] font-bold hover:opacity-90 shadow-md shadow-[#C8A661]/20"
 size="sm"
 data-testid={`button-buy-${product.asin}`}
 >
 <ShoppingCart className="w-3.5 h-3.5 mr-1.5" />
 Shop on Amazon
 <ExternalLink className="w-3 h-3 ml-1.5 opacity-70" />
 </Button>
 </div>
 </div>
 </CardContent>
 </Card>
 </a>
 );
}

function SkeletonCard() {
 return (
 <Card className="h-full">
 <CardContent className="p-4">
 <div className="w-full aspect-square bg-muted rounded-lg mb-3 animate-pulse" />
 <div className="h-3 bg-muted rounded w-1/3 mb-2 animate-pulse" />
 <div className="h-4 bg-muted rounded mb-1 animate-pulse" />
 <div className="h-4 bg-muted rounded w-3/4 mb-3 animate-pulse" />
 <div className="h-8 bg-muted rounded animate-pulse" />
 </CardContent>
 </Card>
 );
}

function FAQItem({ q, a }: { q: string; a: string }) {
 const [open, setOpen] = useState(false);
 return (
 <div className="border border-border/50 rounded-lg overflow-hidden">
 <button
 className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-muted/30 transition-colors"
 onClick={() => setOpen(v => !v)}
 data-testid={`faq-toggle-${q.slice(0, 20).replace(/\s+/g, '-')}`}
 >
 <span className="text-sm font-semibold leading-snug">{q}</span>
 {open ? <ChevronUp className="w-4 h-4 text-[#C8A661] flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
 </button>
 {open && (
 <div className="px-4 pb-4 pt-1 border-t border-border/30 bg-muted/10">
 <p className="text-sm text-muted-foreground leading-relaxed">{a}</p>
 </div>
 )}
 </div>
 );
}

function CategoryTile({ category, productCount, onClick }: {
 category: typeof SUPERSTORE_TAXONOMY[0];
 productCount: number;
 onClick: () => void;
}) {
 const img = CATEGORY_IMAGES[category.id];

 return (
 <button
 onClick={onClick}
 className="group relative flex flex-col justify-end text-left rounded-xl overflow-hidden transition-all duration-200 hover:scale-[1.03] hover:shadow-xl hover:shadow-black/40 active:scale-[0.98] aspect-[4/3] border border-white/5"
 data-testid={`button-category-${category.id}`}
 >
 {/* Photo background */}
 {img ? (
 <img
 src={img}
 alt={category.label}
 className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
 />
 ) : (
 <div className="absolute inset-0 bg-[#1e293b]" />
 )}
 {/* Gradient overlay — strong at bottom for text legibility */}
 <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/10 group-hover:from-black/75 transition-all duration-300" />
 {/* Gold shimmer on hover */}
 <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ring-2 ring-inset ring-[#C8A661]/40 rounded-xl" />
 {/* Text content */}
 <div className="relative z-10 p-3">
 <span className="block text-sm font-bold text-white leading-tight mb-0.5">{category.label}</span>
 {category.aadvantageOnly ? (
 <span className="text-xs text-[#C8A661] font-semibold">via AAdvantage</span>
 ) : productCount > 0 ? (
 <span className="text-xs text-white/55">{productCount} products</span>
 ) : (
 <span className="text-xs text-white/40">Browse</span>
 )}
 </div>
 </button>
 );
}

export default function Superstore() {
 const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
 const [searchQuery, setSearchQuery] = useState("");
 const [searchInput, setSearchInput] = useState("");
 const searchRef = useRef<HTMLInputElement>(null);

 const { data: catalogData, isLoading: catalogLoading } = useQuery<CatalogData>({
 queryKey: ['/api/superstore/catalog'],
 staleTime: 5 * 60 * 1000,
 });

 const { data: searchResults, isLoading: searchLoading } = useQuery<AmazonProduct[]>({
 queryKey: ['/api/amazon/search', searchQuery],
 queryFn: async ({ queryKey }) => {
 const [, query] = queryKey;
 if (!query || typeof query !== 'string' || query.length === 0) return [];
 const response = await fetch(`/api/amazon/search?q=${encodeURIComponent(query)}`);
 if (!response.ok) return [];
 return response.json();
 },
 enabled: searchQuery.length > 2,
 });

 const categoryProducts = catalogData?.products || {};
 const totalProducts = catalogData?.totalProducts || 0;
 const selectedCatData = selectedCategory ? SUPERSTORE_TAXONOMY.find(c => c.id === selectedCategory) : null;
 const guide = selectedCategory ? BUYING_GUIDES[selectedCategory] : null;
 const totalProductCount = Object.values(categoryProducts).reduce((acc, arr) => acc + arr.length, 0) || totalProducts || 200;

 const isSearchMode = searchQuery.length > 2;
 const isCategoryMode = !isSearchMode && !!selectedCategory;
 const isHomeMode = !isSearchMode && !selectedCategory;

 const displayProducts = isSearchMode
 ? searchResults || []
 : isCategoryMode
 ? categoryProducts[selectedCategory!] || []
 : [];

 const isLoading = isSearchMode ? searchLoading : catalogLoading;

 const featuredCategoryIds = ["vending", "parts", "carts", "signage", "dog-wash", "change-machines", "janitorial", "arcade-entertainment"];

 const handleSearch = () => {
 if (searchInput.length > 2) {
 setSearchQuery(searchInput);
 setSelectedCategory(null);
 }
 };

 const clearSearch = () => {
 setSearchQuery("");
 setSearchInput("");
 if (searchRef.current) searchRef.current.focus();
 };

 return (
 <>
 <SEO
 title="Laundromat Supply Store — 200+ Vetted Products"
 description="Curated supplies for laundromat owners. Tide vend packs, Speed Queen parts, carts, LED signage, and more. Shop direct on Amazon with Prime."
 canonicalUrl="/superstore"
 keywords={["laundromat supplies", "tide vend packs", "speed queen parts", "commercial laundry carts", "laundromat vending supplies", "dog wash station laundromat", "laundromat machine parts", "WDF supplies bulk", "laundromat signage", "coin laundry supplies"]}
 structuredData={{
 "@context": "https://schema.org",
 "@type": "Store",
 "name": "WashBizHub Laundromat Supply Store",
 "description": "Curated laundromat supplies, vending products, machine parts, and accessories for laundromat owners and operators. All available on Amazon with operator notes and buying guides.",
 "url": "https://washbizhub.com/superstore",
 "areaServed": "US",
 "currenciesAccepted": "USD",
 "priceRange": "$10 - $600",
 "numberOfEmployees": { "@type": "QuantitativeValue", "value": 1 },
 "provider": {
 "@type": "Organization",
 "name": "WashBizHub",
 "url": "https://washbizhub.com",
 "foundingDate": "2024",
 "founder": { "@type": "Person", "name": "Nick Kremers", "jobTitle": "Third-Generation Laundromat Professional" }
 }
 }}
 author={{ name: "Nick Kremers", expertise: "Founder & Laundromat Industry Expert", credentials: "Third-generation laundromat professional, WashBizHub founder" }}
 breadcrumbs={[
 { name: "Home", url: "/" },
 { name: "Supply Store", url: "/superstore" }
 ]}
 />

 <div className="min-h-screen bg-background">

 {/* ─── HERO ─── */}
 <div className="relative bg-gradient-to-br from-[#08111f] via-[#0f1e38] to-[#08111f] text-white overflow-hidden">
 {/* Subtle pattern */}
 <div className="absolute inset-0 opacity-[0.035]" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23C8A661' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }} />

 {/* Gold accent glow */}
 <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[200px] bg-[#C8A661]/5 blur-3xl rounded-full" />

 <div className="container mx-auto px-4 py-16 relative z-10">
 <div className="max-w-3xl mx-auto text-center">
 {/* Badges */}
 <div className="flex items-center justify-center gap-2 mb-6 flex-wrap">
 <Badge className="bg-[#C8A661]/15 text-[#C8A661] border border-[#C8A661]/30 text-xs px-3 py-1">
 <Award className="w-3 h-3 mr-1" />
 Operator-Vetted Products
 </Badge>
 <Badge className="bg-white/10 text-white/70 border border-white/15 text-xs px-3 py-1">
 <Truck className="w-3 h-3 mr-1" />
 Amazon Prime Eligible
 </Badge>
 <Badge className="bg-white/10 text-white/70 border border-white/15 text-xs px-3 py-1">
 <Users className="w-3 h-3 mr-1" />
 Operator Community
 </Badge>
 </div>

 <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold mb-4 tracking-tight leading-tight" data-testid="heading-superstore">
 Operator's
 <br />
 <span className="text-[#C8A661]">Picks</span>
 </h1>

 <p className="text-base md:text-lg text-gray-300 mb-2 max-w-2xl mx-auto">
 {totalProductCount}+ products curated by working laundromat owners — not an algorithm.
 Every listing includes an operator's honest take on what's actually worth buying and why.
 </p>
 <p className="text-sm text-gray-500 mb-8">
 Vending supplies · Speed Queen parts · Commercial carts · Dog wash stations · LED signage & more
 </p>

 {/* ── THE BEAUTIFUL BUTTON ── */}
 <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
 <a
 href={`https://www.amazon.com/s?k=laundromat+supplies&tag=${AFFILIATE_TAG}`}
 target="_blank"
 rel="sponsored nofollow noopener noreferrer"
 data-testid="button-shop-all-amazon"
 >
 <button className="group relative inline-flex items-center gap-3 px-8 py-4 rounded-xl font-bold text-lg overflow-hidden shadow-2xl shadow-[#C8A661]/30 transition-all duration-300 hover:shadow-[#C8A661]/50 hover:scale-105 active:scale-100">
 {/* Gradient background */}
 <span className="absolute inset-0 bg-gradient-to-r from-[#C8A661] via-[#D4B87A] to-[#C8A661] bg-[length:200%_100%] animate-[shimmer_2.5s_linear_infinite]" />
 {/* Shimmer overlay */}
 <span className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
 style={{ background: "linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.25) 50%, transparent 60%)", backgroundSize: "200% 100%", animation: "shimmer-once 0.6s ease forwards" }} />
 <ShoppingCart className="w-5 h-5 text-[#1a2332] relative z-10 flex-shrink-0" />
 <span className="text-[#1a2332] relative z-10 whitespace-nowrap">Shop All Operator Products</span>
 <ArrowRight className="w-5 h-5 text-[#1a2332] relative z-10 flex-shrink-0 group-hover:translate-x-1 transition-transform duration-200" />
 </button>
 </a>

 <button
 onClick={() => {
 document.getElementById('category-grid')?.scrollIntoView({ behavior: 'smooth' });
 }}
 className="text-sm text-[#C8A661]/80 hover:text-[#C8A661] transition-colors underline underline-offset-4 decoration-[#C8A661]/40"
 data-testid="button-browse-categories"
 >
 Browse by category
 </button>
 </div>

 {/* Search Bar */}
 <div className="flex gap-2 max-w-xl mx-auto">
 <div className="relative flex-1">
 <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
 <Input
 ref={searchRef}
 type="text"
 placeholder="Search: Tide vend packs, drain pump kit..."
 className="pl-12 pr-10 h-12 text-base bg-white/8 border-white/20 text-white placeholder:text-gray-500 rounded-xl focus:border-[#C8A661]/50 focus:ring-[#C8A661]/20"
 value={searchInput}
 onChange={(e) => setSearchInput(e.target.value)}
 onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
 data-testid="input-search"
 />
 {searchInput.length > 0 && (
 <button
 onClick={clearSearch}
 className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
 data-testid="button-clear-input"
  aria-label="Close">
 <X className="w-4 h-4" />
 </button>
 )}
 </div>
 <button
 onClick={handleSearch}
 disabled={searchInput.length <= 2}
 className="px-4 h-12 rounded-xl bg-[#C8A661] text-[#1a2332] text-sm font-bold disabled:opacity-40 hover:opacity-90 transition-opacity shrink-0"
 data-testid="button-search-submit"
 >
 Go
 </button>
 </div>
 </div>
 </div>
 </div>

 {/* ─── SEARCH RESULTS ─── */}
 {isSearchMode && (
 <div className="container mx-auto px-4 py-8">
 <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
 <h2 className="text-xl font-bold" data-testid="heading-search-results">
 Results for "{searchQuery}"
 </h2>
 <Button variant="ghost" onClick={clearSearch} data-testid="button-clear-search">
 <X className="w-4 h-4 mr-1" /> Clear search
 </Button>
 </div>
 {searchLoading ? (
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
 {[...Array(8)].map((_, i) => <SkeletonCard key={i} />)}
 </div>
 ) : displayProducts.length > 0 ? (
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
 {displayProducts.map((product) => (
 <ProductCard key={product.asin} product={product} />
 ))}
 </div>
 ) : (
 <Card className="overflow-hidden">
 <div className="relative h-36 w-full overflow-hidden">
 <img src={rowMachinesImg} alt="Laundromat" className="w-full h-full object-cover" />
 <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-black/30" />
 <p className="absolute bottom-4 left-4 text-white font-bold text-lg">No exact matches — search Amazon directly</p>
 </div>
 <div className="p-6 text-center">
 <p className="text-muted-foreground mb-5 text-sm">Try searching directly on Amazon for "{searchQuery}":</p>
 <a href={getAmazonSearchUrl(searchQuery)} target="_blank" rel="sponsored nofollow noopener noreferrer">
 <Button
 className="bg-gradient-to-r from-[#C8A661] to-[#D4B87A] text-[#1a2332] font-bold shadow-lg shadow-[#C8A661]/20"
 data-testid="button-search-amazon"
 >
 <ShoppingCart className="w-4 h-4 mr-2" />
 Search Amazon for "{searchQuery}"
 <ExternalLink className="w-3.5 h-3.5 ml-2 opacity-70" />
 </Button>
 </a>
 </div>
 </Card>
 )}
 </div>
 )}

 {/* ─── HOME VIEW ─── */}
 {isHomeMode && (
 <>
 {/* ─ Category Grid ─ */}
 <div id="category-grid" className="container mx-auto px-4 py-12">
 <div className="flex items-center justify-between gap-4 mb-7 flex-wrap">
 <div>
 <h2 className="text-2xl font-bold" data-testid="heading-categories">Shop by Category</h2>
 <p className="text-sm text-muted-foreground mt-0.5">Click any category for curated products + operator buying guide</p>
 </div>
 <Badge variant="outline" className="text-xs">
 <Filter className="w-3 h-3 mr-1" />
 {SUPERSTORE_TAXONOMY.length} Categories
 </Badge>
 </div>
 <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
 {SUPERSTORE_TAXONOMY.map((category) => (
 <CategoryTile
 key={category.id}
 category={category}
 productCount={categoryProducts[category.id]?.length || 0}
 onClick={() => setSelectedCategory(category.id)}
 />
 ))}
 </div>
 </div>

 <Separator />

 {/* ─ Operator's Top Picks ─ */}
 <div className="container mx-auto px-4 py-12">
 <div className="mb-7">
 <h2 className="text-2xl font-bold" data-testid="heading-staff-picks">Operator's Top Picks</h2>
 <p className="text-sm text-muted-foreground mt-1">Products recommended by working laundromat owners and operators</p>
 </div>
 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
 {STAFF_PICKS.map((pick, idx) => {
 const cat = SUPERSTORE_TAXONOMY.find(c => c.id === pick.categoryId);
 const catImg = CATEGORY_IMAGES[pick.categoryId];
 return (
 <div key={idx} className="group" data-testid={`card-staff-pick-${idx}`}>
 <Card className="h-full hover-elevate overflow-hidden border-border/50 flex flex-col">
 <a
 href={pick.url}
 target="_blank"
 rel="sponsored nofollow noopener noreferrer"
 className="block flex-1 cursor-pointer"
 data-testid={`link-staff-pick-amazon-${idx}`}
 >
 {/* Category photo banner */}
 {catImg && (
 <div className="relative h-28 w-full overflow-hidden">
 <img src={catImg} alt={cat?.label || ""} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
 <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
 <span className="absolute bottom-2 left-3 text-xs text-[#C8A661] font-bold uppercase tracking-wider">{cat?.label}</span>
 </div>
 )}
 <CardContent className="p-4">
 <h3 className="font-bold text-sm leading-tight mb-1.5 group-hover:text-[#C8A661] transition-colors">{pick.title}</h3>
 <p className="text-xs text-muted-foreground mb-3 leading-relaxed">{pick.reason}</p>
 <div className="flex items-center justify-between gap-2 flex-wrap">
 <div className="flex items-center gap-2 flex-wrap">
 <span className="text-sm font-bold text-foreground">{pick.priceRange}</span>
 <Badge variant="outline" className="text-xs text-emerald-600 border-emerald-600/30">
 <TrendingUp className="w-2.5 h-2.5 mr-1" />
 {pick.roi}
 </Badge>
 </div>
 <span className="text-xs text-[#C8A661] font-semibold flex items-center gap-1">
 Shop Amazon <ExternalLink className="w-2.5 h-2.5" />
 </span>
 </div>
 </CardContent>
 </a>
 {pick.reviewSlug && (
 <Link
 href={`/blog/${pick.reviewSlug}`}
 className="flex items-center gap-1.5 px-4 py-2.5 border-t border-border/50 text-xs font-semibold text-muted-foreground hover:text-[#C8A661] transition-colors"
 data-testid={`link-staff-pick-review-${idx}`}
 >
 <BookOpen className="w-3.5 h-3.5 text-[#C8A661]" />
 Read the full review
 <ArrowRight className="w-3 h-3 ml-auto" />
 </Link>
 )}
 </Card>
 </div>
 );
 })}
 </div>
 </div>

 <Separator />

 {/* ─ Featured Categories with Products ─ */}
 {featuredCategoryIds.map((catId, cidx) => {
 const cat = SUPERSTORE_TAXONOMY.find(c => c.id === catId);
 const products = categoryProducts[catId] || [];
 if (!cat || products.length === 0) return null;
 const catGuide = BUYING_GUIDES[catId];
 const catImg = CATEGORY_IMAGES[catId];
 return (
 <div key={catId}>
 <div className="container mx-auto px-4 py-10">
 {/* Category header */}
 <div className="flex items-center justify-between gap-4 mb-5 flex-wrap">
 <div className="flex items-center gap-3">
 {catImg && (
 <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 border border-border/50">
 <img src={catImg} alt={cat.label} className="w-full h-full object-cover" />
 </div>
 )}
 <div>
 <h2 className="text-xl font-bold" data-testid={`heading-cat-${catId}`}>{cat.label}</h2>
 {catGuide?.revenueNote && (
 <p className="text-xs text-[#C8A661] font-medium flex items-center gap-1">
 <CircleDollarSign className="w-3 h-3" />
 {catGuide.revenueNote}
 </p>
 )}
 </div>
 </div>
 <Button
 variant="outline"
 size="sm"
 onClick={() => setSelectedCategory(catId)}
 className="border-[#C8A661]/30 text-[#C8A661] hover:bg-[#C8A661]/10"
 data-testid={`button-viewall-${catId}`}
 >
 View all + buying guide
 <ChevronRight className="w-3.5 h-3.5 ml-1" />
 </Button>
 </div>

 {/* Operator insight banner */}
 {catGuide && (
 <div className="flex items-start gap-3 mb-5 p-3 rounded-lg bg-[#C8A661]/5 border border-[#C8A661]/15">
 <BookOpen className="w-4 h-4 text-[#C8A661] flex-shrink-0 mt-0.5" />
 <p className="text-xs text-muted-foreground leading-relaxed">
 <span className="font-semibold text-foreground">{catGuide.headline}</span>
 {" — "}{catGuide.insight.split('. ')[0]}. {" "}
 <button
 onClick={() => setSelectedCategory(catId)}
 className="text-[#C8A661] underline underline-offset-2 hover:no-underline"
 >
 See full buying guide →
 </button>
 </p>
 </div>
 )}

 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
 {products.slice(0, 4).map((product) => (
 <ProductCard key={product.asin} product={product} />
 ))}
 </div>
 </div>
 {cidx < featuredCategoryIds.length - 1 && <Separator />}
 </div>
 );
 })}

 {/* ─ AAdvantage Equipment CTA ─ */}
 <div className="relative bg-gradient-to-br from-[#08111f] via-[#0f1e38] to-[#08111f] text-white py-16 mt-2 overflow-hidden">
 <div className="absolute top-0 right-0 w-96 h-96 bg-[#C8A661]/5 blur-3xl rounded-full -translate-y-1/2 translate-x-1/4" />
 <div className="container mx-auto px-4 relative z-10">
 <div className="max-w-2xl mx-auto text-center">
 <Badge className="mb-4 bg-[#C8A661]/15 text-[#C8A661] border border-[#C8A661]/30">
 <Award className="w-3 h-3 mr-1" />
 Preferred Equipment Partner
 </Badge>
 <h2 className="text-3xl font-bold mb-3" data-testid="heading-aadvantage-cta">
 Need Washers, Dryers, or a Full Store Package?
 </h2>
 <p className="text-gray-400 mb-2 text-sm">
 Commercial washers and dryers (Dexter, Continental Girbau) are sold through authorized distributors — not Amazon.
 </p>
 <p className="text-gray-400 mb-8 text-sm">
 AAdvantage Laundry Systems is our preferred partner: factory-direct Dexter pricing, professional store design, installation, and ongoing service across all 50 states.
 </p>
 <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
 <a
 href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry"
 target="_blank"
 rel="sponsored nofollow noopener noreferrer"
 data-testid="button-aadvantage-quote"
 onClick={() => trackPartnerClick('aadvantage', 'superstore-hero')}
 >
 <button className="group relative inline-flex items-center gap-3 px-7 py-3.5 rounded-xl font-bold text-base overflow-hidden shadow-xl shadow-[#C8A661]/25 hover:shadow-[#C8A661]/40 hover:scale-105 transition-all duration-200 active:scale-100">
 <span className="absolute inset-0 bg-gradient-to-r from-[#C8A661] via-[#D4B87A] to-[#C8A661]" />
 <ShoppingCart className="w-5 h-5 text-[#1a2332] relative z-10" />
 <span className="text-[#1a2332] relative z-10">Get Free Equipment Quote</span>
 <ArrowRight className="w-4 h-4 text-[#1a2332] relative z-10 group-hover:translate-x-1 transition-transform" />
 </button>
 </a>
 <Link href="/aadvantage-equipment">
 <Button variant="outline" size="lg" className="border-white/20 text-white/80 hover:border-white/40 hover:text-white" data-testid="button-aadvantage-learn">
 Learn About AAdvantage
 </Button>
 </Link>
 </div>
 <p className="text-gray-600 text-xs mt-4">No obligation · Custom floor plan + ROI projections included</p>
 </div>
 </div>
 </div>

 {/* ─ AEO FAQ ─ */}
 <div className="container mx-auto px-4 py-14">
 <div className="max-w-3xl mx-auto">
 <div className="text-center mb-8">
 <h2 className="text-2xl font-bold mb-2" data-testid="heading-faq">
 Laundromat Supply: Common Questions
 </h2>
 <p className="text-sm text-muted-foreground">Answers from operators with decades of combined experience</p>
 </div>

 {/* JSON-LD for FAQ */}
 <script type="application/ld+json">{JSON.stringify({
 "@context": "https://schema.org",
 "@type": "FAQPage",
 "mainEntity": [
 { "@type": "Question", "name": "What supplies do laundromats sell to customers?", "acceptedAnswer": { "@type": "Answer", "text": "Most laundromats sell vending detergent (Tide powder vend packs are the #1 seller), dryer sheets (Bounce), fabric softener sheets, and stain removers like OxiClean. WDF (Wash-Dry-Fold) operations also stock bulk commercial detergent, bleach, and sanitizers for operator use. Vending these supplies generates $150–$400/month in margin revenue." } },
 { "@type": "Question", "name": "Where do laundromats buy their supplies?", "acceptedAnswer": { "@type": "Answer", "text": "Laundromat owners buy vending supplies, machine parts, carts, and signage from Amazon (best selection and price for most consumables), Costco or Sam's Club (bulk detergent), and specialized distributors (commercial washers and dryers). WashBizHub's supply store curates the Amazon products most purchased by experienced operators." } },
 { "@type": "Question", "name": "What parts should a laundromat owner keep in stock?", "acceptedAnswer": { "@type": "Answer", "text": "For Speed Queen and Alliance machines: RB150003 drain pump/belt kit (fixes the E3 error), stainless steel washer hoses (prevents flood risk), GR777/GR888 service keys (opens coin boxes and panels), and a dryer vent cleaner kit (quarterly fire prevention). These 4 items cover 70% of in-house repair scenarios." } },
 { "@type": "Question", "name": "Is a dog wash station profitable for a laundromat?", "acceptedAnswer": { "@type": "Answer", "text": "Yes — pet wash stations are among the most profitable laundromat add-on services. A stainless steel dog wash station ($300–$500) generates $3–$8 per session with no consumable cost. Running just 2 sessions per day, 5 days per week equals $150–$400/month in revenue. The station pays for itself in 6–10 weeks, and dog owners are extremely loyal repeat customers." } },
 { "@type": "Question", "name": "How much do laundromat vending supplies cost?", "acceptedAnswer": { "@type": "Answer", "text": "Tide powder vend packs (Case of 156, each 1.4 oz) cost $90–$100 per case — roughly $0.60–$0.65 per pack. Operators typically sell each pack for $1.00, generating a 35–40% gross margin. Bounce dryer sheets (Case of 156 two-packs) cost $40–$60 and sell at $1.00/pack. OxiClean coin-vend packs (Pack of 156) cost $50–$70." } },
 { "@type": "Question", "name": "What is the ROI of laundromat vending machines?", "acceptedAnswer": { "@type": "Answer", "text": "A single 3-slot vending machine stocked with Tide, dryer sheets, and OxiClean costs roughly $200 in product to fully stock and generates $600–$1,200 per year in gross revenue. After cost of goods (40–60%), net profit runs $240–$720 per machine annually. Upgrade to pods at $1.50–$2.00 per unit and the math improves significantly." } },
 ]
 })}</script>

 <div className="space-y-3">
 {[
 { q: "What supplies do laundromats sell to customers?", a: "Most laundromats sell vending detergent (Tide powder vend packs are the #1 bestseller), dryer sheets (Bounce), fabric softener, and stain removers like OxiClean. WDF operations also stock bulk commercial detergent, bleach, and sanitizers for operator use. Vending these supplies generates $150–$400/month in margin revenue per machine." },
 { q: "Where do laundromats buy their supplies?", a: "Experienced operators buy most consumables (vend packs, parts, carts, signage) on Amazon for selection and Prime shipping. Bulk detergent often comes from Costco or Sam's Club. Commercial washers and dryers are distributor-only purchases — not available on Amazon. WashBizHub curates the Amazon products most commonly purchased by experienced operators by experienced operators." },
 { q: "What parts should I keep on hand in my laundromat?", a: "For Speed Queen and Alliance machines (the most common in US laundromats): (1) RB150003 drain pump/belt kit — fixes the E3 error; (2) Stainless steel washer hoses — prevents flood risk; (3) GR777/GR888 service keys — opens coin boxes; (4) Holikme dryer vent cleaner kit — quarterly fire prevention. These 4 items address 70%+ of in-house repair scenarios." },
 { q: "Is a dog wash station worth adding to a laundromat?", a: "Yes — pet wash is one of the highest-ROI laundromat add-ons available. A stainless steel station ($300–$500) generates $3–$8 per session with essentially no consumable cost. Running 2 sessions/day, 5 days/week = $150–$400/month revenue. Payback period: 6–10 weeks. Dog owners are among the most brand-loyal repeat customers in any service business." },
 { q: "How much do vending supplies cost for a laundromat?", a: "Tide powder vend packs (Case of 156, 1.4 oz each) cost $90–$100 — about $0.62/pack wholesale. Sold at $1.00/pack, that's a 38% gross margin. Bounce dryer sheets (Case of 156 two-packs) cost $40–$60. OxiClean coin-vend packs (Pack of 156) cost $50–$70. All are available on Amazon Prime." },
 { q: "What is the ROI of adding vending machines to a laundromat?", a: "A single 3-slot vending machine fully stocked costs roughly $200 in product and generates $600–$1,200/year gross revenue. After cost of goods (40–60%), net profit runs $240–$720 per machine annually — with zero labor. Upgrade to pods at $1.50–$2.00 each and the returns improve further. It's the only revenue center in your store that earns money while you sleep." },
 ].map((item, idx) => <FAQItem key={idx} q={item.q} a={item.a} />)}
 </div>

 <div className="mt-8 text-center">
 <Link href="/blog">
 <Button variant="outline" className="border-[#C8A661]/30 text-[#C8A661] hover:bg-[#C8A661]/10">
 <BookOpen className="w-4 h-4 mr-2" />
 Read More in Our Laundromat Guides
 </Button>
 </Link>
 </div>
 </div>
 </div>

 {/* ─ Trust Signals ─ */}
 <div className="bg-muted/20 border-t border-border/30 py-10">
 <div className="container mx-auto px-4">
 <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
 {[
 { Icon: Users, title: "Operator-Curated", text: "Every product selected by working laundromat owners — not an algorithm or an affiliate aggregator." },
 { Icon: Truck, title: "Amazon Prime Shipping", text: "All products fulfilled through Amazon — fast, reliable delivery with easy returns and full buyer protection." },
 { Icon: CheckCircle2, title: "Honest Operator Notes", text: "Every product includes a real operator's perspective: what it's actually good for, what to watch out for, and the ROI you should expect." },
 ].map(({ Icon, title, text }, i) => (
 <div key={i} className="flex items-start gap-3">
 <div className="w-10 h-10 rounded-xl bg-[#C8A661]/10 flex items-center justify-center flex-shrink-0">
 <Icon className="w-5 h-5 text-[#C8A661]" />
 </div>
 <div>
 <h3 className="font-bold text-sm mb-1">{title}</h3>
 <p className="text-xs text-muted-foreground leading-relaxed">{text}</p>
 </div>
 </div>
 ))}
 </div>
 </div>
 </div>
 </>
 )}

 {/* ─── CATEGORY VIEW ─── */}
 {isCategoryMode && selectedCatData && (
 <div className="container mx-auto px-4 py-8">
 {/* Breadcrumb */}
 <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6 flex-wrap">
 <button
 onClick={() => setSelectedCategory(null)}
 className="hover:text-foreground transition-colors font-medium"
 data-testid="button-back-categories"
 >
 All Categories
 </button>
 <ChevronRight className="w-3.5 h-3.5" />
 <span className="font-semibold text-foreground">{selectedCatData.label}</span>
 </div>

 {/* AAdvantage Interstitial for equipment-only categories */}
 {selectedCatData.aadvantageOnly ? (
 <div>
 <div className="flex items-start gap-4 mb-6">
 {CATEGORY_IMAGES[selectedCategory!] && (
 <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 border border-border/50">
 <img src={CATEGORY_IMAGES[selectedCategory!]} alt={selectedCatData.label} className="w-full h-full object-cover" />
 </div>
 )}
 <div>
 <h1 className="text-2xl font-bold">{selectedCatData.label}</h1>
 <p className="text-muted-foreground text-sm mt-1">{selectedCatData.description}</p>
 </div>
 </div>

 <Card className="overflow-hidden">
 <div className="h-2 bg-gradient-to-r from-[#C8A661] to-[#D4B87A]" />
 <CardContent className="p-10 text-center">
 <Badge className="mb-5 bg-[#C8A661]/10 text-[#C8A661] border border-[#C8A661]/30">
 Distributor Equipment
 </Badge>
 <h2 className="text-2xl font-bold mb-3">This equipment isn't available on Amazon</h2>
 <p className="text-muted-foreground mb-6 text-sm leading-relaxed max-w-md mx-auto">
 Commercial {selectedCatData.label.toLowerCase()} — Dexter, Continental Girbau — are sold exclusively through authorized distributors.
 WashBizHub's preferred partner <strong>AAdvantage Laundry Systems</strong> offers factory-direct Dexter pricing with professional store design, full installation, and support across all 50 states.
 </p>
 <a
 href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry"
 target="_blank"
 rel="sponsored nofollow noopener noreferrer"
 data-testid="button-aadvantage-equipment"
 onClick={() => trackPartnerClick('aadvantage', 'superstore-category')}
 >
 <button className="group relative inline-flex items-center gap-3 px-8 py-4 rounded-xl font-bold text-base overflow-hidden shadow-xl shadow-[#C8A661]/25 hover:shadow-[#C8A661]/40 hover:scale-105 transition-all duration-200">
 <span className="absolute inset-0 bg-gradient-to-r from-[#C8A661] via-[#D4B87A] to-[#C8A661]" />
 <ShoppingCart className="w-5 h-5 text-[#1a2332] relative z-10" />
 <span className="text-[#1a2332] relative z-10">Get Equipment Quote from AAdvantage</span>
 <ArrowRight className="w-4 h-4 text-[#1a2332] relative z-10 group-hover:translate-x-1 transition-transform" />
 </button>
 </a>
 <p className="text-xs text-muted-foreground mt-4">No obligation · Includes floor plan + ROI projections</p>
 </CardContent>
 </Card>
 </div>
 ) : (
 <>
 {/* Category Header */}
 <div className="flex items-start gap-4 mb-6">
 {CATEGORY_IMAGES[selectedCategory!] && (
 <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 border border-border/50">
 <img src={CATEGORY_IMAGES[selectedCategory!]} alt={selectedCatData.label} className="w-full h-full object-cover" />
 </div>
 )}
 <div>
 <h1 className="text-2xl font-bold" data-testid="heading-category-title">{selectedCatData.label}</h1>
 <p className="text-muted-foreground text-sm mt-1">{selectedCatData.description}</p>
 {guide?.revenueNote && (
 <p className="text-sm text-[#C8A661] font-semibold flex items-center gap-1 mt-1">
 <CircleDollarSign className="w-4 h-4" />
 {guide.revenueNote}
 </p>
 )}
 </div>
 </div>

 {/* Buying Guide */}
 {guide && (
 <Card className="mb-7 border-[#C8A661]/20 overflow-hidden">
 <div className="h-1 bg-gradient-to-r from-[#C8A661] to-[#D4B87A]" />
 <CardContent className="p-6">
 <div className="flex items-center gap-2 mb-4">
 <BookOpen className="w-4 h-4 text-[#C8A661]" />
 <span className="text-xs font-bold text-[#C8A661] uppercase tracking-wider">Operator's Buying Guide</span>
 </div>
 <h3 className="font-bold text-lg mb-2">{guide.headline}</h3>
 <p className="text-sm text-muted-foreground mb-5 leading-relaxed">{guide.insight}</p>

 <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-5">
 {guide.tips.map((tip, i) => (
 <div key={i} className="flex items-start gap-2">
 <Zap className="w-3.5 h-3.5 text-[#C8A661] flex-shrink-0 mt-0.5" />
 <p className="text-xs text-muted-foreground leading-relaxed">{tip}</p>
 </div>
 ))}
 </div>

 {guide.faq.length > 0 && (
 <div className="border-t border-[#C8A661]/15 pt-4">
 <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">Frequently Asked</p>
 <div className="space-y-4">
 {guide.faq.map((f, i) => (
 <div key={i} className="bg-muted/30 rounded-lg p-3">
 <p className="text-xs font-bold mb-1.5 text-foreground">{f.q}</p>
 <p className="text-xs text-muted-foreground leading-relaxed">{f.a}</p>
 </div>
 ))}
 </div>
 </div>
 )}
 </CardContent>
 </Card>
 )}

 {/* Products Grid */}
 {isLoading ? (
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
 {[...Array(8)].map((_, i) => <SkeletonCard key={i} />)}
 </div>
 ) : displayProducts.length > 0 ? (
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
 {displayProducts.map((product) => (
 <ProductCard key={product.asin} product={product} />
 ))}
 </div>
 ) : (
 <Card className="overflow-hidden">
 {CATEGORY_IMAGES[selectedCategory!] && (
 <div className="relative h-32 w-full overflow-hidden">
 <img src={CATEGORY_IMAGES[selectedCategory!]} alt={selectedCatData.label} className="w-full h-full object-cover" />
 <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-black/20" />
 <p className="absolute bottom-3 left-4 text-white font-bold">{selectedCatData.label}</p>
 </div>
 )}
 <div className="p-8 text-center">
 <p className="text-lg font-semibold mb-2">Browse this category on Amazon</p>
 <p className="text-muted-foreground mb-5 text-sm max-w-sm mx-auto">
 Find the right {selectedCatData.label.toLowerCase()} for your store from Amazon's full catalog.
 </p>
 <a
 href={getAmazonSearchUrl(`laundromat ${selectedCatData.label}`)}
 target="_blank"
 rel="sponsored nofollow noopener noreferrer"
 >
 <button className="group relative inline-flex items-center gap-3 px-7 py-3 rounded-xl font-bold text-sm overflow-hidden shadow-lg shadow-[#C8A661]/20 hover:scale-105 transition-all duration-200">
 <span className="absolute inset-0 bg-gradient-to-r from-[#C8A661] to-[#D4B87A]" />
 <ShoppingCart className="w-4 h-4 text-[#1a2332] relative z-10" />
 <span className="text-[#1a2332] relative z-10">Shop {selectedCatData.label} on Amazon</span>
 <ExternalLink className="w-3.5 h-3.5 text-[#1a2332] relative z-10 opacity-70" />
 </button>
 </a>
 </div>
 </Card>
 )}

 {/* Bottom Amazon CTA */}
 {displayProducts.length > 0 && (
 <div className="mt-8 text-center">
 <a
 href={getAmazonSearchUrl(`laundromat ${selectedCatData.label}`)}
 target="_blank"
 rel="sponsored nofollow noopener noreferrer"
 >
 <Button variant="outline" className="border-[#C8A661]/30 text-[#C8A661] hover:bg-[#C8A661]/10" data-testid={`button-more-${selectedCategory}`}>
 <ExternalLink className="w-4 h-4 mr-2" />
 View more {selectedCatData.label} on Amazon
 </Button>
 </a>
 </div>
 )}
 </>
 )}
 </div>
 )}
 </div>

 <style>{`
 @keyframes shimmer {
 0% { background-position: 200% center; }
 100% { background-position: -200% center; }
 }
 `}</style>
 </>
 );
}
