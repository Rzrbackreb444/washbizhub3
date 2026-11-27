import { useState, useRef, useMemo } from "react";
import { Link, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  FileText, ArrowRight, WashingMachine, Wrench, DollarSign, Building2, MapPin,
  BookOpen, Star, TrendingUp, Award, Search, Clock, User, Calendar, Loader2,
  Calculator, Zap, Tag, Mail, ChevronRight, Sparkles, BarChart3, Shield, X,
  Settings, CheckCircle2
} from "lucide-react";
import { usePaginatedBlogPosts } from "@/hooks/use-blog";
import { SEO } from "@/components/SEO";
import { apiRequest } from "@/lib/queryClient";
import { markLeadCaptured, getClientId } from "@/lib/analytics";
import { useToast } from "@/hooks/use-toast";

import { defaultBlogImages, getBlogVarietyImage } from "@/lib/laundromat-images";
import { equipmentBlogs } from "@/data/equipment-blogs";

function calculateReadingTime(content: string): number {
  const text = content.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  const words = text.split(' ').filter(w => w.length > 0).length;
  return Math.max(1, Math.ceil(words / 225));
}

function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

const NEWSLETTER_THEMES = [
  { headline: "Weekly Intelligence Brief", hook: "Market trends, deal flow, and expert strategies — curated for laundromat pros.", icon: TrendingUp },
  { headline: "Equipment Insider", hook: "Price drops, new models, and maintenance secrets from factory reps.", icon: WashingMachine },
  { headline: "Funding Alerts", hook: "SBA rate changes, new lender programs, and financing tips you won't find elsewhere.", icon: DollarSign },
  { headline: "Location Opportunities", hook: "CLEANBI hot zones, market gaps, and demographic shifts that signal opportunity.", icon: MapPin },
  { headline: "Owner Playbook", hook: "Revenue-boosting tactics, cost-cutting strategies, and real P&L breakdowns.", icon: BarChart3 },
  { headline: "Startup Sprint", hook: "Step-by-step guidance for first-time buyers — from LOI to grand opening.", icon: Sparkles },
  { headline: "The Maintenance Edge", hook: "Prevent costly breakdowns with tech tips, parts alerts, and seasonal checklists.", icon: Wrench },
  { headline: "Growth Signals", hook: "Expansion timing, multi-store strategies, and WDF launch playbooks.", icon: Award },
];

const FREE_TOOLS = [
  { title: "CLEANBI Location Analysis", desc: "AI-powered 17-factor location scoring. Know if a location is viable before you invest.", href: "/cleanbi-explorer", icon: MapPin, badge: "Most Popular" },
  { title: "Business Valuation Calculator", desc: "Get an instant estimate of what your laundromat is worth using industry multiples.", href: "/calculators", icon: BarChart3, badge: "Free" },
  { title: "Funding Marketplace", desc: "Match with pre-vetted lenders. SBA loans, equipment financing, and working capital.", href: "/funding", icon: DollarSign, badge: "New" },
  { title: "AI Business Plan Generator", desc: "Generate a professional business plan in minutes with our AI-powered tool.", href: "/ai-business-plan", icon: Sparkles, badge: "Pro" },
];

