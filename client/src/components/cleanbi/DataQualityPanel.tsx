/**
 * DataQualityPanel — displays score confidence, geo precision, source count,
 * and an expandable list of all data sources used in the analysis.
 */
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  MapPin,
  Database,
  CheckCircle2,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";
import type { DataQuality } from "@/features/cleanbi/types";

// ── Source catalog ────────────────────────────────────────────────────────────

interface SourceMeta {
  label: string;
  category:
    | "location"
    | "demographics"
    | "competition"
    | "property"
    | "employment";
  freshness: string;
  provider: string;
}

const SOURCE_CATALOG: Record<string, SourceMeta> = {
  google_geocoding: {
    label: "Address geocoded",
    category: "location",
    freshness: "Live",
    provider: "Google Maps",
  },
  google_places_nearby: {
    label: "Real competitor map",
    category: "competition",
    freshness: "Live",
    provider: "Google Places",
  },
  google_place_details: {
    label: "Business details",
    category: "location",
    freshness: "Live",
    provider: "Google Places",
  },
  census_census_tract: {
    label: "Census tract demographics",
    category: "demographics",
    freshness: "ACS 5-yr 2018-2022",
    provider: "US Census Bureau",
  },
  census_census_api: {
    label: "County demographics",
    category: "demographics",
    freshness: "ACS 5-yr 2018-2022",
    provider: "US Census Bureau",
  },
  census_zip_estimate: {
    label: "ZIP-level demographics",
    category: "demographics",
    freshness: "ACS curated",
    provider: "US Census Bureau",
  },
  census_fallback: {
    label: "Demographic estimate",
    category: "demographics",
    freshness: "Modeled",
    provider: "Estimate",
  },
  property_estimate: {
    label: "Property intelligence",
    category: "property",
    freshness: "ACS housing",
    provider: "US Census ACS",
  },
  property_fallback: {
    label: "Property estimate",
    category: "property",
    freshness: "Modeled",
    provider: "Estimate",
  },
  bls_qcew: {
    label: "Local jobs & wages",
    category: "employment",
    freshness: "BLS QCEW (latest qtr)",
    provider: "US Bureau of Labor Statistics",
  },
  attom_attom_api: {
    label: "Property records",
    category: "property",
    freshness: "Cached",
    provider: "Property Intelligence",
  },
  attom_estimate: {
    label: "Property estimate",
    category: "property",
    freshness: "Modeled",
    provider: "US Census ACS",
  },
  attom_fallback: {
    label: "Property fallback",
    category: "property",
    freshness: "Modeled",
    provider: "Estimate",
  },
};

const CATEGORY_COLORS: Record<string, string> = {
  location: "text-[#2BB5B2] border-[#2BB5B2]/30 bg-[#2BB5B2]/10",
  demographics: "text-[#C8A661] border-[#C8A661]/30 bg-[#C8A661]/10",
  competition: "text-[#A3E635] border-[#A3E635]/30 bg-[#A3E635]/10",
  property: "text-purple-400 border-purple-400/30 bg-purple-400/10",
  employment: "text-[#22C55E] border-[#22C55E]/30 bg-[#22C55E]/10",
};

// ── Component ─────────────────────────────────────────────────────────────────

