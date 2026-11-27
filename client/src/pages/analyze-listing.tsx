import { useState, useCallback } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import heroBg from "@assets/AdobeStock_711286802_1765733834364.webp";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { SEO } from "@/components/SEO";
import { SocialShare } from "@/components/SocialShare";
import { NextStepPrompt } from "@/components/NextStepPrompt";
import { EcosystemCTA } from "@/components/EcosystemCTA";

import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Search,
  Upload,
  Link2,
  MapPin,
  DollarSign,
  TrendingUp,
  Clock,
  BarChart3,
  Shield,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  FileText,
  Bookmark,
  GitCompareArrows,
  MessageSquare,
  Download,
  Building2,
  WashingMachine,
  ArrowRight,
  Sparkles,
  FileUp,
  Globe,
  ChevronRight,
} from "lucide-react";

interface AnalysisFinancials {
  capRate: number | null;
  businessCapRate: number | null;
  roi: number | null;
  cashOnCash: number | null;
  paybackMonths: number | null;
  profitMargin: number | null;
  askingMultiple: number | null;
  annualCashFlow: number | null;
  monthlyCashFlow: number | null;
  businessValueImplied: number | null;
}

// Deal type drives which fields show, what the cap rate represents, and how
// missing data is scored. Mirrors the server-side DealType enum.
type DealType = "business_leased" | "business_plus_realestate" | "asset_only" | "real_estate_only";

const DEAL_TYPES: { value: DealType; label: string; sub: string }[] = [
  { value: "business_leased", label: "Business — Leased Space", sub: "Going concern in a leased shop (most common)" },
  { value: "business_plus_realestate", label: "Business + Real Estate", sub: "Building included with the business" },
  { value: "asset_only", label: "Asset / Equipment Only", sub: "Machines for relocation, no business" },
  { value: "real_estate_only", label: "Real Estate Only", sub: "Vacant building or land — no operations" },
];

interface AnalysisAssessment {
  score: number;
  grade: string;
  gradeColor: string;
  summary: string;
  strengths: string[];
  concerns: string[];
  recommendation: string;
}

interface AnalysisResult {
  listing: Record<string, any>;
  financials: AnalysisFinancials;
  assessment: AnalysisAssessment;
  savedItemId?: string;
}

interface FormData {
  dealType: DealType;
  isFsbo: boolean;
  address: string;
  city: string;
  state: string;
  listingTitle: string;
  askingPrice: string;
  monthlyRevenue: string;
  monthlyExpenses: string;
  squareFootage: string;
  washerCount: string;
  dryerCount: string;
  leaseYearsRemaining: string;
  monthlyRent: string;
  equipmentAge: string;
  brokerName: string;
  notes: string;
  // Real-estate-included fields (only used when dealType=business_plus_realestate
  // or real_estate_only).
  realEstateValue: string;
  propertyTaxes: string;
  propertyInsurance: string;
}

const emptyForm: FormData = {
  dealType: "business_leased",
  isFsbo: false,
  address: "",
  city: "",
  state: "",
  listingTitle: "",
  askingPrice: "",
  monthlyRevenue: "",
  monthlyExpenses: "",
  squareFootage: "",
  washerCount: "",
  dryerCount: "",
  leaseYearsRemaining: "",
  monthlyRent: "",
  equipmentAge: "",
  brokerName: "",
  notes: "",
  realEstateValue: "",
  propertyTaxes: "",
  propertyInsurance: "",
};

function formatCurrency(value: number | null): string {
  if (value === null) return "N/A";
  if (Math.abs(value) >= 1000000) return `$${(value / 1000000).toFixed(2)}M`;
  if (Math.abs(value) >= 1000) return `$${Math.round(value / 1000).toLocaleString()}K`;
  return `$${value.toLocaleString()}`;
}

function formatPercent(value: number | null): string {
  if (value === null) return "N/A";
  return `${value.toFixed(1)}%`;
}

const METRIC_EXPLANATIONS: Record<string, { what: string; good: string }> = {
  "Cap Rate": {
    what: "Annual net income as a % of the price you'd pay",
    good: "8%+ is strong, 5-8% is typical, below 5% may be overpriced",
  },
  "Business Cap Rate": {
    what: "Annual business cash flow as a % of the implied business value (asking price minus the building)",
    good: "20%+ is strong for an operating laundromat, 12-20% is typical, below 12% may be overpriced for the business alone",
  },
  "ROI": {
    what: "Total return on your investment over the first year",
    good: "15%+ is excellent, 10-15% is solid, below 10% needs scrutiny",
  },
  "Cash on Cash": {
    what: "How much cash you earn vs. how much cash you put in",
    good: "12%+ is great — your money is working hard for you",
  },
  "Payback Period": {
    what: "How long until you've earned back your full investment",
    good: "Under 5 years is ideal, 5-7 is average, 7+ is a slow return",
  },
  "Profit Margin": {
    what: "What % of revenue you actually keep after all expenses",
    good: "30%+ is healthy, 20-30% is typical, below 20% is tight",
  },
  "Asking Multiple": {
    what: "Price divided by annual cash flow — how many years of profit the seller wants",
    good: "Under 3x is a deal, 3-5x is fair, above 5x means you're paying a premium",
  },
  "Annual Cash Flow": {
    what: "Revenue minus all expenses over a full year",
    good: "This is the cash that goes in your pocket each year",
  },
  "Monthly Cash Flow": {
    what: "What you take home each month after covering every bill",
    good: "Divide by hours worked to see your effective hourly rate",
  },
};

