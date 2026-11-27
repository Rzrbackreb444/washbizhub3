import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  LayoutDashboard, Brain, Store, Building2, Wrench, Calculator, Banknote, GraduationCap,
  MapPin, FileSearch, Target, BarChart3, Map, Layers, Compass, Search,
  Heart, Scale, Tag, Users, ShoppingCart, Monitor,
  CreditCard, Wifi, Calendar, Zap, Camera, Package,
  TrendingUp, DollarSign, Clock, RefreshCw, GitBranch, Receipt,
  PenTool, Palette, ClipboardCheck, FileText, BookOpen, MessageCircle,
  FolderOpen, Newspaper, MessageSquare, Briefcase, Award,
  ChevronRight, Crown, Activity, ArrowUpRight, Sparkles, CheckCircle2,
  ScanLine, Megaphone, Shield, Truck, Star, Eye, Hammer, Gauge, AlertTriangle,
  type LucideIcon
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { SEO } from "@/components/SEO";
import { NextCTA } from "@/components/NextCTA";
import { useAuth } from "@/hooks/useAuth";
import { useSubscription } from "@/hooks/useSubscription";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent,
  SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  SidebarProvider, SidebarTrigger, SidebarSeparator
} from "@/components/ui/sidebar";

interface ToolItem {
  title: string;
  desc: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
}

interface ToolCategory {
  title: string;
  items: ToolItem[];
}

interface SectionData {
  title: string;
  desc: string;
  icon: LucideIcon;
  categories: ToolCategory[];
}

interface DealShape {
  id: number;
  address: string;
  name?: string | null;
  kind?: string | null;
  stage: string;
  status: string;
  cleanbiScore?: number | null;
  consultationVerdict?: unknown;
  consultedAt?: string | null;
}

const KIND_META: Record<string, { label: string; icon: LucideIcon }> = {
  acquisition: { label: "Acquisition", icon: ShoppingCart },
  "new-build": { label: "New Build", icon: Hammer },
  retool: { label: "Retool", icon: RefreshCw },
  lease: { label: "Lease", icon: FileText },
  operate: { label: "Operate", icon: Store },
};

const STAGE_LABEL: Record<string, string> = {
  scored: "Scored", simulated: "Simulated", memo: "Memo", sba: "SBA Pack",
  consulted: "Consulted", closing: "Closing", owned: "Owned", passed: "Passed",
};

const NAV_ITEMS = [
  { id: "overview", title: "Overview", icon: LayoutDashboard },
  { id: "intelligence", title: "Intelligence", icon: Brain },
  { id: "marketplace", title: "Marketplace", icon: Store },
  { id: "business", title: "My Business", icon: Building2 },
  { id: "service", title: "Service & Maintenance", icon: Wrench },
  { id: "calculators", title: "Calculators & Planning", icon: Calculator },
  { id: "funding", title: "Funding", icon: Banknote },
  { id: "learn", title: "Learn & Community", icon: GraduationCap },
] as const;

const QUICK_LAUNCH: ToolItem[] = [
  { title: "CLEANBI Explorer", desc: "Grade any location", href: "/cleanbi-explorer", icon: MapPin },
  { title: "Browse Listings", desc: "Laundromats for sale", href: "/listings", icon: Store },
  { title: "My Laundromat", desc: "Owner dashboard", href: "/my-laundromat", icon: Building2 },
  { title: "Service Guy AI", desc: "Machine diagnostics", href: "/service-guy-ai", icon: Wrench },
  { title: "All Calculators", desc: "20+ financial tools", href: "/calculators", icon: Calculator },
  { title: "Funding Hub", desc: "Financing options", href: "/funding", icon: Banknote },
  { title: "Equipment Vault", desc: "Appraise any machine", href: "/machine-scanner", icon: Camera },
  { title: "Doctrine Academy", desc: "12-chapter course", href: "/doctrine", icon: BookOpen },
  { title: "Template Vault", desc: "24 pro templates", href: "/template-vault", icon: FolderOpen },
  { title: "Ask WashBizHub", desc: "Instant AI advisor", href: "/consult", icon: MessageCircle },
];