export function DataQualityPanel({ quality }: { quality: DataQuality }) {
  const [expanded, setExpanded] = useState(false);
  const sources = quality.sourcesUsed || [];
  const score = quality.overallConfidence || 0;

  const geoPrecision = sources.includes("census_census_tract")
    ? {
        label: "Census Tract",
        sub: "~4,000-person resolution",
        tone: "text-[#22C55E]",
      }
    : sources.includes("census_census_api")
      ? {
          label: "County",
          sub: "County-level resolution",
          tone: "text-[#C8A661]",
        }
      : sources.includes("census_zip_estimate")
        ? { label: "ZIP", sub: "ZIP-level estimate", tone: "text-[#C8A661]" }
        : {
            label: "Regional",
            sub: "State/national fallback",
            tone: "text-muted-foreground",
          };

  const scoreTone =
    score >= 95
      ? "text-[#22C55E] border-[#22C55E]/30 bg-[#22C55E]/10"
      : score >= 85
        ? "text-[#A3E635] border-[#A3E635]/30 bg-[#A3E635]/10"
        : score >= 70
          ? "text-[#C8A661] border-[#C8A661]/30 bg-[#C8A661]/10"
          : "text-muted-foreground border-border bg-muted/20";

  const scoreLabel =
    score >= 95
      ? "Excellent"
      : score >= 85
        ? "Strong"
        : score >= 70
          ? "Good"
          : "Limited";

  return (
    <Card
      className="overflow-visible border-border/60"
      data-testid="card-data-quality"
    >
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2.5 text-base">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#22C55E]/10">
            <ShieldCheck className="h-4 w-4 text-[#22C55E]" />
          </div>
          Data Quality
          <Badge
            className={`no-default-hover-elevate no-default-active-elevate ml-auto text-xs ${scoreTone}`}
            data-testid="badge-quality-score"
          >
            {score}/100 · {scoreLabel}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
          <div
            className="p-3 rounded-lg bg-muted/30 border border-border/50"
            data-testid="metric-geo-precision"
          >
            <div className="flex items-center gap-1.5 mb-1">
              <MapPin className="h-3 w-3 text-[#2BB5B2]" />
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Geo Precision
              </p>
            </div>
            <p className={`text-sm font-bold ${geoPrecision.tone}`}>
              {geoPrecision.label}
            </p>
            <p className="text-xs text-muted-foreground">{geoPrecision.sub}</p>
          </div>

          <div
            className="p-3 rounded-lg bg-muted/30 border border-border/50"
            data-testid="metric-source-count"
          >
            <div className="flex items-center gap-1.5 mb-1">
              <Database className="h-3 w-3 text-[#C8A661]" />
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Live Sources
              </p>
            </div>
            <p className="text-sm font-bold">{sources.length} triangulated</p>
            <p className="text-xs text-muted-foreground">
              Federal + Google data
            </p>
          </div>

          <div
            className="p-3 rounded-lg bg-muted/30 border border-border/50"
            data-testid="metric-fallbacks"
          >
            <div className="flex items-center gap-1.5 mb-1">
              <CheckCircle2
                className={`h-3 w-3 ${quality.fallbacksApplied?.length ? "text-[#C8A661]" : "text-[#22C55E]"}`}
              />
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Coverage
              </p>
            </div>
            <p className="text-sm font-bold">
              {quality.fallbacksApplied?.length
                ? `${quality.fallbacksApplied.length} estimated`
                : "Full coverage"}
            </p>
            <p className="text-xs text-muted-foreground">
              {quality.fallbacksApplied?.length
                ? "Some signals modeled"
                : "All signals real-data"}
            </p>
          </div>
        </div>

        <button
          onClick={() => setExpanded(!expanded)}
          className="w-full text-left text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1.5 hover-elevate rounded-md px-2 py-1.5"
          data-testid="button-toggle-sources"
        >
          <ChevronRight
            className={`h-3 w-3 transition-transform ${expanded ? "rotate-90" : ""}`}
          />
          {expanded ? "Hide" : "Show"} all data sources ({sources.length})
        </button>

        {expanded && (
          <div className="mt-2 space-y-1.5" data-testid="list-data-sources">
            {sources.map((src) => {
              const meta = SOURCE_CATALOG[src] || {
                label: src,
                category: "location" as const,
                freshness: "Cached",
                provider: "Internal",
              };
              return (
                <div
                  key={src}
                  className="flex items-center gap-2 p-2 rounded-md bg-muted/20 border border-border/40"
                  data-testid={`source-${src}`}
                >
                  <Badge
                    className={`no-default-hover-elevate no-default-active-elevate text-[9px] capitalize ${CATEGORY_COLORS[meta.category]}`}
                  >
                    {meta.category}
                  </Badge>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{meta.label}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {meta.provider} · {meta.freshness}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
