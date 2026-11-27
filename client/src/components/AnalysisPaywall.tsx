import { useEffect, useState, type ReactNode } from "react";
import { readUtmAttribution } from "@/lib/utm";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Coins,
  FileText,
  Lock,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  CLEANBI_OFFERS,
  type CleanbiOfferId,
} from "@shared/cleanbi-offers";
import { buildSignInUrl } from "@shared/safe-return-path";

interface AnalysisPaywallProps {
  children: ReactNode;
  analysisAddress: string;
  hasAccess: boolean;
  isCheckingAccess: boolean;
  onPurchaseComplete?: () => void;
  reportType?: string;
  showTeaser?: boolean;
  toolType?: "cleanbi" | "equipment_vault" | "listing_analysis";
  onShowSample?: () => void;
  /** When true, renders the paywall card as a normal flow element instead of an
   *  absolute overlay over blurred children. Use in pre-purchase state where
   *  there is no real analysis content to blur. */
  noBlur?: boolean;
}

const REPORT_FEATURES = [
  "17-factor location scorecard",
  "Demographics, competition, and demand signals",
  "Revenue range and opportunity assessment",
  "Interactive report plus downloadable PDF",
];

function getClientSessionId(): string {
  if (typeof window === "undefined") return "";
  const key = "washbizhub_cleanbi_session_id";
  const existing = window.sessionStorage.getItem(key);
  if (existing) return existing;
  const generated = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  window.sessionStorage.setItem(key, generated);
  return generated;
}

