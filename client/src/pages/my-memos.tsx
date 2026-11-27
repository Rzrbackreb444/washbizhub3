import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Helmet } from "react-helmet-async";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import {
  BookOpen,
  Loader2,
  ArrowRight,
  Download,
  AlertTriangle,
  Plus,
  Crown,
} from "lucide-react";

interface MemoListItem {
  slug: string;
  address: string;
  status: "pending" | "generating" | "ready" | "failed";
  score: number | null;
  grade: string | null;
  createdAt: string;
  generatedAt: string | null;
}

function fmtDate(s: string | null): string {
  if (!s) return "—";
  try {
    return new Date(s).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return s;
  }
}

function StatusBadge({ status }: { status: MemoListItem["status"] }) {
  if (status === "ready") {
    return <Badge className="bg-green-500/15 text-green-700 dark:text-green-400 border border-green-500/30 no-default-hover-elevate no-default-active-elevate">Ready</Badge>;
  }
  if (status === "generating" || status === "pending") {
    return <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 no-default-hover-elevate no-default-active-elevate"><Loader2 className="h-3 w-3 mr-1 animate-spin" /> Generating</Badge>;
  }
  return <Badge className="bg-red-500/15 text-red-700 dark:text-red-400 border border-red-500/30 no-default-hover-elevate no-default-active-elevate">Failed</Badge>;
}

export default function MyMemosPage() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const { data: memos, isLoading, error } = useQuery<MemoListItem[]>({
    queryKey: ["/api/acquisition-memo-list/mine"],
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
          <p className="font-bold text-lg mb-2">Sign in to view your memos</p>
          <p className="text-sm text-muted-foreground mb-4">
            Acquisition Memos are stored under your account. Sign in to see your library.
          </p>
          <a href="/sign-in?redirect_url=%2Fmy-memos" data-testid="link-login">
            <Button>Sign in</Button>
          </a>
        </Card>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>My Acquisition Memos | WashBizHub</title>
        <meta name="description" content="Your library of WashBizHub Acquisition Memos. View, download, and re-share any memo you've generated." />
      </Helmet>

      <main className="min-h-screen bg-background">
        <div className="bg-[#0A1628] text-white">
          <div className="max-w-5xl mx-auto px-6 py-10">
            <p className="text-xs font-bold tracking-widest text-[#C8A661] mb-2">YOUR LIBRARY</p>
            <h1 className="text-3xl md:text-4xl font-bold mb-2" data-testid="heading-my-memos">My Acquisition Memos</h1>
            <p className="text-white/70 text-sm md:text-base max-w-2xl">
              Every memo you've generated. Click any to view, download, share with lenders, or re-email the PDF.
            </p>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-6 py-8">
          {isLoading && (
            <div className="flex items-center justify-center py-16" data-testid="state-loading">
              <Loader2 className="h-8 w-8 animate-spin text-[#C8A661]" />
            </div>
          )}

          {error && (
            <Card className="p-8 text-center" data-testid="card-error">
              <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto mb-3" />
              <p className="font-bold mb-2">Couldn't load your memos</p>
              <p className="text-sm text-muted-foreground">{(error as Error).message}</p>
            </Card>
          )}

          {!isLoading && !error && (!memos || memos.length === 0) && (
            <Card className="p-10 text-center" data-testid="card-empty">
              <BookOpen className="h-12 w-12 text-[#C8A661] mx-auto mb-4" />
              <p className="font-bold text-xl mb-2">No memos yet</p>
              <p className="text-sm text-muted-foreground mb-5 max-w-md mx-auto">
                Generate your first investment-grade Acquisition Memo for any laundromat address. 15 sections, delivered as a PDF in 60–90 seconds.
              </p>
              <div className="flex flex-wrap gap-3 justify-center">
                <Link href="/acquisition-memo-demo">
                  <Button variant="outline" data-testid="button-see-demo">
                    See a demo
                  </Button>
                </Link>
                <Link href="/cleanbi-explorer">
                  <Button className="bg-[#C8A661] text-[#0A1628] hover:bg-[#B89651]" data-testid="button-generate-first">
                    <Plus className="h-4 w-4 mr-2" /> Generate your first
                  </Button>
                </Link>
              </div>
            </Card>
          )}

          {memos && memos.length > 0 && (
            <div className="space-y-3">
              {memos.map((memo) => (
                <Card
                  key={memo.slug}
                  className="hover-elevate"
                  data-testid={`card-memo-${memo.slug}`}
                >
                  <CardContent className="p-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                          <StatusBadge status={memo.status} />
                          {memo.status === "ready" && memo.grade && (
                            <Badge variant="outline" className="font-bold no-default-hover-elevate no-default-active-elevate">
                              Grade {memo.grade} · {memo.score}/100
                            </Badge>
                          )}
                        </div>
                        <p className="font-semibold truncate" data-testid={`text-address-${memo.slug}`}>
                          {memo.address}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Created {fmtDate(memo.createdAt)}
                          {memo.generatedAt && memo.status === "ready" && (
                            <> · Ready {fmtDate(memo.generatedAt)}</>
                          )}
                        </p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        {memo.status === "ready" && (
                          <a
                            href={`/api/acquisition-memo/${memo.slug}/pdf`}
                            target="_blank"
                            rel="noreferrer"
                            data-testid={`link-pdf-${memo.slug}`}
                          >
                            <Button variant="outline" size="sm">
                              <Download className="h-4 w-4 mr-1.5" /> PDF
                            </Button>
                          </a>
                        )}
                        <Link href={`/acquisition-memo/${memo.slug}`}>
                          <Button
                            size="sm"
                            className="bg-[#C8A661] text-[#0A1628] hover:bg-[#B89651]"
                            data-testid={`button-view-${memo.slug}`}
                          >
                            View <ArrowRight className="h-4 w-4 ml-1.5" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}

              <div className="pt-4 text-center">
                <Link href="/cleanbi-explorer">
                  <Button variant="outline" data-testid="button-generate-another">
                    <Plus className="h-4 w-4 mr-2" /> Generate another memo
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
