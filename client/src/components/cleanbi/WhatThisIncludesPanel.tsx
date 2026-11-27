/**
 * WhatThisIncludesPanel — shows what data sources and factors are included
 * in the analysis, and how much research time was saved.
 */
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  Building2,
  Briefcase,
  Home,
  BarChart3,
  Sparkles,
  CheckCircle2,
  ChevronRight,
  Clock,
} from "lucide-react";

export function WhatThisIncludesPanel({
  sourcesUsed,
  competitorCount,
  durationMs,
}: {
  sourcesUsed: string[];
  competitorCount: number;
  durationMs: number | null;
}) {
  const includes: { icon: any; label: string; sub: string }[] = [];
  if (sourcesUsed.includes("census_census_tract")) {
    includes.push({
      icon: Users,
      label: "Census tract demographics",
      sub: "Income, population, age, housing — ACS 5-yr",
    });
  } else if (
    sourcesUsed.includes("census_census_api") ||
    sourcesUsed.includes("census_zip_estimate")
  ) {
    includes.push({
      icon: Users,
      label: "Demographic data",
      sub: "Income, population, housing — US Census Bureau",
    });
  }
  if (competitorCount > 0) {
    includes.push({
      icon: Building2,
      label: `${competitorCount} nearby competitors mapped`,
      sub: "Names, ratings, distance — Google Places",
    });
  }
  if (sourcesUsed.includes("bls_qcew")) {
    includes.push({
      icon: Briefcase,
      label: "Local employment & wage data",
      sub: "Latest quarter — US Bureau of Labor Statistics",
    });
  }
  if (
    sourcesUsed.includes("property_estimate") ||
    sourcesUsed.includes("attom_attom_api")
  ) {
    includes.push({
      icon: Home,
      label: "Property & housing intelligence",
      sub: "Housing stock, ownership, vacancy — US Census ACS",
    });
  }
  includes.push({
    icon: BarChart3,
    label: "17-factor weighted CLEANBI score",
    sub: "Demographics, competition, traffic, growth, stability",
  });
  includes.push({
    icon: Sparkles,
    label: "AI-generated location insight",
    sub: "Plain-English read on opportunity & risk",
  });

  const seconds = durationMs
    ? Math.max(1, Math.round(durationMs / 1000))
    : null;
  const manualHours = "8–14";

  return (
    <Card
      className="border-[#C8A661]/25 bg-gradient-to-br from-[#C8A661]/[0.04] to-transparent"
      data-testid="card-what-included"
    >
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2.5 text-base">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#C8A661]/15">
            <CheckCircle2 className="h-4 w-4 text-[#C8A661]" />
          </div>
          What this analysis includes
          {seconds && (
            <Badge
              className="no-default-hover-elevate no-default-active-elevate ml-auto text-xs bg-[#22C55E]/10 text-[#22C55E] border border-[#22C55E]/30"
              data-testid="badge-time-saved"
            >
              <Clock className="h-2.5 w-2.5 mr-1" />
              {seconds}s · saves ~{manualHours} hrs of research
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {includes.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="flex items-start gap-2.5 p-2.5 rounded-md bg-muted/20 border border-border/40"
                data-testid={`include-item-${idx}`}
              >
                <div className="w-7 h-7 rounded-md flex items-center justify-center bg-[#C8A661]/10 shrink-0">
                  <Icon className="h-3.5 w-3.5 text-[#C8A661]" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-foreground leading-tight">
                    {item.label}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
                    {item.sub}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-3 pt-3 border-t border-border/40 flex items-center justify-between gap-3 flex-wrap">
          <p className="text-xs text-muted-foreground">
            Pulled live from{" "}
            <span className="font-semibold text-foreground">
              6+ federal & commercial sources
            </span>
            . A market analyst would charge $200–$500 for this depth.
          </p>
          <Link href="/methodology#data-sources">
            <button
              className="text-xs font-semibold text-[#C8A661] hover:underline flex items-center gap-1"
              data-testid="link-methodology"
            >
              See data sources & weights <ChevronRight className="h-3 w-3" />
            </button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
