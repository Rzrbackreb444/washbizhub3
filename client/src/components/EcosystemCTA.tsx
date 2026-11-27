import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics";
import { NextCTA } from "@/components/NextCTA";
import {
  MapPin, Search, Wrench, DollarSign, Package, Briefcase,
  Users, TrendingUp, Building2, Zap, ArrowRight, ShieldCheck,
  BookOpen, Compass, BarChart3, Store
} from "lucide-react";

const navy = "#09152B";
const gold = "#C8A661";
const teal = "#2BB5B2";

const AADVANTAGE_LINK = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

type EcosystemItem = {
  icon: typeof MapPin;
  title: string;
  desc: string;
  href: string;
  external?: boolean;
  badge?: string;
  badgeColor?: string;
};

const ALL_ITEMS: Record<string, EcosystemItem> = {
  cleanbi: {
    icon: Search,
    title: "Score Any Location",
    desc: "17-factor CLEANBI grade — free, instant, any US address",
    href: "/cleanbi-explorer",
  },
  cleanbiMap: {
    icon: MapPin,
    title: "Laundromat Locator",
    desc: "35,000+ US laundromats mapped — score any address on demand",
    href: "/cleanbi-map",
  },
  marketplace: {
    icon: Store,
    title: "Laundromats for Sale",
    desc: "Browse active listings with financials, photos, and CLEANBI grades",
    href: "/laundromat-listings",
  },
  sell: {
    icon: TrendingUp,
    title: "Sell Your Laundromat",
    desc: "List free — reach qualified buyers nationwide",
    href: "/list-your-laundromat",
  },
  equipment: {
    icon: Zap,
    title: "Get Equipment Quotes",
    desc: "One form, 60 seconds — vendors reach out to you",
    href: AADVANTAGE_LINK,
    external: true,
    badge: "Partner",
    badgeColor: gold,
  },
  equipmentMarketplace: {
    icon: Package,
    title: "Equipment Exchange",
    desc: "Buy and sell used commercial laundry equipment peer-to-peer",
    href: "/equipment-marketplace",
  },
  funding: {
    icon: DollarSign,
    title: "Funding & Financing",
    desc: "SBA loans, equipment financing, working capital — matched instantly",
    href: AADVANTAGE_LINK,
    external: true,
  },
  serviceGuy: {
    icon: Wrench,
    title: "Service Guy AI",
    desc: "Diagnose any machine issue — 45+ guided flows, 81 machine models",
    href: "/service-guy-ai",
  },
  jobs: {
    icon: Briefcase,
    title: "Jobs Board",
    desc: "Find or post laundromat jobs — techs, attendants, managers, drivers",
    href: "/jobs",
  },
  community: {
    icon: Users,
    title: "Community Hub",
    desc: "Jobs, showcases, equipment exchange — industry professionals",
    href: "/community",
  },
  myLaundromat: {
    icon: BarChart3,
    title: "My Laundromat",
    desc: "Owner dashboard — live valuation, financials, equipment, competitors",
    href: "/my-laundromat",
  },
  brokers: {
    icon: ShieldCheck,
    title: "Broker Directory",
    desc: "Verified laundromat brokers with active inventory and track records",
    href: "/brokers",
  },
  academy: {
    icon: BookOpen,
    title: "The Doctrine Academy",
    desc: "12-chapter laundromat business course with certification",
    href: "/doctrine",
  },
  calculators: {
    icon: Compass,
    title: "Calculator Suite",
    desc: "80+ industry calculators — ROI, valuation, break-even, and more",
    href: "/calculators",
  },
  analyzeListing: {
    icon: Search,
    title: "Analyze Any Listing",
    desc: "Enter details, upload a flyer, or paste a URL — get instant AI scoring",
    href: "/analyze-listing",
  },
  listEquipment: {
    icon: Package,
    title: "List Equipment Free",
    desc: "Sell your used washers, dryers, and parts to the community",
    href: "/list-equipment",
  },
};

