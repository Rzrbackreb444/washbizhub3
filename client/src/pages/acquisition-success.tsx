import { Link } from "wouter";
import { SEO } from "@/components/SEO";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { MapPin, FileText, Zap, Shield, ArrowRight, CheckCircle2, UserPlus, Copy, Share2, Gift, Wrench } from "lucide-react";

const AADVANTAGE_URL = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

const NEXT_STEPS = [
  {
    title: "CLEANBI Explorer",
    description: "Start here. Run the location you're evaluating first to see demographic and market scores.",
    url: "/cleanbi-explorer",
    icon: MapPin,
    cta: "Run Location Score"
  },
  {
    title: "AI Business Plan",
    description: "Bank-ready business plan created in minutes. SBA lenders require it. We generate it for you.",
    url: "/business-plan-generator",
    icon: FileText,
    cta: "Generate Plan"
  },
  {
    title: "AI Deal Snapshot",
    description: "Instant AI verdict on any deal with comparable market data. Get a second opinion from AI trained on thousands of laundromat deals.",
    url: "/deal-checker",
    icon: Zap,
    cta: "Analyze Deal"
  },
  {
    title: "Due Diligence Checklist",
    description: "The 47-point scorecard to protect yourself from costly mistakes. Access the professional buyer's guide.",
    url: "/blog/laundromat-due-diligence-checklist-2026-buyers-guide",
    icon: Shield,
    cta: "View Checklist"
  }
];

function ReferralPrompt() {
  const { user } = useAuth();
  const { toast } = useToast();
  const referralCode = user?.id ? user.id.slice(0, 8).toUpperCase() : "WASHBIZ";
  const referralLink = `${window.location.origin}/?ref=${referralCode}`;

  const copyLink = () => {
    navigator.clipboard.writeText(referralLink);
    toast({ title: "Referral link copied!", description: "Share it with friends to earn rewards." });
  };

  return (
    <Card className="bg-[#0d1f3c] border-emerald-500/30 mb-12" data-testid="card-post-purchase-referral">
      <CardContent className="p-6">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="p-4 bg-emerald-500/10 rounded-full flex-shrink-0">
            <UserPlus className="h-8 w-8 text-emerald-400" />
          </div>
          <div className="flex-1 text-center sm:text-left">
            <h3 className="text-xl font-bold text-white mb-2" data-testid="text-referral-prompt-title">Know Someone Buying a Laundromat?</h3>
            <p className="text-gray-400 mb-4">Share your referral link and earn rewards when they sign up. Help a fellow entrepreneur while building your network.</p>
            <div className="flex items-center gap-2 max-w-md mx-auto sm:mx-0">
              <div className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-md px-3 py-2 text-sm font-mono text-gray-300 truncate" data-testid="text-referral-link-success">
                {referralLink}
              </div>
              <Button onClick={copyLink} className="bg-emerald-600 text-white gap-1.5 flex-shrink-0" data-testid="button-copy-referral-success">
                <Copy className="h-4 w-4" />
                Copy
              </Button>
            </div>
            <div className="flex items-center justify-center sm:justify-start gap-4 mt-3 text-xs text-gray-500">
              <div className="flex items-center gap-1">
                <Share2 className="h-3 w-3" />
                <span>Share via link</span>
              </div>
              <div className="flex items-center gap-1">
                <Gift className="h-3 w-3" />
                <span>Earn rewards</span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AcquisitionSuccess() {
  return (
    <div className="min-h-screen bg-[#09152B] text-white py-20 px-4 sm:px-6">
      <SEO title="Your Acquisition System Is Ready — WashBizHub" description="Your Laundromat Acquisition System is ready to download. Includes CLEANBI report, due diligence checklist, AI business plan, and deal snapshot." />
      
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <div className="w-20 h-20 bg-green-500/10 border border-green-500/50 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10 text-green-500" />
          </div>
          <h1 className="text-3xl md:text-5xl font-bold mb-4" data-testid="text-success-title">
            You're In! Your Laundromat Acquisition System is Ready.
          </h1>
          <p className="text-xl text-gray-400">
            Start with the CLEANBI Score — run the location you're evaluating first, then move to the deal analysis.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-6 mb-12">
          {NEXT_STEPS.map((step, idx) => (
            <Card key={idx} className="bg-[#0d1f3c] border-white/5 hover:border-[#C8A661]/40 transition-colors">
              <CardHeader>
                <div className="p-3 bg-[#C8A661]/10 rounded-lg w-fit mb-4">
                  <step.icon className="w-6 h-6 text-[#C8A661]" />
                </div>
                <CardTitle className="text-xl text-white">{step.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-400 mb-6">{step.description}</p>
                <Link href={step.url}>
                  <Button className="w-full bg-white/5 hover:bg-white/10 text-white border-white/10" data-testid={`button-success-cta-${idx}`}>
                    {step.cta} <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* AAdvantage cross-sell — Acquisition Bundle buyers are mid-funnel
            buyers actively shopping deals. Funding + equipment are their next
            two purchase decisions; per platform policy both route to
            AAdvantage. */}
        <Card className="bg-[#0A1628] border-[#C8A661]/40 mb-8" data-testid="card-acquisition-aadvantage">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row items-start gap-5">
              <div className="p-3 bg-[#C8A661]/15 rounded-lg flex-shrink-0">
                <Wrench className="h-7 w-7 text-[#C8A661]" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-white mb-2">Funding & equipment for the deal you're closing</h3>
                <p className="text-gray-400 mb-4">
                  AAdvantage Laundry is the team we route every WashBizHub buyer to — SBA-friendly lenders, Dexter & Continental equipment quotes, and the 78K-member buyer community. Get pre-qualified before you write the offer.
                </p>
                <a href={AADVANTAGE_URL} target="_blank" rel="noopener noreferrer">
                  <Button className="bg-[#C8A661] text-[#09152B] font-semibold hover:bg-[#C8A661]/90" data-testid="button-acquisition-aadvantage">
                    Visit AAdvantage Laundry <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </a>
              </div>
            </div>
          </CardContent>
        </Card>

        <ReferralPrompt />

        <div className="text-center">
          <p className="text-gray-500 text-sm">
            Need help? Contact our support team at <a href="mailto:info@washbizhub.com" className="text-[#C8A661]">info@washbizhub.com</a>
          </p>
        </div>
      </div>
    </div>
  );
}