const SECTIONS: Record<string, SectionData> = {
  intelligence: {
    title: "Market Intelligence",
    desc: "Location analysis, competitor tracking, and market research tools to make smarter investment decisions.",
    icon: Brain,
    categories: [
      { title: "Location Analysis", items: [
        { title: "CLEANBI Explorer", desc: "17-factor location grading with demographics, competition, and revenue projections", href: "/cleanbi-explorer", icon: MapPin, badge: "Flagship" },
        { title: "Analyze Any Listing", desc: "Paste any listing URL for instant AI-powered deal analysis", href: "/analyze-listing", icon: FileSearch },
        { title: "Hood Report", desc: "Live laundromat market pulse for any US ZIP — free, with weekly digest", href: "/hood", icon: Target, badge: "Free" },
        { title: "Market Reports", desc: "Industry data, regional trends, and CLEANBI market intelligence", href: "/cleanbi-reports", icon: BarChart3 },
      ]},
      { title: "Growth & Research", items: [
        { title: "Expansion Planner", desc: "Find and evaluate your next location with AI-powered site selection", href: "/expansion-planner", icon: Map, badge: "Pro" },
        { title: "Bulk Analysis", desc: "Analyze multiple locations simultaneously for portfolio decisions", href: "/bulk-analysis", icon: Layers, badge: "Pro" },
        { title: "Smart Location Scout", desc: "AI scans entire markets to surface the best opportunities", href: "/smart-location-scout", icon: Compass, badge: "Pro" },
        { title: "Market Gap Finder", desc: "Identify underserved areas with unmet laundromat demand", href: "/market-gap-finder", icon: Search, badge: "Pro" },
      ]},
      { title: "Saved & Compare", items: [
        { title: "Saved Listings", desc: "Your watchlist of saved laundromat listings and analyses", href: "/saved-listings", icon: Heart },
        { title: "Compare Listings", desc: "Side-by-side comparison of 2-3 listings with scoring", href: "/compare-listings", icon: Scale },
      ]},
    ],
  },
  marketplace: {
    title: "Marketplace",
    desc: "Buy, sell, and browse laundromats, equipment, and industry services.",
    icon: Store,
    categories: [
      { title: "Laundromat Listings", items: [
        { title: "Browse Listings", desc: "Search laundromats for sale nationwide with filters", href: "/listings", icon: Store },
        { title: "Saved Listings", desc: "Your watchlist of favorited listings", href: "/saved-listings", icon: Heart },
        { title: "Compare Listings", desc: "Side-by-side comparison with CLEANBI scores", href: "/compare-listings", icon: Scale },
        { title: "Analyze Any Listing", desc: "AI analysis of any listing URL", href: "/analyze-listing", icon: FileSearch },
      ]},
      { title: "Sell", items: [
        { title: "Sell Your Laundromat", desc: "List your business for sale — flat fee, no commission", href: "/list-your-laundromat", icon: Tag },
        { title: "Broker Directory", desc: "Find verified laundromat brokers near you", href: "/brokers", icon: Users },
      ]},
      { title: "Equipment & More", items: [
        { title: "Equipment Hub", desc: "Dexter, Continental Girbau, and authorized distributors", href: "/equipment", icon: Shield },
        { title: "Size Wizard", desc: "Design your equipment mix based on store size and goals", href: "/equipment-wizard", icon: Sparkles },
        { title: "Equipment Marketplace", desc: "Buy and sell used commercial laundry equipment", href: "/equipment-marketplace", icon: ShoppingCart },
        { title: "Digital Showroom", desc: "Browse new equipment with integrated financing", href: "/digital-showroom", icon: Monitor },
        { title: "Classifieds", desc: "Parts, supplies, and services marketplace", href: "/classifieds", icon: Megaphone },
      ]},
    ],
  },
  business: {
    title: "My Business",
    desc: "Manage your laundromat operations, finances, and equipment from one place.",
    icon: Building2,
    categories: [
      { title: "Operations", items: [
        { title: "My Laundromat", desc: "Financials, valuation, health score, and equipment portfolio", href: "/my-laundromat", icon: Building2, badge: "Flagship" },
        { title: "POS Command Center", desc: "Process WDF orders, manage staff, and track revenue", href: "/my-laundromat?tab=operate", icon: CreditCard, badge: "Pro" },
        { title: "Operator Dashboard", desc: "Daily operations overview with KPI tracking", href: "/my-laundromat", icon: Gauge },
      ]},
      { title: "Monitoring", items: [
        { title: "IoT Dashboard", desc: "Live machine telemetry, status, and dynamic pricing", href: "/iot-dashboard", icon: Wifi, badge: "Business" },
        { title: "Utility Bill Auditor", desc: "Track and benchmark utility costs per load", href: "/utility-bill-auditor", icon: Zap },
      ]},
      { title: "Logistics", items: [
        { title: "Route Optimization", desc: "Optimize pickup and delivery routes for WDF service", href: "/route-optimization", icon: Truck, badge: "Pro" },
        { title: "Booking Management", desc: "Schedule machine bookings and appointments", href: "/booking-management", icon: Calendar },
      ]},
    ],
  },
  service: {
    title: "Service & Maintenance",
    desc: "Diagnose issues, track repairs, order parts, and keep your machines running.",
    icon: Wrench,
    categories: [
      { title: "Diagnostics", items: [
        { title: "Service Guy AI", desc: "AI diagnostics with 81 verified machine models across 15 brands", href: "/service-guy-ai", icon: Wrench, badge: "Flagship" },
        { title: "Equipment Vault", desc: "Appraise any machine — verified pricing, valuations & negotiation", href: "/machine-scanner", icon: Camera, badge: "Pro" },
        { title: "Error Code Scanner", desc: "Look up any error code with step-by-step repair guides", href: "/error-scanner", icon: ScanLine },
        { title: "Fault Classifier", desc: "AI-powered fault classification and severity assessment", href: "/fault-classifier", icon: Activity },
      ]},
      { title: "Parts & Service", items: [
        { title: "Parts Store", desc: "Order OEM parts with Amazon Prime integration", href: "/parts", icon: Package },
        { title: "Service Tech Academy", desc: "Training courses for maintenance technicians", href: "/service-tech-academy", icon: GraduationCap },
      ]},
    ],
  },
  calculators: {
    title: "Calculators & Planning",
    desc: "Over 20 specialized calculators and planning tools for every stage of laundromat ownership.",
    icon: Calculator,
    categories: [
      { title: "Acquisition", items: [
        { title: "ROI Calculator", desc: "Project returns, cash-on-cash, and 5-year profit forecasts", href: "/roi-calculator", icon: TrendingUp },
        { title: "Valuation Calculator", desc: "4-method business appraisal (Revenue, SDE, Cap Rate, Asset)", href: "/valuation-calculator", icon: DollarSign },
        { title: "Break-Even Calculator", desc: "Exact loads needed to cover all fixed and variable costs", href: "/break-even-calculator", icon: Scale },
        { title: "Potential Value Calculator", desc: "Current value vs. pro-forma potential — avoid overpaying", href: "/potential-value-calculator", icon: Star },
      ]},
      { title: "Operations", items: [
        { title: "TPD Calculator", desc: "Turns Per Day with Monte Carlo revenue simulation", href: "/tpd-calculator", icon: Clock },
        { title: "Utility Calculator", desc: "Benchmark utility costs and track UPG targets", href: "/utility-calculator", icon: Zap },
        { title: "Labor Calculator", desc: "Compare staffing costs to industry benchmarks", href: "/labor-calculator", icon: Users },
        { title: "Staffing Planner", desc: "Recommended schedules based on volume and peaks", href: "/staffing-level-calculator", icon: Calendar },
        { title: "Downtime Cost Calculator", desc: "Revenue loss from broken machines — daily and monthly", href: "/downtime-cost-calculator", icon: AlertTriangle },
      ]},
      { title: "Financial", items: [
        { title: "Loan Calculator", desc: "Monthly payments and amortization for SBA and equipment loans", href: "/loan-calculator", icon: Banknote },
        { title: "Startup Cost Estimator", desc: "Full budget for new builds including permits and working capital", href: "/startup-cost-estimator", icon: FileText },
        { title: "What-If Analysis", desc: "10-variable modeling engine for revenue and valuation impact", href: "/what-if-analysis", icon: GitBranch },
        { title: "Financing Scenario Mixer", desc: "Model different financing structures side by side", href: "/financing-scenario-mixer", icon: Receipt },
      ]},
      { title: "WDF Suite", items: [
        { title: "WDF Pricing Optimizer", desc: "Optimal wash-dry-fold pricing by tier (Economy to Rush)", href: "/wdf-pricing-optimizer", icon: Receipt },
        { title: "WDF Efficiency Calculator", desc: "Processing speed and profitability per pound", href: "/wdf-efficiency-calculator", icon: Gauge },
        { title: "WDF Margin Master", desc: "Deep margin analysis for wash-dry-fold operations", href: "/wdf-margin-master", icon: TrendingUp },
        { title: "Route Profit Optimizer", desc: "Per-stop profitability for pickup and delivery routes", href: "/route-profit-optimizer", icon: Truck },
      ]},
      { title: "Planning Tools", items: [
        { title: "Laundromat Planner", desc: "5-step wizard: location, equipment, costs, projections, plan", href: "/laundromat-planner", icon: PenTool },
        { title: "Retool Calculator", desc: "Payback period for equipment upgrades with financing", href: "/retool-calculator", icon: RefreshCw },
        { title: "Design Studio", desc: "2D floor plan editor with real property data integration", href: "/design-studio", icon: Palette },
        { title: "Website Builder", desc: "Drag-and-drop website builder for your laundromat", href: "/website-builder", icon: Monitor },
        { title: "Ad Builder", desc: "Create professional ads with templates and export", href: "/ad-builder", icon: Megaphone },
      ]},
    ],
  },
  funding: {
    title: "Funding",
    desc: "Find the right financing for equipment, acquisitions, startups, real estate, and working capital.",
    icon: Banknote,
    categories: [
      { title: "Get Started", items: [
        { title: "SBA Readiness Quiz", desc: "5-question assessment — find out if you qualify for SBA financing", href: "/sba-readiness", icon: ClipboardCheck },
        { title: "Funding Matcher", desc: "Match with lenders based on your specific needs and profile", href: "/funding-matcher", icon: Target },
        { title: "Funding Wizard", desc: "Step-by-step guided process to find your best option", href: "/funding-wizard", icon: Sparkles },
      ]},
      { title: "Funding Types", items: [
        { title: "SBA Loans", desc: "Government-backed loans with competitive rates and long terms", href: "/sba-loans", icon: Shield },
        { title: "Equipment Financing", desc: "Finance new or used equipment with the equipment as collateral", href: "/equipment-financing", icon: Wrench },
        { title: "Startup Funding", desc: "Capital for new laundromat builds and conversions", href: "/startup-funding", icon: Sparkles },
        { title: "Working Capital", desc: "Short-term funding for operations and growth initiatives", href: "/working-capital-financing", icon: DollarSign },
        { title: "Real Estate Financing", desc: "Commercial property loans for buying your building", href: "/real-estate-financing", icon: Building2 },
      ]},
      { title: "Resources", items: [
        { title: "Business Plan Generator", desc: "AI-powered SBA-ready business plan with projections", href: "/business-plan-generator", icon: FileText, badge: "Premium" },
        { title: "Loan Calculator", desc: "Estimate monthly payments for any loan scenario", href: "/loan-calculator", icon: Calculator },
      ]},
    ],
  },
  learn: {
    title: "Learn & Community",
    desc: "Master the laundromat business through courses, WashBizHub Pro Consulting, templates, and community.",
    icon: GraduationCap,
    categories: [
      { title: "Education", items: [
        { title: "Doctrine Academy", desc: "12-chapter masterclass on the laundromat business", href: "/doctrine", icon: BookOpen, badge: "Flagship" },
        { title: "Courses Hub", desc: "Industry training from expert instructors", href: "/courses", icon: GraduationCap },
        { title: "Ask WashBizHub", desc: "Instant AI advisor — valuation, ops, SBA, equipment", href: "/consult", icon: MessageCircle, badge: "Pro" },
        { title: "Service Tech Academy", desc: "Hands-on maintenance and repair training", href: "/service-tech-academy", icon: Hammer },
      ]},
      { title: "Resources", items: [
        { title: "Template Vault", desc: "24 professional templates — checklists, contracts, calculators", href: "/template-vault", icon: FolderOpen },
        { title: "Blog", desc: "850+ articles on laundromat investing, operations, and growth", href: "/blog", icon: Newspaper },
      ]},
      { title: "Community", items: [
        { title: "Forum", desc: "Discussion board for owners, buyers, and industry pros", href: "/forum", icon: MessageSquare },
        { title: "Jobs Board", desc: "Post and find laundromat industry jobs", href: "/jobs", icon: Briefcase },
        { title: "Store Showcase", desc: "Show off your laundromat and get inspired by others", href: "/showcase", icon: Award },
        { title: "Messages", desc: "Direct messaging with other WashBizHub members", href: "/messages", icon: MessageSquare },
        { title: "Success Stories", desc: "Real wins from the WashBizHub community", href: "/success-stories", icon: Star },
      ]},
    ],
  },
};

