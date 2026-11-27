import { useState, useCallback, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { SEO } from "@/components/SEO";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Link } from "wouter";
import wbhLogo from "@assets/wbh-wordmark-transparent.png";
import {
  FileText, Image as ImageIcon, Video, Calculator, Save, Eye, Send,
  Sparkles, Search, BarChart3, CheckCircle2, AlertTriangle, Info,
  Bold, Italic, Underline, List, ListOrdered, Link2, Quote, Code,
  Heading1, Heading2, Heading3, AlignLeft, AlignCenter, AlignRight,
  Undo, Redo, Plus, Trash2, GripVertical, Settings, Globe, Target,
  Award, Users, TrendingUp, DollarSign, Crown, Star, Zap, BookOpen,
  MessageSquare, Mail, Phone, Calendar, Clock, ArrowRight, ExternalLink,
  Upload, X, ChevronDown, Loader2, Copy, Download, Share2
} from "lucide-react";

// All calculator options for embedding
const CALCULATORS = [
  { id: "cleanbi", name: "CLEANBI Score Calculator", category: "Intelligence" },
  { id: "roi", name: "ROI Calculator", category: "Financial" },
  { id: "valuation", name: "Business Valuation", category: "Financial" },
  { id: "breakeven", name: "Break-Even Calculator", category: "Financial" },
  { id: "loan", name: "Loan Calculator", category: "Financial" },
  { id: "utility", name: "Utility Cost Calculator", category: "Operations" },
  { id: "labor", name: "Labor Cost Calculator", category: "Operations" },
  { id: "yield", name: "Machine Yield Calculator", category: "Operations" },
  { id: "pricing", name: "Pricing Optimizer", category: "Intelligence" },
  { id: "expansion", name: "Expansion Planner", category: "Planning" },
  { id: "financing", name: "Financing Calculator", category: "Financial" },
  { id: "energy", name: "Energy Cost Calculator", category: "Operations" },
  { id: "ltv", name: "Customer LTV Calculator", category: "Analytics" },
  { id: "cac", name: "CAC Calculator", category: "Analytics" },
  { id: "churn", name: "Churn Predictor", category: "Analytics" },
  { id: "staffing", name: "Staffing Calculator", category: "Operations" },
  { id: "equipment-mix", name: "Equipment Mix Optimizer", category: "Planning" },
  { id: "what-if", name: "What-If Analysis", category: "Planning" },
  { id: "downtime", name: "Downtime Cost Calculator", category: "Operations" },
  { id: "route", name: "Route Profit Optimizer", category: "Operations" },
  { id: "wdf", name: "WDF Pricing Calculator", category: "Operations" },
  { id: "tpd", name: "Turns Per Day Calculator", category: "Operations" },
];

const CONTENT_TYPES = [
  { id: "blog", name: "Blog Post", icon: FileText },
  { id: "guide", name: "Comprehensive Guide", icon: BookOpen },
  { id: "tutorial", name: "Step-by-Step Tutorial", icon: ListOrdered },
  { id: "case-study", name: "Case Study", icon: BarChart3 },
  { id: "video", name: "Video Content", icon: Video },
  { id: "course", name: "Course Module", icon: Award },
];

const MONETIZATION_TIERS = [
  { id: "free", name: "Free", description: "Available to everyone" },
  { id: "preview", name: "Free Preview", description: "Teaser with paywall" },
  { id: "purchase", name: "One-Time Purchase", description: "Pay once, own forever" },
  { id: "subscription", name: "Subscribers Only", description: "Premium members only" },
];

interface ContentBlock {
  id: string;
  type: "text" | "heading" | "image" | "video" | "calculator" | "callout" | "quote" | "list" | "code" | "form" | "spreadsheet" | "demographics" | "embed" | "divider" | "accordion";
  content: string;
  metadata?: {
    level?: 1 | 2 | 3;
    alt?: string;
    caption?: string;
    calculatorId?: string;
    variant?: "info" | "warning" | "success" | "tip";
    items?: string[];
    language?: string;
    formFields?: { label: string; type: "text" | "email" | "phone" | "select" | "textarea"; required: boolean; options?: string[] }[];
    spreadsheetData?: { headers: string[]; rows: string[][] };
    demographicType?: "income" | "age" | "population" | "education" | "housing";
    zipCode?: string;
    embedUrl?: string;
    embedType?: "youtube" | "vimeo" | "google-sheet" | "google-doc" | "iframe";
    accordionItems?: { title: string; content: string }[];
  };
}

// Block type definitions for the block selector
const BLOCK_TYPES = [
  { id: "text", name: "Paragraph", icon: "T", description: "Regular text content" },
  { id: "heading", name: "Heading", icon: "H", description: "Section heading" },
  { id: "image", name: "Image", icon: "📷", description: "Photo or graphic" },
  { id: "video", name: "Video", icon: "🎬", description: "YouTube or Vimeo embed" },
  { id: "calculator", name: "Calculator", icon: "🧮", description: "Interactive calculator widget" },
  { id: "callout", name: "Callout", icon: "💡", description: "Highlighted tip or warning" },
  { id: "quote", name: "Quote", icon: "❝", description: "Blockquote" },
  { id: "list", name: "List", icon: "•", description: "Bullet or numbered list" },
  { id: "code", name: "Code", icon: "</>", description: "Code snippet" },
  { id: "form", name: "Form", icon: "📝", description: "Lead capture or survey form" },
  { id: "spreadsheet", name: "Spreadsheet", icon: "📊", description: "Data table" },
  { id: "demographics", name: "Demographics", icon: "👥", description: "Area demographic data" },
  { id: "embed", name: "Embed", icon: "🔗", description: "External content embed" },
  { id: "divider", name: "Divider", icon: "—", description: "Horizontal separator" },
  { id: "accordion", name: "Accordion", icon: "▼", description: "Collapsible sections" },
];

interface SEOData {
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  secondaryKeywords: string[];
  canonicalUrl: string;
  noIndex: boolean;
  noFollow: boolean;
}

interface AEOData {
  faqEnabled: boolean;
  faqs: { question: string; answer: string }[];
  howToEnabled: boolean;
  howToSteps: { name: string; text: string }[];
  speakableEnabled: boolean;
}

interface EEATData {
  authorName: string;
  authorCredentials: string;
  authorBio: string;
  authorImage: string;
  sources: { title: string; url: string }[];
  lastReviewed: string;
  factChecked: boolean;
  expertReviewed: boolean;
}

interface MediaItem {
  id: string;
  url: string;
  alt: string;
  caption: string;
  type: "image" | "video";
  width?: number;
  height?: number;
}