export function AnalysisPaywall({
  children,
  analysisAddress,
  hasAccess,
  isCheckingAccess,
  onPurchaseComplete,
  reportType = "cleanbi",
  showTeaser = true,
  toolType = "cleanbi",
  onShowSample,
  noBlur = false,
}: AnalysisPaywallProps) {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState(user?.email || "");
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [isSpendingCredit, setIsSpendingCredit] = useState(false);

  useEffect(() => {
    if (user?.email && !email) setEmail(user.email);
  }, [user?.email, email]);

  const { data: balanceData } = useQuery<import("@/lib/credit-balance").CreditBalance>({
    queryKey: ["/api/credits/balance"],
    enabled: isAuthenticated,
  });

  const credits = balanceData?.total ?? 0;
  const fullReport = CLEANBI_OFFERS.cleanbi_full_report;
  const quickLook = CLEANBI_OFFERS.cleanbi_quick_look;

  const handleReportCheckout = async (offerId: CleanbiOfferId) => {
    if (isCheckingOut) return;
    const userEmail = isAuthenticated ? (user?.email || email) : email.trim();
    if (!userEmail) {
      toast({
        title: "Email required",
        description: "Enter your email so we can deliver your report.",
        variant: "destructive",
      });
      return;
    }

    setIsCheckingOut(true);
    try {
      const utm = readUtmAttribution();
      const response = await apiRequest("POST", "/api/report-checkout", {
        reportType,
        offerId,
        email: userEmail,
        address: analysisAddress,
        clientId: getClientSessionId(),
        sessionId: getClientSessionId(),
        utm,
        funnel: utm.funnel,
        referrer: typeof document !== "undefined" ? document.referrer : "",
      });
      const data = await response.json();
      if (!response.ok || !data.checkoutUrl) {
        throw new Error(data.error || "Checkout could not be started.");
      }
      window.location.href = data.checkoutUrl;
    } catch (error: any) {
      toast({
        title: "Checkout failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
      setIsCheckingOut(false);
    }
  };

  const handleSpendCredit = async () => {
    if (isSpendingCredit) return;
    setIsSpendingCredit(true);
    try {
      const response = await apiRequest("POST", "/api/credit-spend", {
        toolType,
        context: { address: analysisAddress },
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Could not unlock this report.");
      }
      queryClient.invalidateQueries({ queryKey: ["/api/credits/balance"] });
      queryClient.invalidateQueries({ queryKey: ["/api/report-access", reportType] });
      toast({
        title: "Report unlocked",
        description: `1 credit used. ${data.creditsRemaining} remaining.`,
      });
      if (data.accessToken && typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.set("accessToken", data.accessToken);
        window.history.replaceState({}, "", url.toString());
        window.dispatchEvent(new PopStateEvent("popstate"));
      }
      onPurchaseComplete?.();
    } catch (error: any) {
      toast({
        title: "Failed to unlock",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSpendingCredit(false);
    }
  };

  if (isCheckingAccess || hasAccess) {
    return <>{children}</>;
  }

  return (
    <div className={noBlur ? undefined : "relative"} data-testid="analysis-paywall">
      {!noBlur && (
        <div className="select-none pointer-events-none" style={{ filter: "blur(8px)" }}>
          {children}
        </div>
      )}

      <div className={noBlur ? undefined : "absolute inset-0 z-10 flex items-start justify-center pt-5 sm:pt-8 bg-gradient-to-b from-background/65 via-background/90 to-background"}>
        <Card
          className="w-full max-w-2xl mx-3 sm:mx-5 overflow-hidden"
          style={{
            border: "1px solid rgba(200,166,97,0.42)",
            background: "linear-gradient(145deg, #0c1b34 0%, #09152b 70%, #071123 100%)",
            boxShadow: "0 24px 80px rgba(0,0,0,0.38)",
          }}
        >
          <CardContent className="p-5 sm:p-7 space-y-6">
            {/* Outcome */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em]" style={{ color: "#C8A661" }}>
                <Sparkles className="w-4 h-4" />
                Buyer decision report
              </div>
              <h2 className="text-2xl sm:text-3xl font-black leading-tight text-white" data-testid="text-paywall-title">
                Know the truth about any laundromat location before you buy.
              </h2>
              <p className="text-sm sm:text-base leading-relaxed" style={{ color: "rgba(255,255,255,0.72)" }}>
                Most first-time laundromat buyers lose money because they misjudge the location.
                Get the evidence you need before you sign an LOI.
              </p>
              <div className="rounded-lg px-3.5 py-3 text-sm text-white/85" style={{ background: "rgba(200,166,97,0.09)", border: "1px solid rgba(200,166,97,0.2)" }}>
                <span className="font-semibold text-white">Location under review:</span>{" "}
                <span className="break-words">{analysisAddress}</span>
              </div>
            </div>

            {/* Origin + trust */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl p-4" style={{ background: "rgba(255,255,255,0.045)", border: "1px solid rgba(255,255,255,0.08)" }}>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/45 mb-2">What you get</p>
                <div className="space-y-2">
                  {REPORT_FEATURES.map((feature) => (
                    <div key={feature} className="flex items-start gap-2 text-sm text-white/75">
                      <Check className="w-4 h-4 mt-0.5 shrink-0 text-emerald-400" />
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl p-4" style={{ background: "rgba(255,255,255,0.045)", border: "1px solid rgba(255,255,255,0.08)" }}>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/45 mb-2">Built for the decision</p>
                <p className="text-sm leading-relaxed text-white/75">
                  CLEANBI combines location, demographic, competition, and demand signals into a buyer-focused read—not a generic business score.
                </p>
                <div className="mt-3 flex items-center gap-2 text-xs text-white/55">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Secure Stripe checkout · no subscription required
                </div>
              </div>
            </div>

            {!isAuthenticated && (
              <div className="space-y-2">
                <Input
                  type="email"
                  placeholder="Email — we'll send your report here"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="h-11 bg-white/10 border-white/20 text-white placeholder:text-white/35"
                  autoComplete="email"
                  data-testid="input-paywall-email"
                />
                <p className="text-center text-xs text-white/45">
                  Already have an account?{" "}
                  <a
                    // buildSignInUrl strips address/businessName from the return
                    // path before it reaches Clerk. The analysis is restored
                    // from the localStorage pending intent instead, so a private
                    // address never travels through the identity provider.
                    href={
                      typeof window !== "undefined"
                        ? buildSignInUrl(window.location.pathname, window.location.search)
                        : "/sign-in"
                    }
                    className="text-[#C8A661] hover:text-[#C8A661]/80 underline underline-offset-2"
                    data-testid="link-paywall-signin"
                  >
                    Sign in to access your reports →
                  </a>
                </p>
              </div>
            )}

            {/* Primary: Full Buyer Report */}
            <div className="rounded-xl p-4 sm:p-5" style={{ background: "linear-gradient(135deg, rgba(200,166,97,0.2), rgba(200,166,97,0.06))", border: "1px solid rgba(200,166,97,0.55)" }}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em]" style={{ color: "#C8A661" }}>Recommended</p>
                  <h3 className="mt-1 text-lg font-bold text-white">{fullReport.name}</h3>
                </div>
                <Badge className="shrink-0 border-0 text-sm font-black px-2.5 py-1" style={{ background: "#C8A661", color: "#09152B" }}>
                  ${fullReport.priceInCents / 100}
                </Badge>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-white/80">
                {fullReport.description} Includes the interactive report and PDF delivery.
              </p>
              <Button
                className="mt-4 w-full h-12 text-base font-black"
                onClick={() => handleReportCheckout("cleanbi_full_report")}
                disabled={isCheckingOut}
                style={{ background: "#C8A661", color: "#09152B" }}
                data-testid="button-buy-full-report"
              >
                {isCheckingOut ? "Opening secure checkout…" : (
                  <>
                    Get the Full Buyer Report
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
              <p className="mt-2 text-center text-xs text-white/50">Should I pursue this deal?</p>
            </div>

            {/* Secondary: Quick Look */}
            <div className="rounded-xl p-4" style={{ background: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.12)" }}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-white">{quickLook.name}</h3>
                  <p className="mt-1 text-sm text-white/60">{quickLook.description}</p>
                </div>
                <span className="shrink-0 text-lg font-black text-white">${quickLook.priceInCents / 100}</span>
              </div>
              <Button
                variant="outline"
                className="mt-3 w-full h-10 font-bold border-white/20 text-white/85 bg-white/[0.03]"
                onClick={() => handleReportCheckout("cleanbi_quick_look")}
                disabled={isCheckingOut}
                data-testid="button-buy-quick-look"
              >
                Get the Quick Look
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <p className="mt-2 text-center text-xs text-white/45">Should I keep this location on my shortlist?</p>
            </div>

            {isAuthenticated && credits > 0 && (
              <div className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5" style={{ background: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.08)" }}>
                <div className="flex items-center gap-2 text-sm text-white/70">
                  <Coins className="w-4 h-4 text-[#C8A661]" />
                  {credits} existing credit{credits === 1 ? "" : "s"} available
                </div>
                <Button size="sm" variant="ghost" onClick={handleSpendCredit} disabled={isSpendingCredit} className="text-[#C8A661] hover:text-[#C8A661]">
                  {isSpendingCredit ? "Unlocking…" : "Use 1 credit"}
                </Button>
              </div>
            )}

            {/* FAQ */}
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/45">Questions first-time buyers ask</p>
              {[
                ["What does the Full Buyer Report answer?", "It helps you decide whether to pursue the deal by combining location demand, demographics, competition, and opportunity signals into one buyer-focused report."],
                ["Can I see a sample first?", "Yes. Open the real sample report before paying so you can see the depth and format."],
                ["What if this address cannot be analyzed?", "You receive an automatic refund when the address is unsupported or the required data cannot be produced."],
              ].map(([question, answer]) => (
                <details key={question} className="group rounded-lg border border-white/10 bg-white/[0.025]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-3 text-sm font-semibold text-white/85">
                    {question}
                    <ChevronDown className="w-4 h-4 shrink-0 text-white/45 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="px-3.5 pb-3 text-sm leading-relaxed text-white/60">{answer}</p>
                </details>
              ))}
            </div>

            {onShowSample && (
              <Button
                type="button"
                variant="outline"
                onClick={onShowSample}
                className="w-full border-white/15 bg-white/[0.03] text-white/75"
                data-testid="button-see-sample-report"
              >
                <FileText className="w-4 h-4 mr-2" />
                See a real sample report first
              </Button>
            )}

            <div className="flex items-start gap-2 rounded-lg px-3.5 py-3 text-xs leading-relaxed text-white/55" style={{ background: "rgba(34,197,94,0.07)", border: "1px solid rgba(34,197,94,0.18)" }}>
              <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-emerald-400" />
              <span><strong className="text-white/80">Automatic refund guarantee:</strong> if we cannot analyze this address, your payment is refunded automatically.</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

interface AnalysisTeaserBarProps {
  grade: string;
  score: number;
  address: string;
  hasAccess: boolean;
  onUnlock: () => void;
  credits?: number;
}

export function AnalysisTeaserBar({
  grade,
  score,
  address,
  hasAccess,
  onUnlock,
  credits = 0,
}: AnalysisTeaserBarProps) {
  if (hasAccess) return null;

  const gradeColors: Record<string, string> = {
    A: "bg-green-500",
    B: "bg-lime-500",
    C: "bg-[#C8A661]",
  };

  return (
    <div
      className="flex items-center justify-between gap-3 flex-wrap p-3 rounded-md border bg-card"
      data-testid="analysis-teaser-bar"
    >
      <div className="flex items-center gap-3">
        <div
          className={`w-10 h-10 rounded-md flex items-center justify-center text-white font-bold text-lg ${gradeColors[grade] || "bg-[#C8A661]"}`}
        >
          {grade === "Needs Work" ? "NW" : grade}
        </div>
        <div>
          <p className="font-semibold text-sm">
            CLEANBI Score: {score}/100 — Grade {grade}
          </p>
          <p className="text-xs text-muted-foreground truncate max-w-[250px]">
            {address}
          </p>
        </div>
      </div>
      <Button size="sm" onClick={onUnlock} style={{ background: "#C8A661", color: "#09152B" }} data-testid="button-teaser-unlock">
        {credits > 0 ? (
          <><Coins className="w-3 h-3 mr-1" /> Use 1 Credit</>
        ) : (
          <><Lock className="w-3 h-3 mr-1" /> Unlock Report</>
        )}
      </Button>
    </div>
  );
}