import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DollarSign,
  TrendingUp,
  ArrowRight,
  ExternalLink,
  Banknote,
  Sparkles,
  Zap,
  Plus,
} from "lucide-react";
import { trackPartnerClick } from "@/lib/track-click";

interface RevenueBooster {
  slug: string;
  name: string;
  tagline: string;
  category: "Cash Services" | "Ancillary Services" | "Premium Services" | "Tech & Software";
  monthlyUpside: string;
  effort: "Set & forget" | "Light lift" | "Active";
  costToStart: string;
  description: string;
  whyItWorks: string[];
  partnerName?: string;
  partnerUrl?: string;
  partnerCtaLabel?: string;
  internalCta?: { label: string; href: string };
  trackingId?: string;
  icon: typeof DollarSign;
  accentColor: string;
}

const revenueBoosters: RevenueBooster[] = [
  {
    slug: "atm-placement",
    name: "On-Site ATM Placement",
    tagline: "Free ATM placement, surcharge revenue from day one",
    category: "Cash Services",
    monthlyUpside: "$200 – $800+ per month",
    effort: "Set & forget",
    costToStart: "$0 — partner handles install, cash, maintenance",
    description:
      "ATM Depot specializes in free ATM placements at laundromats nationwide. They install, stock, and maintain the machine — you collect a share of every surcharge transaction. Customers with easy cash access spend 20–40% more on wash-and-fold, vending, and premium cycles.",
    whyItWorks: [
      "Removes the #1 friction point in self-service environments — running out of cash",
      "Lifts vending and WDF attach rates by 20–40% on average",
      "Zero capital outlay, zero maintenance burden, zero cash-handling risk",
      "Hundreds of successful laundromat installs nationwide",
    ],
    partnerName: "ATM Depot",
    partnerUrl: "https://atmdepot.com/laundromat",
    partnerCtaLabel: "Get a Free ATM Placed",
    trackingId: "atm_depot",
    icon: Banknote,
    accentColor: "#10b981",
  },
];

const COMING_SOON_TEASERS = [
  "Wash-Dry-Fold pickup & delivery routes",
  "Branded vending (detergent, snacks, beverages)",
  "Card-payment / loyalty app upgrades",
  "Commercial accounts & contract laundry",
  "Dry cleaning drop-off partnership",
  "Pet wash / specialty wash add-ons",
];

