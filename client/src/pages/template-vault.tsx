import { useState, useMemo } from "react";
import heroVaultBg from '@assets/Untitled_design_1773343241936.png';
import { Link } from "wouter";
import { SEO } from "@/components/SEO";
import { useAuth } from "@/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FileText, Download, Lock, Crown, Building2, Zap,
  CheckCircle, AlertTriangle, ClipboardList, FileSignature,
  Calculator, TrendingUp, Shield, Star, ArrowRight,
  Briefcase, Home, Wrench, Users, BookOpen, Search,
  DollarSign, Target, BarChart3, Sparkles, Package,
  ChevronRight, BarChart2, PieChart, Megaphone, Truck, Lightbulb,
  Flame, ArrowUpDown
} from "lucide-react";

interface TemplateProduct {
  id: string;
  title: string;
  description: string;
  longDescription: string;
  category: "buyer" | "operator" | "vendor";
  tier: "free" | "pro" | "business" | "enterprise";
  price: number;
  icon: typeof FileText;
  features: string[];
  includes: string[];
  downloadCount: number;
  route: string;
  popular?: boolean;
  isNew?: boolean;
  pages?: number;
  format?: string;
}

const GOLD = "#C8A661";
const GOLD_DIM = "#a8864a";
const GREEN = "#22C55E";
const NAVY = "#09152B";

