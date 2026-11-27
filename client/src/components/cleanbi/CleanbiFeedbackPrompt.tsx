import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Star, Check } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { apiRequest, queryClient as defaultQueryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface CleanbiFeedbackPromptProps {
  cityState?: string | null;
  gradeReceived?: string | null;
}

export function CleanbiFeedbackPrompt({ cityState, gradeReceived }: CleanbiFeedbackPromptProps) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [quote, setQuote] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();
  const qc = useQueryClient() ?? defaultQueryClient;

  const submit = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/cleanbi/testimonials", {
        rating,
        quote: quote.trim(),
        displayName: name.trim(),
        email: email.trim() || undefined,
        cityState: cityState || undefined,
        gradeReceived: gradeReceived || undefined,
      });
    },
    onSuccess: () => {
      setSubmitted(true);
      qc.invalidateQueries({ queryKey: ["/api/cleanbi/testimonials"] });
      toast({
        title: "Thanks for your feedback!",
        description:
          rating >= 4
            ? "Your review will appear in our testimonials shortly."
            : "We appreciate the honest feedback.",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Couldn't submit",
        description: err?.message || "Please try again in a moment.",
        variant: "destructive",
      });
    },
  });

  if (submitted) {
    return (
      <Card className="border-emerald-500/30 bg-emerald-500/5" data-testid="card-feedback-thanks">
        <CardContent className="p-5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
            <Check className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <div className="text-sm font-semibold text-foreground">Thanks for the feedback</div>
            <div className="text-xs text-muted-foreground">
              {rating >= 4
                ? "Your review helps other buyers and operators find their next location."
                : "We're always working to improve."}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const expanded = rating > 0;
  const canSubmit = rating > 0 && quote.trim().length >= 12 && name.trim().length >= 2;

  return (
    <Card className="border-border/60" data-testid="card-feedback-prompt">
      <CardContent className="p-5 space-y-4">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-foreground">
            How was your CLEANBI experience?
          </span>
          <div className="flex items-center gap-0.5" data-testid="rating-stars">
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                type="button"
                aria-label={`${s} star${s === 1 ? "" : "s"}`}
                onMouseEnter={() => setHover(s)}
                onMouseLeave={() => setHover(0)}
                onClick={() => setRating(s)}
                className="p-1 hover-elevate rounded"
                data-testid={`button-star-${s}`}
              >
                <Star
                  className={`h-5 w-5 ${
                    s <= (hover || rating)
                      ? "fill-[#C8A661] text-[#C8A661]"
                      : "text-muted-foreground/40"
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        {expanded && (
          <div className="space-y-3 pt-1">
            <Textarea
              placeholder="What stood out? (e.g., 'Saved me from buying a B-grade store in a saturated market')"
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              className="resize-none min-h-[80px] text-sm"
              maxLength={500}
              data-testid="textarea-feedback"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                placeholder="Your name (e.g. Marcus T.)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={64}
                data-testid="input-feedback-name"
              />
              <Input
                placeholder="Email (optional, never displayed)"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                maxLength={255}
                data-testid="input-feedback-email"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground/70">
                Reviews of 4+ stars are featured publicly. Email used only to verify
                your purchase if you bought a report.
              </p>
              <Button
                onClick={() => submit.mutate()}
                disabled={!canSubmit || submit.isPending}
                size="sm"
                className="shrink-0"
                data-testid="button-submit-feedback"
              >
                {submit.isPending ? "Sending…" : "Submit"}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
