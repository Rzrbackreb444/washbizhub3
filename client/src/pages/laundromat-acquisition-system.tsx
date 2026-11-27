import { SEO } from "@/components/SEO";
import { readUtmAttribution } from "@/lib/utm";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ShieldCheck, Zap, FileText, BarChart3, HelpCircle, Star, CheckCircle2, Check, Monitor, Lock, Eye, ClipboardList, Brain, MapPin, Users, DollarSign, Building2, Car } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const BUNDLE_RETAIL = 639;
const BUNDLE_PRICE = 297;

const JSONLD_PRODUCT = {
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "Laundromat Acquisition System Bundle",
  "description": "The complete laundromat buyer's system: Due Diligence Checklist, AI Business Plan Generator, CLEANBI Pro Location Report, AI Deal Snapshot Analysis, and POS Operations Starter Kit. Bundle valued at $639, available for $297.",
  "brand": { "@type": "Brand", "name": "WashBizHub" },
  "offers": {
    "@type": "Offer",
    "price": "297.00",
    "priceCurrency": "USD",
    "availability": "https://schema.org/InStock",
    "url": "https://washbizhub.com/laundromat-acquisition-system"
  },
};

const INCLUDED_TOOLS = [
  {
    title: "Due Diligence Checklist",
    retailPrice: 97,
    icon: CheckCircle2,
    description: "47-point buyer's checklist covering financials, equipment, lease, competition, and legal requirements.",
    benefit: "The questions that protect you from costly mistakes.",
    tag: "Printable + Digital"
  },
  {
    title: "AI Business Plan Generator",
    retailPrice: 197,
    icon: FileText,
    description: "Bank-ready business plan created in minutes. Professionally structured for SBA lenders.",
    benefit: "SBA lenders require it. We generate it for you.",
    tag: "PDF Export Included"
  },
  {
    title: "CLEANBI Pro Location Report",
    retailPrice: 149,
    icon: BarChart3,
    description: "Full 17-factor demographic and market analysis for any US address — renter density, competition, income, traffic, and more. Includes the complete detailed breakdown, not just a letter grade.",
    benefit: "Know if the location is an A, B, or C before you make an offer.",
    tag: "Covers Unlimited Locations"
  },
  {
    title: "AI Deal Snapshot Analysis",
    retailPrice: 99,
    icon: Zap,
    description: "Instant AI verdict on any deal with comparable market data, risk flags, and a recommended offer range.",
    benefit: "A second opinion from AI trained on thousands of laundromat deals.",
    tag: "Comparable Sales Included"
  },
  {
    title: "POS Operations Starter Kit",
    retailPrice: 97,
    icon: Monitor,
    description: "Full access to the WashBizHub POS Command Center — WDF order management, machine tracking, repair logs, preventive maintenance scheduler, route optimization, and built-in Stripe payment processing.",
    benefit: "Run your new store from day one. No extra POS software needed.",
    tag: "Day-One Operations Ready"
  }
];

function CheckoutButton({ className, label, testId }: { className?: string; label: string; testId: string }) {
  const { toast } = useToast();
  const checkoutMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/vault/bundle-checkout", readUtmAttribution());
      return res.json();
    },
    onSuccess: (data) => {
      if (data.url) window.location.href = data.url;
    },
    onError: (error: Error) => {
      toast({
        title: "Checkout Error",
        description: error.message || "Unable to start checkout. Please try again.",
        variant: "destructive",
      });
    }
  });

  return (
    <Button
      size="lg"
      className={className}
      onClick={() => checkoutMutation.mutate()}
      disabled={checkoutMutation.isPending}
      data-testid={testId}
    >
      {checkoutMutation.isPending ? "Processing..." : label}
    </Button>
  );
}