const templates: TemplateProduct[] = [
  {
    id: "business-plan",
    title: "AI Business Plan Generator",
    description: "Complete SBA-ready laundromat business plan with CLEANBI market data and 5-year financial projections.",
    longDescription: "Used by hundreds of buyers to secure SBA 7(a) financing. Generates a comprehensive 30+ page document tailored to your specific location, machine count, and financial profile. Accepted by major SBA lenders.",
    category: "buyer",
    tier: "business",
    price: 99,
    icon: Briefcase,
    features: ["AI-generated, location-specific content", "SBA 7(a) ready format", "5-year financial model included", "CLEANBI market analysis embedded"],
    includes: ["Executive Summary", "Market Analysis", "5-Year P&L Projections", "Operations Plan", "Competitive Analysis", "Marketing Strategy", "SBA Loan Package Cover"],
    downloadCount: 2847,
    route: "/vault/business-plan",
    popular: true,
    pages: 30,
    format: "AI Generated + PDF",
  },
  {
    id: "lease-checklist",
    title: "Lease Red Flag Checklist",
    description: "50+ trap alerts from 50 years of laundromat lease negotiation experience. Avoid deal-killing clauses.",
    longDescription: "The most comprehensive laundromat lease checklist available. Every clause that has cost operators tens of thousands of dollars, documented and explained. Negotiation scripts included for each alert.",
    category: "buyer",
    tier: "pro",
    price: 49,
    icon: AlertTriangle,
    features: ["50+ specific trap alerts with severity ratings", "Negotiation scripts for every clause", "Critical / High / Medium severity tiers", "Organized by lease category"],
    includes: ["Rent & CAM Clause Analysis", "Assignment & Transfer Rights", "Exclusivity Provisions", "Utility Access Clauses", "Improvement Ownership", "Renewal & Option Terms", "Personal Guarantee Limits"],
    downloadCount: 4521,
    route: "/vault/lease-checklist",
    popular: true,
    isNew: true,
    pages: 28,
    format: "Interactive Checklist + PDF",
  },
  {
    id: "pro-forma",
    title: "5-Year Investment Pro Forma",
    description: "Institutional-grade laundromat financial model: revenue projections, debt service, IRR, sensitivity analysis.",
    longDescription: "The same financial model structure used by professional laundromat investors and business brokers. Delivered as a print-ready PDF workbook with all formulas, charts, and lender-ready outputs filled in for you.",
    category: "buyer",
    tier: "pro",
    price: 79,
    icon: BarChart2,
    features: ["5-year monthly cash flow model", "Cap rate, GRM & IRR calculations", "Debt service & SBA amortization table", "Sensitivity analysis (2×2 matrix)"],
    includes: ["Revenue Build (machines × turns × price)", "Operating Expense Detail", "Debt Service Schedule", "Net Operating Income Waterfall", "IRR & Payback Period", "Lender Summary Tab"],
    downloadCount: 1892,
    route: "/vault/business-plan",
    isNew: true,
    pages: 22,
    format: "PDF",
  },
  {
    id: "utility-forensics",
    title: "Utility Bill Forensics Tracker",
    description: "Verify seller revenue claims by cross-referencing utility bills with stated wash counts. Catch manipulation before you close.",
    longDescription: "The single most common form of revenue misrepresentation in laundromat sales is utility bill discrepancies. This worksheet walks you through implied-revenue math from water and gas consumption and shows you how to flag anomalies.",
    category: "buyer",
    tier: "pro",
    price: 49,
    icon: Search,
    features: ["Water usage → wash count calculator", "Gas consumption → cycle count verification", "Month-by-month anomaly flagging", "Industry benchmark comparisons built in"],
    includes: ["12-Month Utility Import Template", "Revenue Implied by Water/Gas", "Anomaly Detection Formulas", "Industry Usage Benchmarks (by machine type)", "Red Flag Summary Report", "Due Diligence Memo Template"],
    downloadCount: 1247,
    route: "/vault/lease-checklist",
    isNew: true,
    pages: 14,
    format: "PDF",
  },
  {
    id: "due-diligence",
    title: "Due Diligence Document Verifier",
    description: "AI-powered analysis of seller documents — P&L statements, tax returns, utility bills, and equipment records.",
    longDescription: "Upload seller documents and get an automated red flag report. Catches discrepancies that manual review misses. Trusted by buyers completing $500K–$3M+ transactions.",
    category: "buyer",
    tier: "enterprise",
    price: 199,
    icon: Shield,
    features: ["AI document cross-analysis", "P&L vs. tax return verification", "Utility bill revenue cross-check", "Automated red flag report"],
    includes: ["Financial Statement Review", "Utility Bill Verification", "Equipment Age Analysis", "Revenue Consistency Check", "Red Flag Summary Report", "Lender-Ready Executive Summary"],
    downloadCount: 892,
    route: "/vault/due-diligence",
    pages: 20,
    format: "AI Analysis + PDF Report",
  },
  {
    id: "loi-template",
    title: "Letter of Intent Template",
    description: "Attorney-reviewed LOI with contingency clauses, deal structure options, and price negotiation guidance.",
    longDescription: "A professional LOI that protects your interests from day one. Written by attorneys familiar with laundromat transactions. Includes 5 contingency clause options and a negotiation guide.",
    category: "buyer",
    tier: "pro",
    price: 29,
    icon: FileSignature,
    features: ["Attorney-reviewed language", "5 contingency clause options", "Price & terms negotiation guide", "Multiple deal structure formats"],
    includes: ["Standard LOI Template", "Contingency Clause Library (5 options)", "Due Diligence Period Terms", "Price & Payment Structure", "Buyer Protection Clauses", "Print-ready PDF"],
    downloadCount: 1823,
    route: "/vault/loi-template",
    pages: 8,
    format: "PDF",
  },
  {
    id: "equipment-age-audit",
    title: "Equipment Age & CapEx Planner",
    description: "Assess every machine's age, condition, and remaining life. Build a 5-year replacement cost forecast before you buy.",
    longDescription: "Surprise equipment failures are the #1 profit killer for new laundromat owners. This tool turns equipment age data into a clear 5-year capital expenditure budget so you know exactly what you're buying.",
    category: "buyer",
    tier: "pro",
    price: 39,
    icon: Wrench,
    features: ["Per-machine age & condition tracking", "Brand-specific life expectancy tables", "5-year replacement cost projection", "CapEx budget summary for lenders"],
    includes: ["Machine Registry (washer/dryer/ancillary)", "Age vs. Expected Life Calculator", "Replacement Cost Database (2026 pricing)", "Annual CapEx Reserve Recommendation", "Negotiation Credit Request Template"],
    downloadCount: 743,
    route: "/vault/lease-checklist",
    isNew: true,
    pages: 16,
    format: "PDF",
  },
  {
    id: "operations-checklist",
    title: "Operations Checklist Bundle",
    description: "Daily, weekly, and monthly operations checklists with KPI tracking and staff accountability systems.",
    longDescription: "Everything you need to run a tight, professional operation. Designed for both attended and unattended locations. Used by multi-store operators managing 5+ locations.",
    category: "operator",
    tier: "pro",
    price: 39,
    icon: ClipboardList,
    features: ["Daily/weekly/monthly task checklists", "KPI tracking with auto-formulas", "Staff assignment & accountability system", "Photo documentation log"],
    includes: ["Daily Opening & Closing Checklist", "Weekly Maintenance Log", "Monthly Performance Review", "Machine Tracking Log", "Staff Accountability Form", "Print-Ready PDF Workbook"],
    downloadCount: 3156,
    route: "/vault/operations-checklist",
    pages: 22,
    format: "PDF",
  },
  {
    id: "wdf-pricing-calculator",
    title: "WDF Pricing & Revenue Optimizer",
    description: "Calculate optimal wash-dry-fold pricing for your market, model route revenue, and project annual WDF income.",
    longDescription: "WDF is the fastest-growing laundromat revenue stream. This tool calculates the right per-pound price for your specific market (factoring in local competition, demographics, and labor costs) and projects annual income by route size.",
    category: "operator",
    tier: "pro",
    price: 39,
    icon: Calculator,
    features: ["Market-based per-pound price calculator", "Labor cost breakeven analysis", "Route volume & revenue projector", "Annual WDF income model"],
    includes: ["Market Price Benchmarks (by metro tier)", "Per-Pound Pricing Worksheet", "Labor Cost Calculator", "Route Revenue Projection Model", "WDF Profit Margin Summary", "Pricing Strategy Guide PDF"],
    downloadCount: 987,
    route: "/vault/operations-checklist",
    isNew: true,
    pages: 18,
    format: "PDF",
  },
  {
    id: "marketing-launch-pack",
    title: "Grand Opening Marketing Kit",
    description: "6 professionally designed marketing templates, 90-day launch calendar, and Google My Business setup guide.",
    longDescription: "Most laundromats launch with zero marketing plan and wonder why foot traffic is slow. This kit gives you everything you need for a professional grand opening and the first 90 days of customer acquisition.",
    category: "operator",
    tier: "pro",
    price: 49,
    icon: Megaphone,
    features: ["6 customizable marketing templates", "90-day post-launch activity calendar", "Google My Business optimization guide", "Review generation system included"],
    includes: ["Grand Opening Flyer (print-ready)", "Social Media Post Pack (30 posts)", "Google My Business Setup Checklist", "Neighborhood Door Hanger Template", "90-Day Marketing Calendar", "Customer Review Request Card"],
    downloadCount: 612,
    route: "/vault/operations-checklist",
    isNew: true,
    pages: 35,
    format: "PDF",
  },
  {
    id: "employee-handbook",
    title: "Employee Handbook Template",
    description: "Complete employee manual covering policies, procedures, cash handling, safety, and training.",
    longDescription: "A professional, HR-compliant employee handbook tailored specifically to the laundromat industry. Reduces liability, sets clear expectations, and professionalizes your operation from day one.",
    category: "operator",
    tier: "business",
    price: 49,
    icon: Users,
    features: ["HR-compliant policies & procedures", "Cash handling & POS procedures", "Safety & emergency response protocols", "Training completion checklists"],
    includes: ["Hiring & Onboarding Procedures", "Dress Code & Conduct Policy", "Cash Handling Protocol", "Safety Procedures Manual", "Emergency Response Guide", "Performance Review Template"],
    downloadCount: 1567,
    route: "/vault/employee-handbook",
    pages: 35,
    format: "PDF",
  },
  {
    id: "maintenance-log",
    title: "Equipment Maintenance Log",
    description: "Track machine maintenance, repairs, service history, and warranty status with full cost analysis.",
    longDescription: "Prevent expensive breakdowns with systematic maintenance tracking. Know exactly what each machine has cost you and when it's due for service. A must-have for any owner with 10+ machines.",
    category: "operator",
    tier: "pro",
    price: 29,
    icon: Wrench,
    features: ["Per-machine tracking with serial numbers", "Complete service history log", "Cost-per-repair analysis over time", "Warranty expiration date alerts"],
    includes: ["Machine Registry (all equipment types)", "Repair & PM Log", "Preventive Maintenance Schedule", "Vendor Contact Directory", "Annual Cost Analysis Sheet", "Print-Ready PDF Workbook"],
    downloadCount: 2341,
    route: "/vault/maintenance-log",
    pages: 18,
    format: "PDF",
  },
  {
    id: "listing-package",
    title: "Seller Listing Package",
    description: "Everything needed to professionally list your laundromat — valuation worksheet, buyer qualification, and marketing materials.",
    longDescription: "Get top dollar for your laundromat. This package walks you through preparing, pricing, and marketing your business for sale so you attract qualified buyers fast.",
    category: "vendor",
    tier: "business",
    price: 79,
    icon: Home,
    features: ["4-method valuation worksheet", "Buyer qualification checklist", "Professional marketing one-pager template", "Deal room document list"],
    includes: ["Seller's Disclosure Checklist", "Valuation Worksheet (4 methods)", "Marketing One-Pager Template", "Buyer Qualification Form", "Document Room Checklist", "Closing Timeline Template"],
    downloadCount: 654,
    route: "/vault/listing-package",
    pages: 25,
    format: "PDF",
  },
  {
    id: "broker-disclosure",
    title: "Broker Disclosure & Commission Agreement",
    description: "State-compliant broker disclosure template covering commission, dual agency, representation, and fiduciary duties.",
    longDescription: "Protect your license and your clients with a professionally drafted broker disclosure form. Written for the laundromat business brokerage context specifically.",
    category: "vendor",
    tier: "pro",
    price: 19,
    icon: FileText,
    features: ["State compliance checklist included", "Dual agency & representation provisions", "Commission disclosure structure", "Print-ready PDF you can sign and store"],
    includes: ["Agency Disclosure Form", "Commission Agreement", "Conflict of Interest Clause", "Client Signature Section", "License Information Fields"],
    downloadCount: 876,
    route: "/vault/broker-disclosure",
    pages: 6,
    format: "PDF",
  },
];

