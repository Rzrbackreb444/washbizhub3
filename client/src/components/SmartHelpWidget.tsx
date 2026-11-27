import { useState, useRef, useEffect, useCallback, createContext, useContext } from "react";
import { useLocation, Link } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import {
  HelpCircle, X, Sparkles, Lightbulb, Bug, MessageSquare,
  ChevronRight, ArrowRight, Wrench, MapPin, Code2, BarChart3, DollarSign,
  FileText, ShoppingCart, CircleHelp, Zap, Lock, CheckCircle2, Circle,
  Compass, Building, TrendingUp, Shield, ClipboardCheck, Calculator,
  Handshake, Users, Briefcase, Home, Search, MessageCircle,
  GraduationCap, Layers, Star, Award, Target,
  CreditCard, Info,
} from "lucide-react";

const N = "#0A1628";
const G = "#2BB5B2";
const GR = "#22C55E";

type JourneyId = "buying" | "owning" | "selling" | "technician" | "investor";
type View = "home" | "journeys" | "roadmap" | "explore" | "topic" | "feedback";

interface Step {
  id: string;
  title: string;
  desc: string;
  href: string;
  icon: typeof HelpCircle;
  free?: boolean;
  tag?: string;
  price?: string;
}

interface Journey {
  id: JourneyId;
  label: string;
  sub: string;
  icon: typeof HelpCircle;
  color: string;
  steps: Step[];
}

interface Topic {
  id: string;
  title: string;
  icon: typeof HelpCircle;
  color: string;
  desc: string;
  links: { label: string; href: string; tag?: string; price?: string }[];
}

interface ContextTip {
  title: string;
  desc: string;
  icon: typeof HelpCircle;
  color: string;
  action?: { label: string; href?: string; journey?: JourneyId };
}

function getContextTip(path: string): ContextTip | null {
  if (path === "/" || path === "") return {
    title: "Not sure where to start?",
    desc: "Pick your path below — we'll guide you step by step through buying, owning, selling, or servicing laundromats.",
    icon: Compass, color: G,
    action: { label: "Choose Your Path", journey: "buying" },
  };
  if (path.startsWith("/cleanbi")) return {
    title: "How CLEANBI Scoring Works",
    desc: "17 factors analyzed: renter density, competition, income, traffic, accessibility. Grades A (85+), B (70-84), C (55-69), or Needs Work (<55).",
    icon: MapPin, color: GR,
    action: { label: "See Methodology", href: "/cleanbi-methodology" },
  };
  if (path.startsWith("/equipment") || path.startsWith("/aadvantage")) return {
    title: "Get a Free Equipment Quote",
    desc: "AAdvantage offers factory-direct pricing on Dexter & Continental Girbau with $0 down financing and same-day quotes.",
    icon: Wrench, color: "#EF4444",
    action: { label: "Request Quote", href: "/equipment" },
  };
  if (path.startsWith("/pricing") || path.startsWith("/enterprise")) return {
    title: "Which Plan Is Right for You?",
    desc: "Free = basic browsing. Pro $149/mo = full CLEANBI, 80+ calculators, AI tools. Broker / Elite $399/mo = multi-location, API, white-label.",
    icon: CircleHelp, color: G,
  };
  if (path.startsWith("/my-laundromat") || path.startsWith("/owner")) return {
    title: "Owner's Intelligence Platform",
    desc: "Track revenue, equipment, live valuation, CLEANBI score, and benchmarks — all in one dashboard. Run what-if scenarios to plan growth.",
    icon: BarChart3, color: "#3B82F6",
    action: { label: "Explore Features", journey: "owning" },
  };
  if (path.startsWith("/funding") || path.startsWith("/loan")) return {
    title: "Find Your Best Funding Match",
    desc: "SBA loans (10-25yr terms), equipment financing ($0 down), working capital, and startup credit — matched to your profile.",
    icon: DollarSign, color: "#3B82F6",
    action: { label: "Use Funding Wizard", href: "/funding-wizard" },
  };
  if (path.startsWith("/sell") || path.startsWith("/for-seller")) return {
    title: "Maximize Your Sale Price",
    desc: "Get a valuation, improve your CLEANBI score, prepare financials, then list to qualified buyers nationwide.",
    icon: Handshake, color: G,
    action: { label: "Start Selling Guide", journey: "selling" },
  };
  if (path.includes("listing") || path.startsWith("/for-buyer") || path.startsWith("/buy") || path === "/marketplace") return {
    title: "Buyer's Guide",
    desc: "Score the location with CLEANBI, check the lease, verify revenue with utility bills, then run the numbers.",
    icon: ShoppingCart, color: GR,
    action: { label: "Start Buying Guide", journey: "buying" },
  };
  if (path.includes("lease")) return {
    title: "Lease Red Flags to Watch For",
    desc: "12 critical clauses: rent escalation caps, assignment rights, exclusivity, option to renew, and more. Never sign without checking these.",
    icon: Shield, color: "#EF4444",
    action: { label: "Full Lease Checklist", href: "/laundromat-lease-checklist" },
  };
  if (path.includes("due-diligence")) return {
    title: "Due Diligence Essentials",
    desc: "Water bills are your best friend — they can't be faked. Request 12 months of utility bills, 3 years of tax returns, and bank statements.",
    icon: ClipboardCheck, color: "#8B5CF6",
  };
  if (path.includes("valuation") || path.includes("roi") || path.includes("calculator")) return {
    title: "Calculator Tips",
    desc: "Laundromats typically sell for 3-5x annual NOI. A cap rate above 10% is strong. Always verify seller numbers with utility bills.",
    icon: Calculator, color: G,
    action: { label: "All 80+ Calculators", href: "/calculators" },
  };
  if (path.includes("job") || path.includes("directory")) return {
    title: "Community & Careers",
    desc: "Post jobs, find technicians, connect with the community. Attendants, managers, route drivers, and service techs.",
    icon: Users, color: "#EC4899",
    action: { label: "Browse Jobs", href: "/jobs" },
  };
  if (path.startsWith("/academy") || path.startsWith("/course")) return {
    title: "Laundromat Academy",
    desc: "4 certification levels from beginner to expert. Learn acquisitions, operations, financing, and growth strategies.",
    icon: GraduationCap, color: "#06B6D4",
    action: { label: "View Courses", href: "/academy" },
  };
  if (path.startsWith("/blog")) return {
    title: "850+ Industry Articles",
    desc: "Expert content on acquisitions, operations, financing, marketing, and equipment — written by industry professionals.",
    icon: FileText, color: G,
  };
  if (path.startsWith("/developer") || path.startsWith("/api")) return {
    title: "CLEANBI Developer API",
    desc: "Integrate location scoring into your own tools. RESTful API with Bearer token auth, included with Business plan.",
    icon: Code2, color: "#64748B",
    action: { label: "API Docs", href: "/developers" },
  };
  return null;
}

