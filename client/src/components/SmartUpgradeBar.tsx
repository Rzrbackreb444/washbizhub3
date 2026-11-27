import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, ArrowRight, TrendingUp } from "lucide-react";
import { useSafeConversion } from "@/contexts/ConversionContext";
import { useSubscription } from "@/hooks/useSubscription";
import { useNextCTA } from "@/hooks/useNextCTA";
import { trackEvent } from "@/lib/analytics";

const EXCLUDED_PATHS = [
  "/widget/cleanbi",
  "/login",
  "/sign-in",
  "/sign-up",
  "/register",
  "/pricing",
  "/checkout",
  "/admin",
  // Acquisition Memo landing has its own dedicated sticky buy bar — suppress
  // the global upgrade bar here to avoid two stacked CTAs competing for the
  // same visual real estate (z-index collision + double-CTA pressure).
  "/acquisition-memo",
];

const GENERIC_MESSAGES = [
  {
    headline: "One membership. Every tool. Zero limits.",
    sub: "The complete platform for serious laundromat professionals",
  },
  {
    headline: "Save & export your results as PDFs",
    sub: "Professional reports for lenders, partners & deal files",
  },
  {
    headline: "Access all 80+ professional calculators",
    sub: "ROI, break-even, valuation, what-if scenarios — all included",
  },
];

const PAGE_MESSAGES: { paths: string[]; messages: { headline: string; sub: string }[] }[] = [
  {
    paths: ["/cleanbi-explorer", "/cleanbi-map"],
    messages: [
      { headline: "Unlock all 17 CLEANBI scoring factors", sub: "Competitor maps, demographics, revenue projections — the full picture" },
      { headline: "Unlimited CLEANBI analyses", sub: "Score every address, compare locations, export professional reports" },
    ],
  },
  {
    paths: ["/analyze-listing"],
    messages: [
      { headline: "Upgrade for unlimited deal analysis", sub: "Score every broker flyer, listing URL, or manual entry — no monthly caps" },
      { headline: "Export analysis reports as PDFs", sub: "Professional deal packages for lenders, partners & your files" },
    ],
  },
  {
    paths: ["/service-guy-ai", "/service-guy-landing"],
    messages: [
      { headline: "Unlock full Service Guy AI diagnostics", sub: "Repair history, predictive maintenance, and photo-based diagnosis" },
      { headline: "Unlimited error code lookups", sub: "81 models across 15 brands — no monthly limits" },
    ],
  },
  {
    paths: ["/laundromat-listings", "/listing/"],
    messages: [
      { headline: "Save, compare & score any listing", sub: "Build your deal pipeline with CLEANBI grades and AI analysis" },
      { headline: "Get AI Council opinions on listings", sub: "7 virtual industry experts weigh in on every deal" },
    ],
  },
  {
    paths: ["/saved-listings", "/compare-listings"],
    messages: [
      { headline: "Unlimited saves & side-by-side comparisons", sub: "Build a full deal pipeline with pro-level analysis tools" },
    ],
  },
  {
    paths: ["/my-laundromat"],
    messages: [
      { headline: "Track your laundromat's live valuation", sub: "Financial dashboards, equipment portfolio, competitor monitoring" },
    ],
  },
  {
    paths: ["/doctrine"],
    messages: [
      { headline: "Unlock all 12 chapters of The Doctrine", sub: "The complete playbook for buying, operating & scaling laundromats" },
    ],
  },
  {
    paths: ["/machine-scanner"],
    messages: [
      { headline: "Unlock Equipment Vault — appraise any machine instantly", sub: "Verified dealer pricing, condition-adjusted valuations, negotiation guides & insurance values" },
      { headline: "25 scans/month with Pro — unlimited with Enterprise", sub: "Identify machines, add to your fleet, and get replacement quotes in seconds" },
    ],
  },
];

export function SmartUpgradeBar() {
  const conversion = useSafeConversion();
  const { tier } = useSubscription();
  const [location] = useLocation();
  const [msgIndex, setMsgIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  // 2026-05: the bottom-bar CTA is now driven by the funnel state machine.
  // Hardcoded "$124/mo" / "$149/mo" labels removed — getNextCTA picks the
  // right next ask (memo $129, SBA $179, Pro $149/mo, Academy $499).
  const { cta: nextCta } = useNextCTA();

  const isPaid = tier && tier !== "free";
  const isExcluded = EXCLUDED_PATHS.some(p => location.startsWith(p));

  const activeMessages = (() => {
    const match = PAGE_MESSAGES.find(entry =>
      entry.paths.some(p => location === p || location.startsWith(p + "/") || location.startsWith(p))
    );
    return match ? match.messages : GENERIC_MESSAGES;
  })();

  useEffect(() => {
    if (isPaid || isExcluded) return;
    setMsgIndex(0);
    const timer = setInterval(() => {
      setMsgIndex(i => (i + 1) % activeMessages.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [isPaid, isExcluded, location, activeMessages.length]);

  useEffect(() => {
    if (!conversion || isPaid || isExcluded) return;
    if (conversion.upgradeBarVisible) {
      const t = setTimeout(() => setVisible(true), 1200);
      return () => clearTimeout(t);
    }
  }, [conversion?.upgradeBarVisible, isPaid, isExcluded]);

  // Hide if no funnel ask applies (top-of-funnel users, mid-stage Pros).
  if (!visible || isPaid || isExcluded || !conversion || !nextCta) return null;

  const msg = activeMessages[msgIndex % activeMessages.length];

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-[9998] border-t border-[#C8A661]/30 bg-[#09152B] shadow-[0_-4px_24px_rgba(0,0,0,0.5)]"
      data-testid="smart-upgrade-bar"
      style={{ transform: "translateZ(0)" }}
    >
      <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="shrink-0 p-2 rounded-lg bg-[#C8A661]/10">
            <TrendingUp className="h-4 w-4 text-[#C8A661]" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white leading-tight">{msg.headline}</p>
            <p className="text-xs text-white/60 leading-tight hidden sm:block">{msg.sub}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {nextCta.stage === "decision" && (
            <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30 text-xs hidden md:flex">
              Next step
            </Badge>
          )}
          <Link
            href={nextCta.href}
            onClick={() => trackEvent("smart_upgrade_bar_click", nextCta.id, nextCta.stage)}
          >
            <Button
              size="sm"
              className="btn-premium-gold text-white font-semibold group"
              data-testid="button-smart-upgrade-bar-cta"
            >
              {nextCta.cta}
              <ArrowRight className="h-3.5 w-3.5 ml-1.5 transition-transform group-hover:translate-x-0.5" />
            </Button>
          </Link>
          <Button
            size="icon" aria-label="Dismiss upgrade bar"
            variant="ghost"
            onClick={() => {
              setVisible(false);
              conversion.setUpgradeBarVisible(false);
            }}
            className="text-white/40 hover:text-white/80 shrink-0"
            data-testid="button-smart-upgrade-bar-dismiss"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
