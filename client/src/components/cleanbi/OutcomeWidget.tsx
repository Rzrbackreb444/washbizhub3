import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { CheckCircle2, Eye, ShoppingCart, X, Building2, Loader2 } from "lucide-react";

interface Props {
  analysisId?: string;
  reportId?: string;
  address: string;
  score: number;
  grade: string;
  userEmail?: string;
}

type Status = "considering" | "bought" | "passed" | "operating" | "abandoned";

const STATUS_OPTIONS: Array<{ value: Status; label: string; icon: any; color: string }> = [
  { value: "considering", label: "Still evaluating", icon: Eye, color: "#3B82F6" },
  { value: "bought", label: "I bought it", icon: ShoppingCart, color: "#22C55E" },
  { value: "passed", label: "Passed on it", icon: X, color: "#6B7280" },
  { value: "operating", label: "Already operating", icon: Building2, color: "#C8A661" },
];

export function OutcomeWidget({ analysisId, reportId, address, score, grade, userEmail }: Props) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<Status | null>(null);
  const [email, setEmail] = useState(userEmail || "");
  const [showActuals, setShowActuals] = useState(false);
  const [tpd, setTpd] = useState("");
  const [revenue, setRevenue] = useState("");
  const [notes, setNotes] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const queryKey = ["/api/cleanbi-explorer/outcomes/lookup", analysisId, reportId];
  // Lookup response is intentionally minimal (id/status/createdAt) — see
  // security note in server route. We only need `status` to drive the
  // already-submitted UI state.
  const lookup = useQuery<{ outcome: { status: Status; id: string; createdAt: string } | null }>({
    queryKey,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (analysisId) params.set("analysisId", analysisId);
      if (reportId) params.set("reportId", reportId);
      if (params.toString().length === 0) return { outcome: null };
      const res = await fetch(`/api/cleanbi-explorer/outcomes/lookup?${params.toString()}`, { credentials: "include" });
      if (!res.ok) return { outcome: null };
      return res.json();
    },
    enabled: !!(analysisId || reportId),
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (lookup.data?.outcome?.status) {
      setSelected(lookup.data.outcome.status);
      setSubmitted(true);
    }
  }, [lookup.data?.outcome?.status]);

  const submit = useMutation({
    mutationFn: async (payload: any) => {
      return await apiRequest("POST", "/api/cleanbi-explorer/outcomes", payload);
    },
    onSuccess: () => {
      setSubmitted(true);
      queryClient.invalidateQueries({ queryKey });
      toast({ title: "Thanks — recorded", description: "This helps us make CLEANBI smarter for everyone." });
    },
    onError: (err: any) => {
      toast({ title: "Couldn't save", description: err?.message || "Try again in a moment.", variant: "destructive" });
    },
  });

  const handleQuickSelect = (status: Status) => {
    setSelected(status);
    if (status === "operating") {
      setShowActuals(true);
      return;
    }
    if (!email && !userEmail) {
      // No email means we still submit anonymously — just need analysisId/reportId for tracking
    }
    submit.mutate({
      analysisId,
      reportId,
      address,
      score,
      grade,
      status,
      email: email || undefined,
      source: "widget",
    });
  };

  const handleActualsSubmit = () => {
    submit.mutate({
      analysisId,
      reportId,
      address,
      score,
      grade,
      status: "operating",
      email: email || undefined,
      reportedTpd: tpd || undefined,
      reportedRevenue: revenue || undefined,
      reportedNotes: notes || undefined,
      source: "widget",
    });
  };

  if (submitted && !showActuals) {
    return (
      <Card className="border-border/60" data-testid="card-outcome-recorded">
        <CardContent className="py-4 flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground">Thanks — outcome recorded</p>
            <p className="text-xs text-muted-foreground">
              Status: <span className="font-medium">{STATUS_OPTIONS.find(s => s.value === selected)?.label}</span>
              {" · "}You can update this anytime by re-running the analysis.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/60" data-testid="card-outcome-widget">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <span>What did you do with this analysis?</span>
          <Badge variant="outline" className="ml-auto text-[9px] border-0" style={{ backgroundColor: "rgba(43,181,178,0.12)", color: "#2BB5B2" }}>
            Helps us improve
          </Badge>
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Honest feedback — we use this to keep CLEANBI's predictions accurate. Takes 5 seconds.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {!showActuals ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {STATUS_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isSelected = selected === opt.value;
              return (
                <Button
                  key={opt.value}
                  variant="outline"
                  size="sm"
                  className="flex flex-col gap-1 h-auto py-3"
                  style={isSelected ? { borderColor: opt.color, backgroundColor: `${opt.color}10` } : undefined}
                  onClick={() => handleQuickSelect(opt.value)}
                  disabled={submit.isPending}
                  data-testid={`button-outcome-${opt.value}`}
                >
                  {submit.isPending && selected === opt.value ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Icon className="h-4 w-4" style={{ color: opt.color }} />
                  )}
                  <span className="text-xs font-medium leading-tight text-center">{opt.label}</span>
                </Button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="outcome-tpd" className="text-xs">Actual Turns/Day</Label>
                <Input
                  id="outcome-tpd"
                  type="number"
                  step="0.1"
                  placeholder="e.g. 4.2"
                  value={tpd}
                  onChange={(e) => setTpd(e.target.value)}
                  data-testid="input-outcome-tpd"
                />
              </div>
              <div>
                <Label htmlFor="outcome-revenue" className="text-xs">Annual Revenue ($)</Label>
                <Input
                  id="outcome-revenue"
                  type="number"
                  placeholder="e.g. 280000"
                  value={revenue}
                  onChange={(e) => setRevenue(e.target.value)}
                  data-testid="input-outcome-revenue"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="outcome-notes" className="text-xs">Notes (optional)</Label>
              <Input
                id="outcome-notes"
                placeholder="Anything that surprised you about this location?"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                data-testid="input-outcome-notes"
              />
            </div>
            {!userEmail && (
              <div>
                <Label htmlFor="outcome-email" className="text-xs">Your email (so we can follow up later)</Label>
                <Input
                  id="outcome-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  data-testid="input-outcome-email"
                />
              </div>
            )}
            <div className="flex gap-2">
              <Button onClick={handleActualsSubmit} disabled={submit.isPending} data-testid="button-submit-outcome">
                {submit.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Submit
              </Button>
              <Button variant="ghost" onClick={() => { setShowActuals(false); setSelected(null); }} data-testid="button-cancel-outcome">
                Cancel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
