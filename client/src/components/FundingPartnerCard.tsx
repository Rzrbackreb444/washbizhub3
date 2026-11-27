import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  CheckCircle2, ExternalLink, Clock, CreditCard, Building2, 
  DollarSign, FileText, TrendingUp, Star, Shield, Zap, ArrowRight,
  Timer, Banknote, Users
} from "lucide-react";

export interface FundingPartnerRequirements {
  minCreditScore: string;
  timeInBusiness: string;
  minAnnualRevenue: string;
  downPayment: string;
}

export interface FundingPartnerLoanDetails {
  minAmount: string;
  maxAmount: string;
  termLength: string;
  approvalSpeed: string;
  interestRate?: string;
}

export interface FundingPartnerDocumentation {
  bankStatements: string;
  taxReturns: string;
  financials: string;
  other?: string[];
}

export interface FundingPartner {
  id: string;
  name: string;
  logo?: string;
  type: string;
  description: string;
  requirements: FundingPartnerRequirements;
  loanDetails: FundingPartnerLoanDetails;
  documentation: FundingPartnerDocumentation;
  bestFor: string[];
  alsoOffers?: string[];
  affiliateUrl: string;
  isPrimary?: boolean;
  specialFeature?: string;
  trustSignals?: string[];
  detailPageUrl?: string;
}

interface FundingPartnerCardProps {
  partner: FundingPartner;
  onApply: (partner: FundingPartner) => void;
  variant?: "default" | "compact" | "detailed";
  showDocumentation?: boolean;
}

const PARTNER_INITIALS: Record<string, string> = {
  "AAdvantage Laundry Systems": "AAL",
  "Dexter Financial": "DFN",
};

function getApprovalColor(speed: string): string {
  const lower = speed.toLowerCase();
  if (lower.includes("same") || lower.includes("minute") || lower.includes("hour")) return "text-green-400";
  if (lower.includes("24") || lower.includes("48")) return "text-yellow-400";
  return "text-blue-400";
}

