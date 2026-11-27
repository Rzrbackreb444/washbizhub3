import { useState } from "react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, RefreshCw, ExternalLink, Check, X, MapPin, DollarSign,
  Sparkles, Building2, AlertTriangle,
} from "lucide-react";

interface ScoutListing {
  id: string;
  title: string;
  description: string;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  price: string | null;
  sellerName: string;
  sourceUrl: string | null;
  cleanbiScore: number | null;
  cleanbiGrade: string | null;
  createdAt: string;
  scoutRunId: string | null;
}

interface QueueResponse {
  summary: {
    totalPending: number;
    gradeA: number;
    gradeB: number;
    gradeC: number;
    lastScan: string | null;
  };
  listings: ScoutListing[];
}

const QUEUE_KEY = ["/api/admin/listings-scout/queue"];

function GradeBadge({ grade, score }: { grade: string | null; score: number | null }) {
  if (!grade) return <Badge variant="outline" className="text-xs">No score</Badge>;
  const tone =
    grade === "A" ? "bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/30" :
    grade === "B" ? "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30" :
    grade === "C" ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30" :
    "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30";
  return (
    <Badge variant="outline" className={`${tone} text-xs font-medium`} data-testid={`badge-grade-${grade}`}>
      {grade} · {score ?? "—"}
    </Badge>
  );
}

function formatPrice(p: string | null): string {
  if (!p) return "Price not listed";
  const n = Number(p);
  if (!Number.isFinite(n) || n <= 0) return "Price not listed";
  return `$${n.toLocaleString()}`;
}

function formatRelative(iso: string | null): string {
  if (!iso) return "never";
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const min = Math.floor(diff / 60000);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.floor(hr / 24)}d ago`;
}

export default function ListingsScoutPage() {
  const { toast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data, isLoading, refetch } = useQuery<QueueResponse>({ queryKey: QUEUE_KEY });

  const runScan = useMutation({
    mutationFn: () => apiRequest("POST", "/api/admin/listings-scout/run-now", {}),
    onSuccess: () => {
      toast({ title: "Scan started", description: "New listings will appear here in ~60 seconds." });
      setTimeout(() => queryClient.invalidateQueries({ queryKey: QUEUE_KEY }), 60_000);
    },
    onError: (err: any) => toast({ title: "Scan failed", description: err?.message || "Try again", variant: "destructive" }),
  });

  const approve = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/admin/listings-scout/${id}/approve`, {}),
    onMutate: (id) => setBusyId(id),
    onSettled: () => setBusyId(null),
    onSuccess: () => {
      toast({ title: "Approved", description: "Listing is now live in the marketplace." });
      queryClient.invalidateQueries({ queryKey: QUEUE_KEY });
    },
    onError: (err: any) => toast({ title: "Approve failed", description: err?.message || "Try again", variant: "destructive" }),
  });

  const reject = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/admin/listings-scout/${id}/reject`, { reason: "Admin rejected from scout queue" }),
    onMutate: (id) => setBusyId(id),
    onSettled: () => setBusyId(null),
    onSuccess: () => {
      toast({ title: "Rejected" });
      queryClient.invalidateQueries({ queryKey: QUEUE_KEY });
    },
    onError: (err: any) => toast({ title: "Reject failed", description: err?.message || "Try again", variant: "destructive" }),
  });

  const summary = data?.summary;
  const listings = data?.listings ?? [];

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
        <div>
          <Link href="/admin" data-testid="link-back-admin">
            <Button variant="ghost" size="sm" className="mb-2">
              <ArrowLeft className="w-4 h-4 mr-1" /> Back to Admin
            </Button>
          </Link>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Sparkles className="w-7 h-7 text-primary" />
            Listings Scout
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            AI agent finds for-sale laundromats every 6 hours, pre-scores them with CLEANBI, and queues them here for your approval.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => refetch()} data-testid="button-refresh">
            <RefreshCw className="w-4 h-4 mr-1" /> Refresh
          </Button>
          <Button onClick={() => runScan.mutate()} disabled={runScan.isPending} data-testid="button-run-scan">
            <Sparkles className="w-4 h-4 mr-1" />
            {runScan.isPending ? "Starting…" : "Run Scan Now"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        <Card><CardContent className="p-4">
          <div className="text-xs text-muted-foreground">Pending review</div>
          <div className="text-2xl font-bold" data-testid="stat-pending">{summary?.totalPending ?? "—"}</div>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="text-xs text-muted-foreground">Grade A</div>
          <div className="text-2xl font-bold text-green-600 dark:text-green-400">{summary?.gradeA ?? "—"}</div>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="text-xs text-muted-foreground">Grade B</div>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{summary?.gradeB ?? "—"}</div>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="text-xs text-muted-foreground">Grade C</div>
          <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">{summary?.gradeC ?? "—"}</div>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="text-xs text-muted-foreground">Last find</div>
          <div className="text-lg font-semibold">{formatRelative(summary?.lastScan ?? null)}</div>
        </CardContent></Card>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map(i => <Skeleton key={i} className="h-32 w-full" />)}
        </div>
      ) : listings.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Building2 className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
            <h3 className="font-semibold mb-1">Queue is empty</h3>
            <p className="text-sm text-muted-foreground mb-4">
              No pending scouted listings. The next automated scan runs every 6 hours, or trigger one now.
            </p>
            <Button onClick={() => runScan.mutate()} disabled={runScan.isPending}>
              <Sparkles className="w-4 h-4 mr-1" /> Run Scan Now
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {listings.map(l => (
            <Card key={l.id} className="hover-elevate" data-testid={`card-listing-${l.id}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1.5">
                      <GradeBadge grade={l.cleanbiGrade} score={l.cleanbiScore} />
                      <Badge variant="secondary" className="text-xs">
                        <MapPin className="w-3 h-3 mr-1" />
                        {l.city || "—"}{l.state ? `, ${l.state}` : ""}{l.zipCode ? ` ${l.zipCode}` : ""}
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        <DollarSign className="w-3 h-3 mr-1" />
                        {formatPrice(l.price)}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{formatRelative(l.createdAt)}</span>
                    </div>
                    <h3 className="font-semibold leading-tight" data-testid={`text-title-${l.id}`}>{l.title}</h3>
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-3">{l.description}</p>
                    {l.sourceUrl && (
                      <a
                        href={l.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-2"
                        data-testid={`link-source-${l.id}`}
                      >
                        <ExternalLink className="w-3 h-3" /> View original listing
                      </a>
                    )}
                    {!l.cleanbiScore && (
                      <div className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 mt-2">
                        <AlertTriangle className="w-3 h-3" /> CLEANBI score unavailable — verify location before approving
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-2 shrink-0">
                    <Button
                      size="sm"
                      onClick={() => approve.mutate(l.id)}
                      disabled={busyId === l.id}
                      data-testid={`button-approve-${l.id}`}
                    >
                      <Check className="w-4 h-4 mr-1" /> Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => reject.mutate(l.id)}
                      disabled={busyId === l.id}
                      data-testid={`button-reject-${l.id}`}
                    >
                      <X className="w-4 h-4 mr-1" /> Reject
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
