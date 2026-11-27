import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  MapPin, Calculator, Wrench, DollarSign, TrendingUp, Building2,
  ArrowRight, ShoppingCart, FileText, BarChart2
} from "lucide-react";

interface ToolCTA {
  title: string;
  description: string;
  href: string;
  icon: React.ReactNode;
  badge?: string;
  external?: boolean;
}

const TOOL_CTAS: Record<string, ToolCTA[]> = {
  buying: [
    { title: "Score This Location with CLEANBI", description: "Enter any address and get an instant 17-factor grade — free.", href: "/cleanbi-explorer", icon: <MapPin className="w-5 h-5" />, badge: "Free" },
    { title: "Calculate Your ROI", description: "Model expected returns before you put down a deposit.", href: "/calculators?tab=roi", icon: <Calculator className="w-5 h-5" /> },
    { title: "Browse Laundromats for Sale", description: "Active listings with CLEANBI scores and financials.", href: "/laundromats-for-sale", icon: <ShoppingCart className="w-5 h-5" /> },
  ],
  equipment: [
    { title: "Compare Equipment Brands", description: "Dexter vs Speed Queen vs Continental — specs, pricing, and reliability.", href: "/laundromat-equipment-comparison", icon: <BarChart2 className="w-5 h-5" /> },
    { title: "Get a Factory-Direct Quote", description: "AAdvantage carries Dexter, Continental Girbau, Maytag, and more.", href: "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry", icon: <Building2 className="w-5 h-5" />, badge: "Partner", external: true },
    { title: "Retool ROI Calculator", description: "See if upgrading your equipment will pay for itself.", href: "/retool-calculator", icon: <Calculator className="w-5 h-5" /> },
  ],
  funding: [
    { title: "Find Your Best Funding Option", description: "SBA, equipment, startup, and working capital — matched to your profile.", href: "/funding-wizard", icon: <DollarSign className="w-5 h-5" /> },
    { title: "SBA Loan Calculator", description: "Model monthly payments, total interest, and qualification odds.", href: "/calculators?tab=sba", icon: <Calculator className="w-5 h-5" /> },
    { title: "Valuation Calculator", description: "Know what any laundromat is worth using 4 proven methods.", href: "/calculators?tab=valuation", icon: <TrendingUp className="w-5 h-5" /> },
  ],
  operations: [
    { title: "Service Guy AI Diagnostics", description: "Paste any error code or describe a symptom — get step-by-step fixes.", href: "/service-guy-ai", icon: <Wrench className="w-5 h-5" />, badge: "AI" },
    { title: "My Laundromat Dashboard", description: "Track revenue, equipment health, and business score in real time.", href: "/my-laundromat", icon: <Building2 className="w-5 h-5" /> },
    { title: "Laundromat Industry Report 2026", description: "Benchmarks, trends, and data to guide your decisions.", href: "/laundromat-industry-report-2026", icon: <FileText className="w-5 h-5" /> },
  ],
  selling: [
    { title: "What's Your Laundromat Worth?", description: "Free 4-method valuation: income, asset, market comp, and SDE.", href: "/calculators?tab=valuation", icon: <TrendingUp className="w-5 h-5" />, badge: "Free" },
    { title: "List Your Laundromat Free", description: "No commission, no listing fees. Reach 80,000+ qualified buyers.", href: "/list-your-laundromat", icon: <ShoppingCart className="w-5 h-5" /> },
    { title: "CLEANBI Score Your Location", description: "Show buyers your location grade to increase sale price.", href: "/cleanbi-explorer", icon: <MapPin className="w-5 h-5" /> },
  ],
  startup: [
    { title: "Startup Cost Calculator", description: "Full budget breakdown by store size, from 1,000 to 10,000 sq ft.", href: "/laundromat-startup-cost-calculator", icon: <Calculator className="w-5 h-5" /> },
    { title: "CLEANBI Location Score", description: "Don't sign a lease without scoring the location first.", href: "/cleanbi-explorer", icon: <MapPin className="w-5 h-5" />, badge: "Free" },
    { title: "Find Startup Funding", description: "Equipment financing, SBA loans, and startup capital options.", href: "/funding-wizard", icon: <DollarSign className="w-5 h-5" /> },
  ],
};

function detectCategory(category: string, tags: string[], slug: string): string {
  const all = `${category} ${tags.join(" ")} ${slug}`.toLowerCase();
  if (all.match(/sell|exit|valuation|broker|listing.*sale/)) return "selling";
  if (all.match(/equipment|washer|dryer|speed.queen|dexter|continental|machine|repair|tech/)) return "equipment";
  if (all.match(/financ|fund|loan|sba|invest|capital|lend/)) return "funding";
  if (all.match(/operat|manage|revenue|profit|roi|attend|employ|staff|hire|clean|fold/)) return "operations";
  if (all.match(/start|new|beginner|open|build|launch|first/)) return "startup";
  return "buying";
}

interface BlogToolCTAProps {
  category?: string;
  tags?: string[];
  slug?: string;
  className?: string;
}

export function BlogToolCTA({ category = "", tags = [], slug = "", className = "" }: BlogToolCTAProps) {
  const detected = detectCategory(category, tags, slug);
  const ctas = TOOL_CTAS[detected] || TOOL_CTAS.buying;

  return (
    <div className={`bg-gradient-to-br from-[#0A1628] to-[#0d1f3c] border border-[#C8A661]/20 rounded-xl p-5 ${className}`} data-testid="section-blog-tool-cta">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-1 h-5 rounded-full bg-[#C8A661]" />
        <h3 className="text-base font-bold text-white">Tools Mentioned in This Article</h3>
      </div>
      <div className="flex flex-col gap-3">
        {ctas.map((cta) => {
          const inner = (
            <div className="flex items-start gap-3 p-3 rounded-lg bg-white/[0.03] border border-white/5 hover-elevate cursor-pointer group">
              <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-[#C8A661]/10 flex items-center justify-center text-[#C8A661]">
                {cta.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-white">{cta.title}</span>
                  {cta.badge && (
                    <Badge variant="outline" className="text-xs py-0 px-1.5 border-[#C8A661]/30 text-[#C8A661] no-default-hover-elevate no-default-active-elevate">
                      {cta.badge}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-white/40 mt-0.5 line-clamp-1">{cta.description}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-white/20 group-hover:text-[#C8A661] flex-shrink-0 mt-1 transition-colors" />
            </div>
          );
          return cta.external ? (
            <a key={cta.href} href={cta.href} target="_blank" rel="noopener noreferrer">{inner}</a>
          ) : (
            <Link key={cta.href} href={cta.href}>{inner}</Link>
          );
        })}
      </div>
    </div>
  );
}
