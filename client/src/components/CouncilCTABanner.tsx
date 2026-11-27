import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { BarChart3, DollarSign, Building2, AlertTriangle, Target, Crown, ArrowRight, Sparkles } from "lucide-react";

const COVERAGE = [
  { name: "Market & location", title: "Market & location", icon: BarChart3 },
  { name: "Financial & valuation", title: "Financial & valuation", icon: DollarSign },
  { name: "Operations & equipment", title: "Operations & equipment", icon: Building2 },
  { name: "Risk & lease", title: "Risk & lease", icon: AlertTriangle },
  { name: "Strategy & next steps", title: "Strategy & next steps", icon: Target },
  { name: "Single authoritative verdict", title: "Single authoritative verdict", icon: Crown, featured: true },
];

const WHAT_RUNS = [
  "CLEANBI location score",
  "Competition mapping",
  "Demographics analysis",
  "Valuation & NOI modeling",
  "Monte Carlo simulation",
  "Dynamic pricing analysis",
  "Equipment age risk",
  "SBA loan readiness",
];

interface CouncilCTABannerProps {
  variant?: "compact" | "full";
  context?: string;
}

export function CouncilCTABanner({ variant = "compact", context }: CouncilCTABannerProps) {
  if (variant === "compact") {
    return (
      <div
        className="rounded-xl p-5 sm:p-6"
        style={{ background: "linear-gradient(135deg, #0A1628 0%, #0d1b30 100%)", border: "1px solid rgba(200,166,97,0.35)" }}
        data-testid="council-cta-banner"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          {/* Left: copy */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
              <Sparkles className="w-4 h-4 shrink-0" style={{ color: "#C8A661" }} />
              <span className="text-xs font-bold tracking-widest uppercase" style={{ color: "#C8A661" }}>The WashBizHub Consultation</span>
            </div>
            <p className="text-white font-bold text-base leading-snug mb-1">
              Get one authoritative verdict on this deal
            </p>
            <p className="text-xs leading-relaxed" style={{ color: "rgba(255,255,255,0.7)" }}>
              {context || "Competition, demographics, valuation, Monte Carlo, dynamic pricing & equipment risk — all run automatically into a single BUY / HOLD / AVOID verdict."}
            </p>
            {/* What runs */}
            <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2.5">
              {WHAT_RUNS.slice(0, 6).map((item) => (
                <span key={item} className="text-xs" style={{ color: "rgba(255,255,255,0.55)" }}>
                  · {item}
                </span>
              ))}
            </div>
          </div>

          {/* Right: CTA */}
          <div className="flex flex-col gap-2 shrink-0 w-full sm:w-auto">
            <Link href="/washbizhub-consulting">
              <Button
                className="w-full sm:w-auto font-bold whitespace-nowrap"
                style={{ background: "#C8A661", color: "#09152B" }}
                data-testid="button-council-cta"
              >
                Get the Consultation — $399 <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Button>
            </Link>
            {/* Coverage icons */}
            <div className="flex items-center gap-1.5">
              <div className="flex -space-x-1.5">
                {COVERAGE.map(({ name, icon: Icon, featured }) => (
                  <div
                    key={name}
                    className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                    style={{ background: featured ? "#C8A661" : "rgba(200,166,97,0.2)", border: "1.5px solid rgba(9,21,43,0.8)" }}
                    title={name}
                  >
                    <Icon className="w-3 h-3" style={{ color: featured ? "#09152B" : "#C8A661" }} />
                  </div>
                ))}
              </div>
              <span className="text-xs" style={{ color: "rgba(255,255,255,0.55)" }}>One verdict, every angle</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Full variant (for homepage section)
  return (
    <div
      className="rounded-xl p-8 sm:p-10"
      style={{ 
        background: "linear-gradient(135deg, rgba(9, 21, 43, 0.98) 0%, rgba(200, 166, 97, 0.1) 100%)", 
        border: "1px solid rgba(200, 166, 97, 0.25)" 
      }}
      data-testid="council-cta-banner-full"
    >
      <div className="flex flex-col lg:flex-row items-center gap-10">
        <div className="flex-1 text-center lg:text-left">
          <div className="flex items-center justify-center lg:justify-start gap-2 mb-3">
            <Sparkles className="w-5 h-5" style={{ color: "#C8A661" }} />
            <span className="text-xs font-bold tracking-[0.2em] uppercase" style={{ color: "#C8A661" }}>Professional Deal Review</span>
          </div>
          <h3 className="text-2xl sm:text-3xl font-black text-white mb-4 leading-tight">
            The WashBizHub Consultation: One Authoritative Verdict.
          </h3>
          <p className="text-white/60 text-base leading-relaxed mb-6 max-w-2xl">
            {context || "Don't settle for a snapshot. The WashBizHub Consultation runs competition mapping, demographic scoring, valuation modeling, Monte Carlo simulation, and equipment risk assessment, then delivers a single professional BUY / HOLD / AVOID verdict on your deal."}
          </p>
          <div className="grid grid-cols-2 gap-y-3 gap-x-6">
            {WHAT_RUNS.map((item) => (
              <div key={item} className="flex items-center gap-2 text-sm text-white/40">
                <div className="w-1 h-1 rounded-full bg-[#C8A661]" />
                {item}
              </div>
            ))}
          </div>
        </div>

        <div className="shrink-0 w-full lg:w-auto flex flex-col items-center gap-6">
          <div className="flex -space-x-3">
            {COVERAGE.map(({ name, icon: Icon, featured }) => (
              <div
                key={name}
                className="w-14 h-14 rounded-full flex items-center justify-center shrink-0 shadow-xl"
                style={{ 
                  background: featured ? "#C8A661" : "#16213e", 
                  border: "2px solid #09152B" 
                }}
                title={name}
              >
                <Icon className="w-6 h-6" style={{ color: featured ? "#09152B" : "#C8A661" }} />
              </div>
            ))}
          </div>
          <div className="text-center">
            <Link href="/washbizhub-consulting">
              <Button
                className="h-14 px-10 font-black text-lg rounded-full shadow-2xl shadow-[#C8A661]/20 hover-elevate active-elevate-2"
                style={{ background: "#C8A661", color: "#09152B" }}
                data-testid="button-council-cta-full"
              >
                Start The WashBizHub Consultation <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <p className="text-xs text-white/30 uppercase tracking-widest mt-4">$149 — included with WashBizHub Pro</p>
          </div>
        </div>
      </div>
    </div>
  );
}
