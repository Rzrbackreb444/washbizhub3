import { ArrowRight, Zap, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

interface BlogInlineCTAProps {
  /** Which injection point this is (1 = after para 3, 2 = after para 7) */
  position?: 1 | 2;
  /** Optional tracking callback for the primary CTA */
  onCtaClick?: () => void;
  /** Opens the CleanbiSampleReportModal — only used at position 2 */
  onSampleClick?: () => void;
}

const TEAL = "#2BB5B2";

export default function BlogInlineCTA({ position = 1, onCtaClick, onSampleClick }: BlogInlineCTAProps) {
  const headline =
    position === 1
      ? "Score any laundromat location — free"
      : "See if your target address grades A, B, or C";

  const subtext =
    position === 1
      ? "CLEANBI's 17-factor model grades demographics, competition, traffic, and income in 30 seconds."
      : "Operators use CLEANBI to vet acquisitions, pick expansion sites, and benchmark against competitors.";

  return (
    <div
      className="my-8 rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4"
      style={{
        background: `linear-gradient(135deg, ${TEAL}12, ${TEAL}20)`,
        border: `1px solid ${TEAL}40`,
      }}
      data-testid={`blog-inline-cta-${position}`}
    >
      {/* Icon */}
      <div
        className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: `${TEAL}25` }}
      >
        <Zap className="h-5 w-5" style={{ color: TEAL }} />
      </div>

      {/* Copy */}
      <div className="flex-1 min-w-0">
        <p className="text-white font-semibold text-sm mb-0.5 leading-snug">{headline}</p>
        <p className="text-white/55 text-xs leading-relaxed">{subtext}</p>
      </div>

      {/* CTA(s) */}
      <div className="flex flex-col sm:flex-row gap-2 flex-shrink-0">
        <Link href="/cleanbi-explorer" onClick={onCtaClick}>
          <Button
            size="sm"
            className="font-semibold whitespace-nowrap text-white w-full sm:w-auto"
            style={{ backgroundColor: TEAL }}
            data-testid={`button-inline-cta-cleanbi-${position}`}
          >
            Try CLEANBI free
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Button>
        </Link>
        {position === 2 && onSampleClick && (
          <Button
            size="sm"
            variant="outline"
            className="font-semibold whitespace-nowrap w-full sm:w-auto"
            style={{ borderColor: `${TEAL}60`, color: TEAL }}
            onClick={onSampleClick}
            data-testid="button-inline-cta-sample"
          >
            <FileText className="mr-1.5 h-3.5 w-3.5" />
            See sample report
          </Button>
        )}
      </div>
    </div>
  );
}