const CATEGORY_CONFIG = {
  buyer: { label: "Buyers & Investors", icon: Target, desc: "Due diligence, acquisition, and financing tools" },
  operator: { label: "Owners & Operators", icon: Wrench, desc: "Day-to-day operations, revenue growth, and management" },
  vendor: { label: "Sellers & Brokers", icon: Briefcase, desc: "Listing, selling, and brokering laundromats" },
};

const TOP_2_DOWNLOADED_IDS = [...templates]
  .sort((a, b) => b.downloadCount - a.downloadCount)
  .slice(0, 2)
  .map(t => t.id);

function TemplateCard({ template, isPro }: { template: TemplateProduct; isPro: boolean }) {
  const isBuyer = template.category === "buyer";
  const isOperator = template.category === "operator";
  const accentColor = isBuyer ? GOLD : isOperator ? GREEN : GOLD_DIM;
  const isMostDownloaded = TOP_2_DOWNLOADED_IDS.includes(template.id);
  const previewItems = template.includes.slice(0, 4);

  return (
    <Link href={template.route}>
      <div
        className="group relative bg-[#0d1b35] border border-white/10 rounded-lg overflow-hidden hover-elevate cursor-pointer h-full flex flex-col transition-all"
        data-testid={`card-template-${template.id}`}
      >
        {isMostDownloaded && (
          <div className="absolute top-3 left-3 z-10">
            <span className="flex items-center gap-1 bg-gradient-to-r from-orange-500 to-red-500 text-white text-xs font-bold px-2 py-0.5 rounded" data-testid={`badge-most-downloaded-${template.id}`}>
              <Flame className="w-3 h-3" />
              MOST DOWNLOADED
            </span>
          </div>
        )}
        {template.popular && (
          <div className="absolute top-3 right-3 z-10">
            <span className="flex items-center gap-1 bg-[#C8A661] text-[#09152B] text-xs font-bold px-2 py-0.5 rounded">
              <Star className="w-3 h-3" />
              BESTSELLER
            </span>
          </div>
        )}
        {template.isNew && !template.popular && (
          <div className="absolute top-3 right-3 z-10">
            <span className="bg-[#22C55E] text-white text-xs font-bold px-2 py-0.5 rounded">NEW</span>
          </div>
        )}

        <div className="h-1 w-full" style={{ backgroundColor: accentColor }} />

        <div className="p-6 flex flex-col flex-1">
          <div className="flex items-start justify-between mb-4 gap-2 flex-wrap">
            <div className="p-3 rounded-lg" style={{ backgroundColor: accentColor + "22" }}>
              <template.icon className="w-6 h-6" style={{ color: accentColor }} />
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-white">${template.price}</div>
              <div className="text-xs text-white/50">one-time</div>
            </div>
          </div>

          <h3 className="text-white font-bold text-lg mb-2 leading-tight">{template.title}</h3>
          <p className="text-white/60 text-sm mb-4 leading-relaxed">{template.description}</p>

          <div className="relative mb-4 rounded-md border border-white/10 bg-[#091020] p-3" data-testid={`preview-${template.id}`}>
            <div className="text-xs uppercase tracking-wider text-white/30 font-semibold mb-2">What's Inside</div>
            <ul className={`space-y-1.5 ${!isPro ? "select-none" : ""}`} style={!isPro ? { filter: "blur(3px)" } : undefined}>
              {previewItems.map((item, i) => (
                <li key={i} className="flex items-center gap-2 text-xs text-white/60">
                  <ChevronRight className="w-3 h-3 flex-shrink-0" style={{ color: accentColor }} />
                  {item}
                </li>
              ))}
              {template.includes.length > 4 && (
                <li className="text-xs text-white/40 pl-5">+{template.includes.length - 4} more items</li>
              )}
            </ul>
            {!isPro && (
              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-md bg-[#091020]/60 backdrop-blur-[1px]" data-testid={`overlay-upgrade-${template.id}`}>
                <Lock className="w-4 h-4 text-[#C8A661] mb-1" />
                <span className="text-xs font-semibold text-[#C8A661]">Upgrade to Access</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 mb-4 text-xs text-white/40">
            {template.pages && (
              <span className="flex items-center gap-1">
                <FileText className="w-3 h-3" />
                {template.pages} pages
              </span>
            )}
            {template.format && (
              <span className="flex items-center gap-1">
                <Package className="w-3 h-3" />
                {template.format}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Download className="w-3 h-3" />
              {template.downloadCount.toLocaleString()} sold
            </span>
          </div>

          <ul className="space-y-1.5 mb-5 flex-1">
            {template.features.map((f, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-white/70">
                <CheckCircle className="w-3.5 h-3.5 flex-shrink-0" style={{ color: accentColor }} />
                {f}
              </li>
            ))}
          </ul>

          <div
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-md font-semibold text-sm"
            style={{ backgroundColor: accentColor, color: accentColor === GREEN ? "#09152B" : "#09152B" }}
          >
            View & Download
            <ChevronRight className="w-4 h-4" />
          </div>
        </div>
      </div>
    </Link>
  );
}

type SortOption = "popular" | "newest" | "category";

export default function TemplateVault() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("popular");

  const isPro = !!(user && (user as any).isPro);

  const filtered = useMemo(() => {
    let result = templates.filter(t => {
      const matchSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchCat = selectedCategory === "all" || t.category === selectedCategory;
      return matchSearch && matchCat;
    });

    if (sortBy === "popular") {
      result = [...result].sort((a, b) => b.downloadCount - a.downloadCount);
    } else if (sortBy === "newest") {
      result = [...result].sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0));
    }
    return result;
  }, [searchQuery, selectedCategory, sortBy]);

  const byCategory = (cat: string) => filtered.filter(t => t.category === cat);
  const totalValue = templates.reduce((a, t) => a + t.price, 0);
  const totalDownloads = templates.reduce((a, t) => a + t.downloadCount, 0);

  return (
    <>
      <SEO
        title="Laundromat Business Templates & Due Diligence Tools"
        description="Professional templates: AI business plan, lease red flag checklist, 5-year pro forma, utility tracker, and LOI generator. Included with Pro or buy individually."
        canonicalUrl="/template-vault"
        ogType="website"
        keywords={["laundromat business plan template", "laundromat due diligence checklist", "laundromat lease checklist", "laundromat LOI template", "SBA laundromat business plan", "laundromat acquisition templates", "laundromat pro forma", "utility bill forensics laundromat"]}
        breadcrumbs={[{ name: "Home", url: "/" }, { name: "Template Vault", url: "/template-vault" }]}
        faqs={[
          { question: "Are these templates one-time purchases?", answer: "Yes — all templates are one-time purchases with lifetime access. No subscription required for individual templates." },
          { question: "Is the AI Business Plan Generator SBA-ready?", answer: "Yes. The AI-generated business plan follows the SBA 7(a) loan application format, including 5-year financial projections, market analysis, and use-of-funds breakdown." },
          { question: "What's included in the Lease Red Flag Checklist?", answer: "50+ specific trap alerts organized by category (rent, utilities, exclusivity, assignment, improvements, etc.) with negotiation scripts and critical/high/medium severity ratings." },
          { question: "Who created these templates?", answer: "All templates are created by Nick Kremers (third-generation laundromat professional, founder of WashBizHub) in collaboration with industry attorneys, SBA lenders, and operators." },
          { question: "What format do I receive the templates in?", answer: "Every template downloads as a polished, print-ready PDF you can fill in by hand or in any PDF editor. AI-generated content (business plan, due diligence report) is also delivered as a downloadable PDF. We do not ship .docx or .xlsx files." },
        ]}
      />

      <div className="min-h-screen" style={{ background: "linear-gradient(180deg, #09152B 0%, #0f1f3d 100%)" }}>

        {/* HERO */}
        <div className="relative border-b border-white/10 overflow-hidden">
          <div className="absolute inset-0 bg-cover bg-center bg-no-repeat" style={{ backgroundImage: `url(${heroVaultBg})` }} />
          <div className="absolute inset-0" style={{ background: "linear-gradient(135deg, rgba(9,21,43,0.97) 0%, rgba(9,21,43,0.90) 50%, rgba(9,21,43,0.75) 100%)" }} />
          <div className="container mx-auto px-4 py-16 relative z-10">
            <div className="max-w-4xl mx-auto text-center">
              <div className="inline-flex items-center gap-2 bg-[#C8A661]/10 border border-[#C8A661]/30 text-[#C8A661] text-sm font-medium px-4 py-1.5 rounded-full mb-6">
                <BookOpen className="w-4 h-4" />
                Professional Templates — One-Time Purchase, Lifetime Access
              </div>
              <h1 className="text-3xl sm:text-5xl font-black text-white mb-4 leading-tight" data-testid="text-vault-title">
                The WashBizHub <span style={{ color: "#C8A661" }}>Template Vault</span>
              </h1>
              <p className="text-xl text-white/70 mb-3 max-w-2xl mx-auto">
                Professional-grade documents for every stage of the laundromat business lifecycle — built by operators, attorneys, and 40+ years of industry expertise.
              </p>
              <p className="text-sm text-white/50 mb-8">
                Created by <span className="text-[#C8A661] font-semibold">Nick Kremers</span>, third-generation laundromat professional & founder of WashBizHub, in collaboration with SBA lenders and transaction attorneys.
              </p>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-2xl mx-auto mb-8">
                {[
                  { label: "Templates", value: `${templates.length}` },
                  { label: "Total Downloads", value: `${Math.round(totalDownloads / 1000)}K+` },
                  { label: "Avg Rating", value: "4.9 ★" },
                  { label: "Industry Verified", value: "100%" },
                ].map(s => (
                  <div key={s.label} className="bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-center">
                    <div className="text-xl font-black text-white">{s.value}</div>
                    <div className="text-xs text-white/50 mt-0.5">{s.label}</div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-5 text-sm text-white/50">
                <span className="flex items-center gap-1.5"><Shield className="w-4 h-4 text-[#C8A661]" /> Attorney-Reviewed</span>
                <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-[#C8A661]" /> SBA-Compliant</span>
                <span className="flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-[#C8A661]" /> AI-Enhanced</span>
                <span className="flex items-center gap-1.5"><Download className="w-4 h-4 text-[#C8A661]" /> Instant Access</span>
                <span className="flex items-center gap-1.5"><Shield className="w-4 h-4 text-[#C8A661]" /> 30-Day Guarantee</span>
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-10">

          {/* Search + Filter + Sort */}
          <div className="flex flex-col md:flex-row gap-3 mb-10">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
              <Input
                placeholder="Search templates..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-white/40 focus:border-[#C8A661]/50"
                data-testid="input-search-templates"
              />
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              {[
                { key: "all", label: "All Templates" },
                ...Object.entries(CATEGORY_CONFIG).map(([key, val]) => ({ key, label: val.label })),
              ].map(opt => (
                <Button
                  key={opt.key}
                  size="sm"
                  onClick={() => setSelectedCategory(opt.key)}
                  className={selectedCategory === opt.key
                    ? "bg-[#C8A661] text-[#09152B] font-bold"
                    : "bg-white/5 text-white/70 border border-white/20"}
                  data-testid={`button-filter-${opt.key}`}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
              <SelectTrigger className="w-[180px] bg-white/5 border-white/20 text-white" data-testid="select-sort">
                <ArrowUpDown className="w-3.5 h-3.5 mr-2 text-white/40" />
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="popular" data-testid="sort-popular">Most Popular</SelectItem>
                <SelectItem value="newest" data-testid="sort-newest">Newest</SelectItem>
                <SelectItem value="category" data-testid="sort-category">Category</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {sortBy === "category" ? (
            (selectedCategory === "all" ? ["buyer", "operator", "vendor"] : [selectedCategory]).map(cat => {
              const catTemplates = byCategory(cat);
              if (catTemplates.length === 0) return null;
              const config = CATEGORY_CONFIG[cat as keyof typeof CATEGORY_CONFIG];
              const Icon = config.icon;
              return (
                <div key={cat} className="mb-16">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2.5 rounded-lg bg-[#C8A661]/10 border border-[#C8A661]/20">
                      <Icon className="w-5 h-5 text-[#C8A661]" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-white">{config.label}</h2>
                      <p className="text-sm text-white/50">{config.desc}</p>
                    </div>
                  </div>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {catTemplates.map(t => <TemplateCard key={t.id} template={t} isPro={isPro} />)}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="mb-16">
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filtered.map(t => <TemplateCard key={t.id} template={t} isPro={isPro} />)}
              </div>
            </div>
          )}

          {/* Bundle CTA */}
          <div className="mt-4 rounded-xl border border-[#C8A661]/30 overflow-hidden">
            <div className="p-8 md:p-12" style={{ background: "linear-gradient(135deg, #0d1b35 0%, #0a1628 100%)" }}>
              <div className="flex flex-col md:flex-row items-center justify-between gap-8">
                <div>
                  <div className="text-[#C8A661] text-sm font-semibold mb-2 uppercase tracking-wider">Complete Bundle — Best Value</div>
                  <h3 className="text-3xl font-black text-white mb-3">Get All {templates.length} Templates</h3>
                  <p className="text-white/60 mb-4 max-w-xl">
                    Access the complete Template Vault — every buyer, operator, and seller document — for one flat price.
                    Includes lifetime access and all future templates added to the vault.
                  </p>
                  <div className="flex flex-wrap items-center gap-5 text-sm text-white/50">
                    <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-[#C8A661]" /> All {templates.length} templates</span>
                    <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-[#C8A661]" /> Future templates included</span>
                    <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-[#C8A661]" /> Instant PDF download</span>
                    <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-[#C8A661]" /> 30-day money-back guarantee</span>
                  </div>
                </div>
                <div className="text-center flex-shrink-0">
                  <div className="text-white/40 text-sm line-through mb-1">Sold separately: ${totalValue}</div>
                  <div className="text-3xl sm:text-5xl font-black text-[#C8A661] mb-1">$297</div>
                  <div className="text-white/50 text-sm mb-4">one-time — lifetime access</div>
                  <Link href="/pricing">
                    <Button size="lg" className="bg-[#C8A661] text-[#09152B] font-bold px-8" data-testid="button-bundle-cta">
                      Get Full Access
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Guarantee row */}
          <div className="mt-8 text-center text-white/40 text-sm flex flex-wrap items-center justify-center gap-6">
            <span className="flex items-center gap-1.5"><Shield className="w-4 h-4" /> 30-Day Money-Back Guarantee</span>
            <span className="flex items-center gap-1.5"><Download className="w-4 h-4" /> Instant Download After Purchase</span>
            <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4" /> Print-Ready PDF, Mobile-Friendly</span>
            <span className="flex items-center gap-1.5"><Lock className="w-4 h-4" /> Secure Checkout via Stripe</span>
          </div>
        </div>
      </div>
    </>
  );
}
