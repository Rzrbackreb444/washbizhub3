/**
 * DeepIntelligenceSection — Property Intelligence card + Deep Intelligence grid.
 * Property card shows assessed value, year built, sqft, zoning type.
 * Deep Intel grid shows demand index, renter %, vacancy, age, growth, employment,
 * saturation, motivated seller score, poverty rate.
 */
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Home,
  Eye,
  DollarSign,
  Calendar,
  Building2,
  Ruler,
  Droplets,
  TrendingUp,
  Users,
  Briefcase,
  Target,
  Zap,
  Percent,
} from "lucide-react";
import { AnonymousLockOverlay } from "@/components/cleanbi/AnonymousLockOverlay";
import type { PropertyData, DataQuality } from "@/features/cleanbi/types";

interface DeepIntelligenceSectionProps {
  propertyData: PropertyData | null;
  deepIntelligence: any;
  hasAnalysisAccess: boolean;
  user: any;
  dataSources: string[];
  dataQuality: DataQuality | null;
}

export function DeepIntelligenceSection({
  propertyData,
  deepIntelligence,
  hasAnalysisAccess,
  user,
}: DeepIntelligenceSectionProps) {
  return (
    <>
      {/* Property Intelligence */}
      {propertyData &&
        (propertyData.assessedValue > 0 ||
          propertyData.yearBuilt > 0 ||
          propertyData.buildingSqFt > 0 ||
          propertyData.propertyType) && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
          >
            <Card
              className="border overflow-hidden shadow-sm"
              style={{ background: "white", borderColor: "#E2E8F0" }}
              data-testid="card-property-intelligence"
            >
              <CardContent className="p-6 sm:p-8">
                <div className="flex items-center gap-2 mb-5">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#2BB5B2]/10 border border-[#2BB5B2]/20">
                    <Home className="h-4 w-4 text-[#2BB5B2]" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#1D3461]">
                      Property Intelligence
                    </h3>
                    <p className="text-xs text-[#1D3461]/40">
                      Census Property Intelligence
                    </p>
                  </div>
                </div>
                {!user ? (
                  <AnonymousLockOverlay
                    headline="Unlock Property Intelligence"
                    subCopy="Property value, year built, building sqft, and zoning data — available free with a Pro trial."
                    minHeight={140}
                    data-testid="lock-overlay-property-intelligence"
                  >
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pointer-events-none select-none">
                      <PropertyTiles propertyData={propertyData} />
                    </div>
                  </AnonymousLockOverlay>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <PropertyTiles propertyData={propertyData} />
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}

      {/* Deep Intelligence */}
      {deepIntelligence && Object.keys(deepIntelligence).length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.26 }}
          data-testid="section-deep-intelligence"
        >
          <Card className="overflow-visible border-[#C8A661]/20">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2.5 text-base">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#C8A661]/10">
                  <Eye className="h-4 w-4 text-[#C8A661]" />
                </div>
                Deep Intelligence
                <Badge className="no-default-hover-elevate no-default-active-elevate ml-auto text-[9px] bg-[#C8A661]/10 text-[#C8A661] border-[#C8A661]/20">
                  3+ Sources
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative">
                {!user && (
                  <div
                    className="absolute inset-0 z-10 rounded-lg overflow-hidden"
                    data-testid="lock-overlay-deep-intelligence"
                  >
                    <AnonymousLockOverlay
                      headline="Unlock Full Market Intelligence"
                      subCopy="Growth signals, competitor insights, demographic breakdown, income data — all part of the free 14-day Pro trial."
                      minHeight={280}
                    >
                      <div className="h-full" />
                    </AnonymousLockOverlay>
                  </div>
                )}
                <div
                  className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 ${!user ? "pointer-events-none select-none" : ""}`}
                  style={
                    !user
                      ? { filter: "blur(5px) grayscale(30%)", opacity: 0.4 }
                      : undefined
                  }
                >
                  {deepIntelligence.laundryDemandIndex != null &&
                    typeof deepIntelligence.laundryDemandIndex === "number" && (
                      <div
                        className="p-3 rounded-lg bg-muted/30 border border-border/50"
                        data-testid="metric-demand-index"
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <Droplets className="h-3 w-3 text-blue-400" />
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                            Laundry Demand
                          </p>
                        </div>
                        <p className="text-lg font-bold">
                          {deepIntelligence.laundryDemandIndex.toFixed(1)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {deepIntelligence.laundryDemandIndex >= 70
                            ? "High demand"
                            : deepIntelligence.laundryDemandIndex >= 45
                              ? "Moderate demand"
                              : "Low demand"}
                        </p>
                      </div>
                    )}

                  {deepIntelligence.renterPercentage != null &&
                    typeof deepIntelligence.renterPercentage === "number" && (
                      <div
                        className="p-3 rounded-lg bg-muted/30 border border-border/50"
                        data-testid="metric-renter-pct"
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <Home className="h-3 w-3 text-[#C8A661]" />
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                            Renter %
                          </p>
                        </div>
                        <p className="text-lg font-bold">
                          {deepIntelligence.renterPercentage.toFixed(0)}%
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {deepIntelligence.renterPercentage >= 60
                            ? "Sweet spot (60%+)"
                            : deepIntelligence.renterPercentage >= 40
                              ? "Moderate"
                              : "Low renter area"}
                        </p>
                      </div>
                    )}

                  {deepIntelligence.vacancyRate != null &&
                    typeof deepIntelligence.vacancyRate === "number" && (
                      <div
                        className="p-3 rounded-lg bg-muted/30 border border-border/50"
                        data-testid="metric-vacancy"
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <Building2 className="h-3 w-3 text-[#C8A661]" />
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                            Vacancy Rate
                          </p>
                        </div>
                        <p className="text-lg font-bold">
                          {deepIntelligence.vacancyRate.toFixed(1)}%
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {deepIntelligence.vacancyRate <= 5
                            ? "Very stable"
                            : deepIntelligence.vacancyRate <= 10
                              ? "Normal"
                              : "High vacancy"}
                        </p>
                      </div>
                    )}

                  {deepIntelligence.medianAge != null && (
                    <div
                      className="p-3 rounded-lg bg-muted/30 border border-border/50"
                      data-testid="metric-median-age"
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        <Users className="h-3 w-3 text-purple-400" />
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Median Age
                        </p>
                      </div>
                      <p className="text-lg font-bold">{deepIntelligence.medianAge}</p>
                      <p className="text-xs text-muted-foreground">Census Bureau</p>
                    </div>
                  )}

                  {deepIntelligence.growthScore?.score != null && (
                    <div
                      className="p-3 rounded-lg bg-muted/30 border border-border/50"
                      data-testid="metric-growth-score"
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        <TrendingUp className="h-3 w-3 text-[#22C55E]" />
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Growth Score
                        </p>
                      </div>
                      <p className="text-lg font-bold">
                        {deepIntelligence.growthScore.score}/100
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {deepIntelligence.growthScore.newConstructionPermits ?? 0} new
                        permits
                        {deepIntelligence.growthScore.homeValueChange1Yr != null &&
                          typeof deepIntelligence.growthScore.homeValueChange1Yr === "number" && (
                            <>
                              ,{" "}
                              {deepIntelligence.growthScore.homeValueChange1Yr > 0 ? "+" : ""}
                              {deepIntelligence.growthScore.homeValueChange1Yr.toFixed(1)}%
                              home values
                            </>
                          )}
                        {deepIntelligence.growthScore.employmentChangeYoY != null &&
                          typeof deepIntelligence.growthScore.employmentChangeYoY === "number" && (
                            <>
                              ,{" "}
                              {deepIntelligence.growthScore.employmentChangeYoY > 0 ? "+" : ""}
                              {deepIntelligence.growthScore.employmentChangeYoY.toFixed(1)}%
                              jobs YoY
                            </>
                          )}
                      </p>
                    </div>
                  )}

                  {deepIntelligence.growthScore?.totalEmployment != null &&
                    typeof deepIntelligence.growthScore.totalEmployment === "number" &&
                    deepIntelligence.growthScore.totalEmployment > 0 && (
                      <div
                        className="p-3 rounded-lg bg-muted/30 border border-border/50"
                        data-testid="metric-employment-trend"
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <Briefcase className="h-3 w-3 text-[#2BB5B2]" />
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                            Local Jobs
                          </p>
                        </div>
                        <p className="text-lg font-bold">
                          {deepIntelligence.growthScore.totalEmployment >= 1000000
                            ? `${(deepIntelligence.growthScore.totalEmployment / 1000000).toFixed(1)}M`
                            : deepIntelligence.growthScore.totalEmployment >= 1000
                              ? `${(deepIntelligence.growthScore.totalEmployment / 1000).toFixed(0)}K`
                              : deepIntelligence.growthScore.totalEmployment.toLocaleString()}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {deepIntelligence.growthScore.avgWeeklyWage != null &&
                            typeof deepIntelligence.growthScore.avgWeeklyWage === "number" &&
                            deepIntelligence.growthScore.avgWeeklyWage > 0 && (
                              <>
                                ${deepIntelligence.growthScore.avgWeeklyWage.toLocaleString()}/wk avg wage
                              </>
                            )}
                          {deepIntelligence.growthScore.blsDataPeriod && (
                            <> · BLS {deepIntelligence.growthScore.blsDataPeriod}</>
                          )}
                        </p>
                      </div>
                    )}

                  {deepIntelligence.competitorInsights?.marketSaturation != null && (
                    <div
                      className="p-3 rounded-lg bg-muted/30 border border-border/50"
                      data-testid="metric-competitor-insights"
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        <Target className="h-3 w-3 text-red-400" />
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Market Saturation
                        </p>
                      </div>
                      <p className="text-lg font-bold capitalize">
                        {deepIntelligence.competitorInsights.marketSaturation}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {(deepIntelligence.competitorInsights.lowRatedCount ?? 0) > 0
                          ? `${deepIntelligence.competitorInsights.lowRatedCount} competitor${deepIntelligence.competitorInsights.lowRatedCount > 1 ? "s" : ""} below 3.5 stars`
                          : `Avg rating: ${typeof deepIntelligence.competitorInsights.avgRating === "number" ? deepIntelligence.competitorInsights.avgRating.toFixed(1) : "N/A"}`}
                      </p>
                    </div>
                  )}

                  {deepIntelligence.propertyIntelligence?.motivatedSellerScore != null &&
                    hasAnalysisAccess && (
                      <div
                        className="p-3 rounded-lg bg-muted/30 border border-[#C8A661]/30"
                        data-testid="metric-motivated-seller"
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <Zap className="h-3 w-3 text-[#C8A661]" />
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                            Seller Motivation
                          </p>
                        </div>
                        <p className="text-lg font-bold">
                          {deepIntelligence.propertyIntelligence.motivatedSellerScore}/100
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {deepIntelligence.propertyIntelligence.motivatedSellerScore >= 60
                            ? "Potentially motivated"
                            : "Standard seller"}
                          {deepIntelligence.propertyIntelligence.hasLiens === true &&
                            " (Liens detected)"}
                        </p>
                      </div>
                    )}

                  {deepIntelligence.povertyRate != null &&
                    typeof deepIntelligence.povertyRate === "number" && (
                      <div
                        className="p-3 rounded-lg bg-muted/30 border border-border/50"
                        data-testid="metric-poverty-rate"
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <Percent className="h-3 w-3 text-[#C8A661]" />
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                            Poverty Rate
                          </p>
                        </div>
                        <p className="text-lg font-bold">
                          {deepIntelligence.povertyRate.toFixed(1)}%
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {deepIntelligence.povertyRate <= 12
                            ? "Below average"
                            : deepIntelligence.povertyRate <= 20
                              ? "Average"
                              : "Above average"}
                        </p>
                      </div>
                    )}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </>
  );
}

/** Shared tile renderer for Property Intelligence card (avoids duplication between
 *  the anonymous overlay child and the logged-in grid). */
function PropertyTiles({ propertyData }: { propertyData: PropertyData }) {
  return (
    <>
      {propertyData.assessedValue > 0 && (
        <div className="bg-[#F8FAFC] rounded-lg p-3.5 border border-[#E2E8F0]">
          <div className="flex items-center gap-2 mb-2">
            <DollarSign className="h-3.5 w-3.5 text-[#C8A661]" />
            <p className="text-xs font-medium text-[#1D3461]/50 uppercase tracking-wider">
              Assessed Value
            </p>
          </div>
          <p
            className="text-lg font-black text-[#1D3461] tabular-nums leading-none"
            data-testid="text-assessed-value"
          >
            ${(propertyData.assessedValue / 1000).toFixed(0)}k
          </p>
        </div>
      )}
      {propertyData.yearBuilt > 0 && (
        <div className="bg-[#F8FAFC] rounded-lg p-3.5 border border-[#E2E8F0]">
          <div className="flex items-center gap-2 mb-2">
            <Calendar className="h-3.5 w-3.5 text-[#C8A661]" />
            <p className="text-xs font-medium text-[#1D3461]/50 uppercase tracking-wider">
              Year Built
            </p>
          </div>
          <p
            className="text-lg font-black text-[#1D3461] tabular-nums leading-none"
            data-testid="text-year-built"
          >
            {propertyData.yearBuilt}
          </p>
        </div>
      )}
      {propertyData.buildingSqFt > 0 && (
        <div className="bg-[#F8FAFC] rounded-lg p-3.5 border border-[#E2E8F0]">
          <div className="flex items-center gap-2 mb-2">
            <Ruler className="h-3.5 w-3.5 text-[#C8A661]" />
            <p className="text-xs font-medium text-[#1D3461]/50 uppercase tracking-wider">
              Building Sqft
            </p>
          </div>
          <p
            className="text-lg font-black text-[#1D3461] tabular-nums leading-none"
            data-testid="text-building-sqft"
          >
            {propertyData.buildingSqFt.toLocaleString()}
          </p>
        </div>
      )}
      {propertyData.propertyType && (
        <div className="bg-[#F8FAFC] rounded-lg p-3.5 border border-[#E2E8F0]">
          <div className="flex items-center gap-2 mb-2">
            <Building2 className="h-3.5 w-3.5 text-[#C8A661]" />
            <p className="text-xs font-medium text-[#1D3461]/50 uppercase tracking-wider">
              Zoning / Type
            </p>
          </div>
          <p
            className="text-sm font-bold text-[#1D3461] leading-tight"
            data-testid="text-property-type"
          >
            {propertyData.propertyType}
          </p>
        </div>
      )}
    </>
  );
}
