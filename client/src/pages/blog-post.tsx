import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useParams, Link, useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft, Calendar, User, Clock, BookOpen, ChevronDown, ChevronUp,
  List, CheckCircle2, MapPin, Ruler, ArrowRight,
  ChevronRight, Facebook, Linkedin, Copy, Check, Mail, BarChart2,
  WashingMachine, DollarSign, Shield, Landmark, Building2, CreditCard, Banknote
} from "lucide-react";
import { SiX } from "react-icons/si";
import { useBlogPost, useBlogPosts } from "@/hooks/use-blog";
import { trackPartnerClick } from "@/lib/track-click";
import { SEO } from "@/components/SEO";
import { resolveAuthor, authorPersonSchema as authorPersonSchema_ } from "@shared/authors";
import DOMPurify from "dompurify";
import { defaultBlogImages } from "@/lib/laundromat-images";
import { apiRequest } from "@/lib/queryClient";
import {
  extractHeadings, extractFaqFromContent, injectHeadingIds,
  cleanBlogContent, calculateReadingTime, countWords
} from "@/lib/blog-utils";
import {
  SIZE_GUIDE_SERIES, CITY_GUIDE_SERIES, TOPICAL_GUIDE_SERIES,
  isSizeGuidePost, isCityGuidePost, isTopicalGuidePost
} from "@/data/blog-series";
import { scorePartnerCtas, buildPostContext, getSidebarCta } from "@/lib/blog-partner-ctas";
import { StickyCTABar } from "@/components/StickyCTABar";
import { BlogEmailCapture } from "@/components/BlogEmailCapture";
import BlogFeedback from "@/components/blog/BlogFeedback";
import RelatedPostsSmart from "@/components/blog/RelatedPostsSmart";
import BlogInlineCTA from "@/components/blog/BlogInlineCTA";
import { CleanbiSampleReportModal } from "@/components/CleanbiSampleReportModal";
import OperatorTakeaways from "@/components/blog/OperatorTakeaways";
import { CITY_MARKET_DATA } from "@/data/city-market-data";
import { COMMUNITY } from "@/lib/community-constants";
import communityBanner from "@assets/Washbizhub_Laundromat_Marketplace_&_Resources_1775638181676.png";

const nickAuthorImage = "/blog-images/nick-kremers-author.jpg";

function ReadingProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docHeight > 0 ? Math.min((scrollTop / docHeight) * 100, 100) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="fixed top-0 left-0 right-0 z-[100] h-0.5 bg-transparent">
      <div
        className="h-full bg-[#C8A661] transition-[width] duration-100"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

