import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  MapPin,
  TrendingUp,
  Users,
  Building2,
  Target,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  FileText,
  DollarSign,
} from "lucide-react";

interface CleanbiSampleReportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCtaClick?: () => void;
}

const SAMPLE_ADDRESS = "4521 Kingwood Dr, Houston, TX 77345";

const CATEGORY_BREAKDOWN = [
  { name: "Foot Traffic", score: 21, max: 25, color: "#22C55E" },
  { name: "Competition", score: 18, max: 25, color: "#22C55E" },
  { name: "Reviews", score: 16, max: 20, color: "#22C55E" },
  { name: "Location", score: 12, max: 15, color: "#C8A661" },
  { name: "Visibility", score: 11, max: 15, color: "#C8A661" },
];

const COMPETITORS = [
  { name: "Sudsy Coin Laundry", rating: 4.2, reviews: 187, distance: "0.4 mi" },
  { name: "Wash & Fold Express", rating: 3.8, reviews: 92, distance: "0.7 mi" },
  { name: "Spin Cycle Laundromat", rating: 4.1, reviews: 245, distance: "1.2 mi" },
];

export function CleanbiSampleReportModal({ open, onOpenChange, onCtaClick }: CleanbiSampleReportModalProps) {
  const totalScore = CATEGORY_BREAKDOWN.reduce((sum, c) => sum + c.score, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-[#0A1628] border-[#C8A661]/30 text-white p-0">
        <div className="sticky top-0 z-10 bg-gradient-to-b from-[#0A1628] to-[#0A1628]/95 backdrop-blur border-b border-white/10 px-6 py-4">
          <DialogHeader>
            <div className="flex items-center justify-between gap-4">
              <div>
                <Badge className="mb-1 bg-[#C8A661]/15 text-[#C8A661] border-[#C8A661]/30 text-xs tracking-wider uppercase">
                  <FileText className="w-3 h-3 mr-1" />
                  Sample Report Preview
                </Badge>
                <DialogTitle className="text-xl font-bold text-white">
                  This is what's in your $49 CLEANBI Report
                </DialogTitle>
                <p className="text-xs text-white/50 mt-1">Real format. Real data fields. Sample location below.</p>
              </div>
            </div>
          </DialogHeader>
        </div>

        <div className="px-6 py-5 space-y-5">
          {/* Sample location header */}
          <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-center gap-2 text-xs text-white/50 mb-1">
              <MapPin className="w-3.5 h-3.5" />
              <span>Sample location analyzed:</span>
            </div>
            <p className="text-sm font-semibold text-white">{SAMPLE_ADDRESS}</p>
          </div>

          {/* Score + grade hero */}
          <div className="rounded-lg border-2 border-[#22C55E]/30 bg-gradient-to-br from-[#22C55E]/10 to-transparent p-5">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <p className="text-xs tracking-[0.15em] uppercase text-white/50 font-semibold mb-1">CLEANBI Grade</p>
                <p className="text-5xl font-black text-[#22C55E] leading-none">B+</p>
                <p className="text-xs text-white/60 mt-2">Strong location · Low risk</p>
              </div>
              <div className="text-right">
                <p className="text-xs tracking-[0.15em] uppercase text-white/50 font-semibold mb-1">Score</p>
                <p className="text-3xl font-black text-white">{totalScore}<span className="text-white/40 text-lg">/100</span></p>
                <p className="text-xs text-white/60 mt-1">Confidence: 92%</p>
              </div>
            </div>
          </div>

          {/* 17-factor breakdown */}
          <div>
            <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <Target className="w-4 h-4 text-[#C8A661]" />
              17-Factor Score Breakdown
            </h3>
            <div className="space-y-2.5">
              {CATEGORY_BREAKDOWN.map((cat) => (
                <div key={cat.name}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-white/70">{cat.name}</span>
                    <span className="text-xs font-mono text-white/90">{cat.score}/{cat.max}</span>
                  </div>
                  <Progress
                    value={(cat.score / cat.max) * 100}
                    className="h-1.5 bg-white/10"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Demographics */}
          <div className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
            <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <Users className="w-4 h-4 text-[#C8A661]" />
              Demographics & Market Data
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-white/40">Population Density</p>
                <p className="text-sm font-bold text-white">3,842<span className="text-white/40 text-xs"> /sq mi</span></p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-white/40">Median Income</p>
                <p className="text-sm font-bold text-white">$87,400</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-white/40">Renter %</p>
                <p className="text-sm font-bold text-white">42%</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-white/40">Housing Units</p>
                <p className="text-sm font-bold text-white">12,408</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-white/40">Median Age</p>
                <p className="text-sm font-bold text-white">36.2</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-white/40">Demand Index</p>
                <p className="text-sm font-bold text-[#22C55E]">74<span className="text-white/40 text-xs">/100</span></p>
              </div>
            </div>
            <p className="text-xs text-white/40 mt-3">Source: US Census ACS 2023 (95% confidence)</p>
          </div>

          {/* Walk / Transit / Bike */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3 text-center">
              <p className="text-xs uppercase tracking-wider text-white/40 mb-1">Walk Score</p>
              <p className="text-2xl font-black text-white">68</p>
              <p className="text-xs text-white/50">Somewhat walkable</p>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3 text-center">
              <p className="text-xs uppercase tracking-wider text-white/40 mb-1">Transit</p>
              <p className="text-2xl font-black text-white">31</p>
              <p className="text-xs text-white/50">Some transit</p>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3 text-center">
              <p className="text-xs uppercase tracking-wider text-white/40 mb-1">Bike</p>
              <p className="text-2xl font-black text-white">52</p>
              <p className="text-xs text-white/50">Bikeable</p>
            </div>
          </div>

          {/* Competition */}
          <div className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
            <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#C8A661]" />
              Competitive Analysis (3 of 7 in radius)
            </h3>
            <div className="space-y-2">
              {COMPETITORS.map((c) => (
                <div key={c.name} className="flex items-center justify-between gap-3 text-xs py-1.5 border-b border-white/5 last:border-0">
                  <span className="text-white/85 font-medium">{c.name}</span>
                  <div className="flex items-center gap-3 text-white/60">
                    <span>★ {c.rating}</span>
                    <span>{c.reviews} reviews</span>
                    <span className="text-white/40">{c.distance}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Valuation */}
          <div className="rounded-lg border border-[#C8A661]/30 bg-gradient-to-br from-[#C8A661]/10 to-transparent p-4">
            <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-[#C8A661]" />
              Business Valuation Estimate
            </h3>
            <p className="text-xs text-white/60 mb-3">EBITDA multiple analysis based on Grade B+:</p>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-white/40">Multiple Range</p>
                <p className="text-sm font-bold text-white">2.8x – 3.5x EBITDA</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-white/40">Estimated Value</p>
                <p className="text-sm font-bold text-[#C8A661]">$175k – $260k</p>
              </div>
            </div>
            <p className="text-xs text-white/40">Based on $250k revenue · 25% EBITDA margin · Industry comps</p>
          </div>

          {/* Opportunities */}
          <div>
            <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#22C55E]" />
              Key Opportunities
            </h3>
            <ul className="space-y-2 text-xs text-white/75">
              <li className="flex gap-2"><span className="text-[#22C55E]">•</span><span>Strong renter demographic (42%) supports recurring weekly visits</span></li>
              <li className="flex gap-2"><span className="text-[#22C55E]">•</span><span>Median income $87k+ enables premium services & wash-dry-fold pricing</span></li>
              <li className="flex gap-2"><span className="text-[#22C55E]">•</span><span>Nearest competitor at 4.2★ — opportunity to differentiate on wait time + cleanliness</span></li>
            </ul>
          </div>

          {/* Risks */}
          <div>
            <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#F59E0B]" />
              Risk Factors
            </h3>
            <ul className="space-y-2 text-xs text-white/75">
              <li className="flex gap-2"><span className="text-[#F59E0B]">•</span><span>3 of 7 competitors within 1.5 mi — saturation risk if equipment count exceeds 28</span></li>
              <li className="flex gap-2"><span className="text-[#F59E0B]">•</span><span>Moderate transit score (31) limits walk-up traffic from non-drivers</span></li>
            </ul>
          </div>

          <div className="rounded-md border border-white/10 bg-white/[0.03] p-3 text-xs text-white/55 flex items-start gap-2">
            <Sparkles className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#C8A661]" />
            <span>
              Plus: <strong className="text-white/80">AI Executive Summary</strong>, <strong className="text-white/80">Strategic Recommendations</strong>, <strong className="text-white/80">Vision AI street-view analysis</strong>, <strong className="text-white/80">Property intelligence</strong>, and <strong className="text-white/80">Market growth signals</strong> — all in your downloadable PDF.
            </span>
          </div>
        </div>

        <div className="sticky bottom-0 z-10 bg-gradient-to-t from-[#0A1628] via-[#0A1628] to-[#0A1628]/95 backdrop-blur border-t border-white/10 px-6 py-4">
          <Button
            className="w-full font-black text-base h-12"
            style={{ background: "#C8A661", color: "#09152B" }}
            onClick={() => {
              onOpenChange(false);
              onCtaClick?.();
            }}
            data-testid="button-sample-cta"
          >
            <Lock className="w-4 h-4 mr-2" />
            Get This Report for Your Address — $49
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
          <p className="text-xs text-center text-white/40 mt-2">
            30-day money-back · Instant access · PDF included
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
