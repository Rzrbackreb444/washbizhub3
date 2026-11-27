import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ThumbsUp, ThumbsDown, CheckCircle2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface ToolFeedbackWidgetProps {
  toolSlug: string;
  toolName?: string;
  className?: string;
}

function getSessionId(): string {
  let sid = localStorage.getItem("wbh_session_id");
  if (!sid) {
    sid = crypto.randomUUID();
    localStorage.setItem("wbh_session_id", sid);
  }
  return sid;
}

export function ToolFeedbackWidget({ toolSlug, toolName, className = "" }: ToolFeedbackWidgetProps) {
  const [voted, setVoted] = useState<boolean | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(`wbh_feedback_${toolSlug}`);
      if (stored !== null) setVoted(stored === "true");
    } catch {}
  }, [toolSlug]);

  const { data: stats } = useQuery<{ helpful: number; total: number }>({
    queryKey: [`/api/tool-feedback/stats?toolSlug=${encodeURIComponent(toolSlug)}`],
    enabled: !!toolSlug,
  });

  const feedbackMutation = useMutation({
    mutationFn: async (helpful: boolean) => {
      return apiRequest("POST", "/api/tool-feedback", {
        toolSlug,
        helpful,
        sessionId: getSessionId(),
      });
    },
    onSuccess: (_, helpful) => {
      setVoted(helpful);
      try { localStorage.setItem(`wbh_feedback_${toolSlug}`, String(helpful)); } catch {}
    },
  });

  if (voted !== null) {
    const pct = stats && stats.total > 0 ? Math.round((stats.helpful / stats.total) * 100) : null;
    return (
      <div className={`flex flex-col items-center gap-2 py-6 ${className}`} data-testid="section-tool-feedback">
        <div className="flex items-center gap-2 text-[#C8A661]">
          <CheckCircle2 className="w-5 h-5" />
          <span className="text-sm font-medium">Thanks for your feedback!</span>
        </div>
        {pct !== null && stats!.total >= 3 && (
          <p className="text-muted-foreground text-xs">
            {pct}% of {stats!.total.toLocaleString()} users found {toolName || "this tool"} helpful
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-center gap-3 py-6 ${className}`} data-testid="section-tool-feedback">
      <p className="text-foreground text-sm font-medium">
        Was {toolName || "this tool"} helpful?
      </p>
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={() => feedbackMutation.mutate(true)}
          disabled={feedbackMutation.isPending}
          data-testid="button-feedback-yes"
        >
          <ThumbsUp className="w-4 h-4" />
          Yes
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={() => feedbackMutation.mutate(false)}
          disabled={feedbackMutation.isPending}
          data-testid="button-feedback-no"
        >
          <ThumbsDown className="w-4 h-4" />
          Not really
        </Button>
      </div>
      {stats && stats.total >= 5 && (
        <p className="text-muted-foreground text-xs">
          {Math.round((stats.helpful / stats.total) * 100)}% found this helpful
        </p>
      )}
    </div>
  );
}
