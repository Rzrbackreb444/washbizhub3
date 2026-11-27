import { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  MapPin, ShieldCheck, Lock, SignalHigh, Wifi, BatteryFull,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import heroImage from "@assets/big_dexter_laundromat_1765733391377.jpg";

const navy = "#1D3461";
const gold = "#C8A661";
const teal = "#2BB5B2";

const SCORE_FACTORS = [
  { label: "Renter Density",   value: 94, icon: "people", locked: false },
  { label: "Low Competition",  value: 88, icon: "shield", locked: false },
  { label: "Median Income",    value: 91, icon: "dollar", locked: true },
  { label: "Foot Traffic",     value: 86, icon: "trend",  locked: true },
  { label: "Growth Potential", value: 90, icon: "chart",  locked: true },
  { label: "Daytime Workers",  value: 87, icon: "users",  locked: true },
  { label: "Trade Area Pop",   value: 92, icon: "users",  locked: true },
  { label: "BLS Wage Index",   value: 84, icon: "chart",  locked: true },
  { label: "Lease Estimate",   value: 79, icon: "dollar", locked: true },
  { label: "Sunshine Hours",   value: 88, icon: "chart",  locked: true },
  { label: "Bike Score",       value: 82, icon: "trend",  locked: true },
  { label: "Top 5 Competitors", value: 90, icon: "shield", locked: true },
  { label: "Anchor Tenants",   value: 85, icon: "shield", locked: true },
  { label: "Roof Area (sqft)", value: 81, icon: "chart",  locked: true },
  { label: "Median Age",       value: 86, icon: "users",  locked: true },
];
const LOCKED_FACTOR_COUNT = SCORE_FACTORS.filter(f => f.locked).length;

/**
 * Canonical CLEANBI hero result UI. ONE source of truth, two presentations:
 *  - default (native card): used on the platform homepage — clean, professional,
 *    shows the live result on whatever device the visitor is already on.
 *  - framed (phone bezel): used on the social-share page — the device frame reads
 *    as authentic in a feed. The screen renders the LIVE result, not a screenshot.
 */
export function HeroCleanbiPhone({ framed = false }: { framed?: boolean }) {
  const { isAuthenticated } = useAuth();
  const [animScore, setAnimScore] = useState(0);
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 300);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const target = 92;
    const duration = 1400;
    const start = performance.now();
    function tick(now: number) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimScore(Math.round(target * eased));
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }, [visible]);

  const circumference = 2 * Math.PI * 42;
  const strokeDashoffset = circumference - (circumference * animScore) / 100;
  const gradeColor = "#22C55E";

  const bgLayer = (
    <div className="absolute inset-0">
      <img src={heroImage} alt="Modern laundromat interior" className="w-full h-full object-cover" loading="eager" />
      <div className="absolute inset-0" style={{ background: "linear-gradient(135deg, rgba(9,21,43,0.94) 0%, rgba(9,21,43,0.90) 50%, rgba(9,21,43,0.82) 100%)" }} />
      <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: `radial-gradient(circle at 30% 40%, ${gradeColor} 0%, transparent 50%)` }} />
    </div>
  );

  const content = (
    <>
      <div className="flex items-center gap-2 mb-4">
        <div className="relative">
          <div className="w-2 h-2 rounded-full" style={{ background: teal }} />
          <div className="absolute inset-0 w-2 h-2 rounded-full animate-ping opacity-40" style={{ background: teal }} />
        </div>
        <span className="text-xs font-bold text-white/45 uppercase tracking-[0.15em]">Live CLEANBI Report</span>
      </div>

      <div className="flex items-center gap-2.5 mb-5 px-3 py-2.5 rounded-lg" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.05)" }}>
        <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: `${teal}80` }} />
        <span className="text-xs sm:text-sm text-white/65 leading-snug break-words">4521 W Irving Park Rd, Chicago, IL</span>
      </div>

      <div className="flex items-center gap-6 mb-5">
        <div className="relative shrink-0">
          <svg width="100" height="100" viewBox="0 0 100 100" className="transform -rotate-90" style={{ filter: `drop-shadow(0 0 8px ${gradeColor}25)` }}>
            <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="5" />
            <circle
              cx="50" cy="50" r="42" fill="none"
              stroke={gradeColor}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              style={{ transition: "stroke-dashoffset 0.1s linear" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-black text-white tabular-nums">{animScore}</span>
            <span className="text-[8px] text-white/35 uppercase tracking-[0.15em]">of 100</span>
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-4xl font-black leading-none" style={{ color: gradeColor, fontFamily: "Bebas Neue, sans-serif", letterSpacing: 2, textShadow: `0 0 20px ${gradeColor}30` }}>A</span>
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: `${gradeColor}bb` }}>Excellent</span>
          </div>
          <p className="text-xs text-white/40 leading-relaxed">High renter density, low competition, strong foot traffic corridor</p>
        </div>
      </div>

      <div className="space-y-2.5 relative">
        {/* Show top unlocked factors clearly. For anon users, lock the rest with a glassy overlay. */}
        {SCORE_FACTORS.slice(0, isAuthenticated ? SCORE_FACTORS.length : 5).map((f, i) => {
          const barColor = f.value >= 90 ? "#22C55E" : f.value >= 80 ? "#A3E635" : "#FBBF24";
          const isLocked = !isAuthenticated && f.locked;
          return (
            <div key={f.label} className={`flex items-center gap-3 ${isLocked ? "opacity-50" : ""}`}>
              <span className="text-[11px] sm:text-xs text-white/45 w-28 shrink-0 leading-tight">{f.label}</span>
              <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.06)" }}>
                <div
                  className="h-full rounded-full"
                  style={{
                    width: visible ? `${f.value}%` : "0%",
                    background: isLocked
                      ? "linear-gradient(90deg, rgba(255,255,255,0.15), rgba(255,255,255,0.25))"
                      : `linear-gradient(90deg, ${barColor}bb, ${barColor})`,
                    boxShadow: visible && !isLocked ? `0 0 6px ${barColor}30` : "none",
                    transition: `width 1s ease-out ${0.5 + i * 0.15}s`,
                    filter: isLocked ? "blur(3px)" : "none",
                  }}
                />
              </div>
              <span
                className="text-xs font-bold text-white/65 w-8 text-right tabular-nums"
                style={{ filter: isLocked ? "blur(4px)" : "none" }}
              >
                {isLocked ? "??" : visible ? f.value : 0}
              </span>
            </div>
          );
        })}

        {/* Interrupt overlay — anon-only. Sits over the locked rows so users physically see what they're missing. */}
        {!isAuthenticated && (
          <div
            className="absolute left-0 right-0 flex items-center justify-center pointer-events-none"
            style={{ top: "32%", bottom: 0 }}
          >
            <div
              className="flex items-center gap-2 px-3 py-1.5 rounded-full"
              style={{
                background: "rgba(9,21,43,0.85)",
                border: `1px solid ${gold}55`,
                boxShadow: `0 0 18px rgba(200,166,97,0.25)`,
                backdropFilter: "blur(2px)",
              }}
            >
              <Lock className="w-3 h-3" style={{ color: gold }} />
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: gold }}>
                {LOCKED_FACTOR_COUNT} More Data Points Locked
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 pt-4" style={{ borderTop: `1px solid ${gradeColor}12` }}>
        {isAuthenticated ? (
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5" style={{ color: teal }} />
              <span className="text-xs text-white/30">17-factor analysis complete</span>
            </div>
            <Link href="/cleanbi-explorer" className="text-xs font-bold" style={{ color: teal }} data-testid="link-full-report">
              Full report available →
            </Link>
          </div>
        ) : (
          <Link href="/pricing" data-testid="button-unlock-hidden-factors">
            <Button
              className="w-full h-11 font-bold text-sm rounded-lg border-0"
              style={{ background: gold, color: navy, boxShadow: `0 0 18px rgba(200,166,97,0.35)` }}
            >
              <Lock className="w-3.5 h-3.5 mr-2" /> Unlock {LOCKED_FACTOR_COUNT} Hidden Factors — Get Pro
            </Button>
          </Link>
        )}
      </div>
    </>
  );

  // Social-share presentation — realistic phone bezel around the live screen.
  if (framed) {
    return (
      <div
        ref={ref}
        className="relative mx-auto w-full"
        style={{
          maxWidth: 348,
          opacity: visible ? 1 : 0,
          transform: visible ? "translateY(0)" : "translateY(16px)",
          transition: "opacity 0.7s ease-out, transform 0.7s ease-out",
        }}
        data-testid="hero-score-card"
      >
        <div
          className="relative rounded-[2.75rem] p-2.5"
          style={{
            background: "linear-gradient(155deg, #2a2a30 0%, #0e0e11 55%, #0a0a0c 100%)",
            boxShadow: "0 35px 70px -25px rgba(0,0,0,0.75), inset 0 0 0 1px rgba(255,255,255,0.07)",
          }}
        >
          <div className="absolute -left-[2px] top-24 w-[2px] h-8 rounded-l-sm" style={{ background: "#2c2c31" }} />
          <div className="absolute -left-[2px] top-36 w-[2px] h-14 rounded-l-sm" style={{ background: "#2c2c31" }} />
          <div className="absolute -right-[2px] top-32 w-[2px] h-20 rounded-r-sm" style={{ background: "#2c2c31" }} />

          <div className="relative rounded-[2.15rem] overflow-hidden" style={{ background: navy }}>
            {bgLayer}

            {/* dynamic island */}
            <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-30 h-[26px] w-20 rounded-full bg-black" style={{ boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.06)" }} />

            {/* status bar */}
            <div className="relative z-20 flex items-center justify-between px-6 pt-3 pb-1">
              <span className="text-[11px] font-bold text-white tabular-nums">9:41</span>
              <div className="flex items-center gap-1.5 text-white/90">
                <SignalHigh className="w-3.5 h-3.5" />
                <Wifi className="w-3.5 h-3.5" />
                <BatteryFull className="w-4 h-4" />
              </div>
            </div>

            <div className="relative z-10 p-5 pt-1">{content}</div>
          </div>
        </div>
      </div>
    );
  }

  // Default platform presentation — clean native result card.
  return (
    <div
      ref={ref}
      className="relative"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(16px)",
        transition: "opacity 0.7s ease-out, transform 0.7s ease-out",
      }}
      data-testid="hero-score-card"
    >
      <div
        className="rounded-xl overflow-hidden relative"
        style={{ border: "1px solid rgba(255,255,255,0.08)", boxShadow: "0 8px 40px rgba(0,0,0,0.4)" }}
      >
        {bgLayer}
        <div className="relative z-10 p-5 lg:p-6">{content}</div>
      </div>
    </div>
  );
}
