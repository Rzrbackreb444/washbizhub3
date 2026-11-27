import { useState, useEffect, useCallback, useMemo } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search,
  FileText,
  Calculator,
  BookOpen,
  Newspaper,
  Store,
  Building2,
  GraduationCap,
  Users,
  Clock,
  TrendingUp,
  Loader2,
  ExternalLink,
  MapPin,
  Wrench,
  LayoutDashboard,
} from "lucide-react";

interface SearchResult {
  id: string;
  entityType: string;
  title: string;
  description: string | null;
  url: string;
  category: string | null;
  relevanceScore: number;
  highlights: {
    title?: string;
    description?: string;
    content?: string;
  };
  metadata?: Record<string, any>;
  imageUrl?: string | null;
}

interface SearchResponse {
  results: SearchResult[];
  totalCount: number;
  query: string;
  searchTimeMs: number;
}

interface PopularSearch {
  query: string;
  count: number;
}

const ENTITY_ICONS: Record<string, typeof FileText> = {
  page: LayoutDashboard,
  calculator: Calculator,
  resource: BookOpen,
  article: Newspaper,
  blog: Newspaper,
  listing: Building2,
  course: GraduationCap,
  vendor: Store,
  forum: Users,
  location: MapPin,
  equipment: Wrench,
};

const ENTITY_LABELS: Record<string, string> = {
  page: "Page",
  calculator: "Calculator",
  resource: "Resource",
  article: "Article",
  blog: "Blog",
  listing: "Listing",
  course: "Course",
  vendor: "Vendor",
  forum: "Community",
  location: "Location",
  equipment: "Equipment",
};

const ENTITY_COLORS: Record<string, string> = {
  page: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  calculator: "bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/40",
  resource: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  article: "bg-purple-500/20 text-purple-300 border-purple-500/30",
  blog: "bg-purple-500/20 text-purple-300 border-purple-500/30",
  listing: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
  course: "bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30",
  vendor: "bg-pink-500/20 text-pink-300 border-pink-500/30",
  forum: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
  location: "bg-red-500/20 text-red-300 border-red-500/30",
  equipment: "bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30",
};

const RECENT_SEARCHES_KEY = "washbizhub_recent_searches";
const MAX_RECENT_SEARCHES = 5;

type CatalogEntry = {
  title: string;
  description: string;
  href: string;
  category: string;
  entityType: keyof typeof ENTITY_ICONS;
  keywords: string[];
  rank: number;
};

