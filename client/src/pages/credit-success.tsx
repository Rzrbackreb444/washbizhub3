import { useEffect, useState } from "react";
import { Link, useSearch } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { SEO } from "@/components/SEO";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle,
  Coins,
  BarChart3,
  Wrench,
  FileText,
  ArrowRight,
  Sparkles,
  Mail,
  Crown,
  ExternalLink,
  Banknote,
} from "lucide-react";

const AADVANTAGE_URL = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

const PACK_INFO: Record<string, { name: string; credits: number }> = {
  single: { name: "Single Report", credits: 1 },
  explorer: { name: "Explorer Pack", credits: 3 },
  investor: { name: "Investor Pack", credits: 10 },
};

export default function CreditSuccess() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const sessionId = params.get("session_id");
  const packType = params.get("pack") || "single";
  const queryClient = useQueryClient();

  const { data: verifyData, isLoading } = useQuery({
    queryKey: ["/api/credit-checkout/verify", sessionId],
    queryFn: async () => {
      const res = await fetch(`/api/credit-checkout/verify?session_id=${sessionId}`, { credentials: "include" });
      return res.json();
    },
    enabled: !!sessionId,
    retry: 3,
    retryDelay: 1000,
  });

  useEffect(() => {
    if (verifyData?.success) {
      queryClient.invalidateQueries({ queryKey: ["/api/credits/balance"] });
      // Anonymous buyers get auto-signed-in by the verify endpoint —
      // refresh the auth state so the header/nav reflects it immediately.
      if (verifyData.requiresSignIn) {
        queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
        queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      }
    }
  }, [verifyData?.success, verifyData?.requiresSignIn, queryClient]);

  const packInfo = PACK_INFO[packType] || PACK_INFO.single;

  const tools = [
    { icon: BarChart3, name: "CLEANBI Explorer", desc: "Score any US address with 17-factor intelligence", href: "/cleanbi-explorer" },
    { icon: Wrench, name: "Equipment Vault", desc: "Appraise commercial laundry equipment instantly", href: "/machine-scanner" },
    { icon: FileText, name: "Analyze Any Listing", desc: "Financial analysis of any laundromat listing", href: "/analyze-listing" },
  ];

  return (
    <>
      <SEO title="Credits Added | WashBizHub" description="Your report credits have been added." noindex={true} />
      <div className="min-h-screen flex flex-col items-center justify-center p-4 gap-4" style={{ background: "linear-gradient(135deg, #0A1628 0%, #0f1d35 50%, #162544 100%)" }}>
        <Card className="max-w-lg w-full border-0 shadow-2xl" style={{ background: "#09152B", border: "2px solid rgba(200,166,97,0.3)" }}>
          <CardContent className="p-8 space-y-6">
            <div className="text-center space-y-3">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-2" style={{ background: "rgba(34,197,94,0.15)" }}>
                <CheckCircle className="w-8 h-8 text-green-500" />
              </div>
              <h1 className="text-2xl font-black text-white" data-testid="text-credit-success-title">
                {isLoading ? "Verifying purchase..." : "Credits Added!"}
              </h1>
              <p className="text-sm" style={{ color: "rgba(255,255,255,0.5)" }}>
                {packInfo.name} purchase confirmed
              </p>
            </div>

            {verifyData?.success && (
              <div className="rounded-lg p-5 text-center" style={{ background: "rgba(200,166,97,0.08)", border: "1px solid rgba(200,166,97,0.2)" }}>
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Coins className="w-5 h-5 text-[#C8A661]" />
                  <span className="text-sm font-semibold" style={{ color: "rgba(255,255,255,0.6)" }}>Your balance</span>
                </div>
                <p className="text-4xl font-black text-[#C8A661]" data-testid="text-credit-balance">
                  {verifyData.balance}
                </p>
                <p className="text-xs mt-1" style={{ color: "rgba(255,255,255,0.4)" }}>
                  report credit{verifyData.balance !== 1 ? "s" : ""} available
                </p>
                <div className="flex items-center justify-center gap-1 mt-3">
                  <Sparkles className="w-3 h-3 text-[#C8A661]" />
                  <span className="text-xs text-[#C8A661]">Credits never expire</span>
                </div>
              </div>
            )}

            {/* Anonymous buyer: brand-new account was auto-created. They need to
                click the magic link in their email to sign in before they can
                spend the credits. This box is the entire reason the $49
                ad-funnel works for guests now. */}
            {verifyData?.success && verifyData?.requiresSignIn && (
              <div
                className="rounded-lg p-5"
                style={{ background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.3)" }}
                data-testid="notice-magic-link-sent"
              >
                <div className="flex items-start gap-3">
                  <div className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(34,197,94,0.15)" }}>
                    <Mail className="w-4 h-4 text-green-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white mb-1">You're signed in &mdash; credits are ready</p>
                    <p className="text-[13px] leading-relaxed" style={{ color: "rgba(255,255,255,0.65)" }}>
                      We created an account for <strong className="text-white break-all">{verifyData.email}</strong> and emailed a sign-in link so you can return anytime. Use your credits below right now.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-bold tracking-[0.15em] uppercase text-center" style={{ color: "rgba(200,166,97,0.6)" }}>
                Use your credits on
              </p>
              {tools.map((tool) => (
                <Link key={tool.href} href={tool.href}>
                  <div
                    className="flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all hover-elevate"
                    style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
                    data-testid={`link-tool-${tool.name.toLowerCase().replace(/\s/g, "-")}`}
                  >
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: "rgba(200,166,97,0.12)" }}>
                      <tool.icon className="w-4 h-4 text-[#C8A661]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-white">{tool.name}</p>
                      <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>{tool.desc}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#C8A661] shrink-0" />
                  </div>
                </Link>
              ))}
            </div>

            <div className="pt-2">
              <Link href="/cleanbi-explorer">
                <Button
                  className="w-full font-bold text-base"
                  size="lg"
                  style={{ background: "#C8A661", color: "#09152B" }}
                  data-testid="button-start-using-credits"
                >
                  Score a Location Now <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Pro upsell — credits get them ONE report at a time. Pro is the
            "stop-paying-per-report" pitch and is by far the highest-LTV
            conversion path off the $49 funnel. Mirrors the report-success
            page treatment so messaging stays consistent. */}
        <Card
          className="max-w-lg w-full border-0 shadow-xl"
          style={{ background: "linear-gradient(135deg, rgba(200,166,97,0.18) 0%, rgba(200,166,97,0.06) 100%)", border: "1px solid rgba(200,166,97,0.4)" }}
          data-testid="card-pro-upsell"
        >
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="shrink-0 w-11 h-11 rounded-lg flex items-center justify-center" style={{ background: "rgba(200,166,97,0.2)" }}>
                <Crown className="w-5 h-5 text-[#C8A661]" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-black text-white mb-1">Pro pays for itself in 2 reports.</h3>
                <p className="text-sm leading-relaxed mb-3" style={{ color: "rgba(255,255,255,0.7)" }}>
                  You just bought 1 credit. Pro is the same wedge — unlimited.
                </p>
                {/* Canonical S4 Pro outcome triplet — mirrored on pricing.tsx, report-success.tsx, UpgradeModal.tsx */}
                <ul className="space-y-2 mb-4">
                  <li className="flex items-start gap-2 text-xs" style={{ color: "rgba(255,255,255,0.85)" }}>
                    <span className="shrink-0 inline-flex items-center justify-center w-5 h-5 rounded text-xs font-bold mt-0.5" style={{ background: "rgba(200,166,97,0.2)", color: "#C8A661" }}>1</span>
                    <span><span className="text-white font-semibold">Avoid the $200K mistake.</span> Score every deal before you offer — unlimited CLEANBI + competitor maps.</span>
                  </li>
                  <li className="flex items-start gap-2 text-xs" style={{ color: "rgba(255,255,255,0.85)" }}>
                    <span className="shrink-0 inline-flex items-center justify-center w-5 h-5 rounded text-xs font-bold mt-0.5" style={{ background: "rgba(200,166,97,0.2)", color: "#C8A661" }}>2</span>
                    <span><span className="text-white font-semibold">Be first on good deals.</span> Deal Alerts email you the moment new listings match your buy box.</span>
                  </li>
                  <li className="flex items-start gap-2 text-xs" style={{ color: "rgba(255,255,255,0.85)" }}>
                    <span className="shrink-0 inline-flex items-center justify-center w-5 h-5 rounded text-xs font-bold mt-0.5" style={{ background: "rgba(200,166,97,0.2)", color: "#C8A661" }}>3</span>
                    <span><span className="text-white font-semibold">Underwrite with confidence.</span> Full PDFs, Hood Reports, My Laundromat dashboard.</span>
                  </li>
                </ul>
                <Link href="/pricing?utm_source=internal&utm_medium=credit_success&utm_campaign=pro_upsell">
                  <Button
                    className="w-full font-bold"
                    style={{ background: "#C8A661", color: "#09152B" }}
                    data-testid="button-upgrade-pro-from-credits"
                  >
                    Get Pro <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* AAdvantage cross-sell — every funding/equipment CTA on the platform
            routes through AAdvantage per platform policy. A buyer who just
            spent $49 on a CLEANBI score is in active deal-evaluation mode and
            is the highest-intent audience we'll ever have for this offer. */}
        <Card
          className="max-w-lg w-full border-0 shadow-xl"
          style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}
          data-testid="card-aadvantage-cross-sell"
        >
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="shrink-0 w-11 h-11 rounded-lg flex items-center justify-center" style={{ background: "rgba(34,197,94,0.15)" }}>
                <Banknote className="w-5 h-5 text-green-500" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-black text-white mb-1">Need funding or equipment for the deal?</h3>
                <p className="text-sm leading-relaxed mb-3" style={{ color: "rgba(255,255,255,0.65)" }}>
                  AAdvantage Laundry handles funding, equipment, and the laundromat-buyer community we trust. Tell them WashBizHub sent you.
                </p>
                <a
                  href={AADVANTAGE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="link-aadvantage-cross-sell"
                >
                  <Button
                    variant="outline"
                    className="w-full font-bold border-white/20 text-white hover:text-white"
                    data-testid="button-aadvantage-cross-sell"
                  >
                    Visit AAdvantage Laundry <ExternalLink className="w-4 h-4 ml-2" />
                  </Button>
                </a>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
