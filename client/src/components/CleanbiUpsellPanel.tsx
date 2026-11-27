import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, BookOpen, FileText, ShieldCheck } from "lucide-react";
import { Link } from "wouter";

interface CleanbiUpsellPanelProps {
  address: string;
  /** Set when the current result was purchased as a Quick Look. */
  offerId?: "cleanbi_quick_look" | "cleanbi_full_report";
}

/**
 * One deliberate next step after a CLEANBI result.
 *
 * This replaces the former four-report add-on catalog. The result page should
 * help a buyer move forward, not reopen a choice overload immediately after
 * checkout.
 */
export function CleanbiUpsellPanel({ address, offerId }: CleanbiUpsellPanelProps) {
  const isQuickLook = offerId === "cleanbi_quick_look";
  const href = isQuickLook
    ? `/cleanbi-explorer?address=${encodeURIComponent(address)}`
    : `/acquisition-memo?address=${encodeURIComponent(address)}`;

  return (
    <Card
      className="overflow-hidden border-[#C8A661]/30"
      style={{ background: "linear-gradient(180deg, #0A1628 0%, #0F1E36 100%)" }}
      data-testid="card-cleanbi-upsell"
    >
      <CardContent className="p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-[#C8A661]/15 shrink-0">
            {isQuickLook
              ? <FileText className="h-5 w-5 text-[#C8A661]" />
              : <BookOpen className="h-5 w-5 text-[#C8A661]" />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <Badge className="border-0 bg-[#C8A661]/15 text-[#C8A661] text-[10px]">
                Recommended next step
              </Badge>
              <ShieldCheck className="h-3.5 w-3.5 text-[#2BB5B2]" aria-label="Buyer-focused" />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-white" data-testid="text-upsell-headline">
              {isQuickLook ? "This location deserves a deeper look." : "Turn the location signal into a deal decision."}
            </h3>
            <p className="text-sm text-white/65 mt-1.5 max-w-xl leading-relaxed">
              {isQuickLook
                ? "Move from shortlist screening to the complete buyer report before you spend time on the seller, lease, or LOI."
                : "If this is the address you may actually pursue, the Acquisition Memo turns the location evidence into an underwriting and negotiation plan."}
            </p>
            <Button
              asChild
              className="mt-4 bg-[#C8A661] text-[#09152B] hover:bg-[#C8A661]/90 font-bold"
              data-testid="button-cleanbi-next-step"
            >
              <Link href={href}>
                {isQuickLook ? "Get the Full Buyer Report — $79" : "Build the Acquisition Memo — $129"}
                <ArrowRight className="h-4 w-4 ml-1.5" />
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}