export function FundingPartnerCard({ 
  partner, 
  onApply, 
  variant = "default",
  showDocumentation = false 
}: FundingPartnerCardProps) {
  const { requirements, loanDetails, documentation } = partner;
  const initials = PARTNER_INITIALS[partner.name] ?? partner.name.slice(0, 3).toUpperCase();
  const approvalColor = getApprovalColor(loanDetails.approvalSpeed);

  if (variant === "compact") {
    return (
      <Card className={`relative overflow-hidden transition-all hover-elevate ${partner.isPrimary ? 'ring-2 ring-[#C8A661]/60' : ''}`}>
        <div className="h-1 bg-gradient-to-r from-[#C8A661] to-[#B8964F]" />
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="h-10 w-10 rounded-lg bg-[#0A1628] border border-[#C8A661]/30 flex items-center justify-center flex-shrink-0">
                <span className="text-[#C8A661] font-bold text-xs">{initials}</span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-base text-foreground">{partner.name}</h3>
                  {partner.isPrimary && (
                    <Badge className="bg-[#C8A661] text-[#0A1628] text-xs">
                      <Star className="w-3 h-3 mr-1 fill-current" /> Recommended
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{partner.type}</p>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <div className="text-sm font-bold text-[#C8A661]">{loanDetails.minAmount}–{loanDetails.maxAmount}</div>
              <div className={`text-xs font-medium ${approvalColor}`}>{loanDetails.approvalSpeed}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <CreditCard className="w-3 h-3 text-[#C8A661] flex-shrink-0" />
              <span>{requirements.minCreditScore} credit</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-3 h-3 text-[#C8A661] flex-shrink-0" />
              <span>{requirements.timeInBusiness}</span>
            </div>
          </div>

          <div className="flex flex-col gap-2 mt-4">
            <Button 
              onClick={() => onApply(partner)} 
              className="w-full bg-[#C8A661] text-[#0A1628]"
              data-testid={`apply-${partner.id}`}
            >
              Apply with {partner.name} <ExternalLink className="w-3.5 h-3.5 ml-2" />
            </Button>
            {partner.detailPageUrl && (
              <Link href={partner.detailPageUrl}>
                <Button variant="outline" className="w-full" size="sm" data-testid={`learn-more-${partner.id}`}>
                  Full Profile <ArrowRight className="w-3.5 h-3.5 ml-2" />
                </Button>
              </Link>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`relative overflow-hidden transition-all hover-elevate ${partner.isPrimary ? 'ring-2 ring-[#C8A661]/50' : ''}`}>
      <div className="h-1 bg-gradient-to-r from-[#C8A661] to-[#B8964F]" />

      <div className="bg-[#0A1628] px-6 py-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-xl bg-[#C8A661]/15 border border-[#C8A661]/30 flex items-center justify-center flex-shrink-0">
              <span className="text-[#C8A661] font-bold text-sm tracking-tight">{initials}</span>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-xl text-white">{partner.name}</h3>
                {partner.isPrimary && (
                  <Badge className="bg-[#C8A661] text-[#0A1628] text-xs">
                    <Star className="w-3 h-3 mr-1 fill-current" /> Recommended Partner
                  </Badge>
                )}
              </div>
              <p className="text-[#C8A661]/70 text-sm mt-0.5">{partner.type}</p>
            </div>
          </div>
          {partner.specialFeature && (
            <Badge variant="outline" className="border-[#C8A661]/40 text-[#C8A661] bg-[#C8A661]/10">
              <Zap className="w-3 h-3 mr-1.5" /> {partner.specialFeature}
            </Badge>
          )}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="bg-white/5 rounded-lg px-3 py-2.5 text-center">
            <div className="text-[#C8A661] font-bold text-sm">{loanDetails.minAmount}–{loanDetails.maxAmount}</div>
            <div className="text-white/40 text-xs mt-0.5">Loan Range</div>
          </div>
          <div className="bg-white/5 rounded-lg px-3 py-2.5 text-center">
            <div className={`font-bold text-sm ${approvalColor}`}>{loanDetails.approvalSpeed}</div>
            <div className="text-white/40 text-xs mt-0.5">Approval</div>
          </div>
          <div className="bg-white/5 rounded-lg px-3 py-2.5 text-center">
            <div className="text-white font-bold text-sm">{requirements.minCreditScore}</div>
            <div className="text-white/40 text-xs mt-0.5">Min Credit</div>
          </div>
        </div>
      </div>

      <CardContent className="p-6 space-y-5">
        <p className="text-sm text-muted-foreground leading-relaxed">{partner.description}</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase text-muted-foreground tracking-widest flex items-center gap-1.5">
              <Shield className="w-3 h-3" /> Requirements
            </h4>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <CreditCard className="w-4 h-4 text-[#C8A661] flex-shrink-0" />
                <span className="text-muted-foreground">Credit:</span>
                <span className="font-semibold text-foreground">{requirements.minCreditScore}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Building2 className="w-4 h-4 text-[#C8A661] flex-shrink-0" />
                <span className="text-muted-foreground">In Business:</span>
                <span className="font-semibold text-foreground">{requirements.timeInBusiness}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <TrendingUp className="w-4 h-4 text-[#C8A661] flex-shrink-0" />
                <span className="text-muted-foreground">Revenue:</span>
                <span className="font-semibold text-foreground">{requirements.minAnnualRevenue}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <DollarSign className="w-4 h-4 text-[#C8A661] flex-shrink-0" />
                <span className="text-muted-foreground">Down Payment:</span>
                <span className="font-semibold text-foreground">{requirements.downPayment}</span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase text-muted-foreground tracking-widest flex items-center gap-1.5">
              <Banknote className="w-3 h-3" /> Loan Details
            </h4>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Amount Range:</span>
                <span className="font-bold text-[#C8A661]">{loanDetails.minAmount}–{loanDetails.maxAmount}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Term Length:</span>
                <span className="font-semibold text-foreground">{loanDetails.termLength}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Timer className="w-4 h-4 text-[#C8A661] flex-shrink-0" />
                <span className="text-muted-foreground">Approval Speed:</span>
                <span className={`font-semibold ${approvalColor}`}>{loanDetails.approvalSpeed}</span>
              </div>
              {loanDetails.interestRate && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground">Interest Rate:</span>
                  <span className="font-semibold text-foreground">{loanDetails.interestRate}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {showDocumentation && (
          <div className="pt-4 border-t border-border/50">
            <h4 className="text-xs font-semibold uppercase text-muted-foreground tracking-widest flex items-center gap-1.5 mb-3">
              <FileText className="w-3 h-3" /> Documents Needed
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {[
                `${documentation.bankStatements} Bank Stmts`,
                `${documentation.taxReturns} Tax Returns`,
                documentation.financials,
                ...(documentation.other ?? [])
              ].map((doc, i) => (
                <div key={i} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CheckCircle2 className="w-3 h-3 text-[#C8A661] flex-shrink-0" />
                  <span>{doc}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {partner.bestFor.map((item, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1 text-xs bg-[#C8A661]/10 text-[#C8A661] border border-[#C8A661]/25 rounded-md px-2.5 py-1"
            >
              <CheckCircle2 className="w-3 h-3 flex-shrink-0" /> {item}
            </span>
          ))}
        </div>

        {partner.trustSignals && partner.trustSignals.length > 0 && (
          <div className="flex flex-wrap gap-x-5 gap-y-1.5">
            {partner.trustSignals.map((signal, i) => (
              <span key={i} className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Shield className="w-3 h-3 text-[#C8A661] flex-shrink-0" /> {signal}
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-border/50">
          <Button 
            onClick={() => onApply(partner)} 
            className="flex-1 bg-[#C8A661] text-[#0A1628] font-semibold"
            size="lg"
            data-testid={`apply-${partner.id}`}
          >
            Apply with {partner.name}
            <ExternalLink className="w-4 h-4 ml-2" />
          </Button>
          {partner.detailPageUrl && (
            <Link href={partner.detailPageUrl}>
              <Button 
                variant="outline"
                size="lg"
                className="w-full sm:w-auto"
                data-testid={`learn-more-${partner.id}`}
              >
                Full Profile <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function FundingPartnerComparisonTable({ 
  partners, 
  onApply 
}: { 
  partners: FundingPartner[], 
  onApply: (partner: FundingPartner) => void 
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/50">
            <th className="text-left p-3 font-semibold text-foreground">Partner</th>
            <th className="text-left p-3 font-semibold text-foreground">Credit Score</th>
            <th className="text-left p-3 font-semibold text-foreground">Time in Business</th>
            <th className="text-left p-3 font-semibold text-foreground">Revenue</th>
            <th className="text-left p-3 font-semibold text-foreground">Amount</th>
            <th className="text-left p-3 font-semibold text-foreground">Approval</th>
            <th className="text-left p-3 font-semibold text-foreground"></th>
          </tr>
        </thead>
        <tbody>
          {partners.map((partner) => (
            <tr key={partner.id} className="border-b hover:bg-muted/30 transition-colors">
              <td className="p-3">
                <div className="font-semibold text-foreground">{partner.name}</div>
                <div className="text-xs text-muted-foreground">{partner.type}</div>
              </td>
              <td className="p-3 text-muted-foreground">{partner.requirements.minCreditScore}</td>
              <td className="p-3 text-muted-foreground">{partner.requirements.timeInBusiness}</td>
              <td className="p-3 text-muted-foreground">{partner.requirements.minAnnualRevenue}</td>
              <td className="p-3 text-[#C8A661] font-semibold">{partner.loanDetails.minAmount}–{partner.loanDetails.maxAmount}</td>
              <td className="p-3">
                <Badge variant="outline" className="text-[#C8A661] border-[#C8A661]/30 bg-[#C8A661]/5">
                  {partner.loanDetails.approvalSpeed}
                </Badge>
              </td>
              <td className="p-3">
                <Button 
                  size="sm" 
                  onClick={() => onApply(partner)}
                  className="bg-[#0A1628] text-white"
                  data-testid={`table-apply-${partner.id}`}
                >
                  Apply
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function FundingQualifierQuiz({
  onComplete
}: {
  onComplete: (qualifiedPartners: FundingPartner[], userProfile: UserFundingProfile) => void
}) {
  return null;
}

export interface UserFundingProfile {
  creditScore: string;
  timeInBusiness: string;
  annualRevenue: string;
  downPaymentAvailable: string;
  fundingPurpose: string;
}
