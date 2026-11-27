import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { SEO } from "@/components/SEO";
import { EcosystemCTA } from "@/components/EcosystemCTA";
import { ContextualUpgradeNudge } from "@/components/ContextualUpgradeNudge";
import {
  ArrowLeft,
  Trophy,
  MapPin,
  DollarSign,
  BarChart3,
  MessageSquare,
  FileDown,
  TrendingUp,
  Ruler,
  WashingMachine,
  Clock,
  Star,
  ChevronLeft,
  ChevronRight,
  Building2,
  Target,
} from "lucide-react";

interface ComparisonListing {
  id: string;
  title: string;
  city: string | null;
  region: string | null;
  priceInUSD: string | null;
  priceOriginal: string | null;
  currency: string;
  subscriptionTier: string;
  cleanbiScore: number | null;
  cleanbiGrade: string | null;
  squareFootage: number | null;
  leaseYearsRemaining: number | null;
  capRate: string | null;
  annualRevenue: string | null;
  isAttended: boolean | null;
  hasPickupDelivery: boolean | null;
  dealType: string | null;
  primaryCategory: string | null;
  featuredImage: string | null;
  tagline: string | null;
  slug: string | null;
  financials: {
    grossRevenueOriginal: string | null;
    cashFlowOriginal: string | null;
    netIncomeOriginal: string | null;
    ebitdaOriginal: string | null;
    profitMargin: string | null;
    roi: string | null;
    paybackPeriodMonths: number | null;
    totalExpensesOriginal: string | null;
    rentOriginal: string | null;
  } | null;
  equipment: {
    totalMachines: number;
    washers: number;
    dryers: number;
  } | null;
}

function formatCurrency(value: string | number | null | undefined): string {
  if (!value) return "N/A";
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num)) return "N/A";
  if (num >= 1000000) return `$${(num / 1000000).toFixed(2)}M`;
  if (num >= 1000) return `$${Math.round(num / 1000).toLocaleString()}K`;
  return `$${num.toLocaleString()}`;
}

function formatPercent(value: string | number | null | undefined): string {
  if (!value) return "N/A";
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num)) return "N/A";
  return `${num.toFixed(1)}%`;
}

function getTierInfo(tier: string): { label: string; className: string } {
  if (tier === "diamond") return { label: "Diamond VIP", className: "bg-gradient-to-r from-purple-600 to-blue-500 text-white border-0" };
  if (tier === "showcase") return { label: "Showcase", className: "bg-[#C8A661] text-[#001F3F] border-0" };
  if (tier === "basic") return { label: "Enhanced", className: "bg-emerald-600 text-white border-0" };
  return { label: "Basic", className: "" };
}

function getGradeColor(grade: string | null): string {
  if (!grade) return "text-muted-foreground";
  if (grade === "A" || grade === "A+") return "text-emerald-600 dark:text-emerald-400";
  if (grade === "B" || grade === "B+") return "text-blue-600 dark:text-blue-400";
  if (grade === "C") return "text-amber-600 dark:text-amber-400";
  return "text-red-600 dark:text-red-400";
}

type MetricResult = {
  values: (number | null)[];
  winnerIndex: number | null;
  higherIsBetter: boolean;
};

function findWinner(
  items: ComparisonListing[],
  getter: (item: ComparisonListing) => number | null,
  higherIsBetter: boolean
): MetricResult {
  const values = items.map(getter);
  let winnerIndex: number | null = null;
  let bestVal: number | null = null;

  values.forEach((val, i) => {
    if (val === null) return;
    if (bestVal === null) {
      bestVal = val;
      winnerIndex = i;
    } else if (higherIsBetter && val > bestVal) {
      bestVal = val;
      winnerIndex = i;
    } else if (!higherIsBetter && val < bestVal) {
      bestVal = val;
      winnerIndex = i;
    }
  });

  const validCount = values.filter(v => v !== null).length;
  if (validCount < 2) winnerIndex = null;

  return { values, winnerIndex, higherIsBetter };
}

