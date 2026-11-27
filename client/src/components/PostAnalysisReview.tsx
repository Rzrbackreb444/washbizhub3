import { useEffect, useState, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Star, Check, X } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { cn } from "@/lib/utils";

type Props = {
  targetType:
    | "cleanbi_report"
    | "acquisition_memo"
    | "service_guy_diagnosis"
    | "consulting_session"
    | "equipment_listing"
    | "laundromat_listing";
  targetId: string;
  /** Optional one-line prompt override (defaults to "Was this helpful?"). */
  label?: string;
  /** Delay (ms) before the widget fades in. Lets the user absorb the result first. */
  appearAfterMs?: number;
  /** Tone — "light" for cards on white, "dark" for cards on navy. */
  tone?: "light" | "dark";
  /** Optional className for outer wrapper alignment. */
  className?: string;
};

type Summary = { count: number; avg: number; recent: Array<{ rating: number; comment: string }> };

const dismissKey = (t: string, id: string) => `wbh-rev-${t}-${id}`;

export function PostAnalysisReview({
  targetType,
  targetId,
  label = "Was this helpful?",
  appearAfterMs = 2500,
  tone = "light",
  className = "",
}: Props) {
  const [visible, setVisible] = useState(false);
  const [hover, setHover] = useState<number>(0);
  const [picked, setPicked] = useState<number>(0);
  const [comment, setComment] = useState<string>("");
  const [stage, setStage] = useState<"prompt" | "expanded" | "thanks" | "hidden">("prompt");

  // Honour prior dismissal — never nag.
  useEffect(() => {
    if (!targetId) return;
    try {
      if (localStorage.getItem(dismissKey(targetType, targetId))) {
        setStage("hidden");
        return;
      }
    } catch {}
    const t = setTimeout(() => setVisible(true), appearAfterMs);
    return () => clearTimeout(t);
  }, [targetType, targetId, appearAfterMs]);

  const { data: summary } = useQuery<Summary>({
    queryKey: ["/api/reviews", targetType, targetId, "summary"],
    queryFn: async () => {
      const res = await fetch(`/api/reviews/${encodeURIComponent(targetType)}/${encodeURIComponent(targetId)}/summary`);
      if (!res.ok) throw new Error("summary failed");
      return res.json();
    },
    enabled: stage !== "hidden" && !!targetId,
    staleTime: 60_000,
  });

  const submit = useMutation({
    mutationFn: async (payload: { rating: number; comment?: string }) => {
      const res = await apiRequest("POST", "/api/reviews", {
        targetType,
        targetId,
        rating: payload.rating,
        comment: payload.comment,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reviews", targetType, targetId, "summary"] });
      try { localStorage.setItem(dismissKey(targetType, targetId), "submitted"); } catch {}
      setStage("thanks");
      setTimeout(() => setStage("hidden"), 3500);
    },
    onError: () => {
      setStage("thanks");
      setTimeout(() => setStage("hidden"), 2500);
    },
  });

  const onPickStar = useCallback((n: number) => {
    setPicked(n);
    setStage("expanded");
  }, []);

  const onDismiss = useCallback(() => {
    try { localStorage.setItem(dismissKey(targetType, targetId), "dismissed"); } catch {}
    setStage("hidden");
  }, [targetType, targetId]);

  if (stage === "hidden" || !targetId) return null;

  const isDark = tone === "dark";
  const wrapper = cn(
    "transition-opacity duration-500 max-w-md w-full",
    visible ? "opacity-100" : "opacity-0",
    className,
  );
  const surface = cn(
    "rounded-md border px-4 py-3 flex flex-col gap-2",
    isDark
      ? "bg-white/[0.04] border-white/10 text-white/85"
      : "bg-muted/30 border-border/60 text-foreground",
  );
  const subtle = isDark ? "text-white/55" : "text-muted-foreground";
  const aggregate =
    summary && summary.count >= 5
      ? `${summary.avg.toFixed(1)} · ${summary.count.toLocaleString()} ${summary.count === 1 ? "rating" : "ratings"}`
      : null;

  return (
    <div className={wrapper} data-testid={`review-widget-${targetType}`}>
      <div className={surface}>
        {stage === "prompt" && (
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-medium truncate">{label}</span>
              {aggregate && (
                <span className={cn("text-xs tabular-nums shrink-0", subtle)}>
                  <Star className="inline h-3 w-3 -mt-0.5 mr-0.5 fill-current text-[#C8A661]" />
                  {aggregate}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <div
                className="flex items-center gap-0.5"
                onMouseLeave={() => setHover(0)}
                role="radiogroup"
                aria-label="Rate this analysis"
              >
                {[1, 2, 3, 4, 5].map((n) => {
                  const lit = (hover || picked) >= n;
                  return (
                    <button
                      key={n}
                      type="button"
                      onMouseEnter={() => setHover(n)}
                      onClick={() => onPickStar(n)}
                      className="p-0.5 rounded hover-elevate"
                      aria-label={`${n} star${n === 1 ? "" : "s"}`}
                      data-testid={`star-rate-${n}`}
                    >
                      <Star
                        className={cn(
                          "h-4 w-4 transition-colors",
                          lit ? "fill-[#C8A661] text-[#C8A661]" : isDark ? "text-white/30" : "text-muted-foreground/40",
                        )}
                      />
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={onDismiss}
                className={cn("p-1 rounded hover-elevate", subtle)}
                aria-label="Dismiss"
                data-testid="review-dismiss"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {stage === "expanded" && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Thanks for the rating.</span>
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={cn(
                      "h-3.5 w-3.5",
                      n <= picked ? "fill-[#C8A661] text-[#C8A661]" : isDark ? "text-white/20" : "text-muted-foreground/30",
                    )}
                  />
                ))}
              </div>
            </div>
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value.slice(0, 240))}
              placeholder="What worked or didn't? (optional)"
              maxLength={240}
              className={cn(
                "w-full text-sm px-3 py-2 rounded-md border outline-none focus:ring-2 focus:ring-[#C8A661]/40",
                isDark
                  ? "bg-white/5 border-white/10 placeholder:text-white/35 text-white"
                  : "bg-background border-input placeholder:text-muted-foreground",
              )}
              data-testid="review-comment"
              autoFocus
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => submit.mutate({ rating: picked })}
                className={cn("text-xs px-3 py-1.5 rounded-md font-medium hover-elevate", subtle)}
                disabled={submit.isPending}
                data-testid="review-skip"
              >
                Skip
              </button>
              <button
                type="button"
                onClick={() => submit.mutate({ rating: picked, comment: comment.trim() || undefined })}
                className="text-xs px-3 py-1.5 rounded-md font-bold bg-[#C8A661] text-[#09152B] hover-elevate active-elevate-2 disabled:opacity-50"
                disabled={submit.isPending}
                data-testid="review-submit"
              >
                {submit.isPending ? "Saving…" : "Submit"}
              </button>
            </div>
          </div>
        )}

        {stage === "thanks" && (
          <div className="flex items-center gap-2 text-sm">
            <Check className="h-4 w-4 text-emerald-500" />
            <span>Got it. Your rating helps other operators.</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default PostAnalysisReview;
