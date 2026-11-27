import { Link } from "wouter";
import { ArrowRight, Calculator, MapPin, Wrench, TrendingUp, BookOpen, DollarSign, BarChart2, FileText, ShoppingCart } from "lucide-react";

export interface InternalLink {
  title: string;
  description?: string;
  href: string;
  category: "tool" | "blog" | "report" | "marketplace" | "calculator" | "community";
}

const ICON_MAP: Record<InternalLink["category"], React.ReactNode> = {
  tool: <MapPin className="w-4 h-4" />,
  blog: <BookOpen className="w-4 h-4" />,
  report: <BarChart2 className="w-4 h-4" />,
  marketplace: <ShoppingCart className="w-4 h-4" />,
  calculator: <Calculator className="w-4 h-4" />,
  community: <Wrench className="w-4 h-4" />,
};

const COLOR_MAP: Record<InternalLink["category"], string> = {
  tool: "bg-blue-900/20 border-blue-700/20 text-blue-400",
  blog: "bg-emerald-900/20 border-emerald-700/20 text-emerald-400",
  report: "bg-purple-900/20 border-purple-700/20 text-purple-400",
  marketplace: "bg-orange-900/20 border-orange-700/20 text-orange-400",
  calculator: "bg-teal/10 border-teal/20 text-teal",
  community: "bg-indigo-900/20 border-indigo-700/20 text-indigo-400",
};

export const DEFAULT_LINK_CLUSTERS: Record<string, InternalLink[]> = {
  acquisition: [
    { title: "Laundromat Locator", description: "Find & score every US laundromat on one interactive map", href: "/cleanbi-map", category: "tool" },
    { title: "CLEANBI Explorer", description: "Score any laundromat location in seconds", href: "/cleanbi-explorer", category: "tool" },
    { title: "Startup Cost Calculator", description: "Full budget breakdown by store size", href: "/laundromat-startup-cost-calculator", category: "calculator" },
    { title: "Acquisition System", description: "Full due diligence + AI business plan", href: "/acquisition", category: "report" },
    { title: "Laundromats For Sale", description: "Browse active listings nationwide", href: "/laundromats-for-sale", category: "marketplace" },
    { title: "Funding Wizard", description: "Find SBA loans and financing options", href: "/funding-wizard", category: "tool" },
  ],
  operations: [
    { title: "ROI Calculator", description: "Project returns before you invest", href: "/calculators?tab=roi", category: "calculator" },
    { title: "Service Guy AI", description: "Diagnose equipment issues instantly", href: "/service-guy-ai", category: "tool" },
    { title: "My Laundromat Dashboard", description: "Track your store's performance", href: "/my-laundromat", category: "tool" },
    { title: "Jobs Board", description: "Hire technicians and attendants", href: "/jobs", category: "community" },
    { title: "Revenue Calculator", description: "Model your income potential", href: "/calculators?tab=revenue", category: "calculator" },
    { title: "Industry Report 2026", description: "Market data and benchmarks", href: "/laundromat-industry-report-2026", category: "report" },
  ],
  equipment: [
    { title: "Equipment Comparison 2026", description: "Dexter vs Speed Queen vs Continental — side by side", href: "/laundromat-equipment-comparison", category: "report" },
    { title: "Service Guy AI", description: "Error codes + AI diagnostics", href: "/service-guy-ai", category: "tool" },
    { title: "AAdvantage Equipment", description: "Factory-direct Dexter, Continental Girbau, Maytag & more", href: "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry", category: "marketplace" },
    { title: "Dexter Brand Guide", description: "Full model lineup, specs & DexterLive", href: "/equipment/dexter", category: "report" },
    { title: "Continental Girbau Guide", description: "European-engineered extraction leaders", href: "/equipment/continental-girbau", category: "report" },
    { title: "Maytag Commercial Guide", description: "Trusted brand, competitive pricing", href: "/equipment/maytag-commercial", category: "report" },
    { title: "Speed Queen Brand Guide", description: "Models, specs & reliability data", href: "/equipment/speed-queen", category: "report" },
    { title: "Dexter vs Speed Queen", description: "Head-to-head brand comparison", href: "/equipment/compare/dexter-vs-speed-queen", category: "report" },
    { title: "Equipment Cost Calculator", description: "Budget your build-out", href: "/calculators?tab=equipment", category: "calculator" },
    { title: "Retool ROI Calculator", description: "Model your equipment upgrade returns", href: "/retool-calculator", category: "calculator" },
  ],
  financing: [
    { title: "Funding Wizard", description: "Match with lenders in minutes", href: "/funding-wizard", category: "tool" },
    { title: "SBA Loan Calculator", description: "Model your loan payments", href: "/calculators?tab=sba", category: "calculator" },
    { title: "Valuation Calculator", description: "Know what the business is worth", href: "/calculators?tab=valuation", category: "calculator" },
    { title: "Break-Even Calculator", description: "Find your break-even point", href: "/calculators?tab=breakeven", category: "calculator" },
    { title: "Acquisition System", description: "Full deal package with financials", href: "/acquisition", category: "report" },
    { title: "All 80+ Calculators", description: "Every financial tool you need", href: "/calculators", category: "calculator" },
  ],
  statistics: [
    { title: "Industry Report 2026", description: "Full national market analysis", href: "/laundromat-industry-report-2026", category: "report" },
    { title: "Laundromat Locator", description: "Explore laundromat density by market area", href: "/cleanbi-map", category: "tool" },
    { title: "CLEANBI Explorer", description: "Location intelligence powered by data", href: "/cleanbi-explorer", category: "tool" },
    { title: "All State Statistics", description: "Market data for all 50 states", href: "/laundromat-statistics", category: "report" },
    { title: "Salary Data 2026", description: "What attendants earn by state", href: "/laundromat-attendant-salary", category: "report" },
    { title: "ROI Calculator", description: "Calculate returns with real data", href: "/calculators?tab=roi", category: "calculator" },
    { title: "Valuation Calculator", description: "Price a laundromat accurately", href: "/calculators?tab=valuation", category: "calculator" },
  ],
};