function ToolCard({ tool }: { tool: ToolItem }) {
  const badgeColors: Record<string, string> = {
    Flagship: "bg-[#C8A661]/15 text-[#C8A661] border-[#C8A661]/30",
    Pro: "bg-blue-500/10 text-blue-400 border-blue-500/30",
    Business: "bg-purple-500/10 text-purple-400 border-purple-500/30",
    Premium: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  };

  return (
    <Link href={tool.href}>
      <Card
        className="group hover-elevate cursor-pointer h-full border-border/50"
        data-testid={`card-tool-${tool.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
      >
        <CardContent className="p-4 flex items-start gap-3">
          <div className="p-2 rounded-lg bg-[#C8A661]/10 shrink-0 group-hover:bg-[#C8A661]/20 transition-colors">
            <tool.icon className="h-5 w-5 text-[#C8A661]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-sm text-foreground">{tool.title}</h3>
              {tool.badge && (
                <Badge variant="outline" className={`text-xs px-1.5 py-0 h-4 ${badgeColors[tool.badge] || ""}`}>
                  {tool.badge}
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{tool.desc}</p>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground/30 shrink-0 mt-0.5 group-hover:text-muted-foreground/60 transition-colors" />
        </CardContent>
      </Card>
    </Link>
  );
}

function SectionView({ data }: { data: SectionData }) {
  return (
    <div className="space-y-8 max-w-6xl">
      <div className="flex items-center gap-4">
        <div className="p-3 rounded-xl bg-[#C8A661]/10">
          <data.icon className="h-7 w-7 text-[#C8A661]" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">{data.title}</h1>
          <p className="text-sm text-muted-foreground mt-0.5 max-w-2xl">{data.desc}</p>
        </div>
      </div>

      {data.categories.map((cat) => (
        <div key={cat.title}>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">{cat.title}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {cat.items.map((tool) => (
              <ToolCard key={tool.href} tool={tool} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function StatCard({ title, value, sub, icon: Icon, loading }: {
  title: string;
  value: string;
  sub: string;
  icon: LucideIcon;
  loading?: boolean;
}) {
  if (loading) {
    return (
      <Card>
        <CardContent className="p-4">
          <Skeleton className="h-4 w-20 mb-2" />
          <Skeleton className="h-7 w-12 mb-1" />
          <Skeleton className="h-3 w-16" />
        </CardContent>
      </Card>
    );
  }
  return (
    <Card data-testid={`stat-${title.toLowerCase().replace(/\s+/g, "-")}`}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{title}</span>
          <Icon className="h-4 w-4 text-[#C8A661]" />
        </div>
        <p className="text-2xl font-bold text-foreground">{value}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
      </CardContent>
    </Card>
  );
}

function OverviewSection() {
  const { user } = useAuth();
  const { tier } = useSubscription();

  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ["/api/user-dashboard/overview"],
    enabled: !!user,
  });

  const { data: deals } = useQuery<DealShape[]>({
    queryKey: ["/api/deals"],
    enabled: !!user,
    retry: false,
  });

  const activeProjects = (deals || []).filter((d) => d.status === "active");

  const stats = dashboardData?.stats || { savedSearches: 0, favorites: 0, listingsViewed: 0, connections: 0 };
  const recentActivity = dashboardData?.recentActivity || [];
  const userName = user?.firstName || user?.username || "User";
  const initials = userName.slice(0, 2).toUpperCase();

  const tierLabels: Record<string, string> = {
    free: "Free",
    starter: "Starter",
    pro: "Pro",
    business: "Business",
    enterprise: "Enterprise",
  };

  const tierColors: Record<string, string> = {
    free: "bg-slate-500/10 text-slate-400 border-slate-500/30",
    starter: "bg-blue-500/10 text-blue-400 border-blue-500/30",
    pro: "bg-[#C8A661]/15 text-[#C8A661] border-[#C8A661]/30",
    business: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
    enterprise: "bg-purple-500/10 text-purple-400 border-purple-500/30",
  };

  function formatTimeAgo(date: Date): string {
    const diffMs = Date.now() - date.getTime();
    const mins = Math.floor(diffMs / 60000);
    const hrs = Math.floor(diffMs / 3600000);
    const days = Math.floor(diffMs / 86400000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    if (hrs < 24) return `${hrs}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  }

  const eventLabels: Record<string, string> = {
    saved_search: "Saved a search",
    favorite_listing: "Saved to favorites",
    follow: "Followed a user",
    listing_created: "Created a listing",
    cleanbi_analysis: "Ran CLEANBI analysis",
    forum_post: "Posted in forum",
    forum_reply: "Replied in forum",
  };

  return (
    <div className="space-y-8 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="h-14 w-14 border-2 border-[#C8A661]/20">
            <AvatarImage src={user?.profileImageUrl} />
            <AvatarFallback className="bg-[#0A1628] text-[#C8A661] text-lg font-bold">{initials}</AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Welcome back, {userName}</h1>
            <p className="text-sm text-muted-foreground">Your laundromat intelligence headquarters</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="outline" className={tierColors[tier || "free"] || tierColors.free}>
            <Crown className="h-3 w-3 mr-1" />
            {tierLabels[tier || "free"] || "Free"}
          </Badge>
          {(tier === "free" || !tier) && (
            <Link href="/pricing">
              <Button size="sm" style={{ backgroundColor: "#C8A661", color: "#0A1628" }} data-testid="button-upgrade">
                <ArrowUpRight className="h-3.5 w-3.5 mr-1" />
                Upgrade
              </Button>
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {([
          { label: "Score a property", sub: "17-factor location analysis", href: "/cleanbi-explorer", icon: MapPin },
          { label: "Stress-test a deal", sub: "Physics-based Simulator", href: "/simulator", icon: GitBranch },
          { label: "Fix a machine", sub: "AI diagnostics, any model", href: "/service-guy-ai", icon: Wrench },
        ] as const).map((goal) => (
          <Link key={goal.href} href={goal.href}>
            <Card className="hover-elevate cursor-pointer h-full" style={{ borderColor: "rgba(200,166,97,0.12)", background: "rgba(200,166,97,0.04)" }} data-testid={`card-goal-${goal.href.replace("/", "")}`}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="h-9 w-9 rounded-md bg-[#C8A661]/15 flex items-center justify-center shrink-0">
                  <goal.icon className="h-4 w-4 text-[#C8A661]" />
                </div>
                <div>
                  <p className="font-semibold text-sm text-foreground">{goal.label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{goal.sub}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div>
        <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Your Projects</h2>
          <Link href="/cleanbi-explorer">
            <Button size="sm" variant="outline" data-testid="button-new-project">
              <ArrowUpRight className="h-3.5 w-3.5 mr-1" /> Start a project
            </Button>
          </Link>
        </div>
        {activeProjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeProjects.slice(0, 6).map((d) => {
              const meta = KIND_META[d.kind || "acquisition"] || KIND_META.acquisition;
              const KindIcon = meta.icon;
              const hasVerdict = !!d.consultationVerdict || !!d.consultedAt;
              return (
                <Link key={d.id} href={`/deals/${d.id}`}>
                  <Card className="group hover-elevate cursor-pointer h-full" data-testid={`card-project-${d.id}`}>
                    <CardContent className="p-4 flex items-start gap-3">
                      <div className="h-10 w-10 rounded-md bg-[#C8A661]/15 flex items-center justify-center shrink-0">
                        <KindIcon className="h-5 w-5 text-[#C8A661]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-sm text-foreground truncate">{d.name || d.address}</h3>
                          <Badge variant="outline" className="text-xs px-1.5 py-0 h-4 bg-[#C8A661]/10 text-[#C8A661] border-[#C8A661]/30">{meta.label}</Badge>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap mt-1">
                          <Badge variant="secondary" className="text-xs px-1.5 py-0 h-4">{STAGE_LABEL[d.stage] || d.stage}</Badge>
                          {hasVerdict ? (
                            <span className="inline-flex items-center gap-1 text-xs text-[#22C55E]">
                              <CheckCircle2 className="h-3 w-3" /> Consultation ready
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                              <Sparkles className="h-3 w-3" /> Get the consultation
                            </span>
                          )}
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground/30 shrink-0 mt-0.5 group-hover:text-muted-foreground/60 transition-colors" />
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="py-8 text-center">
              <Target className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm font-medium text-foreground mb-1">No projects yet</p>
              <p className="text-xs text-muted-foreground mb-4">Score a location, plan a build, or grade a lease — it becomes a project here automatically.</p>
              <Link href="/cleanbi-explorer">
                <Button size="sm" variant="outline" data-testid="button-start-first-project">Score your first location</Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>

      <NextCTA variant="banner" />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard title="Saved Searches" value={String(stats.savedSearches)} sub="Active alerts" icon={Search} loading={isLoading} />
        <StatCard title="Favorites" value={String(stats.favorites)} sub="Watchlist" icon={Heart} loading={isLoading} />
        <StatCard title="Listings Viewed" value={String(stats.listingsViewed)} sub="Browse history" icon={Eye} loading={isLoading} />
        <StatCard title="Connections" value={String(stats.connections)} sub="Network" icon={Users} loading={isLoading} />
      </div>

      <div>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Quick Launch</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {QUICK_LAUNCH.map((tool) => (
            <Link key={tool.href} href={tool.href}>
              <Card
                className="group hover-elevate cursor-pointer h-full"
                data-testid={`card-quick-${tool.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
              >
                <CardContent className="p-3 flex flex-col items-center text-center">
                  <div className="p-2 rounded-lg bg-[#C8A661]/10 mb-2 group-hover:bg-[#C8A661]/20 transition-colors">
                    <tool.icon className="h-5 w-5 text-[#C8A661]" />
                  </div>
                  <h3 className="font-semibold text-xs text-foreground">{tool.title}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{tool.desc}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Recent Activity</h2>
        {recentActivity.length > 0 ? (
          <Card>
            <CardContent className="p-0">
              {recentActivity.slice(0, 8).map((item: any, idx: number) => (
                <div
                  key={item.id || idx}
                  className={`flex items-center justify-between gap-3 px-4 py-3 ${idx < Math.min(recentActivity.length, 8) - 1 ? "border-b border-border/50" : ""}`}
                  data-testid={`activity-item-${idx}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Activity className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-sm text-foreground truncate">
                      {eventLabels[item.eventType] || item.eventType?.replace(/_/g, " ") || "Activity"}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground shrink-0">
                    {item.createdAt ? formatTimeAgo(new Date(item.createdAt)) : ""}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : !isLoading ? (
          <Card>
            <CardContent className="py-8 text-center">
              <Activity className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm font-medium text-foreground mb-1">No activity yet</p>
              <p className="text-xs text-muted-foreground mb-4">Start exploring tools to build your activity history</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Link href="/cleanbi-explorer">
                  <Button size="sm" variant="outline" data-testid="button-start-cleanbi">Score a Location</Button>
                </Link>
                <Link href="/laundromat-listings">
                  <Button size="sm" variant="outline" data-testid="button-start-listings">Browse Listings</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>

      {(tier === "free" || !tier) && (
        <Card className="border-[#C8A661]/30 overflow-hidden" style={{ background: "linear-gradient(135deg, #0A1628 0%, #0f1d35 100%)" }}>
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="flex-1 text-center md:text-left">
                <div className="p-3 rounded-xl bg-[#C8A661]/10 inline-flex mb-3">
                  <Sparkles className="h-6 w-6 text-[#C8A661]" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">Unlock Every Tool in the Command Center</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm text-white/60 mb-4">
                  {[
                    "Unlimited CLEANBI 17-factor reports",
                    "All 80+ financial calculators",
                    "Service Guy AI diagnostics",
                    "PDF export & branded reports",
                    "Equipment Vault — appraisals & valuations",
                    "Priority support & new features",
                  ].map((f) => (
                    <div key={f} className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E] shrink-0" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-center md:justify-start gap-3 flex-wrap">
                  <Link href="/pricing">
                    <Button style={{ backgroundColor: "#C8A661", color: "#0A1628" }} className="font-bold" data-testid="button-overview-upgrade">
                      <Crown className="h-4 w-4 mr-2" /> Start Pro — $124/mo billed annually
                    </Button>
                  </Link>
                  <Link href="/cleanbi-explorer">
                    <Button variant="outline" className="border-white/20 text-white/70" data-testid="button-overview-try-cleanbi">
                      Try CLEANBI Free
                    </Button>
                  </Link>
                </div>
              </div>
              <div className="hidden md:block w-px h-24 bg-white/10" />
              <div className="text-center md:text-left shrink-0">
                <p className="text-xs text-white/30 uppercase tracking-wider mb-1">Pro Plan</p>
                <div className="flex items-baseline gap-1 justify-center md:justify-start">
                  <span className="text-3xl font-bold text-white">$59</span>
                  <span className="text-sm text-white/40">/mo</span>
                </div>
                <p className="text-xs text-white/30 mt-0.5">billed annually</p>
                <p className="text-xs text-[#C8A661] mt-2">or $149/mo monthly</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function CommandCenter() {
  const [activeSection, setActiveSection] = useState("overview");
  const { tier } = useSubscription();

  const tierLabels: Record<string, string> = {
    free: "Free Plan", starter: "Starter", pro: "Pro", business: "Business", enterprise: "Enterprise",
  };

  const sidebarStyle = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3.5rem",
  };

  return (
    <>
      <SEO
        title="Command Center - Your Laundromat Intelligence HQ"
        description="Your unified dashboard for laundromat intelligence. Access CLEANBI analysis, calculators, Service Guy AI, marketplace, funding, education, and community tools from one place."
        noIndex={true}
      />

      <SidebarProvider style={sidebarStyle as React.CSSProperties}>
        <div className="flex w-full min-h-[calc(100vh-4rem)]">
          <Sidebar collapsible="icon" className="border-r border-border/50">
            <SidebarHeader className="p-3">
              <div className="flex items-center gap-2 px-1 group-data-[collapsible=icon]:justify-center">
                <div className="p-1.5 rounded-lg bg-[#C8A661]/10">
                  <LayoutDashboard className="h-5 w-5 text-[#C8A661]" />
                </div>
                <span className="font-bold text-sm text-foreground group-data-[collapsible=icon]:hidden">Command Center</span>
              </div>
            </SidebarHeader>
            <SidebarSeparator />
            <SidebarContent>
              <SidebarGroup>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {NAV_ITEMS.map((item) => (
                      <SidebarMenuItem key={item.id}>
                        <SidebarMenuButton
                          isActive={activeSection === item.id}
                          onClick={() => setActiveSection(item.id)}
                          tooltip={item.title}
                          data-testid={`nav-${item.id}`}
                        >
                          <item.icon className="h-4 w-4" />
                          <span>{item.title}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </SidebarContent>
            <SidebarFooter className="p-3">
              <div className="flex items-center gap-2 px-1 group-data-[collapsible=icon]:justify-center">
                <Crown className="h-4 w-4 text-[#C8A661] shrink-0" />
                <span className="text-xs text-muted-foreground truncate group-data-[collapsible=icon]:hidden">
                  {tierLabels[tier || "free"] || "Free Plan"}
                </span>
              </div>
            </SidebarFooter>
          </Sidebar>

          <SidebarInset>
            <div className="flex items-center gap-2 p-3 border-b border-border/50 sticky top-0 z-30 bg-background/95 backdrop-blur-sm">
              <SidebarTrigger data-testid="button-sidebar-toggle" />
              <Separator orientation="vertical" className="h-4" />
              <span className="text-sm font-medium text-muted-foreground">
                {NAV_ITEMS.find(n => n.id === activeSection)?.title || "Overview"}
              </span>
            </div>
            <main className="p-4 sm:p-6">
              {activeSection === "overview" && <OverviewSection />}
              {activeSection !== "overview" && SECTIONS[activeSection] && (
                <SectionView data={SECTIONS[activeSection]} />
              )}
            </main>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </>
  );
}