function MetricRow({
  label,
  icon: Icon,
  items,
  getter,
  formatter,
  higherIsBetter,
  mobileActiveIndex,
}: {
  label: string;
  icon: typeof DollarSign;
  items: ComparisonListing[];
  getter: (item: ComparisonListing) => number | null;
  formatter: (val: number | null) => string;
  higherIsBetter: boolean;
  mobileActiveIndex?: number;
}) {
  const result = findWinner(items, getter, higherIsBetter);

  return (
    <div className="border-b last:border-b-0">
      <div className="flex items-center gap-2 px-4 py-2 bg-muted/30">
        <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
        <span className="text-sm font-medium" data-testid={`text-metric-label-${label.toLowerCase().replace(/\s+/g, '-')}`}>
          {label}
        </span>
      </div>
      <div className="hidden md:grid" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
        {items.map((_, i) => {
          const isWinner = result.winnerIndex === i;
          return (
            <div
              key={i}
              className={`px-4 py-3 text-center border-l first:border-l-0 ${isWinner ? "bg-emerald-50 dark:bg-emerald-950/20" : ""}`}
              data-testid={`text-metric-value-${i}`}
            >
              <div className="flex items-center justify-center gap-1.5">
                {isWinner && <Trophy className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                <span className={`text-sm font-semibold ${isWinner ? "text-emerald-700 dark:text-emerald-300" : ""}`}>
                  {formatter(result.values[i])}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="md:hidden px-4 py-3">
        {mobileActiveIndex !== undefined && (
          <div className="flex items-center justify-center gap-1.5">
            {result.winnerIndex === mobileActiveIndex && <Trophy className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />}
            <span className={`text-sm font-semibold ${result.winnerIndex === mobileActiveIndex ? "text-emerald-700 dark:text-emerald-300" : ""}`}>
              {formatter(result.values[mobileActiveIndex])}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CompareListings() {
  const [location] = useLocation();
  const [, navigate] = useLocation();
  const [mobileIndex, setMobileIndex] = useState(0);

  const params = new URLSearchParams(window.location.search);
  const ids = params.get("ids")?.split(",").filter(Boolean) || [];
  const externalIds = params.get("externalIds")?.split(",").filter(Boolean) || [];
  const allIds = [...ids, ...externalIds];

  const { data: comparisonData, isLoading, error } = useQuery<{ listings: ComparisonListing[] }>({
    queryKey: ["/api/listings/compare", ids.join(","), externalIds.join(",")],
    queryFn: async () => {
      if (allIds.length < 2) throw new Error("Need at least 2 listings");
      let url = `/api/listings/compare?ids=${allIds.join(",")}`;
      if (externalIds.length > 0) url += `&externalIds=${externalIds.join(",")}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load comparison data");
      return res.json();
    },
    enabled: allIds.length >= 2,
  });

  const items = comparisonData?.listings || [];

  if (allIds.length < 2) {
    return (
      <>
        <SEO title="Compare Laundromat Listings Side by Side" description="Compare 2-3 laundromat listings with CLEANBI scores, financials, equipment counts, and auto-generated pros and cons. Winner highlighted per metric." canonicalUrl="/compare-listings" />
        <div className="min-h-screen bg-background flex items-center justify-center">
          <Card className="max-w-md w-full mx-4">
            <CardContent className="pt-6 text-center">
              <Target className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h2 className="text-xl font-semibold mb-2" data-testid="text-no-listings">Select listings to compare</h2>
              <p className="text-muted-foreground mb-6">
                Choose 2-3 listings from your saved listings to see a side-by-side comparison.
              </p>
              <Link href="/saved-listings">
                <Button data-testid="button-go-saved">Go to Saved Listings</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <Skeleton className="h-8 w-64 mb-4" />
          <Skeleton className="h-4 w-48 mb-8" />
          <div className="grid grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="space-y-3">
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || items.length < 2) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md w-full mx-4">
          <CardContent className="pt-6 text-center">
            <Target className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2" data-testid="text-error">Could not load comparison</h2>
            <p className="text-muted-foreground mb-6">
              Some listings may no longer be available. Please try selecting different listings.
            </p>
            <Link href="/saved-listings">
              <Button data-testid="button-back-saved">Back to Saved Listings</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const mobileItem = items[mobileIndex];

  return (
    <>
      <SEO
        title="Compare Listings — WashBizHub"
        description="Side-by-side comparison of laundromat listings to help you make the best investment decision."
        canonicalUrl="/compare-listings"
      />
      <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center gap-3 mb-6 flex-wrap">
            <Link href="/saved-listings">
              <Button variant="ghost" size="sm" data-testid="button-back">
                <ArrowLeft className="h-4 w-4 mr-1" />
                Saved Listings
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold" data-testid="text-compare-title">
                Listing Comparison
              </h1>
              <p className="text-sm text-muted-foreground">
                Comparing {items.length} listing{items.length !== 1 ? "s" : ""}
              </p>
            </div>
          </div>

          <div className="md:hidden mb-4">
            <div className="flex items-center justify-between gap-2">
              <Button
                size="icon" aria-label="Previous listing"
                variant="outline"
                onClick={() => setMobileIndex(Math.max(0, mobileIndex - 1))}
                disabled={mobileIndex === 0}
                data-testid="button-mobile-prev"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="text-center flex-1 min-w-0">
                <p className="text-sm font-semibold truncate" data-testid="text-mobile-listing-name">
                  {mobileItem?.title || "Listing"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {mobileIndex + 1} of {items.length}
                </p>
              </div>
              <Button
                size="icon" aria-label="Next listing"
                variant="outline"
                onClick={() => setMobileIndex(Math.min(items.length - 1, mobileIndex + 1))}
                disabled={mobileIndex === items.length - 1}
                data-testid="button-mobile-next"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex justify-center gap-1.5 mt-2">
              {items.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setMobileIndex(i)}
                  className={`w-2 h-2 rounded-full transition-colors ${i === mobileIndex ? "bg-foreground" : "bg-muted-foreground/30"}`}
                  data-testid={`button-mobile-dot-${i}`}
                />
              ))}
            </div>
          </div>

          <div className="hidden md:grid mb-4" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
            {items.map((item, i) => {
              const tier = getTierInfo(item.subscriptionTier);
              return (
                <Card key={item.id} className="border-l first:border-l-0 rounded-none first:rounded-l-md last:rounded-r-md" data-testid={`card-compare-listing-${i}`}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base leading-tight line-clamp-2" data-testid={`text-compare-title-${i}`}>
                        {item.title}
                      </CardTitle>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap mt-1">
                      {item.subscriptionTier !== "free" && (
                        <Badge className={tier.className} data-testid={`badge-tier-${i}`}>
                          {tier.label}
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2 pb-3">
                    <div className="text-2xl font-bold" data-testid={`text-compare-price-${i}`}>
                      {formatCurrency(item.priceInUSD || item.priceOriginal)}
                    </div>
                    {(item.city || item.region) && (
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate" data-testid={`text-compare-location-${i}`}>
                          {[item.city, item.region].filter(Boolean).join(", ")}
                        </span>
                      </div>
                    )}
                    {item.cleanbiScore !== null && (
                      <div className="flex items-center gap-2">
                        <BarChart3 className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-sm">CLEANBI:</span>
                        <span className={`text-sm font-bold ${getGradeColor(item.cleanbiGrade)}`} data-testid={`text-compare-grade-${i}`}>
                          {item.cleanbiGrade || "N/A"} ({item.cleanbiScore}/100)
                        </span>
                      </div>
                    )}
                    <Link href={`/listing/${item.id}`}>
                      <Button variant="outline" size="sm" className="w-full mt-2" data-testid={`button-view-listing-${i}`}>
                        View Details
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="md:hidden mb-4">
            {mobileItem && (
              <Card data-testid="card-mobile-listing">
                <CardContent className="pt-4 space-y-2">
                  <div className="text-2xl font-bold" data-testid="text-mobile-price">
                    {formatCurrency(mobileItem.priceInUSD || mobileItem.priceOriginal)}
                  </div>
                  {(mobileItem.city || mobileItem.region) && (
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>{[mobileItem.city, mobileItem.region].filter(Boolean).join(", ")}</span>
                    </div>
                  )}
                  {mobileItem.cleanbiScore !== null && (
                    <div className="flex items-center gap-2">
                      <BarChart3 className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-sm">CLEANBI:</span>
                      <span className={`text-sm font-bold ${getGradeColor(mobileItem.cleanbiGrade)}`}>
                        {mobileItem.cleanbiGrade || "N/A"} ({mobileItem.cleanbiScore}/100)
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          <Card className="overflow-hidden mb-6">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg" data-testid="text-metrics-title">Key Metrics</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <MetricRow
                label="Asking Price"
                icon={DollarSign}
                items={items}
                getter={(item) => {
                  const v = parseFloat(item.priceInUSD || item.priceOriginal || "");
                  return isNaN(v) ? null : v;
                }}
                formatter={(v) => v !== null ? formatCurrency(v) : "N/A"}
                higherIsBetter={false}
                mobileActiveIndex={mobileIndex}
              />
              <MetricRow
                label="Annual Revenue"
                icon={TrendingUp}
                items={items}
                getter={(item) => {
                  const v = parseFloat(item.financials?.grossRevenueOriginal || item.annualRevenue || "");
                  return isNaN(v) ? null : v;
                }}
                formatter={(v) => v !== null ? formatCurrency(v) : "N/A"}
                higherIsBetter={true}
                mobileActiveIndex={mobileIndex}
              />
              <MetricRow
                label="Cash Flow"
                icon={DollarSign}
                items={items}
                getter={(item) => {
                  const v = parseFloat(item.financials?.cashFlowOriginal || "");
                  return isNaN(v) ? null : v;
                }}
                formatter={(v) => v !== null ? formatCurrency(v) : "N/A"}
                higherIsBetter={true}
                mobileActiveIndex={mobileIndex}
              />
              <MetricRow
                label="Cap Rate"
                icon={TrendingUp}
                items={items}
                getter={(item) => {
                  const v = parseFloat(item.capRate || "");
                  return isNaN(v) ? null : v;
                }}
                formatter={(v) => v !== null ? formatPercent(v) : "N/A"}
                higherIsBetter={true}
                mobileActiveIndex={mobileIndex}
              />
              <MetricRow
                label="Asking Multiple"
                icon={Target}
                items={items}
                getter={(item) => {
                  const price = parseFloat(item.priceInUSD || item.priceOriginal || "");
                  const revenue = parseFloat(item.financials?.grossRevenueOriginal || item.annualRevenue || "");
                  if (isNaN(price) || isNaN(revenue) || revenue === 0) return null;
                  return price / revenue;
                }}
                formatter={(v) => v !== null ? `${v.toFixed(2)}x` : "N/A"}
                higherIsBetter={false}
                mobileActiveIndex={mobileIndex}
              />
              <MetricRow
                label="CLEANBI Score"
                icon={BarChart3}
                items={items}
                getter={(item) => item.cleanbiScore}
                formatter={(v) => v !== null ? `${v}/100` : "N/A"}
                higherIsBetter={true}
                mobileActiveIndex={mobileIndex}
              />
              <MetricRow
                label="Profit Margin"
                icon={TrendingUp}
                items={items}
                getter={(item) => {
                  const v = parseFloat(item.financials?.profitMargin || "");
                  return isNaN(v) ? null : v;
                }}
                formatter={(v) => v !== null ? formatPercent(v) : "N/A"}
                higherIsBetter={true}
                mobileActiveIndex={mobileIndex}
              />
              <MetricRow
                label="ROI"
                icon={Star}
                items={items}
                getter={(item) => {
                  const v = parseFloat(item.financials?.roi || "");
                  return isNaN(v) ? null : v;
                }}
                formatter={(v) => v !== null ? formatPercent(v) : "N/A"}
                higherIsBetter={true}
                mobileActiveIndex={mobileIndex}
              />
            </CardContent>
          </Card>

          <Card className="overflow-hidden mb-6">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg" data-testid="text-property-title">Property Details</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <MetricRow
                label="Square Footage"
                icon={Ruler}
                items={items}
                getter={(item) => item.squareFootage}
                formatter={(v) => v !== null ? `${v.toLocaleString()} sq ft` : "N/A"}
                higherIsBetter={true}
                mobileActiveIndex={mobileIndex}
              />
              <MetricRow
                label="Total Machines"
                icon={WashingMachine}
                items={items}
                getter={(item) => item.equipment?.totalMachines ?? null}
                formatter={(v) => v !== null ? `${v}` : "N/A"}
                higherIsBetter={true}
                mobileActiveIndex={mobileIndex}
              />
              <MetricRow
                label="Washers"
                icon={WashingMachine}
                items={items}
                getter={(item) => item.equipment?.washers ?? null}
                formatter={(v) => v !== null ? `${v}` : "N/A"}
                higherIsBetter={true}
                mobileActiveIndex={mobileIndex}
              />
              <MetricRow
                label="Dryers"
                icon={WashingMachine}
                items={items}
                getter={(item) => item.equipment?.dryers ?? null}
                formatter={(v) => v !== null ? `${v}` : "N/A"}
                higherIsBetter={true}
                mobileActiveIndex={mobileIndex}
              />
              <MetricRow
                label="Lease Years Remaining"
                icon={Clock}
                items={items}
                getter={(item) => item.leaseYearsRemaining}
                formatter={(v) => v !== null ? `${v} yr${v !== 1 ? "s" : ""}` : "N/A"}
                higherIsBetter={true}
                mobileActiveIndex={mobileIndex}
              />
              <MetricRow
                label="Monthly Rent"
                icon={Building2}
                items={items}
                getter={(item) => {
                  const v = parseFloat(item.financials?.rentOriginal || "");
                  return isNaN(v) ? null : v;
                }}
                formatter={(v) => v !== null ? formatCurrency(v) : "N/A"}
                higherIsBetter={false}
                mobileActiveIndex={mobileIndex}
              />
            </CardContent>
          </Card>

          <Card className="overflow-hidden mb-6">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg" data-testid="text-summary-title">Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="hidden md:grid gap-4" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
                {items.map((item, i) => {
                  const pros: string[] = [];
                  const cons: string[] = [];

                  const priceResult = findWinner(items, (it) => {
                    const v = parseFloat(it.priceInUSD || it.priceOriginal || "");
                    return isNaN(v) ? null : v;
                  }, false);
                  if (priceResult.winnerIndex === i) pros.push("Best asking price");

                  const revenueResult = findWinner(items, (it) => {
                    const v = parseFloat(it.financials?.grossRevenueOriginal || it.annualRevenue || "");
                    return isNaN(v) ? null : v;
                  }, true);
                  if (revenueResult.winnerIndex === i) pros.push("Highest revenue");

                  const cleanbiResult = findWinner(items, (it) => it.cleanbiScore, true);
                  if (cleanbiResult.winnerIndex === i) pros.push("Best CLEANBI score");

                  const cashFlowResult = findWinner(items, (it) => {
                    const v = parseFloat(it.financials?.cashFlowOriginal || "");
                    return isNaN(v) ? null : v;
                  }, true);
                  if (cashFlowResult.winnerIndex === i) pros.push("Strongest cash flow");

                  const sqftResult = findWinner(items, (it) => it.squareFootage, true);
                  if (sqftResult.winnerIndex === i) pros.push("Largest space");

                  const leaseResult = findWinner(items, (it) => it.leaseYearsRemaining, true);
                  if (leaseResult.winnerIndex === i) pros.push("Longest lease");

                  if (priceResult.winnerIndex !== null && priceResult.winnerIndex !== i) cons.push("Higher asking price");
                  if (!item.cleanbiScore) cons.push("No CLEANBI score");
                  if (!item.financials?.grossRevenueOriginal && !item.annualRevenue) cons.push("Revenue not disclosed");
                  if (!item.leaseYearsRemaining) cons.push("Lease terms unknown");

                  return (
                    <div key={item.id} className="space-y-3" data-testid={`card-summary-${i}`}>
                      <h3 className="font-semibold text-sm truncate">{item.title}</h3>
                      {pros.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 mb-1">Strengths</p>
                          <ul className="space-y-0.5">
                            {pros.map((p, j) => (
                              <li key={j} className="text-xs text-muted-foreground flex items-start gap-1">
                                <Trophy className="h-3 w-3 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                {p}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {cons.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-amber-700 dark:text-amber-400 mb-1">Considerations</p>
                          <ul className="space-y-0.5">
                            {cons.map((c, j) => (
                              <li key={j} className="text-xs text-muted-foreground">
                                {c}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="md:hidden">
                {mobileItem && (() => {
                  const pros: string[] = [];
                  const cons: string[] = [];
                  const mi = mobileIndex;

                  const priceResult = findWinner(items, (it) => {
                    const v = parseFloat(it.priceInUSD || it.priceOriginal || "");
                    return isNaN(v) ? null : v;
                  }, false);
                  if (priceResult.winnerIndex === mi) pros.push("Best asking price");

                  const revenueResult = findWinner(items, (it) => {
                    const v = parseFloat(it.financials?.grossRevenueOriginal || it.annualRevenue || "");
                    return isNaN(v) ? null : v;
                  }, true);
                  if (revenueResult.winnerIndex === mi) pros.push("Highest revenue");

                  const cleanbiResult = findWinner(items, (it) => it.cleanbiScore, true);
                  if (cleanbiResult.winnerIndex === mi) pros.push("Best CLEANBI score");

                  if (priceResult.winnerIndex !== null && priceResult.winnerIndex !== mi) cons.push("Higher asking price");
                  if (!mobileItem.cleanbiScore) cons.push("No CLEANBI score");
                  if (!mobileItem.financials?.grossRevenueOriginal && !mobileItem.annualRevenue) cons.push("Revenue not disclosed");

                  return (
                    <div className="space-y-3">
                      {pros.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 mb-1">Strengths</p>
                          <ul className="space-y-0.5">
                            {pros.map((p, j) => (
                              <li key={j} className="text-xs text-muted-foreground flex items-start gap-1">
                                <Trophy className="h-3 w-3 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                {p}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {cons.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-amber-700 dark:text-amber-400 mb-1">Considerations</p>
                          <ul className="space-y-0.5">
                            {cons.map((c, j) => (
                              <li key={j} className="text-xs text-muted-foreground">{c}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </CardContent>
          </Card>

          <div className="flex items-center gap-3 flex-wrap justify-center pb-4">
            <Link href={`/washbizhub-consulting?listingIds=${ids.join(",")}`}>
              <Button data-testid="button-council-analysis">
                <MessageSquare className="h-4 w-4 mr-2" />
                Get AI Council Analysis
              </Button>
            </Link>
            <Button
              variant="outline"
              onClick={() => window.print()}
              data-testid="button-export-pdf"
            >
              <FileDown className="h-4 w-4 mr-2" />
              Export Comparison PDF
            </Button>
            {items[0] && (
              <Link href={`/listing/${items[0].id}`}>
                <Button variant="outline" data-testid="button-deal-snapshot">
                  <Star className="h-4 w-4 mr-2" />
                  View Deal Snapshot
                </Button>
              </Link>
            )}
          </div>

          <ContextualUpgradeNudge context="saved-listings" className="mb-6" />

          <EcosystemCTA context="listing" title="Keep Going" subtitle="Score locations, source equipment, get AI advice — all in one place." />
        </div>
      </div>
    </>
  );
}