interface Props {
  links: InternalLink[];
  title?: string;
  className?: string;
  columns?: 2 | 3;
}

export function InternalLinkCluster({ links, title = "Related Tools & Resources", className = "", columns = 3 }: Props) {
  if (!links || links.length === 0) return null;

  return (
    <section className={`${className}`} data-testid="section-internal-links">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="w-4 h-4 text-teal" />
        <h3 className="text-base font-bold text-white">{title}</h3>
      </div>

      <div className={`grid gap-3 ${columns === 2 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"}`}>
        {links.map((link, i) => {
          const isExternal = link.href.startsWith("http");
          const colorClass = COLOR_MAP[link.category];
          const icon = ICON_MAP[link.category];

          const content = (
            <div
              className="flex items-start gap-3 p-4 bg-white/[0.02] border border-white/5 rounded-xl hover-elevate group transition-all"
              data-testid={`link-internal-${i}`}
            >
              <div className={`w-8 h-8 rounded-lg border flex items-center justify-center flex-shrink-0 ${colorClass}`}>
                {icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1">
                  <span className="text-white font-semibold text-sm group-hover:text-teal transition-colors">
                    {link.title}
                  </span>
                  {isExternal && <ArrowRight className="w-3 h-3 text-white/30 rotate-[-45deg]" />}
                </div>
                {link.description && (
                  <p className="text-white/40 text-xs mt-0.5 leading-snug">{link.description}</p>
                )}
              </div>
              <ArrowRight className="w-4 h-4 text-white/20 group-hover:text-teal transition-colors flex-shrink-0 self-center" />
            </div>
          );

          return isExternal ? (
            <a key={i} href={link.href} target="_blank" rel="noopener noreferrer">
              {content}
            </a>
          ) : (
            <Link key={i} href={link.href}>
              {content}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export default InternalLinkCluster;
