import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/queryClient";
import { markLeadCaptured, getClientId } from "@/lib/analytics";
import { useToast } from "@/hooks/use-toast";
import { Mail, CheckCircle2, Loader2, Lock } from "lucide-react";

interface CleanbiLeadCaptureProps {
  address?: string;
  grade?: string;
  score?: number;
  source?: string;
  variant?: "default" | "quota-exhausted";
}

export function CleanbiLeadCapture({ address, grade, score, source, variant = "default" }: CleanbiLeadCaptureProps) {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();

  const captureMutation = useMutation({
    mutationFn: async (payload: { email: string; address?: string; grade?: string; score?: number; source?: string }) => {
      return apiRequest("POST", "/api/cleanbi/lead-capture", { ...payload, clientId: getClientId() });
    },
    onSuccess: (_data, variables) => {
      setSubmitted(true);
      if (variables?.email) markLeadCaptured(variables.email);
      // Stash for the buy-modal so the user doesn't retype their email
      // if they later click "Unlock Full Report".
      try {
        if (variables?.email && typeof window !== "undefined") {
          window.localStorage.setItem("cleanbi:lead_email", variables.email);
        }
      } catch {}
      toast({
        title: "Check your inbox",
        description: "Your copy of this report is on its way.",
      });
    },
    onError: (err: Error) => {
      if (err?.message?.includes("already")) {
        setSubmitted(true);
        if (email) markLeadCaptured(email);
        toast({
          title: "You're already on the list",
          description: "We'll keep you in the loop on grades and updates.",
        });
        return;
      }
      toast({
        title: "Something went wrong",
        description: "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    captureMutation.mutate({
      email,
      address: address || undefined,
      grade,
      score,
      source: source || (variant === "quota-exhausted" ? "cleanbi_lead_gate_quota" : "cleanbi_preview"),
    });
  };

  const headline = variant === "quota-exhausted"
    ? "Out of free previews? Email me the playbook"
    : "Email me a copy of this report";
  const subhead = variant === "quota-exhausted"
    ? "We'll send the grade explainer, the 17-factor breakdown, and what an A-graded location actually looks like."
    : "We'll email the grade + the 17-factor explainer right now. If you don't act on it in 24 hours, we'll send one more email showing the $200K mistake hiding in this address.";

  if (submitted) {
    return (
      <div
        className="rounded-lg border border-[#22C55E]/30 bg-[#22C55E]/10 p-5 text-center"
        data-testid="card-cleanbi-lead-success"
      >
        <CheckCircle2 className="h-6 w-6 text-[#22C55E] mx-auto mb-2" />
        <p className="text-sm font-semibold text-foreground">
          Sent. Check your inbox in the next minute.
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Your copy of this CLEANBI grade is on its way, plus the 17-factor explainer. Unsubscribe with one click anytime.
        </p>
      </div>
    );
  }

  return (
    <div
      className="rounded-lg border border-[#C8A661]/30 bg-gradient-to-br from-[#C8A661]/8 to-[#C8A661]/3 p-5"
      data-testid="card-cleanbi-lead"
    >
      <div className="flex items-start gap-3 mb-4">
        <div className="rounded-md bg-[#C8A661]/20 p-2 flex-shrink-0">
          <Mail className="h-4 w-4 text-[#C8A661]" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C8A661] mb-1">
            Email me my CLEANBI grade
          </p>
          <h3 className="text-base font-semibold text-foreground leading-tight">
            {headline}
          </h3>
          <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
            {subhead}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
        <Input
          type="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="flex-1"
          data-testid="input-cleanbi-lead-email"
          aria-label="Your email address"
        />
        <Button
          type="submit"
          disabled={captureMutation.isPending || !email}
          className="font-semibold whitespace-nowrap"
          style={{ backgroundColor: "#C8A661", color: "#09152B" }}
          data-testid="button-cleanbi-lead-submit"
        >
          {captureMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>Email Me My Report</>
          )}
        </Button>
      </form>

      <p className="text-xs text-muted-foreground mt-3 flex items-center gap-1.5">
        <Lock className="h-3 w-3" />
        We never sell your email. Unsubscribe with one click.
      </p>
    </div>
  );
}

export default CleanbiLeadCapture;
