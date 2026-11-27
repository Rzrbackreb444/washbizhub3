import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Helmet } from "react-helmet-async";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import {
  FileText,
  BookOpen,
  Loader2,
  ArrowRight,
  Download,
  ShieldCheck,
  ExternalLink,
  Crown,
} from "lucide-react";

interface ReportItem {
  kind: "acquisition_memo" | "report_purchase" | "cleanbi_addon" | "sba_lender_pack" | "landlord_prospectus" | "project_binder";
  id: string;
  label: string;
  address: string;
  status: string;
  purchasedAt: string | null;
  amountCents: number | null;
  url: string;
  pdfUrl: string | null;
}

function fmtDate(s: string | null): string {
  if (!s) return "—";
  try {
    return new Date(s).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return s;
  }
}

function fmtCents(cents: number | null): string {
  if (cents == null) return "";
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

function KindIcon({ kind }: { kind: ReportItem["kind"] }) {
  if (kind === "acquisition_memo") return <BookOpen className="h-5 w-5 text-[#C8A661]" />;
  if (kind === "sba_lender_pack") return <ShieldCheck className="h-5 w-5 text-[#C8A661]" />;
  if (kind === "landlord_prospectus" || kind === "project_binder")
    return <Crown className="h-5 w-5 text-[#C8A661]" />;
  return <FileText className="h-5 w-5 text-[#C8A661]" />;
}

function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  if (s === "ready" || s === "paid" || s === "completed") {
    return (
      <Badge className="bg-green-500/15 text-green-700 dark:text-green-400 border border-green-500/30 no-default-hover-elevate no-default-active-elevate">
        Ready
      </Badge>
    );
  }
  if (s === "pending" || s === "generating" || s === "in_review" || s === "in_queue") {
    const label = s === "in_review" ? "In Review" : s === "in_queue" ? "In Queue" : "Processing";
    return (
      <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 no-default-hover-elevate no-default-active-elevate">
        <Loader2 className="h-3 w-3 mr-1 animate-spin" /> {label}
      </Badge>
    );
  }
  if (s === "delivered") {
    return (
      <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 no-default-hover-elevate no-default-active-elevate">
        Delivered
      </Badge>
    );
  }
  return (
    <Badge className="bg-muted text-muted-foreground border border-border no-default-hover-elevate no-default-active-elevate">
      {status}
    </Badge>
  );
}

