import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sparkles, Send, Loader2, Lock, ArrowRight } from "lucide-react";
import { Link } from "wouter";

interface QuotaResponse {
  limit: number;
  used: number;
  remaining: number;
  unlimited: boolean;
  tier: string;
}

interface AskResponse {
  id: number;
  answer: string;
  remaining: number;
  unlimited: boolean;
  provider: string;
}

interface Props {
  reportContext?: any;
  reportAddress?: string;
  variant?: "card" | "compact";
  defaultQuestion?: string;
}

export function AskWashbizhubInline({ reportContext, reportAddress, variant = "card", defaultQuestion = "" }: Props) {
  const [question, setQuestion] = useState(defaultQuestion);
  const [answer, setAnswer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [upgradeUrl, setUpgradeUrl] = useState<string | null>(null);
  const [makePublic, setMakePublic] = useState(false);
  const canShareAnswer = !reportContext;

  useEffect(() => { if (defaultQuestion) setQuestion(defaultQuestion); }, [defaultQuestion]);

  const quotaQuery = useQuery<QuotaResponse>({
    queryKey: ["/api/ask-washbizhub/quota"],
    queryFn: async () => {
      const res = await fetch("/api/ask-washbizhub/quota", { credentials: "include" });
      if (!res.ok) throw new Error("quota");
      return res.json();
    },
    staleTime: 30_000,
  });

  const askMutation = useMutation<AskResponse, Error, string>({
    mutationFn: async (q: string) => {
      const res = await fetch("/api/ask-washbizhub/ask", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, reportContext, reportAddress, makePublic: canShareAnswer && makePublic }),
      });
      const json = await res.json();
      if (!res.ok) {
        const err = new Error(json?.message || "Failed") as Error & { upgradeUrl?: string };
        if (json?.upgradeUrl) err.upgradeUrl = json.upgradeUrl;
        throw err;
      }
      return json;
    },
    onSuccess: (data) => {
      setAnswer(data.answer);
      setError(null);
      setUpgradeUrl(null);
      quotaQuery.refetch();
    },
    onError: (err: any) => {
      setError(err.message);
      setAnswer(null);
      if (err.upgradeUrl) setUpgradeUrl(err.upgradeUrl);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || askMutation.isPending) return;
    setAnswer(null);
    setError(null);
    askMutation.mutate(question.trim());
  };

  const remaining = quotaQuery.data?.remaining ?? 0;
  const unlimited = quotaQuery.data?.unlimited ?? false;
  const isOutOfQuota = !unlimited && remaining <= 0 && !!quotaQuery.data;

  const inner = (
    <div id="ask" className="space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <div className="w-7 h-7 rounded-md bg-[#0A1628] flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-[#C8A661]" />
        </div>
        <div>
          <div className="text-sm font-bold text-[#0A1628]" data-testid="text-ask-wbh-heading">Ask WashBizHub about this report</div>
          <div className="text-xs text-muted-foreground">
            Real AI advisor grounded in your scores · {unlimited ? "unlimited (Pro)" : `${remaining} question${remaining === 1 ? "" : "s"} left this month`}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-2">
        <Textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={reportAddress
            ? `e.g. "Should I worry about the competition score for ${reportAddress.split(",")[0]}?"`
            : `e.g. "What does a B+ grade really mean for resale?"`}
          className="min-h-[80px] resize-none border-[#0A1628]/15 focus-visible:ring-[#C8A661]"
          maxLength={1000}
          disabled={askMutation.isPending || isOutOfQuota}
          data-testid="textarea-ask-wbh-question"
        />
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground">{question.length}/1000</span>
            {canShareAnswer && (
              <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer" data-testid="label-share-answer">
                <input
                  type="checkbox"
                  checked={makePublic}
                  onChange={(e) => setMakePublic(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#C8A661]"
                  data-testid="checkbox-share-answer"
                />
                Share answer publicly
              </label>
            )}
          </div>
          <Button
            type="submit"
            size="sm"
            disabled={!question.trim() || askMutation.isPending || isOutOfQuota}
            style={{ background: "#0A1628", color: "#FFF" }}
            data-testid="button-ask-wbh-submit"
          >
            {askMutation.isPending ? (
              <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Thinking…</>
            ) : (
              <><Send className="w-3.5 h-3.5 mr-1.5" /> Ask</>
            )}
          </Button>
        </div>
      </form>

      {answer && (
        <div className="rounded-md border border-[#C8A661]/30 bg-[#FFFBEF] p-3" data-testid="text-ask-wbh-answer">
          <div className="text-xs font-bold text-[#0A1628] mb-1.5 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#C8A661]" /> WashBizHub AI
          </div>
          <div className="text-sm text-[#0A1628] whitespace-pre-line leading-relaxed">{answer}</div>
        </div>
      )}

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 flex items-start gap-2" data-testid="text-ask-wbh-error">
          {isOutOfQuota || upgradeUrl ? <Lock className="w-4 h-4 mt-0.5 shrink-0" /> : null}
          <div className="flex-1">
            <div>{error}</div>
            {upgradeUrl && (
              <Link href={upgradeUrl}>
                <Button size="sm" variant="link" className="px-0 text-red-700 h-auto mt-1" data-testid="link-ask-wbh-upgrade">
                  See plans <ArrowRight className="w-3 h-3 ml-1" />
                </Button>
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (variant === "compact") return inner;

  return (
    <Card className="border-[#0A1628]/10 bg-white" data-testid="card-ask-wbh-inline">
      <CardContent className="p-4">{inner}</CardContent>
    </Card>
  );
}
