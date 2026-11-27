import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useLocation, Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, MessageSquare, Users, TrendingUp, Pin, Flag, ExternalLink } from "lucide-react";

interface ForumStats {
  totalTopics: number;
  activeUsers: number;
  postsThisMonth: number;
  recentTopics: Array<{
    id: string;
    title: string;
    slug: string;
    authorEmail: string;
    replyCount: number;
    lastActivityAt: string;
    pinned?: boolean;
    flagged?: boolean;
  }>;
}

export default function AdminForum() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();

  const { data, isLoading } = useQuery<ForumStats>({
    queryKey: ["/api/admin/forum/stats"],
    enabled: isAuthenticated && user?.isAdmin,
  });

  if (authLoading) {
    return <div className="flex items-center justify-center h-screen">Loading...</div>;
  }

  if (!isAuthenticated || !user?.isAdmin) {
    setLocation("/");
    return null;
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <Link href="/admin">
        <Button variant="ghost" size="sm" className="mb-4" data-testid="link-back-admin">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Admin
        </Button>
      </Link>

      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
          <MessageSquare className="w-8 h-8 text-[#C8A661]" />
          Forum Moderation
        </h1>
        <p className="text-muted-foreground">Live community discussions, flagged content, and topic management</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Topics</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-topics">
              {isLoading ? "—" : (data?.totalTopics ?? 0)}
            </div>
            <p className="text-xs text-muted-foreground">All-time discussions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users (30d)</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-active-users">
              {isLoading ? "—" : (data?.activeUsers ?? 0)}
            </div>
            <p className="text-xs text-muted-foreground">Posted in last 30 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Posts This Month</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-posts-month">
              {isLoading ? "—" : (data?.postsThisMonth ?? 0)}
            </div>
            <p className="text-xs text-muted-foreground">Engagement velocity</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 flex-wrap">
          <div>
            <CardTitle>Recent Topics</CardTitle>
            <CardDescription>Latest 20 forum discussions — pinned and flagged shown first</CardDescription>
          </div>
          <Link href="/community">
            <Button variant="outline" size="sm" data-testid="button-open-community">
              <ExternalLink className="w-4 h-4 mr-2" />
              Open community
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading…</div>
          ) : !data?.recentTopics?.length ? (
            <div className="text-center py-12 text-muted-foreground">
              <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p className="text-sm">No forum activity yet. Drive your first thread by posting in <Link href="/community"><span className="text-primary underline">/community</span></Link>.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {data.recentTopics.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 p-3 rounded-md border" data-testid={`row-topic-${t.id}`}>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      {t.pinned && <Pin className="w-3.5 h-3.5 text-[#C8A661]" />}
                      {t.flagged && <Flag className="w-3.5 h-3.5 text-destructive" />}
                      <Link href={`/community/topic/${t.slug}`}>
                        <span className="font-medium truncate hover:underline cursor-pointer">{t.title}</span>
                      </Link>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {t.authorEmail} · {t.replyCount} replies · {new Date(t.lastActivityAt).toLocaleDateString()}
                    </div>
                  </div>
                  <Badge variant={t.flagged ? "destructive" : "secondary"}>
                    {t.flagged ? "Flagged" : `${t.replyCount} replies`}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