export default function LaundromatAcquisitionSystem() {
  return (
    <div className="min-h-screen bg-[#09152B] text-white">
      <SEO
        title="Laundromat Acquisition System — Buyer's Bundle"
        description="The complete laundromat buyer's system. Due diligence checklist, AI business plan, CLEANBI Pro report, and deal analysis — bundled together for $297."
        canonicalUrl="/laundromat-acquisition-system"
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSONLD_PRODUCT) }} />

      {/* ── Hero ────────────────────────────────────────────────────────── */}
      <section className="py-20 px-4 sm:px-6 text-center">
        <div className="max-w-4xl mx-auto">
          <Badge className="mb-6 bg-[#C8A661] text-[#09152B] px-4 py-1.5 text-sm font-bold tracking-wide">
            Limited Introductory Pricing — ${BUNDLE_PRICE} (Reg. ${BUNDLE_RETAIL})
          </Badge>

          <h1 className="text-4xl md:text-6xl font-extrabold mb-6 tracking-tight leading-tight">
            The Complete Laundromat{" "}
            <span className="text-[#C8A661]">Buyer's System</span>
          </h1>

          <p className="text-xl md:text-2xl text-gray-300 mb-10 max-w-2xl mx-auto leading-relaxed">
            Everything you need to find, analyze, finance, and close on the right
            laundromat — without hiring expensive consultants.
          </p>

          <CheckoutButton
            label={`Get Instant Access — $${BUNDLE_PRICE}`}
            testId="button-get-access-hero"
            className="w-full sm:w-auto px-12 h-16 text-xl font-bold rounded-md bg-[#C8A661] text-[#09152B] hover:bg-[#C8A661]/90"
          />

          <div className="mt-10 flex flex-wrap justify-center gap-6 text-sm text-gray-400">
            <span className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#22C55E]" /> 30-Day Money-Back Guarantee
            </span>
            <span className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-[#C8A661]" /> Instant Digital Access
            </span>
            <span className="flex items-center gap-2">
              <Star className="w-5 h-5 text-[#C8A661]" /> Used by 80,000+ Professionals
            </span>
          </div>
        </div>
      </section>

      {/* ── What's Included — value anchor cards ───────────────────────── */}
      <section className="py-16 px-4 sm:px-6 bg-[#0A1628]/60">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-3">What's Included</h2>
            <p className="text-gray-400 text-lg">Four tools. Four protections. One price.</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {INCLUDED_TOOLS.map((tool) => (
              <Card
                key={tool.title}
                className="bg-[#09152B] border border-white/8 overflow-hidden"
                data-testid={`card-tool-${tool.title.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <CardContent className="p-0">
                  {/* Value header strip */}
                  <div
                    className="flex items-center justify-between px-5 py-3"
                    style={{ background: "rgba(200,166,97,0.07)", borderBottom: "1px solid rgba(200,166,97,0.15)" }}
                  >
                    <span className="text-xs font-bold tracking-widest uppercase text-[#C8A661]/60">
                      {tool.tag}
                    </span>
                    <div className="flex items-center gap-3">
                      {/* Crossed-out retail price — the anchor */}
                      <span
                        className="text-lg font-bold line-through"
                        style={{ color: "rgba(200,166,97,0.45)", textDecorationColor: "rgba(200,166,97,0.6)" }}
                        aria-label={`Retail value $${tool.retailPrice}`}
                      >
                        ${tool.retailPrice}
                      </span>
                      {/* Included badge */}
                      <span
                        className="flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full"
                        style={{ background: "rgba(34,197,94,0.15)", color: "#22C55E", border: "1px solid rgba(34,197,94,0.3)" }}
                      >
                        <Check className="w-3 h-3" /> Included
                      </span>
                    </div>
                  </div>

                  {/* Card body */}
                  <div className="p-5">
                    <div className="flex items-start gap-4">
                      <div className="p-2.5 rounded-lg shrink-0 mt-0.5" style={{ background: "rgba(200,166,97,0.12)" }}>
                        <tool.icon className="w-6 h-6 text-[#C8A661]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-bold text-white mb-1">{tool.title}</h3>
                        <p className="text-gray-400 text-sm leading-relaxed mb-3">{tool.description}</p>
                        <div
                          className="px-3 py-2 rounded text-sm italic"
                          style={{ background: "rgba(255,255,255,0.04)", borderLeft: "3px solid #C8A661", color: "rgba(255,255,255,0.65)" }}
                        >
                          "{tool.benefit}"
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Value summary */}
          <div
            className="mt-8 rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6"
            style={{ background: "rgba(200,166,97,0.06)", border: "1px solid rgba(200,166,97,0.25)" }}
            data-testid="value-summary"
          >
            <div>
              <p className="text-sm text-gray-400 mb-1">If purchased separately</p>
              <div className="flex items-center gap-3 flex-wrap">
                {INCLUDED_TOOLS.map((t, i) => (
                  <span key={t.title} className="text-gray-500 text-sm">
                    <span className="line-through">${t.retailPrice}</span>
                    {i < INCLUDED_TOOLS.length - 1 && <span className="ml-2 text-gray-600">+</span>}
                  </span>
                ))}
                <span className="text-gray-400 font-bold text-base ml-2">
                  = <span className="line-through">${BUNDLE_RETAIL}</span>
                </span>
              </div>
            </div>
            <div className="text-center sm:text-right shrink-0">
              <p className="text-sm text-gray-400 mb-1">Bundle price</p>
              <p className="text-4xl font-extrabold text-[#C8A661]">${BUNDLE_PRICE}</p>
              <p className="text-xs text-[#22C55E] mt-1 font-semibold">
                Save ${BUNDLE_RETAIL - BUNDLE_PRICE} ({Math.round((1 - BUNDLE_PRICE / BUNDLE_RETAIL) * 100)}% off)
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Interactive Preview / Demo Section ─────────────────────────── */}
      <section className="py-20 px-4 sm:px-6 bg-[#09152B]">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <Badge className="mb-4 bg-[#C8A661]/15 text-[#C8A661] border border-[#C8A661]/30 px-3 py-1 text-xs font-bold tracking-wider">
              <Eye className="w-3.5 h-3.5 mr-1.5" /> PREVIEW WHAT YOU GET
            </Badge>
            <h2 className="text-3xl md:text-4xl font-bold mb-3">See Before You Buy</h2>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">
              Real samples from the tools in the bundle. What you see here is just the beginning.
            </p>
          </div>

          <div className="space-y-10">
            {/* ── Sample CLEANBI Report Preview ─────────────────────────── */}
            <Card className="bg-[#0A1628] border border-white/8 overflow-visible" data-testid="preview-cleanbi-report">
              <CardContent className="p-0">
                <div className="px-6 py-4 flex items-center justify-between gap-4 flex-wrap" style={{ borderBottom: "1px solid rgba(200,166,97,0.15)" }}>
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg" style={{ background: "rgba(200,166,97,0.12)" }}>
                      <BarChart3 className="w-5 h-5 text-[#C8A661]" />
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-lg">Sample CLEANBI Pro Report</h3>
                      <p className="text-xs text-gray-500">Full 17-factor location analysis</p>
                    </div>
                  </div>
                  <Badge className="bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/30 text-xs">Sample Data</Badge>
                </div>

                <div className="p-6">
                  <div className="flex items-center gap-4 mb-6 flex-wrap">
                    <div className="text-center">
                      <div className="w-20 h-20 rounded-full flex items-center justify-center text-3xl font-black mx-auto" style={{ background: "linear-gradient(135deg, #22C55E 0%, #16A34A 100%)" }}>
                        B+
                      </div>
                      <p className="text-xs text-gray-500 mt-2">Overall Grade</p>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-300 mb-1"><MapPin className="w-3.5 h-3.5 inline mr-1 text-[#C8A661]" /> 4521 Maple Ave, Dallas, TX 75219</p>
                      <p className="text-xs text-gray-500">3-mile radius analysis</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                    {[
                      { label: "Renter Density", value: "68%", icon: Users, color: "#22C55E" },
                      { label: "Median Income", value: "$42K", icon: DollarSign, color: "#C8A661" },
                      { label: "Competition", value: "3 stores", icon: Building2, color: "#F59E0B" },
                      { label: "Traffic Score", value: "8.2/10", icon: Car, color: "#3B82F6" },
                    ].map((metric) => (
                      <div key={metric.label} className="rounded-lg p-3 text-center" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                        <metric.icon className="w-4 h-4 mx-auto mb-1.5" style={{ color: metric.color }} />
                        <p className="text-lg font-bold text-white">{metric.value}</p>
                        <p className="text-xs text-gray-500 uppercase tracking-wider">{metric.label}</p>
                      </div>
                    ))}
                  </div>

                  <div className="relative">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 blur-sm select-none" aria-hidden="true">
                      {[
                        { label: "Population Growth", value: "+4.2%" },
                        { label: "Avg. Household Size", value: "2.8" },
                        { label: "Walk Score", value: "72" },
                        { label: "Water Cost Index", value: "$4.12/CCF" },
                        { label: "Nearest Competitor", value: "0.8 mi" },
                        { label: "Revenue Projection", value: "$18.4K/mo" },
                        { label: "Lease Favorability", value: "Above Avg" },
                        { label: "Crime Index", value: "Low" },
                        { label: "Parking Score", value: "7/10" },
                      ].map((m) => (
                        <div key={m.label} className="rounded-lg p-3 text-center" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                          <p className="text-sm font-bold text-white">{m.value}</p>
                          <p className="text-xs text-gray-500">{m.label}</p>
                        </div>
                      ))}
                    </div>
                    <div className="absolute inset-0 flex flex-col items-center justify-center" data-testid="cleanbi-preview-lock">
                      <div className="p-3 rounded-full mb-3" style={{ background: "rgba(200,166,97,0.15)", border: "1px solid rgba(200,166,97,0.3)" }}>
                        <Lock className="w-6 h-6 text-[#C8A661]" />
                      </div>
                      <p className="text-sm font-bold text-white mb-1">13 more factors locked</p>
                      <p className="text-xs text-gray-500 mb-3">Full breakdown available in the bundle</p>
                      <CheckoutButton label="Unlock Full Report" testId="button-unlock-cleanbi" className="bg-[#C8A661] text-[#09152B] font-bold" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* ── Sample Due Diligence Checklist ────────────────────────── */}
            <Card className="bg-[#0A1628] border border-white/8 overflow-visible" data-testid="preview-due-diligence">
              <CardContent className="p-0">
                <div className="px-6 py-4 flex items-center justify-between gap-4 flex-wrap" style={{ borderBottom: "1px solid rgba(200,166,97,0.15)" }}>
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg" style={{ background: "rgba(200,166,97,0.12)" }}>
                      <ClipboardList className="w-5 h-5 text-[#C8A661]" />
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-lg">47-Point Due Diligence Checklist</h3>
                      <p className="text-xs text-gray-500">First 10 items shown below</p>
                    </div>
                  </div>
                  <span className="text-xs text-gray-500 font-medium">10 of 47 visible</span>
                </div>

                <div className="p-6">
                  <div className="space-y-1">
                    {[
                      { num: 1, text: "Verify gross revenue with tax returns (minimum 3 years)", category: "Financial" },
                      { num: 2, text: "Request P&L statements and compare to bank deposits", category: "Financial" },
                      { num: 3, text: "Obtain utility bills for the last 24 months", category: "Financial" },
                      { num: 4, text: "Calculate actual cost per wash/dry cycle", category: "Financial" },
                      { num: 5, text: "Confirm lease terms, renewal options, and rent escalation", category: "Lease" },
                      { num: 6, text: "Review lease assignment or transfer clause", category: "Lease" },
                      { num: 7, text: "Assess equipment age, condition, and remaining useful life", category: "Equipment" },
                      { num: 8, text: "Get equipment maintenance and repair logs", category: "Equipment" },
                      { num: 9, text: "Inspect plumbing, drains, water heater, and HVAC systems", category: "Facility" },
                      { num: 10, text: "Check for environmental or ADA compliance issues", category: "Facility" },
                    ].map((item) => (
                      <div
                        key={item.num}
                        className="flex items-start gap-3 py-2.5 px-3 rounded-lg"
                        style={{ background: item.num % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)" }}
                        data-testid={`checklist-item-${item.num}`}
                      >
                        <div className="w-6 h-6 rounded border border-white/15 flex items-center justify-center shrink-0 mt-0.5">
                          <span className="text-xs text-gray-500 font-mono">{item.num}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-300">{item.text}</p>
                        </div>
                        <Badge className="bg-white/5 text-gray-500 border-white/10 text-xs shrink-0 no-default-hover-elevate no-default-active-elevate">{item.category}</Badge>
                      </div>
                    ))}
                  </div>

                  <div className="relative mt-4">
                    <div className="space-y-1 blur-sm select-none" aria-hidden="true">
                      {[11, 12, 13, 14, 15].map((n) => (
                        <div key={n} className="flex items-start gap-3 py-2.5 px-3 rounded-lg">
                          <div className="w-6 h-6 rounded border border-white/15 flex items-center justify-center shrink-0">
                            <span className="text-xs text-gray-500 font-mono">{n}</span>
                          </div>
                          <div className="flex-1 h-4 rounded" style={{ background: "rgba(255,255,255,0.05)", width: `${60 + Math.random() * 30}%` }} />
                        </div>
                      ))}
                    </div>
                    <div className="absolute inset-0 flex flex-col items-center justify-center" data-testid="checklist-preview-lock">
                      <div className="p-3 rounded-full mb-3" style={{ background: "rgba(200,166,97,0.15)", border: "1px solid rgba(200,166,97,0.3)" }}>
                        <Lock className="w-6 h-6 text-[#C8A661]" />
                      </div>
                      <p className="text-sm font-bold text-white mb-1">37 more items locked</p>
                      <p className="text-xs text-gray-500 mb-3">Covering competition, legal, insurance, and more</p>
                      <CheckoutButton label="Get Full Checklist" testId="button-unlock-checklist" className="bg-[#C8A661] text-[#09152B] font-bold" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* ── Sample AI Business Plan Outline ───────────────────────── */}
            <Card className="bg-[#0A1628] border border-white/8 overflow-visible" data-testid="preview-business-plan">
              <CardContent className="p-0">
                <div className="px-6 py-4 flex items-center justify-between gap-4 flex-wrap" style={{ borderBottom: "1px solid rgba(200,166,97,0.15)" }}>
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg" style={{ background: "rgba(200,166,97,0.12)" }}>
                      <Brain className="w-5 h-5 text-[#C8A661]" />
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-lg">AI Business Plan Generator</h3>
                      <p className="text-xs text-gray-500">SBA-ready, bank-formatted plan</p>
                    </div>
                  </div>
                  <Badge className="bg-[#3B82F6]/15 text-[#3B82F6] border border-[#3B82F6]/30 text-xs">AI-Generated</Badge>
                </div>

                <div className="p-6">
                  <div className="space-y-0">
                    {[
                      { section: "1. Executive Summary", status: "visible", preview: "A concise overview of your laundromat acquisition, including purchase price, location, projected revenue, and funding requirements." },
                      { section: "2. Company Description", status: "visible", preview: "Business structure, ownership details, and the value proposition of your laundromat in the target market." },
                      { section: "3. Market Analysis", status: "locked", preview: null },
                      { section: "4. Competitive Landscape", status: "locked", preview: null },
                      { section: "5. Marketing & Growth Strategy", status: "locked", preview: null },
                      { section: "6. Operations Plan", status: "locked", preview: null },
                      { section: "7. Management Team", status: "locked", preview: null },
                      { section: "8. Financial Projections (5-Year)", status: "locked", preview: null },
                      { section: "9. Funding Request & Use of Funds", status: "locked", preview: null },
                      { section: "10. Appendix & Supporting Documents", status: "locked", preview: null },
                    ].map((item, idx) => (
                      <div
                        key={item.section}
                        className="py-3 px-4 rounded-lg"
                        style={{
                          background: idx % 2 === 0 ? "rgba(255,255,255,0.02)" : "transparent",
                          borderBottom: idx < 9 ? "1px solid rgba(255,255,255,0.04)" : "none",
                        }}
                        data-testid={`plan-section-${idx + 1}`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <h4 className="text-sm font-semibold text-white">{item.section}</h4>
                          {item.status === "locked" ? (
                            <Lock className="w-4 h-4 text-gray-600 shrink-0" />
                          ) : (
                            <Check className="w-4 h-4 text-[#22C55E] shrink-0" />
                          )}
                        </div>
                        {item.preview && (
                          <p className="text-xs text-gray-500 mt-1 leading-relaxed">{item.preview}</p>
                        )}
                        {item.status === "locked" && (
                          <div className="h-3 mt-1.5 rounded" style={{ background: "rgba(255,255,255,0.04)", width: `${50 + (idx * 7) % 40}%` }} />
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 text-center rounded-lg py-5 px-4" style={{ background: "rgba(200,166,97,0.06)", border: "1px solid rgba(200,166,97,0.2)" }} data-testid="plan-preview-lock">
                    <Lock className="w-5 h-5 text-[#C8A661] mx-auto mb-2" />
                    <p className="text-sm font-bold text-white mb-1">8 sections locked</p>
                    <p className="text-xs text-gray-500 mb-3">Full AI-generated, bank-ready business plan included in the bundle</p>
                    <CheckoutButton label="Generate Your Plan" testId="button-unlock-plan" className="bg-[#C8A661] text-[#09152B] font-bold" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* ── What You Get — Visual Walkthrough ───────────────────────────── */}
      <section className="py-20 px-4 sm:px-6" style={{ background: "linear-gradient(180deg, #0A1628 0%, #09152B 100%)" }}>
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold mb-3">What You Get</h2>
            <p className="text-gray-400 text-lg">A complete system that guides you from first search to closing day</p>
          </div>

          <div className="space-y-6">
            {[
              {
                step: "Find",
                icon: MapPin,
                color: "#3B82F6",
                title: "Identify winning locations",
                description: "Use CLEANBI Pro to score any US address across 17 demographic and market factors. Know instantly if a location is an A, B, or C before you visit.",
                features: ["17-factor scoring algorithm", "Competitor proximity mapping", "Renter density & income analysis", "Traffic and visibility scoring"],
              },
              {
                step: "Analyze",
                icon: BarChart3,
                color: "#C8A661",
                title: "Evaluate every deal with data",
                description: "Run your numbers through the AI Deal Snapshot for an instant second opinion. Get comparable sales data, risk flags, and a recommended offer range.",
                features: ["AI-powered deal analysis", "Comparable market data", "Risk flag identification", "Recommended offer range"],
              },
              {
                step: "Verify",
                icon: ClipboardList,
                color: "#22C55E",
                title: "Leave nothing unchecked",
                description: "Walk through 47 critical due diligence items covering financials, equipment, lease, competition, and legal requirements. Never miss a red flag.",
                features: ["47-point verification system", "Financial document checklist", "Equipment & facility inspection", "Legal & compliance review"],
              },
              {
                step: "Fund",
                icon: FileText,
                color: "#A855F7",
                title: "Get your plan funded",
                description: "Generate a professional, SBA-ready business plan in minutes. Formatted exactly the way lenders expect, with financial projections and market analysis built in.",
                features: ["SBA-formatted structure", "5-year financial projections", "Market analysis included", "PDF export for lenders"],
              },
              {
                step: "Operate",
                icon: Monitor,
                color: "#F59E0B",
                title: "Run your store from day one",
                description: "Hit the ground running with the POS Command Center — manage WDF orders, track machines, log repairs, schedule maintenance, and process payments through Stripe.",
                features: ["WDF order management", "Machine tracking & repair logs", "Preventive maintenance scheduler", "Built-in payment processing"],
              },
            ].map((phase, idx) => (
              <div
                key={phase.step}
                className="flex gap-6 items-start"
                data-testid={`walkthrough-step-${phase.step.toLowerCase()}`}
              >
                <div className="hidden sm:flex flex-col items-center shrink-0">
                  <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: `${phase.color}20`, border: `2px solid ${phase.color}40` }}>
                    <phase.icon className="w-5 h-5" style={{ color: phase.color }} />
                  </div>
                  {idx < 4 && (
                    <div className="w-px h-full min-h-[60px] mt-2" style={{ background: `linear-gradient(180deg, ${phase.color}40 0%, transparent 100%)` }} />
                  )}
                </div>
                <div className="flex-1 rounded-xl p-5 sm:p-6" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className="text-xs font-bold tracking-widest uppercase" style={{ color: phase.color }}>{phase.step}</span>
                    <span className="sm:hidden"><phase.icon className="w-4 h-4" style={{ color: phase.color }} /></span>
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">{phase.title}</h3>
                  <p className="text-sm text-gray-400 leading-relaxed mb-4">{phase.description}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {phase.features.map((f) => (
                      <div key={f} className="flex items-center gap-2 text-xs text-gray-500">
                        <Check className="w-3.5 h-3.5 shrink-0" style={{ color: phase.color }} />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-12">
            <CheckoutButton
              label={`Get All 5 Tools — $${BUNDLE_PRICE}`}
              testId="button-get-access-walkthrough"
              className="w-full sm:w-auto px-12 h-16 text-xl font-bold rounded-md bg-[#C8A661] text-[#09152B] hover:bg-[#C8A661]/90"
            />
          </div>
        </div>
      </section>

      {/* ── How It Works ────────────────────────────────────────────────── */}
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-14">How It Works</h2>
          <div className="grid md:grid-cols-3 gap-10">
            {[
              {
                n: "1",
                title: "Purchase",
                desc: "Instant digital access. No waiting, no shipping, no account setup required."
              },
              {
                n: "2",
                title: "Analyze",
                desc: "Run your deal through all 4 tools in sequence — location first, then financials, then plan."
              },
              {
                n: "3",
                title: "Close",
                desc: "Walk into negotiations with data the seller doesn't have. That's leverage."
              }
            ].map((step) => (
              <div key={step.n} className="text-center">
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center text-2xl font-black mx-auto mb-5"
                  style={{ background: "#C8A661", color: "#09152B" }}
                >
                  {step.n}
                </div>
                <h3 className="text-xl font-bold mb-2">{step.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ────────────────────────────────────────────────── */}
      <section className="py-20 px-4 sm:px-6" style={{ background: "#07111f" }}>
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-10" style={{ color: "rgba(255,255,255,0.7)" }}>
            What buyers say
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                name: "Marcus T.",
                location: "Phoenix, AZ",
                result: "Caught $1,800/mo in underreported utilities",
                quote: "Used the due diligence checklist on a deal that looked solid. Found out the seller was underreporting utilities by $1,800/month. Would have overpaid by $216,000. The $297 saved me a quarter million."
              },
              {
                name: "Sarah K.",
                location: "Nashville, TN",
                result: "Funded in 52 days via AAdvantage",
                quote: "Generated my SBA business plan with the AI generator. My lender said it was one of the most complete plans they'd seen from a first-time buyer."
              },
              {
                name: "David R.",
                location: "Denver, CO",
                result: "Negotiated $85,000 off asking price",
                quote: "The CLEANBI score showed the location was a C — marginal demographics for a 4,000 sq ft store. I negotiated the price down $85,000 based on that data alone."
              }
            ].map((t) => (
              <div
                key={t.name}
                className="rounded-xl p-5"
                style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}
                data-testid={`testimonial-${t.name.toLowerCase().replace(/\W/g, "-")}`}
              >
                {/* Result badge */}
                <div
                  className="inline-block text-xs font-bold px-2.5 py-1 rounded-full mb-4"
                  style={{ background: "rgba(34,197,94,0.12)", color: "#22C55E", border: "1px solid rgba(34,197,94,0.25)" }}
                >
                  {t.result}
                </div>
                <div className="flex gap-0.5 mb-3">
                  {[1,2,3,4,5].map((s) => (
                    <Star key={s} className="w-3.5 h-3.5 fill-[#C8A661] text-[#C8A661]" />
                  ))}
                </div>
                <p className="text-gray-300 text-sm italic leading-relaxed mb-4">"{t.quote}"</p>
                <div>
                  <p className="font-bold text-[#C8A661] text-sm">&mdash; {t.name}</p>
                  <p className="text-xs text-gray-500">{t.location}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ─────────────────────────────────────────────────────────── */}
      <section className="py-20 px-4 sm:px-6 bg-[#09152B]">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">Frequently Asked Questions</h2>
          <div className="space-y-8">
            {[
              {
                q: "What exactly do I get after purchasing?",
                a: "Instant digital access to all 4 tools inside WashBizHub: the 47-point Due Diligence Checklist, AI Business Plan Generator, CLEANBI Pro Location Report, and AI Deal Snapshot Analysis."
              },
              {
                q: "Do I need a WashBizHub account?",
                a: "Yes — a free account is created for you at checkout so your tools are always accessible from your dashboard."
              },
              {
                q: "Is there a money-back guarantee?",
                a: "30-day full refund, no questions asked. Contact info@washbizhub.com and we'll process it same day."
              },
              {
                q: "How is this different from hiring a broker?",
                a: "Brokers represent the seller and earn a commission on a higher sale price. Every tool in this bundle works for you as the buyer — independent, data-driven, with no conflict of interest."
              },
              {
                q: "Can I use these tools on multiple deals?",
                a: "The Due Diligence Checklist is unlimited. The AI tools are designed for one full acquisition process — run as many analyses as you need while evaluating a single deal."
              }
            ].map((faq) => (
              <div key={faq.q} className="border-b border-white/8 pb-7">
                <h3 className="text-lg font-bold mb-2 flex items-start gap-2">
                  <HelpCircle className="w-5 h-5 text-[#C8A661] shrink-0 mt-0.5" />
                  {faq.q}
                </h3>
                <p className="text-gray-400 leading-relaxed pl-7">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ───────────────────────────────────────────────────── */}
      <section
        className="py-20 px-4 sm:px-6 text-center"
        style={{ borderTop: "1px solid rgba(200,166,97,0.2)", background: "rgba(200,166,97,0.03)" }}
      >
        <div className="max-w-3xl mx-auto">
          <p className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: "#C8A661" }}>
            Ready to buy smart?
          </p>
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Stop guessing. Start with data.
          </h2>
          <p className="text-gray-400 mb-8 max-w-xl mx-auto">
            One-time payment. Instant access. Every tool you need to walk into your
            next laundromat deal with confidence.
          </p>

          {/* Final value summary */}
          <div className="flex flex-wrap justify-center gap-4 mb-8 text-sm">
            {INCLUDED_TOOLS.map((t) => (
              <div key={t.title} className="flex items-center gap-2 text-gray-500">
                <Check className="w-4 h-4 text-[#22C55E]" />
                <span>{t.title}</span>
                <span className="line-through text-gray-600">${t.retailPrice}</span>
              </div>
            ))}
          </div>

          <CheckoutButton
            label={`Get Instant Access — $${BUNDLE_PRICE}`}
            testId="button-get-access-footer"
            className="w-full sm:w-auto px-14 h-16 text-xl font-bold rounded-md bg-[#C8A661] text-[#09152B] hover:bg-[#C8A661]/90"
          />

          <div className="mt-6 flex flex-wrap justify-center gap-5 text-sm text-gray-500">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#22C55E]" /> 30-Day Money-Back Guarantee
            </span>
            <span className="flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-[#C8A661]" /> Instant Digital Access
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
