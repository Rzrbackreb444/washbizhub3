import { useState } from "react";
import { ThumbsUp, ThumbsDown, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/queryClient";

interface BlogFeedbackProps {
  postId: string;
  className?: string;
}

export function BlogFeedback({ postId, className = "" }: BlogFeedbackProps) {
  const [submitted, setSubmitted] = useState<"yes" | "no" | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  const submit = async (helpful: boolean) => {
    if (submitted || pending) return;
    setPending(true);
    setError(false);
    try {
      await apiRequest("POST", `/api/blog/${encodeURIComponent(postId)}/feedback`, { helpful });
      setSubmitted(helpful ? "yes" : "no");
    } catch {
      // Real failure — don't show false-positive thank-you. Let the reader retry.
      setError(true);
    } finally {
      setPending(false);
    }
  };

  return (
    <div
      className={`rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.03] to-transparent px-6 py-5 my-10 ${className}`}
      data-testid="blog-feedback"
    >
      {submitted ? (
        <div className="flex items-center gap-3 text-white/80" data-testid="feedback-thanks">
          <CheckCircle2 className="w-5 h-5 text-[#C8A661] shrink-0" />
          <div className="text-sm">
            {submitted === "yes"
              ? "Thanks — glad this helped. Share it with someone who's hunting."
              : "Thanks for the honest feedback. We'll work to make this better."}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-white font-semibold text-base mb-0.5">Was this helpful?</div>
            <div className="text-white/50 text-xs">
              {error ? "Couldn't save your vote — try again." : "One tap. We use this to decide what to write next."}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => submit(true)}
              disabled={pending}
              className="border-white/15 text-white/80 hover:text-white"
              data-testid="button-feedback-yes"
            >
              <ThumbsUp className="w-4 h-4 mr-2" />
              Yes
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => submit(false)}
              disabled={pending}
              className="border-white/15 text-white/80 hover:text-white"
              data-testid="button-feedback-no"
            >
              <ThumbsDown className="w-4 h-4 mr-2" />
              No
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default BlogFeedback;
