/**
 * StickyCtaBar — fixed bottom "Step 2: Pressure-test this deal" bar.
 * Appears once an analysis result is present, dismissible per session.
 * Hides when the buy-email-capture modal is open.
 */
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight, X } from "lucide-react";
import type { AnalysisResult } from "@/features/cleanbi/types";

interface StickyCtaBarProps {
  analysisResult: AnalysisResult | null;
  stickyCtaDismissed: boolean;
  setStickyCtaDismissed: (v: boolean) => void;
  showBuyEmailCapture: boolean;
  handleBuyReport: () => void;
  isReportCheckingOut: boolean;
}

export function StickyCtaBar({
  analysisResult,
  stickyCtaDismissed,
  setStickyCtaDismissed,
  showBuyEmailCapture,
  handleBuyReport,
  isReportCheckingOut,
}: StickyCtaBarProps) {
  return (
    <AnimatePresence>
      {analysisResult && !stickyCtaDismissed && !showBuyEmailCapture && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="fixed bottom-0 left-0 right-0 z-50 border-t border-[#E2E8F0] bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/90 shadow-[0_-4px_16px_-4px_rgba(0,0,0,0.1)]"
          data-testid="bar-sticky-cta"
        >
          <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
            <ArrowRight className="h-4 w-4 text-[#2BB5B2] shrink-0 hidden sm:block" />
            <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center sm:gap-3">
              <span className="text-sm font-semibold text-[#1D3461] truncate">
                Step 2: Pressure-test this deal
              </span>
              <span className="hidden sm:inline text-xs text-[#1D3461]/30">·</span>
              <span className="text-xs text-[#1D3461]/55 truncate">
                Run the numbers through the Simulator before you make an offer
              </span>
            </div>
            <Button
              asChild
              className="font-bold shrink-0 shadow-sm"
              style={{ background: "#C8A661", color: "#1D3461" }}
              data-testid="button-sticky-simulator"
            >
              <Link
                href={`/simulator${analysisResult?.address ? `?address=${encodeURIComponent(analysisResult.address)}` : ""}`}
              >
                Open Simulator <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </Button>
            <button
              type="button"
              onClick={handleBuyReport}
              disabled={isReportCheckingOut}
              className="hidden md:inline text-xs text-[#1D3461]/50 hover:text-[#1D3461] underline underline-offset-2 shrink-0"
              data-testid="button-sticky-buy"
            >
              or full intel — $79
            </button>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setStickyCtaDismissed(true)}
              className="text-[#1D3461]/45 hover:text-[#1D3461] shrink-0"
              aria-label="Dismiss"
              data-testid="button-sticky-dismiss"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