const PLATFORM_CATALOG: CatalogEntry[] = [
  // ── CLEANBI / Scoring ──
  { title: "CLEANBI Score", description: "Grade any address in 30 seconds — 17-factor location intelligence", href: "/cleanbi-auto", category: "CLEANBI", entityType: "page", keywords: ["cleanbi", "score", "scoring", "location", "address", "grade", "demographics", "competition", "17 factor"], rank: 100 },
  { title: "CLEANBI Explorer", description: "Map-based location analysis with competitor overlay", href: "/cleanbi-explorer", category: "CLEANBI", entityType: "page", keywords: ["cleanbi", "explorer", "map", "competitor", "visualization", "premium"], rank: 95 },
  { title: "CLEANBI Premium Reports", description: "Detailed PDF location reports with full analysis", href: "/cleanbi-reports", category: "CLEANBI", entityType: "page", keywords: ["cleanbi", "reports", "pdf", "premium", "detailed"], rank: 90 },
  // ── SiteScore (the missing one) ──
  { title: "SiteScore — Score Any Address for Any Business", description: "Horizontal site scoring for coffee, daycare, restaurant, gym, dispensary, laundromat", href: "/sitescore", category: "SiteScore", entityType: "page", keywords: ["sitescore", "site score", "site scoring", "horizontal", "any business", "vertical", "coffee", "daycare", "restaurant", "dispensary", "gym", "placer", "sitezeus", "buxton", "api"], rank: 100 },
  { title: "SiteScore API Docs", description: "Bearer-auth REST API — score & analyze endpoints, OpenAPI 3.0", href: "/api/docs", category: "Developers", entityType: "page", keywords: ["api", "docs", "documentation", "openapi", "scalar", "developers", "rest", "bearer", "sitescore"], rank: 80 },
  { title: "Famous Site Examples", description: "See SiteScore on Apple Park, Times Square, Vegas Strip + 9 more", href: "/sitescore/example/coffee-apple-park", category: "SiteScore", entityType: "page", keywords: ["sitescore", "example", "famous", "apple park", "times square", "vegas", "demo"], rank: 70 },
  // ── Equipment ──
  { title: "Equipment Vault", description: "OCR + serial-number appraisal for commercial laundry machines", href: "/machine-scanner", category: "Equipment", entityType: "equipment", keywords: ["equipment", "vault", "appraisal", "scanner", "ocr", "serial", "valuation", "washer", "dryer", "speed queen", "huebsch", "continental", "dexter", "milnor", "wascomat", "ipso"], rank: 95 },
  { title: "Service Guy AI", description: "AI-powered equipment diagnostics & error code lookup", href: "/service-guy-ai", category: "Equipment", entityType: "equipment", keywords: ["service guy", "diagnostics", "ai", "error code", "troubleshooting", "maintenance", "predictive", "repair"], rank: 90 },
  { title: "Parts & Service", description: "Source replacement parts and find certified technicians", href: "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry", category: "Equipment", entityType: "vendor", keywords: ["parts", "service", "repair", "technician", "aadvantage", "replacement"], rank: 70 },
  // ── My Laundromat / Owner Tools ──
  { title: "My Laundromat Dashboard", description: "Live valuation, financial tracking, equipment & business health", href: "/my-laundromat", category: "Owner Tools", entityType: "page", keywords: ["my laundromat", "dashboard", "owner", "valuation", "financial", "tracking", "health", "diagnostics"], rank: 90 },
  { title: "Business Plan Generator", description: "Professional laundromat business plan for SBA & investors", href: "/business-plan-generator", category: "Owner Tools", entityType: "page", keywords: ["business plan", "generator", "sba", "investors", "planning"], rank: 70 },
  { title: "Design Studio", description: "Plan your laundromat floor layout in 2D", href: "/design-studio", category: "Owner Tools", entityType: "page", keywords: ["design", "studio", "layout", "floor plan", "2d", "planner"], rank: 60 },
  { title: "Design Studio Pro", description: "3D laundromat visualization", href: "/design-studio-pro", category: "Owner Tools", entityType: "page", keywords: ["design", "3d", "visualization", "professional"], rank: 55 },
  // ── Marketplace ──
  { title: "Marketplace — Laundromats for Sale", description: "Browse vetted listings across the US", href: "/marketplace", category: "Marketplace", entityType: "listing", keywords: ["marketplace", "listings", "for sale", "buy", "broker", "deal", "acquisition"], rank: 95 },
  { title: "Acquisition System", description: "Premium bundle: due diligence + AI business plan + CLEANBI report", href: "/laundromat-acquisition", category: "Marketplace", entityType: "page", keywords: ["acquisition", "due diligence", "checklist", "buy", "bundle"], rank: 80 },
  // ── Funding ──
  { title: "Equipment Financing", description: "Same-day to 48-hour equipment loans", href: "/equipment-financing", category: "Funding", entityType: "page", keywords: ["equipment", "financing", "loan", "rok", "south end"], rank: 80 },
  { title: "SBA Acquisition Loans", description: "10-25 year SBA 7(a) loans to buy a laundromat", href: "/acquisitions-funding", category: "Funding", entityType: "page", keywords: ["sba", "acquisition", "7a", "loan", "buy laundromat"], rank: 80 },
  { title: "Working Capital & MCA", description: "Same-day cash advance & emergency funding", href: "/working-capital-financing", category: "Funding", entityType: "page", keywords: ["working capital", "mca", "merchant cash advance", "fast cash", "emergency"], rank: 70 },
  { title: "Commercial Real Estate Financing", description: "GoKapital up to 80% LTV, $100K–$50M", href: "/gokapital", category: "Funding", entityType: "page", keywords: ["commercial real estate", "cre", "gokapital", "ltv", "property", "mortgage", "refinance"], rank: 70 },
  // ── Calculators ──
  { title: "Calculators Hub", description: "50+ ROI, valuation, utility, labor & loan calculators", href: "/calculator-marketplace", category: "Calculators", entityType: "calculator", keywords: ["calculators", "hub", "tools"], rank: 90 },
  { title: "Valuation Calculator", description: "6 methods: SDE, NOI, asset-based & more", href: "/valuation-calculator", category: "Calculators", entityType: "calculator", keywords: ["valuation", "value", "sde", "noi", "worth", "price", "asset"], rank: 85 },
  { title: "ROI Calculator", description: "Return on investment, cash flow, payback period", href: "/roi-calculator", category: "Calculators", entityType: "calculator", keywords: ["roi", "return", "investment", "cash flow", "payback"], rank: 85 },
  { title: "Advanced ROI Calculator", description: "Scenario modeling for different purchase paths", href: "/roi-calculator-advanced", category: "Calculators", entityType: "calculator", keywords: ["roi", "advanced", "scenarios", "modeling"], rank: 75 },
  { title: "Utility Cost Calculator", description: "Estimate water, gas & electric costs", href: "/utility-calculator", category: "Calculators", entityType: "calculator", keywords: ["utility", "water", "electricity", "gas", "costs"], rank: 75 },
  { title: "Labor Cost Calculator", description: "Staff costs, scheduling & wages", href: "/labor-calculator", category: "Calculators", entityType: "calculator", keywords: ["labor", "staffing", "wages", "scheduling", "employees"], rank: 75 },
  { title: "Loan Payment Calculator", description: "Monthly payments, interest, amortization", href: "/loan-calculator", category: "Calculators", entityType: "calculator", keywords: ["loan", "payment", "interest", "amortization"], rank: 70 },
  { title: "Turns Per Day (TPD) Calculator", description: "Equipment utilization & revenue per machine", href: "/tpd-calculator", category: "Calculators", entityType: "calculator", keywords: ["tpd", "turns", "utilization", "efficiency"], rank: 70 },
  // ── Community ──
  { title: "Community Jobs Board", description: "Free industry job postings — no account required", href: "/jobs", category: "Community", entityType: "forum", keywords: ["jobs", "job board", "hiring", "employment", "career", "attendant", "manager", "technician"], rank: 85 },
  { title: "Community Hub", description: "Discussion, events, success stories", href: "/community", category: "Community", entityType: "forum", keywords: ["community", "forum", "discussion", "events"], rank: 70 },
  // ── Learn ──
  { title: "Blog & Resources", description: "Deep dives on owning, buying, financing, operating", href: "/blog", category: "Learn", entityType: "blog", keywords: ["blog", "articles", "guides", "tutorials", "education", "research"], rank: 85 },
  { title: "Forensic Investor Academy", description: "Premium course: how to acquire laundromats safely", href: "/academy", category: "Learn", entityType: "course", keywords: ["academy", "course", "education", "forensic", "investor", "training"], rank: 80 },
  { title: "Help Center", description: "FAQs, support articles, getting-started guides", href: "/help-center", category: "Learn", entityType: "article", keywords: ["help", "support", "faq", "questions", "guide"], rank: 75 },
  // ── Account / Pricing ──
  { title: "Pricing Plans", description: "Free, Starter, Pro & Enterprise tiers", href: "/pricing", category: "Account", entityType: "page", keywords: ["pricing", "plans", "subscription", "free", "starter", "pro", "enterprise", "cost"], rank: 85 },
  { title: "Referral Program", description: "Earn recurring commissions on paid subscriptions", href: "/referral-program", category: "Account", entityType: "page", keywords: ["referral", "affiliate", "commission", "rewards", "earn"], rank: 60 },
  { title: "About WashBizHub", description: "Our mission: empower laundromat operators with data", href: "/about-us", category: "Company", entityType: "page", keywords: ["about", "mission", "team", "company"], rank: 50 },
  // ── The Buyer's Gauntlet — paid deliverables & buyer flow ──
  { title: "Deal Simulator", description: "Project NOI, DSCR & payback before you buy — free", href: "/simulator", category: "Underwriting", entityType: "calculator", keywords: ["simulator", "deal simulator", "noi", "dscr", "payback", "cash flow", "proforma", "underwrite", "model", "scenario"], rank: 95 },
  { title: "Acquisition Memo", description: "Investment-grade 15-section deal memo + PDF", href: "/acquisition-memo", category: "Underwriting", entityType: "page", keywords: ["acquisition memo", "investment memo", "deal memo", "due diligence", "memo", "15 section", "pdf report", "investment grade"], rank: 92 },
  { title: "SBA Lender Pack", description: "Bank-ready loan packet — 5-yr proforma, DSCR, SBA 7(a) eligibility", href: "/sba-lender-pack", category: "Underwriting", entityType: "page", keywords: ["sba", "lender pack", "loan packet", "proforma", "dscr", "7a", "bank ready", "underwriting"], rank: 88 },
  { title: "WashBizHub Consultation", description: "Authoritative BUY / HOLD / AVOID verdict on your deal — included with Pro", href: "/washbizhub-consulting", category: "Underwriting", entityType: "page", keywords: ["consultation", "consult", "consulting", "ai consultant", "verdict", "buy hold avoid", "advisor", "second opinion", "recommendation", "deal review", "expert"], rank: 86 },
  { title: "Buyer Bundle", description: "Acquisition Memo + SBA Pack together — save $59", href: "/buyer-bundle", category: "Underwriting", entityType: "page", keywords: ["buyer bundle", "bundle", "memo plus sba", "save", "deal package"], rank: 84 },
  { title: "Landlord Prospectus", description: "Hand-touched anchor-tenant lease case for your landlord", href: "/landlord-prospectus", category: "Acquisitions", entityType: "page", keywords: ["landlord", "prospectus", "lease", "anchor tenant", "demographic", "negotiation", "hand touched"], rank: 78 },
  { title: "Project Binder", description: "Founder co-authored deal package + intake & revision calls", href: "/project-binder", category: "Acquisitions", entityType: "page", keywords: ["project binder", "deal package", "founder", "binder", "co-authored", "concierge"], rank: 74 },
  { title: "Deal Alerts", description: "Get emailed when a new listing matches your buy box", href: "/deal-alerts", category: "Acquisitions", entityType: "page", keywords: ["deal alerts", "buy box", "listing alerts", "email alerts", "saved search", "new deals"], rank: 80 },
  { title: "Hood Report", description: "Free ZIP-level market intel + weekly digest", href: "/hood-report", category: "Insights", entityType: "page", keywords: ["hood report", "market intel", "zip", "neighborhood", "weekly digest", "free", "market report"], rank: 82 },
  { title: "Doctrine Academy", description: "12-chapter doctrine + workshop + 1 year of Pro included", href: "/doctrine", category: "Learn", entityType: "course", keywords: ["doctrine academy", "doctrine", "course", "workshop", "underwriting templates", "academy", "training", "education"], rank: 82 },
  { title: "My Reports", description: "Your purchased memos, packs & document orders", href: "/my-reports", category: "Account", entityType: "page", keywords: ["my reports", "orders", "downloads", "purchased", "documents", "deliverables", "receipts"], rank: 70 },
  { title: "Equipment Mix Optimizer", description: "Find the washer/dryer ratio that maximizes turns", href: "/equipment-mix-optimizer", category: "Owner Tools", entityType: "calculator", keywords: ["equipment mix", "optimizer", "washer dryer ratio", "turns", "mix", "vend prices"], rank: 68 },
  // ── Equipment partners ──
  { title: "Blue Whale USA Equipment", description: "Budget commercial washers & dryers — published prices, 95% Speed Queen parts", href: "/bluewhaleusa", category: "Equipment", entityType: "equipment", keywords: ["blue whale usa", "blue whale", "bluewhale", "bluewhaleusa", "larry larsen", "budget equipment", "affordable washer", "affordable dryer", "commercial laundry equipment", "bct", "btt", "bst", "speed queen parts", "factory direct", "200g", "cheap washer", "used alternative"], rank: 88 },
  { title: "AAdvantage Equipment", description: "Premium full-service: Dexter, Continental Girbau, builds & financing", href: "/aadvantage-equipment", category: "Equipment", entityType: "equipment", keywords: ["aadvantage", "premium equipment", "dexter", "continental girbau", "maytag", "full service", "store build", "retool", "installation"], rank: 80 },
];

