import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useSubscription } from "@/hooks/useSubscription";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Download,
  Lock,
  Search,
  Briefcase,
  TrendingUp,
  Settings,
  FileText,
  Crown,
  Eye,
  CheckCircle2,
  BookOpen,
  Package,
  ArrowRight,
  HelpCircle,
  Unlock,
  Star,
  FileDown,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useLocation, Link } from "wouter";
import { SEO } from "@/components/SEO";
import { Breadcrumb } from "@/components/Breadcrumb";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface VaultTemplate {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  tier: string;
  priceInCents: number;
  features: string[];
  downloadCount: number;
  isPopular: boolean;
  isNew: boolean;
  isBundle: boolean;
  bundledSlugs: string[] | null;
  pageCount: number | null;
  relatedDoctrineChapter: string | null;
  hasAccess: boolean;
  isPurchased: boolean;
  userTier: string;
}

const DOCTRINE_CHAPTER_NAMES: Record<string, string> = {
  "ch-2": "Ch 2: Truth About This Business",
  "ch-4": "Ch 4: Lease Logic",
  "ch-5": "Ch 5: Equipment Intelligence",
  "ch-9": "Ch 9: Funding Your Store",
  "ch-10": "Ch 10: Clean Operations",
  "ch-13": "Ch 13: Staffing & HR",
  "ch-14": "Ch 14: Marketing That Works",
  "ch-15": "Ch 15: Success Doctrine",
  "ch-17": "Ch 17: Selling & Passing the Torch",
};

const categories = [
  { value: "all", label: "All Templates", icon: FileText },
  { value: "bundle", label: "Bundles", icon: Package },
  { value: "buyer", label: "Buyer Tools", icon: Briefcase },
  { value: "operator", label: "Owner / Operator", icon: Settings },
  { value: "vendor", label: "Vendor / Seller", icon: TrendingUp },
];

const TEMPLATE_FAQS = [
  {
    question: "Where do these templates come from?",
    answer: "Every template is built from The Laundromat Doctrine by Nick Kremers and Larry Larsen — three generations of laundromat expertise distilled into professional, ready-to-use documents. Each template references the specific chapter it draws from so you can study the full context inside the Doctrine Academy."
  },
  {
    question: "What format are the templates in?",
    answer: "All templates are delivered as branded PDF documents. They include fillable sections, checklists, and frameworks you can print or use digitally. Templates range from 3 to 30+ pages depending on the tool."
  },
  {
    question: "Can I get all templates at once?",
    answer: "Yes — the Complete Doctrine Toolkit bundles every template into one purchase at a significant discount. You can also get targeted bundles: the Buyer's Toolkit for acquisition tools or the Operator's Toolkit for day-to-day operations."
  },
  {
    question: "Are templates included with my subscription?",
    answer: "Pro subscribers get access to Pro-tier templates. Business and Enterprise subscribers get access to all templates. You can also purchase individual templates or bundles as one-time purchases regardless of your subscription level."
  },
  {
    question: "What's included in the Due Diligence Checklist?",
    answer: "The Due Diligence Checklist uses Larry Larsen's 37-item method covering Physical Inspection, Financial Verification, Lease Review, and Competition Analysis. It includes a GO/NO-GO decision framework so you know exactly when to walk away from a deal."
  },
  {
    question: "How do I use the Lease Red Flag Checklist?",
    answer: "The checklist contains 50 lease traps organized by severity level — Critical, Serious, Moderate, Financial, and Operational. Each trap includes a description, why it matters, and a negotiation script excerpt so you know exactly what to say to your landlord."
  },
];