const CONTEXT_ITEMS: Record<string, string[]> = {
  listing: ["cleanbi", "cleanbiMap", "analyzeListing", "equipment", "funding", "serviceGuy"],
  equipment: ["marketplace", "cleanbi", "funding", "serviceGuy", "jobs", "sell"],
  "equipment-detail": ["equipment", "funding", "marketplace", "serviceGuy", "listEquipment", "cleanbi"],
  jobs: ["serviceGuy", "equipmentMarketplace", "marketplace", "cleanbi", "community", "academy"],
  service: ["equipment", "equipmentMarketplace", "jobs", "myLaundromat", "marketplace", "calculators"],
  cleanbi: ["marketplace", "cleanbiMap", "analyzeListing", "equipment", "funding", "sell"],
  sell: ["cleanbi", "calculators", "brokers", "equipment", "marketplace", "academy"],
  marketplace: ["cleanbi", "analyzeListing", "equipment", "sell", "serviceGuy", "community"],
  community: ["jobs", "serviceGuy", "marketplace", "equipmentMarketplace", "cleanbi", "academy"],
  brokers: ["marketplace", "sell", "cleanbi", "funding", "equipment", "calculators"],
  academy: ["cleanbi", "marketplace", "serviceGuy", "equipment", "calculators", "community"],
  myLaundromat: ["serviceGuy", "equipment", "cleanbi", "marketplace", "calculators", "sell"],
  showcase: ["community", "jobs", "equipmentMarketplace", "marketplace", "cleanbi", "academy"],
  vendors: ["equipment", "marketplace", "serviceGuy", "cleanbi", "community", "funding"],
  home: ["cleanbi", "cleanbiMap", "marketplace", "analyzeListing", "equipment", "serviceGuy", "academy"],
  calculator: ["cleanbi", "marketplace", "analyzeListing", "equipment", "funding", "serviceGuy"],
};

interface EcosystemCTAProps {
  context: keyof typeof CONTEXT_ITEMS;
  title?: string;
  subtitle?: string;
  maxItems?: number;
  darkBg?: boolean;
  /**
   * Render the single funnel CTA (from /api/me/next-cta) as a banner ABOVE
   * the discovery grid. Enable this on free-tool result pages so the
   * dominant ask is the next funnel step. Buffet-style discovery still
   * appears below, but secondary. See `shared/next-cta.ts`.
   */
  showNextCta?: boolean;
}

export function EcosystemCTA({
  context,
  title = "More Tools for Your Laundromat Business",
  subtitle = "Everything you need — location intelligence, equipment, funding, diagnostics, and more — all in one platform.",
  maxItems = 6,
  darkBg = true,
  showNextCta = false,
}: EcosystemCTAProps) {
  const itemKeys = CONTEXT_ITEMS[context] || CONTEXT_ITEMS.marketplace;
  const items = itemKeys.slice(0, maxItems).map((k) => ALL_ITEMS[k]).filter(Boolean);

  if (items.length === 0) return null;

  return (
    <section
      className="py-12 md:py-16"
      style={darkBg ? { background: "linear-gradient(180deg, rgba(9,21,43,0.95) 0%, rgba(7,16,32,1) 100%)" } : undefined}
      data-testid={`section-ecosystem-${context}`}
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        {showNextCta && (
          <div className="mb-8">
            <NextCTA variant="banner" />
          </div>
        )}
        <div className="text-center mb-8">
          <p className="text-xs font-bold tracking-widest uppercase mb-2" style={{ color: teal }}>
            The WashBizHub Ecosystem
          </p>
          <h2 className={`text-2xl sm:text-3xl font-bold mb-2 ${darkBg ? "text-white" : "text-[#0A1628]"}`}>
            {title}
          </h2>
          <p className={`text-sm max-w-2xl mx-auto ${darkBg ? "text-white/40" : "text-[#0A1628]/50"}`}>
            {subtitle}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((item) => {
            const inner = (
              <div
                className="flex items-start gap-4 px-4 py-4 rounded-xl transition-all hover-elevate cursor-pointer"
                style={{
                  background: darkBg ? "rgba(255,255,255,0.04)" : "rgba(9,21,43,0.03)",
                  border: darkBg ? "1px solid rgba(255,255,255,0.06)" : "1px solid rgba(9,21,43,0.08)",
                }}
                data-testid={`ecosystem-link-${item.href.replace(/\//g, "-").replace(/^-/, "")}`}
              >
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                  style={{
                    background: `${gold}15`,
                    border: `1px solid ${gold}25`,
                  }}
                >
                  <item.icon className="w-4.5 h-4.5" style={{ color: gold }} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className={`text-sm font-semibold ${darkBg ? "text-white" : "text-[#0A1628]"}`}>
                      {item.title}
                    </p>
                    {item.badge && (
                      <span
                        className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                        style={{
                          background: `${item.badgeColor || gold}20`,
                          color: item.badgeColor || gold,
                          border: `1px solid ${item.badgeColor || gold}40`,
                        }}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p className={`text-xs mt-0.5 leading-relaxed ${darkBg ? "text-white/40" : "text-[#0A1628]/50"}`}>
                    {item.desc}
                  </p>
                </div>
                <ArrowRight className={`w-3.5 h-3.5 shrink-0 mt-1 ${darkBg ? "text-white/20" : "text-[#0A1628]/20"}`} />
              </div>
            );

            const handleClick = () => {
              trackEvent("ecosystem_cta_click", context, item.title);
            };

            if (item.external) {
              return (
                <a key={item.title} href={item.href} target="_blank" rel="noopener noreferrer" onClick={handleClick}>
                  {inner}
                </a>
              );
            }
            return (
              <Link key={item.title} href={item.href} onClick={handleClick}>
                {inner}
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
