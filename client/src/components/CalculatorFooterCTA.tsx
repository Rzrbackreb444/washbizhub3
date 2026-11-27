import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CheckCircle2, Phone, Shield, Users, Verified, Calendar } from "lucide-react";

interface CalculatorFooterCTAProps {
  dateModified?: string;
  showConsultCTA?: boolean;
  calcName?: string;
}

export function CalculatorFooterCTA({
  dateModified = "2026-03-06",
  showConsultCTA = true,
  calcName = "this calculator",
}: CalculatorFooterCTAProps) {
  const formattedDate = new Date(dateModified).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="space-y-0">
      {/* Author + Community Trust Bar */}
      <section className="border-t bg-muted/30 py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="flex items-center gap-4 flex-1">
              <Avatar className="h-14 w-14 flex-shrink-0 ring-2 ring-[#C8A661]/30">
                <AvatarImage src="/authors/nick-kremers.jpg" alt="Nick Kremers" />
                <AvatarFallback className="bg-[#0A1628] text-white font-bold text-lg">NK</AvatarFallback>
              </Avatar>
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-0.5">
                  <span className="font-semibold text-foreground">Nick Kremers</span>
                  <Verified className="w-4 h-4 text-[#C8A661]" />
                  <Badge className="bg-[#C8A661]/10 text-[#C8A661] border-[#C8A661]/20 text-xs px-1.5">
                    Verified Expert
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground leading-snug">
                  Founder, WashBizHub — 3rd-generation laundromat operator, CLEANBI creator, and leader of the WashBizHub WashBizHub community. Built these tools to share the same math he uses to evaluate every deal.
                </p>
                <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                  {["3rd-Gen Operator", "CLEANBI Creator", "WashBizHub Community Leader"].map((c) => (
                    <span key={c} className="flex items-center gap-1 text-xs text-muted-foreground">
                      <CheckCircle2 className="w-3 h-3 text-[#C8A661]" />
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex flex-col items-start sm:items-end gap-1 text-xs text-muted-foreground flex-shrink-0">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3 h-3" />
                <span>Updated {formattedDate}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Users className="w-3 h-3" />
                <span>Benchmarked against owners</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Shield className="w-3 h-3" />
                <span>Industry-verified methodology</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Consultation CTA */}
      {showConsultCTA && (
        <section className="border-t bg-[#09152B] py-10">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
            <div className="inline-flex items-center gap-2 mb-4">
              <Phone className="w-4 h-4 text-[#C8A661]" />
              <span className="text-xs font-semibold tracking-widest text-[#C8A661] uppercase">
                Personal Review
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white mb-2">
              Want Nick to review your numbers?
            </h2>
            <p className="text-white/60 mb-6 max-w-xl mx-auto text-sm">
              {calcName} gives you the math — a 30-minute call with Nick turns those numbers into a decision. He's evaluated thousands of laundromat deals and will tell you exactly what he sees in yours.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <a
                href="/consult"
                data-testid="link-consult-cta-calculator"
              >
                <Button
                  size="lg"
                  className="bg-[#C8A661] text-[#0A1628] font-bold px-8"
                >
                  Book a Quick Call — $197
                </Button>
              </a>
              <Link href="/consult">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-white/20 text-white/80 px-6"
                  data-testid="button-consult-learn-more"
                >
                  See All Session Types
                </Button>
              </Link>
            </div>
            <p className="text-white/30 text-xs mt-4">
              3rd-generation operator · WashBizHub community leader · CLEANBI system creator
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