function getMetricSignal(label: string, value: string): { color: string; signal: string } {
  const num = parseFloat(value.replace(/[^0-9.\-]/g, ""));
  if (isNaN(num) || value === "N/A") return { color: "text-muted-foreground", signal: "" };

  if (label === "Cap Rate") {
    if (num >= 8) return { color: "text-emerald-500", signal: "Strong" };
    if (num >= 5) return { color: "text-amber-500", signal: "Average" };
    return { color: "text-red-400", signal: "Low" };
  }
  if (label === "Business Cap Rate") {
    // Business-only cap rates are higher than blended (operating cash on a
    // smaller denominator), so thresholds are tuned higher.
    if (num >= 20) return { color: "text-emerald-500", signal: "Strong" };
    if (num >= 12) return { color: "text-amber-500", signal: "Average" };
    return { color: "text-red-400", signal: "Low" };
  }
  if (label === "ROI") {
    if (num >= 15) return { color: "text-emerald-500", signal: "Excellent" };
    if (num >= 10) return { color: "text-amber-500", signal: "Solid" };
    return { color: "text-red-400", signal: "Weak" };
  }
  if (label === "Cash on Cash") {
    if (num >= 12) return { color: "text-emerald-500", signal: "Great" };
    if (num >= 8) return { color: "text-amber-500", signal: "OK" };
    return { color: "text-red-400", signal: "Low" };
  }
  if (label === "Profit Margin") {
    if (num >= 30) return { color: "text-emerald-500", signal: "Healthy" };
    if (num >= 20) return { color: "text-amber-500", signal: "Typical" };
    return { color: "text-red-400", signal: "Tight" };
  }
  if (label === "Asking Multiple") {
    if (num <= 3) return { color: "text-emerald-500", signal: "Deal" };
    if (num <= 5) return { color: "text-amber-500", signal: "Fair" };
    return { color: "text-red-400", signal: "Premium" };
  }
  if (label === "Payback Period") {
    const months = num;
    if (months <= 60) return { color: "text-emerald-500", signal: "Fast" };
    if (months <= 84) return { color: "text-amber-500", signal: "Average" };
    return { color: "text-red-400", signal: "Slow" };
  }
  return { color: "text-muted-foreground", signal: "" };
}