export default function MyReportsPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const { data, isLoading, error } = useQuery<{ ok: boolean; items: ReportItem[]; total: number }>({
    queryKey: ["/api/account/my-reports"],
    enabled: isAuthenticated,
  });

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#C8A661]" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <Card className="p-8 max-w-md text-center" data-testid="card-auth-required">
          <Crown className="h-10 w-10 text-[#C8A661] mx-auto mb-3" />
          <p className="font-bold text-lg mb-2">Sign in to view your reports</p>
          <p className="text-sm text-muted-foreground mb-4">
            All your purchases live under your account. Sign in to see your library.
          </p>
          <p className="text-xs text-muted-foreground mb-4">
            Paid anonymously and can't sign in?{" "}
            <Link href="/find-my-purchases" className="text-[#C8A661] underline" data-testid="link-find-purchases">
              Recover by email →
            </Link>
          </p>
          <a href="/sign-in?redirect_url=%2Fmy-reports" data-testid="link-login">
            <Button>Sign in</Button>
          </a>
        </Card>
      </div>
    );
  }

  const items = data?.items || [];

  return (
    <>
      <Helmet>
        <title>My Reports | WashBizHub</title>
        <meta
          name="description"
          content="Your full library of WashBizHub purchases — Acquisition Memos, CLEANBI reports, add-ons, SBA lender packs. Open, download, or re-share any of them."
        />
      </Helmet>

      <main className="min-h-screen bg-background">
        <div className="bg-[#0A1628] text-white">
          <div className="max-w-5xl mx-auto px-6 py-10">
            <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-2">YOUR LIBRARY</p>
            <h1 className="text-3xl md:text-4xl font-bold mb-2" data-testid="heading-my-reports">
              My Reports & Purchases
            </h1>
            <p className="text-white/70 text-sm md:text-base max-w-2xl">
              Every report, memo, add-on and lender pack you've ever purchased — all in one place. Click any item to open it.
            </p>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-6 py-8">
          {/* Action bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="text-sm text-muted-foreground" data-testid="text-total-count">
              {isLoading ? "Loading…" : `${items.length} item${items.length === 1 ? "" : "s"}`}
            </div>
            <div className="flex flex-wrap gap-2">
              <a href="/api/account/export-data" data-testid="link-export-data">
                <Button variant="outline" size="sm" className="gap-1.5">
                  <Download className="h-3.5 w-3.5" />
                  Download all my data
                </Button>
              </a>
              <Link href="/my-memos" data-testid="link-my-memos">
                <Button variant="ghost" size="sm" className="gap-1.5">
                  <BookOpen className="h-3.5 w-3.5" />
                  Memos only
                </Button>
              </Link>
            </div>
          </div>

          {/* Loading */}
          {isLoading && (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-[#C8A661]" />
            </div>
          )}

          {/* Error */}
          {error && !isLoading && (
            <Card className="p-6 border-destructive/40">
              <p className="text-sm text-destructive">
                Couldn't load your reports right now. Please refresh, or{" "}
                <Link href="/find-my-purchases" className="underline">
                  recover by email
                </Link>
                .
              </p>
            </Card>
          )}

          {/* Empty */}
          {!isLoading && !error && items.length === 0 && (
            <Card className="p-10 text-center">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="font-bold text-lg mb-2">No reports yet</p>
              <p className="text-sm text-muted-foreground mb-5 max-w-md mx-auto">
                Your purchased reports, memos, and add-ons will appear here. If you bought something
                anonymously with a different email, recover it below.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Link href="/cleanbi-explorer">
                  <Button>
                    Score an address — free
                    <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                  </Button>
                </Link>
                <Link href="/find-my-purchases">
                  <Button variant="outline">Recover anonymous purchase</Button>
                </Link>
              </div>
            </Card>
          )}

          {/* List */}
          {!isLoading && !error && items.length > 0 && (
            <div className="space-y-3">
              {items.map((item) => (
                <Card
                  key={`${item.kind}-${item.id}`}
                  className="p-4 hover-elevate"
                  data-testid={`card-report-${item.kind}-${item.id}`}
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 mt-0.5">
                      <KindIcon kind={item.kind} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-bold text-sm" data-testid={`text-label-${item.id}`}>
                          {item.label}
                        </span>
                        <StatusBadge status={item.status} />
                        {item.amountCents != null && (
                          <span className="text-xs text-muted-foreground">
                            {fmtCents(item.amountCents)}
                          </span>
                        )}
                      </div>
                      {item.address && (
                        <p
                          className="text-sm text-muted-foreground truncate"
                          title={item.address}
                          data-testid={`text-address-${item.id}`}
                        >
                          {item.address}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">
                        Purchased {fmtDate(item.purchasedAt)}
                      </p>
                    </div>
                    <div className="flex flex-shrink-0 flex-col gap-2 sm:flex-row">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid={`link-open-${item.id}`}
                      >
                        <Button size="sm" className="gap-1.5">
                          Open
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Button>
                      </a>
                      {item.pdfUrl && (
                        <a
                          href={item.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid={`link-pdf-${item.id}`}
                        >
                          <Button size="sm" variant="outline" className="gap-1.5">
                            <Download className="h-3.5 w-3.5" />
                            PDF
                          </Button>
                        </a>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Footer help */}
          <div className="mt-10 text-center text-sm text-muted-foreground">
            Missing something you paid for?{" "}
            <Link href="/find-my-purchases" className="text-[#C8A661] underline" data-testid="link-recover">
              Recover by email →
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
