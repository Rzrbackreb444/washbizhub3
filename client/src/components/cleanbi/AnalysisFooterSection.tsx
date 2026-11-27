/**
 * AnalysisFooterSection — data sources badge strip, methodology strip,
 * "Explore More Locations" hot-markets grid, Deal Simulator handoff card,
 * and AAdvantage equipment CTA card.
 */
import { motion } from "framer-motion";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Database,
  ShieldCheck,
  Footprints,
  Train,
  Activity,
  Globe,
  BarChart3,
  ChevronRight,
} from "lucide-react";
import { CLEANMethodologyStrip } from "@/components/cleanbi/CLEANMethodologyStrip";
import { HOT_MARKETS } from "@/features/cleanbi/utils/insights";
import type { AnalysisResult, DataQuality, PropertyData } from "@/features/cleanbi/types";

interface AnalysisFooterSectionProps {
  analysisResult: AnalysisResult;
  dataSources: string[];
  dataQuality: DataQuality | null;
  propertyData: PropertyData | null;
  setAddress: (v: string) => void;
  analyzeLocation: (addr?: string) => void;
  onListingReset: () => void;
}

export function AnalysisFooterSection({
  analysisResult,
  dataSources,
  dataQuality,
  propertyData,
  setAddress,
  analyzeLocation,
  onListingReset,
}: AnalysisFooterSectionProps) {
  return (
    <>
      {/* Data Sources badge strip */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.28 }}
        data-testid="section-data-sources"
      >
        <div className="flex flex-wrap items-center justify-center gap-2 py-3">
          <span className="text-xs text-muted-foreground/60 uppercase tracking-wider font-medium mr-1">
            Data Sources
          </span>
          <Badge className="no-default-hover-elevate no-default-active-elevate bg-[#09152B]/80 text-white/70 border border-white/[0.08] text-xs gap-1">
            <Database className="h-2.5 w-2.5 text-[#C8A661]" />
            Google Maps
          </Badge>
          <Badge className="no-default-hover-elevate no-default-active-elevate bg-[#09152B]/80 text-white/70 border border-white/[0.08] text-xs gap-1">
            <ShieldCheck className="h-2.5 w-2.5 text-[#22C55E]" />
            US Census Bureau
          </Badge>
          {analysisResult.walkScore != null && analysisResult.walkScore > 0 && (
            <Badge className="no-default-hover-elevate no-default-active-elevate bg-[#09152B]/80 text-white/70 border border-white/[0.08] text-xs gap-1">
              <Footprints className="h-2.5 w-2.5 text-blue-400" />
              Walk Score
            </Badge>
          )}
          {analysisResult.transitScore != null && (
            <Badge className="no-default-hover-elevate no-default-active-elevate bg-[#09152B]/80 text-white/70 border border-white/[0.08] text-xs gap-1">
              <Train className="h-2.5 w-2.5 text-blue-400" />
              Transit Score
            </Badge>
          )}
          {analysisResult.bikeScore != null && (
            <Badge className="no-default-hover-elevate no-default-active-elevate bg-[#09152B]/80 text-white/70 border border-white/[0.08] text-xs gap-1">
              <Activity className="h-2.5 w-2.5 text-green-400" />
              Bike Score
            </Badge>
          )}
          {(propertyData ||
            dataQuality?.sourcesUsed?.some((s) =>
              s.toLowerCase().includes("attom"),
            )) && (
            <Badge className="no-default-hover-elevate no-default-active-elevate bg-[#09152B]/80 text-white/70 border border-white/[0.08] text-xs gap-1">
              <Database className="h-2.5 w-2.5 text-[#C8A661]" />
              Census Property Intelligence
            </Badge>
          )}
          <Badge className="no-default-hover-elevate no-default-active-elevate bg-[#09152B]/80 text-white/70 border border-white/[0.08] text-xs gap-1">
            <Activity className="h-2.5 w-2.5 text-purple-400" />
            CLEANBI 17-Factor
          </Badge>
        </div>
      </motion.div>

      {/* Methodology strip + attribution */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        <CLEANMethodologyStrip variant="full" />
        <div className="text-center mt-3">
          <p className="text-xs text-muted-foreground/40">
            Powered by CLEANBI™ 17-Factor Analysis | Kremers Doctrine
          </p>
        </div>
      </motion.div>

      {/* Also Analyze Nearby / Explore More Locations */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        data-testid="section-also-analyze"
      >
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2.5 text-base">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#C8A661]/10">
                <Globe className="h-4 w-4 text-[#C8A661]" />
              </div>
              Explore More Locations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {HOT_MARKETS.filter(
                (m) =>
                  !analysisResult.address?.includes(m.city.split(",")[0]),
              )
                .slice(0, 4)
                .map((market) => (
                  <button
                    key={market.city}
                    onClick={() => {
                      setAddress(market.address);
                      onListingReset();
                      analyzeLocation(market.address);
                    }}
                    className="flex flex-col items-start gap-1.5 p-3 rounded-lg border border-border bg-card hover-elevate text-left"
                    data-testid={`button-also-${market.city.toLowerCase().replace(/[^a-z]/g, "-")}`}
                  >
                    <div className="flex items-center gap-1.5 w-full">
                      <Globe className="h-3 w-3 text-[#C8A661] shrink-0" />
                      <span className="text-xs font-semibold text-foreground truncate">
                        {market.city}
                      </span>
                    </div>
                    <Badge className="no-default-hover-elevate no-default-active-elevate text-[9px] border-0 bg-[#C8A661]/10 text-[#C8A661]">
                      {market.tag}
                    </Badge>
                  </button>
                ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Deal Simulator handoff */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.28 }}
      >
        <Card
          className="border-0 overflow-hidden shadow-xl"
          style={{
            background:
              "linear-gradient(135deg, #0a1f3a 0%, #122c52 50%, #1a3a6e 100%)",
          }}
          data-testid="card-simulator-handoff"
        >
          <CardContent className="p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-white/10 shrink-0 border border-white/15">
                  <BarChart3 className="h-5 w-5 text-white" />
                </div>
                <div>
                  <div className="text-xs font-bold tracking-widest uppercase text-white/70 mb-1.5">
                    Next: Stress-test the deal
                  </div>
                  <h3 className="font-bold text-white text-lg mb-1.5 leading-snug">
                    Run a 52-week simulation on this address
                  </h3>
                  <p className="text-white/65 text-sm leading-relaxed max-w-md">
                    CLEANBI {analysisResult.cleanbiScore} says the location works.
                    The Deal Simulator tells you whether the asking price, rent,
                    and debt will pencil — and what an SBA, Conventional, or USDA
                    lender will say.
                  </p>
                </div>
              </div>
              <Link
                href={`/simulator?address=${encodeURIComponent(analysisResult.address)}&cleanbi=${analysisResult.cleanbiScore}`}
                data-testid="link-simulator-handoff"
              >
                <Button className="font-bold shrink-0 shadow-lg bg-white text-[#09152B] hover-elevate">
                  Run the Simulator <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* AAdvantage equipment CTA */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.32 }}
      >
        <Card
          className="border-0 overflow-hidden shadow-xl"
          style={{
            background:
              "linear-gradient(135deg, #09152B 0%, #0f1d35 50%, #162544 100%)",
          }}
          data-testid="card-next-steps"
        >
          <CardContent className="p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-[#C8A661]/15 shrink-0 border border-[#C8A661]/20">
                  <ChevronRight className="h-5 w-5 text-[#C8A661]" />
                </div>
                <div>
                  <div className="text-xs font-bold tracking-widest uppercase text-[#C8A661] mb-1.5">
                    Recommended Next Step
                  </div>
                  <h3 className="font-bold text-white text-lg mb-1.5 leading-snug">
                    Get your equipment quote
                  </h3>
                  <p className="text-white/55 text-sm leading-relaxed max-w-md">
                    AAdvantage Laundry Systems — industry-preferred supplier for
                    new &amp; used commercial equipment.
                  </p>
                </div>
              </div>
              <a
                href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry"
                target="_blank"
                rel="noopener noreferrer"
                data-testid="link-aadvantage-cta"
              >
                <Button
                  className="font-bold shrink-0 shadow-lg"
                  style={{ backgroundColor: "#C8A661", color: "#09152B" }}
                >
                  Get Equipment Quote <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </a>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </>
  );
}
