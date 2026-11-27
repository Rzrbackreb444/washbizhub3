import { useState } from "react";
import { Link } from "wouter";
import { readUtmAttribution } from "@/lib/utm";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, X, ArrowRight, Zap, Shield, Star } from "lucide-react";
import { SEO } from "@/components/SEO";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
const serviceGuyCartoonHero = "/api/public-objects/blog-images/service-guy-ai-cartoon-hero.png";

const TIERS = [
  {
    id: "free",
    name: "Free",
    monthly: 0,
    annual: 0,
    badge: null,
    trial: null,
    desc: "2 lookups per month, forever. No credit card required.",
    cta: "Start Free",
    ctaAction: "free",
    features: [
      { text: "2 error code lookups / month", included: true },
      { text: "Basic error info & possible causes", included: true },
      { text: "74-brand coverage", included: true },
      { text: "AI symptom diagnosis", included: false },
      { text: "Photo diagnosis (Gemini Vision)", included: false },
      { text: "Voice input", included: false },
      { text: "Job tracking & invoicing", included: false },
      { text: "Maintenance scheduler", included: false },
      { text: "Machine registry", included: false },
      { text: "Parts sourcing", included: false },
    ],
  },
  {
    id: "tech",
    name: "Tech",
    monthly: 29,
    annual: 19,
    badge: "Most Popular",
    trial: "30-Day Money-Back Guarantee",
    desc: "For independent service techs who need fast answers in the field.",
    cta: "Get Started",
    ctaAction: "checkout",
    features: [
      { text: "150 error code lookups / month", included: true },
      { text: "AI symptom diagnosis", included: true },
      { text: "Photo diagnosis (Gemini Vision)", included: true },
      { text: "Voice input", included: true },
      { text: "Job tracking & invoicing", included: true },
      { text: "Parts sourcing", included: true },
      { text: "Repair ticket tracking", included: true },
      { text: "Machine registry", included: false },
      { text: "Maintenance scheduler", included: false },
      { text: "Team seats", included: false },
    ],
  },
  {
    id: "pro",
    name: "Pro Tech",
    monthly: 49,
    annual: 39,
    badge: "Best Value",
    trial: "30-Day Money-Back Guarantee",
    desc: "Unlimited diagnostics plus the full field platform — maintenance, fleet, manuals.",
    cta: "Get Started",
    ctaAction: "checkout",
    highlight: true,
    features: [
      { text: "Unlimited error code lookups", included: true },
      { text: "AI symptom diagnosis", included: true },
      { text: "Photo diagnosis (Gemini Vision)", included: true },
      { text: "Voice input", included: true },
      { text: "Job tracking & invoicing", included: true },
      { text: "Parts sourcing", included: true },
      { text: "Repair ticket tracking", included: true },
      { text: "Machine registry (unlimited)", included: true },
      { text: "Preventive maintenance scheduler", included: true },
      { text: "Manual extraction & storage", included: true },
    ],
  },
  {
    id: "fleet",
    name: "Fleet",
    monthly: 149,
    annual: 119,
    badge: null,
    trial: "30-Day Money-Back Guarantee",
    desc: "For service companies, facilities teams, and multi-location operators.",
    cta: "Get Started",
    ctaAction: "checkout",
    features: [
      { text: "Everything in Pro Tech", included: true },
      { text: "5 team seats", included: true },
      { text: "Fleet dashboard (all machines)", included: true },
      { text: "API access", included: true },
      { text: "Priority support from the Kremers team", included: true },
      { text: "White-label reports", included: true },
      { text: "Dedicated account manager", included: true },
      { text: "Custom brand integrations", included: true },
      { text: "Bulk data export", included: true },
      { text: "Custom PM schedules at scale", included: true },
    ],
  },
];

