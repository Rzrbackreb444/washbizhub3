import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useLocation, Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, GraduationCap, BookOpen, Users, DollarSign, ExternalLink, FileText, Award } from "lucide-react";

interface AcademyStats {
  doctrineEnrolled: number;
  forensicEnrolled: number;
  totalRevenue: number;
  recentEnrollments: Array<{ email: string; product: string; date: string }>;
}

const ACADEMY_MODULES = [
  { id: "doctrine", title: "Doctrine Academy", price: 499, route: "/doctrine-academy", chapters: 12, value: "Includes 1 yr of Pro ($1,490 value)", color: "from-amber-600/20 to-amber-500/5" },
  { id: "forensic", title: "Forensic Investor Academy", price: 499, route: "/forensic-investor-academy", chapters: 8, value: "Deep underwriting + due diligence", color: "from-cyan-600/20 to-cyan-500/5" },
];

export default function AdminCourses() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();

  const { data: stats } = useQuery<AcademyStats>({
    queryKey: ["/api/admin/academy/stats"],
    enabled: isAuthenticated && user?.isAdmin,
  });

  if (authLoading) {
    return <div className="flex items-center justify-center h-screen">Loading...</div>;
  }

  if (!isAuthenticated || !user?.isAdmin) {
    setLocation("/");
    return null;
  }

  const totalEnrolled = (stats?.doctrineEnrolled || 0) + (stats?.forensicEnrolled || 0);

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
          <GraduationCap className="w-8 h-8 text-[#C8A661]" />
          Academy & Courses
        </h1>
        <p className="text-muted-foreground">Manage Doctrine Academy and Forensic Investor Academy enrollments</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Enrolled</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-enrolled">{totalEnrolled}</div>
            <p className="text-xs text-muted-foreground">Across all academies</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Course Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-course-revenue">
              ${stats?.totalRevenue?.toLocaleString() || "0"}
            </div>
            <p className="text-xs text-muted-foreground">Lifetime academy sales</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Modules</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{ACADEMY_MODULES.length}</div>
            <p className="text-xs text-muted-foreground">{ACADEMY_MODULES.reduce((s, m) => s + m.chapters, 0)} total chapters</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 mb-8">
        {ACADEMY_MODULES.map((m) => {
          const enrolled = m.id === "doctrine" ? (stats?.doctrineEnrolled || 0) : (stats?.forensicEnrolled || 0);
          return (
            <Card key={m.id} className={`overflow-hidden bg-gradient-to-br ${m.color} border-2`} data-testid={`card-academy-${m.id}`}>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <CardTitle className="flex items-center gap-2">
                      <Award className="w-5 h-5 text-[#C8A661]" />
                      {m.title}
                    </CardTitle>
                    <CardDescription className="mt-1">{m.value}</CardDescription>
                  </div>
                  <Badge variant="default" className="bg-[#C8A661] text-[#0A1628] shrink-0">${m.price}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Enrolled</p>
                    <p className="text-2xl font-bold" data-testid={`text-enrolled-${m.id}`}>{enrolled}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Chapters</p>
                    <p className="text-2xl font-bold">{m.chapters}</p>
                  </div>
                </div>
                <Link href={m.route}>
                  <Button variant="outline" size="sm" className="w-full" data-testid={`button-view-${m.id}`}>
                    <ExternalLink className="w-4 h-4 mr-2" />
                    View public page
                  </Button>
                </Link>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Enrollments</CardTitle>
          <CardDescription>Last 20 academy purchases</CardDescription>
        </CardHeader>
        <CardContent>
          {!stats?.recentEnrollments?.length ? (
            <div className="text-center py-12 text-muted-foreground">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="text-sm">No enrollments yet — share your academy pages to drive first sales.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {stats.recentEnrollments.map((e, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-md border" data-testid={`row-enrollment-${i}`}>
                  <div className="min-w-0">
                    <div className="font-medium truncate">{e.email}</div>
                    <div className="text-sm text-muted-foreground">{e.product}</div>
                  </div>
                  <Badge variant="secondary">{new Date(e.date).toLocaleDateString()}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