const TOPICS: Topic[] = [
  {
    id: "location", title: "Location Intelligence", icon: MapPin, color: GR,
    desc: "Score, compare, and analyze laundromat locations",
    links: [
      { label: "CLEANBI Location Scorer", href: "/cleanbi-explorer" },
      { label: "Full CLEANBI Report", href: "/cleanbi-reports", tag: "Pro", price: "$79" },
      { label: "Smart Location Scout", href: "/smart-location-scout", tag: "Pro" },
      { label: "Competitor Intelligence", href: "/competitor-intelligence", tag: "Pro" },
      { label: "Market Gap Finder", href: "/market-gap-finder", tag: "Pro" },
      { label: "Demographic Analysis", href: "/sample-demographics-report" },
      { label: "Market Report", href: "/cleanbi-market-report" },
    ],
  },
  {
    id: "equipment", title: "Equipment & Service", icon: Wrench, color: "#EF4444",
    desc: "Quotes, diagnostics, comparisons, and financing",
    links: [
      { label: "Get Equipment Quotes", href: "/equipment" },
      { label: "Service Guy AI Diagnostics", href: "/service-guy-ai" },
      { label: "Equipment Comparison Tool", href: "/laundromat-equipment-comparison" },
      { label: "Equipment Configurator", href: "/equipment-configurator" },
      { label: "Equipment Financing", href: "/funding/equipment-financing" },
      { label: "Equipment Appraisal AI", href: "/equipment-appraiser", tag: "Pro" },
      { label: "Downtime Cost Calculator", href: "/downtime-cost-calculator" },
    ],
  },
  {
    id: "funding", title: "Funding & Financing", icon: CreditCard, color: "#3B82F6",
    desc: "SBA loans, equipment financing, working capital",
    links: [
      { label: "Funding Wizard (Get Matched)", href: "/funding-wizard" },
      { label: "SBA Laundromat Loans", href: "/funding/sba-laundromat-loans" },
      { label: "Equipment Financing", href: "/funding/equipment-financing" },
      { label: "Startup Loans", href: "/funding/startup-loans" },
      { label: "Working Capital Loans", href: "/funding/working-capital-loans" },
      { label: "Financing Scenario Mixer", href: "/financing-scenario-mixer" },
      { label: "All Funding Options", href: "/funding-hub" },
    ],
  },
  {
    id: "calculators", title: "Calculators & Analysis", icon: Calculator, color: G,
    desc: "ROI, valuation, startup costs, what-if scenarios",
    links: [
      { label: "ROI Calculator", href: "/roi-calculator" },
      { label: "Valuation Calculator", href: "/valuation-calculator" },
      { label: "Startup Cost Estimator", href: "/startup-cost-estimator" },
      { label: "Break-Even Calculator", href: "/break-even-calculator" },
      { label: "WDF Pricing Optimizer", href: "/wdf-pricing-optimizer" },
      { label: "What-If Analysis", href: "/what-if-analysis", tag: "Pro" },
      { label: "All 80+ Calculators", href: "/calculators" },
    ],
  },
  {
    id: "due-diligence", title: "Due Diligence & Checklists", icon: ClipboardCheck, color: "#8B5CF6",
    desc: "Lease red flags, operations checklists, verifiers",
    links: [
      { label: "Lease Red Flags Checklist", href: "/laundromat-lease-checklist" },
      { label: "Operations Checklist", href: "/laundromat-operations-checklist" },
      { label: "Due Diligence Verifier", href: "/due-diligence-verifier", tag: "Pro" },
      { label: "AI Deal Analysis Council", href: "/washbizhub-consulting", price: "from $49" },
      { label: "Business Plan Generator", href: "/business-plan-generator", price: "$299" },
      { label: "Full Acquisition System", href: "/laundromat-acquisition-system", price: "$297" },
    ],
  },
  {
    id: "marketplace", title: "Buy & Sell Laundromats", icon: Building, color: "#F59E0B",
    desc: "Browse listings, sell yours, connect with brokers",
    links: [
      { label: "Laundromats for Sale", href: "/laundromat-listings" },
      { label: "Sell Your Laundromat", href: "/list-your-laundromat" },
      { label: "Find a Broker", href: "/brokers" },
      { label: "Become a Broker", href: "/become-a-laundromat-broker" },
      { label: "Buyer Resources", href: "/for-buyers" },
      { label: "Seller Resources", href: "/for-sellers" },
    ],
  },
  {
    id: "education", title: "Education & Training", icon: GraduationCap, color: "#06B6D4",
    desc: "Courses, guides, academy, and industry knowledge",
    links: [
      { label: "Laundromat Academy", href: "/academy", price: "$499 once" },
      { label: "How to Start a Laundromat", href: "/how-to-start-laundromat" },
      { label: "Startup Guides", href: "/laundromat-startup-guides" },
      { label: "Buyer's Guide", href: "/buyers-guides" },
      { label: "Industry Benchmarks", href: "/industry-benchmarks", tag: "Pro" },
      { label: "CLEANBI Methodology", href: "/cleanbi-methodology" },
      { label: "Blog & Articles", href: "/blog" },
    ],
  },
  {
    id: "community", title: "Community & Jobs", icon: Users, color: "#EC4899",
    desc: "Job board, directory, forum, Facebook group",
    links: [
      { label: "Job Board", href: "/jobs" },
      { label: "Professional Directory", href: "/professional-directory" },
      { label: "Facebook Group", href: "/facebook-group" },
      { label: "Community Forum", href: "/forum" },
      { label: "Industry Events", href: "/industry-events" },
      { label: "Success Stories", href: "/success-stories" },
    ],
  },
  {
    id: "api", title: "Developer API", icon: Code2, color: "#64748B",
    desc: "CLEANBI API for developers and white-label partners",
    links: [
      { label: "API Documentation", href: "/developers" },
      { label: "API Pricing", href: "/developers#pricing", price: "from $99/mo" },
      { label: "White Label Solutions", href: "/admin/white-label" },
    ],
  },
];

