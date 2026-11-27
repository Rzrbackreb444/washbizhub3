import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, Send, Eye } from "lucide-react";

interface SegmentsResponse {
  segments: Record<string, number>;
  generatedAt: string;
}

interface SendResponse {
  ok: boolean;
  sent: number;
  skipped: number;
  errors: number;
  total: number;
  dryRun: boolean;
}

const SEGMENT_LABELS: Record<string, string> = {
  all_users: "All registered users",
  free_scorers_no_purchase: "Free CLEANBI scorers — never purchased",
  churned_pro: "Churned Pro (canceled / past-due)",
  anon_purchasers: "Anonymous purchasers (paid but no account)",
};

export default function AdminBlastPage() {
  const { toast } = useToast();
  const [segment, setSegment] = useState<string>("free_scorers_no_purchase");
  const [subject, setSubject] = useState("");
  const [bodyHtml, setBodyHtml] = useState("");
  const [slug, setSlug] = useState("");

  const { data: segments, isLoading: segLoading } = useQuery<SegmentsResponse>({
    queryKey: ["/api/admin/blast/segments"],
    refetchInterval: 60_000,
  });

  const sendMutation = useMutation<SendResponse, Error, { dryRun: boolean }>({
    mutationFn: async ({ dryRun }) => {
      const res = await apiRequest("POST", "/api/admin/blast/send", {
        segment, subject, bodyHtml, slug, dryRun,
      });
      return res.json();
    },
    onSuccess: (data) => {
      toast({
        title: data.dryRun ? "Dry run complete" : "Blast sent",
        description: `${data.sent} sent · ${data.skipped} skipped · ${data.errors} errors (of ${data.total} candidates)`,
      });
    },
    onError: (err: any) => {
      toast({ title: "Blast failed", description: err?.message || "Unknown error", variant: "destructive" });
    },
  });

  const segmentCount = segments?.segments?.[segment] ?? 0;
  const canSend = !!subject && !!bodyHtml && !!slug && segmentCount > 0 && !sendMutation.isPending;

  return (
    <div className="container max-w-4xl py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold mb-1">Re-engagement Blast</h1>
        <p className="text-sm text-muted-foreground">
          Compose + send a one-off email to a behavioral segment. Idempotent per slug — recipients only get one copy even on re-run.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Audience</CardTitle>
          <CardDescription>Segment counts auto-refresh every 60s</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(SEGMENT_LABELS).map(([id, label]) => (
              <div key={id} className="flex items-center justify-between rounded-md border border-border p-3">
                <span className="text-xs text-muted-foreground">{label}</span>
                <Badge variant="outline" data-testid={`badge-segment-${id}`}>
                  {segLoading ? "…" : (segments?.segments?.[id] ?? 0).toLocaleString()}
                </Badge>
              </div>
            ))}
          </div>

          <div>
            <Label htmlFor="segment-select">Send to</Label>
            <Select value={segment} onValueChange={setSegment}>
              <SelectTrigger id="segment-select" data-testid="select-segment">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(SEGMENT_LABELS).map(([id, label]) => (
                  <SelectItem key={id} value={id}>
                    {label} ({(segments?.segments?.[id] ?? 0).toLocaleString()})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Compose</CardTitle>
          <CardDescription>HTML body is wrapped in WashBizHub branding + unsubscribe footer automatically</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="slug">Campaign slug</Label>
            <Input
              id="slug"
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))}
              placeholder="may-2026-relaunch"
              maxLength={64}
              data-testid="input-blast-slug"
            />
            <p className="text-xs text-muted-foreground mt-1">a-z 0-9 _ - · Used for idempotency. Re-runs with same slug skip already-sent recipients.</p>
          </div>
          <div>
            <Label htmlFor="subject">Subject</Label>
            <Input
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={120}
              data-testid="input-blast-subject"
            />
          </div>
          <div>
            <Label htmlFor="body">Body (HTML)</Label>
            <Textarea
              id="body"
              value={bodyHtml}
              onChange={(e) => setBodyHtml(e.target.value)}
              rows={12}
              placeholder={"<p>Hi —</p>\n<p>We just shipped …</p>\n<p><a href=\"https://washbizhub.com\">Take a look →</a></p>"}
              data-testid="textarea-blast-body"
            />
          </div>

          <div className="rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3 text-xs flex gap-2 items-start">
            <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
            <div>
              <strong>Heads up:</strong> Selected segment has <strong>{segmentCount.toLocaleString()}</strong> candidates.
              Send is rate-limited to ~25/sec. Plan for ~{Math.ceil(segmentCount / 25)}s of run time.
              Always run a dry run first.
            </div>
          </div>

          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              disabled={!canSend}
              onClick={() => sendMutation.mutate({ dryRun: true })}
              data-testid="button-blast-dryrun"
            >
              <Eye className="h-4 w-4 mr-2" /> Dry run
            </Button>
            <Button
              variant="default"
              disabled={!canSend}
              onClick={() => {
                if (!confirm(`Send to ${segmentCount.toLocaleString()} recipients in segment "${segment}"?`)) return;
                sendMutation.mutate({ dryRun: false });
              }}
              data-testid="button-blast-send"
            >
              <Send className="h-4 w-4 mr-2" /> Send blast
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
