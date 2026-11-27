/**
 * PersistentUpgradeBar — fixed bottom "Grade X report ready" bar shown to
 * users who have a result but haven't purchased the full report.
 */
import { Button } from "@/components/ui/button";
import { Lock } from "lucide-react";
import type { AnalysisResult, Competitor } from "@/features/cleanbi/types";

interface PersistentUpgradeBarProps {
  analysisResult: AnalysisResult | null;
  hasAnalysisAccess: boolean;
  isCheckingAccess: boolean;
  gradeColor: string;
  competitors: Competitor[];
  handleBuyReport: () => void;
  isReportCheckingOut: boolean;
}

export function PersistentUpgradeBar({
  analysisResult,
  hasAnalysisAccess,
  isCheckingAccess,
  gradeColor,
  competitors,
  handleBuyReport,
  isReportCheckingOut,
}: PersistentUpgradeBarProps) {
  if (!analysisResult || hasAnalysisAccess || isCheckingAccess) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 border-t shadow-2xl no-print"
      style={{ background: "white", borderTopColor: "#E2E8F0" }}
      data-testid="bar-persistent-upgrade"
    >
      <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-white font-black text-sm shrink-0"
            style={{ backgroundColor: gradeColor }}
          >
            {analysisResult.grade === "Needs Work" ? "NW" : analysisResult.grade}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#1D3461] truncate">
              Grade{" "}
              {analysisResult.grade === "Needs Work" ? "NW" : analysisResult.grade}{" "}
              report ready — {competitors.length} competitors, revenue projections &amp; more
            </p>
            <p className="text-xs text-[#1D3461]/50">
              Full 17-factor intelligence report with interactive maps and AI insights
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Button
            className="font-bold shadow-lg"
            style={{ backgroundColor: "#C8A661", color: "#1D3461" }}
            onClick={handleBuyReport}
            disabled={isReportCheckingOut}
            data-testid="button-persistent-buy"
          >
            <Lock className="h-3.5 w-3.5 mr-1.5" />{" "}
            {isReportCheckingOut ? "Redirecting..." : "Unlock Full Report"}
          </Button>
          <a href="/pricing">
            <Button
              variant="outline"
              className="font-semibold border-[#2BB5B2]/40 text-[#2BB5B2]"
              data-testid="button-persistent-upgrade"
            >
              Go Pro
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}