function scoreCatalogEntry(entry: CatalogEntry, q: string): number {
  if (!q) return entry.rank;
  const needle = q.toLowerCase().trim();
  const title = entry.title.toLowerCase();
  const desc = entry.description.toLowerCase();
  const kw = entry.keywords.join(" ").toLowerCase();
  let score = 0;
  if (title.startsWith(needle)) score += 1000;
  else if (title.includes(needle)) score += 500;
  if (entry.keywords.some((k) => k.toLowerCase() === needle)) score += 800;
  if (entry.keywords.some((k) => k.toLowerCase().startsWith(needle))) score += 400;
  if (kw.includes(needle)) score += 200;
  if (desc.includes(needle)) score += 100;
  // multi-word: every word must hit somewhere
  const words = needle.split(/\s+/).filter(Boolean);
  if (words.length > 1) {
    const haystack = `${title} ${desc} ${kw}`;
    if (words.every((w) => haystack.includes(w))) score += 300;
    else score = 0;
  }
  if (score > 0) score += entry.rank * 0.5;
  return score;
}

function getRecentSearches(): string[] {
  try {
    const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function addRecentSearch(query: string): void {
  try {
    const searches = getRecentSearches().filter((s) => s !== query);
    searches.unshift(query);
    localStorage.setItem(
      RECENT_SEARCHES_KEY,
      JSON.stringify(searches.slice(0, MAX_RECENT_SEARCHES))
    );
  } catch {}
}

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

interface GlobalSearchProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function GlobalSearch({ open: controlledOpen, onOpenChange }: GlobalSearchProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [, setLocation] = useLocation();
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? onOpenChange! : setInternalOpen;

  const debouncedQuery = useDebounce(query, 180);

  // ── Instant client-side catalog match (Google-style as-you-type) ──
  const catalogMatches = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      return [...PLATFORM_CATALOG].sort((a, b) => b.rank - a.rank).slice(0, 8);
    }
    return PLATFORM_CATALOG.map((e) => ({ entry: e, score: scoreCatalogEntry(e, trimmed) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map((x) => x.entry);
  }, [query]);

  useEffect(() => {
    setRecentSearches(getRecentSearches());
  }, [open]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen(!open);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, setOpen]);

  const {
    data: searchResults,
    isLoading: isSearching,
    isFetching,
  } = useQuery({
    queryKey: ["/api/search", debouncedQuery],
    queryFn: async () => {
      if (!debouncedQuery || debouncedQuery.length < 2) {
        return null;
      }
      const res = await apiRequest("POST", "/api/search", {
        query: debouncedQuery,
        limit: 20,
      });
      return res.json() as Promise<SearchResponse>;
    },
    enabled: debouncedQuery.length >= 2,
    staleTime: 30000,
  });

  const { data: popularSearches } = useQuery({
    queryKey: ["/api/search/popular"],
    queryFn: async () => {
      const res = await fetch("/api/search/popular?limit=8");
      if (!res.ok) return [];
      return res.json() as Promise<PopularSearch[]>;
    },
    staleTime: 60000 * 5,
  });

  const trackClickMutation = useMutation({
    mutationFn: async ({
      resultId,
      query,
      position,
    }: {
      resultId: string;
      query: string;
      position: number;
    }) => {
      await apiRequest("POST", "/api/search/click", { resultId, query, position });
    },
  });

  const handleSelect = useCallback(
    (result: SearchResult, index: number) => {
      addRecentSearch(query);
      trackClickMutation.mutate({
        resultId: result.id,
        query,
        position: index,
      });
      setOpen(false);
      setQuery("");
      if (result.url.startsWith("http")) {
        window.open(result.url, "_blank");
      } else {
        setLocation(result.url);
      }
    },
    [query, setOpen, setLocation, trackClickMutation]
  );

  const handleRecentSearch = useCallback(
    (searchQuery: string) => {
      setQuery(searchQuery);
    },
    []
  );

  const handlePopularSearch = useCallback(
    (searchQuery: string) => {
      setQuery(searchQuery);
    },
    []
  );

  const groupedResults = useMemo(() => {
    if (!searchResults?.results?.length) return {};

    const groups: Record<string, SearchResult[]> = {};
    const categoryOrder = ["page", "calculator", "resource", "article", "blog", "listing", "course", "vendor"];

    for (const result of searchResults.results) {
      const type = result.entityType || "other";
      if (!groups[type]) groups[type] = [];
      groups[type].push(result);
    }

    const sortedGroups: Record<string, SearchResult[]> = {};
    for (const category of categoryOrder) {
      if (groups[category]) {
        sortedGroups[category] = groups[category];
      }
    }
    for (const [key, value] of Object.entries(groups)) {
      if (!sortedGroups[key]) {
        sortedGroups[key] = value;
      }
    }

    return sortedGroups;
  }, [searchResults]);

  const hasResults = Object.keys(groupedResults).length > 0;
  const hasCatalogMatches = catalogMatches.length > 0;
  const showLoading = isFetching && debouncedQuery.length >= 2;
  const showEmpty = debouncedQuery.length >= 2 && !showLoading && !hasResults && !hasCatalogMatches;
  const showSuggestions = !debouncedQuery || debouncedQuery.length < 2;
  const showCatalogResults = query.trim().length > 0 && hasCatalogMatches;

  const handleCatalogSelect = useCallback(
    (entry: CatalogEntry) => {
      if (query.trim()) addRecentSearch(query.trim());
      setOpen(false);
      setQuery("");
      if (entry.href.startsWith("http")) {
        window.open(entry.href, "_blank");
      } else if (entry.href.startsWith("/api/")) {
        window.location.assign(entry.href);
      } else {
        setLocation(entry.href);
      }
    },
    [query, setOpen, setLocation]
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="overflow-hidden p-0 shadow-2xl max-w-2xl bg-[#0A1628]/97 backdrop-blur-xl border border-[#C8A661]/25 rounded-xl"
        data-testid="global-search-dialog"
      >
        <VisuallyHidden>
          <DialogTitle>Search WashBizHub</DialogTitle>
          <DialogDescription>
            Search for pages, calculators, resources, articles, listings, courses, and more
          </DialogDescription>
        </VisuallyHidden>

        <Command
          className="bg-transparent [&_[cmdk-group-heading]]:px-4 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[#C8A661]"
          shouldFilter={false}
        >
          <div className="flex items-center border-b border-white/10 px-4">
            {showLoading ? (
              <Loader2 className="mr-3 h-5 w-5 shrink-0 text-[#C8A661] animate-spin" />
            ) : (
              <Search className="mr-3 h-5 w-5 shrink-0 text-white/50" />
            )}
            <CommandInput
              placeholder="Search anything — CLEANBI, equipment, brokers, blog, jobs…"
              className="flex h-14 w-full rounded-md bg-transparent py-4 text-base text-white outline-none placeholder:text-white/40 disabled:cursor-not-allowed disabled:opacity-50 border-0 focus:ring-0"
              value={query}
              onValueChange={setQuery}
              data-testid="input-global-search"
            />
            <kbd className="hidden sm:inline-flex h-6 select-none items-center gap-1 rounded bg-white/10 px-2 font-mono text-xs text-white/60">
              ESC
            </kbd>
          </div>

          <CommandList className="max-h-[60vh] overflow-y-auto p-2">
            {showCatalogResults && (
              <CommandGroup heading="Top Matches" data-testid="catalog-matches-group">
                {catalogMatches.map((entry) => {
                  const Icon = ENTITY_ICONS[entry.entityType] || FileText;
                  const colorClass = ENTITY_COLORS[entry.entityType] || "bg-white/10 text-white/80 border-white/20";
                  return (
                    <CommandItem
                      key={`catalog-${entry.href}`}
                      value={`catalog-${entry.href}`}
                      onSelect={() => handleCatalogSelect(entry)}
                      className="flex items-start gap-3 px-3 py-3 rounded-lg cursor-pointer text-white/90 data-[selected=true]:bg-[#C8A661]/20 data-[selected=true]:text-white hover:bg-white/5 group"
                      data-testid={`catalog-result-${entry.href.replace(/[^a-z0-9]/gi, "-")}`}
                    >
                      <div className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${colorClass} border`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium truncate">{entry.title}</span>
                          {entry.href.startsWith("http") && (
                            <ExternalLink className="h-3 w-3 text-white/30 flex-shrink-0" />
                          )}
                        </div>
                        <p className="text-sm text-white/50 truncate mt-0.5 group-data-[selected=true]:text-white/70">
                          {entry.description}
                        </p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <Badge variant="outline" className={`text-xs px-1.5 py-0 h-4 ${colorClass}`}>
                            {entry.category}
                          </Badge>
                        </div>
                      </div>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            )}

            {showLoading && (
              <div className="p-4 space-y-3" data-testid="search-loading-skeleton">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-lg bg-white/10" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-3/4 bg-white/10" />
                      <Skeleton className="h-3 w-1/2 bg-white/10" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {showEmpty && (
              <CommandEmpty className="py-12 text-center" data-testid="search-empty-state">
                <div className="mx-auto w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
                  <Search className="h-8 w-8 text-white/30" />
                </div>
                <p className="text-white/60 text-sm">
                  No results found for "{debouncedQuery}"
                </p>
                <p className="text-white/40 text-xs mt-1">
                  Try different keywords or browse categories
                </p>
              </CommandEmpty>
            )}

            {showSuggestions && (
              <>
                {recentSearches.length > 0 && (
                  <CommandGroup heading="Recent Searches" data-testid="recent-searches-group">
                    {recentSearches.map((search) => (
                      <CommandItem
                        key={`recent-${search}`}
                        value={`recent-${search}`}
                        onSelect={() => handleRecentSearch(search)}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer text-white/80 data-[selected=true]:bg-[#C8A661]/20 data-[selected=true]:text-white hover:bg-white/5"
                        data-testid={`recent-search-${search}`}
                      >
                        <Clock className="h-4 w-4 text-white/40" />
                        <span className="flex-1 truncate">{search}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}

                {popularSearches && popularSearches.length > 0 && (
                  <>
                    {recentSearches.length > 0 && <CommandSeparator className="my-2 bg-white/10" />}
                    <CommandGroup heading="Popular Searches" data-testid="popular-searches-group">
                      {popularSearches.slice(0, 6).map((item) => (
                        <CommandItem
                          key={`popular-${item.query}`}
                          value={`popular-${item.query}`}
                          onSelect={() => handlePopularSearch(item.query)}
                          className="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer text-white/80 data-[selected=true]:bg-[#C8A661]/20 data-[selected=true]:text-white hover:bg-white/5"
                          data-testid={`popular-search-${item.query}`}
                        >
                          <TrendingUp className="h-4 w-4 text-[#C8A661]/70" />
                          <span className="flex-1 truncate">{item.query}</span>
                          <span className="text-xs text-white/30">{item.count} searches</span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </>
                )}

                {(recentSearches.length > 0 || (popularSearches && popularSearches.length > 0)) && (
                  <CommandSeparator className="my-2 bg-white/10" />
                )}
                {query.length === 0 && hasCatalogMatches && (
                <CommandGroup heading="Suggested" data-testid="browse-categories-group">
                  {catalogMatches.map((entry) => {
                    const CatIcon = ENTITY_ICONS[entry.entityType] || FileText;
                    return (
                      <CommandItem
                        key={`browse-${entry.href}`}
                        value={`browse-${entry.href}`}
                        onSelect={() => handleCatalogSelect(entry)}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer text-white/80 data-[selected=true]:bg-[#C8A661]/20 data-[selected=true]:text-white hover:bg-white/5"
                        data-testid={`browse-${entry.href.replace(/[^a-z0-9]/gi, "-")}`}
                      >
                        <div className="flex-shrink-0 w-8 h-8 rounded-md bg-[#C8A661]/15 border border-[#C8A661]/30 flex items-center justify-center">
                          <CatIcon className="h-4 w-4 text-[#C8A661]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">{entry.title}</div>
                          <div className="text-xs text-white/40 truncate">{entry.description}</div>
                        </div>
                        <Badge variant="outline" className="text-xs px-1.5 py-0 h-4 bg-white/5 text-white/50 border-white/10">
                          {entry.category}
                        </Badge>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
                )}

                {recentSearches.length === 0 && (!popularSearches || popularSearches.length === 0) && (
                  <div className="px-4 pb-4 pt-3 text-center">
                    <p className="text-white/40 text-xs">
                      Start typing to search across the entire platform
                    </p>
                  </div>
                )}
              </>
            )}

            {hasResults &&
              Object.entries(groupedResults).map(([type, results], groupIndex) => {
                const Icon = ENTITY_ICONS[type] || FileText;
                const label = ENTITY_LABELS[type] || type;

                return (
                  <CommandGroup
                    key={type}
                    heading={label}
                    data-testid={`search-group-${type}`}
                  >
                    {results.map((result, resultIndex) => {
                      const ResultIcon = ENTITY_ICONS[result.entityType] || FileText;
                      const colorClass = ENTITY_COLORS[result.entityType] || "bg-white/10 text-white/80 border-white/20";
                      const globalIndex =
                        Object.values(groupedResults)
                          .slice(0, groupIndex)
                          .reduce((acc, arr) => acc + arr.length, 0) + resultIndex;

                      return (
                        <CommandItem
                          key={result.id}
                          value={`${result.id}-${result.title}`}
                          onSelect={() => handleSelect(result, globalIndex)}
                          className="flex items-start gap-3 px-3 py-3 rounded-lg cursor-pointer text-white/90 data-[selected=true]:bg-[#C8A661]/20 data-[selected=true]:text-white hover:bg-white/5 group"
                          data-testid={`search-result-${result.id}`}
                        >
                          <div
                            className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${colorClass} border`}
                          >
                            <ResultIcon className="h-5 w-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className="font-medium truncate"
                                dangerouslySetInnerHTML={{
                                  __html:
                                    result.highlights?.title || result.title,
                                }}
                              />
                              {result.url.startsWith("http") && (
                                <ExternalLink className="h-3 w-3 text-white/30 flex-shrink-0" />
                              )}
                            </div>
                            {result.description && (
                              <p
                                className="text-sm text-white/50 truncate mt-0.5 group-data-[selected=true]:text-white/70"
                                dangerouslySetInnerHTML={{
                                  __html:
                                    result.highlights?.description?.slice(0, 100) ||
                                    result.description.slice(0, 100),
                                }}
                              />
                            )}
                            {result.category && (
                              <div className="flex items-center gap-2 mt-1.5">
                                <Badge
                                  variant="outline"
                                  className={`text-xs px-1.5 py-0 h-4 ${colorClass}`}
                                >
                                  {result.category}
                                </Badge>
                              </div>
                            )}
                          </div>
                        </CommandItem>
                      );
                    })}
                  </CommandGroup>
                );
              })}

            {searchResults && searchResults.totalCount > 0 && (
              <div className="px-4 py-3 text-xs text-white/40 border-t border-white/10 mt-2">
                Found {searchResults.totalCount} results in {searchResults.searchTimeMs}ms
              </div>
            )}
          </CommandList>

          <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 bg-white/5">
            <div className="flex items-center gap-4 text-xs text-white/40">
              <span className="flex items-center gap-1">
                <kbd className="h-5 min-w-[20px] inline-flex items-center justify-center rounded bg-white/10 px-1.5 font-mono text-xs">
                  ↑
                </kbd>
                <kbd className="h-5 min-w-[20px] inline-flex items-center justify-center rounded bg-white/10 px-1.5 font-mono text-xs">
                  ↓
                </kbd>
                navigate
              </span>
              <span className="flex items-center gap-1">
                <kbd className="h-5 min-w-[20px] inline-flex items-center justify-center rounded bg-white/10 px-1.5 font-mono text-xs">
                  ↵
                </kbd>
                select
              </span>
              <span className="flex items-center gap-1">
                <kbd className="h-5 min-w-[20px] inline-flex items-center justify-center rounded bg-white/10 px-1.5 font-mono text-xs">
                  esc
                </kbd>
                close
              </span>
            </div>
            <div className="text-xs text-[#C8A661]/70 font-medium">WashBizHub</div>
          </div>
        </Command>
      </DialogContent>

      <style>{`
        [cmdk-item] mark {
          background-color: rgba(200, 166, 97, 0.35);
          color: #F5E6B8;
          border-radius: 2px;
          padding: 0 2px;
          font-weight: 600;
        }
      `}</style>
    </Dialog>
  );
}

export function GlobalSearchTrigger() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-2 text-sm text-white/70 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 hover:border-white/20 transition-all duration-200 group"
        data-testid="button-global-search"
        aria-label="Open search"
      >
        <Search className="h-4 w-4" />
        <span className="hidden md:inline text-white/50">Search...</span>
        <kbd className="hidden lg:inline-flex h-5 select-none items-center gap-1 rounded bg-white/10 px-1.5 font-mono text-xs text-white/40 group-hover:bg-white/20 group-hover:text-white/60">
          <span className="text-xs">⌘</span>K
        </kbd>
      </button>
      <GlobalSearch open={open} onOpenChange={setOpen} />
    </>
  );
}