function MetricCard({
  label,
  value,
  icon: Icon,
  testId,
}: {
  label: string;
  value: string;
  icon: typeof DollarSign;
  testId: string;
}) {
  const explanation = METRIC_EXPLANATIONS[label];
  const signal = getMetricSignal(label, value);

  return (
    <Card className="relative group">
      <CardContent className="pt-5 pb-5 px-4">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#C8A661]/10 dark:bg-[#C8A661]/15 shrink-0">
              <Icon className="h-4 w-4 text-[#C8A661]" />
            </div>
            <span className="text-xs font-medium text-muted-foreground">{label}</span>
          </div>
          {signal.signal && (
            <span className={`text-xs font-bold uppercase tracking-wider ${signal.color}`}>
              {signal.signal}
            </span>
          )}
        </div>
        <p className="text-2xl font-bold tracking-tight" data-testid={testId}>
          {value}
        </p>
        {explanation && (
          <p className="text-xs text-muted-foreground/70 mt-1.5 leading-snug">
            {explanation.what}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default function AnalyzeListing() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [form, setForm] = useState<FormData>(emptyForm);
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  // Default to "url" — most ad / SEO traffic arrives intending to paste a
  // BizBuySell or LoopNet listing. Keep manual as the third tab for power users.
  const [activeTab, setActiveTab] = useState("url");
  const [extracting, setExtracting] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState("");

  const updateForm = (field: keyof FormData, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value as never }));
  };

  // Background CLEANBI peek: when we have an address from URL/file extraction,
  // kick off /api/cleanbi-explorer/analyze in the background so the user sees a
  // location-quality signal BEFORE they click "Analyze Listing". The full
  // analyzer call still runs separately and includes financial inputs.
  const [cleanbiPeek, setCleanbiPeek] = useState<{
    score: number;
    grade: string;
    address: string;
    loading: boolean;
  } | null>(null);

  const populateFormFromExtracted = (extracted: Record<string, any>) => {
    const dealTypeAllowed: DealType[] = ["business_leased", "business_plus_realestate", "asset_only", "real_estate_only"];
    const dealType: DealType = dealTypeAllowed.includes(extracted.dealType) ? extracted.dealType : "business_leased";
    setForm({
      dealType,
      isFsbo: extracted.isFsbo === true,
      address: extracted.address || "",
      city: extracted.city || "",
      state: extracted.state || "",
      listingTitle: extracted.listingTitle || "",
      askingPrice: extracted.askingPrice ? String(extracted.askingPrice) : "",
      monthlyRevenue: extracted.monthlyRevenue ? String(extracted.monthlyRevenue) : "",
      monthlyExpenses: extracted.monthlyExpenses ? String(extracted.monthlyExpenses) : "",
      squareFootage: extracted.squareFootage ? String(extracted.squareFootage) : "",
      washerCount: extracted.washerCount ? String(extracted.washerCount) : "",
      dryerCount: extracted.dryerCount ? String(extracted.dryerCount) : "",
      leaseYearsRemaining: extracted.leaseYearsRemaining ? String(extracted.leaseYearsRemaining) : "",
      monthlyRent: extracted.monthlyRent ? String(extracted.monthlyRent) : "",
      equipmentAge: extracted.equipmentAge ? String(extracted.equipmentAge) : "",
      brokerName: extracted.brokerName || "",
      notes: "",
      realEstateValue: extracted.realEstateValue ? String(extracted.realEstateValue) : "",
      propertyTaxes: extracted.propertyTaxes ? String(extracted.propertyTaxes) : "",
      propertyInsurance: extracted.propertyInsurance ? String(extracted.propertyInsurance) : "",
    });
    setActiveTab("manual");
    toast({ title: "Data extracted! Review and edit before analyzing." });

    // Fire-and-forget CLEANBI peek so the user sees a location signal next to
    // the form. We don't await — the user can start editing immediately. Errors
    // are silent (the peek is purely additive).
    const fullAddress = [extracted.address, extracted.city, extracted.state]
      .filter(Boolean)
      .join(", ");
    if (fullAddress.length > 5) {
      setCleanbiPeek({ score: 0, grade: "", address: fullAddress, loading: true });
      apiRequest("POST", "/api/cleanbi-explorer/analyze", { address: fullAddress, radius: 3 })
        .then((r) => r.json())
        .then((data) => {
          if (data?.success && data?.analysis?.cleanbiScore) {
            setCleanbiPeek({
              score: data.analysis.cleanbiScore,
              grade: data.analysis.grade || "",
              address: fullAddress,
              loading: false,
            });
          } else {
            setCleanbiPeek(null);
          }
        })
        .catch(() => setCleanbiPeek(null));
    }
  };

  const analyzeMutation = useMutation({
    mutationFn: async () => {
      const body: Record<string, any> = { address: form.address, dealType: form.dealType, isFsbo: form.isFsbo };
      if (form.city) body.city = form.city;
      if (form.state) body.state = form.state;
      if (form.listingTitle) body.listingTitle = form.listingTitle;
      if (form.askingPrice) body.askingPrice = Number(form.askingPrice);
      // Skip operating financials when there's no operating business to score.
      const skipOps = form.dealType === "asset_only" || form.dealType === "real_estate_only";
      if (!skipOps && form.monthlyRevenue) body.monthlyRevenue = Number(form.monthlyRevenue);
      if (!skipOps && form.monthlyExpenses) body.monthlyExpenses = Number(form.monthlyExpenses);
      if (form.squareFootage) body.squareFootage = Number(form.squareFootage);
      if (form.washerCount) body.washerCount = Number(form.washerCount);
      if (form.dryerCount) body.dryerCount = Number(form.dryerCount);
      // Lease + rent only meaningful when the buyer is leasing the space.
      if (form.dealType === "business_leased" && form.leaseYearsRemaining) body.leaseYearsRemaining = Number(form.leaseYearsRemaining);
      if (form.dealType === "business_leased" && form.monthlyRent) body.monthlyRent = Number(form.monthlyRent);
      if (form.equipmentAge) body.equipmentAge = Number(form.equipmentAge);
      if (!form.isFsbo && form.brokerName) body.brokerName = form.brokerName;
      if (form.notes) body.notes = form.notes;
      // Real-estate fields only when applicable.
      if ((form.dealType === "business_plus_realestate" || form.dealType === "real_estate_only") && form.realEstateValue) {
        body.realEstateValue = Number(form.realEstateValue);
      }
      if (form.dealType !== "business_leased" && form.dealType !== "asset_only") {
        if (form.propertyTaxes) body.propertyTaxes = Number(form.propertyTaxes);
        if (form.propertyInsurance) body.propertyInsurance = Number(form.propertyInsurance);
      }

      const res = await apiRequest("POST", "/api/analyze-listing/manual", body);
      return res.json() as Promise<AnalysisResult>;
    },
    onSuccess: (data) => {
      setResult(data);
      toast({ title: "Analysis complete!" });
    },
    onError: (err: any) => {
      toast({ title: "Analysis failed", description: err.message, variant: "destructive" });
    },
  });

  const handleFileUpload = useCallback(
    async (file: File) => {
      setFileName(file.name);
      setExtracting(true);
      try {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/analyze-listing/extract-file", {
          method: "POST",
          body: formData,
          credentials: "include",
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "Extraction failed");
        }
        const data = await res.json();
        if (data.extracted) {
          populateFormFromExtracted(data.extracted);
        }
      } catch (err: any) {
        toast({ title: "Extraction failed", description: err.message, variant: "destructive" });
      } finally {
        setExtracting(false);
      }
    },
    [toast],
  );

  const handleUrlExtract = useCallback(async () => {
    const trimmed = url.trim();
    if (!trimmed) return;

    // Friendly client-side validation — catch the common case where someone
    // types an address (or anything that isn't a URL) into the URL field.
    const looksLikeUrl = /^https?:\/\/[^\s]+\.[^\s]+/i.test(trimmed)
      || /^[\w-]+(\.[\w-]+)+(\/.*)?$/i.test(trimmed); // bare domain like bizbuysell.com/...
    if (!looksLikeUrl) {
      toast({
        title: "That doesn't look like a listing URL",
        description: "Paste a full URL (e.g. https://www.bizbuysell.com/...) — or switch to \"Enter Details\" to type the address manually.",
        variant: "destructive",
      });
      return;
    }

    setExtracting(true);
    try {
      const res = await apiRequest("POST", "/api/analyze-listing/extract-url", { url: trimmed });
      const data = await res.json();
      if (data.extracted) {
        populateFormFromExtracted(data.extracted);
      }
    } catch (err: any) {
      const raw = String(err?.message || "");
      // Translate the generic 500 message into something actionable.
      const friendly = /unexpected error/i.test(raw) || !raw
        ? "We couldn't read that page. Some broker sites block bots — try \"Upload Flyer\" or \"Enter Details\" instead."
        : raw;
      toast({
        title: "Couldn't extract that listing",
        description: friendly,
        variant: "destructive",
      });
    } finally {
      setExtracting(false);
    }
  }, [url, toast]);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) handleFileUpload(file);
    },
    [handleFileUpload],
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFileUpload(file);
    },
    [handleFileUpload],
  );

  const gradeColors: Record<string, string> = {
    A: "#22C55E",
    B: "#A3E635",
    C: "#FBBF24",
    "Needs Work": "#C8A661",
  };

  return (
    <>
      <SEO
        title="Analyze Any Listing — AI Laundromat Deal Analyzer (Free)"
        description="Paste a listing, upload a broker flyer, or enter details manually. Get instant CLEANBI scoring, cap rate, ROI, and cash-on-cash analysis."
        canonicalUrl="/analyze-listing"
        ogImage="/og-image.png"
        keywords={[
          "analyze laundromat listing",
          "laundromat deal analyzer",
          "laundromat investment analysis",
          "broker flyer analyzer",
          "laundromat financial analysis",
          "CLEANBI score",
          "laundromat cap rate calculator",
          "coin laundry ROI analysis",
          "laundromat due diligence tool",
          "laundromat valuation tool",
        ]}
        author={{
          name: "Nick Kremers",
          expertise: "Third-generation laundromat professional, Founder & CEO of WashBizHub",
          credentials: "Third-generation laundromat professional, CLEANBI system creator",
        }}
        datePublished="2025-06-01T00:00:00Z"
        dateModified={new Date().toISOString()}
        softwareApplication={{
          name: "WashBizHub Listing Analyzer",
          description:
            "AI-powered laundromat listing analyzer. Upload broker flyers, paste URLs, or enter details manually to get instant investment analysis with CLEANBI scoring.",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web Browser",
          featureList: [
            "AI broker flyer extraction via Gemini Vision",
            "URL listing data extraction",
            "Financial metrics calculation (cap rate, ROI, cash-on-cash, payback)",
            "CLEANBI scoring integration",
            "Investment grade assessment (A, B, C, Needs Work)",
            "Automated strengths and concerns analysis",
            "Auto-save to profile for comparison",
            "Side-by-side listing comparison",
          ],
          offers: [{ name: "Free Analysis", description: "Analyze any listing for free", price: "0", priceCurrency: "USD" }],
        }}
        howTo={{
          name: "How to Analyze a Laundromat Listing",
          description: "Use WashBizHub's AI-powered tool to analyze any laundromat listing in under 60 seconds.",
          totalTime: "PT1M",
          steps: [
            { name: "Choose Your Input Method", text: "Select 'Enter Details' to type in listing data manually, 'Upload Flyer' to upload a broker PDF or image, or 'Paste URL' to extract data from an online listing.", image: "" },
            { name: "Provide Listing Information", text: "Enter the address, asking price, monthly revenue, expenses, square footage, machine count, lease details, and any other available data. For uploads and URLs, AI extracts this automatically.", image: "" },
            { name: "Review Your Analysis", text: "Get an instant investment grade (A through Needs Work), financial metrics including cap rate, ROI, cash-on-cash return, payback period, and profit margin, plus auto-generated strengths and concerns.", image: "" },
            { name: "Take Action", text: "Compare with other saved listings, request an AI Council analysis for deeper insights, or run a full CLEANBI location intelligence report.", image: "" },
          ],
        }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Tools", url: "/tools" },
          { name: "Analyze Any Listing", url: "/analyze-listing" },
        ]}
        speakableContent={[
          "Analyze any laundromat listing with AI. Enter details manually, upload a broker flyer, or paste a URL to get instant financial analysis and investment grading.",
          "The analyzer calculates cap rate, ROI, cash-on-cash return, payback period, profit margin, and asking price multiple for any laundromat deal.",
        ]}
        faqs={[
          {
            question: "How does the laundromat listing analyzer work?",
            answer:
              "Enter listing details manually, upload a broker flyer (PDF or image), or paste a listing URL. Our AI extracts the data, calculates financial metrics like cap rate, ROI, and cash-on-cash return, then provides an investment grade assessment with pros and cons.",
          },
          {
            question: "What financial metrics does the analyzer calculate?",
            answer:
              "The analyzer calculates cap rate, ROI, cash-on-cash return, payback period, profit margin, and asking price multiple. It also assesses lease terms, rent-to-revenue ratio, equipment age, and revenue per square foot.",
          },
          {
            question: "Can I analyze a listing from BizBuySell, LoopNet, or a broker flyer?",
            answer:
              "Yes. Paste the listing URL from any marketplace like BizBuySell, LoopNet, or BusinessesForSale. You can also upload a broker flyer PDF or photo. Our AI (powered by Gemini Vision) extracts the listing data automatically for analysis.",
          },
          {
            question: "What is the CLEANBI grading system?",
            answer:
              "CLEANBI is WashBizHub's proprietary scoring system that grades laundromat opportunities from A (85+, excellent) to Needs Work (below 55). It evaluates financials, lease terms, equipment condition, competition, demographics, and market factors to produce a single investment-grade score.",
          },
          {
            question: "Is the listing analyzer free to use?",
            answer:
              "Yes, the Analyze Any Listing tool is free for registered WashBizHub users. Sign up for a free account to analyze unlimited listings, save analyses to your profile, and compare deals side by side.",
          },
          {
            question: "What is a good cap rate for a laundromat?",
            answer:
              "A cap rate above 15% is considered strong for laundromats, 10-15% is healthy, and 6-10% is average. Below 6% may indicate the asking price is aggressive relative to the cash flow. The analyzer flags these automatically in your assessment.",
          },
          {
            question: "Can I compare multiple listings after analyzing them?",
            answer:
              "Yes. Every analysis is automatically saved to your profile. From your Saved Listings page, select 2-3 listings for side-by-side comparison including financials, scores, and auto-generated pros and cons with winner highlighting per metric.",
          },
        ]}
      />
      <div className="min-h-screen bg-background">
        <div className="relative overflow-hidden border-b" style={{ background: "linear-gradient(135deg, #EFF5FA 0%, #FAFCFE 50%, #F0F7FF 100%)" }}>
          <div className="relative z-10 max-w-5xl mx-auto px-4 py-10 text-center">
            <div className="flex items-center justify-center gap-2 mb-3">
              <Sparkles className="h-6 w-6 text-[#2BB5B2]" />
              <h1 className="text-3xl font-bold text-[#1D3461]" data-testid="text-page-title">
                Analyze Any Listing
              </h1>
            </div>
            <p className="text-[#1D3461]/65 max-w-2xl mx-auto" data-testid="text-page-description">
              Enter details manually, upload a broker flyer, or paste a listing URL. Get instant financial analysis and
              investment grading.
            </p>
            <Link href="/methodology#dry">
              <div className="inline-flex items-center gap-1.5 mt-2 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer bg-[#2BB5B2]/10 border border-[#2BB5B2]/20 text-[#2BB5B2]" data-testid="link-dry-framework">
                D.R.Y. Principle: Due Diligence First <ChevronRight className="h-3 w-3" />
              </div>
            </Link>
            <div className="mt-3">
              <SocialShare
                url="/analyze-listing"
                title="Analyze Any Listing"
                description="Get instant financial analysis and investment grading for any laundromat listing."
                buttonVariant="outline"
                buttonSize="sm"
                className="text-[#1D3461]/60"
              />
            </div>
          </div>
        </div>
        <div className="max-w-5xl mx-auto px-4 py-8">

          {!result && cleanbiPeek && (
            <Card className="mb-4 border-[#C8A661]/30 bg-gradient-to-r from-[#0A1628]/5 to-[#C8A661]/5">
              <CardContent className="py-4 flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-md bg-[#C8A661] text-[#0A1628] font-bold text-sm flex items-center justify-center">
                    {cleanbiPeek.loading ? "…" : (cleanbiPeek.grade || "?")}
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-wider text-[#C8A661] font-bold">CLEANBI Location Peek</div>
                    <div className="text-sm font-semibold" data-testid="text-cleanbi-peek-address">
                      {cleanbiPeek.loading ? "Scoring location…" : `Score ${cleanbiPeek.score} · ${cleanbiPeek.address}`}
                    </div>
                  </div>
                </div>
                {!cleanbiPeek.loading && (
                  <Link href={`/cleanbi-explorer?address=${encodeURIComponent(cleanbiPeek.address)}`}>
                    <Button size="sm" variant="outline" data-testid="button-cleanbi-peek-open">Open in CLEANBI Explorer</Button>
                  </Link>
                )}
              </CardContent>
            </Card>
          )}

          {!result && (
            <Card className="mb-8">
              <CardContent className="pt-6">
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList className="grid w-full grid-cols-3 mb-6">
                    <TabsTrigger value="url" data-testid="tab-url">
                      <Globe className="h-4 w-4 mr-2" />
                      Paste URL
                    </TabsTrigger>
                    <TabsTrigger value="upload" data-testid="tab-upload">
                      <Upload className="h-4 w-4 mr-2" />
                      Upload Flyer
                    </TabsTrigger>
                    <TabsTrigger value="manual" data-testid="tab-manual">
                      <FileText className="h-4 w-4 mr-2" />
                      Enter Details
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="upload">
                    <div className="space-y-5">
                      <div className="rounded-lg border-2 border-[#C8A661]/30 bg-gradient-to-br from-[#C8A661]/[0.06] to-transparent p-5 sm:p-6">
                        <div className="flex items-center gap-2 mb-4">
                          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#C8A661]/15 text-[#C8A661] shrink-0">
                            <FileUp className="h-5 w-5" />
                          </div>
                          <div>
                            <h3 className="text-base font-bold text-foreground">Upload a broker flyer</h3>
                            <p className="text-xs text-muted-foreground">
                              Best when the listing URL is blocked — AI reads your PDF or image directly.
                            </p>
                          </div>
                        </div>

                        <div
                          className={`border-2 border-dashed rounded-md p-8 text-center transition-colors cursor-pointer ${
                            dragOver
                              ? "border-[#C8A661] bg-[#C8A661]/5"
                              : "border-muted-foreground/25 hover:border-[#C8A661]/50 hover:bg-[#C8A661]/3"
                          }`}
                          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                          onDragLeave={() => setDragOver(false)}
                          onDrop={handleDrop}
                          data-testid="dropzone-upload"
                          onClick={() => !extracting && document.getElementById("file-upload-input")?.click()}
                        >
                          {extracting ? (
                            <div className="space-y-3">
                              <Loader2 className="h-10 w-10 mx-auto animate-spin text-[#C8A661]" />
                              <p className="text-sm font-medium">Extracting listing data from {fileName}…</p>
                              <p className="text-xs text-muted-foreground">
                                AI is reading the document and pulling out key details
                              </p>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              <FileUp className="h-10 w-10 mx-auto text-[#C8A661]/50" />
                              <p className="text-sm font-semibold">Drag &amp; drop your file here</p>
                              <p className="text-xs text-muted-foreground">PDF, JPEG, PNG, or WebP · max 15MB</p>
                              <label onClick={(e) => e.stopPropagation()}>
                                <input
                                  id="file-upload-input"
                                  type="file"
                                  accept=".pdf,image/jpeg,image/png,image/webp"
                                  className="hidden"
                                  onChange={handleFileInput}
                                  data-testid="input-file-upload"
                                />
                                <Button
                                  variant="outline"
                                  className="h-10 px-6 border-[#C8A661]/40 text-[#C8A661] hover:bg-[#C8A661]/10 hover:border-[#C8A661]"
                                  asChild
                                >
                                  <span data-testid="button-choose-file">
                                    <Upload className="h-4 w-4 mr-2" />
                                    Choose File
                                  </span>
                                </Button>
                              </label>
                            </div>
                          )}
                        </div>

                        <ul className="mt-4 grid sm:grid-cols-2 gap-x-4 gap-y-1.5 text-[12px] text-muted-foreground">
                          <li className="flex items-start gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#2BB5B2]" />
                            <span>Works with broker PDFs, listing screenshots, and photos</span>
                          </li>
                          <li className="flex items-start gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#2BB5B2]" />
                            <span>AI extracts price, revenue, machines &amp; address automatically</span>
                          </li>
                          <li className="flex items-start gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#2BB5B2]" />
                            <span>Ideal when BizBuySell or LoopNet blocks automated reads</span>
                          </li>
                          <li className="flex items-start gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#2BB5B2]" />
                            <span>Review extracted data before analyzing — edit anything</span>
                          </li>
                        </ul>
                      </div>

                      <p className="text-xs text-muted-foreground text-center">
                        Have a listing URL?{" "}
                        <button type="button" className="underline hover:text-[#C8A661]" onClick={() => setActiveTab("url")}>
                          Paste it instead
                        </button>
                        {" "}or{" "}
                        <button type="button" className="underline hover:text-[#C8A661]" onClick={() => setActiveTab("manual")}>
                          enter details manually
                        </button>.
                      </p>
                    </div>
                  </TabsContent>

                  <TabsContent value="url">
                    <div className="space-y-5">
                      <div className="rounded-lg border-2 border-[#C8A661]/30 bg-gradient-to-br from-[#C8A661]/[0.06] to-transparent p-5 sm:p-6">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#C8A661]/15 text-[#C8A661] shrink-0">
                            <Link2 className="h-5 w-5" />
                          </div>
                          <div>
                            <h3 className="text-base font-bold text-foreground">Paste any listing URL</h3>
                            <p className="text-xs text-muted-foreground">
                              We auto-extract price, revenue, machines + run CLEANBI on the address.
                            </p>
                          </div>
                        </div>

                        <Label htmlFor="listing-url" className="sr-only">Listing URL</Label>
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                          <Input
                            id="listing-url"
                            type="url"
                            placeholder="https://www.bizbuysell.com/Business-Opportunity/..."
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            className="flex-1 h-11 text-base"
                            data-testid="input-listing-url"
                          />
                          <Button
                            onClick={handleUrlExtract}
                            disabled={!url.trim() || extracting}
                            className="h-11 px-6 bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90 font-bold"
                            data-testid="button-extract-url"
                          >
                            {extracting ? (
                              <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Extracting…</>
                            ) : (
                              <><Search className="h-4 w-4 mr-2" /> Analyze Listing</>
                            )}
                          </Button>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-3 text-xs">
                          <span className="text-muted-foreground font-semibold uppercase tracking-wide">Works with</span>
                          <Badge variant="outline" className="text-xs border-[#C8A661]/30">BizBuySell</Badge>
                          <Badge variant="outline" className="text-xs border-[#C8A661]/30">LoopNet</Badge>
                          <Badge variant="outline" className="text-xs border-[#C8A661]/30">BusinessesForSale</Badge>
                          <Badge variant="outline" className="text-xs border-[#C8A661]/30">BusinessBroker.net</Badge>
                          <Badge variant="outline" className="text-xs border-[#C8A661]/30">Broker direct</Badge>
                        </div>

                        <ul className="mt-4 grid sm:grid-cols-2 gap-x-4 gap-y-1.5 text-[12px] text-muted-foreground">
                          <li className="flex items-start gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#2BB5B2]" />
                            <span>Auto-pulls asking price, revenue, expenses, machines</span>
                          </li>
                          <li className="flex items-start gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#2BB5B2]" />
                            <span>CLEANBI 17-factor location score on the address</span>
                          </li>
                          <li className="flex items-start gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#2BB5B2]" />
                            <span>Cap rate, ROI, cash-on-cash, payback — instantly</span>
                          </li>
                          <li className="flex items-start gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#2BB5B2]" />
                            <span>Auto-saves to your dashboard for side-by-side comparison</span>
                          </li>
                        </ul>
                      </div>

                      {extracting && (
                        <div className="flex items-center gap-3 p-4 bg-muted/30 rounded-md">
                          <Loader2 className="h-5 w-5 animate-spin text-[#C8A661] shrink-0" />
                          <div>
                            <p className="text-sm font-medium">Extracting listing data…</p>
                            <p className="text-xs text-muted-foreground">
                              AI is reading the page and pulling out key details
                            </p>
                          </div>
                        </div>
                      )}

                      <p className="text-xs text-muted-foreground text-center">
                        Don't have a URL? Switch to <button
                          type="button"
                          className="underline hover:text-[#C8A661]"
                          onClick={() => setActiveTab("upload")}
                          data-testid="link-switch-upload"
                        >
                          upload a flyer
                        </button> or <button
                          type="button"
                          className="underline hover:text-[#C8A661]"
                          onClick={() => setActiveTab("manual")}
                          data-testid="link-switch-manual"
                        >
                          enter details manually
                        </button>.
                      </p>
                    </div>
                  </TabsContent>

                  <TabsContent value="manual">
                    <div className="space-y-6">
                      {/* Deal type drives which fields show + how the analyzer
                          scores missing data. Most listings are leased going
                          concerns, but RE-included, FSBO, and asset-only deals
                          all behave differently. */}
                      <div className="space-y-2">
                        <Label className="text-sm font-semibold">What kind of deal is this?</Label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {DEAL_TYPES.map((dt) => {
                            const selected = form.dealType === dt.value;
                            return (
                              <button
                                key={dt.value}
                                type="button"
                                onClick={() => updateForm("dealType", dt.value)}
                                data-testid={`button-deal-type-${dt.value}`}
                                className={`text-left rounded-md border p-3 hover-elevate active-elevate-2 ${
                                  selected
                                    ? "border-[#C8A661] bg-[#C8A661]/5"
                                    : "border-border bg-background"
                                }`}
                              >
                                <div className="text-sm font-semibold">{dt.label}</div>
                                <div className="text-xs text-muted-foreground mt-0.5">{dt.sub}</div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                          <Label htmlFor="address">
                            Address <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            id="address"
                            placeholder="123 Main St, City, State"
                            value={form.address}
                            onChange={(e) => updateForm("address", e.target.value)}
                            data-testid="input-address"
                          />
                        </div>
                        <div>
                          <Label htmlFor="city">City</Label>
                          <Input
                            id="city"
                            placeholder="City"
                            value={form.city}
                            onChange={(e) => updateForm("city", e.target.value)}
                            data-testid="input-city"
                          />
                        </div>
                        <div>
                          <Label htmlFor="state">State</Label>
                          <Input
                            id="state"
                            placeholder="CA"
                            value={form.state}
                            onChange={(e) => updateForm("state", e.target.value)}
                            data-testid="input-state"
                          />
                        </div>
                        <div>
                          <Label htmlFor="askingPrice">Asking Price ($)</Label>
                          <Input
                            id="askingPrice"
                            type="number"
                            placeholder="350000"
                            value={form.askingPrice}
                            onChange={(e) => updateForm("askingPrice", e.target.value)}
                            data-testid="input-asking-price"
                          />
                        </div>
                        {form.dealType !== "asset_only" && form.dealType !== "real_estate_only" && (
                          <>
                            <div>
                              <Label htmlFor="monthlyRevenue">Monthly Revenue ($)</Label>
                              <Input
                                id="monthlyRevenue"
                                type="number"
                                placeholder="25000"
                                value={form.monthlyRevenue}
                                onChange={(e) => updateForm("monthlyRevenue", e.target.value)}
                                data-testid="input-monthly-revenue"
                              />
                            </div>
                            <div>
                              <Label htmlFor="monthlyExpenses">Monthly Expenses ($)</Label>
                              <Input
                                id="monthlyExpenses"
                                type="number"
                                placeholder="15000"
                                value={form.monthlyExpenses}
                                onChange={(e) => updateForm("monthlyExpenses", e.target.value)}
                                data-testid="input-monthly-expenses"
                              />
                            </div>
                          </>
                        )}
                        <div>
                          <Label htmlFor="squareFootage">Square Footage</Label>
                          <Input
                            id="squareFootage"
                            type="number"
                            placeholder="3000"
                            value={form.squareFootage}
                            onChange={(e) => updateForm("squareFootage", e.target.value)}
                            data-testid="input-square-footage"
                          />
                        </div>
                        <div>
                          <Label htmlFor="washerCount">Washers</Label>
                          <Input
                            id="washerCount"
                            type="number"
                            placeholder="20"
                            value={form.washerCount}
                            onChange={(e) => updateForm("washerCount", e.target.value)}
                            data-testid="input-washer-count"
                          />
                        </div>
                        <div>
                          <Label htmlFor="dryerCount">Dryers</Label>
                          <Input
                            id="dryerCount"
                            type="number"
                            placeholder="20"
                            value={form.dryerCount}
                            onChange={(e) => updateForm("dryerCount", e.target.value)}
                            data-testid="input-dryer-count"
                          />
                        </div>
                        {/* Lease + rent only shown for leased going concerns.
                            For owned RE we show property carry costs instead. */}
                        {form.dealType === "business_leased" && (
                          <>
                            <div>
                              <Label htmlFor="leaseYearsRemaining">Lease Years Remaining</Label>
                              <Input
                                id="leaseYearsRemaining"
                                type="number"
                                placeholder="8"
                                value={form.leaseYearsRemaining}
                                onChange={(e) => updateForm("leaseYearsRemaining", e.target.value)}
                                data-testid="input-lease-years"
                              />
                            </div>
                            <div>
                              <Label htmlFor="monthlyRent">Monthly Rent ($)</Label>
                              <Input
                                id="monthlyRent"
                                type="number"
                                placeholder="5000"
                                value={form.monthlyRent}
                                onChange={(e) => updateForm("monthlyRent", e.target.value)}
                                data-testid="input-monthly-rent"
                              />
                            </div>
                          </>
                        )}
                        {(form.dealType === "business_plus_realestate" || form.dealType === "real_estate_only") && (
                          <>
                            <div>
                              <Label htmlFor="realEstateValue">Real Estate Value ($)</Label>
                              <Input
                                id="realEstateValue"
                                type="number"
                                placeholder="400000"
                                value={form.realEstateValue}
                                onChange={(e) => updateForm("realEstateValue", e.target.value)}
                                data-testid="input-real-estate-value"
                              />
                              <p className="text-xs text-muted-foreground mt-1">
                                The portion of the asking price for the building. Lets us split business cap rate from RE.
                              </p>
                            </div>
                            <div>
                              <Label htmlFor="propertyTaxes">Property Taxes (annual $)</Label>
                              <Input
                                id="propertyTaxes"
                                type="number"
                                placeholder="6000"
                                value={form.propertyTaxes}
                                onChange={(e) => updateForm("propertyTaxes", e.target.value)}
                                data-testid="input-property-taxes"
                              />
                            </div>
                            <div>
                              <Label htmlFor="propertyInsurance">Property Insurance (annual $)</Label>
                              <Input
                                id="propertyInsurance"
                                type="number"
                                placeholder="2400"
                                value={form.propertyInsurance}
                                onChange={(e) => updateForm("propertyInsurance", e.target.value)}
                                data-testid="input-property-insurance"
                              />
                            </div>
                          </>
                        )}
                        <div>
                          <Label htmlFor="equipmentAge">
                            Equipment Age (years)
                            {form.dealType === "asset_only" && <span className="text-destructive ml-1">*</span>}
                          </Label>
                          <Input
                            id="equipmentAge"
                            type="number"
                            placeholder="5"
                            value={form.equipmentAge}
                            onChange={(e) => updateForm("equipmentAge", e.target.value)}
                            data-testid="input-equipment-age"
                          />
                        </div>
                        {!form.isFsbo && (
                          <div>
                            <Label htmlFor="brokerName">Listed By (Broker / Brokerage)</Label>
                            <Input
                              id="brokerName"
                              placeholder="John Smith Brokerage"
                              value={form.brokerName}
                              onChange={(e) => updateForm("brokerName", e.target.value)}
                              data-testid="input-broker-name"
                            />
                          </div>
                        )}
                        <div className={`${form.isFsbo ? "md:col-span-2" : ""} flex items-center gap-2 pt-2`}>
                          <Checkbox
                            id="isFsbo"
                            checked={form.isFsbo}
                            onCheckedChange={(v) => updateForm("isFsbo", v === true)}
                            data-testid="checkbox-fsbo"
                          />
                          <Label htmlFor="isFsbo" className="text-sm font-normal cursor-pointer">
                            Listed by owner (FSBO — no broker)
                          </Label>
                        </div>
                        <div>
                          <Label htmlFor="listingTitle">Listing Title</Label>
                          <Input
                            id="listingTitle"
                            placeholder="Profitable Laundromat - Busy Location"
                            value={form.listingTitle}
                            onChange={(e) => updateForm("listingTitle", e.target.value)}
                            data-testid="input-listing-title"
                          />
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="notes">Additional Notes</Label>
                        <Textarea
                          id="notes"
                          placeholder="Any additional details about the listing..."
                          value={form.notes}
                          onChange={(e) => updateForm("notes", e.target.value)}
                          rows={3}
                          className="resize-none"
                          data-testid="textarea-notes"
                        />
                      </div>
                      <Button
                        className="w-full"
                        onClick={() => analyzeMutation.mutate()}
                        disabled={!form.address.trim() || analyzeMutation.isPending || !user}
                        data-testid="button-analyze"
                      >
                        {analyzeMutation.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Analyzing...
                          </>
                        ) : (
                          <>
                            <BarChart3 className="h-4 w-4 mr-2" />
                            Analyze Listing
                          </>
                        )}
                      </Button>
                      {!user && (
                        <p className="text-center text-sm text-muted-foreground">
                          <Link href="/sign-in?redirect_url=%2Fanalyze-listing" className="underline" data-testid="link-login">
                            Sign in
                          </Link>{" "}
                          to analyze listings and save results.
                        </p>
                      )}
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          )}

          {result && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <Button
                  variant="outline"
                  onClick={() => {
                    setResult(null);
                    setForm(emptyForm);
                  }}
                  data-testid="button-new-analysis"
                >
                  <ArrowRight className="h-4 w-4 mr-2 rotate-180" />
                  New Analysis
                </Button>
              </div>

              <Card className="overflow-visible border-l-0 border-r-0 border-t-0 rounded-xl" style={{ borderBottom: `3px solid ${result.assessment.gradeColor}` }}>
                <CardContent className="pt-6 pb-6">
                  <div className="flex flex-col md:flex-row items-start gap-6">
                    <div className="flex items-center gap-5 shrink-0">
                      <div
                        className="w-24 h-24 rounded-xl flex flex-col items-center justify-center text-white shrink-0 shadow-lg"
                        style={{ backgroundColor: result.assessment.gradeColor }}
                        data-testid="badge-grade"
                      >
                        <span className="text-3xl font-black leading-none">{result.assessment.grade}</span>
                        <span className="text-xs font-semibold uppercase tracking-wider opacity-80 mt-0.5">Grade</span>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Investment Score</p>
                        <p className="text-4xl font-black tracking-tight" data-testid="text-score">
                          {result.assessment.score}
                          <span className="text-xl text-muted-foreground font-normal ml-0.5">/100</span>
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Based on the financial data you provided
                        </p>
                      </div>
                    </div>
                    <div className="flex-1 min-w-0 md:border-l md:pl-6 border-border">
                      <h2 className="text-xl font-bold mb-1.5" data-testid="text-listing-title">
                        {result.listing.listingTitle ||
                          result.listing.address ||
                          "Listing Analysis"}
                      </h2>
                      {(result.listing.city || result.listing.state) && (
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-3">
                          <MapPin className="h-4 w-4 shrink-0 text-[#C8A661]" />
                          <span data-testid="text-location">
                            {[result.listing.address, result.listing.city, result.listing.state]
                              .filter(Boolean)
                              .join(", ")}
                          </span>
                        </div>
                      )}
                      <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-summary">
                        {result.assessment.summary}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="rounded-lg px-4 py-3 bg-muted/50 border border-border">
                <p className="text-xs text-muted-foreground text-center">
                  <span className="font-semibold text-foreground">How to read these numbers:</span> Each metric below includes a plain-English explanation and a color-coded signal — <span className="text-emerald-500 font-semibold">green</span> means strong, <span className="text-amber-500 font-semibold">amber</span> is average, and <span className="text-red-400 font-semibold">red</span> needs attention.
                </p>
              </div>

              {/* Deal-type context badge — explains which financial frame we
                  used so users don't read a "low" blended cap rate as a flaw
                  on a deal where the building is included. */}
              {result.listing?.dealType && result.listing.dealType !== "business_leased" && (
                <div className="flex flex-wrap items-center gap-2 mb-3" data-testid="badge-deal-type-result">
                  <Badge variant="outline" className="border-[#C8A661]/40 text-[#C8A661]">
                    {DEAL_TYPES.find((d) => d.value === result.listing.dealType)?.label || result.listing.dealType}
                  </Badge>
                  {result.listing.isFsbo && (
                    <Badge variant="outline" className="border-emerald-500/40 text-emerald-500">
                      Listed by owner (FSBO)
                    </Badge>
                  )}
                  {result.financials.businessCapRate !== null && result.financials.businessValueImplied !== null && (
                    <span className="text-xs text-muted-foreground">
                      Business value implied: {formatCurrency(result.financials.businessValueImplied)} · Business cap rate scored, not blended
                    </span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <MetricCard
                  label={result.financials.businessCapRate !== null ? "Business Cap Rate" : "Cap Rate"}
                  value={formatPercent(result.financials.businessCapRate ?? result.financials.capRate)}
                  icon={TrendingUp}
                  testId="text-cap-rate"
                />
                <MetricCard
                  label="ROI"
                  value={formatPercent(result.financials.roi)}
                  icon={TrendingUp}
                  testId="text-roi"
                />
                <MetricCard
                  label="Cash on Cash"
                  value={formatPercent(result.financials.cashOnCash)}
                  icon={DollarSign}
                  testId="text-cash-on-cash"
                />
                <MetricCard
                  label="Payback Period"
                  value={
                    result.financials.paybackMonths !== null
                      ? `${result.financials.paybackMonths} mo`
                      : "N/A"
                  }
                  icon={Clock}
                  testId="text-payback-period"
                />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <MetricCard
                  label="Profit Margin"
                  value={formatPercent(result.financials.profitMargin)}
                  icon={BarChart3}
                  testId="text-profit-margin"
                />
                <MetricCard
                  label="Asking Multiple"
                  value={
                    result.financials.askingMultiple !== null
                      ? `${result.financials.askingMultiple}x`
                      : "N/A"
                  }
                  icon={DollarSign}
                  testId="text-asking-multiple"
                />
                <MetricCard
                  label="Annual Cash Flow"
                  value={formatCurrency(result.financials.annualCashFlow)}
                  icon={DollarSign}
                  testId="text-annual-cash-flow"
                />
                <MetricCard
                  label="Monthly Cash Flow"
                  value={formatCurrency(result.financials.monthlyCashFlow)}
                  icon={DollarSign}
                  testId="text-monthly-cash-flow"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="border-emerald-500/20">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-emerald-500/10 shrink-0">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      </div>
                      <span>What Looks Good</span>
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">Positive indicators based on the numbers you provided</p>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {result.assessment.strengths.map((s, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-3 text-sm leading-relaxed"
                          data-testid={`text-strength-${i}`}
                        >
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                      {result.assessment.strengths.length === 0 && (
                        <li className="text-sm text-muted-foreground">
                          Not enough data to identify specific strengths — try adding more financial details.
                        </li>
                      )}
                    </ul>
                  </CardContent>
                </Card>

                <Card className="border-amber-500/20">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-amber-500/10 shrink-0">
                        <AlertTriangle className="h-4 w-4 text-amber-500" />
                      </div>
                      <span>What to Watch</span>
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">Areas that may need more research or negotiation</p>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {result.assessment.concerns.map((c, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-3 text-sm leading-relaxed"
                          data-testid={`text-concern-${i}`}
                        >
                          <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                          <span>{c}</span>
                        </li>
                      ))}
                      {result.assessment.concerns.length === 0 && (
                        <li className="text-sm text-muted-foreground">
                          No red flags found — but always verify the numbers independently before signing.
                        </li>
                      )}
                    </ul>
                  </CardContent>
                </Card>
              </div>

              <Card className="border-[#C8A661]/20 bg-gradient-to-r from-[#C8A661]/5 to-transparent dark:from-[#C8A661]/10">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-[#C8A661]/10 shrink-0">
                      <Shield className="h-4 w-4 text-[#C8A661]" />
                    </div>
                    <span>Our Recommendation</span>
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">Based on the financial profile of this deal</p>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed" data-testid="text-recommendation">
                    {result.assessment.recommendation}
                  </p>
                </CardContent>
              </Card>

              <NextStepPrompt
                context="after-analysis"
                showNextCta
                dynamicHrefs={{
                  "/cleanbi-explorer": `/cleanbi-explorer?address=${encodeURIComponent(result.listing.address || "")}`,
                  "/washbizhub-consulting": `/washbizhub-consulting?address=${encodeURIComponent(result.listing.address || "")}`,
                }}
              />
            </div>
          )}

          {result && (
            <Card className="mt-6 border-[#C8A661]/20" data-testid="card-credit-upsell-cleanbi">
              <CardContent className="py-4 px-5">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                  <div className="flex-1">
                    <p className="text-sm font-semibold">Want deeper intelligence on this location?</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Run a full CLEANBI report: 17-factor scoring, demographics, competitor map, revenue projections, and AI recommendations.
                    </p>
                  </div>
                  <Link href={`/cleanbi-explorer?address=${encodeURIComponent(result.listing?.address || "")}`}>
                    <Button size="sm" className="bg-[#C8A661] text-[#0A1628] shrink-0" data-testid="button-run-cleanbi-from-listing">
                      Run CLEANBI Report <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          )}

          <EcosystemCTA context="marketplace" title="Explore More Tools" subtitle="Location scoring, equipment sourcing, diagnostics — everything to find and evaluate your next laundromat." showNextCta />
        </div>
      </div>
    </>
  );
}