const JOURNEYS: Journey[] = [
  {
    id: "buying", label: "Buying a Laundromat", sub: "First-time or experienced buyer", icon: ShoppingCart, color: GR,
    steps: [
      { id: "b1", title: "Learn How Laundromats Are Valued", desc: "EBITDA multiples, SDE, and what drives value", href: "/laundromat-valuation", icon: BarChart3, free: true },
      { id: "b2", title: "Review Lease Red Flags", desc: "The 12 critical clauses that make or break a deal", href: "/laundromat-lease-checklist", icon: Shield, free: true },
      { id: "b3", title: "Score Your Target Location", desc: "Get a CLEANBI grade — see if it's an A, B, or C", href: "/cleanbi-explorer", icon: MapPin, free: true },
      { id: "b4", title: "Calculate Your ROI", desc: "Plug in the numbers before you commit", href: "/roi-calculator", icon: Calculator, free: true },
      { id: "b5", title: "Run Full Due Diligence", desc: "Verify water bills, revenue claims, equipment", href: "/due-diligence-verifier", icon: ClipboardCheck, tag: "Pro" },
      { id: "b6", title: "Get AI Deal Analysis", desc: "6 AI experts review your deal and vote", href: "/washbizhub-consulting", icon: Sparkles, price: "from $49" },
      { id: "b7", title: "Get Funding Matched", desc: "SBA, equipment financing, working capital", href: "/funding-wizard", icon: DollarSign, free: true },
      { id: "b8", title: "Browse Laundromats for Sale", desc: "Verified listings with CLEANBI scores", href: "/laundromat-listings", icon: Building, free: true },
      { id: "b9", title: "Full Acquisition Package", desc: "DD checklist + business plan + CLEANBI + deal snapshot", href: "/laundromat-acquisition-system", icon: Briefcase, price: "$297" },
    ],
  },
  {
    id: "owning", label: "Owning & Operating", sub: "Optimize and grow your business", icon: Building, color: "#3B82F6",
    steps: [
      { id: "o1", title: "Set Up Your Dashboard", desc: "Track revenue, expenses, and live valuation", href: "/my-laundromat", icon: BarChart3, free: true },
      { id: "o2", title: "Score Your Location", desc: "Know your CLEANBI grade and where to improve", href: "/cleanbi-explorer", icon: MapPin, free: true },
      { id: "o3", title: "Review Your Lease Terms", desc: "Check if your lease protects your investment", href: "/laundromat-lease-checklist", icon: Shield, free: true },
      { id: "o4", title: "Benchmark vs Industry", desc: "Compare to 18K+ laundromats nationwide", href: "/industry-benchmarks", icon: TrendingUp, tag: "Pro" },
      { id: "o5", title: "Optimize WDF Pricing", desc: "Find the sweet spot for wash-dry-fold rates", href: "/wdf-pricing-optimizer", icon: DollarSign, free: true },
      { id: "o6", title: "Run What-If Scenarios", desc: "Model price increases, new equipment, WDF", href: "/what-if-analysis", icon: Calculator, tag: "Pro" },
      { id: "o7", title: "Equipment Diagnostics", desc: "AI troubleshooting for any machine issue", href: "/service-guy-ai", icon: Wrench, free: true },
      { id: "o8", title: "Operations Checklist", desc: "Daily, weekly, monthly store management tasks", href: "/laundromat-operations-checklist", icon: ClipboardCheck, free: true },
      { id: "o9", title: "Get Equipment Quotes", desc: "Compare Dexter, Speed Queen, Girbau, and more", href: "/equipment", icon: ShoppingCart, free: true },
      { id: "o10", title: "Revenue Growth Strategy", desc: "Diversify: WDF, pickup/delivery, vending", href: "/revenue-diversification-planner", icon: TrendingUp, tag: "Pro" },
    ],
  },
  {
    id: "selling", label: "Selling My Laundromat", sub: "Maximize your sale price", icon: Handshake, color: G,
    steps: [
      { id: "s1", title: "Get Your Valuation", desc: "See what your laundromat is worth today", href: "/laundromat-valuation", icon: DollarSign, free: true },
      { id: "s2", title: "Know Your CLEANBI Grade", desc: "Buyers check this — know yours first", href: "/cleanbi-explorer", icon: MapPin, free: true },
      { id: "s3", title: "Improve Before Listing", desc: "Small fixes can add 10-15% to sale price", href: "/my-laundromat", icon: TrendingUp, tag: "Pro" },
      { id: "s4", title: "Prepare Your Financials", desc: "P&L, utility bills, lease details buyers want", href: "/my-laundromat", icon: FileText, tag: "Pro" },
      { id: "s5", title: "List Your Laundromat", desc: "List to qualified buyers nationwide", href: "/list-your-laundromat", icon: Building, free: true },
      { id: "s6", title: "Seller Dashboard", desc: "Track inquiries, showings, and buyer interest", href: "/seller-dashboard", icon: BarChart3, tag: "Pro" },
    ],
  },
  {
    id: "technician", label: "Service Technician", sub: "Diagnostics, jobs, and repair tools", icon: Wrench, color: "#EF4444",
    steps: [
      { id: "t1", title: "Service Guy AI Diagnostics", desc: "AI troubleshooting — 81 models, 15 brands", href: "/service-guy-ai", icon: Sparkles, free: true },
      { id: "t2", title: "Error Code Database", desc: "Search any manufacturer error code instantly", href: "/error-codes", icon: FileText, free: true },
      { id: "t3", title: "Equipment Comparison", desc: "Specs, parts availability, reliability ratings", href: "/laundromat-equipment-comparison", icon: BarChart3, free: true },
      { id: "t4", title: "Parts & Equipment Hub", desc: "Find parts, get quotes, compare options", href: "/equipment", icon: ShoppingCart, free: true },
      { id: "t5", title: "Find Service Jobs", desc: "Browse job postings from laundromat owners", href: "/jobs", icon: Briefcase, free: true },
      { id: "t6", title: "List Your Services", desc: "Get found by owners who need help", href: "/professional-directory", icon: Users, free: true },
    ],
  },
  {
    id: "investor", label: "Investor / Multi-Store", sub: "Portfolio analysis and market intel", icon: TrendingUp, color: "#8B5CF6",
    steps: [
      { id: "i1", title: "Find Underserved Markets", desc: "Identify high-demand areas with low competition", href: "/smart-location-scout", icon: Target, tag: "Pro" },
      { id: "i2", title: "CLEANBI Multi-Location", desc: "Score and compare locations side by side", href: "/cleanbi-explorer", icon: MapPin, free: true },
      { id: "i3", title: "Competitor Mapping", desc: "Map competitors, analyze saturation, find gaps", href: "/competitor-intelligence", icon: BarChart3, tag: "Pro" },
      { id: "i4", title: "Startup Cost Modeling", desc: "Build vs. buy — full buildout cost estimates", href: "/startup-cost-estimator", icon: Calculator, free: true },
      { id: "i5", title: "Funding & Financing", desc: "SBA, commercial real estate, equipment loans", href: "/funding-hub", icon: DollarSign, free: true },
      { id: "i6", title: "AI Deal Council", desc: "Get 6 AI experts to review and vote on a deal", href: "/washbizhub-consulting", icon: Sparkles, price: "from $49" },
      { id: "i7", title: "Academy: Advanced Investing", desc: "Master multi-location portfolio strategies", href: "/academy", icon: GraduationCap, price: "$499 once" },
      { id: "i8", title: "Full Acquisition System", desc: "DD + business plan + CLEANBI + deal snapshot", href: "/laundromat-acquisition-system", icon: Briefcase, price: "$297" },
      { id: "i9", title: "Developer API", desc: "Integrate CLEANBI into your analysis tools", href: "/developers", icon: Code2, price: "from $99/mo" },
    ],
  },
];