export default function LarrysEditor() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("content");
  const [contentType, setContentType] = useState("blog");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [featuredImage, setFeaturedImage] = useState<MediaItem | null>(null);
  const [monetization, setMonetization] = useState("free");
  const [price, setPrice] = useState("");
  const [isPublished, setIsPublished] = useState(false);
  const [isDraft, setIsDraft] = useState(true);
  
  // Content blocks
  const [blocks, setBlocks] = useState<ContentBlock[]>([
    { id: "1", type: "text", content: "" }
  ]);
  
  // SEO Data
  const [seo, setSeo] = useState<SEOData>({
    metaTitle: "",
    metaDescription: "",
    focusKeyword: "",
    secondaryKeywords: [],
    canonicalUrl: "",
    noIndex: false,
    noFollow: false,
  });
  
  // AEO Data
  const [aeo, setAeo] = useState<AEOData>({
    faqEnabled: false,
    faqs: [],
    howToEnabled: false,
    howToSteps: [],
    speakableEnabled: false,
  });
  
  // E-E-A-T Data
  const [eeat, setEeat] = useState<EEATData>({
    authorName: "Larry Larsen",
    authorCredentials: "50+ Year Laundromat Industry Veteran",
    authorBio: "Larry Larsen has over 50 years of hands-on experience in the laundromat industry, having owned, operated, and consulted on hundreds of laundromats across the United States.",
    authorImage: "",
    sources: [],
    lastReviewed: new Date().toISOString().split('T')[0],
    factChecked: false,
    expertReviewed: false,
  });
  
  // Media library
  const [mediaLibrary, setMediaLibrary] = useState<MediaItem[]>([]);
  const [showMediaLibrary, setShowMediaLibrary] = useState(false);
  const [showCalculatorPicker, setShowCalculatorPicker] = useState(false);
  const [currentBlockIndex, setCurrentBlockIndex] = useState<number | null>(null);
  
  // AI Analysis states
  const [seoScore, setSeoScore] = useState<number | null>(null);
  const [aeoScore, setAeoScore] = useState<number | null>(null);
  const [eeatScore, setEeatScore] = useState<number | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isPolishing, setIsPolishing] = useState(false);

  // T3: persistence state
  const [postId, setPostId] = useState<string | null>(null);
  const [savingState, setSavingState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [showRevisions, setShowRevisions] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const autosaveTimer = useRef<NodeJS.Timeout | null>(null);
  const lastPayloadRef = useRef<string>("");

  // Phase 2: split-pane view mode
  const [viewMode, setViewMode] = useState<"edit" | "split" | "preview">("edit");

  // Build content HTML from blocks (simple concatenation by block type).
  // Proprietary widgets are emitted as semantic <div class="wbh-cta wbh-cta-*">
  // blocks so the rendered blog page (and the preview pane) can style them.
  const buildContentHTML = useCallback(() => {
    return blocks.map(b => {
      if (b.type === "heading") {
        const lvl = b.metadata?.level || 2;
        return `<h${lvl}>${b.content || ""}</h${lvl}>`;
      }
      if (b.type === "image") {
        const cap = b.metadata?.caption ? `<figcaption>${b.metadata.caption}</figcaption>` : "";
        return `<figure><img src="${b.content}" alt="${b.metadata?.alt || ""}"/>${cap}</figure>`;
      }
      if (b.type === "quote") return `<blockquote>${b.content || ""}</blockquote>`;
      if (b.type === "list") {
        const items = (b.metadata?.items || b.content.split("\n").filter(Boolean)).map(i => `<li>${i}</li>`).join("");
        return `<ul>${items}</ul>`;
      }
      if (b.type === "code") return `<pre><code>${b.content || ""}</code></pre>`;
      if (b.type === "divider") return `<hr class="wbh-divider"/>`;
      if (b.type === "callout") {
        const variant = b.metadata?.variant || "default";
        const content = b.content || "";
        if (variant === "valuation") {
          return `<aside class="wbh-cta wbh-cta-valuation" data-cta="valuation"><div class="wbh-cta-icon">📈</div><div class="wbh-cta-body"><h3>${b.metadata?.heading || "Run the Numbers Before You Buy"}</h3><p>${content || "Use the free Laundromat Valuation Calculator to estimate fair market value in 60 seconds."}</p><a href="${b.metadata?.href || "/laundromat-valuation-calculator"}" class="wbh-cta-link">Open Valuation Calculator →</a></div></aside>`;
        }
        if (variant === "cleanbi") {
          return `<aside class="wbh-cta wbh-cta-cleanbi" data-cta="cleanbi"><div class="wbh-cta-icon">🛡️</div><div class="wbh-cta-body"><h3>${b.metadata?.heading || "Don't Buy a Money Pit"}</h3><p>${content || "Run any address through CLEANBI's 17-factor scoring engine before you make an offer."}</p><a href="${b.metadata?.href || "/cleanbi"}" class="wbh-cta-link">Run CLEANBI Now →</a></div></aside>`;
        }
        if (variant === "shieldcheck") {
          return `<aside class="wbh-callout wbh-callout-shieldcheck" data-callout="shieldcheck"><div class="wbh-callout-icon">✓</div><div class="wbh-callout-body"><strong>${b.metadata?.heading || "ShieldCheck Verified"}</strong><p>${content || ""}</p></div></aside>`;
        }
        return `<aside class="wbh-callout wbh-callout-default"><p>${content}</p></aside>`;
      }
      return `<p>${b.content || ""}</p>`;
    }).join("\n");
  }, [blocks]);

  const buildPayload = useCallback(() => ({
    id: postId || undefined,
    title,
    slug,
    excerpt,
    content: buildContentHTML(),
    metaTitle: seo.metaTitle,
    metaDescription: seo.metaDescription,
    category: contentType,
    focusKeyphrases: seo.focusKeyword ? [seo.focusKeyword] : [],
    featuredImage: featuredImage?.url,
    blocks,
  }), [postId, title, slug, excerpt, buildContentHTML, seo.metaTitle, seo.metaDescription, seo.focusKeyword, contentType, featuredImage, blocks]);

  // localStorage mirror — survives connection drops and page reloads.
  // Key is per-post (or "new" for unsaved drafts). Cleared on successful publish.
  const localKey = `larry:draft:${postId || "new"}`;
  const writeLocalMirror = useCallback((payload: any) => {
    try {
      localStorage.setItem(localKey, JSON.stringify({ savedAt: Date.now(), payload }));
    } catch {/* quota errors ignored */}
  }, [localKey]);

  const persist = useCallback(async (manual = false) => {
    if (!title || title.trim().length < 3) return;
    const payload = buildPayload();
    const sig = JSON.stringify(payload);
    if (!manual && sig === lastPayloadRef.current) return;
    // Mirror first so we never lose the keystroke even if the request hangs/fails
    writeLocalMirror(payload);
    setSavingState("saving");
    try {
      const r = await apiRequest("POST", "/api/admin/blog/autosave", payload);
      const data = await r.json();
      if (data?.post?.id) setPostId(data.post.id);
      lastPayloadRef.current = sig;
      setLastSavedAt(new Date());
      setSavingState("saved");
      if (manual) toast({ title: "Saved", description: "Draft saved to server" });
    } catch (e: any) {
      setSavingState("error");
      if (manual) toast({ title: "Save failed", description: e?.message, variant: "destructive" });
    }
  }, [buildPayload, title, toast, writeLocalMirror]);

  // Hydrate unsynced local draft on mount (prompt before clobbering blank editor)
  const hydratedRef = useRef(false);
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    try {
      const raw = localStorage.getItem("larry:draft:new");
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed?.payload?.title) return;
      const ageMin = Math.round((Date.now() - (parsed.savedAt || 0)) / 60000);
      if (ageMin > 7 * 24 * 60) { localStorage.removeItem("larry:draft:new"); return; }
      const ok = window.confirm(`Unsynced draft found from ${ageMin} min ago: "${parsed.payload.title.slice(0, 60)}". Restore it?`);
      if (ok) {
        const p = parsed.payload;
        if (p.title) setTitle(p.title);
        if (p.slug) setSlug(p.slug);
        if (p.excerpt) setExcerpt(p.excerpt);
        if (p.blocks?.length) setBlocks(p.blocks);
        if (p.metaTitle || p.metaDescription || p.focusKeyphrases) {
          setSeo(prev => ({
            ...prev,
            metaTitle: p.metaTitle || prev.metaTitle,
            metaDescription: p.metaDescription || prev.metaDescription,
            focusKeyword: p.focusKeyphrases?.[0] || prev.focusKeyword,
          }));
        }
      } else {
        localStorage.removeItem("larry:draft:new");
      }
    } catch {/* ignore */}
  }, []);

  // Slug conflict guard — debounced server check
  const [slugStatus, setSlugStatus] = useState<{ checking: boolean; available: boolean | null; reason?: string }>({ checking: false, available: null });
  useEffect(() => {
    if (!slug || slug.length < 2) { setSlugStatus({ checking: false, available: null }); return; }
    setSlugStatus(s => ({ ...s, checking: true }));
    const t = setTimeout(async () => {
      try {
        const qs = new URLSearchParams({ slug, ...(postId ? { excludeId: postId } : {}) });
        const r = await apiRequest("GET", `/api/admin/blog/check-slug?${qs.toString()}`);
        const data = await r.json();
        setSlugStatus({ checking: false, available: !!data.available, reason: data.reason });
      } catch {
        setSlugStatus({ checking: false, available: null });
      }
    }, 500);
    return () => clearTimeout(t);
  }, [slug, postId]);

  // Internal-link suggestions — refresh when focus keyword changes
  type LinkSuggestion = { id: string; slug: string; title: string; excerpt: string; category: string; url: string; suggestedAnchor: string };
  const linkSuggestionsQuery = useQuery<{ suggestions: LinkSuggestion[] }>({
    queryKey: ["/api/admin/blog/internal-link-suggestions", seo.focusKeyword, postId],
    queryFn: async () => {
      const qs = new URLSearchParams({ focus: seo.focusKeyword, ...(postId ? { excludeId: postId } : {}) });
      const r = await apiRequest("GET", `/api/admin/blog/internal-link-suggestions?${qs.toString()}`);
      return r.json();
    },
    enabled: !!seo.focusKeyword && seo.focusKeyword.length >= 3,
    staleTime: 60_000,
  });

  const insertInternalLink = (s: LinkSuggestion) => {
    const html = `<a href="${s.url}">${s.suggestedAnchor}</a>`;
    const lastTextIdx = [...blocks].reverse().findIndex(b => b.type === "text" || b.type === "heading");
    if (lastTextIdx === -1) {
      addBlock("text", blocks.length - 1);
      setTimeout(() => {
        setBlocks(prev => prev.map((b, i) => i === prev.length - 1 ? { ...b, content: `See also: ${html}` } : b));
      }, 0);
      return;
    }
    const idx = blocks.length - 1 - lastTextIdx;
    setBlocks(prev => prev.map((b, i) => i === idx ? { ...b, content: `${b.content}${b.content ? " " : ""}${html}` } : b));
    toast({ title: "Link inserted", description: `Linked to ${s.title.slice(0, 50)}` });
  };

  // Stable ref to latest persist so the debounce timer survives keystrokes
  const persistRef = useRef(persist);
  useEffect(() => { persistRef.current = persist; }, [persist]);

  // Debounced autosave (10s) — restart timer only when content actually changes
  useEffect(() => {
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => { persistRef.current(false); }, 10_000);
    return () => { if (autosaveTimer.current) clearTimeout(autosaveTimer.current); };
  }, [title, slug, excerpt, blocks, seo, featuredImage]);

  const revisionsQuery = useQuery<{ versions: any[] }>({
    queryKey: ["/api/admin/blog", postId, "revisions"],
    queryFn: async () => {
      const r = await apiRequest("GET", `/api/admin/blog/${postId}/revisions`);
      return r.json();
    },
    enabled: !!postId && showRevisions,
  });

  const restoreMutation = useMutation({
    mutationFn: async (versionId: string) => {
      const r = await apiRequest("POST", `/api/admin/blog/${postId}/restore/${versionId}`, {});
      return r.json();
    },
    onSuccess: () => {
      toast({ title: "Restored", description: "Reload the page to view the restored content." });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/blog", postId, "revisions"] });
    },
    onError: (e: any) => toast({ title: "Restore failed", description: e?.message, variant: "destructive" }),
  });

  const snapshotMutation = useMutation({
    mutationFn: async () => {
      if (!postId) throw new Error("Save the draft first");
      const r = await apiRequest("POST", `/api/admin/blog/${postId}/snapshot`, {});
      return r.json();
    },
    onSuccess: () => {
      toast({ title: "Snapshot saved", description: "Manual revision created" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/blog", postId, "revisions"] });
    },
    onError: (e: any) => toast({ title: "Snapshot failed", description: e?.message, variant: "destructive" }),
  });

  // Auto-generate slug from title
  const generateSlug = (text: string) => {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };
  
  const handleTitleChange = (value: string) => {
    setTitle(value);
    if (!slug || slug === generateSlug(title)) {
      setSlug(generateSlug(value));
    }
    if (!seo.metaTitle) {
      setSeo(prev => ({ ...prev, metaTitle: value }));
    }
  };
  
  // Block management
  const addBlock = (type: ContentBlock["type"], afterIndex: number) => {
    const newBlock: ContentBlock = {
      id: Date.now().toString(),
      type,
      content: "",
      metadata: type === "heading" ? { level: 2 } : undefined,
    };
    const newBlocks = [...blocks];
    newBlocks.splice(afterIndex + 1, 0, newBlock);
    setBlocks(newBlocks);
  };
  
  const updateBlock = (index: number, updates: Partial<ContentBlock>) => {
    const newBlocks = [...blocks];
    newBlocks[index] = { ...newBlocks[index], ...updates };
    setBlocks(newBlocks);
  };
  
  const removeBlock = (index: number) => {
    if (blocks.length > 1) {
      setBlocks(blocks.filter((_, i) => i !== index));
    }
  };
  
  // Phase 2: insert proprietary callout variants (Valuation, CLEANBI, ShieldCheck)
  const insertCallout = (variant: "valuation" | "cleanbi" | "shieldcheck" | "default", afterIndex?: number) => {
    const at = afterIndex ?? blocks.length - 1;
    const defaults = {
      valuation: { heading: "Run the Numbers Before You Buy", content: "Use the free Laundromat Valuation Calculator to estimate fair market value in 60 seconds.", href: "/laundromat-valuation-calculator" },
      cleanbi: { heading: "Don't Buy a Money Pit", content: "Run any address through CLEANBI's 17-factor scoring engine before you make an offer.", href: "/cleanbi" },
      shieldcheck: { heading: "ShieldCheck Verified", content: "This data has been verified by Larry Larsen and the WashBizHub editorial team.", href: "" },
      default: { heading: "Note", content: "", href: "" },
    } as const;
    const d = defaults[variant];
    const newBlock: ContentBlock = {
      id: Date.now().toString(),
      type: "callout",
      content: d.content,
      metadata: { variant, heading: d.heading, ...(d.href ? { href: d.href } : {}) } as any,
    };
    const next = [...blocks];
    next.splice(at + 1, 0, newBlock);
    setBlocks(next);
  };

  const insertCalculator = (calculatorId: string) => {
    if (currentBlockIndex !== null) {
      const newBlock: ContentBlock = {
        id: Date.now().toString(),
        type: "calculator",
        content: calculatorId,
        metadata: { calculatorId },
      };
      const newBlocks = [...blocks];
      newBlocks.splice(currentBlockIndex + 1, 0, newBlock);
      setBlocks(newBlocks);
    }
    setShowCalculatorPicker(false);
    setCurrentBlockIndex(null);
  };
  
  // AI Polish mutation
  const polishMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await apiRequest("POST", "/api/ai/polish-content", {
        content,
        type: "professional"
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Content Polished",
        description: `Improved from ${data.originalLength} to ${data.polishedLength} characters`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Polish Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // SEO Analysis mutation
  const analyzeMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await apiRequest("POST", "/api/ai/analyze-seo", { content });
      return response.json();
    },
    onSuccess: (data) => {
      setSeoScore(data.seoScore);
      setAeoScore(data.aeoScore);
      setEeatScore(data.eeatScore);
      toast({
        title: "Analysis Complete",
        description: `SEO: ${data.seoScore}, AEO: ${data.aeoScore}, E-E-A-T: ${data.eeatScore}`,
      });
    },
  });
  
  const handlePolishContent = async () => {
    setIsPolishing(true);
    const fullContent = blocks.map(b => b.content).join("\n\n");
    try {
      const result = await polishMutation.mutateAsync(fullContent);
      // Update the first text block with polished content
      const textBlocks = blocks.filter(b => b.type === "text");
      if (textBlocks.length > 0) {
        const index = blocks.findIndex(b => b.id === textBlocks[0].id);
        updateBlock(index, { content: result.polished });
      }
    } finally {
      setIsPolishing(false);
    }
  };
  
  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    const fullContent = `${title}\n\n${excerpt}\n\n${blocks.map(b => b.content).join("\n\n")}`;
    try {
      await analyzeMutation.mutateAsync(fullContent);
    } finally {
      setIsAnalyzing(false);
    }
  };
  
  // Save content — real persistence via /api/admin/blog/autosave + publish
  const handleSave = async (publish = false) => {
    if (!title || title.trim().length < 3) {
      toast({ title: "Title required", description: "Add a title before saving.", variant: "destructive" });
      return;
    }
    if (publish) setIsPublishing(true);
    try {
      // Always save the latest draft state first
      await persist(true);
      // Publish if requested — needs an id
      if (publish) {
        let id = postId;
        if (!id) {
          // refetch latest payload save to get id
          const r = await apiRequest("POST", "/api/admin/blog/autosave", buildPayload());
          const data = await r.json();
          id = data?.post?.id;
          if (id) setPostId(id);
        }
        if (!id) throw new Error("Could not create draft");
        const r = await apiRequest("POST", `/api/admin/blog/${id}/publish`, {});
        const out = await r.json();
        toast({
          title: "Published!",
          description: out?.post?.slug ? `Live at /blog/${out.post.slug}` : "Now live and indexed",
        });
      }
    } catch (e: any) {
      toast({ title: "Save failed", description: e?.message || "Unknown error", variant: "destructive" });
    } finally {
      if (publish) setIsPublishing(false);
    }
  };
  
  // Calculate overall score
  const overallScore = seoScore && aeoScore && eeatScore 
    ? Math.round((seoScore + aeoScore + eeatScore) / 3)
    : null;
  
  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-500";
    if (score >= 60) return "text-yellow-500";
    return "text-red-500";
  };
  
  const getScoreBg = (score: number) => {
    if (score >= 80) return "bg-green-500/20 border-green-500/30";
    if (score >= 60) return "bg-yellow-500/20 border-yellow-500/30";
    return "bg-red-500/20 border-red-500/30";
  };

  return (
    <>
      <SEO
        title="Larry's Editor — Write & Publish Content"
        description="Create and manage premium laundromat articles, insights, and educational materials. Larry Larsen's dedicated content editing and publishing tool."
        canonicalUrl="/larrys-editor"
      />
      
      <div className="min-h-screen bg-gradient-to-br from-[#001F3F] via-[#003366] to-[#001F3F]">
        {/* Top Bar */}
        <div className="sticky top-0 z-50 bg-[#001F3F]/95 backdrop-blur-xl border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img src={wbhLogo} alt="WashBizHub" className="h-10 w-10 rounded-lg object-cover" />
              <div>
                <h1 className="text-white font-bold text-lg">Larry's Content Editor</h1>
                <p className="text-white/60 text-xs">WordPress-Killer for Laundromat Legends</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {overallScore !== null && (
                <Badge className={`${getScoreBg(overallScore)} ${getScoreColor(overallScore)}`}>
                  Score: {overallScore}/100
                </Badge>
              )}
              
              {/* Phase 2: View Mode toggle */}
              <div className="flex bg-white/5 border border-white/10 rounded-md p-0.5" data-testid="group-view-mode">
                {(["edit", "split", "preview"] as const).map(mode => (
                  <button
                    key={mode}
                    onClick={() => setViewMode(mode)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                      viewMode === mode
                        ? "bg-[#39CCCC] text-[#001F3F]"
                        : "text-white/60 hover:text-white"
                    }`}
                    data-testid={`button-view-${mode}`}
                  >
                    {mode === "edit" ? "Edit" : mode === "split" ? "Split" : "Preview"}
                  </button>
                ))}
              </div>

              <Button
                variant="outline"
                size="sm"
                className="border-white/20 text-white"
                onClick={handleAnalyze}
                disabled={isAnalyzing}
                data-testid="button-analyze"
              >
                {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                <span className="ml-1 hidden sm:inline">Analyze</span>
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                className="border-white/20 text-white"
                onClick={handlePolishContent}
                disabled={isPolishing}
                data-testid="button-polish"
              >
                {isPolishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span className="ml-1 hidden sm:inline">AI Polish</span>
              </Button>
              
              <span className="text-xs text-white/60 hidden md:inline" data-testid="text-save-status">
                {savingState === "saving" ? "Saving…"
                  : savingState === "error" ? "Save failed"
                  : lastSavedAt ? `Saved ${Math.max(1, Math.round((Date.now() - lastSavedAt.getTime()) / 1000))}s ago`
                  : "Not saved yet"}
              </span>

              <Button
                variant="outline"
                size="sm"
                className="border-white/20 text-white"
                onClick={() => setShowRevisions(true)}
                disabled={!postId}
                data-testid="button-revisions"
              >
                <Clock className="w-4 h-4" />
                <span className="ml-1 hidden sm:inline">Revisions</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                className="border-white/20 text-white"
                onClick={() => handleSave(false)}
                disabled={savingState === "saving"}
                data-testid="button-save-draft"
              >
                <Save className="w-4 h-4" />
                <span className="ml-1 hidden sm:inline">Save</span>
              </Button>
              
              <Button
                size="sm"
                className="bg-[#39CCCC] text-[#001F3F] hover:bg-[#39CCCC]/80"
                onClick={() => handleSave(true)}
                disabled={isPublishing || savingState === "saving"}
                data-testid="button-publish"
              >
                {isPublishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span className="ml-1">Publish</span>
              </Button>
            </div>
          </div>
        </div>
        
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="grid lg:grid-cols-4 gap-6">
            {/* Main Editor */}
            <div className="lg:col-span-3 space-y-6">
              {/* Title & Basic Info */}
              <Card className="bg-white/10 backdrop-blur-xl border-white/10">
                <CardContent className="p-6 space-y-4">
                  <div className="flex gap-4">
                    {/* Featured Image */}
                    <div 
                      className="w-32 h-32 rounded-xl bg-white/5 border-2 border-dashed border-white/20 flex items-center justify-center cursor-pointer hover:border-[#39CCCC]/50 transition-colors flex-shrink-0"
                      onClick={() => setShowMediaLibrary(true)}
                      data-testid="button-featured-image"
                    >
                      {featuredImage ? (
                        <img src={featuredImage.url} alt={featuredImage.alt} className="w-full h-full object-cover rounded-lg" />
                      ) : (
                        <div className="text-center">
                          <ImageIcon className="w-8 h-8 text-white/40 mx-auto mb-1" />
                          <span className="text-xs text-white/40">Featured</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-1 space-y-3">
                      <Input
                        placeholder="Enter your headline..."
                        value={title}
                        onChange={(e) => handleTitleChange(e.target.value)}
                        className="bg-transparent border-0 text-2xl font-bold text-white placeholder:text-white/30 focus-visible:ring-0 p-0"
                        data-testid="input-title"
                      />
                      
                      <div className="space-y-1">
                        <div className="flex gap-2 items-center">
                          <span className="text-white/40 text-sm">washbizhub.com/blog/</span>
                          <Input
                            placeholder="url-slug"
                            value={slug}
                            onChange={(e) => setSlug(e.target.value)}
                            className={`bg-white/5 border text-white text-sm flex-1 ${
                              slugStatus.available === false ? "border-red-500/50" :
                              slugStatus.available === true ? "border-green-500/50" : "border-white/10"
                            }`}
                            data-testid="input-slug"
                          />
                          {slugStatus.checking && <Loader2 className="w-3.5 h-3.5 text-white/40 animate-spin" />}
                          {!slugStatus.checking && slugStatus.available === true && <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />}
                          {!slugStatus.checking && slugStatus.available === false && <AlertTriangle className="w-3.5 h-3.5 text-red-400" />}
                        </div>
                        {slugStatus.available === false && (
                          <p className="text-xs text-red-300/90 pl-2" data-testid="text-slug-error">
                            {slugStatus.reason === "taken" ? "This slug is already used by another post." :
                             slugStatus.reason === "invalid_chars" ? "Use lowercase letters, numbers, and dashes only." :
                             slugStatus.reason === "too_short" ? "Slug too short (min 2 chars)." :
                             "Slug unavailable."}
                          </p>
                        )}
                      </div>
                      
                      <div className="flex gap-2">
                        <Select value={contentType} onValueChange={setContentType}>
                          <SelectTrigger className="w-48 bg-white/5 border-white/10 text-white" data-testid="select-content-type">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {CONTENT_TYPES.map(type => (
                              <SelectItem key={type.id} value={type.id}>
                                <div className="flex items-center gap-2">
                                  <type.icon className="w-4 h-4" />
                                  {type.name}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        
                        <Select value={monetization} onValueChange={setMonetization}>
                          <SelectTrigger className="w-48 bg-white/5 border-white/10 text-white" data-testid="select-monetization">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {MONETIZATION_TIERS.map(tier => (
                              <SelectItem key={tier.id} value={tier.id}>
                                <div className="flex items-center gap-2">
                                  {tier.id === "subscription" && <Crown className="w-4 h-4 text-yellow-500" />}
                                  {tier.name}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        
                        {monetization === "purchase" && (
                          <div className="flex items-center gap-1">
                            <span className="text-white/60">$</span>
                            <Input
                              type="number"
                              placeholder="29.99"
                              value={price}
                              onChange={(e) => setPrice(e.target.value)}
                              className="w-24 bg-white/5 border-white/10 text-white"
                              data-testid="input-price"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <Textarea
                    placeholder="Write a compelling excerpt that will appear in search results and social shares..."
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    className="bg-white/5 border-white/10 text-white placeholder:text-white/30 min-h-[80px]"
                    data-testid="input-excerpt"
                  />
                </CardContent>
              </Card>
              
              {/* Content Tabs */}
              <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
                <TabsList className="bg-white/10 border border-white/10">
                  <TabsTrigger value="content" className="data-[state=active]:bg-[#39CCCC] data-[state=active]:text-[#001F3F]">
                    <FileText className="w-4 h-4 mr-1" /> Content
                  </TabsTrigger>
                  <TabsTrigger value="seo" className="data-[state=active]:bg-[#39CCCC] data-[state=active]:text-[#001F3F]">
                    <Search className="w-4 h-4 mr-1" /> SEO
                  </TabsTrigger>
                  <TabsTrigger value="aeo" className="data-[state=active]:bg-[#39CCCC] data-[state=active]:text-[#001F3F]">
                    <Target className="w-4 h-4 mr-1" /> AEO
                  </TabsTrigger>
                  <TabsTrigger value="eeat" className="data-[state=active]:bg-[#39CCCC] data-[state=active]:text-[#001F3F]">
                    <Award className="w-4 h-4 mr-1" /> E-E-A-T
                  </TabsTrigger>
                </TabsList>
                
                {/* Content Tab */}
                <TabsContent value="content" className="space-y-4">
                  <Card className="bg-white/10 backdrop-blur-xl border-white/10">
                    <CardContent className="p-4">
                      {/* Toolbar */}
                      <div className="flex items-center gap-1 p-2 bg-white/5 rounded-lg mb-4 flex-wrap">
                        <Button variant="ghost" size="icon" className="text-white/70 hover:text-white hover:bg-white/10 h-8 w-8" aria-label="Bold">
                          <Bold className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-white/70 hover:text-white hover:bg-white/10 h-8 w-8" aria-label="Italic">
                          <Italic className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-white/70 hover:text-white hover:bg-white/10 h-8 w-8" aria-label="Underline">
                          <Underline className="w-4 h-4" />
                        </Button>
                        <Separator orientation="vertical" className="h-6 bg-white/20 mx-1" />
                        <Button variant="ghost" size="icon" className="text-white/70 hover:text-white hover:bg-white/10 h-8 w-8" aria-label="Heading 1">
                          <Heading1 className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-white/70 hover:text-white hover:bg-white/10 h-8 w-8" aria-label="Heading 2">
                          <Heading2 className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-white/70 hover:text-white hover:bg-white/10 h-8 w-8" aria-label="Heading3">
                          <Heading3 className="w-4 h-4" />
                        </Button>
                        <Separator orientation="vertical" className="h-6 bg-white/20 mx-1" />
                        <Button variant="ghost" size="icon" className="text-white/70 hover:text-white hover:bg-white/10 h-8 w-8" aria-label="List">
                          <List className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-white/70 hover:text-white hover:bg-white/10 h-8 w-8" aria-label="Ordered list">
                          <ListOrdered className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-white/70 hover:text-white hover:bg-white/10 h-8 w-8" aria-label="Quote">
                          <Quote className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-white/70 hover:text-white hover:bg-white/10 h-8 w-8" aria-label="Link">
                          <Link2 className="w-4 h-4" />
                        </Button>
                        <Separator orientation="vertical" className="h-6 bg-white/20 mx-1" />
                        <Button 
                          variant="ghost" 
                          size="icon" aria-label="Image" 
                          className="text-white/70 hover:text-white hover:bg-white/10 h-8 w-8"
                          onClick={() => setShowMediaLibrary(true)}
                        >
                          <ImageIcon className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-white/70 hover:text-white hover:bg-white/10 h-8 w-8" aria-label="Video">
                          <Video className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" aria-label="Embed calculator" 
                          className="text-[#39CCCC] hover:text-[#39CCCC] hover:bg-[#39CCCC]/10 h-8 w-8"
                          onClick={() => {
                            setCurrentBlockIndex(blocks.length - 1);
                            setShowCalculatorPicker(true);
                          }}
                          data-testid="button-embed-calculator"
                        >
                          <Calculator className="w-4 h-4" />
                        </Button>
                      </div>
                      
                      {/* Phase 2: Proprietary quick-inserts */}
                      <div className="flex items-center gap-1.5 mb-4 flex-wrap" data-testid="toolbar-quick-insert">
                        <span className="text-white/40 text-xs uppercase tracking-wide pr-1">Quick insert:</span>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs border-[#39CCCC]/40 bg-[#39CCCC]/10 text-[#39CCCC] hover:bg-[#39CCCC]/20"
                          onClick={() => insertCallout("valuation")}
                          data-testid="button-insert-valuation"
                        >
                          <DollarSign className="w-3 h-3 mr-1" /> Valuation CTA
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs border-[#C8A661]/40 bg-[#C8A661]/10 text-[#C8A661] hover:bg-[#C8A661]/20"
                          onClick={() => insertCallout("cleanbi")}
                          data-testid="button-insert-cleanbi"
                        >
                          <Shield className="w-3 h-3 mr-1" /> CLEANBI CTA
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs border-emerald-400/40 bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/20"
                          onClick={() => insertCallout("shieldcheck")}
                          data-testid="button-insert-shieldcheck"
                        >
                          <CheckCircle2 className="w-3 h-3 mr-1" /> ShieldCheck
                        </Button>
                        <span className="text-white/20">·</span>
                        <Button size="sm" variant="ghost" className="h-7 text-xs text-white/60 hover:text-white" onClick={() => addBlock("heading", blocks.length - 1)} data-testid="button-insert-heading">H2</Button>
                        <Button size="sm" variant="ghost" className="h-7 text-xs text-white/60 hover:text-white" onClick={() => addBlock("quote", blocks.length - 1)} data-testid="button-insert-quote">Quote</Button>
                        <Button size="sm" variant="ghost" className="h-7 text-xs text-white/60 hover:text-white" onClick={() => addBlock("list", blocks.length - 1)} data-testid="button-insert-list">List</Button>
                        <Button size="sm" variant="ghost" className="h-7 text-xs text-white/60 hover:text-white" onClick={() => addBlock("code", blocks.length - 1)} data-testid="button-insert-code">Code</Button>
                        <Button size="sm" variant="ghost" className="h-7 text-xs text-white/60 hover:text-white" onClick={() => addBlock("divider", blocks.length - 1)} data-testid="button-insert-divider">— Divider</Button>
                      </div>

                      {/* Phase 2: Split-pane wrapper */}
                      <div className={viewMode === "split" ? "grid lg:grid-cols-2 gap-4" : ""}>
                      {viewMode !== "preview" && (
                      <div className="space-y-3">
                        {blocks.map((block, index) => (
                          <div key={block.id} className="group relative">
                            <div className="absolute -left-8 top-2 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-1">
                              <Button variant="ghost" size="icon" className="h-6 w-6 text-white/40 hover:text-white cursor-grab" aria-label="Drag">
                                <GripVertical className="w-4 h-4" />
                              </Button>
                            </div>
                            
                            {block.type === "text" && (
                              <Textarea
                                placeholder="Start writing your expert content..."
                                value={block.content}
                                onChange={(e) => updateBlock(index, { content: e.target.value })}
                                className="bg-white/5 border-white/10 text-white placeholder:text-white/30 min-h-[150px] resize-none"
                                data-testid={`textarea-block-${index}`}
                              />
                            )}
                            
                            {block.type === "calculator" && (
                              <div className="bg-[#39CCCC]/10 border border-[#39CCCC]/30 rounded-lg p-4 flex items-center gap-3">
                                <Calculator className="w-8 h-8 text-[#39CCCC]" />
                                <div>
                                  <p className="text-white font-medium">
                                    Embedded: {CALCULATORS.find(c => c.id === block.content)?.name || block.content}
                                  </p>
                                  <p className="text-white/60 text-sm">This calculator will be displayed inline with your content</p>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="icon" aria-label="Delete"
                                  className="ml-auto text-white/40 hover:text-red-400"
                                  onClick={() => removeBlock(index)}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            )}
                            
                            {block.type === "callout" && (() => {
                              const variant = (block.metadata as any)?.variant || "default";
                              const styles: Record<string, string> = {
                                valuation: "border-[#39CCCC]/40 bg-[#39CCCC]/10",
                                cleanbi: "border-[#C8A661]/40 bg-[#C8A661]/10",
                                shieldcheck: "border-emerald-400/40 bg-emerald-400/10",
                                default: "border-white/15 bg-white/5",
                              };
                              const labels: Record<string, string> = {
                                valuation: "Valuation Tool CTA",
                                cleanbi: "CLEANBI CTA",
                                shieldcheck: "ShieldCheck Verified",
                                default: "Callout",
                              };
                              return (
                                <div className={`border rounded-lg p-3 space-y-2 ${styles[variant]}`} data-testid={`block-callout-${variant}-${index}`}>
                                  <div className="flex items-center justify-between gap-2">
                                    <Badge className="bg-white/10 text-white/80 border-white/10 text-[10px] uppercase tracking-wide">{labels[variant]}</Badge>
                                    {variant !== "shieldcheck" && (block.metadata as any)?.href && (
                                      <span className="text-white/40 text-xs truncate">→ {(block.metadata as any).href}</span>
                                    )}
                                  </div>
                                  <Input
                                    placeholder="Heading"
                                    value={(block.metadata as any)?.heading || ""}
                                    onChange={(e) => updateBlock(index, { metadata: { ...block.metadata, heading: e.target.value } as any })}
                                    className="bg-white/5 border-white/10 text-white text-sm font-medium"
                                  />
                                  <Textarea
                                    placeholder="Body copy (the persuasion line)"
                                    value={block.content}
                                    onChange={(e) => updateBlock(index, { content: e.target.value })}
                                    className="bg-white/5 border-white/10 text-white text-sm min-h-[60px] resize-none"
                                  />
                                </div>
                              );
                            })()}

                            {block.type === "divider" && (
                              <div className="flex items-center gap-3 py-2" data-testid={`block-divider-${index}`}>
                                <div className="flex-1 h-px bg-white/20" />
                                <span className="text-white/30 text-xs uppercase tracking-wider">Divider</span>
                                <div className="flex-1 h-px bg-white/20" />
                              </div>
                            )}

                            {block.type === "image" && (
                              <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                                <div className="flex items-start gap-4">
                                  <div className="w-24 h-24 bg-white/10 rounded-lg flex items-center justify-center">
                                    <ImageIcon className="w-8 h-8 text-white/40" />
                                  </div>
                                  <div className="flex-1 space-y-2">
                                    <Input
                                      placeholder="Image URL"
                                      value={block.content}
                                      onChange={(e) => updateBlock(index, { content: e.target.value })}
                                      className="bg-white/5 border-white/10 text-white"
                                    />
                                    <Input
                                      placeholder="Alt text (important for SEO & accessibility)"
                                      value={block.metadata?.alt || ""}
                                      onChange={(e) => updateBlock(index, { metadata: { ...block.metadata, alt: e.target.value } })}
                                      className="bg-white/5 border-white/10 text-white"
                                    />
                                    <Input
                                      placeholder="Caption (optional)"
                                      value={block.metadata?.caption || ""}
                                      onChange={(e) => updateBlock(index, { metadata: { ...block.metadata, caption: e.target.value } })}
                                      className="bg-white/5 border-white/10 text-white"
                                    />
                                  </div>
                                </div>
                              </div>
                            )}
                            
                            <div className="absolute -right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-1">
                              <Button
                                variant="ghost"
                                size="icon" aria-label="Close"
                                className="h-6 w-6 text-white/40 hover:text-red-400"
                                onClick={() => removeBlock(index)}
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                        
                        {/* Add Block Button */}
                        <div className="flex justify-center pt-4">
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="border-white/20 text-white hover:bg-white/10"
                              onClick={() => addBlock("text", blocks.length - 1)}
                              data-testid="button-add-text"
                            >
                              <Plus className="w-4 h-4 mr-1" /> Text
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="border-white/20 text-white hover:bg-white/10"
                              onClick={() => addBlock("image", blocks.length - 1)}
                            >
                              <ImageIcon className="w-4 h-4 mr-1" /> Image
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="border-[#39CCCC]/50 text-[#39CCCC] hover:bg-[#39CCCC]/10"
                              onClick={() => {
                                setCurrentBlockIndex(blocks.length - 1);
                                setShowCalculatorPicker(true);
                              }}
                            >
                              <Calculator className="w-4 h-4 mr-1" /> Calculator
                            </Button>
                          </div>
                        </div>
                      </div>
                      )}
                      {viewMode !== "edit" && (
                        <div className="space-y-2" data-testid="pane-preview">
                          <div className="flex items-center justify-between text-xs text-white/40 uppercase tracking-wide px-1">
                            <span>Live Preview</span>
                            <span className="truncate max-w-[200px]">{title || "Untitled"}</span>
                          </div>
                          <div className="bg-[#09152B] border border-white/10 rounded-lg p-6 max-h-[80vh] overflow-y-auto">
                            <style>{`
                              .wbh-preview h1,.wbh-preview h2,.wbh-preview h3{color:#fff;font-weight:700;margin:1.2em 0 .4em;line-height:1.25}
                              .wbh-preview h1{font-size:1.9rem}
                              .wbh-preview h2{font-size:1.45rem;border-bottom:1px solid rgba(200,166,97,.25);padding-bottom:.3em}
                              .wbh-preview h3{font-size:1.15rem;color:#C8A661}
                              .wbh-preview p{color:rgba(255,255,255,.78);line-height:1.65;margin:.6em 0;font-size:.95rem}
                              .wbh-preview a{color:#39CCCC;text-decoration:underline;text-underline-offset:2px}
                              .wbh-preview blockquote{border-left:3px solid #C8A661;padding:.4em 1em;margin:1em 0;color:rgba(255,255,255,.7);font-style:italic;background:rgba(200,166,97,.05)}
                              .wbh-preview ul{color:rgba(255,255,255,.78);padding-left:1.2em;margin:.6em 0}
                              .wbh-preview li{margin:.3em 0;line-height:1.55}
                              .wbh-preview pre{background:#000;border:1px solid rgba(255,255,255,.1);border-radius:6px;padding:.8em;overflow-x:auto}
                              .wbh-preview code{color:#C8A661;font-family:ui-monospace,monospace;font-size:.85rem}
                              .wbh-preview hr.wbh-divider{border:none;height:1px;background:linear-gradient(to right,transparent,rgba(200,166,97,.4),transparent);margin:1.5em 0}
                              .wbh-preview figure{margin:1em 0}
                              .wbh-preview figure img{max-width:100%;border-radius:6px;border:1px solid rgba(255,255,255,.1)}
                              .wbh-preview figcaption{color:rgba(255,255,255,.5);font-size:.8rem;text-align:center;margin-top:.4em}
                              .wbh-preview .wbh-cta{display:flex;gap:.9em;align-items:flex-start;border:1px solid;border-radius:8px;padding:1em 1.1em;margin:1.2em 0;background:rgba(0,0,0,.35)}
                              .wbh-preview .wbh-cta-icon{font-size:1.6rem;line-height:1;flex-shrink:0}
                              .wbh-preview .wbh-cta-body{flex:1;min-width:0}
                              .wbh-preview .wbh-cta h3{margin:0 0 .25em;font-size:1.05rem;border:none;padding:0}
                              .wbh-preview .wbh-cta p{margin:0 0 .5em;font-size:.9rem}
                              .wbh-preview .wbh-cta-link{display:inline-block;font-weight:600;font-size:.85rem;text-decoration:none;padding:.35em 0}
                              .wbh-preview .wbh-cta-valuation{border-color:rgba(57,204,204,.45);background:rgba(57,204,204,.08)}
                              .wbh-preview .wbh-cta-valuation h3{color:#39CCCC}
                              .wbh-preview .wbh-cta-valuation .wbh-cta-link{color:#39CCCC}
                              .wbh-preview .wbh-cta-cleanbi{border-color:rgba(200,166,97,.5);background:rgba(200,166,97,.08)}
                              .wbh-preview .wbh-cta-cleanbi h3{color:#C8A661}
                              .wbh-preview .wbh-cta-cleanbi .wbh-cta-link{color:#C8A661}
                              .wbh-preview .wbh-callout-shieldcheck{display:flex;gap:.7em;align-items:flex-start;border:1px solid rgba(52,211,153,.45);background:rgba(52,211,153,.08);border-radius:8px;padding:.85em 1em;margin:1em 0}
                              .wbh-preview .wbh-callout-icon{color:#34d399;font-weight:700;font-size:1.1rem;line-height:1.4}
                              .wbh-preview .wbh-callout-shieldcheck strong{color:#34d399;display:block;margin-bottom:.2em}
                              .wbh-preview .wbh-callout-shieldcheck p{margin:0;color:rgba(255,255,255,.78);font-size:.9rem}
                              .wbh-preview .wbh-callout-default{border-left:3px solid #C8A661;background:rgba(200,166,97,.05);padding:.6em 1em;margin:1em 0;border-radius:0 6px 6px 0}
                            `}</style>
                            {featuredImage && (
                              <img src={featuredImage.url} alt={featuredImage.alt} className="w-full h-48 object-cover rounded-lg mb-4 border border-white/10" />
                            )}
                            {title && <h1 className="text-3xl font-bold text-white mb-2">{title}</h1>}
                            {excerpt && <p className="text-white/60 italic mb-4 text-sm">{excerpt}</p>}
                            <div className="wbh-preview" dangerouslySetInnerHTML={{ __html: buildContentHTML() }} />
                          </div>
                        </div>
                      )}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
                
                {/* SEO Tab */}
                <TabsContent value="seo">
                  <Card className="bg-white/10 backdrop-blur-xl border-white/10">
                    <CardHeader>
                      <CardTitle className="text-white flex items-center gap-2">
                        <Search className="w-5 h-5 text-[#39CCCC]" />
                        Search Engine Optimization
                        {seoScore !== null && (
                          <Badge className={`ml-auto ${getScoreBg(seoScore)} ${getScoreColor(seoScore)}`}>
                            {seoScore}/100
                          </Badge>
                        )}
                      </CardTitle>
                      <CardDescription className="text-white/60">
                        Optimize for Google, Bing, and other search engines
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-white">Meta Title</Label>
                        <Input
                          placeholder="SEO title (50-60 characters ideal)"
                          value={seo.metaTitle}
                          onChange={(e) => setSeo({ ...seo, metaTitle: e.target.value })}
                          className="bg-white/5 border-white/10 text-white"
                          data-testid="input-meta-title"
                        />
                        <div className="flex justify-between text-xs">
                          <span className="text-white/40">Characters: {seo.metaTitle.length}/60</span>
                          <span className={seo.metaTitle.length >= 50 && seo.metaTitle.length <= 60 ? "text-green-400" : "text-yellow-400"}>
                            {seo.metaTitle.length >= 50 && seo.metaTitle.length <= 60 ? "Optimal" : "Adjust length"}
                          </span>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label className="text-white">Meta Description</Label>
                        <Textarea
                          placeholder="Compelling description for search results (150-160 characters)"
                          value={seo.metaDescription}
                          onChange={(e) => setSeo({ ...seo, metaDescription: e.target.value })}
                          className="bg-white/5 border-white/10 text-white min-h-[80px]"
                          data-testid="input-meta-description"
                        />
                        <div className="flex justify-between text-xs">
                          <span className="text-white/40">Characters: {seo.metaDescription.length}/160</span>
                          <span className={seo.metaDescription.length >= 150 && seo.metaDescription.length <= 160 ? "text-green-400" : "text-yellow-400"}>
                            {seo.metaDescription.length >= 150 && seo.metaDescription.length <= 160 ? "Optimal" : "Adjust length"}
                          </span>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label className="text-white">Focus Keyword</Label>
                        <Input
                          placeholder="Primary keyword to rank for"
                          value={seo.focusKeyword}
                          onChange={(e) => setSeo({ ...seo, focusKeyword: e.target.value })}
                          className="bg-white/5 border-white/10 text-white"
                          data-testid="input-focus-keyword"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label className="text-white">Secondary Keywords (comma separated)</Label>
                        <Input
                          placeholder="laundromat business, coin laundry, wash and fold"
                          value={seo.secondaryKeywords.join(", ")}
                          onChange={(e) => setSeo({ ...seo, secondaryKeywords: e.target.value.split(",").map(k => k.trim()) })}
                          className="bg-white/5 border-white/10 text-white"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label className="text-white">Canonical URL</Label>
                        <Input
                          placeholder="https://washbizhub.com/..."
                          value={seo.canonicalUrl}
                          onChange={(e) => setSeo({ ...seo, canonicalUrl: e.target.value })}
                          className="bg-white/5 border-white/10 text-white"
                        />
                      </div>
                      
                      <div className="flex gap-6">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={seo.noIndex}
                            onCheckedChange={(checked) => setSeo({ ...seo, noIndex: checked })}
                          />
                          <Label className="text-white/70">No Index</Label>
                        </div>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={seo.noFollow}
                            onCheckedChange={(checked) => setSeo({ ...seo, noFollow: checked })}
                          />
                          <Label className="text-white/70">No Follow</Label>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
                
                {/* AEO Tab */}
                <TabsContent value="aeo">
                  <Card className="bg-white/10 backdrop-blur-xl border-white/10">
                    <CardHeader>
                      <CardTitle className="text-white flex items-center gap-2">
                        <Target className="w-5 h-5 text-[#39CCCC]" />
                        Answer Engine Optimization
                        {aeoScore !== null && (
                          <Badge className={`ml-auto ${getScoreBg(aeoScore)} ${getScoreColor(aeoScore)}`}>
                            {aeoScore}/100
                          </Badge>
                        )}
                      </CardTitle>
                      <CardDescription className="text-white/60">
                        Optimize for AI assistants, voice search, and featured snippets
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* FAQ Section */}
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={aeo.faqEnabled}
                              onCheckedChange={(checked) => setAeo({ ...aeo, faqEnabled: checked })}
                            />
                            <Label className="text-white font-medium">FAQ Schema</Label>
                          </div>
                          {aeo.faqEnabled && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="border-white/20 text-white"
                              onClick={() => setAeo({
                                ...aeo,
                                faqs: [...aeo.faqs, { question: "", answer: "" }]
                              })}
                            >
                              <Plus className="w-4 h-4 mr-1" /> Add FAQ
                            </Button>
                          )}
                        </div>
                        
                        {aeo.faqEnabled && aeo.faqs.map((faq, index) => (
                          <div key={index} className="bg-white/5 rounded-lg p-4 space-y-3">
                            <div className="flex justify-between items-start">
                              <span className="text-white/60 text-sm">FAQ #{index + 1}</span>
                              <Button
                                variant="ghost"
                                size="icon" aria-label="Remove FAQ"
                                className="h-6 w-6 text-white/40 hover:text-red-400"
                                onClick={() => setAeo({
                                  ...aeo,
                                  faqs: aeo.faqs.filter((_, i) => i !== index)
                                })}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                            <Input
                              placeholder="Question"
                              value={faq.question}
                              onChange={(e) => {
                                const newFaqs = [...aeo.faqs];
                                newFaqs[index].question = e.target.value;
                                setAeo({ ...aeo, faqs: newFaqs });
                              }}
                              className="bg-white/5 border-white/10 text-white"
                            />
                            <Textarea
                              placeholder="Answer"
                              value={faq.answer}
                              onChange={(e) => {
                                const newFaqs = [...aeo.faqs];
                                newFaqs[index].answer = e.target.value;
                                setAeo({ ...aeo, faqs: newFaqs });
                              }}
                              className="bg-white/5 border-white/10 text-white min-h-[80px]"
                            />
                          </div>
                        ))}
                      </div>
                      
                      {/* How-To Section */}
                      <Separator className="bg-white/10" />
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={aeo.howToEnabled}
                              onCheckedChange={(checked) => setAeo({ ...aeo, howToEnabled: checked })}
                            />
                            <Label className="text-white font-medium">How-To Schema</Label>
                          </div>
                          {aeo.howToEnabled && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="border-white/20 text-white"
                              onClick={() => setAeo({
                                ...aeo,
                                howToSteps: [...aeo.howToSteps, { name: "", text: "" }]
                              })}
                            >
                              <Plus className="w-4 h-4 mr-1" /> Add Step
                            </Button>
                          )}
                        </div>
                        
                        {aeo.howToEnabled && aeo.howToSteps.map((step, index) => (
                          <div key={index} className="bg-white/5 rounded-lg p-4 space-y-3">
                            <div className="flex justify-between items-start">
                              <span className="text-white/60 text-sm">Step {index + 1}</span>
                              <Button
                                variant="ghost"
                                size="icon" aria-label="Remove step"
                                className="h-6 w-6 text-white/40 hover:text-red-400"
                                onClick={() => setAeo({
                                  ...aeo,
                                  howToSteps: aeo.howToSteps.filter((_, i) => i !== index)
                                })}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                            <Input
                              placeholder="Step name"
                              value={step.name}
                              onChange={(e) => {
                                const newSteps = [...aeo.howToSteps];
                                newSteps[index].name = e.target.value;
                                setAeo({ ...aeo, howToSteps: newSteps });
                              }}
                              className="bg-white/5 border-white/10 text-white"
                            />
                            <Textarea
                              placeholder="Step instructions"
                              value={step.text}
                              onChange={(e) => {
                                const newSteps = [...aeo.howToSteps];
                                newSteps[index].text = e.target.value;
                                setAeo({ ...aeo, howToSteps: newSteps });
                              }}
                              className="bg-white/5 border-white/10 text-white min-h-[60px]"
                            />
                          </div>
                        ))}
                      </div>
                      
                      <Separator className="bg-white/10" />
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={aeo.speakableEnabled}
                          onCheckedChange={(checked) => setAeo({ ...aeo, speakableEnabled: checked })}
                        />
                        <div>
                          <Label className="text-white font-medium">Speakable Content</Label>
                          <p className="text-white/40 text-sm">Mark content as suitable for voice assistants</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
                
                {/* E-E-A-T Tab */}
                <TabsContent value="eeat">
                  <Card className="bg-white/10 backdrop-blur-xl border-white/10">
                    <CardHeader>
                      <CardTitle className="text-white flex items-center gap-2">
                        <Award className="w-5 h-5 text-[#39CCCC]" />
                        E-E-A-T Signals
                        {eeatScore !== null && (
                          <Badge className={`ml-auto ${getScoreBg(eeatScore)} ${getScoreColor(eeatScore)}`}>
                            {eeatScore}/100
                          </Badge>
                        )}
                      </CardTitle>
                      <CardDescription className="text-white/60">
                        Experience, Expertise, Authoritativeness, Trustworthiness - Google's quality signals
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* Author Info */}
                      <div className="space-y-4">
                        <h3 className="text-white font-medium flex items-center gap-2">
                          <Users className="w-4 h-4 text-[#39CCCC]" /> Author Information
                        </h3>
                        
                        <div className="grid md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-white">Author Name</Label>
                            <Input
                              value={eeat.authorName}
                              onChange={(e) => setEeat({ ...eeat, authorName: e.target.value })}
                              className="bg-white/5 border-white/10 text-white"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-white">Credentials</Label>
                            <Input
                              value={eeat.authorCredentials}
                              onChange={(e) => setEeat({ ...eeat, authorCredentials: e.target.value })}
                              className="bg-white/5 border-white/10 text-white"
                            />
                          </div>
                        </div>
                        
                        <div className="space-y-2">
                          <Label className="text-white">Author Bio</Label>
                          <Textarea
                            value={eeat.authorBio}
                            onChange={(e) => setEeat({ ...eeat, authorBio: e.target.value })}
                            className="bg-white/5 border-white/10 text-white min-h-[100px]"
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <Label className="text-white">Author Photo URL</Label>
                          <Input
                            placeholder="https://..."
                            value={eeat.authorImage}
                            onChange={(e) => setEeat({ ...eeat, authorImage: e.target.value })}
                            className="bg-white/5 border-white/10 text-white"
                          />
                        </div>
                      </div>
                      
                      <Separator className="bg-white/10" />
                      
                      {/* Sources */}
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="text-white font-medium flex items-center gap-2">
                            <ExternalLink className="w-4 h-4 text-[#39CCCC]" /> Sources & Citations
                          </h3>
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-white/20 text-white"
                            onClick={() => setEeat({
                              ...eeat,
                              sources: [...eeat.sources, { title: "", url: "" }]
                            })}
                          >
                            <Plus className="w-4 h-4 mr-1" /> Add Source
                          </Button>
                        </div>
                        
                        {eeat.sources.map((source, index) => (
                          <div key={index} className="flex gap-2">
                            <Input
                              placeholder="Source title"
                              value={source.title}
                              onChange={(e) => {
                                const newSources = [...eeat.sources];
                                newSources[index].title = e.target.value;
                                setEeat({ ...eeat, sources: newSources });
                              }}
                              className="bg-white/5 border-white/10 text-white"
                            />
                            <Input
                              placeholder="URL"
                              value={source.url}
                              onChange={(e) => {
                                const newSources = [...eeat.sources];
                                newSources[index].url = e.target.value;
                                setEeat({ ...eeat, sources: newSources });
                              }}
                              className="bg-white/5 border-white/10 text-white flex-1"
                            />
                            <Button
                              variant="ghost"
                              size="icon" aria-label="Remove source"
                              className="text-white/40 hover:text-red-400"
                              onClick={() => setEeat({
                                ...eeat,
                                sources: eeat.sources.filter((_, i) => i !== index)
                              })}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                      
                      <Separator className="bg-white/10" />
                      
                      {/* Trust Signals */}
                      <div className="space-y-4">
                        <h3 className="text-white font-medium flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#39CCCC]" /> Trust Signals
                        </h3>
                        
                        <div className="grid md:grid-cols-2 gap-4">
                          <div className="flex items-center gap-3 bg-white/5 rounded-lg p-3">
                            <Switch
                              checked={eeat.factChecked}
                              onCheckedChange={(checked) => setEeat({ ...eeat, factChecked: checked })}
                            />
                            <div>
                              <Label className="text-white">Fact Checked</Label>
                              <p className="text-white/40 text-xs">Content verified for accuracy</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-3 bg-white/5 rounded-lg p-3">
                            <Switch
                              checked={eeat.expertReviewed}
                              onCheckedChange={(checked) => setEeat({ ...eeat, expertReviewed: checked })}
                            />
                            <div>
                              <Label className="text-white">Expert Reviewed</Label>
                              <p className="text-white/40 text-xs">Reviewed by industry expert</p>
                            </div>
                          </div>
                        </div>
                        
                        <div className="space-y-2">
                          <Label className="text-white">Last Reviewed Date</Label>
                          <Input
                            type="date"
                            value={eeat.lastReviewed}
                            onChange={(e) => setEeat({ ...eeat, lastReviewed: e.target.value })}
                            className="bg-white/5 border-white/10 text-white w-48"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
            
            {/* Sidebar */}
            <div className="space-y-4">
              {/* Scores Card */}
              <Card className="bg-white/10 backdrop-blur-xl border-white/10">
                <CardHeader className="pb-2">
                  <CardTitle className="text-white text-lg flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-[#39CCCC]" />
                    Content Scores
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-white/70">SEO Score</span>
                      <span className={seoScore ? getScoreColor(seoScore) : "text-white/40"}>
                        {seoScore ?? "—"}/100
                      </span>
                    </div>
                    <Progress value={seoScore || 0} className="h-2" />
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-white/70">AEO Score</span>
                      <span className={aeoScore ? getScoreColor(aeoScore) : "text-white/40"}>
                        {aeoScore ?? "—"}/100
                      </span>
                    </div>
                    <Progress value={aeoScore || 0} className="h-2" />
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-white/70">E-E-A-T Score</span>
                      <span className={eeatScore ? getScoreColor(eeatScore) : "text-white/40"}>
                        {eeatScore ?? "—"}/100
                      </span>
                    </div>
                    <Progress value={eeatScore || 0} className="h-2" />
                  </div>
                  
                  <Button
                    className="w-full bg-[#39CCCC]/20 text-[#39CCCC] hover:bg-[#39CCCC]/30 border border-[#39CCCC]/30"
                    onClick={handleAnalyze}
                    disabled={isAnalyzing}
                  >
                    {isAnalyzing ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analyzing...</>
                    ) : (
                      <><Sparkles className="w-4 h-4 mr-2" /> Run AI Analysis</>
                    )}
                  </Button>
                </CardContent>
              </Card>
              
              {/* Internal Link Suggestions */}
              <Card className="bg-white/10 backdrop-blur-xl border-white/10" data-testid="card-internal-links">
                <CardHeader className="pb-2">
                  <CardTitle className="text-white text-lg flex items-center gap-2">
                    <Link2 className="w-5 h-5 text-[#39CCCC]" />
                    Internal Links
                  </CardTitle>
                  <CardDescription className="text-white/50 text-xs">
                    {seo.focusKeyword
                      ? `Top related posts for "${seo.focusKeyword}"`
                      : "Add a focus keyword to see suggestions"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {linkSuggestionsQuery.isLoading && (
                    <div className="flex items-center gap-2 text-white/50 text-sm">
                      <Loader2 className="w-4 h-4 animate-spin" /> Searching…
                    </div>
                  )}
                  {!linkSuggestionsQuery.isLoading && (linkSuggestionsQuery.data?.suggestions?.length ?? 0) === 0 && seo.focusKeyword && (
                    <p className="text-white/40 text-xs">No related published posts found.</p>
                  )}
                  {linkSuggestionsQuery.data?.suggestions?.map((s) => (
                    <div
                      key={s.id}
                      className="bg-white/5 border border-white/10 rounded-md p-2 hover-elevate"
                      data-testid={`row-link-suggestion-${s.id}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-white text-sm font-medium truncate">{s.title}</p>
                          <p className="text-white/50 text-xs truncate">{s.url}</p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="bg-[#39CCCC]/10 text-[#39CCCC] border-[#39CCCC]/30 hover:bg-[#39CCCC]/20 shrink-0"
                          onClick={() => insertInternalLink(s)}
                          data-testid={`button-insert-link-${s.id}`}
                        >
                          <Plus className="w-3 h-3 mr-1" /> Insert
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Ask Larry Card */}
              <Card className="bg-gradient-to-br from-yellow-500/20 to-[#C8A661]/20 backdrop-blur-xl border-yellow-500/30">
                <CardHeader className="pb-2">
                  <CardTitle className="text-white text-lg flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-yellow-400" />
                    Ask Larry
                    <Badge className="ml-auto bg-yellow-500/20 text-yellow-400 border-yellow-500/30">
                      <Crown className="w-3 h-3 mr-1" /> Subscribers
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-white/70 text-sm">
                    Subscribers can submit questions directly to Larry Larsen for expert advice.
                  </p>
                  <div className="bg-white/10 rounded-lg p-3 text-center">
                    <MessageSquare className="w-8 h-8 text-yellow-400 mx-auto mb-2" />
                    <p className="text-white text-sm font-medium">23 Pending Questions</p>
                    <p className="text-white/50 text-xs">From premium subscribers</p>
                  </div>
                  <Link href="/consult">
                    <Button className="w-full bg-yellow-500 text-black hover:bg-yellow-400">
                      View Questions <ArrowRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
              
              {/* Quick Actions */}
              <Card className="bg-white/10 backdrop-blur-xl border-white/10">
                <CardHeader className="pb-2">
                  <CardTitle className="text-white text-lg">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Link href="/larrys-content-empire">
                    <Button variant="outline" className="w-full justify-start border-white/20 text-white hover:bg-white/10">
                      <FileText className="w-4 h-4 mr-2" /> View All Content
                    </Button>
                  </Link>
                  <Link href="/admin/blog">
                    <Button variant="outline" className="w-full justify-start border-white/20 text-white hover:bg-white/10">
                      <BookOpen className="w-4 h-4 mr-2" /> Blog Manager
                    </Button>
                  </Link>
                  <Link href="/book-studio">
                    <Button variant="outline" className="w-full justify-start border-white/20 text-white hover:bg-white/10">
                      <FileText className="w-4 h-4 mr-2" /> Book Studio
                    </Button>
                  </Link>
                  <Link href="/calculators-suite">
                    <Button variant="outline" className="w-full justify-start border-white/20 text-white hover:bg-white/10">
                      <Calculator className="w-4 h-4 mr-2" /> Calculator Suite
                    </Button>
                  </Link>
                </CardContent>
              </Card>
              
              {/* Notifications */}
              <Card className="bg-white/10 backdrop-blur-xl border-white/10">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-white/60 text-xs">
                    <Mail className="w-4 h-4" />
                    <span>Notifications go to:</span>
                  </div>
                  <div className="mt-2 space-y-1">
                    <Badge variant="outline" className="text-xs border-white/20 text-white/80">
                      nick@washbizhub.com
                    </Badge>
                    <Badge variant="outline" className="text-xs border-white/20 text-white/80 ml-1">
                      larry@washbizhub.com
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
        
        {/* Calculator Picker Dialog */}
        <Dialog open={showCalculatorPicker} onOpenChange={setShowCalculatorPicker}>
          <DialogContent className="bg-[#001F3F] border-white/10 text-white max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-[#39CCCC]" />
                Embed Calculator
              </DialogTitle>
            </DialogHeader>
            <ScrollArea className="h-[400px] pr-4">
              <div className="grid grid-cols-2 gap-3">
                {CALCULATORS.map((calc) => (
                  <button
                    key={calc.id}
                    onClick={() => insertCalculator(calc.id)}
                    className="p-4 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#39CCCC]/50 rounded-lg text-left transition-colors"
                    data-testid={`button-embed-calc-${calc.id}`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Calculator className="w-4 h-4 text-[#39CCCC]" />
                      <span className="font-medium text-white text-sm">{calc.name}</span>
                    </div>
                    <span className="text-white/50 text-xs">{calc.category}</span>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>
        
        {/* Media Library Dialog */}
        <Dialog open={showMediaLibrary} onOpenChange={setShowMediaLibrary}>
          <DialogContent className="bg-[#001F3F] border-white/10 text-white max-w-4xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-[#39CCCC]" />
                Media Library
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex gap-2">
                <Button className="bg-[#39CCCC] text-[#001F3F]">
                  <Upload className="w-4 h-4 mr-2" /> Upload Image
                </Button>
                <Button variant="outline" className="border-white/20 text-white">
                  <Video className="w-4 h-4 mr-2" /> Add Video URL
                </Button>
              </div>
              
              <div className="bg-white/5 border-2 border-dashed border-white/20 rounded-xl p-12 text-center">
                <Upload className="w-12 h-12 text-white/40 mx-auto mb-4" />
                <p className="text-white/60 mb-2">Drag and drop files here</p>
                <p className="text-white/40 text-sm">Supports: JPG, PNG, GIF, WebP, MP4</p>
              </div>
              
              {mediaLibrary.length === 0 && (
                <div className="text-center py-8 text-white/40">
                  No media uploaded yet. Upload your first image or video!
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {/* T3: Revisions Dialog */}
        <Dialog open={showRevisions} onOpenChange={setShowRevisions}>
          <DialogContent className="bg-[#001F3F] border-white/10 text-white max-w-3xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#39CCCC]" />
                Revisions
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3 max-h-[60vh] overflow-y-auto">
              <div className="flex justify-between items-center">
                <p className="text-white/60 text-sm">
                  Manual + autosave snapshots. Restoring loads the snapshot into a new draft.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-white/20 text-white"
                  disabled={!postId || snapshotMutation.isPending}
                  onClick={() => snapshotMutation.mutate()}
                  data-testid="button-snapshot"
                >
                  {snapshotMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  <span className="ml-1.5">Snapshot now</span>
                </Button>
              </div>
              {revisionsQuery.isLoading ? (
                <div className="text-white/40 text-sm py-8 text-center">Loading…</div>
              ) : !revisionsQuery.data?.versions?.length ? (
                <div className="text-white/40 text-sm py-8 text-center" data-testid="text-no-revisions">
                  No revisions yet. Edits autosave every 10 seconds.
                </div>
              ) : (
                <div className="space-y-2">
                  {revisionsQuery.data.versions.map((v: any) => (
                    <div key={v.id} className="flex items-center justify-between bg-white/5 rounded-md p-3" data-testid={`row-revision-${v.id}`}>
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-sm truncate">{v.title || "(untitled)"}</div>
                        <div className="text-xs text-white/50">
                          v{v.versionNumber ?? "?"} · {v.createdAt ? new Date(v.createdAt).toLocaleString() : ""}{v.changeNote ? ` · ${v.changeNote}` : ""}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-white/20 text-white ml-3"
                        disabled={restoreMutation.isPending}
                        onClick={() => restoreMutation.mutate(v.id)}
                        data-testid={`button-restore-${v.id}`}
                      >
                        Restore
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}