export default function LaundromatRevenueBoosters() {
  const handlePartnerClick = (booster: RevenueBooster) => {
    if (!booster.partnerUrl) return;
    if (booster.trackingId) {
      try {
        trackPartnerClick(booster.trackingId, "laundromat-revenue-boosters");
      } catch {}
    }
    if (typeof window !== "undefined" && (window as any).gtag) {
      (window as any).gtag("event", "outbound_click", {
        event_category: "Revenue Booster",
        event_label: booster.name,
      });
    }
    window.open(booster.partnerUrl, "_blank", "noopener,noreferrer");
  };

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Laundromat Revenue Boosters",
    description:
      "Curated revenue-booster services and partners that help independent laundromat owners add high-margin income without re-tooling the store.",
    numberOfItems: revenueBoosters.length,
    itemListElement: revenueBoosters.map((b, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Service",
        name: b.name,
        description: b.tagline,
        provider: b.partnerName ? { "@type": "Organization", name: b.partnerName, url: b.partnerUrl } : undefined,
      },
    })),
  };

  return (
    <>
      <Helmet>
        <title>Laundromat Revenue Boosters — Add Income Without Re-Tooling Your Store | WashBizHub</title>
        <meta
          name="description"
          content="Vetted revenue-boosting services for independent laundromat owners — start with free on-site ATM placement from ATM Depot. More partners and services added regularly."
        />
        <meta property="og:title" content="Laundromat Revenue Boosters | WashBizHub" />
        <meta
          property="og:description"
          content="Add passive income to your laundromat — vetted partners and services, starting with free ATM placement."
        />
        <link rel="canonical" href="https://washbizhub.com/laundromat-revenue-boosters" />
        <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      </Helmet>

      <main className="min-h-screen bg-background pt-20">
        {/* Hero */}
        <section className="bg-[#0A1628] py-16">
          <div className="max-w-5xl mx-auto px-6 text-center">
            <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]" data-testid="badge-page-tag">
              <TrendingUp className="w-3 h-3 mr-1.5" />
              Revenue Boosters
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4" data-testid="text-page-title">
              Squeeze More Revenue From the Store You Already Own
            </h1>
            <p className="text-gray-300 max-w-2xl mx-auto text-lg">
              Vetted partners and services that add high-margin income without re-tooling, re-staffing, or re-financing
              your laundromat. We add new boosters here regularly — bookmark the page.
            </p>
          </div>
        </section>

        {/* Boosters list */}
        <section className="py-14">
          <div className="max-w-5xl mx-auto px-6 space-y-8">
            {revenueBoosters.map((b) => {
              const Icon = b.icon;
              return (
                <Card key={b.slug} className="overflow-hidden" data-testid={`card-booster-${b.slug}`}>
                  <div
                    className="px-6 py-4 flex items-center gap-3 border-b"
                    style={{ background: `linear-gradient(90deg, ${b.accentColor}10 0%, transparent 100%)` }}
                  >
                    <div
                      className="w-11 h-11 rounded-md flex items-center justify-center shrink-0"
                      style={{ background: `${b.accentColor}20`, color: b.accentColor }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-xl font-bold text-foreground" data-testid={`text-booster-name-${b.slug}`}>
                          {b.name}
                        </h2>
                        <Badge variant="secondary" className="text-xs uppercase tracking-wide">
                          {b.category}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5">{b.tagline}</p>
                    </div>
                  </div>

                  <CardContent className="p-6 space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-md border bg-muted/30 px-3 py-2.5">
                        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-0.5">
                          Monthly Upside
                        </div>
                        <div className="text-sm font-bold text-foreground" data-testid={`text-upside-${b.slug}`}>
                          {b.monthlyUpside}
                        </div>
                      </div>
                      <div className="rounded-md border bg-muted/30 px-3 py-2.5">
                        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-0.5">
                          Operator Effort
                        </div>
                        <div className="text-sm font-bold text-foreground">{b.effort}</div>
                      </div>
                      <div className="rounded-md border bg-muted/30 px-3 py-2.5">
                        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-0.5">
                          Cost to Start
                        </div>
                        <div className="text-sm font-bold text-foreground">{b.costToStart}</div>
                      </div>
                    </div>

                    <p className="text-sm text-foreground/90 leading-relaxed">{b.description}</p>

                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                        Why it works
                      </div>
                      <ul className="space-y-1.5">
                        {b.whyItWorks.map((item, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-foreground/85">
                            <Sparkles className="w-3.5 h-3.5 text-[#C8A661] mt-0.5 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      {b.partnerUrl && (
                        <Button
                          onClick={() => handlePartnerClick(b)}
                          className="gap-1.5"
                          data-testid={`button-partner-${b.slug}`}
                        >
                          {b.partnerCtaLabel || `Visit ${b.partnerName}`}
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      {b.internalCta && (
                        <Link href={b.internalCta.href}>
                          <Button variant="outline" className="gap-1.5" data-testid={`button-internal-${b.slug}`}>
                            {b.internalCta.label}
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Button>
                        </Link>
                      )}
                      {b.partnerName && (
                        <span className="text-xs text-muted-foreground">
                          Partner: <strong className="text-foreground">{b.partnerName}</strong>
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            {/* Coming soon placeholder so the page reads "more on the way" */}
            <Card className="border-dashed" data-testid="card-coming-soon">
              <CardContent className="p-6">
                <div className="flex items-center gap-2 mb-3">
                  <Zap className="w-4 h-4 text-[#C8A661]" />
                  <h3 className="text-base font-bold text-foreground">More Revenue Boosters Coming</h3>
                  <Badge variant="outline" className="text-xs uppercase tracking-wide">
                    In Vetting
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  We only publish boosters once we've vetted the partner, the economics, and the operator experience.
                  Currently working through:
                </p>
                <div className="flex flex-wrap gap-2">
                  {COMING_SOON_TEASERS.map((teaser) => (
                    <Badge key={teaser} variant="secondary" className="gap-1">
                      <Plus className="w-3 h-3" />
                      {teaser}
                    </Badge>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-4">
                  Have a service worth featuring? Email{" "}
                  <a href="mailto:partners@washbizhub.com" className="text-[#C8A661] hover:underline">
                    partners@washbizhub.com
                  </a>
                  .
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Cross-sell to revenue diversification planner */}
        <section className="bg-muted/30 py-12 border-t">
          <div className="max-w-3xl mx-auto px-6 text-center">
            <h2 className="text-2xl font-bold text-foreground mb-2">Want to model the upside before you commit?</h2>
            <p className="text-muted-foreground mb-5">
              Run the numbers on every revenue stream — ATM, vending, WDF, pickup & delivery, commercial accounts — in
              one calculator and see your projected portfolio mix.
            </p>
            <Link href="/revenue-diversification-planner">
              <Button size="lg" className="gap-1.5" data-testid="button-revenue-planner">
                Open the Revenue Diversification Planner
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