const TRUST = [
  { icon: Shield, text: "30-day money-back guarantee on all paid plans" },
  { icon: CheckCircle2, text: "Cancel anytime — no contracts" },
  { icon: Star, text: "Built by Kremers Laundry Equipment Co." },
  { icon: Zap, text: "81 models. Instant answers." },
];

export default function ServiceGuyPricing() {
  const [annual, setAnnual] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const { toast } = useToast();

  const handleCheckout = async (tierId: string) => {
    if (tierId === "free") {
      window.location.href = "/service-guy-ai";
      return;
    }
    setLoading(tierId);
    try {
      const res = await apiRequest("POST", "/api/service-guy/checkout", {
        tier: tierId,
        interval: annual ? "year" : "month",
        ...readUtmAttribution(),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error("No checkout URL returned");
      }
    } catch (err: any) {
      toast({
        title: "Checkout unavailable",
        description: "Please try again or contact info@washbizhub.com",
        variant: "destructive",
      });
    } finally {
      setLoading(null);
    }
  };

  const schemaLD = {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": "Service Guy AI",
    "description": "AI-powered commercial laundry equipment diagnostic platform with 81 verified machine models across 15 brands.",
    "brand": { "@type": "Brand", "name": "WashBizHub" },
    "offers": TIERS.filter(t => t.monthly > 0).map(t => ({
      "@type": "Offer",
      "name": `Service Guy AI — ${t.name}`,
      "price": t.monthly.toString(),
      "priceCurrency": "USD",
      "priceSpecification": { "@type": "RecurringChargeSpecification", "billingDuration": "P1M" },
      "availability": "https://schema.org/InStock",
    })),
  };

  return (
    <>
      <SEO
        title="Service Guy AI Pricing — Plans from $29/month"
        description="Service Guy AI subscription plans for commercial laundry equipment diagnostics. Free plan available. Tech ($29/mo), Pro Tech ($49/mo), Fleet ($149/mo)."
        canonicalUrl="/service-guy-pricing"
        keywords={["service guy AI pricing", "laundromat diagnostic tool", "commercial laundry equipment diagnostics", "laundry repair AI", "laundromat technician tools", "equipment error code lookup"]}
        structuredData={schemaLD}
        author={{ name: "Nick Kremers", expertise: "Founder & Laundromat Industry Expert", credentials: "Third-generation laundromat professional, WashBizHub founder" }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Service Guy AI", url: "/service-guy" },
          { name: "Pricing", url: "/service-guy-pricing" }
        ]}
        faqs={[
          { question: "How much does Service Guy AI cost?", answer: "Service Guy AI offers a free plan with basic diagnostics. Paid plans start at $29/month (Tech), $49/month (Pro Tech), and $149/month (Fleet). Annual billing saves up to 20%. All paid plans include a 30-day money-back guarantee." },
          { question: "Is there a free trial for Service Guy AI?", answer: "No free trial — every paid Service Guy AI plan is backed by a 30-day money-back guarantee. Subscribe today, use it on real jobs, and if it does not earn its keep email support@washbizhub.com for a full refund within 30 days. The Free plan is available indefinitely with basic diagnostic capabilities." },
          { question: "Can I cancel my Service Guy AI subscription?", answer: "Yes, you can cancel your Service Guy AI subscription at any time. No contracts, no cancellation fees." }
        ]}
      />

      <div className="min-h-screen" style={{ background: "#09152B", color: "#fff" }}>

        {/* ── HEADER ──────────────────────────────────────────────── */}
        <section className="pt-16 pb-12 px-4 sm:px-6 text-center">
          <div className="max-w-3xl mx-auto">
            <Link href="/service-guy">
              <img src={serviceGuyCartoonHero} alt="Service Guy AI" className="h-28 w-auto object-contain mx-auto mb-8 cursor-pointer rounded-xl" style={{ border: "2px solid rgba(200,166,97,0.15)" }} data-testid="img-logo-pricing" />
            </Link>
            <h1 className="text-4xl sm:text-5xl font-black mb-4" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              Simple, Honest Pricing
            </h1>
            <p className="text-base mb-8" style={{ color: "rgba(255,255,255,0.6)" }}>
              Start free. Upgrade when you're ready. Cancel any time. No surprises — same ethos as the family business.
            </p>

            {/* Annual/Monthly Toggle */}
            <div className="inline-flex items-center gap-3 p-1 rounded-lg" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}>
              <button
                onClick={() => setAnnual(false)}
                className="px-4 py-2 rounded text-sm font-bold transition-all"
                style={{ background: !annual ? "#C8A661" : "transparent", color: !annual ? "#09152B" : "rgba(255,255,255,0.6)" }}
                data-testid="button-billing-monthly"
              >
                Monthly
              </button>
              <button
                onClick={() => setAnnual(true)}
                className="px-4 py-2 rounded text-sm font-bold transition-all flex items-center gap-2"
                style={{ background: annual ? "#C8A661" : "transparent", color: annual ? "#09152B" : "rgba(255,255,255,0.6)" }}
                data-testid="button-billing-annual"
              >
                Annual
                <span className="text-xs px-1.5 py-0.5 rounded font-bold" style={{ background: annual ? "rgba(9,21,43,0.3)" : "rgba(200,166,97,0.2)", color: annual ? "#09152B" : "#C8A661" }}>
                  Save ~33%
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* ── PRICING CARDS ────────────────────────────────────────── */}
        <section className="pb-16 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {TIERS.map((tier) => {
              const price = annual ? tier.annual : tier.monthly;
              const isHighlight = tier.highlight;

              return (
                <div
                  key={tier.id}
                  className="rounded-xl flex flex-col relative overflow-hidden"
                  style={{
                    background: isHighlight ? "linear-gradient(145deg, #0f2a4a, #0A1628)" : "rgba(255,255,255,0.04)",
                    border: isHighlight ? "2px solid #C8A661" : "1px solid rgba(255,255,255,0.1)",
                  }}
                  data-testid={`card-tier-${tier.id}`}
                >
                  {/* Badge */}
                  {tier.badge && (
                    <div className="absolute top-0 left-0 right-0 text-center py-1.5 text-xs font-black tracking-widest uppercase"
                      style={{ background: "#C8A661", color: "#09152B" }}>
                      {tier.badge}
                    </div>
                  )}

                  <div className={`p-6 flex flex-col flex-1 ${tier.badge ? "pt-10" : ""}`}>
                    {/* Trial badge */}
                    {tier.trial && (
                      <Badge className="self-start mb-3 text-xs" style={{ background: "rgba(34,197,94,0.15)", color: "#22C55E", border: "1px solid rgba(34,197,94,0.3)" }}>
                        {tier.trial}
                      </Badge>
                    )}

                    <h2 className="text-xl font-black mb-1">{tier.name}</h2>
                    <p className="text-sm mb-5" style={{ color: "rgba(255,255,255,0.55)" }}>{tier.desc}</p>

                    {/* Price */}
                    <div className="mb-5">
                      {price === 0 ? (
                        <div className="text-4xl font-black" style={{ color: "#C8A661" }}>Free</div>
                      ) : (
                        <div className="flex items-end gap-1">
                          <span className="text-4xl font-black" style={{ color: "#C8A661" }}>${price}</span>
                          <span className="text-sm mb-1.5" style={{ color: "rgba(255,255,255,0.45)" }}>/ mo{annual ? " billed annually" : ""}</span>
                        </div>
                      )}
                      {annual && price > 0 && (
                        <div className="text-xs mt-1" style={{ color: "rgba(255,255,255,0.4)" }}>
                          ${tier.monthly}/mo if billed monthly
                        </div>
                      )}
                    </div>

                    {/* CTA */}
                    <Button
                      className="w-full font-bold mb-6"
                      onClick={() => handleCheckout(tier.id)}
                      disabled={loading === tier.id}
                      style={isHighlight ? { background: "#C8A661", color: "#09152B" } : {}}
                      variant={isHighlight ? "default" : tier.id === "free" ? "outline" : "default"}
                      data-testid={`button-cta-${tier.id}`}
                    >
                      {loading === tier.id ? "Redirecting…" : tier.cta}
                      {!loading && <ArrowRight className="w-4 h-4 ml-2" />}
                    </Button>

                    {/* Features */}
                    <ul className="space-y-2.5 flex-1">
                      {tier.features.map(({ text, included }) => (
                        <li key={text} className="flex items-start gap-2 text-sm">
                          {included ? (
                            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: "#22C55E" }} />
                          ) : (
                            <X className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: "rgba(255,255,255,0.2)" }} />
                          )}
                          <span style={{ color: included ? "rgba(255,255,255,0.8)" : "rgba(255,255,255,0.3)" }}>
                            {text}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── TRUST STRIP ──────────────────────────────────────────── */}
        <section style={{ background: "#0A1628", borderTop: "1px solid rgba(200,166,97,0.2)", borderBottom: "1px solid rgba(200,166,97,0.2)" }}>
          <div className="max-w-5xl mx-auto px-4 py-6 flex flex-wrap justify-center gap-8">
            {TRUST.map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-2 text-sm" style={{ color: "rgba(255,255,255,0.65)" }}>
                <Icon className="w-4 h-4" style={{ color: "#C8A661" }} />
                {text}
              </div>
            ))}
          </div>
        </section>

        {/* ── COMPARISON TABLE ─────────────────────────────────────── */}
        <section className="py-20 px-4 sm:px-6">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-black text-center mb-10" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              Full Feature Comparison
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr style={{ borderBottom: "1px solid rgba(200,166,97,0.25)" }}>
                    <th className="text-left py-3 pr-4" style={{ color: "rgba(255,255,255,0.5)", fontWeight: 500 }}>Feature</th>
                    {TIERS.map(t => (
                      <th key={t.id} className="text-center py-3 px-3 font-bold" style={{ color: t.highlight ? "#C8A661" : "rgba(255,255,255,0.8)" }}>
                        {t.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Monthly lookups", "5", "150", "Unlimited", "Unlimited"],
                    ["Error code database", "✓", "✓", "✓", "✓"],
                    ["AI symptom diagnosis", "—", "✓", "✓", "✓"],
                    ["Photo diagnosis", "—", "✓", "✓", "✓"],
                    ["Voice input", "—", "✓", "✓", "✓"],
                    ["Job tracking", "—", "✓", "✓", "✓"],
                    ["Invoicing", "—", "✓", "✓", "✓"],
                    ["Parts sourcing", "—", "✓", "✓", "✓"],
                    ["Repair tickets", "—", "✓", "✓", "✓"],
                    ["Machine registry", "—", "—", "✓", "✓"],
                    ["PM scheduler", "—", "—", "✓", "✓"],
                    ["Manual extraction", "—", "—", "✓", "✓"],
                    ["Team seats", "—", "—", "—", "5 seats"],
                    ["Fleet dashboard", "—", "—", "—", "✓"],
                    ["API access", "—", "—", "—", "✓"],
                    ["Priority support", "—", "—", "—", "✓"],
                    ["White-label reports", "—", "—", "—", "✓"],
                  ].map(([label, ...vals], rowIdx) => (
                    <tr
                      key={label}
                      style={{
                        borderBottom: "1px solid rgba(255,255,255,0.06)",
                        background: rowIdx % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)",
                      }}
                    >
                      <td className="py-3 pr-4" style={{ color: "rgba(255,255,255,0.7)" }}>{label}</td>
                      {vals.map((val, i) => (
                        <td key={i} className="text-center py-3 px-3" style={{ color: val === "—" ? "rgba(255,255,255,0.2)" : val === "✓" ? "#22C55E" : "#C8A661" }}>
                          {val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ── OWNER CROSS-SELL: MY LAUNDROMAT ──────────────────────── */}
        <section className="py-14 px-4 sm:px-6" style={{ background: "#0A1628", borderTop: "1px solid rgba(43,181,178,0.2)" }}>
          <div className="max-w-4xl mx-auto rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center gap-6" style={{ background: "linear-gradient(135deg, rgba(43,181,178,0.08), rgba(43,181,178,0.02))", border: "1px solid rgba(43,181,178,0.3)" }}>
            <div className="flex-shrink-0 w-14 h-14 rounded-xl flex items-center justify-center" style={{ background: "rgba(43,181,178,0.18)" }}>
              <Shield className="w-7 h-7" style={{ color: "#2BB5B2" }} />
            </div>
            <div className="flex-1">
              <div className="text-xs font-bold tracking-widest uppercase mb-1" style={{ color: "#2BB5B2" }}>Own a laundromat? Don't just diagnose — run it.</div>
              <h3 className="text-xl font-black mb-2">My Laundromat — the full owner dashboard</h3>
              <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.65)" }}>
                Service Guy AI is included free inside My Laundromat. You also get live valuation, monthly financials, equipment registry with PM schedules, competitor intel, and a CLEANBI score for your store.
              </p>
            </div>
            <Link href="/my-laundromat">
              <Button className="font-bold whitespace-nowrap" style={{ background: "#2BB5B2", color: "#09152B" }} data-testid="link-my-laundromat-cross-sell">
                Open My Laundromat <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </section>

        {/* ── PARTNER CROSS-SELL: AAdvantage ───────────────────────── */}
        <section className="py-10 px-4 sm:px-6" style={{ background: "#0A1628" }}>
          <div className="max-w-4xl mx-auto rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4" style={{ background: "rgba(200,166,97,0.06)", border: "1px solid rgba(200,166,97,0.25)" }}>
            <div className="flex-1">
              <div className="text-xs font-bold tracking-widest uppercase mb-1" style={{ color: "#C8A661" }}>Sourcing parts or new equipment?</div>
              <p className="text-sm" style={{ color: "rgba(255,255,255,0.7)" }}>
                <strong style={{ color: "#fff" }}>AAdvantage Laundry</strong> — distributor-direct pricing on washers, dryers, parts &amp; financing.
              </p>
            </div>
            <a href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" target="_blank" rel="noopener noreferrer">
              <Button variant="outline" className="font-bold border-[#C8A661]/40 text-[#C8A661] whitespace-nowrap hover:bg-[#C8A661]/10" data-testid="link-aadvantage-pricing">
                Visit AAdvantage
              </Button>
            </a>
          </div>
        </section>

        {/* ── ORIGIN FOOTER ────────────────────────────────────────── */}
        <section className="py-12 px-4 sm:px-6 text-center" style={{ background: "#0A1628", borderTop: "1px solid rgba(200,166,97,0.15)" }}>
          <div className="max-w-xl mx-auto">
            <p className="text-sm italic leading-relaxed" style={{ color: "rgba(255,255,255,0.45)" }}>
              Service Guy AI is named in honor of the founder's father — a lifelong service technician who owns Kremers Laundry Equipment Co. in Arkansas. They still work together today. This platform is his knowledge, scaled.
            </p>
            <div className="mt-6 flex justify-center gap-6 text-xs" style={{ color: "rgba(255,255,255,0.3)" }}>
              <Link href="/service-guy" className="hover:text-white transition-colors">About Service Guy AI</Link>
              <Link href="/service-guy-ai" className="hover:text-white transition-colors">Open the Tool</Link>
              <a href="mailto:info@washbizhub.com" className="hover:text-white transition-colors">Contact</a>
            </div>
          </div>
        </section>

      </div>
    </>
  );
}
