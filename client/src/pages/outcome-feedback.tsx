import { useEffect, useState } from "react";
import { useLocation, Link } from "wouter";
import { CheckCircle2, MapPin, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { apiRequest } from "@/lib/queryClient";
import { SEO } from "@/components/SEO";

type Stage = "loading" | "pursuing" | "passed-reason" | "done" | "error";

export default function OutcomeFeedbackPage() {
  const [location] = useLocation();
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id") || "";
  const outcome = params.get("outcome") || "";

  const [stage, setStage] = useState<Stage>("loading");
  const [reason, setReason] = useState("");
  const [submittingReason, setSubmittingReason] = useState(false);

  useEffect(() => {
    if (!id || !["pursuing", "passed"].includes(outcome)) {
      setStage("error");
      return;
    }

    apiRequest("GET", `/api/outcome-feedback?id=${encodeURIComponent(id)}&outcome=${encodeURIComponent(outcome)}`)
      .then(() => {
        if (outcome === "pursuing") {
          setStage("pursuing");
        } else {
          setStage("passed-reason");
        }
      })
      .catch(() => setStage("error"));
  }, [id, outcome]);

  async function submitReason() {
    if (!reason.trim()) {
      setStage("done");
      return;
    }
    setSubmittingReason(true);
    try {
      await apiRequest("POST", "/api/outcome-feedback/reason", { id, reason });
    } finally {
      setSubmittingReason(false);
      setStage("done");
    }
  }

  return (
    <>
      <SEO
        title="Outcome Feedback — WashBizHub"
        description="Help us improve the CLEANBI model by sharing what happened with your analysis."
        noIndex
      />
      <div className="min-h-screen bg-[#09152B] flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-lg">
          <div className="text-center mb-8">
            <img src="/washbizhub-logo.png" alt="WashBizHub" className="h-10 mx-auto mb-6 opacity-90" />
          </div>

          {stage === "loading" && (
            <Card className="border-0 bg-white/5">
              <CardContent className="py-12 flex flex-col items-center gap-3">
                <Loader2 className="h-6 w-6 text-[#C8A661] animate-spin" />
                <p className="text-white/60 text-sm">Recording your response…</p>
              </CardContent>
            </Card>
          )}

          {stage === "pursuing" && (
            <Card className="border-0 bg-white/5">
              <CardContent className="py-10 text-center">
                <CheckCircle2 className="h-10 w-10 text-[#C8A661] mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-white mb-2">Good luck with the deal.</h1>
                <p className="text-white/60 text-sm mb-8 leading-relaxed">
                  Your CLEANBI score is on record. The next step most buyers take is running the full Simulator
                  to stress-test the deal under different occupancy and revenue scenarios.
                </p>
                <Link href="/simulator">
                  <Button style={{ backgroundColor: "#C8A661", color: "#0A1628" }} data-testid="button-open-simulator">
                    Open the Simulator
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </Link>
                <p className="text-white/30 text-xs mt-4">
                  <Link href="/cleanbi-explorer" className="underline underline-offset-2">
                    Score another location
                  </Link>
                </p>
              </CardContent>
            </Card>
          )}

          {stage === "passed-reason" && (
            <Card className="border-0 bg-white/5">
              <CardContent className="py-10">
                <CheckCircle2 className="h-8 w-8 text-[#C8A661] mx-auto mb-4 block mx-auto" />
                <h1 className="text-xl font-bold text-white mb-1 text-center">Got it — you passed.</h1>
                <p className="text-white/60 text-sm mb-6 text-center leading-relaxed">
                  One quick follow-up: was the score off, or was it the deal?
                </p>
                <div className="grid grid-cols-1 gap-2 mb-6">
                  {[
                    { value: "score_off", label: "The score was too high — it oversold the location" },
                    { value: "score_low", label: "The score was too low — the location was actually better" },
                    { value: "deal_terms", label: "The score was right, but the deal terms didn't work" },
                    { value: "competition", label: "Found a better opportunity elsewhere" },
                    { value: "other", label: "Something else" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setReason(opt.value)}
                      data-testid={`button-reason-${opt.value}`}
                      className={`w-full text-left px-4 py-3 rounded-md text-sm transition-colors border ${
                        reason === opt.value
                          ? "bg-[#C8A661]/15 border-[#C8A661]/50 text-white"
                          : "bg-white/5 border-white/10 text-white/70 hover:border-white/20 hover:text-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <Button
                  onClick={submitReason}
                  disabled={submittingReason}
                  className="w-full"
                  style={{ backgroundColor: "#C8A661", color: "#0A1628" }}
                  data-testid="button-submit-reason"
                >
                  {submittingReason ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit"}
                </Button>
                <button
                  onClick={() => setStage("done")}
                  className="w-full text-center text-white/30 text-xs mt-3 hover:text-white/50 transition-colors"
                  data-testid="button-skip-reason"
                >
                  Skip
                </button>
              </CardContent>
            </Card>
          )}

          {stage === "done" && (
            <Card className="border-0 bg-white/5">
              <CardContent className="py-10 text-center">
                <CheckCircle2 className="h-10 w-10 text-[#C8A661] mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-white mb-2">Thanks — that helps.</h1>
                <p className="text-white/60 text-sm mb-8 leading-relaxed">
                  This feedback goes directly into refining the engine. Every pass or pursue you report moves the model
                  closer to predicting real outcomes, not just looking right.
                </p>
                <Link href="/cleanbi-explorer">
                  <Button style={{ backgroundColor: "#C8A661", color: "#0A1628" }} data-testid="button-score-another">
                    <MapPin className="h-4 w-4 mr-2" />
                    Score another location
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}

          {stage === "error" && (
            <Card className="border-0 bg-white/5">
              <CardContent className="py-10 text-center">
                <p className="text-white/60 text-sm mb-6">This link looks invalid or has already been used.</p>
                <Link href="/cleanbi-explorer">
                  <Button variant="outline" data-testid="button-go-to-explorer">Go to CLEANBI Explorer</Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