const SK = "wbh_guide";
function load(): { j: JourneyId | null; done: string[] } {
  try { const r = localStorage.getItem(SK); if (r) return JSON.parse(r); } catch {} return { j: null, done: [] };
}
function persist(j: JourneyId | null, done: string[]) {
  try { localStorage.setItem(SK, JSON.stringify({ j, done })); } catch {}
}

function pillFor(pathname: string): { label: string; icon: typeof HelpCircle } | null {
  // Service Guy pages have their own dedicated FAB (ServiceGuyFAB) — suppress the help pill.
  if (["/service-guy-ai", "/service-guy", "/service-guy-pricing"].includes(pathname)) return null;
  // Pages with a primary hero CTA — suppress the help pill so it doesn't compete
  // with "Score Location" / "Grade This Location" / "Try Pro". (May 2026 audit.)
  if (pathname === "/" || pathname === "") return null;
  if (pathname === "/cleanbi-explorer" || pathname === "/cleanbi") return null;
  // POS pages have no replacement FAB — show the help pill so users can find pricing/help.
  if (["/my-laundromat?tab=operate", "/pos", "/pos-suite"].includes(pathname)) return { label: "POS Help", icon: BarChart3 };
  if (pathname.startsWith("/cleanbi")) return { label: "CLEANBI Help", icon: MapPin };
  if (["/developers", "/api-docs"].includes(pathname)) return { label: "API Help", icon: Code2 };
  if (["/equipment", "/equipment-hub", "/aadvantage-equipment", "/equipment-configurator"].includes(pathname)) return { label: "Equipment", icon: Wrench };
  if (["/pricing", "/enterprise-pricing"].includes(pathname)) return { label: "Questions?", icon: CircleHelp };
  if (["/my-laundromat", "/owner-command-center"].includes(pathname)) return { label: "Owner Guide", icon: BarChart3 };
  if (pathname.startsWith("/funding")) return { label: "Funding", icon: DollarSign };
  if (["/laundromat-listings", "/for-buyers"].includes(pathname)) return { label: "Buyer Guide", icon: ShoppingCart };
  if (["/list-your-laundromat", "/for-sellers", "/seller-dashboard"].includes(pathname)) return { label: "Seller Guide", icon: Handshake };
  if (pathname.includes("lease")) return { label: "Lease Help", icon: Shield };
  if (pathname.includes("due-diligence")) return { label: "DD Help", icon: ClipboardCheck };
  if (pathname.includes("valuation")) return { label: "Valuation", icon: DollarSign };
  if (pathname.includes("calculator") || pathname.includes("roi")) return { label: "Calc Help", icon: Calculator };
  if (["/jobs", "/professional-directory"].includes(pathname)) return { label: "Community", icon: Users };
  if (["/academy", "/courses"].includes(pathname)) return { label: "Academy", icon: GraduationCap };
  return { label: "Guide", icon: Compass };
}

const fbCats = [
  { value: "feature-request", label: "Feature Request", icon: Sparkles },
  { value: "improvement", label: "Improvement", icon: Lightbulb },
  { value: "bug-report", label: "Bug Report", icon: Bug },
  { value: "general", label: "General Feedback", icon: MessageSquare },
  { value: "other", label: "Other", icon: HelpCircle },
];

interface WidgetCtx {
  openToJourney: (j: JourneyId) => void;
  openWidget: () => void;
}
const WidgetContext = createContext<WidgetCtx>({ openToJourney: () => {}, openWidget: () => {} });
export function useSmartHelp() { return useContext(WidgetContext); }

