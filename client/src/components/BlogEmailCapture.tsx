import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { markLeadCaptured, getClientId } from "@/lib/analytics";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Download, Mail, Lock, CheckCircle2, Loader2, Sparkles } from "lucide-react";

interface BlogEmailCaptureProps {
  guideName?: string;
  guideDescription?: string;
  blogSlug?: string;
  className?: string;
}

const DEFAULT_GUIDE_NAME = "The Ultimate Laundromat Startup Checklist";
const DEFAULT_GUIDE_DESCRIPTION = "47-point checklist covering location analysis, equipment selection, financing, licensing, and first-year operations. Used by 2,000+ aspiring laundromat owners.";

const BULLET_POINTS = [
  "Step-by-step startup roadmap",
  "Equipment cost breakdown by store size",
  "Licensing requirements for all 50 states",
];

export function BlogEmailCapture({
  guideName = DEFAULT_GUIDE_NAME,
  guideDescription = DEFAULT_GUIDE_DESCRIPTION,
  blogSlug,
  className = "",
}: BlogEmailCaptureProps) {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const subscribeMutation = useMutation({
    mutationFn: async (emailValue: string) => {
      const res = await apiRequest("POST", "/api/email-subscribe", {
        email: emailValue,
        firstName: "",
        source: "blog-lead-magnet",
        metadata: { guideName, blogSlug },
        clientId: getClientId(),
      });
      const json = await res.json();
      markLeadCaptured(emailValue);
      return json;
    },
    onSuccess: () => {
      setSubmitted(true);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    subscribeMutation.mutate(email);
  };

  if (submitted) {
    return (
      <div
        className={`rounded-xl p-8 text-center ${className}`}
        style={{
          background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)",
          border: "1px solid rgba(200,166,97,0.3)",
        }}
      >
        <CheckCircle2 className="w-12 h-12 text-green-400 mx-auto mb-3" />
        <h3
          className="text-xl font-bold text-white mb-2"
          data-testid="text-capture-success"
        >
          Check your email!
        </h3>
        <p className="text-white/60 text-sm">
          Your free copy of <span className="text-[#C8A661] font-medium">{guideName}</span> is on its way.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl overflow-visible ${className}`}
      style={{
        background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)",
        border: "1px solid rgba(200,166,97,0.3)",
      }}
    >
      <div className="p-6 md:p-8">
        <div className="flex items-center gap-2 mb-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest text-[#C8A661] bg-[#C8A661]/10 border border-[#C8A661]/20">
            <Sparkles className="w-3 h-3" />
            Free Download
          </span>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Download className="w-5 h-5 text-[#C8A661]" />
              <h3 className="text-lg md:text-xl font-bold text-[#C8A661]">
                {guideName}
              </h3>
            </div>
            <p className="text-white/60 text-sm mb-4 leading-relaxed">
              {guideDescription}
            </p>
            <div className="space-y-2.5">
              {BULLET_POINTS.map((point, i) => (
                <div key={i} className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#C8A661] shrink-0" />
                  <span className="text-white/80 text-sm">{point}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:w-[320px] shrink-0">
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  required
                  className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-white/30"
                  data-testid="input-email-capture"
                />
              </div>
              <Button
                type="submit"
                disabled={subscribeMutation.isPending || !email}
                className="w-full bg-[#C8A661] text-[#1a1a2e] font-semibold gap-2"
                data-testid="button-download-guide"
              >
                {subscribeMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    Download Free Guide
                  </>
                )}
              </Button>
              <div className="flex items-center justify-center gap-1.5 pt-1">
                <Lock className="w-3 h-3 text-white/25" />
                <span className="text-white/25 text-xs">
                  We respect your privacy. Unsubscribe anytime.
                </span>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default BlogEmailCapture;