function ShareButtons({ title, url, direction = "horizontal" }: { title: string; url: string; direction?: "horizontal" | "vertical" }) {
  const [copied, setCopied] = useState(false);
  const encodedTitle = encodeURIComponent(title);
  const encodedUrl = encodeURIComponent(url);

  const copyLink = () => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isVertical = direction === "vertical";
  const containerClass = isVertical
    ? "flex flex-col items-center gap-1"
    : "flex items-center gap-1";

  const shareLinks = [
    { href: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`, icon: <SiX className="h-3.5 w-3.5" />, label: "Share on X", testId: "x" },
    { href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, icon: <Facebook className="h-3.5 w-3.5" />, label: "Share on Facebook", testId: "facebook" },
    { href: `https://www.linkedin.com/shareArticle?mini=true&url=${encodedUrl}&title=${encodedTitle}`, icon: <Linkedin className="h-3.5 w-3.5" />, label: "Share on LinkedIn", testId: "linkedin" },
    { href: `mailto:?subject=${encodedTitle}&body=Check out this article: ${encodedUrl}`, icon: <Mail className="h-3.5 w-3.5" />, label: "Share via email", testId: "email" },
  ];

  return (
    <div className={containerClass} data-testid="share-buttons">
      {!isVertical && <span className="text-white/30 text-xs mr-1">Share</span>}
      {shareLinks.map((link) => (
        <a key={link.testId} href={link.href} target={link.testId !== "email" ? "_blank" : undefined} rel={link.testId !== "email" ? "noopener noreferrer" : undefined} title={link.label} data-testid={`link-share-${link.testId}`}>
          <Button size="icon" variant="ghost" className="text-white/40 hover:text-white/80" data-testid={`button-share-${link.testId}`} aria-label="Button">
            {link.icon}
          </Button>
        </a>
      ))}
      <Button size="icon" variant="ghost" className="text-white/40 hover:text-white/80" onClick={copyLink} data-testid="button-copy-link" aria-label="Confirm">
        {copied ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
      </Button>
    </div>
  );
}

function FloatingShareBar({ title, url }: { title: string; url: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 400);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <div
      className="hidden xl:flex fixed left-[max(1rem,calc(50%-40rem))] top-1/3 z-50 flex-col items-center gap-1 rounded-xl border border-white/5 bg-[#0A1628]/90 backdrop-blur-sm p-1.5 shadow-lg transition-opacity duration-300"
      data-testid="floating-share-bar"
    >
      <span className="text-white/25 text-[9px] font-medium uppercase tracking-widest mb-0.5">Share</span>
      <ShareButtons title={title} url={url} direction="vertical" />
    </div>
  );
}

export default function BlogPost() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { data: post, isLoading, error } = useBlogPost(params.id || "");
  const { data: allPosts = [] } = useBlogPosts();
  const [tocExpanded, setTocExpanded] = useState(false);
  const [activeHeading, setActiveHeading] = useState("");
  const [miniAddr, setMiniAddr] = useState("");
  const articleRef = useRef<HTMLElement>(null);
  const contentBodyRef = useRef<HTMLDivElement>(null);
  const [ctaPortals, setCtaPortals] = useState<Array<{ container: HTMLElement; position: 1 | 2 }>>([]);
  const [sampleModalOpen, setSampleModalOpen] = useState(false);

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : "https://washbizhub.com";

  useEffect(() => {
    if (!post) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveHeading(entry.target.id);
          }
        }
      },
      { rootMargin: '-80px 0px -70% 0px', threshold: 0 }
    );
    const headingElements = document.querySelectorAll('[data-testid="content-body"] h2, [data-testid="content-body"] h3');
    headingElements.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [post]);

  useEffect(() => {
    if (!post?.slug) return;
    const match = CITY_GUIDE_SERIES.find(g => g.slug === post.slug);
    if (!match) return;
    const STATE_ABBREV: Record<string, string> = {
      "Alabama": "AL", "Alaska": "AK", "Arizona": "AZ", "Arkansas": "AR", "California": "CA",
      "Colorado": "CO", "Connecticut": "CT", "Delaware": "DE", "Florida": "FL", "Georgia": "GA",
      "Hawaii": "HI", "Idaho": "ID", "Illinois": "IL", "Indiana": "IN", "Iowa": "IA",
      "Kansas": "KS", "Kentucky": "KY", "Louisiana": "LA", "Maine": "ME", "Maryland": "MD",
      "Massachusetts": "MA", "Michigan": "MI", "Minnesota": "MN", "Mississippi": "MS", "Missouri": "MO",
      "Montana": "MT", "Nebraska": "NE", "Nevada": "NV", "New Hampshire": "NH", "New Jersey": "NJ",
      "New Mexico": "NM", "New York": "NY", "North Carolina": "NC", "North Dakota": "ND", "Ohio": "OH",
      "Oklahoma": "OK", "Oregon": "OR", "Pennsylvania": "PA", "Rhode Island": "RI", "South Carolina": "SC",
      "South Dakota": "SD", "Tennessee": "TN", "Texas": "TX", "Utah": "UT", "Vermont": "VT",
      "Virginia": "VA", "Washington": "WA", "West Virginia": "WV", "Wisconsin": "WI", "Wyoming": "WY",
      "District of Columbia": "DC"
    };
    const stateCode = STATE_ABBREV[match.state] || match.state;
    const metas: HTMLMetaElement[] = [];
    const addMeta = (name: string, content: string) => {
      const el = document.createElement("meta");
      el.setAttribute("name", name);
      el.setAttribute("content", content);
      document.head.appendChild(el);
      metas.push(el);
    };
    addMeta("geo.region", `US-${stateCode}`);
    addMeta("geo.placename", `${match.city}, ${match.state}`);
    return () => { metas.forEach(m => m.remove()); };
  }, [post]);

  // Inject inline CLEANBI CTAs via DOM portals after paragraphs 3 and 7.
  // The content div is rendered as a single whole (no HTML string splitting) so
  // nested article/section/div structures are never fragmented.  After React
  // paints, we find the Nth <p> element in the live DOM tree, create an empty
  // <div> container immediately after it, and render a React portal into that
  // container.  Cleanup removes the containers on unmount or content change.
  useEffect(() => {
    const el = contentBodyRef.current;
    if (!el) return;

    // querySelectorAll returns all <p> descendants in document order, regardless
    // of nesting depth — safe for article/section wrapped content.
    const paragraphs = Array.from(el.querySelectorAll("p"));
    const inserted: HTMLElement[] = [];

    const insertAfter = (para: Element, position: 1 | 2) => {
      const container = document.createElement("div");
      para.after(container);
      inserted.push(container);
      setCtaPortals(prev => [...prev, { container, position }]);
    };

    if (paragraphs[2]) insertAfter(paragraphs[2], 1); // after paragraph 3
    if (paragraphs[6]) insertAfter(paragraphs[6], 2); // after paragraph 7

    return () => {
      inserted.forEach(c => c.remove());
      setCtaPortals([]);
    };
  // Depend on post?.content (raw, available above hooks) rather than the
  // derived processedContent, which is declared below the hook declarations
  // and would cause a temporal-dead-zone ReferenceError at runtime.
  // Semantically equivalent: content changes iff post.content changes.
  }, [post?.content]);

  const relatedPosts = (() => {
    if (!post || !allPosts.length) return [];
    const storedIds = Array.isArray(post.relatedPosts) ? (post.relatedPosts as string[]) : [];
    if (storedIds.length >= 2) {
      const fromDb = storedIds
        .map(id => allPosts.find(p => p.id === id))
        .filter(Boolean) as typeof allPosts;
      if (fromDb.length >= 2) return fromDb.slice(0, 3);
    }
    const myTags = new Set(Array.isArray(post.tags) ? (post.tags as string[]) : []);
    const postKeywords = new Set([
      ...(Array.isArray(post.metaKeywords) ? (post.metaKeywords as string[]) : []),
      ...(Array.isArray(post.focusKeyphrases) ? (post.focusKeyphrases as string[]) : []),
      post.category || ""
    ].map(k => k.toLowerCase().trim()).filter(Boolean));
    const scored = allPosts
      .filter(p => p.id !== post.id && p.published)
      .map(p => {
        let score = 0;
        if (p.category === post.category) score += 3;
        if (p.subcategory && p.subcategory === post.subcategory) score += 2;
        const theirTags = Array.isArray(p.tags) ? (p.tags as string[]) : [];
        for (const t of theirTags) if (myTags.has(t)) score += 2;
        const pKeywords = [
          ...(Array.isArray(p.metaKeywords) ? (p.metaKeywords as string[]) : []),
          ...(Array.isArray(p.focusKeyphrases) ? (p.focusKeyphrases as string[]) : [])
        ].map(k => k.toLowerCase().trim());
        for (const kw of pKeywords) if (postKeywords.has(kw)) score += 1;
        return { post: p, score };
      })
      .filter(s => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map(s => s.post);
    if (scored.length < 3) {
      const ids = new Set(scored.map(p => p.id));
      const fallback = allPosts
        .filter(p => p.id !== post.id && !ids.has(p.id) && p.category === post.category)
        .slice(0, 3 - scored.length);
      return [...scored, ...fallback];
    }
    return scored;
  })();

  const handleCtaClick = async () => {
    if (post?.id) {
      try { await apiRequest("POST", `/api/blog/${post.id}/track-conversion`); } catch {}
    }
    setLocation("/cleanbi-explorer");
  };

  const handleAadvantageClick = async () => {
    trackPartnerClick('aadvantage', `blog-${post?.slug || 'unknown'}`);
    if (post?.id) {
      try { await apiRequest("POST", `/api/blog/${post.id}/track-conversion`, { type: "aadvantage" }); } catch {}
    }
  };

  const nickArticleCount = allPosts.filter(p => {
    const name = p.authorName || "WashBizHub Research Team";
    return name === "Nick" || name === "Nick Kremers" || name === "WashBizHub Research Team" || name === "Nick @ WashBizHub";
  }).length;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#09152B] py-16">
        <div className="max-w-3xl mx-auto px-4">
          <Skeleton className="h-4 w-24 mb-8 bg-white/10" />
          <Skeleton className="h-10 w-full mb-3 bg-white/10" />
          <Skeleton className="h-4 w-64 mb-12 bg-white/10" />
          <Skeleton className="h-[500px] w-full bg-white/10 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-screen bg-[#09152B] py-20">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <BookOpen className="h-12 w-12 text-white/10 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-3" data-testid="text-not-found">Post Not Found</h1>
          <p className="text-white/40 mb-8 text-sm">The article you're looking for doesn't exist or has been moved.</p>
          <Link href="/blog">
            <Button variant="outline" className="border-white/20 text-white" data-testid="button-back-to-blog">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Blog
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const postContent = post.content || "";
  const processedContent = injectHeadingIds(cleanBlogContent(postContent, post.title || ""));
  const postExcerpt = post.excerpt || postContent.replace(/<[^>]*>/g, '').substring(0, 160);
  const authorName = post.authorName || "WashBizHub Research Team";
  const metaKeywordsList = Array.isArray(post.metaKeywords) ? post.metaKeywords : [];

  const categoryImage = defaultBlogImages[post.category || ""] || defaultBlogImages.default;
  const featuredImage = post.featuredImage || categoryImage.src;
  const featuredImageAlt = post.featuredImageAlt || categoryImage.alt;

  const readingTime = calculateReadingTime(postContent);
  const wordCount = countWords(postContent);
  const headings = extractHeadings(postContent);
  const extractedFaqs = extractFaqFromContent(postContent);

  const focusKeyphrases = Array.isArray(post.focusKeyphrases) ? post.focusKeyphrases as string[] : [];
  const allKeywords = Array.from(new Set([...metaKeywordsList, ...focusKeyphrases]));

  const resolvedAuthor = resolveAuthor(authorName);
  const isNickAuthor = resolvedAuthor.slug === "nick-kremers";
  const authorInfo = {
    name: resolvedAuthor.name,
    expertise: resolvedAuthor.jobTitle,
    credentials: resolvedAuthor.longBio,
  };

  const canonicalSlug = post.slug || post.id;
  const canonicalUrl = `${baseUrl}/blog/${canonicalSlug}`;
  const publishDate = (post.datePublished || post.createdAt || new Date().toISOString()).toString();
  const modifiedDate = (post.dateModified || post.updatedAt || publishDate).toString();

  const authorPersonSchema = authorPersonSchema_(resolvedAuthor, baseUrl);
  // Founder of WashBizHub is always Nick — never bind to per-post author or
  // we'd misattribute the company on Larry-authored (or any non-Nick) posts.
  const founderPersonSchema = authorPersonSchema_(resolveAuthor("Nick Kremers"), baseUrl);

  const publisherOrgSchema = {
    "@type": "Organization",
    "name": "WashBizHub",
    "url": "https://washbizhub.com",
    "logo": { "@type": "ImageObject", "url": `${baseUrl}/washbizhub-logo.png`, "width": 400, "height": 60 },
    "description": "The #1 laundromat business intelligence platform. Built for the WashBizHub-member Facebook group: WashBizHub — Laundromat Owners, Techs, Investors & Pros.",
    "foundingDate": "2024",
    "founder": founderPersonSchema,
    "sameAs": ["https://washbizhub.com", "https://www.facebook.com/groups/thelaundromat"],
    "knowsAbout": ["Laundromat Business Intelligence", "CLEANBI Location Scoring", "Laundromat Valuation", "Commercial Laundry Equipment", "Laundromat Investment Analysis"]
  };

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": post.metaTitle || post.title,
    "name": post.title,
    "description": post.metaDescription || postExcerpt,
    "image": { "@type": "ImageObject", "url": featuredImage.startsWith('http') ? featuredImage : `${baseUrl}${featuredImage}`, "width": 1200, "height": 630 },
    "author": authorPersonSchema,
    "publisher": publisherOrgSchema,
    "datePublished": publishDate,
    "dateModified": modifiedDate,
    "mainEntityOfPage": { "@type": "WebPage", "@id": canonicalUrl },
    "articleSection": post.category || "Industry",
    "keywords": allKeywords.join(", "),
    "wordCount": wordCount,
    "inLanguage": "en-US",
    "isAccessibleForFree": true,
    "about": { "@type": "Thing", "name": "Laundromat Business", "sameAs": "https://en.wikipedia.org/wiki/Laundromat" },
    "speakable": { "@type": "SpeakableSpecification", "cssSelector": [".expert-insight", ".pro-tip", "h1", "h2", ".faq-answer"] },
    "mentions": [
      { "@type": "Organization", "name": "AAdvantage Laundry Systems", "url": "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry", "description": "Factory-direct commercial laundry equipment supplier." },
      { "@type": "Organization", "name": "ATMDepot", "url": "https://atmdepot.com/laundromat", "description": "ATM placement and purchase partner for laundromats." },
      { "@type": "Organization", "name": "WashBizHub", "url": "https://washbizhub.com", "description": "The #1 laundromat business intelligence platform." }
    ],
    "citation": [
      { "@type": "CreativeWork", "name": "WashBizHub Laundromat Locator", "url": "https://washbizhub.com/cleanbi-map" },
      { "@type": "CreativeWork", "name": "WashBizHub CLEANBI Location Intelligence", "url": "https://washbizhub.com/cleanbi-explorer" },
      { "@type": "CreativeWork", "name": "WashBizHub Funding Wizard", "url": "https://washbizhub.com/funding-wizard" }
    ],
    "copyrightYear": new Date(publishDate).getFullYear() || 2026,
    "copyrightHolder": publisherOrgSchema,
    "isPartOf": { "@type": "Blog", "name": "WashBizHub Blog — Laundromat Industry Intelligence", "url": `${baseUrl}/blog`, "publisher": publisherOrgSchema },
    "reviewedBy": { "@type": "Person", "name": "Nick Kremers", "url": `${baseUrl}/author-nick-kremers`, "jobTitle": "Third-Generation Laundromat Professional" }
  };

  const cityGuideMatch = post.slug ? CITY_GUIDE_SERIES.find(g => g.slug === post.slug) : null;

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": cityGuideMatch ? [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": baseUrl },
      { "@type": "ListItem", "position": 2, "name": "Blog", "item": `${baseUrl}/blog` },
      { "@type": "ListItem", "position": 3, "name": `${cityGuideMatch.state} Laundromat Guides`, "item": `${baseUrl}/blog/state/${cityGuideMatch.state.toLowerCase()}` },
      { "@type": "ListItem", "position": 4, "name": `${cityGuideMatch.city}, ${cityGuideMatch.state}`, "item": canonicalUrl }
    ] : [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": baseUrl },
      { "@type": "ListItem", "position": 2, "name": "Blog", "item": `${baseUrl}/blog` },
      { "@type": "ListItem", "position": 3, "name": post.title, "item": canonicalUrl }
    ]
  };

  const cityServiceSchema = cityGuideMatch ? {
    "@context": "https://schema.org", "@type": "Service",
    "name": `Laundromat Startup Consulting — ${cityGuideMatch.city}, ${cityGuideMatch.state}`,
    "description": `Expert guidance for starting a laundromat in ${cityGuideMatch.city}, ${cityGuideMatch.state}.`,
    "provider": publisherOrgSchema,
    "areaServed": { "@type": "City", "name": cityGuideMatch.city, "containedInPlace": { "@type": "State", "name": cityGuideMatch.state } },
    "serviceType": "Laundromat Business Intelligence", "url": canonicalUrl,
    "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD", "description": "Free laundromat market analysis and startup guide" }
  } : null;

  const faqSchema = extractedFaqs.length > 0 ? {
    "@context": "https://schema.org", "@type": "FAQPage",
    "mainEntity": extractedFaqs.map(faq => ({ "@type": "Question", "name": faq.question, "acceptedAnswer": { "@type": "Answer", "text": faq.answer } }))
  } : null;

  const sizeGuideMatch = post.slug ? SIZE_GUIDE_SERIES.find(g => g.slug === post.slug) : null;
  const sizeGuideHowToSchema = sizeGuideMatch ? {
    "@context": "https://schema.org", "@type": "HowTo",
    "name": `How to Start a ${sizeGuideMatch.label} Laundromat`,
    "description": post.metaDescription || `Complete step-by-step guide to starting a ${sizeGuideMatch.label} laundromat in 2026.`,
    "totalTime": "P120D",
    "estimatedCost": { "@type": "MonetaryAmount", "currency": "USD", "value": "150000-600000" },
    "step": [
      { "@type": "HowToStep", "position": 1, "name": "Analyze Market Viability", "text": `Research demographics and competition for a ${sizeGuideMatch.label} laundromat using CLEANBI location scoring.` },
      { "@type": "HowToStep", "position": 2, "name": "Plan Equipment Layout", "text": `Design an optimal equipment mix for ${sizeGuideMatch.label} of space.` },
      { "@type": "HowToStep", "position": 3, "name": "Secure Financing", "text": `Apply for SBA loans, equipment financing, or investor funding.` },
      { "@type": "HowToStep", "position": 4, "name": "Purchase Equipment", "text": `Get factory-direct commercial washers and dryers from AAdvantage Laundry Systems.` },
      { "@type": "HowToStep", "position": 5, "name": "Build Out and Launch", "text": `Complete renovations, install equipment, and execute your grand opening marketing plan.` }
    ],
    "tool": [
      { "@type": "HowToTool", "name": "WashBizHub CLEANBI Location Scoring", "url": "https://washbizhub.com/cleanbi-explorer" },
      { "@type": "HowToTool", "name": "WashBizHub Business Calculators", "url": "https://washbizhub.com/calculators" }
    ],
    "supply": [{ "@type": "HowToSupply", "name": "Commercial Laundry Equipment from AAdvantage Laundry Systems", "url": "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" }],
    "author": authorPersonSchema
  } : null;

  const howToSchema = cityGuideMatch ? {
    "@context": "https://schema.org", "@type": "HowTo",
    "name": `How to Start a Laundromat in ${cityGuideMatch.city}, ${cityGuideMatch.state}`,
    "description": post.metaDescription || `Complete guide to opening a laundromat in ${cityGuideMatch.city}, ${cityGuideMatch.state}.`,
    "totalTime": "P90D",
    "estimatedCost": { "@type": "MonetaryAmount", "currency": "USD", "value": "200000-500000" },
    "step": [
      { "@type": "HowToStep", "position": 1, "name": "Research the Local Market", "text": `Analyze ${cityGuideMatch.city}'s demographics and competition using CLEANBI location scoring.` },
      { "@type": "HowToStep", "position": 2, "name": "Secure Financing", "text": `Apply for SBA loans, equipment financing, or investor funding.` },
      { "@type": "HowToStep", "position": 3, "name": "Find the Right Location", "text": `Scout high-traffic areas in ${cityGuideMatch.city} with strong renter populations.` },
      { "@type": "HowToStep", "position": 4, "name": "Obtain Licenses and Permits", "text": `Apply for all required ${cityGuideMatch.state} business licenses and local permits.` },
      { "@type": "HowToStep", "position": 5, "name": "Purchase Equipment", "text": `Get factory-direct commercial washers and dryers from AAdvantage Laundry Systems.` },
      { "@type": "HowToStep", "position": 6, "name": "Build Out and Launch", "text": `Complete renovations, install equipment, and launch in ${cityGuideMatch.city}.` }
    ],
    "tool": [
      { "@type": "HowToTool", "name": "WashBizHub CLEANBI Location Scoring", "url": "https://washbizhub.com/cleanbi-explorer" },
      { "@type": "HowToTool", "name": "WashBizHub Funding Wizard", "url": "https://washbizhub.com/funding-wizard" }
    ],
    "supply": [
      { "@type": "HowToSupply", "name": "Commercial Laundry Equipment from AAdvantage Laundry Systems", "url": "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" },
      { "@type": "HowToSupply", "name": "ATM Machine from ATMDepot", "url": "https://atmdepot.com/laundromat" }
    ],
    "author": authorPersonSchema
  } : null;

  const webSiteSchema = {
    "@context": "https://schema.org", "@type": "WebSite",
    "name": "WashBizHub", "alternateName": "WashBizHub.com - The #1 Laundromat Business Platform",
    "url": "https://washbizhub.com", "publisher": publisherOrgSchema,
    "potentialAction": { "@type": "SearchAction", "target": "https://washbizhub.com/blog?search={search_term_string}", "query-input": "required name=search_term_string" }
  };

  if (cityGuideMatch && articleSchema) {
    articleSchema["spatialCoverage"] = {
      "@type": "Place", "name": `${cityGuideMatch.city}, ${cityGuideMatch.state}`,
      "address": { "@type": "PostalAddress", "addressLocality": cityGuideMatch.city, "addressRegion": cityGuideMatch.state, "addressCountry": "US" }
    };
  }

  const structuredDataArray: any[] = [articleSchema, breadcrumbSchema, webSiteSchema, { "@context": "https://schema.org", "@type": "Organization", ...publisherOrgSchema }];
  if (faqSchema) structuredDataArray.push(faqSchema);
  if (howToSchema) structuredDataArray.push(howToSchema);
  if (sizeGuideHowToSchema) structuredDataArray.push(sizeGuideHowToSchema);
  if (cityServiceSchema) structuredDataArray.push(cityServiceSchema);
  if ((post as any).schemaMarkup && typeof (post as any).schemaMarkup === 'object') {
    const stored = (post as any).schemaMarkup;
    if (stored['@graph'] && Array.isArray(stored['@graph'])) {
      for (const item of stored['@graph']) {
        if (item['@type'] === 'LocalBusiness' || item['@type'] === 'HowTo') {
          structuredDataArray.push({ "@context": "https://schema.org", ...item });
        }
      }
    }
  }

  const formatDate = (date: string | Date | null | undefined) => {
    if (!date) return "Recently";
    const d = new Date(date);
    if (isNaN(d.getTime())) return "Recently";
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const shareUrl = typeof window !== 'undefined' ? window.location.href : canonicalUrl;

  return (
    <>
      <ReadingProgressBar />
      <FloatingShareBar title={post.title} url={shareUrl} />

      <SEO
        title={`${post.metaTitle || post.title} — WashBizHub`}
        description={post.metaDescription || postExcerpt}
        keywords={allKeywords.length > 0 ? allKeywords : [post.category || "laundromat", "business"]}
        canonicalUrl={`/blog/${canonicalSlug}`}
        structuredData={structuredDataArray}
        ogImage={post.ogImage || (featuredImage.startsWith('http') ? featuredImage : undefined) || "/og-image.png"}
        ogType="article"
        author={authorInfo}
        datePublished={publishDate}
        dateModified={modifiedDate}
        articleSection={post.category}
        speakableSelectors={["h1", "[data-testid='text-post-title']", "[data-testid='content-body']"]}
        breadcrumbs={cityGuideMatch ? [
          { name: "Home", url: "/" }, { name: "Blog", url: "/blog" },
          { name: `${cityGuideMatch.state} Guides`, url: `/blog/state/${cityGuideMatch.state.toLowerCase()}` },
          { name: `${cityGuideMatch.city}`, url: `/blog/${canonicalSlug}` }
        ] : [
          { name: "Home", url: "/" }, { name: "Blog", url: "/blog" },
          { name: post.title, url: `/blog/${canonicalSlug}` }
        ]}
      />

      <div className="min-h-screen bg-[#09152B]">

        {/* Header */}
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-8 pb-4">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-white/30 mb-6" data-testid="nav-breadcrumbs">
            <Link href="/" className="hover:text-white/50 transition-colors">Home</Link>
            <span>/</span>
            <Link href="/blog" className="hover:text-white/50 transition-colors">Blog</Link>
            {cityGuideMatch && (
              <>
                <span>/</span>
                <Link href={`/blog/state/${cityGuideMatch.state.toLowerCase()}`} className="hover:text-white/50 transition-colors">{cityGuideMatch.state}</Link>
              </>
            )}
            <span>/</span>
            <span className="text-white/50 line-clamp-1">{cityGuideMatch ? cityGuideMatch.city : post.title}</span>
          </nav>

          {post.category && (
            <Badge className="bg-[#C8A661]/15 text-[#C8A661] border border-[#C8A661]/20 mb-4 text-xs font-semibold uppercase tracking-wider no-default-hover-elevate no-default-active-elevate" data-testid="badge-category">
              {post.category}
            </Badge>
          )}

          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-5 leading-tight tracking-tight" data-testid="text-post-title" itemProp="name">
            {post.title}
          </h1>

          <div className="flex items-center gap-3 mb-8" data-testid="author-line">
            {isNickAuthor ? (
              <Link href="/author-nick-kremers" data-testid="link-author-avatar" aria-label={`About the author: ${authorInfo.name}`}>
                <img src={nickAuthorImage} alt={authorInfo.name} className="w-10 h-10 rounded-full object-cover object-[center_30%] border border-white/10 hover-elevate" loading="eager" />
              </Link>
            ) : (
              <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center"><User className="h-5 w-5 text-white/40" /></div>
            )}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                {isNickAuthor ? (
                  <Link href="/author-nick-kremers" className="text-white text-sm font-medium hover:text-[#C8A661] transition-colors" data-testid="link-text-author">
                    {authorInfo.name}
                  </Link>
                ) : (
                  <span className="text-white text-sm font-medium" data-testid="text-author">{authorInfo.name}</span>
                )}
                {isNickAuthor && <span className="text-white/20 text-xs">Third-Gen Laundromat Pro</span>}
              </div>
              <div className="flex items-center gap-3 text-white/30 text-xs mt-0.5">
                <time dateTime={publishDate} className="flex items-center gap-1" data-testid="text-date">
                  <Calendar className="w-3 h-3" />
                  {formatDate(post.datePublished || post.createdAt)}
                </time>
                <span className="flex items-center gap-1" data-testid="text-reading-time">
                  <Clock className="w-3 h-3" />
                  {readingTime} min read
                </span>
                {(() => {
                  const pub = new Date(publishDate).getTime();
                  const mod = new Date(modifiedDate).getTime();
                  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
                  if (!isFinite(pub) || !isFinite(mod) || mod - pub <= SEVEN_DAYS_MS) return null;
                  return (
                    <span className="text-[#C8A661]/50" data-testid="text-updated">Updated {formatDate(modifiedDate)}</span>
                  );
                })()}
                {(post as any).factCheckedBy && (
                  <span className="text-[#C8A661]/60 flex items-center gap-1" data-testid="text-fact-checked">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#C8A661]/60" />
                    Fact-checked by {(post as any).factCheckedBy}
                    {(post as any).factCheckedAt ? ` · ${formatDate((post as any).factCheckedAt)}` : ""}
                  </span>
                )}
              </div>
            </div>
            <div className="ml-auto xl:hidden">
              <ShareButtons title={post.title} url={shareUrl} />
            </div>
          </div>
        </div>

        {/* Featured Image */}
        <div className="max-w-4xl mx-auto px-4 sm:px-6 mb-10">
          <div className="relative rounded-xl overflow-hidden aspect-[2/1] bg-[#0A1628]">
            <img
              src={featuredImage}
              alt={featuredImageAlt}
              className="w-full h-full object-cover"
              loading="eager"
              decoding="async"
              data-testid="img-featured"
              itemProp="image"
              onError={(e) => { (e.target as HTMLImageElement).src = categoryImage.src; }}
            />
          </div>
        </div>

        <article className="max-w-7xl mx-auto px-4 sm:px-6" ref={articleRef} itemScope itemType="https://schema.org/Article">
          <meta itemProp="headline" content={post.metaTitle || post.title} />
          <meta itemProp="datePublished" content={publishDate} />
          <meta itemProp="dateModified" content={modifiedDate} />
          <meta itemProp="wordCount" content={String(wordCount)} />
          <meta itemProp="inLanguage" content="en-US" />

          <div className="grid grid-cols-1 xl:grid-cols-[1fr_260px] gap-12 max-w-5xl mx-auto">

            {/* Main Content */}
            <div className="min-w-0 max-w-3xl">

              {/* Mobile TOC */}
              {headings.length >= 3 && (
                <div className="xl:hidden border border-white/5 rounded-lg mb-8" data-testid="card-toc-mobile">
                  <button
                    onClick={() => setTocExpanded(!tocExpanded)}
                    className="flex items-center justify-between w-full text-left px-4 py-3"
                    data-testid="button-toggle-toc"
                  >
                    <div className="flex items-center gap-2 text-white/70 text-sm font-medium">
                      <List className="h-4 w-4 text-[#C8A661]" />
                      Table of Contents
                    </div>
                    {tocExpanded ? <ChevronUp className="h-4 w-4 text-white/20" /> : <ChevronDown className="h-4 w-4 text-white/20" />}
                  </button>
                  {tocExpanded && (
                    <nav aria-label="Table of contents" className="px-4 pb-3 space-y-0.5">
                      {headings.map((heading, i) => (
                        <a
                          key={i}
                          href={`#${heading.id}`}
                          className={`block text-xs py-1 transition-colors ${heading.level === 3 ? 'pl-5' : 'pl-2'} ${
                            activeHeading === heading.id ? 'text-[#C8A661]' : 'text-white/30 hover:text-white/50'
                          }`}
                          data-testid={`link-toc-${i}`}
                        >
                          {heading.text}
                        </a>
                      ))}
                    </nav>
                  )}
                </div>
              )}

              {/* Key Takeaways */}
              {(() => {
                const takeaways = (post as any).keyTakeaways;
                if (!takeaways || !Array.isArray(takeaways) || takeaways.length === 0) return null;
                return (
                  <div className="border-l-2 border-[#C8A661]/40 pl-5 mb-10" data-testid="card-takeaways">
                    <h2 className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#C8A661]" /> Key Takeaways
                    </h2>
                    <ul className="space-y-1.5">
                      {(takeaways as string[]).map((takeaway: string, i: number) => (
                        <li key={i} className="text-white/60 text-sm leading-relaxed">{takeaway}</li>
                      ))}
                    </ul>
                  </div>
                );
              })()}

              {/* Mini CLEANBI Address Widget — above-fold conversion to /cleanbi-explorer */}
              <div
                className="rounded-lg p-5 mb-10 border"
                style={{
                  background: "linear-gradient(135deg, rgba(34,197,94,0.06), rgba(34,197,94,0.12))",
                  borderColor: "rgba(34,197,94,0.30)",
                }}
                data-testid="widget-mini-cleanbi"
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: "rgba(34,197,94,0.20)" }}>
                    <MapPin className="h-5 w-5" style={{ color: "#22C55E" }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <label htmlFor="mini-cleanbi-address" className="block text-white font-semibold text-sm mb-1">
                      Score any laundromat address — free in 30 seconds
                    </label>
                    <p className="text-white/60 text-sm leading-relaxed mb-3">CLEANBI grades any US street address A / B / C using a 17-factor model — demographics, competition, traffic, income.</p>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const target = miniAddr.trim()
                          ? `/cleanbi-explorer?address=${encodeURIComponent(miniAddr.trim())}`
                          : `/cleanbi-explorer`;
                        setLocation(target);
                      }}
                      className="flex flex-col sm:flex-row gap-2"
                      aria-label="Score a laundromat address with CLEANBI"
                    >
                      <input
                        id="mini-cleanbi-address"
                        type="text"
                        value={miniAddr}
                        onChange={(e) => setMiniAddr(e.target.value)}
                        placeholder="Enter any US street address..."
                        aria-label="US street address to score with CLEANBI"
                        autoComplete="street-address"
                        className="flex-1 h-10 px-3 rounded-md bg-white/10 border border-white/20 text-white placeholder:text-white/40 text-sm focus:outline-none focus:border-white/40"
                        data-testid="input-mini-cleanbi-address"
                      />
                      <Button
                        type="submit"
                        size="default"
                        className="bg-[#22C55E] hover:bg-[#22C55E] text-[#0A1628] font-semibold"
                        data-testid="button-mini-cleanbi-submit"
                      >
                        Score Free
                        <ArrowRight className="w-4 h-4 ml-1" />
                      </Button>
                    </form>
                  </div>
                </div>
              </div>

              {/* Article Body — content rendered whole; CTAs injected via DOM portals */}
              <div className="mb-12" data-testid="content-body" itemProp="articleBody">
                <div
                  ref={contentBodyRef}
                  className="prose prose-invert max-w-none
                    [&_h1]:text-2xl [&_h1]:font-extrabold [&_h1]:text-white [&_h1]:mt-12 [&_h1]:mb-6 [&_h1]:tracking-tight [&_h1]:leading-tight [&_h1]:pb-3 [&_h1]:border-b [&_h1]:border-white/5
                    [&_h2]:text-2xl sm:[&_h2]:text-3xl [&_h2]:font-bold [&_h2]:text-[#C8A661] [&_h2]:mt-14 [&_h2]:mb-5 [&_h2]:pb-3 [&_h2]:border-b [&_h2]:border-[#C8A661]/20 [&_h2]:tracking-tight [&_h2]:leading-tight
                    [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-white [&_h3]:mt-10 [&_h3]:mb-4 [&_h3]:tracking-tight
                    [&_h4]:text-lg [&_h4]:font-semibold [&_h4]:text-white/80 [&_h4]:mt-8 [&_h4]:mb-3
                    [&_p]:text-white/70 [&_p]:leading-[1.8] [&_p]:mb-5 [&_p]:text-base sm:[&_p]:text-[17px]
                    [&>p:first-child]:text-lg sm:[&>p:first-child]:text-xl [&>p:first-child]:text-white/80 [&>p:first-child]:leading-relaxed [&>p:first-child]:mb-8
                    [&_a]:text-[#C8A661] [&_a]:no-underline [&_a:hover]:underline [&_a]:font-medium
                    [&_strong]:text-white/90 [&_strong]:font-semibold
                    [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-6 [&_ul]:space-y-2 [&_ul]:text-white/70
                    [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-6 [&_ol]:space-y-2 [&_ol]:text-white/70
                    [&_li]:text-base sm:[&_li]:text-[17px] [&_li]:leading-relaxed
                    [&_table]:w-full [&_table]:border-collapse [&_table]:my-6
                    [&_th]:bg-white/[0.03] [&_th]:text-white/60 [&_th]:px-4 [&_th]:py-3 [&_th]:text-left [&_th]:font-medium [&_th]:text-xs [&_th]:uppercase [&_th]:tracking-wider [&_th]:border-b [&_th]:border-white/5
                    [&_td]:px-4 [&_td]:py-3 [&_td]:border-b [&_td]:border-white/5 [&_td]:text-white/60 [&_td]:text-sm
                    [&_blockquote]:border-l-2 [&_blockquote]:border-[#C8A661]/40 [&_blockquote]:pl-6 [&_blockquote]:py-1 [&_blockquote]:my-8 [&_blockquote]:text-lg [&_blockquote]:text-white/80 [&_blockquote]:italic
                    [&_.pro-tip]:bg-white/[0.02] [&_.pro-tip]:border-l-2 [&_.pro-tip]:border-[#C8A661] [&_.pro-tip]:p-5 [&_.pro-tip]:rounded-r-lg [&_.pro-tip]:my-8 [&_.pro-tip]:text-white/80
                    [&_.expert-insight]:bg-white/[0.02] [&_.expert-insight]:border-l-2 [&_.expert-insight]:border-[#2BB5B2] [&_.expert-insight]:p-5 [&_.expert-insight]:rounded-r-lg [&_.expert-insight]:my-8 [&_.expert-insight]:text-white/80
                    [&_.cta-button]:inline-flex [&_.cta-button]:items-center [&_.cta-button]:bg-[#C8A661] [&_.cta-button]:text-[#09152B] [&_.cta-button]:px-6 [&_.cta-button]:py-3 [&_.cta-button]:rounded-lg [&_.cta-button]:font-semibold [&_.cta-button]:no-underline [&_.cta-button]:my-6 [&_.cta-button]:text-sm
                    [&_img]:rounded-lg [&_img]:my-8 [&_img]:border [&_img]:border-white/5"
                  dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(processedContent, {
                    ADD_TAGS: ['details', 'summary', 'article', 'section', 'aside', 'figure', 'figcaption', 'iframe'],
                    ADD_ATTR: ['target', 'rel', 'class', 'id', 'style', 'loading', 'decoding'],
                    ALLOW_DATA_ATTR: true,
                  }) }}
                />
                {/* React portals render BlogInlineCTA components into DOM containers
                    inserted by useEffect after the 3rd and 7th <p> elements.
                    The full HTML is rendered once — no string splitting, no fragment issues. */}
                {ctaPortals.map(({ container, position }) =>
                  createPortal(
                    <BlogInlineCTA
                      position={position}
                      onCtaClick={handleCtaClick}
                      onSampleClick={position === 2 ? () => setSampleModalOpen(true) : undefined}
                    />,
                    container,
                    `blog-cta-${position}`
                  )
                )}
                <CleanbiSampleReportModal
                  open={sampleModalOpen}
                  onOpenChange={setSampleModalOpen}
                  onCtaClick={() => { setSampleModalOpen(false); handleCtaClick(); }}
                />
              </div>

              {/* Operator Takeaways — summary section above the fold bottom */}
              <OperatorTakeaways
                takeaways={Array.isArray((post as any).keyTakeaways) ? (post as any).keyTakeaways as string[] : undefined}
                category={post.category || undefined}
                onCtaClick={handleCtaClick}
              />

              {/* Inline Partner CTA — top match, prominent card */}
              {(() => {
                const ctx = buildPostContext(post);
                const topCta = scorePartnerCtas(ctx)[0];
                if (!topCta) return null;
                const ICON_MAP: Record<string, typeof DollarSign> = { WashingMachine, DollarSign, Landmark, CreditCard, Building2, Banknote };
                const IconComp = ICON_MAP[topCta.iconName] || DollarSign;
                return (
                  <div
                    className="rounded-lg p-5 mb-10"
                    style={{ background: `linear-gradient(135deg, ${topCta.bgColor}08, ${topCta.bgColor}15)`, border: `1px solid ${topCta.bgColor}30` }}
                    data-testid="cta-inline-partner"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${topCta.bgColor}20` }}>
                        <IconComp className="h-5 w-5" style={{ color: topCta.color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-semibold text-sm mb-1">{topCta.label}</p>
                        <p className="text-white/60 text-sm leading-relaxed mb-3">{topCta.desc}</p>
                        <a href={topCta.url} target="_blank" rel="noopener noreferrer" onClick={topCta.trackAadvantage ? handleAadvantageClick : undefined}>
                          <Button size="sm" className="font-semibold" style={{ backgroundColor: topCta.color, color: '#fff' }} data-testid={`${topCta.testId}-inline`}>
                            {topCta.cta} <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                          </Button>
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* FAQ Section */}
              {extractedFaqs.length > 0 && (
                <div className="border-t border-white/5 pt-8 mb-10" data-testid="card-faq-section">
                  <h2 className="text-lg font-semibold text-white mb-5">Frequently Asked Questions</h2>
                  <div className="space-y-5">
                    {extractedFaqs.map((faq, i) => (
                      <div key={i}>
                        <h3 className="text-white/90 font-medium text-sm mb-1.5" data-testid={`text-faq-q-${i}`}>{faq.question}</h3>
                        <div>
                          <p className="text-white/50 text-sm leading-relaxed" data-testid={`text-faq-a-${i}`}>{faq.answer}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Author Bio */}
              <div className="border-t border-white/5 pt-8 mb-8" data-testid="card-author-box">
                <div className="flex items-start gap-4">
                  {isNickAuthor ? (
                    <img src={nickAuthorImage} alt={authorInfo.name} className="w-14 h-14 rounded-full object-cover object-[center_30%] flex-shrink-0 border border-white/10" loading="lazy" />
                  ) : post.authorImage ? (
                    <img src={post.authorImage} alt={authorName} className="w-14 h-14 rounded-full object-cover flex-shrink-0" loading="lazy" />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center flex-shrink-0"><User className="w-7 h-7 text-white/30" /></div>
                  )}
                  <div>
                    <p className="text-white font-medium text-sm" data-testid="text-author-name">{authorInfo.name}</p>
                    <p className="text-white/30 text-xs mb-2">{authorInfo.expertise}</p>
                    <p className="text-white/40 text-xs leading-relaxed">{authorInfo.credentials}</p>
                    {isNickAuthor && (
                      <div className="flex items-center gap-3 mt-2 text-xs">
                        <a href={COMMUNITY.url} target="_blank" rel="noopener" className="text-[#C8A661]/70 hover:text-[#C8A661]" data-testid="link-author-community">
                          {COMMUNITY.memberCount} Community
                        </a>
                        <span className="text-white/20">{nickArticleCount}+ articles</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Partner Recommendations — smart context-matched */}
              {(() => {
                const ICON_MAP: Record<string, typeof DollarSign> = { WashingMachine, DollarSign, Landmark, CreditCard, Building2, Banknote };
                const ctx = buildPostContext(post);
                const limited = scorePartnerCtas(ctx);
                if (limited.length === 0) return null;

                return (
                  <div className="border-t border-white/5 pt-8 mb-8 space-y-6" data-testid="cta-partners">
                    {limited.map((r) => {
                      const IconComp = ICON_MAP[r.iconName] || DollarSign;
                      return (
                        <div key={r.key} className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5" style={{ backgroundColor: `${r.bgColor}15` }}>
                            <IconComp className="h-5 w-5" style={{ color: r.color }} />
                          </div>
                          <div className="flex-1">
                            <p className="text-white/70 text-sm leading-relaxed mb-3">
                              <span className="text-white font-medium">{r.label}</span> {r.desc}
                            </p>
                            <a href={r.url} target="_blank" rel="noopener noreferrer" onClick={r.trackAadvantage ? handleAadvantageClick : undefined}>
                              <Button variant="outline" size="sm" className="border-white/10 text-white/80" style={{ borderColor: `${r.color}33`, color: r.color }} data-testid={r.testId}>
                                {r.cta} <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                              </Button>
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              {/* Share + CTA */}
              <div className="border-t border-white/5 pt-6 mb-10" data-testid="section-bottom-share">
                <div className="rounded-lg border border-white/5 bg-white/[0.02] p-5">
                  <p className="text-white/50 text-xs uppercase tracking-widest font-medium mb-3">Found this useful? Share it</p>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <ShareButtons title={post.title} url={shareUrl} />
                    <Button
                      className="bg-[#C8A661] text-[#09152B] font-semibold text-sm"
                      data-testid="button-cta"
                      onClick={handleCtaClick}
                    >
                      Try CLEANBI Location Score
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Size Guide Series */}
              {post.slug && isSizeGuidePost(post.slug) && (
                <div className="mb-10 border-t border-white/5 pt-8" data-testid="section-size-guide-series">
                  <div className="flex items-center gap-2 mb-4">
                    <Ruler className="w-4 h-4 text-[#C8A661]" />
                    <h3 className="text-base font-semibold text-white">More Size Guides</h3>
                  </div>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {SIZE_GUIDE_SERIES.map((guide) => (
                      <Link key={guide.slug} href={`/blog/${guide.slug}`}>
                        <Badge
                          variant="outline"
                          className={`cursor-pointer ${
                            guide.slug === post.slug
                              ? "bg-[#C8A661]/15 text-[#C8A661] border-[#C8A661]/30 no-default-hover-elevate no-default-active-elevate"
                              : "text-white/40 border-white/10"
                          }`}
                          data-testid={`link-size-guide-${guide.slug}`}
                        >
                          {guide.label}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Topical Guide Series */}
              {post.slug && (isTopicalGuidePost(post.slug) || isCityGuidePost(post.slug)) && (
                <div className="mb-10 border-t border-white/5 pt-8" data-testid="section-topical-guide-series">
                  <div className="flex items-center gap-2 mb-4">
                    <BookOpen className="w-4 h-4 text-[#C8A661]" />
                    <h3 className="text-base font-semibold text-white">Expert Guides</h3>
                  </div>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {TOPICAL_GUIDE_SERIES.map((guide) => (
                      <Link key={guide.slug} href={`/blog/${guide.slug}`}>
                        <Badge
                          variant="outline"
                          className={`cursor-pointer ${
                            guide.slug === post.slug
                              ? "bg-[#C8A661]/15 text-[#C8A661] border-[#C8A661]/30 no-default-hover-elevate no-default-active-elevate"
                              : "text-white/40 border-white/10"
                          }`}
                          data-testid={`link-topical-guide-${guide.slug}`}
                        >
                          {guide.label}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* City Guide Series */}
              {post.slug && (isCityGuidePost(post.slug) || isTopicalGuidePost(post.slug)) && (
                <div className="mb-10 border-t border-white/5 pt-8" data-testid="section-city-guide-series">
                  {isCityGuidePost(post.slug) && (() => {
                    const slugCity = post.slug.replace("how-to-start-laundromat-", "").replace("-2026", "");
                    const currentData = CITY_MARKET_DATA[slugCity];
                    if (!currentData) return null;
                    const sameRegion = Object.entries(CITY_MARKET_DATA)
                      .filter(([k, v]) => v.region === currentData.region && k !== slugCity)
                      .slice(0, 4);
                    if (sameRegion.length === 0) return null;
                    return (
                      <div className="mb-6" data-testid="section-market-comparison">
                        <div className="flex items-center gap-2 mb-3">
                          <BarChart2 className="w-4 h-4 text-[#C8A661]" />
                          <h4 className="text-sm font-medium text-white">Compare {currentData.region} Markets</h4>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="border-b border-white/10">
                                <th className="text-left py-2 px-2 text-white/40 font-medium">Market</th>
                                <th className="text-left py-2 px-2 text-white/40 font-medium">Startup Cost</th>
                                <th className="text-left py-2 px-2 text-white/40 font-medium">Lease/sqft</th>
                                <th className="text-left py-2 px-2 text-white/40 font-medium">State Tax</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr className="border-b border-[#C8A661]/10">
                                <td className="py-2 px-2 text-[#C8A661] font-medium">{CITY_GUIDE_SERIES.find(c => post.slug.includes(c.slug.replace("how-to-start-laundromat-","").replace("-2026","")))?.label || slugCity}</td>
                                <td className="py-2 px-2 text-white/70">{currentData.startupCost}</td>
                                <td className="py-2 px-2 text-white/70">{currentData.avgLease}</td>
                                <td className="py-2 px-2 text-white/70">{currentData.stateTax}</td>
                              </tr>
                              {sameRegion.map(([key, data]) => {
                                const guide = CITY_GUIDE_SERIES.find(c => c.slug.includes(key));
                                return (
                                  <tr key={key} className="border-b border-white/5">
                                    <td className="py-2 px-2">
                                      {guide ? (
                                        <Link href={`/blog/${guide.slug}`}><span className="text-white/50 hover:text-[#C8A661] cursor-pointer">{guide.label}</span></Link>
                                      ) : <span className="text-white/50">{key}</span>}
                                    </td>
                                    <td className="py-2 px-2 text-white/50">{data.startupCost}</td>
                                    <td className="py-2 px-2 text-white/50">{data.avgLease}</td>
                                    <td className="py-2 px-2 text-white/50">{data.stateTax}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })()}
                  <div className="flex items-center gap-2 mb-4">
                    <MapPin className="w-4 h-4 text-[#C8A661]" />
                    <h3 className="text-base font-semibold text-white">City Guides</h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {CITY_GUIDE_SERIES.map((guide) => (
                      <Link key={guide.slug} href={`/blog/${guide.slug}`}>
                        <Badge
                          variant="outline"
                          className={`cursor-pointer ${
                            guide.slug === post.slug
                              ? "bg-[#C8A661]/15 text-[#C8A661] border-[#C8A661]/30 no-default-hover-elevate no-default-active-elevate"
                              : "text-white/40 border-white/10"
                          }`}
                          data-testid={`link-city-guide-${guide.slug}`}
                        >
                          {guide.label}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* "Was this helpful?" feedback widget */}
              <BlogFeedback postId={post.id} />

              {/* Email Capture */}
              <div className="border-t border-white/5 pt-8">
                <BlogEmailCapture blogSlug={canonicalSlug} className="mb-0" />
              </div>

              {/* Personalized Related Posts (replaces static lookup) */}
              <RelatedPostsSmart
                currentPost={post as any}
                allPosts={(allPosts || []) as any}
                limit={3}
                className="border-t border-white/5 pt-8 pb-12"
              />
            </div>

            {/* Sidebar */}
            <aside className="hidden xl:block">
              <div className="sticky top-6 space-y-6 z-[40]">

                {/* TOC */}
                {headings.length >= 3 && (
                  <nav aria-label="Table of contents" className="space-y-0.5" data-testid="card-toc">
                    <span className="text-white/30 text-xs uppercase tracking-wider font-medium block mb-3">In This Article</span>
                    <div className="max-h-[50vh] overflow-y-auto space-y-0.5">
                      {headings.map((heading, i) => (
                        <a
                          key={i}
                          href={`#${heading.id}`}
                          className={`block text-xs py-0.5 transition-colors ${heading.level === 3 ? 'pl-3' : ''} ${
                            activeHeading === heading.id
                              ? 'text-[#C8A661] font-medium'
                              : 'text-white/25 hover:text-white/45'
                          }`}
                          data-testid={`link-sidebar-toc-${i}`}
                        >
                          {heading.text}
                        </a>
                      ))}
                    </div>
                  </nav>
                )}

                {/* Context CTA */}
                {(() => {
                  const ICON_MAP: Record<string, typeof DollarSign> = { WashingMachine, DollarSign, Landmark, CreditCard, Building2, Banknote };
                  const ctx = buildPostContext(post);
                  const sidebarCta = getSidebarCta(ctx);

                  if (sidebarCta) {
                    const SbIcon = ICON_MAP[sidebarCta.iconName] || Shield;
                    return (
                      <a href={sidebarCta.url} target="_blank" rel="noopener noreferrer" onClick={sidebarCta.trackAadvantage ? handleAadvantageClick : undefined}>
                        <div className="bg-white/[0.02] border border-white/5 rounded-lg p-4 hover-elevate cursor-pointer" data-testid="sidebar-partner-cta">
                          <SbIcon className="h-4 w-4 mb-2" style={{ color: sidebarCta.color }} />
                          <p className="text-white text-xs font-medium mb-0.5">{sidebarCta.label}</p>
                          <p className="text-white/30 text-xs mb-2">{sidebarCta.sub}</p>
                          <span className="text-xs font-medium flex items-center gap-1" style={{ color: sidebarCta.color }}>{sidebarCta.cta} <ArrowRight className="h-2.5 w-2.5" /></span>
                        </div>
                      </a>
                    );
                  }
                  return (
                    <Link href="/cleanbi-explorer">
                      <div className="bg-white/[0.02] border border-white/5 rounded-lg p-4 hover-elevate cursor-pointer" data-testid="sidebar-cleanbi-cta">
                        <Shield className="h-4 w-4 text-[#C8A661] mb-2" />
                        <p className="text-white text-xs font-medium mb-0.5">Free Location Score</p>
                        <p className="text-white/30 text-xs mb-2">17-factor AI analysis</p>
                        <span className="text-[#C8A661] text-xs font-medium flex items-center gap-1">Try Free <ArrowRight className="h-2.5 w-2.5" /></span>
                      </div>
                    </Link>
                  );
                })()}

                {/* Popular Guides */}
                <div data-testid="sidebar-popular-guides">
                  <span className="text-white/30 text-xs uppercase tracking-wider font-medium block mb-3">Popular Guides</span>
                  <div className="space-y-1">
                    {[
                      { href: "/blog/laundromat-startup-costs-complete-guide-2026", label: "Startup Costs Breakdown" },
                      { href: "/blog/is-a-laundromat-a-good-investment-2026", label: "Is It a Good Investment?" },
                      { href: "/blog/how-much-do-laundromat-owners-make-2026", label: "Owner Income & Salary Data" },
                      { href: "/blog/laundromat-financing-loans-guide-2026", label: "Financing & Loans Guide" },
                      { href: "/blog/laundromat-due-diligence-checklist-2026", label: "Due Diligence Checklist" },
                    ].map((link, i) => (
                      <Link key={i} href={link.href}>
                        <div className="flex items-center gap-1.5 py-1 text-white/25 hover:text-white/50 transition-colors cursor-pointer" data-testid={`sidebar-guide-${i}`}>
                          <ChevronRight className="h-3 w-3 shrink-0" />
                          <span className="text-xs">{link.label}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                <a href={COMMUNITY.url} target="_blank" rel="noopener noreferrer" className="block" data-testid="sidebar-community-banner">
                  <div className="rounded-lg overflow-visible hover-elevate cursor-pointer">
                    <img src={communityBanner} alt={COMMUNITY.name} className="w-full rounded-lg" loading="lazy" />
                    <div className="pt-2 pb-1 text-center">
                      <span className="text-[#C8A661] text-xs font-medium">{COMMUNITY.memberCount} Members — Join Free</span>
                    </div>
                  </div>
                </a>

              </div>
            </aside>
          </div>
        </article>
      </div>
      {/* Mobile sticky CTA — appears after 30% scroll, dismissible.
          Picks the best CTA based on article category/tags (equipment, financing, ops, default). */}
      <StickyCTABar
        category={post?.category as string | undefined}
        tags={Array.isArray(post?.tags) ? (post.tags as string[]) : undefined}
        slug={post?.slug as string | undefined}
      />
    </>
  );
}