export function SmartHelpWidget() {
  const [loc] = useLocation();
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const ref = useRef<HTMLDivElement>(null);

  const sv = load();
  const [jid, setJid] = useState<JourneyId | null>(sv.j);
  const [done, setDone] = useState<string[]>(sv.done);
  const [view, setView] = useState<View>("home");
  const [topicId, setTopicId] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [tipDismissed, setTipDismissed] = useState(false);

  const [fd, setFd] = useState({ name: "", email: "", category: "general", subject: "", message: "", page: "" });

  useEffect(() => {
    setFd(p => ({ ...p, page: window?.location?.pathname || "" }));
    setTipDismissed(false);
  }, [loc]);

  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const t = setTimeout(() => document.addEventListener("mousedown", h), 80);
    return () => { clearTimeout(t); document.removeEventListener("mousedown", h); };
  }, [open]);

  const pickJourney = useCallback((id: JourneyId) => { setJid(id); setDone([]); setView("roadmap"); persist(id, []); }, []);
  const toggle = useCallback((sid: string) => {
    setDone(p => { const n = p.includes(sid) ? p.filter(s => s !== sid) : [...p, sid]; persist(jid, n); return n; });
  }, [jid]);
  const reset = useCallback(() => { setJid(null); setDone([]); setView("journeys"); persist(null, []); }, []);
  const openTopic = useCallback((id: string) => { setTopicId(id); setView("topic"); }, []);

  const openToJourney = useCallback((j: JourneyId) => {
    setJid(j); setDone([]); setView("roadmap"); persist(j, []); setOpen(true);
  }, []);

  const openWidget = useCallback(() => { setOpen(true); setView("home"); }, []);

  const mut = useMutation({
    mutationFn: async (d: typeof fd) => apiRequest("POST", "/api/feedback", d),
    onSuccess: () => { setSent(true); setFd({ name: "", email: "", category: "general", subject: "", message: "", page: "" }); setTimeout(() => { setSent(false); setOpen(false); }, 2500); },
    onError: () => { toast({ title: "Error", description: "Failed to submit. Try again.", variant: "destructive" }); },
  });

  const submit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!fd.name || !fd.email || !fd.message) { toast({ title: "Required", description: "Fill in name, email, and message.", variant: "destructive" }); return; }
    if (fd.message.length < 10) { toast({ title: "Too Short", description: "Provide at least 10 characters.", variant: "destructive" }); return; }
    mut.mutate({ ...fd, subject: fd.subject || `Feedback: ${fd.name}` });
  }, [fd, mut, toast]);

  const p = pillFor(loc);
  if (!p) return <WidgetContext.Provider value={{ openToJourney, openWidget }}>{null}</WidgetContext.Provider>;

  const cj = JOURNEYS.find(j => j.id === jid);
  const dc = cj ? cj.steps.filter(s => done.includes(s.id)).length : 0;
  const tot = cj ? cj.steps.length : 0;
  const ns = cj?.steps.find(s => !done.includes(s.id));
  const ct = TOPICS.find(t => t.id === topicId);
  const tip = getContextTip(loc);

  if (sent) return (
    <WidgetContext.Provider value={{ openToJourney, openWidget }}>
      <div className="fixed bottom-4 right-4 z-50">
        <div className="rounded-2xl shadow-2xl p-6 w-80 text-center border" style={{ background: N, borderColor: `${G}30` }}>
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: `${GR}15` }}>
            <CheckCircle2 className="w-7 h-7" style={{ color: GR }} />
          </div>
          <h3 className="font-bold text-lg text-white mb-1">Thank You!</h3>
          <p className="text-sm text-white/50">We'll review your feedback shortly.</p>
        </div>
      </div>
    </WidgetContext.Provider>
  );

  const navItems: { id: View; icon: typeof Home; label: string }[] = [
    { id: "home", icon: Home, label: "Home" },
    { id: "journeys", icon: Compass, label: "Paths" },
    { id: "explore", icon: Search, label: "Explore" },
    { id: "feedback", icon: MessageCircle, label: "Contact" },
  ];

  return (
    <WidgetContext.Provider value={{ openToJourney, openWidget }}>
      <div className="fixed bottom-4 right-4 z-50" ref={ref}>
        {open ? (
          <div
            className="rounded-2xl shadow-2xl w-[340px] md:w-[400px] overflow-hidden border flex flex-col"
            style={{ background: N, borderColor: `${G}25`, maxHeight: "min(620px, calc(100vh - 2rem))", boxShadow: `0 8px 40px rgba(0,0,0,0.5), 0 0 0 1px ${G}10` }}
            data-testid="panel-smart-help"
          >
            {/* HEADER */}
            <div className="px-4 py-3 flex items-center justify-between gap-2 shrink-0" style={{ borderBottom: `1px solid ${G}15` }}>
              <div className="flex items-center gap-2 min-w-0">
                {(view === "roadmap" || view === "topic") && (
                  <button onClick={() => setView(view === "topic" ? "explore" : "journeys")} className="text-white/30 hover:text-white/70 shrink-0" data-testid="button-help-back">
                    <ChevronRight className="w-4 h-4 rotate-180" />
                  </button>
                )}
                <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${G}12` }}>
                  <Compass className="w-3.5 h-3.5" style={{ color: G }} />
                </div>
                <span className="font-bold text-white text-[13px] truncate">
                  {view === "home" && "WashBizHub Guide"}
                  {view === "journeys" && "Choose Your Path"}
                  {view === "roadmap" && (cj?.label || "Your Roadmap")}
                  {view === "explore" && "Browse by Topic"}
                  {view === "topic" && (ct?.title || "Topic")}
                  {view === "feedback" && "Get in Touch"}
                </span>
              </div>
              <Button variant="ghost" size="icon" aria-label="Close" className="h-7 w-7 text-white/30 hover:text-white shrink-0" onClick={() => setOpen(false)} data-testid="button-close-smart-help">
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* BODY */}
            <ScrollArea className="flex-1 min-h-0">
              {/* HOME */}
              {view === "home" && (
                <div className="p-4 space-y-3">
                  {/* Context Tip */}
                  {tip && !tipDismissed && (
                    <div className="rounded-xl p-3.5 relative" style={{ background: `${tip.color}06`, border: `1px solid ${tip.color}18` }}>
                      <button onClick={() => setTipDismissed(true)} className="absolute top-2 right-2 text-white/20 hover:text-white/50" data-testid="button-dismiss-tip">
                        <X className="w-3 h-3" />
                      </button>
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5" style={{ background: `${tip.color}12` }}>
                          <Info className="w-4 h-4" style={{ color: tip.color }} />
                        </div>
                        <div className="flex-1 min-w-0 pr-4">
                          <div className="text-[12px] font-bold text-white mb-0.5">{tip.title}</div>
                          <div className="text-xs text-white/40 leading-relaxed">{tip.desc}</div>
                          {tip.action && (
                            tip.action.journey ? (
                              <button onClick={() => pickJourney(tip.action!.journey!)} className="mt-2 text-xs font-bold flex items-center gap-1" style={{ color: tip.color }} data-testid="button-tip-action">
                                {tip.action.label} <ArrowRight className="w-3 h-3" />
                              </button>
                            ) : tip.action.href ? (
                              <Link href={tip.action.href} onClick={() => setOpen(false)}>
                                <span className="mt-2 text-xs font-bold flex items-center gap-1 cursor-pointer" style={{ color: tip.color }} data-testid="link-tip-action">
                                  {tip.action.label} <ArrowRight className="w-3 h-3" />
                                </span>
                              </Link>
                            ) : null
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Resume journey card */}
                  {sv.j && sv.done.length > 0 && (
                    <button
                      onClick={() => { setJid(sv.j); setDone(sv.done); setView("roadmap"); }}
                      className="w-full p-3 rounded-xl text-left group"
                      style={{ background: `${GR}06`, border: `1px solid ${GR}15` }}
                      data-testid="button-resume"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${GR}15` }}>
                          <ArrowRight className="w-5 h-5" style={{ color: GR }} />
                        </div>
                        <div className="flex-1">
                          <div className="text-xs font-bold uppercase tracking-widest mb-0.5" style={{ color: GR }}>Continue Your Journey</div>
                          <div className="text-sm font-semibold text-white">{JOURNEYS.find(j => j.id === sv.j)?.label}</div>
                          <div className="text-xs text-white/35 mt-0.5">
                            {sv.done.length} of {JOURNEYS.find(j => j.id === sv.j)?.steps.length} steps complete
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-white/15 group-hover:text-white/40 shrink-0" />
                      </div>
                    </button>
                  )}

                  {/* Main nav cards */}
                  <div className="space-y-2">
                    {([
                      { v: "journeys" as View, icon: Layers, title: "Step-by-Step Guides", sub: "Buying, owning, selling, tech, investor", color: G },
                      { v: "explore" as View, icon: Search, title: "Browse All Tools", sub: "Equipment, funding, checklists, 80+ calculators", color: "#3B82F6" },
                    ]).map(item => (
                      <button
                        key={item.v}
                        onClick={() => setView(item.v)}
                        className="w-full flex items-center gap-3 p-3 rounded-xl text-left group"
                        style={{ background: "rgba(255,255,255,0.02)" }}
                        data-testid={`button-nav-${item.v}`}
                      >
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${item.color}10` }}>
                          <item.icon className="w-5 h-5" style={{ color: item.color }} />
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-semibold text-white">{item.title}</div>
                          <div className="text-xs text-white/35">{item.sub}</div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-white/15 group-hover:text-white/40 shrink-0" />
                      </button>
                    ))}
                  </div>

                  {/* Quick access */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {([
                      { icon: MapPin, label: "Locations", href: "/cleanbi-explorer", c: GR },
                      { icon: Wrench, label: "Equipment", href: "/equipment", c: "#EF4444" },
                      { icon: DollarSign, label: "Funding", href: "/funding-wizard", c: "#3B82F6" },
                      { icon: Calculator, label: "Calculators", href: "/calculators", c: G },
                    ]).map(q => (
                      <Link key={q.href} href={q.href} onClick={() => setOpen(false)}>
                        <div className="flex flex-col items-center gap-1 py-2.5 px-1 rounded-xl cursor-pointer group" style={{ background: "rgba(255,255,255,0.02)" }} data-testid={`link-quick-${q.label.toLowerCase()}`}>
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${q.c}10` }}>
                            <q.icon className="w-4 h-4" style={{ color: q.c }} />
                          </div>
                          <span className="text-xs text-white/50 group-hover:text-white/80 text-center leading-tight">{q.label}</span>
                        </div>
                      </Link>
                    ))}
                  </div>

                  {/* Pro upsell */}
                  <Link href="/pricing" onClick={() => setOpen(false)}>
                    <div className="p-2.5 rounded-xl text-center cursor-pointer" style={{ background: `${G}06`, border: `1px solid ${G}10` }}>
                      <div className="flex items-center justify-center gap-1.5">
                        <Star className="w-3 h-3" style={{ color: G }} />
                        <span className="text-xs font-semibold" style={{ color: G }}>WashBizHub Pro — Unlock all tools from $149/mo</span>
                      </div>
                    </div>
                  </Link>
                </div>
              )}

              {/* JOURNEYS */}
              {view === "journeys" && (
                <div className="p-4 space-y-2">
                  <p className="text-white/40 text-xs mb-1">Select your path — we'll guide you through every step</p>
                  {JOURNEYS.map(j => (
                    <button
                      key={j.id}
                      onClick={() => pickJourney(j.id)}
                      className="w-full flex items-center gap-3 p-3 rounded-xl text-left group"
                      style={{ background: "rgba(255,255,255,0.02)" }}
                      data-testid={`button-journey-${j.id}`}
                    >
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${j.color}12` }}>
                        <j.icon className="w-5 h-5" style={{ color: j.color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-white">{j.label}</div>
                        <div className="text-xs text-white/35">{j.sub}</div>
                      </div>
                      <div className="flex flex-col items-end gap-0.5 shrink-0">
                        <span className="text-xs text-white/25">{j.steps.length} steps</span>
                        <span className="text-[9px] font-semibold" style={{ color: GR }}>{j.steps.filter(s => s.free).length} free</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* ROADMAP */}
              {view === "roadmap" && cj && (
                <div className="p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-500 ease-out" style={{ width: `${tot > 0 ? (dc / tot) * 100 : 0}%`, background: cj.color }} />
                      </div>
                    </div>
                    <span className="text-xs font-mono text-white/40 shrink-0">{dc}/{tot}</span>
                    <button onClick={reset} className="text-xs text-white/25 hover:text-white/50 shrink-0" data-testid="button-switch">Switch</button>
                  </div>

                  {ns && (
                    <Link href={ns.href} onClick={() => { toggle(ns.id); setOpen(false); }}>
                      <div className="p-3.5 rounded-xl cursor-pointer group" style={{ background: `${cj.color}08`, border: `1px solid ${cj.color}20` }} data-testid="link-next-step">
                        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                          <div className="w-5 h-5 rounded-md flex items-center justify-center" style={{ background: `${cj.color}20` }}>
                            <ArrowRight className="w-3 h-3" style={{ color: cj.color }} />
                          </div>
                          <span className="text-xs font-bold uppercase tracking-widest" style={{ color: cj.color }}>Up Next</span>
                          {ns.tag && <Badge variant="outline" className="text-[8px] px-1.5 py-0 h-4 border-white/15 text-white/50 gap-0.5 no-default-hover-elevate no-default-active-elevate"><Lock className="w-2 h-2" />{ns.tag}</Badge>}
                          {ns.price && <Badge variant="outline" className="text-[8px] px-1.5 py-0 h-4 border-white/15 text-white/50 no-default-hover-elevate no-default-active-elevate">{ns.price}</Badge>}
                          {ns.free && <span className="text-[8px] font-semibold uppercase" style={{ color: GR }}>Free</span>}
                        </div>
                        <div className="text-sm font-semibold text-white group-hover:text-white/90">{ns.title}</div>
                        <div className="text-xs text-white/40 mt-0.5">{ns.desc}</div>
                      </div>
                    </Link>
                  )}

                  {dc === tot && tot > 0 && (
                    <div className="p-4 rounded-xl text-center" style={{ background: `${GR}08`, border: `1px solid ${GR}20` }}>
                      <Award className="w-8 h-8 mx-auto mb-2" style={{ color: GR }} />
                      <div className="text-sm font-bold text-white">Journey Complete!</div>
                      <div className="text-xs text-white/40 mt-1">You've covered every step. Time to take action.</div>
                      <Link href="/pricing" onClick={() => setOpen(false)}>
                        <Button size="sm" className="mt-3 font-semibold" style={{ background: G, color: N }} data-testid="button-upgrade-complete">
                          <Zap className="w-3 h-3 mr-1" /> Unlock Pro Tools
                        </Button>
                      </Link>
                    </div>
                  )}

                  <div className="space-y-0.5">
                    {cj.steps.map(s => {
                      const d = done.includes(s.id);
                      return (
                        <div key={s.id} className="flex items-start gap-2.5 group" data-testid={`step-${s.id}`}>
                          <button onClick={() => toggle(s.id)} className="mt-1.5 shrink-0" data-testid={`toggle-${s.id}`}>
                            {d ? <CheckCircle2 className="w-[18px] h-[18px]" style={{ color: GR }} /> : <Circle className="w-[18px] h-[18px] text-white/15" />}
                          </button>
                          <Link href={s.href} onClick={() => { if (!d) toggle(s.id); setOpen(false); }}>
                            <div className={`flex-1 py-1.5 cursor-pointer ${d ? "opacity-40" : ""}`}>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className={`text-[13px] font-medium leading-tight ${d ? "line-through text-white/30" : "text-white/80 group-hover:text-white"}`}>{s.title}</span>
                                {!d && s.tag && <Badge variant="outline" className="text-[8px] px-1 py-0 h-3.5 border-white/10 text-white/40 gap-0.5 no-default-hover-elevate no-default-active-elevate"><Lock className="w-2 h-2" />{s.tag}</Badge>}
                                {!d && s.price && <Badge variant="outline" className="text-[8px] px-1 py-0 h-3.5 border-white/10 text-white/40 no-default-hover-elevate no-default-active-elevate">{s.price}</Badge>}
                                {!d && s.free && <span className="text-[8px] font-semibold" style={{ color: GR }}>Free</span>}
                              </div>
                              {!d && <p className="text-xs text-white/30 mt-0.5 leading-snug">{s.desc}</p>}
                            </div>
                          </Link>
                        </div>
                      );
                    })}
                  </div>

                  {cj.steps.some(s => (s.tag || s.price) && !done.includes(s.id)) && (
                    <Link href="/pricing" onClick={() => setOpen(false)}>
                      <div className="p-2.5 rounded-xl text-center cursor-pointer" style={{ background: `${G}06`, border: `1px solid ${G}10` }}>
                        <div className="flex items-center justify-center gap-1.5">
                          <Zap className="w-3.5 h-3.5" style={{ color: G }} />
                          <span className="text-xs font-semibold" style={{ color: G }}>Unlock premium steps with Pro — $149/mo</span>
                        </div>
                      </div>
                    </Link>
                  )}
                </div>
              )}

              {/* EXPLORE */}
              {view === "explore" && (
                <div className="p-4 space-y-2">
                  <p className="text-white/40 text-xs mb-1">Jump straight to what you need</p>
                  {TOPICS.map(t => (
                    <button
                      key={t.id}
                      onClick={() => openTopic(t.id)}
                      className="w-full flex items-center gap-3 p-3 rounded-xl text-left group"
                      style={{ background: "rgba(255,255,255,0.02)" }}
                      data-testid={`topic-${t.id}`}
                    >
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${t.color}10` }}>
                        <t.icon className="w-4 h-4" style={{ color: t.color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[13px] font-semibold text-white">{t.title}</div>
                        <div className="text-xs text-white/30 leading-snug">{t.desc}</div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-xs text-white/20">{t.links.length}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-white/15 group-hover:text-white/40" />
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* TOPIC DETAIL */}
              {view === "topic" && ct && (
                <div className="p-4">
                  <div className="flex items-center gap-2.5 mb-4">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${ct.color}12` }}>
                      <ct.icon className="w-5 h-5" style={{ color: ct.color }} />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">{ct.title}</div>
                      <div className="text-xs text-white/35">{ct.desc}</div>
                    </div>
                  </div>
                  <div className="space-y-0.5">
                    {ct.links.map(lk => (
                      <Link key={lk.href + lk.label} href={lk.href} onClick={() => setOpen(false)}>
                        <div className="flex items-center gap-2.5 py-2.5 px-2 rounded-lg cursor-pointer group" data-testid={`link-${lk.label.toLowerCase().replace(/\s+/g, "-")}`}>
                          <ChevronRight className="w-3 h-3 text-white/10 group-hover:text-white/40 shrink-0" />
                          <span className="text-[13px] text-white/60 group-hover:text-white flex-1">{lk.label}</span>
                          {lk.tag && <Badge variant="outline" className="text-[8px] px-1 py-0 h-3.5 border-white/10 text-white/35 gap-0.5 no-default-hover-elevate no-default-active-elevate"><Lock className="w-2 h-2" />{lk.tag}</Badge>}
                          {lk.price && <span className="text-xs text-white/30 font-medium">{lk.price}</span>}
                        </div>
                      </Link>
                    ))}
                  </div>
                  <Link href="/pricing" onClick={() => setOpen(false)}>
                    <div className="mt-4 p-2.5 rounded-xl text-center cursor-pointer" style={{ background: `${G}06`, border: `1px solid ${G}10` }}>
                      <div className="flex items-center justify-center gap-1.5">
                        <Zap className="w-3.5 h-3.5" style={{ color: G }} />
                        <span className="text-xs font-semibold" style={{ color: G }}>Unlock everything with Pro — $149/mo</span>
                      </div>
                    </div>
                  </Link>
                </div>
              )}

              {/* FEEDBACK */}
              {view === "feedback" && (
                <form onSubmit={submit} className="p-4 space-y-3">
                  <p className="text-white/40 text-xs">We read every message. Feature requests, bugs, ideas — all welcome.</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <Label htmlFor="fn" className="text-xs text-white/50 mb-1">Name</Label>
                      <Input id="fn" placeholder="Your name" value={fd.name} onChange={e => setFd({ ...fd, name: e.target.value })} className="h-9 bg-white/4 border-white/8 text-white placeholder:text-white/25 text-sm" data-testid="input-help-name" />
                    </div>
                    <div>
                      <Label htmlFor="fe" className="text-xs text-white/50 mb-1">Email</Label>
                      <Input id="fe" type="email" placeholder="you@email.com" value={fd.email} onChange={e => setFd({ ...fd, email: e.target.value })} className="h-9 bg-white/4 border-white/8 text-white placeholder:text-white/25 text-sm" data-testid="input-help-email" />
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs text-white/50 mb-1">Category</Label>
                    <Select value={fd.category} onValueChange={v => setFd({ ...fd, category: v })}>
                      <SelectTrigger className="h-9 bg-white/4 border-white/8 text-white text-sm" data-testid="select-cat"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {fbCats.map(c => <SelectItem key={c.value} value={c.value}><div className="flex items-center gap-2"><c.icon className="w-3.5 h-3.5" /><span>{c.label}</span></div></SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs text-white/50 mb-1">Message</Label>
                    <Textarea placeholder="What's on your mind?" value={fd.message} onChange={e => setFd({ ...fd, message: e.target.value })} className="min-h-[90px] resize-none bg-white/4 border-white/8 text-white placeholder:text-white/25 text-sm" data-testid="textarea-msg" />
                  </div>
                  <Button type="submit" className="w-full font-bold text-sm" style={{ background: G, color: N }} disabled={mut.isPending} data-testid="button-submit">
                    {mut.isPending ? "Sending..." : "Send Message"}
                  </Button>
                </form>
              )}
            </ScrollArea>

            {/* BOTTOM NAV */}
            <div className="shrink-0 flex border-t" style={{ borderColor: `${G}10`, background: "#060d1a" }}>
              {navItems.map(tab => {
                const active = view === tab.id || (tab.id === "explore" && view === "topic") || (tab.id === "journeys" && view === "roadmap");
                return (
                  <button
                    key={tab.id}
                    onClick={() => setView(tab.id)}
                    className={`flex-1 flex flex-col items-center gap-0.5 py-2.5 transition-colors ${active ? "text-white" : "text-white/25 hover:text-white/50"}`}
                    data-testid={`nav-${tab.id}`}
                  >
                    <tab.icon className="w-4 h-4" style={active ? { color: G } : undefined} />
                    <span className="text-[9px] font-semibold tracking-wide">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <button
            onClick={() => { setOpen(true); setView("home"); }}
            className="flex items-center gap-2 pl-3.5 pr-4 py-2.5 rounded-full shadow-xl transition-transform hover:scale-105 active:scale-95"
            style={{
              background: G,
              border: `1.5px solid ${G}`,
              boxShadow: `0 6px 30px rgba(0,0,0,0.4), 0 0 0 2px ${N}`,
            }}
            data-testid="button-open-smart-help"
          >
            {jid && dc > 0 ? (
              <>
                <div className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: N, color: G }}>{dc}</div>
                <span className="text-[13px] font-bold" style={{ color: N }}>{p.label}</span>
              </>
            ) : (
              <>
                <p.icon className="w-4 h-4" style={{ color: N }} />
                <span className="text-[13px] font-bold" style={{ color: N }}>{p.label}</span>
              </>
            )}
          </button>
        )}
      </div>
    </WidgetContext.Provider>
  );
}
