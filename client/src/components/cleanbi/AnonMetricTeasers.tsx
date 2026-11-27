/**
 * AnonMetricTeasers — anonymous location snapshot tiles shown to non-signed-in
 * visitors after they receive a grade. Shows headline Census-public metrics so
 * the free result teaches something; deep intel stays locked.
 */
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DollarSign,
  Building2,
  Home,
  Footprints,
} from "lucide-react";
import type { AnalysisResult } from "@/features/cleanbi/types";

interface AnonMetricTeasersProps {
  analysisResult: AnalysisResult;
  deepIntelligence: any;
}

export function AnonMetricTeasers({
  analysisResult,
  deepIntelligence,
}: AnonMetricTeasersProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      data-testid="section-anon-metric-teasers"
    >
      <Card className="overflow-hidden">
        <CardHeader className="pb-2 pt-4 px-4">
          <div className="flex items-center gap-2">
            <CardTitle className="text-sm font-bold">Location Snapshot</CardTitle>
            <Badge className="no-default-hover-elevate no-default-active-elevate text-[9px] border-0 bg-[#C8A661]/10 text-[#C8A661]">
              Free Preview
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Sign up free to unlock deep intelligence + the full 17-factor breakdown
          </p>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div
              className="p-3 rounded-lg bg-muted/30 border border-border/50"
              data-testid="anon-tile-median-income"
            >
              <div className="flex items-center gap-1.5 mb-1">
                <DollarSign className="h-3 w-3 text-[#C8A661]" />
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Median Income
                </p>
              </div>
              <p className="text-lg font-bold">
                {analysisResult.medianIncome != null
                  ? `$${Math.round(analysisResult.medianIncome / 1000)}k`
                  : "—"}
              </p>
              <p className="text-xs text-muted-foreground">Household</p>
            </div>

            <div
              className="p-3 rounded-lg bg-muted/30 border border-border/50"
              data-testid="anon-tile-competitor-count"
            >
              <div className="flex items-center gap-1.5 mb-1">
                <Building2 className="h-3 w-3 text-orange-400" />
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Competitors
                </p>
              </div>
              <p className="text-lg font-bold">
                {analysisResult.competitorCount != null
                  ? String(analysisResult.competitorCount)
                  : "—"}
              </p>
              <p className="text-xs text-muted-foreground">Within 3 mi</p>
            </div>

            <div
              className="p-3 rounded-lg bg-muted/30 border border-border/50"
              data-testid="anon-tile-renter-density"
            >
              <div className="flex items-center gap-1.5 mb-1">
                <Home className="h-3 w-3 text-[#C8A661]" />
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Renter Density
                </p>
              </div>
              <p className="text-lg font-bold">
                {deepIntelligence?.renterPercentage != null
                  ? `${Math.round(deepIntelligence.renterPercentage)}%`
                  : "—"}
              </p>
              <p className="text-xs text-muted-foreground">
                {deepIntelligence?.renterPercentage != null
                  ? deepIntelligence.renterPercentage >= 60
                    ? "Sweet spot"
                    : deepIntelligence.renterPercentage >= 40
                      ? "Moderate"
                      : "Low"
                  : "Census Bureau"}
              </p>
            </div>

            <div
              className="p-3 rounded-lg bg-muted/30 border border-border/50"
              data-testid="anon-tile-foot-traffic"
            >
              <div className="flex items-center gap-1.5 mb-1">
                <Footprints className="h-3 w-3 text-blue-400" />
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Foot Traffic
                </p>
              </div>
              <p className="text-lg font-bold">
                {analysisResult.trafficScore != null
                  ? `${Math.round(analysisResult.trafficScore)}/100`
                  : "—"}
              </p>
              <p className="text-xs text-muted-foreground">
                {analysisResult.trafficScore != null
                  ? analysisResult.trafficScore >= 70
                    ? "High"
                    : analysisResult.trafficScore >= 40
                      ? "Moderate"
                      : "Low"
                  : "Score"}
              </p>
            </div>
          </div>

          {analysisResult.lockedFieldCount != null &&
            analysisResult.lockedFieldCount > 0 && (
              <p
                className="text-xs text-muted-foreground mt-3 text-center"
                data-testid="text-locked-count-hint"
              >
                <span className="font-bold text-[#C8A661]">
                  {analysisResult.lockedFieldCount} more factors
                </span>{" "}
                unlock with a free account →
              </p>
            )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