export default function Blog() {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const { toast } = useToast();

  const newsletterTheme = useMemo(() => {
    const dayIndex = Math.floor(Date.now() / (1000 * 60 * 60 * 4)) % NEWSLETTER_THEMES.length;
    return NEWSLETTER_THEMES[dayIndex];
  }, []);

  const subscribeMutation = useMutation({
    mutationFn: async (emailAddr: string) => {
      const res = await apiRequest("POST", "/api/email-subscribe", {
        email: emailAddr,
        source: "blog-sidebar",
        tags: ["blog-reader"],
        interests: ["industry-news"],
        clientId: getClientId(),
      });
      const json = await res.json();
      markLeadCaptured(emailAddr);
      return json;
    },
    onSuccess: () => {
      setSubscribed(true);
      setEmail("");
      toast({ title: "You're in!", description: "Check your inbox for a welcome email." });
    },
    onError: () => {
      toast({ title: "Something went wrong", description: "Please try again.", variant: "destructive" });
    },
  });
  const { data: blogData, isLoading, isError } = usePaginatedBlogPosts({
    page: currentPage,
    limit: 12,
    category: selectedCategory || undefined,
    search: debouncedSearch || undefined,
  });
  const posts = blogData?.posts || [];
  const pagination = blogData?.pagination;
  const [, setLocation] = useLocation();

  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      setDebouncedSearch(value);
      setCurrentPage(1);
    }, 400);
  };

  const { data: tagCounts = [] } = useQuery<{ tag: string; count: number }[]>({
    queryKey: ["/api/blog/tags"],
  });

  const { data: rawStateGuides = [] } = useQuery<{ state: string; region: string; count: number; guides: any[] }[]>({
    queryKey: ["/api/blog/states"],
  });

  const stateGuides = rawStateGuides.filter((s, index, self) => self.findIndex(x => x.state === s.state) === index);
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : "https://washbizhub.com";

  const CATEGORY_ICONS: Record<string, typeof BookOpen> = {
    "Operations": Settings,
    "Marketing": TrendingUp,
    "Maintenance": Wrench,
    "Finance": DollarSign,
    "Growth": BarChart3,
    "Partners": Star,
  };

  const categories = ["Operations", "Marketing", "Maintenance", "Finance", "Growth", "Partners"];

  // Show top 16 content tags (skip generic volume tags that don't add value as filters)
  const DISPLAY_TAGS = ["startup", "equipment", "financing", "operations", "valuation", "selling",
    "buying", "marketing", "due-diligence", "sba-loan", "wash-dry-fold", "city-guide",
    "real-estate", "insurance", "lease", "2026"];
  const topTags = tagCounts
    .filter(t => DISPLAY_TAGS.includes(t.tag))
    .sort((a, b) => DISPLAY_TAGS.indexOf(a.tag) - DISPLAY_TAGS.indexOf(b.tag));

  const TAG_LABELS: Record<string, string> = {
    "startup": "Startup", "equipment": "Equipment", "financing": "Financing",
    "operations": "Operations", "valuation": "Valuation", "selling": "Selling",
    "buying": "Buying", "marketing": "Marketing", "due-diligence": "Due Diligence",
    "sba-loan": "SBA Loans", "wash-dry-fold": "Wash-Dry-Fold", "city-guide": "City Guides",
    "real-estate": "Real Estate", "insurance": "Insurance", "lease": "Lease",
    "2026": "2026 Guides",
  };

  const filteredPosts = selectedTag
    ? posts.filter(post => Array.isArray(post.tags) && (post.tags as string[]).includes(selectedTag))
    : posts;

  const seoKeywords = [
    "laundromat industry news", "laundromat business tips", "how to run a laundromat blog",
    "coin laundry tips", "laundromat operations guide", "laundromat profitability strategies",
    "laundromat marketing ideas", "laundromat maintenance tips", "laundromat industry trends",
    "commercial laundry blog", "laundromat owner resources", "laundry business insights"
  ];

  const blogFaqs = [
    { question: "Where can I find laundromat industry news?", answer: "WashBizHub's blog publishes regular laundromat industry news covering equipment innovations, market trends, regulatory updates, and business strategies. We aggregate insights from the WashBizHub-member Facebook group: WashBizHub — Laundromat Owners, Techs, Investors & Pros and industry experts to keep you informed." },
    { question: "What topics does the WashBizHub blog cover?", answer: "The WashBizHub blog covers operations optimization, marketing strategies, equipment maintenance, financial management, growth tactics, industry trends, technology adoption (IoT, AI), and success stories from top-performing laundromats." },
    { question: "How often is new laundromat content published?", answer: "WashBizHub publishes fresh laundromat content weekly, including expert articles, industry analysis, how-to guides, and case studies. Pro members get access to exclusive deep-dive content." },
    { question: "What makes WashBizHub different from other laundromat blogs?", answer: "WashBizHub combines expert-written content with AI-powered tools, data-driven insights from the industry's largest community, and practical resources like calculators, CLEANBI scoring, and equipment databases." },
  ];

  const blogSchema = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "name": "WashBizHub Laundromat Blog",
    "description": "Expert articles on laundromat profitability, operations, maintenance, growth strategies, and industry trends.",
    "url": `${baseUrl}/blog`,
    "publisher": {
      "@type": "Organization",
      "name": "WashBizHub",
      "logo": { "@type": "ImageObject", "url": `${baseUrl}/washbizhub-logo.png` }
    },
    "inLanguage": "en-US"
  };

  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": "Latest Laundromat Articles",
    "numberOfItems": posts.length,
    "itemListElement": posts.slice(0, 10).map((post, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "item": {
        "@type": "BlogPosting",
        "headline": post.title,
        "description": (post.excerpt || "").substring(0, 150),
        "url": `${baseUrl}/blog/${post.slug || post.id}`,
        "author": { "@type": "Organization", "name": "WashBizHub" },
        "datePublished": post.datePublished || post.createdAt || new Date().toISOString(),
        "articleSection": post.category
      }
    }))
  };

  const pillarArticles = [
    {
      href: "/blog/commercial-laundry-equipment-guide-dexter-continental-speed-queen-2025",
      image: "/blog-images/aadvantage-dexter-dryer.jpg",
      alt: "Commercial laundry equipment guide - Dexter vs Continental vs Speed Queen comparison",
      badge: "Equipment",
      title: "Commercial Laundry Equipment Guide 2025: Dexter vs Continental vs Speed Queen",
      excerpt: "Complete comparison of top commercial laundry brands with pricing, warranties, technology, and expert recommendations.",
      readTime: "15 min read",
      testId: "card-pillar-equipment"
    },
    {
      href: "/blog/how-to-start-laundromat-business-2025-complete-guide",
      image: "/blog-images/modern-laundromat-interior.png",
      alt: "How to start a laundromat business 2025 - complete startup guide",
      badge: "Startup",
      title: "How to Start a Laundromat Business in 2025: Complete Step-by-Step Guide",
      excerpt: "From market research to grand opening. Costs, financing, equipment, and location analysis for new investors.",
      readTime: "12 min read",
      testId: "card-pillar-startup"
    },
    {
      href: "/blog/laundromat-equipment-financing-guide-2025",
      image: "/blog-images/dexter-laundromat-equipment.jpg",
      alt: "Laundromat equipment financing guide 2025 - SBA loans and leasing",
      badge: "Financing",
      title: "Laundromat Equipment Financing Guide 2025: SBA Loans & Best Rates",
      excerpt: "Complete financing guide with SBA loans, equipment leasing, qualification requirements, and current interest rates.",
      readTime: "10 min read",
      testId: "card-pillar-financing"
    }
  ];

  const featuredPost = currentPage === 1 ? filteredPosts[0] : null;
  const remainingPosts = currentPage === 1 ? filteredPosts.slice(1) : filteredPosts;

  return (
    <>
      <SEO
        title="Laundromat Blog — Guides from a 3rd-Generation Pro"
        description="Laundromat buying guides, ROI breakdowns, equipment reviews, and operational tips. Written by Nick Kremers for the 80,000+ member WashBizHub community."
        keywords={seoKeywords}
        canonicalUrl="/blog"
        ogType="website"
        structuredData={[blogSchema, itemListSchema]}
        speakableSelectors={["h1", ".blog-post-title", "[data-testid='text-blog-title']"]}
        author={{ name: "Nick Kremers", expertise: "Founder & Laundromat Industry Expert", credentials: "Third-generation laundromat professional, WashBizHub-member Facebook group leader, CLEANBI methodology creator" }}
        faqs={[
          { question: "Where can I learn about the laundromat industry?", answer: "WashBizHub's blog covers laundromat industry news, startup guides, equipment reviews, financial analysis, marketing strategies, and operational tips. Expert content written by Nick Kremers and updated weekly." },
          { question: "How do I start a laundromat business?", answer: "Start with our comprehensive size guides covering laundromats from under 1,500 to 15,000+ square feet. Each guide includes equipment lists, startup costs, ROI projections, and financing options. Visit WashBizHub's blog for the complete series." },
          { question: "What size laundromat should I open?", answer: "The ideal laundromat size depends on your market, budget, and goals. Small (under 2,000 sq ft) laundromats start at $150K-250K, while large (5,000+ sq ft) operations can exceed $1M but generate higher returns. Our size guide series covers all 9 size categories." }
        ]}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Blog", url: "/blog" }
        ]}
      />

      <div className="min-h-screen bg-white">
        {/* Hero Section */}
        <div className="relative overflow-hidden border-b border-[#E2E8F0]" style={{ background: "linear-gradient(135deg, #EFF5FA 0%, #FAFCFE 50%, #F0F7FF 100%)" }}>
          <div className="relative max-w-7xl mx-auto px-4 pt-8 pb-6">
            <div className="text-center mb-7">
              <div className="inline-flex items-center gap-2 bg-[#2BB5B2]/8 border border-[#2BB5B2]/20 rounded-full px-4 py-1.5 text-xs font-semibold text-[#2BB5B2] tracking-widest uppercase mb-4">
                <BookOpen className="h-3 w-3" />
                Industry Intelligence Hub
              </div>
              <h1 className="text-3xl md:text-5xl font-black text-[#1D3461] mb-2.5 tracking-tight" data-testid="text-blog-title">
                Laundromat <span className="text-[#2BB5B2]">Intelligence</span>
              </h1>
              <p className="text-base text-[#1D3461]/65 max-w-2xl mx-auto" data-testid="text-blog-subtitle">
                Expert guides, market analysis, and actionable strategies from the industry's largest community
              </p>
            </div>

            {/* Search Bar */}
            <div className="max-w-xl mx-auto mb-5">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1D3461]/40" />
                <Input
                  placeholder="Search guides, tips, and industry insights..."
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="pl-11 h-11 bg-white border border-[#E2E8F0] text-[#1D3461] placeholder:text-[#1D3461]/35 text-sm rounded-xl focus:border-[#2BB5B2]/50 focus:ring-0"
                  data-testid="input-search"
                />
              </div>
            </div>

            {/* Category Pills */}
            <div className="flex flex-wrap justify-center gap-2 mb-3">
              <Button
                variant={selectedCategory === null && !selectedTag ? "default" : "ghost"}
                size="sm"
                onClick={() => { setSelectedCategory(null); setSelectedTag(null); setCurrentPage(1); }}
                className={selectedCategory === null && !selectedTag
                  ? "bg-[#C8A661] text-[#1D3461] font-semibold"
                  : "text-[#1D3461]/65"}
                data-testid="filter-all"
              >
                All {pagination ? `(${pagination.total})` : ""}
              </Button>
              {categories.map(cat => {
                const CatIcon = CATEGORY_ICONS[cat] || BookOpen;
                return (
                  <Button
                    key={cat}
                    variant={selectedCategory === cat ? "default" : "ghost"}
                    size="sm"
                    onClick={() => { setSelectedCategory(selectedCategory === cat ? null : cat); setSelectedTag(null); setCurrentPage(1); }}
                    className={selectedCategory === cat
                      ? "bg-[#C8A661] text-[#1D3461] font-semibold"
                      : "text-[#1D3461]/65"}
                    data-testid={`filter-${cat.toLowerCase()}`}
                  >
                    <CatIcon className="w-3.5 h-3.5 mr-1" />
                    {cat}
                  </Button>
                );
              })}
            </div>

            {/* Tag Cloud */}
            {topTags.length > 0 && (
              <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                {topTags.map(t => (
                  <button
                    key={t.tag}
                    onClick={() => {
                      setSelectedTag(selectedTag === t.tag ? null : t.tag);
                      setSelectedCategory(null);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-all border ${
                      selectedTag === t.tag
                        ? "bg-[#C8A661] text-[#1D3461] border-[#C8A661]"
                        : "bg-[#F1F5F9] text-[#1D3461]/60 border-[#E2E8F0] hover:border-[#2BB5B2]/40 hover:text-[#1D3461]"
                    }`}
                    data-testid={`tag-filter-${t.tag}`}
                  >
                    <Tag className="h-2.5 w-2.5" />
                    {TAG_LABELS[t.tag] || t.tag}
                    <span className="opacity-60">({t.count})</span>
                  </button>
                ))}
              </div>
            )}

            {/* Active filter banner */}
            {selectedTag && (
              <div className="mt-3 flex items-center justify-center gap-2">
                <span className="text-[#1D3461]/40 text-xs">Filtering by tag:</span>
                <Badge className="no-default-hover-elevate no-default-active-elevate bg-[#C8A661]/15 text-[#C8A661] border-[#C8A661]/25 text-xs">
                  {TAG_LABELS[selectedTag] || selectedTag}
                </Badge>
                <button onClick={() => setSelectedTag(null)} className="text-[#1D3461]/40 hover:text-[#1D3461]/70 transition-colors">
                  <X className="h-3.5 w-3.5" />
                </button>
                <Link href={`/blog/tag/${selectedTag}`}>
                  <span className="text-[#2BB5B2] text-xs hover:underline cursor-pointer">View full archive →</span>
                </Link>
              </div>
            )}
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 py-10">

          {/* Featured Hero Post */}
          {!searchQuery && !selectedCategory && featuredPost && (
            <section className="mb-14" data-testid="section-featured-hero">
              <Link href={`/blog/${featuredPost.slug || featuredPost.id}`}>
                <div className="group relative rounded-2xl overflow-hidden cursor-pointer border border-[#E2E8F0]">
                  <div className="relative h-[320px] md:h-[420px] bg-[#F1F5F9]">
                    <img
                      src={featuredPost.featuredImage || getBlogVarietyImage(0).src}
                      alt={featuredPost.featuredImageAlt || featuredPost.title}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      loading="eager"
                      decoding="async"
                      onError={(e) => { (e.target as HTMLImageElement).src = getBlogVarietyImage(0).src; }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1D3461]/90 via-[#1D3461]/60 to-[#1D3461]/20" />
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10">
                    <div className="flex items-center gap-3 mb-3">
                      <Badge className="bg-[#C8A661] text-[#1D3461] font-bold">{featuredPost.category || "Featured"}</Badge>
                      <span className="text-white/70 text-sm flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {(featuredPost as any).readingTime || 5} min read
                      </span>
                    </div>
                    <h2 className="text-2xl md:text-4xl font-black text-white mb-3 max-w-3xl group-hover:text-[#C8A661] transition-colors leading-tight" data-testid="text-hero-title">
                      {featuredPost.title}
                    </h2>
                    <p className="text-white/75 text-base md:text-lg max-w-2xl line-clamp-2 mb-4">
                      {featuredPost.excerpt || ""}
                    </p>
                    <div className="flex items-center gap-4 text-sm text-white/60">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-[#C8A661]/20 flex items-center justify-center">
                          <User className="h-3.5 w-3.5 text-[#C8A661]" />
                        </div>
                        <span>{featuredPost.authorName || "Nick Kremers"}</span>
                      </div>
                      {(featuredPost.datePublished || featuredPost.createdAt) && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDate(featuredPost.datePublished || featuredPost.createdAt)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            </section>
          )}

          {/* Featured Pillar Guides */}
          {!searchQuery && !selectedCategory && (
            <section className="mb-14">
              <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C8A661] to-[#8B7355] flex items-center justify-center">
                    <Award className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-[#1D3461]">Essential Guides</h2>
                    <p className="text-[#1D3461]/45 text-sm">In-depth expert guides for buyers, owners & investors</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {pillarArticles.map((article) => (
                  <Link key={article.testId} href={article.href}>
                    <Card className="group relative overflow-hidden bg-white border-[#E2E8F0] hover:border-[#C8A661]/40 transition-all duration-300 h-full cursor-pointer" data-testid={article.testId}>
                      <div className="relative h-44 overflow-hidden bg-[#F1F5F9]">
                        <img
                          src={article.image}
                          alt={article.alt}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          loading="lazy"
                          decoding="async"
                          onError={(e) => { (e.target as HTMLImageElement).src = '/blog-images/modern-laundromat-interior.png'; }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#1D3461]/60 via-[#1D3461]/20 to-transparent" />
                        <Badge className="absolute top-3 right-3 bg-[#C8A661] text-[#1D3461] font-bold text-xs">
                          <Star className="h-2.5 w-2.5 mr-1 fill-current" /> Featured
                        </Badge>
                      </div>
                      <CardContent className="p-5">
                        <Badge variant="outline" className="mb-2 text-[#C8A661] border-[#C8A661]/25 text-xs">{article.badge}</Badge>
                        <h3 className="text-base font-bold text-[#1D3461] mb-2 group-hover:text-[#2BB5B2] transition-colors line-clamp-2">
                          {article.title}
                        </h3>
                        <p className="text-[#1D3461]/50 text-sm line-clamp-2 mb-3">{article.excerpt}</p>
                        <div className="flex items-center justify-between text-xs text-[#1D3461]/35">
                          <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {article.readTime}</span>
                          <span className="text-[#2BB5B2] font-semibold flex items-center gap-1">Read <ChevronRight className="h-3 w-3" /></span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* City Startup Guides Showcase */}
          {!searchQuery && !selectedCategory && !selectedTag && stateGuides.length > 0 && (
            <section className="mb-14" data-testid="section-browse-states">
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] overflow-hidden">
                <div className="px-6 pt-6 pb-4 border-b border-[#E2E8F0]">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C8A661] to-[#8B7355] flex items-center justify-center">
                        <MapPin className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-[#1D3461]">City Startup Guides</h2>
                        <p className="text-[#1D3461]/50 text-sm">10,000+ word deep dives — costs, regulations, neighborhoods & more</p>
                      </div>
                    </div>
                    <Badge className="bg-[#C8A661]/15 text-[#C8A661] border-[#C8A661]/25 text-xs no-default-active-elevate">
                      {stateGuides.reduce((sum: number, s: any) => sum + Number(s.count), 0)} Guides across {stateGuides.length} States
                    </Badge>
                  </div>
                </div>

                <div className="px-6 py-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {stateGuides.map((s: any) => (
                      <Link key={s.state} href={`/blog/state/${s.state.toLowerCase()}`}>
                        <div
                          className="group flex items-center gap-3 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#2BB5B2]/30 hover:bg-[#EFF9F9] transition-all duration-300 px-4 py-3 cursor-pointer"
                          data-testid={`state-card-${s.state}`}
                        >
                          <div className="w-8 h-8 rounded-lg bg-[#2BB5B2]/10 flex items-center justify-center flex-shrink-0 group-hover:bg-[#2BB5B2]/20 transition-colors">
                            <MapPin className="h-4 w-4 text-[#2BB5B2]" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-[#1D3461] font-semibold text-sm group-hover:text-[#2BB5B2] transition-colors">{s.state}</div>
                            <div className="text-[#1D3461]/40 text-xs">{s.count} {Number(s.count) === 1 ? 'guide' : 'guides'} — {s.region || 'US'}</div>
                          </div>
                          <ChevronRight className="h-4 w-4 text-[#1D3461]/20 group-hover:text-[#2BB5B2] transition-colors flex-shrink-0" />
                        </div>
                      </Link>
                    ))}
                  </div>

                  {stateGuides.length > 0 && stateGuides.some((s: any) => s.guides?.length > 0) && (
                    <div className="mt-5 pt-5 border-t border-[#E2E8F0]">
                      <h3 className="text-[#1D3461]/50 text-xs font-semibold uppercase tracking-wider mb-3">Popular City Guides</h3>
                      <div className="flex flex-wrap gap-2">
                        {stateGuides
                          .flatMap((s: any) => (s.guides || []).map((g: any) => ({ ...g, stateName: s.state })))
                          .slice(0, 18)
                          .map((g: any, i: number) => (
                            <Link key={g.slug || i} href={`/blog/${g.slug || g.id}`}>
                              <Badge
                                className="bg-[#F1F5F9] text-[#1D3461]/65 border-[#E2E8F0] cursor-pointer text-xs py-1.5 px-3 hover:bg-[#2BB5B2]/10 hover:text-[#2BB5B2] hover:border-[#2BB5B2]/25 transition-all"
                                data-testid={`city-badge-${i}`}
                              >
                                {g.city || g.title?.match(/in\s+(.+?)(?:,|\s*$)/)?.[1] || g.title?.substring(0, 25)}
                              </Badge>
                            </Link>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Two-Column: Posts + Sidebar */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

            {/* Main Content Column */}
            <div className="lg:col-span-2">

              {/* Equipment Buying Guides */}
              {!searchQuery && !selectedCategory && (
                <section className="mb-12">
                  <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                    <div className="flex items-center gap-3">
                      <WashingMachine className="h-5 w-5 text-[#C8A661]" />
                      <h2 className="text-lg font-bold text-[#1D3461]">Equipment Buying Guides</h2>
                    </div>
                    <Link href="/equipment/blog">
                      <Button variant="ghost" size="sm" className="text-[#1D3461]/50" data-testid="link-view-all-equipment-guides">
                        View All <ArrowRight className="ml-1 h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {equipmentBlogs.slice(0, 6).map((blog, index) => (
                      <Link key={blog.slug} href={`/equipment/blog/${blog.slug}`}>
                        <div className="group relative rounded-xl overflow-hidden h-32 bg-[#F1F5F9] cursor-pointer border border-[#E2E8F0]" data-testid={`card-equipment-guide-${index}`}>
                          <img
                            src={blog.featuredImage}
                            alt={blog.title}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 opacity-80 group-hover:opacity-100"
                            loading="lazy"
                            decoding="async"
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#1D3461]/70 via-[#1D3461]/30 to-transparent" />
                          <div className="absolute bottom-0 left-0 right-0 p-3">
                            <h3 className="text-white font-semibold text-xs line-clamp-2">{blog.title.split(':')[0]}</h3>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              {/* All Articles Section */}
              <section>
                {!searchQuery && !selectedCategory && (
                  <div className="flex items-center gap-3 mb-6">
                    <FileText className="h-5 w-5 text-[#C8A661]" />
                    <h2 className="text-lg font-bold text-[#1D3461]">Latest Articles</h2>
                    <div className="flex-1 h-px bg-[#E2E8F0]" />
                    <span className="text-[#1D3461]/35 text-sm">{posts.length} articles</span>
                  </div>
                )}

                {isLoading ? (
                  <div className="space-y-4">
                    {[1,2,3,4].map(i => (
                      <div key={i} className="flex gap-4 bg-[#F8FAFC] rounded-xl p-4 border border-[#E2E8F0]">
                        <Skeleton className="h-28 w-40 rounded-lg bg-[#E2E8F0] flex-shrink-0" />
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-4 w-20 bg-[#E2E8F0]" />
                          <Skeleton className="h-5 w-full bg-[#E2E8F0]" />
                          <Skeleton className="h-4 w-3/4 bg-[#E2E8F0]" />
                          <Skeleton className="h-3 w-1/3 bg-[#E2E8F0]" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : isError ? (
                  <Card className="bg-[#F8FAFC] border-[#E2E8F0]" data-testid="blog-error-state">
                    <CardContent className="py-16 text-center">
                      <FileText className="h-12 w-12 text-[#1D3461]/20 mx-auto mb-4" />
                      <p className="text-[#1D3461]/55 text-lg mb-4">Unable to load articles</p>
                      <Button variant="outline" onClick={() => window.location.reload()} data-testid="button-blog-retry">
                        Retry
                      </Button>
                    </CardContent>
                  </Card>
                ) : (filteredPosts.length === 0 || (searchQuery || selectedCategory ? filteredPosts : remainingPosts).length === 0) ? (
                  <Card className="bg-[#F8FAFC] border-[#E2E8F0]">
                    <CardContent className="py-16 text-center">
                      <FileText className="h-12 w-12 text-[#1D3461]/20 mx-auto mb-4" />
                      <p className="text-[#1D3461]/40 text-lg">
                        {searchQuery || selectedCategory ? "No articles match your search." : "No articles published yet."}
                      </p>
                      {(searchQuery || selectedCategory) && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-4 border-[#E2E8F0] text-[#1D3461]/50"
                          onClick={() => { handleSearchChange(""); setSelectedCategory(null); setCurrentPage(1); }}
                          data-testid="button-clear-filters"
                        >
                          Clear Filters
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {(searchQuery || selectedCategory ? filteredPosts : remainingPosts).map((post, postIndex) => {
                      const varietyImage = getBlogVarietyImage(postIndex + 1);
                      const featuredImage = post.featuredImage || varietyImage.src;
                      const imageAlt = post.featuredImageAlt || varietyImage.alt;
                      const readTime = (post as any).readingTime || 5;
                      const pubDate = formatDate(post.datePublished || post.createdAt);
                      const authorName = post.authorName || "Nick Kremers";
                      const wordCount = (post as any).wordCount || 0;

                      return (
                        <Link key={post.id} href={`/blog/${post.slug || post.id}`}>
                          <div
                            className="group flex flex-col sm:flex-row gap-4 rounded-xl bg-white hover:bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#2BB5B2]/20 transition-all duration-300 overflow-hidden cursor-pointer p-3"
                            data-testid={`card-post-${post.id}`}
                          >
                            <div className="relative w-full sm:w-44 h-36 sm:h-28 rounded-lg overflow-hidden flex-shrink-0 bg-[#F1F5F9]">
                              <img
                                src={featuredImage}
                                alt={imageAlt}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                loading="lazy"
                                decoding="async"
                                onError={(e) => { (e.target as HTMLImageElement).src = varietyImage.src; }}
                              />
                            </div>
                            <div className="flex-1 min-w-0 flex flex-col justify-center py-1">
                              <div className="flex items-center gap-2 mb-1.5">
                                <Badge variant="outline" className="text-[#C8A661] border-[#C8A661]/25 text-xs py-0 h-5">{post.category}</Badge>
                                <span className="text-[#1D3461]/30 text-xs flex items-center gap-1"><Clock className="h-2.5 w-2.5" />{readTime} min</span>
                              </div>
                              <h3 className="text-[#1D3461] font-bold text-sm sm:text-base mb-1 line-clamp-2 group-hover:text-[#2BB5B2] transition-colors" data-testid={`text-title-${post.id}`}>
                                {post.title}
                              </h3>
                              <p className="text-[#1D3461]/45 text-xs sm:text-sm line-clamp-2 mb-2">
                                {post.excerpt || ""}
                              </p>
                              <div className="flex items-center gap-3 text-xs text-[#1D3461]/30 mb-1.5">
                                <span className="flex items-center gap-1">
                                  <User className="h-2.5 w-2.5" />
                                  {authorName.includes("Nick") ? "Nick Kremers" : authorName}
                                </span>
                                {pubDate && (
                                  <span className="flex items-center gap-1">
                                    <Calendar className="h-2.5 w-2.5" />
                                    {pubDate}
                                  </span>
                                )}
                                {wordCount > 500 && (
                                  <span>{Math.round(wordCount / 1000)}K+ words</span>
                                )}
                              </div>
                              {/* Tag badges */}
                              {Array.isArray(post.tags) && (post.tags as string[]).filter(t => DISPLAY_TAGS.includes(t)).length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {(post.tags as string[]).filter(t => DISPLAY_TAGS.includes(t)).slice(0, 4).map(t => (
                                    <button
                                      key={t}
                                      onClick={e => { e.preventDefault(); e.stopPropagation(); setSelectedTag(t); setSelectedCategory(null); }}
                                      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-medium border transition-colors ${
                                        selectedTag === t
                                          ? "bg-[#C8A661] text-[#1D3461] border-[#C8A661]"
                                          : "bg-[#F1F5F9] text-[#1D3461]/45 border-[#E2E8F0] hover:border-[#2BB5B2]/30 hover:text-[#1D3461]/70"
                                      }`}
                                      data-testid={`post-tag-${t}`}
                                    >
                                      {TAG_LABELS[t] || t}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}

                {pagination && pagination.totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-8">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!pagination.hasPrev}
                      onClick={() => { setCurrentPage(p => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                      className="border-[#E2E8F0] text-[#1D3461]/55 disabled:opacity-30"
                      data-testid="button-prev-page"
                    >
                      Previous
                    </Button>
                    {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                      .filter(p => p === 1 || p === pagination.totalPages || Math.abs(p - currentPage) <= 2)
                      .reduce<(number | string)[]>((acc, p, idx, arr) => {
                        if (idx > 0 && p - (arr[idx - 1] as number) > 1) acc.push("...");
                        acc.push(p);
                        return acc;
                      }, [])
                      .map((p, idx) =>
                        typeof p === "string" ? (
                          <span key={`ellipsis-${idx}`} className="text-[#1D3461]/30 px-1">...</span>
                        ) : (
                          <Button
                            key={p}
                            variant={p === currentPage ? "default" : "outline"}
                            size="sm"
                            onClick={() => { setCurrentPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                            className={p === currentPage
                              ? "bg-[#C8A661] text-[#1D3461] font-bold"
                              : "border-[#E2E8F0] text-[#1D3461]/55"}
                            data-testid={`button-page-${p}`}
                          >
                            {p}
                          </Button>
                        )
                      )}
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!pagination.hasNext}
                      onClick={() => { setCurrentPage(p => p + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                      className="border-[#E2E8F0] text-[#1D3461]/55 disabled:opacity-30"
                      data-testid="button-next-page"
                    >
                      Next
                    </Button>
                  </div>
                )}
                {pagination && (
                  <div className="text-center mt-3 text-[#1D3461]/25 text-xs">
                    Page {pagination.page} of {pagination.totalPages} ({pagination.total} articles)
                  </div>
                )}
              </section>
            </div>

            {/* Sidebar */}
            <aside className="lg:col-span-1 space-y-6">

              {/* Newsletter Signup — Rotating Topics */}
              <div className="rounded-xl bg-gradient-to-br from-[#C8A661]/10 to-[#C8A661]/5 border border-[#C8A661]/20 p-5" data-testid="section-newsletter">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-[#C8A661]/15 flex items-center justify-center">
                    <newsletterTheme.icon className="h-4 w-4 text-[#C8A661]" />
                  </div>
                  <h3 className="text-[#1D3461] font-bold text-sm">{newsletterTheme.headline}</h3>
                </div>
                <p className="text-[#1D3461]/50 text-xs mb-4 leading-relaxed">
                  {newsletterTheme.hook}
                </p>
                {subscribed ? (
                  <div className="text-center py-4">
                    <CheckCircle2 className="h-7 w-7 text-[#C8A661] mx-auto mb-2" />
                    <p className="text-[#1D3461]/80 text-sm font-medium mb-1">You're on the list!</p>
                    <p className="text-[#1D3461]/35 text-xs">First edition arrives this week.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Input
                      placeholder="your@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter' && email.includes('@') && email.includes('.')) subscribeMutation.mutate(email); }}
                      className="h-9 bg-white border-[#E2E8F0] text-[#1D3461] placeholder:text-[#1D3461]/30 text-sm"
                      data-testid="input-newsletter-email"
                    />
                    <Button
                      className="w-full font-semibold"
                      style={{ background: "#C8A661", color: "#1D3461" }}
                      size="sm"
                      disabled={subscribeMutation.isPending || !email.includes('@') || !email.includes('.')}
                      onClick={() => subscribeMutation.mutate(email)}
                      data-testid="button-subscribe"
                    >
                      {subscribeMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : null}
                      Subscribe Free
                    </Button>
                    <p className="text-[#1D3461]/30 text-xs text-center">Join 80,000+ laundromat pros. Unsubscribe anytime.</p>
                  </div>
                )}
              </div>

              {/* Free Tools */}
              <div className="rounded-xl bg-white border border-[#E2E8F0] p-5" data-testid="section-free-tools">
                <div className="flex items-center gap-2 mb-4">
                  <Zap className="h-4 w-4 text-[#C8A661]" />
                  <h3 className="text-[#1D3461] font-bold text-sm">Free Tools & Resources</h3>
                </div>
                <div className="space-y-3">
                  {FREE_TOOLS.map((tool, i) => (
                    <Link key={i} href={tool.href}>
                      <div className="flex items-start gap-3 group cursor-pointer py-2 hover-elevate rounded-lg px-2 -mx-2" data-testid={`tool-card-${i}`}>
                        <div className="w-8 h-8 rounded-lg bg-[#C8A661]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <tool.icon className="h-4 w-4 text-[#C8A661]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[#1D3461] text-xs font-medium group-hover:text-[#2BB5B2] transition-colors">{tool.title}</span>
                            <Badge className="text-[9px] py-0 h-4 bg-[#F1F5F9] text-[#1D3461]/45 border-0">{tool.badge}</Badge>
                          </div>
                          <p className="text-[#1D3461]/35 text-xs line-clamp-2 mt-0.5">{tool.desc}</p>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Industry Stats */}
              <div className="rounded-xl bg-white border border-[#E2E8F0] p-5">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="h-4 w-4 text-[#C8A661]" />
                  <h3 className="text-[#1D3461] font-bold text-sm">By the Numbers</h3>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="text-center bg-[#F8FAFC] rounded-lg p-3">
                    <div className="text-[#1D3461] font-bold text-lg">80,000+</div>
                    <div className="text-[#1D3461]/35 text-xs">Community Members</div>
                  </div>
                  <div className="text-center bg-[#F8FAFC] rounded-lg p-3">
                    <div className="text-[#1D3461] font-bold text-lg">{posts.length || "50"}+</div>
                    <div className="text-[#1D3461]/35 text-xs">Expert Articles</div>
                  </div>
                  <div className="text-center bg-[#F8FAFC] rounded-lg p-3">
                    <div className="text-[#1D3461] font-bold text-lg">80+</div>
                    <div className="text-[#1D3461]/35 text-xs">Free Calculators</div>
                  </div>
                  <div className="text-center bg-[#F8FAFC] rounded-lg p-3">
                    <div className="text-[#1D3461] font-bold text-lg">50</div>
                    <div className="text-[#1D3461]/35 text-xs">States Covered</div>
                  </div>
                </div>
              </div>

              {/* CLEANBI CTA */}
              <Link href="/cleanbi-explorer">
                <div className="rounded-xl bg-gradient-to-br from-[#EFF9F9] to-[#F0F7FF] border border-[#2BB5B2]/20 p-5 hover-elevate cursor-pointer" data-testid="sidebar-cleanbi-cta">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield className="h-5 w-5 text-[#2BB5B2]" />
                    <span className="text-[#2BB5B2] font-bold text-xs uppercase tracking-wider">CLEANBI</span>
                  </div>
                  <h4 className="text-[#1D3461] font-bold text-sm mb-1">Score Any Location Free</h4>
                  <p className="text-[#1D3461]/45 text-xs mb-3">
                    17-factor AI analysis tells you if a laundromat location will succeed. Instant results.
                  </p>
                  <div className="flex items-center gap-1 text-[#2BB5B2] text-xs font-semibold">
                    Try It Free <ArrowRight className="h-3 w-3" />
                  </div>
                </div>
              </Link>

              {/* Marketplace CTA */}
              <Link href="/classifieds">
                <div className="rounded-xl bg-white border border-[#E2E8F0] p-5 hover-elevate cursor-pointer" data-testid="sidebar-marketplace-cta">
                  <div className="flex items-center gap-2 mb-2">
                    <Building2 className="h-4 w-4 text-[#1D3461]/45" />
                    <h4 className="text-[#1D3461] font-bold text-sm">Laundromats for Sale</h4>
                  </div>
                  <p className="text-[#1D3461]/35 text-xs mb-2">Browse verified listings from across the US</p>
                  <span className="text-[#2BB5B2] text-xs font-medium flex items-center gap-1">Browse Now <ChevronRight className="h-3 w-3" /></span>
                </div>
              </Link>
            </aside>
          </div>

          {/* FAQ Section */}
          <section className="mt-14 max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold text-[#1D3461] mb-6" style={{ fontFamily: 'Bebas Neue' }}>
              Frequently Asked Questions
            </h2>
            <div className="space-y-4">
              {blogFaqs.map((faq, index) => (
                <div
                  key={index}
                  className="border border-[#E2E8F0] rounded-xl p-5 bg-white hover:border-[#2BB5B2]/30 transition-colors"
                >
                  <h3 className="font-semibold text-base text-[#1D3461] mb-2">
                    {faq.question}
                  </h3>
                  <p className="text-[#1D3461]/55 text-sm leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

function wordCountSummary(posts: any[]): string {
  const total = posts.reduce((sum: number, p: any) => sum + (p.wordCount || 0), 0);
  if (total > 1000) return ` \u2022 ${Math.round(total / 1000)}K+ words`;
  return "";
}