function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(0)}`;
}

function getTierLabel(tier: string): string {
  const labels: Record<string, string> = {
    free: "Free",
    pro: "Pro",
    business: "Business",
    enterprise: "Enterprise",
  };
  return labels[tier] || tier;
}

export default function Templates() {
  const { user } = useAuth();
  const { hasFeatureAccess } = useSubscription();
  const [, setLocation] = useLocation();
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [previewTemplate, setPreviewTemplate] = useState<VaultTemplate | null>(null);
  const { toast } = useToast();

  const { data: vaultData, isLoading, isError } = useQuery<{ success: boolean; templates: VaultTemplate[]; userTier: string }>({
    queryKey: ["/api/vault/templates"],
  });

  const templates = vaultData?.templates || [];
  const userTier = vaultData?.userTier || "free";

  const downloadMutation = useMutation({
    mutationFn: async (slug: string) => {
      if (!user) {
        setLocation("/pricing");
        throw new Error("Please sign in to download templates.");
      }
      const response = await fetch(`/api/vault/templates/${slug}/download`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Download failed");
      }
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/pdf")) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${slug}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        return { success: true };
      }
      const data = await response.json();
      if (data.downloadUrl) {
        const a = document.createElement("a");
        a.href = data.downloadUrl;
        a.download = data.fileName || `${slug}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        return { success: true };
      }
      return data;
    },
    onSuccess: () => {
      toast({ title: "Template downloaded", description: "Check your downloads folder." });
    },
    onError: (error: Error) => {
      toast({ title: "Download failed", description: error.message || "Please try again or contact support.", variant: "destructive" });
    },
  });

  const handlePreviewPDF = (slug: string) => {
    window.open(`/api/vault/templates/${slug}/preview-pdf`, "_blank");
  };

  const bundles = useMemo(() => templates.filter(t => t.isBundle), [templates]);
  const individualTemplates = useMemo(() => templates.filter(t => !t.isBundle), [templates]);

  const filtered = useMemo(() => {
    const source = selectedCategory === "bundle" ? bundles : individualTemplates;
    return source.filter((t) => {
      const matchesCategory = selectedCategory === "all" || selectedCategory === "bundle" || t.category === selectedCategory;
      const matchesSearch = !searchQuery ||
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [individualTemplates, bundles, selectedCategory, searchQuery]);

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "https://washbizhub.com";

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="The Laundromat Doctrine Toolkit"
        description="Professional templates built from The Laundromat Doctrine — lease red flag checklists, due diligence frameworks, operations checklists, business plans, and."
        canonicalUrl="/templates"
        ogType="website"
        keywords={[
          "laundromat business plan template",
          "laundromat due diligence checklist",
          "laundromat lease checklist",
          "laundromat operations checklist",
          "coin laundry templates",
          "laundromat employee handbook",
          "laundromat financial template",
        ]}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Templates", url: "/templates" },
        ]}
        faqs={TEMPLATE_FAQS}
      />

      <div className="bg-muted/30 border-b">
        <div className="mx-auto max-w-7xl px-6 py-3">
          <Breadcrumb items={[{ name: "Templates & Tools", url: "/templates" }]} />
        </div>
      </div>

      <section className="bg-[#09152B] border-b">
        <div className="max-w-7xl mx-auto px-6 py-12 md:py-16">
          <div className="text-center mb-8">
            <Badge className="mb-4 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">
              <BookOpen className="w-3 h-3 mr-1.5" />
              From The Laundromat Doctrine
            </Badge>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-3" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
              The Doctrine Toolkit
            </h1>
            <p className="text-gray-300 max-w-2xl mx-auto">
              Professional templates and tools built from Nick Kremers & Larry Larsen's three-generation playbook.
              Every document references the Doctrine chapter it comes from.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white/5 border border-white/10 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-[#C8A661]">{isLoading ? "..." : individualTemplates.length}</div>
              <div className="text-xs text-gray-400 mt-1">Templates</div>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-[#C8A661]">{isLoading ? "..." : bundles.length}</div>
              <div className="text-xs text-gray-400 mt-1">Bundles</div>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-[#C8A661]">130+</div>
              <div className="text-xs text-gray-400 mt-1">Total Pages</div>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-[#C8A661]">PDF</div>
              <div className="text-xs text-gray-400 mt-1">Branded Format</div>
            </div>
          </div>

          <div className="mt-8 flex justify-center">
            <Link href="/doctrine">
              <Button className="gap-2 bg-[#C8A661] text-[#09152B] border-[#C8A661]" data-testid="button-go-doctrine">
                <BookOpen className="w-4 h-4" />
                Explore the Full Doctrine Academy
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {bundles.length > 0 && selectedCategory !== "bundle" && (
        <section className="border-b bg-muted/30">
          <div className="max-w-7xl mx-auto px-6 py-10">
            <div className="flex items-center gap-3 mb-6">
              <Package className="w-5 h-5 text-[#C8A661]" />
              <h2 className="text-xl font-bold text-foreground">Save with Bundles</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {bundles.map((bundle) => (
                <Card key={bundle.id} className="bg-card border shadow-sm overflow-hidden hover-elevate" data-testid={`card-bundle-${bundle.slug}`}>
                  <div className="h-1.5 bg-gradient-to-r from-[#C8A661] to-[#2BB5B2]" />
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">
                            <Package className="w-3 h-3 mr-1" />
                            Bundle
                          </Badge>
                          {bundle.isNew && (
                            <Badge className="bg-[#2BB5B2]/20 text-[#2BB5B2] border-[#2BB5B2]/30">New</Badge>
                          )}
                        </div>
                        <h3 className="font-bold text-lg text-foreground" data-testid={`text-bundle-name-${bundle.slug}`}>{bundle.name}</h3>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{bundle.description}</p>
                    <div className="space-y-1.5 mb-4">
                      {bundle.features.slice(0, 4).map((f, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#2BB5B2] flex-shrink-0" />
                          {f}
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between border-t pt-4">
                      <div>
                        <span className="text-2xl font-bold text-foreground">{formatPrice(bundle.priceInCents)}</span>
                        {bundle.pageCount && <span className="text-xs text-muted-foreground ml-2">{bundle.pageCount} pages</span>}
                      </div>
                      {bundle.hasAccess ? (
                        <Button
                          size="sm"
                          className="gap-1.5 bg-[#09152B] text-white border-[#09152B]"
                          onClick={() => downloadMutation.mutate(bundle.slug)}
                          disabled={downloadMutation.isPending}
                          data-testid={`button-download-bundle-${bundle.slug}`}
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          className="gap-1.5 bg-[#C8A661] text-[#09152B] border-[#C8A661]"
                          onClick={() => setLocation("/pricing")}
                          data-testid={`button-buy-bundle-${bundle.slug}`}
                        >
                          <Crown className="w-3.5 h-3.5" />
                          Get Access
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="max-w-7xl mx-auto px-6 py-10">
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-card border"
              data-testid="input-search-templates"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          {categories.map((cat) => {
            const IconComponent = cat.icon;
            const isActive = selectedCategory === cat.value;
            return (
              <Button
                key={cat.value}
                variant="outline"
                size="sm"
                onClick={() => setSelectedCategory(cat.value)}
                className={isActive ? "bg-[#09152B] text-white border-[#09152B]" : ""}
                data-testid={`button-category-${cat.value}`}
              >
                <IconComponent className={`w-4 h-4 mr-1.5 ${isActive ? "text-[#C8A661]" : ""}`} />
                {cat.label}
              </Button>
            );
          })}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C8A661]" />
          </div>
        ) : isError ? (
          <div className="text-center py-16" data-testid="templates-error-state">
            <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-foreground font-semibold mb-2">Unable to load templates</p>
            <p className="text-muted-foreground text-sm mb-6">Check your connection and try again.</p>
            <Button variant="outline" onClick={() => window.location.reload()} data-testid="button-templates-retry">Retry</Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-foreground font-semibold mb-2">No templates found</p>
            <Button variant="outline" onClick={() => { setSearchQuery(""); setSelectedCategory("all"); }} data-testid="button-reset-filters">
              Reset Filters
            </Button>
          </div>
        ) : (
          <>
            <p className="text-sm text-muted-foreground mb-6" data-testid="text-results-count">
              Showing {filtered.length} {selectedCategory === "bundle" ? "bundle" : "template"}{filtered.length !== 1 ? "s" : ""}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((template) => (
                <Card
                  key={template.id}
                  className="bg-card border shadow-sm overflow-hidden flex flex-col h-full hover-elevate"
                  data-testid={`card-template-${template.slug}`}
                >
                  <div className={`h-1 ${template.isBundle ? "bg-gradient-to-r from-[#C8A661] to-[#2BB5B2]" : "bg-[#C8A661]"}`} />

                  <div className="h-40 bg-muted/50 flex items-center justify-center relative">
                    <div className="h-14 w-14 rounded-lg bg-[#09152B] flex items-center justify-center">
                      {template.isBundle ? (
                        <Package className="w-7 h-7 text-[#C8A661]" />
                      ) : (
                        <FileText className="w-7 h-7 text-[#C8A661]" />
                      )}
                    </div>
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      {template.isBundle && (
                        <Badge className="bg-[#C8A661]/90 text-[#09152B] border-0">
                          <Package className="w-3 h-3 mr-1" /> Bundle
                        </Badge>
                      )}
                      {template.isPopular && !template.isBundle && (
                        <Badge className="bg-[#C8A661]/90 text-[#09152B] border-0">
                          <Star className="w-3 h-3 mr-1" /> Popular
                        </Badge>
                      )}
                      {template.isNew && (
                        <Badge className="bg-[#2BB5B2]/90 text-white border-0">New</Badge>
                      )}
                      {template.priceInCents === 0 && (
                        <Badge variant="secondary" className="bg-green-500/90 text-white border-0">Free</Badge>
                      )}
                    </div>
                    {template.pageCount && (
                      <div className="absolute bottom-3 right-3">
                        <Badge variant="secondary" className="text-xs">
                          <FileDown className="w-3 h-3 mr-1" />
                          {template.pageCount} pages
                        </Badge>
                      </div>
                    )}
                  </div>

                  <CardContent className="p-5 flex-1 flex flex-col">
                    <div className="mb-1">
                      <span className="text-xs text-muted-foreground uppercase tracking-wide">
                        {categories.find(c => c.value === template.category)?.label || template.category}
                      </span>
                    </div>
                    <h3 className="font-semibold text-base text-foreground mb-2 line-clamp-2" data-testid={`text-template-name-${template.slug}`}>
                      {template.name}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-3 line-clamp-2" data-testid={`text-template-desc-${template.slug}`}>
                      {template.description}
                    </p>

                    {template.relatedDoctrineChapter && DOCTRINE_CHAPTER_NAMES[template.relatedDoctrineChapter] && (
                      <Link href={`/doctrine/${template.relatedDoctrineChapter}`}>
                        <span className="inline-flex items-center gap-1.5 text-xs text-[#2BB5B2] mb-3 cursor-pointer" data-testid={`link-doctrine-${template.slug}`}>
                          <BookOpen className="w-3 h-3" />
                          {DOCTRINE_CHAPTER_NAMES[template.relatedDoctrineChapter]}
                        </span>
                      </Link>
                    )}

                    <div className="space-y-1 mb-4">
                      {template.features.slice(0, 3).map((f, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                          <CheckCircle2 className="w-3 h-3 text-[#C8A661] flex-shrink-0" />
                          {f}
                        </div>
                      ))}
                      {template.features.length > 3 && (
                        <span className="text-xs text-muted-foreground">+{template.features.length - 3} more</span>
                      )}
                    </div>

                    <div className="mt-auto border-t pt-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          {template.priceInCents > 0 ? (
                            <span className="text-lg font-bold text-foreground">{formatPrice(template.priceInCents)}</span>
                          ) : (
                            <span className="text-lg font-bold text-green-600">Free</span>
                          )}
                          {template.hasAccess && template.priceInCents > 0 && (
                            <Badge variant="outline" className="text-xs border-[#2BB5B2] text-[#2BB5B2]">
                              <Unlock className="w-3 h-3 mr-0.5" /> Included
                            </Badge>
                          )}
                        </div>
                        {!template.hasAccess && template.priceInCents > 0 && (
                          <Badge variant="outline" className="text-xs">
                            {getTierLabel(template.tier)}+
                          </Badge>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 gap-1.5"
                          onClick={() => setPreviewTemplate(template)}
                          data-testid={`button-preview-${template.slug}`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Preview
                        </Button>
                        {template.hasAccess || template.priceInCents === 0 ? (
                          <Button
                            size="sm"
                            className="flex-1 gap-1.5 bg-[#09152B] text-white border-[#09152B]"
                            onClick={() => downloadMutation.mutate(template.slug)}
                            disabled={downloadMutation.isPending}
                            data-testid={`button-download-${template.slug}`}
                          >
                            <Download className="w-3.5 h-3.5" />
                            Download
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            className="flex-1 gap-1.5 bg-[#C8A661] text-[#09152B] border-[#C8A661]"
                            onClick={() => setLocation("/pricing")}
                            data-testid={`button-upgrade-${template.slug}`}
                          >
                            <Lock className="w-3.5 h-3.5" />
                            Upgrade
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}

        <section className="mt-16">
          <Card className="bg-card border shadow-sm overflow-hidden">
            <div className="h-1 bg-[#C8A661]" />
            <CardContent className="p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="h-10 w-10 rounded-lg bg-[#09152B] flex items-center justify-center">
                  <HelpCircle className="h-5 w-5 text-[#C8A661]" />
                </div>
                <h2 className="text-xl font-bold text-foreground">Frequently Asked Questions</h2>
              </div>
              <Accordion type="single" collapsible className="w-full">
                {TEMPLATE_FAQS.map((faq, index) => (
                  <AccordionItem key={index} value={`faq-${index}`} className="border-b border-border">
                    <AccordionTrigger className="text-left text-foreground py-4" data-testid={`accordion-faq-${index}`}>
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground pb-4">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        </section>

        <section className="mt-16">
          <div className="bg-[#09152B] rounded-xl p-8 md:p-12 text-center">
            <div className="h-16 w-16 rounded-full bg-[#C8A661]/20 flex items-center justify-center mx-auto mb-6">
              <BookOpen className="w-8 h-8 text-[#C8A661]" />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">Want the Full Education?</h2>
            <p className="text-gray-300 mb-8 max-w-lg mx-auto">
              These templates are extracted from The Laundromat Doctrine Academy — a 12-chapter interactive course with quizzes, workbooks, and tools.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/doctrine">
                <Button className="gap-2 bg-[#C8A661] text-[#09152B] border-[#C8A661]" data-testid="button-explore-doctrine">
                  <BookOpen className="w-4 h-4" />
                  Explore the Doctrine Academy
                </Button>
              </Link>
              <Link href="/pricing">
                <Button variant="outline" className="gap-2 text-white border-white/30 bg-white/5" data-testid="button-see-pricing">
                  <Crown className="w-4 h-4" />
                  See Pricing
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </div>

      <Dialog open={!!previewTemplate} onOpenChange={() => setPreviewTemplate(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="dialog-template-preview">
          {previewTemplate && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2 mb-2">
                  {previewTemplate.isBundle ? (
                    <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">
                      <Package className="w-3 h-3 mr-1" /> Bundle
                    </Badge>
                  ) : previewTemplate.priceInCents === 0 ? (
                    <Badge variant="secondary" className="bg-green-500/90 text-white border-0">Free</Badge>
                  ) : (
                    <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">
                      <Crown className="w-3 h-3 mr-1" /> {getTierLabel(previewTemplate.tier)}
                    </Badge>
                  )}
                  {previewTemplate.pageCount && (
                    <Badge variant="secondary" className="text-xs">{previewTemplate.pageCount} pages</Badge>
                  )}
                </div>
                <DialogTitle className="text-xl text-foreground">{previewTemplate.name}</DialogTitle>
                <DialogDescription>{previewTemplate.description}</DialogDescription>
              </DialogHeader>

              <div className="space-y-5 mt-4">
                {previewTemplate.relatedDoctrineChapter && DOCTRINE_CHAPTER_NAMES[previewTemplate.relatedDoctrineChapter] && (
                  <div className="bg-[#09152B]/5 dark:bg-[#C8A661]/5 border border-[#C8A661]/20 rounded-lg p-3">
                    <Link href={`/doctrine/${previewTemplate.relatedDoctrineChapter}`}>
                      <span className="flex items-center gap-2 text-sm text-[#C8A661] cursor-pointer" data-testid="link-preview-doctrine">
                        <BookOpen className="w-4 h-4" />
                        Learn the full methodology in {DOCTRINE_CHAPTER_NAMES[previewTemplate.relatedDoctrineChapter]}
                      </span>
                    </Link>
                  </div>
                )}

                <div>
                  <h4 className="font-semibold mb-3 text-foreground text-sm">What's Included</h4>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {previewTemplate.features.map((feature, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <CheckCircle2 className="w-4 h-4 text-[#C8A661] flex-shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t pt-4 flex flex-wrap gap-3">
                  <Button
                    variant="outline"
                    className="gap-2"
                    onClick={() => handlePreviewPDF(previewTemplate.slug)}
                    data-testid="button-preview-pdf"
                  >
                    <Eye className="w-4 h-4" />
                    View Preview PDF
                  </Button>

                  {previewTemplate.hasAccess || previewTemplate.priceInCents === 0 ? (
                    <Button
                      className="flex-1 gap-2 bg-[#09152B] text-white border-[#09152B]"
                      onClick={() => {
                        downloadMutation.mutate(previewTemplate.slug);
                        setPreviewTemplate(null);
                      }}
                      disabled={downloadMutation.isPending}
                      data-testid="button-dialog-download"
                    >
                      <Download className="w-4 h-4" />
                      Download Now
                    </Button>
                  ) : (
                    <Button
                      className="flex-1 gap-2 bg-[#C8A661] text-[#09152B] border-[#C8A661]"
                      onClick={() => setLocation("/pricing")}
                      data-testid="button-dialog-upgrade"
                    >
                      <Lock className="w-4 h-4" />
                      {formatPrice(previewTemplate.priceInCents)} — Upgrade to Download
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
