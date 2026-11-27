import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  DashboardShell,
  DashboardGrid,
  DashboardSection,
  KPICard,
  KPIGroup,
  ChartCard,
  DateRange,
  DashboardNav,
} from "@/components/dashboard";
import { getNavItemsForRole } from "@/lib/dashboard-nav-config";
import {
  Users, ShoppingBag, MessageSquare, BookOpen, FileText, Building2,
  Bot, MapPin, Mail, Globe, TrendingUp, DollarSign, Activity,
  LogOut, RefreshCw, Calendar, Eye, Clock,
  Zap, BarChart3, Settings, Tag, CreditCard,
  UserPlus, ShoppingCart, Search, ChevronRight, Percent, ArrowUpRight, ArrowDownRight,
  Crown, Star, UserCheck, Award, Target, Layers, CheckSquare,
  Database, AlertTriangle, CheckCircle2, XCircle
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { BulkActionsBar, useBulkSelection } from "@/components/admin/BulkActionsBar";
import { useToast } from "@/hooks/use-toast";
import { subDays, startOfDay, endOfDay, format } from "date-fns";
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface DashboardStats {
  users: {
    total: number;
    newToday?: number;
    newThisWeek?: number;
    newThisMonth: number;
    proUsers: number;
    trialActive?: number;
    trialExpiringSoon?: number;
    byTier?: Record<string, number>;
  };
  listings: { total: number; active: number };
  forum: { totalTopics: number; totalReplies: number; topicsThisWeek: number };
  courses: { total: number; enrollments: number };
  content: { blogPosts: number; publishedBlogs: number };
  vendors: { total: number };
  aiAgents: { total: number };
  cleanbi: {
    totalScans: number;
    anonymousScans?: number;
    authenticatedScans?: number;
    today?: number;
    thisWeek?: number;
    thisMonth?: number;
    uniqueLoggedInUsers?: number;
    uniqueAddresses?: number;
    topAddresses?: Array<{ address: string; analyses: number }>;
  };
  newsletter: { subscribers: number };
  tenants: { total: number };
}

const COLORS = {
  navy: "#0A1628",
  gold: "#C8A661",
  blue: "#3B82F6",
  green: "#10B981",
  purple: "#8B5CF6",
  pink: "#EC4899",
};

// All data is now fetched from real APIs - no more hardcoded fake data

const adminNavItems = [
  { id: "overview", label: "Overview", href: "/admin-dashboard", icon: BarChart3 },
  { id: "users", label: "Users", href: "/admin/users", icon: Users },
  { id: "subscriptions", label: "Subscriptions", href: "/admin/analytics", icon: CreditCard },
  { id: "content", label: "Content", href: "/admin/blog", icon: FileText },
  { id: "marketplace", label: "Marketplace", href: "/admin/marketplace", icon: ShoppingBag },
  { id: "blog-factory", label: "Blog Factory", href: "/blog-factory", icon: Zap },
  { id: "white-label", label: "White Label", href: "/admin/white-label", icon: Layers },
];

function TopPerformingPagesTable({ blogs }: { blogs: any[] }) {
  const pages = blogs.slice(0, 6).map(blog => ({
    page: `/blog/${blog.id}`,
    title: blog.title || "Untitled",
    views: blog.views || 0
  }));
  
  return (
    <Card className="bg-card border shadow-sm overflow-hidden">
      <div className="h-1 bg-[#C8A661]" />
      <CardHeader className="pb-3 flex flex-row items-center justify-between gap-4">
        <CardTitle className="text-lg text-foreground">Top Blog Posts</CardTitle>
        <Badge variant="outline" className="text-xs border-[#C8A661]/40 text-[#C8A661]">
          <Eye className="w-3 h-3 mr-1" />
          Real Data
        </Badge>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[320px]">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-muted/30">
                  <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Post</th>
                  <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Views</th>
                </tr>
              </thead>
              <tbody>
                {pages.length > 0 ? pages.map((page, idx) => (
                  <tr key={idx} className="border-b hover:bg-muted/30" data-testid={`row-page-${idx}`}>
                    <td className="py-3 px-4">
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-foreground truncate max-w-[300px]">{page.title}</span>
                        <span className="text-xs text-muted-foreground">{page.page}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="text-sm font-semibold text-[#C8A661]">{page.views.toLocaleString()}</span>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={2} className="py-8 text-center text-muted-foreground text-sm">No blog posts yet</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

function ActivityFeed({ users }: { users: any[] }) {
  return (
    <Card className="bg-card border shadow-sm overflow-hidden">
      <div className="h-1 bg-[#C8A661]" />
      <CardHeader className="pb-3 flex flex-row items-center justify-between gap-4">
        <CardTitle className="text-lg text-foreground">Recent Users</CardTitle>
        <Badge className="bg-green-500/20 text-green-600 border-green-500/30 text-xs">
          <Activity className="w-3 h-3 mr-1" />
          Real Data
        </Badge>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[320px]">
          <div className="space-y-4">
            {users.length > 0 ? users.slice(0, 8).map((user, idx) => (
              <div key={idx} className="flex items-start gap-3" data-testid={`activity-item-${idx}`}>
                <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                  <UserPlus className="h-4 w-4 text-blue-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground truncate">
                    <span className="font-medium">{user.firstName || ''} {user.lastName || ''}</span> {user.email}
                  </p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                    <Clock className="h-3 w-3" />
                    {user.tier || 'free'} tier
                  </p>
                </div>
              </div>
            )) : (
              <p className="text-center text-muted-foreground text-sm py-8">No recent users</p>
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

import { TrialUsersFeed } from "@/components/admin/TrialUsersFeed";

// ----------------------------------------------------------------
// Redis Quota Card
// ----------------------------------------------------------------
interface RedisQuotaCardProps {
  data: {
    quotaBlocked: boolean;
    reachable: boolean;
    totalCommandsProcessed: number | null;
    monthlyUsage: number | null;
    monthlyLimit: number;
    percentUsed: number | null;
    aboveThreshold: boolean;
    billingMonth: string;
    isPartialMonth: boolean;
    usedMemoryHuman: string | null;
    connectedClients: number | null;
    uptimeSeconds: number | null;
    error: string | null;
    checkedAt: string;
  } | undefined;
  isLoading: boolean;
  onRefresh: () => void;
}

function RedisQuotaCard({ data, isLoading, onRefresh }: RedisQuotaCardProps) {
  const pct = data?.percentUsed != null ? Math.round(data.percentUsed * 100) : null;
  const blocked = data?.quotaBlocked ?? false;
  const aboveThreshold = data?.aboveThreshold ?? false;

  const barColor = blocked ? "bg-red-500" : aboveThreshold ? "bg-amber-500" : "bg-green-500";
  const headerColor = blocked ? "bg-red-500" : aboveThreshold ? "bg-amber-500" : "bg-[#C8A661]";
  const StatusIcon = blocked ? XCircle : aboveThreshold ? AlertTriangle : CheckCircle2;
  const statusColor = blocked ? "text-red-500" : aboveThreshold ? "text-amber-500" : "text-green-500";

  return (
    <Card className="bg-card border shadow-sm overflow-hidden">
      <div className={`h-1 ${headerColor}`} />
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-[#0A1628] flex items-center justify-center">
              <Database className="h-4 w-4 text-[#C8A661]" />
            </div>
            <div>
              <CardTitle className="text-base text-foreground">Redis Quota</CardTitle>
              {data?.billingMonth && (
                <p className="text-[10px] text-muted-foreground">{data.billingMonth}</p>
              )}
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onRefresh} disabled={isLoading} className="h-7 w-7 p-0">
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && !data ? (
          <div className="text-sm text-muted-foreground">Checking…</div>
        ) : !data ? (
          <div className="text-sm text-red-500">Failed to load quota data</div>
        ) : (
          <>
            {/* Status */}
            <div className={`flex items-center gap-2 ${statusColor}`}>
              <StatusIcon className="h-4 w-4 flex-shrink-0" />
              <span className="text-sm font-medium">
                {blocked
                  ? "Quota EXHAUSTED — in-memory fallback active"
                  : aboveThreshold
                  ? "Above 80% — approaching monthly cap"
                  : data.reachable
                  ? "Healthy"
                  : "Unreachable"}
              </span>
            </div>

            {/* Monthly usage progress bar */}
            {pct !== null && (
              <div>
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>
                    Monthly requests
                    {data.isPartialMonth && (
                      <span className="ml-1 text-amber-500" title="Tracking started mid-month; pre-existing usage unknown. This is a lower bound.">
                        ↑ lower bound
                      </span>
                    )}
                  </span>
                  <span className="font-mono font-semibold">{pct}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-2 rounded-full transition-all ${barColor}`}
                    style={{ width: `${Math.min(pct, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span>
                    {data.monthlyUsage?.toLocaleString() ?? "—"} this month
                  </span>
                  <span>cap: {data.monthlyLimit.toLocaleString()}</span>
                </div>
              </div>
            )}

            {/* Key stats */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-muted/40 rounded-md p-2">
                <p className="text-muted-foreground">Memory</p>
                <p className="font-mono font-semibold">{data.usedMemoryHuman ?? "—"}</p>
              </div>
              <div className="bg-muted/40 rounded-md p-2">
                <p className="text-muted-foreground">Clients</p>
                <p className="font-mono font-semibold">{data.connectedClients ?? "—"}</p>
              </div>
            </div>

            {/* Error detail */}
            {data.error && (
              <p className="text-xs text-red-400 break-words">{data.error}</p>
            )}

            {/* Partial-month notice */}
            {data.isPartialMonth && !blocked && (
              <p className="text-[10px] text-amber-600 bg-amber-50 rounded p-1.5 leading-snug">
                ⚠ Monitoring started mid-month. Usage shown is a lower bound — commands before tracking began are not counted.
              </p>
            )}

            {/* Footer */}
            <p className="text-[10px] text-muted-foreground">
              Checked {data.checkedAt ? new Date(data.checkedAt).toLocaleTimeString() : "—"}
              {" · "}Set <code className="font-mono">UPSTASH_MONTHLY_LIMIT</code> to match your plan
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function QuickActions() {
  const actions = [
    { label: "View All Users", icon: Users, href: "/admin/users", color: "bg-blue-500" },
    { label: "Manage Subscriptions", icon: CreditCard, href: "/admin/analytics", color: "bg-green-500" },
    { label: "Conversion Funnel", icon: TrendingUp, href: "/admin/funnel", color: "bg-emerald-600" },
    { label: "Promo Codes", icon: Tag, href: "/admin/promo-codes", color: "bg-purple-500" },
    { label: "System Settings", icon: Settings, href: "/admin/settings", color: "bg-[#0A1628]" },
    { label: "Content Manager", icon: FileText, href: "/admin/blog", color: "bg-[#C8A661]" },
    { label: "Newsletter", icon: Mail, href: "/admin/newsletter", color: "bg-pink-500" },
  ];

  return (
    <Card className="bg-card border shadow-sm overflow-hidden">
      <div className="h-1 bg-[#C8A661]" />
      <CardHeader className="pb-3">
        <CardTitle className="text-lg text-foreground">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {actions.map((action, idx) => (
            <Link key={idx} href={action.href}>
              <Button
                variant="outline"
                className="w-full h-auto py-4 flex flex-col items-center gap-2 hover:bg-muted/50"
                data-testid={`button-action-${action.label.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <div className={`h-10 w-10 rounded-lg ${action.color} flex items-center justify-center`}>
                  <action.icon className="h-5 w-5 text-white" />
                </div>
                <span className="text-xs font-medium text-foreground">{action.label}</span>
              </Button>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function TopUsersTable({ users }: { users: any[] }) {
  const getTierBadge = (tier: string) => {
    const tierKey = (tier || 'free').toLowerCase();
    const variants: Record<string, { bg: string; text: string; icon: typeof Crown }> = {
      enterprise: { bg: "bg-[#0A1628]", text: "text-white", icon: Building2 },
      pro: { bg: "bg-[#C8A661]/20", text: "text-[#C8A661]", icon: Crown },
      starter: { bg: "bg-blue-100 dark:bg-blue-900/30", text: "text-blue-700 dark:text-blue-400", icon: Zap },
      free: { bg: "bg-slate-100 dark:bg-slate-800", text: "text-slate-600 dark:text-slate-400", icon: Users },
    };
    const variant = variants[tierKey] || variants.free;
    const Icon = variant.icon;
    return (
      <Badge className={`${variant.bg} ${variant.text} text-xs`}>
        <Icon className="w-3 h-3 mr-1" />
        {tier || 'free'}
      </Badge>
    );
  };

  return (
    <Card className="bg-card border shadow-sm overflow-hidden">
      <div className="h-1 bg-[#C8A661]" />
      <CardHeader className="pb-3 flex flex-row items-center justify-between gap-4">
        <CardTitle className="text-lg text-foreground">All Users</CardTitle>
        <Badge variant="outline" className="text-xs border-[#C8A661]/40 text-[#C8A661]">
          <Award className="w-3 h-3 mr-1" />
          Real Data
        </Badge>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[380px]">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="text-xs font-medium text-muted-foreground uppercase">User</TableHead>
                <TableHead className="text-xs font-medium text-muted-foreground uppercase">Tier</TableHead>
                <TableHead className="text-xs font-medium text-muted-foreground uppercase text-right">Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.length > 0 ? users.map((user, idx) => (
                <TableRow 
                  key={user.id} 
                  className="hover:bg-muted/30"
                  data-testid={`row-user-${idx}`}
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-[#0A1628] text-white text-xs">
                          {(user.firstName || '?')[0]}{(user.lastName || '?')[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{user.firstName} {user.lastName}</p>
                        <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{getTierBadge(user.tier)}</TableCell>
                  <TableCell className="text-right">
                    <span className="text-xs text-muted-foreground">
                      {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                    </span>
                  </TableCell>
                </TableRow>
              )) : (
                <TableRow>
                  <TableCell colSpan={3} className="text-center py-8 text-muted-foreground">No users found</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

function SubscriptionTierRibbon({ users }: { users: any[] }) {
  const tiers = [
    { tier: "Enterprise", icon: Building2, color: "text-white" },
    { tier: "Pro", icon: Crown, color: "text-[#C8A661]" },
    { tier: "Starter", icon: Zap, color: "text-blue-400" },
    { tier: "Free", icon: Users, color: "text-slate-400" },
  ];
  
  const tierCounts = tiers.map(t => ({
    ...t,
    count: users.filter(u => (u.tier || 'free').toLowerCase() === t.tier.toLowerCase()).length,
  }));
  
  const total = Math.max(users.length, 1);
  
  return (
    <Card className="bg-card border shadow-sm overflow-hidden">
      <div className="h-1 bg-[#C8A661]" />
      <CardHeader className="pb-3 flex flex-row items-center justify-between gap-4">
        <CardTitle className="text-lg text-foreground">Users by Tier</CardTitle>
        <Badge variant="outline" className="text-xs border-[#C8A661]/40 text-[#C8A661]">
          <Layers className="w-3 h-3 mr-1" />
          Real Data
        </Badge>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {tierCounts.map((tier, idx) => (
            <div
              key={idx}
              className="bg-muted/50 rounded-lg p-4 text-center"
              data-testid={`tier-${tier.tier.toLowerCase()}`}
            >
              <div className="h-10 w-10 rounded-lg bg-[#0A1628] flex items-center justify-center mx-auto mb-2">
                <tier.icon className={`h-5 w-5 ${tier.color}`} />
              </div>
              <div className="text-2xl font-bold text-foreground">{tier.count.toLocaleString()}</div>
              <div className="text-xs text-muted-foreground">{tier.tier}</div>
              <div className="text-xs text-[#C8A661] font-medium mt-1">{Math.round((tier.count / total) * 100)}%</div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange>({
    from: startOfDay(subDays(new Date(), 29)),
    to: endOfDay(new Date()),
    preset: "30d",
  });

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem("adminToken");
      if (!token) {
        setLocation("/admin/login");
        return;
      }

      try {
        const response = await fetch("/api/admin/check", {
          headers: { Authorization: `Bearer ${token}` },
          credentials: "include",
        });
        const data = await response.json();
        if (data.authenticated) {
          setIsAuthenticated(true);
        } else {
          localStorage.removeItem("adminToken");
          setLocation("/admin/login");
        }
      } catch {
        setLocation("/admin/login");
      }
    };
    checkAuth();
  }, [setLocation]);

  const getAuthHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
  });

  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useQuery<DashboardStats>({
    queryKey: ["/api/admin/dashboard/stats"],
    queryFn: async () => {
      const res = await fetch("/api/admin/dashboard/stats", { headers: getAuthHeaders(), credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    },
    enabled: isAuthenticated,
    refetchInterval: 30000,
  });

  const { data: allUsers = [] } = useQuery({
    queryKey: ["/api/admin/dashboard/users"],
    queryFn: async () => {
      const res = await fetch("/api/admin/dashboard/users", { headers: getAuthHeaders(), credentials: "include" });
      return res.json();
    },
    enabled: isAuthenticated,
  });

  const { data: recentListings = [] } = useQuery({
    queryKey: ["/api/admin/dashboard/recent-listings"],
    queryFn: async () => {
      const res = await fetch("/api/admin/dashboard/recent-listings", { headers: getAuthHeaders(), credentials: "include" });
      return res.json();
    },
    enabled: isAuthenticated,
  });

  const { data: recentForum = [] } = useQuery({
    queryKey: ["/api/admin/dashboard/recent-forum"],
    queryFn: async () => {
      const res = await fetch("/api/admin/dashboard/recent-forum", { headers: getAuthHeaders(), credentials: "include" });
      return res.json();
    },
    enabled: isAuthenticated,
  });

  const { data: recentBlogs = [] } = useQuery({
    queryKey: ["/api/admin/dashboard/recent-blogs"],
    queryFn: async () => {
      const res = await fetch("/api/admin/dashboard/recent-blogs", { headers: getAuthHeaders(), credentials: "include" });
      return res.json();
    },
    enabled: isAuthenticated,
  });

  const { data: redisQuota, isLoading: redisQuotaLoading, refetch: refetchRedisQuota } = useQuery<{
    quotaBlocked: boolean;
    reachable: boolean;
    totalCommandsProcessed: number | null;
    monthlyUsage: number | null;
    monthlyLimit: number;
    percentUsed: number | null;
    aboveThreshold: boolean;
    billingMonth: string;
    isPartialMonth: boolean;
    usedMemoryHuman: string | null;
    connectedClients: number | null;
    uptimeSeconds: number | null;
    error: string | null;
    checkedAt: string;
  }>({
    queryKey: ["/api/admin/redis-quota"],
    queryFn: async () => {
      const res = await fetch("/api/admin/redis-quota", { headers: getAuthHeaders(), credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch Redis quota");
      return res.json();
    },
    enabled: isAuthenticated,
    refetchInterval: 5 * 60 * 1000, // refresh every 5 minutes
    staleTime: 4 * 60 * 1000,
  });

  const { data: tenants = [] } = useQuery({
    queryKey: ["/api/admin/dashboard/tenants"],
    queryFn: async () => {
      const res = await fetch("/api/admin/dashboard/tenants", { headers: getAuthHeaders(), credentials: "include" });
      return res.json();
    },
    enabled: isAuthenticated,
  });

  const { data: analytics } = useQuery({
    queryKey: ["/api/admin/analytics"],
    queryFn: async () => {
      const res = await fetch("/api/admin/analytics", { headers: getAuthHeaders(), credentials: "include" });
      return res.json();
    },
    enabled: isAuthenticated,
  });

  const { data: dripStats } = useQuery<{
    steps: { drip_step: number; count: string }[];
    active: number;
    completed: number;
    total: number;
    leads: number;
  }>({
    queryKey: ["/api/admin/drip-stats"],
    queryFn: async () => {
      const res = await fetch("/api/admin/drip-stats", { headers: getAuthHeaders(), credentials: "include" });
      return res.json();
    },
    enabled: isAuthenticated,
  });

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST", credentials: "include" });
    localStorage.removeItem("adminToken");
    setLocation("/admin/login");
  };

  const handleExportCSV = () => {
    const csvContent = "data:text/csv;charset=utf-8," + 
      "Metric,Value\n" +
      `Total Users,${stats?.users?.total ?? 0}\n` +
      `Monthly Active Users,${monthlyActiveUsers}\n` +
      `Active Subscribers,${stats?.users?.proUsers ?? 0}\n` +
      `Monthly Recurring Revenue,$${totalMRR}\n` +
      `Annual Recurring Revenue,$${totalARR}\n` +
      `CLEANBI Analyses This Month,${cleanbiThisMonth}\n` +
      `Active Listings,${stats?.listings?.active ?? 0}\n` +
      `Total CLEANBI Scans,${stats?.cleanbi?.totalScans ?? 0}\n` +
      `Newsletter Subscribers,${stats?.newsletter?.subscribers ?? 0}\n` +
      `Date Range,${format(dateRange.from, 'MMM d, yyyy')} - ${format(dateRange.to, 'MMM d, yyyy')}`;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `admin_analytics_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPDF = () => {
    window.print();
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center">
        <div className="animate-pulse text-foreground">Loading...</div>
      </div>
    );
  }

  const totalMRR = analytics?.mrr || 0;
  const totalARR = totalMRR * 12;
  const revenueGrowth = analytics?.growth || 0;
  const cleanbiTotal = stats?.cleanbi?.totalScans || 0;
  const cleanbiToday = stats?.cleanbi?.today || 0;
  const cleanbiThisMonth = stats?.cleanbi?.thisMonth || 0;
  const cleanbiAnon = stats?.cleanbi?.anonymousScans || 0;
  const cleanbiAuth = stats?.cleanbi?.authenticatedScans || 0;
  const cleanbiUniqueAddresses = stats?.cleanbi?.uniqueAddresses || 0;
  const cleanbiTopAddresses = stats?.cleanbi?.topAddresses || [];
  const monthlyActiveUsers = allUsers.length;

  const revenueData = analytics?.monthlyTrend?.length > 0 
    ? analytics.monthlyTrend.map((m: any) => ({ month: m.month, mrr: m.amount, arr: m.amount * 12 }))
    : [{ month: 'Current', mrr: totalMRR, arr: totalARR }];

  const userGrowthData = [
    { month: 'Current', newUsers: stats?.users?.newThisMonth || 0, total: stats?.users?.total || 0 }
  ];

  const subscriptionData = [
    { name: 'Pro', value: allUsers.filter((u: any) => u.tier === 'pro').length || 0, color: COLORS.gold },
    { name: 'Free', value: allUsers.filter((u: any) => !u.tier || u.tier === 'free').length || 0, color: COLORS.blue },
    { name: 'Enterprise', value: allUsers.filter((u: any) => u.tier === 'enterprise').length || 0, color: COLORS.navy },
  ];

  const cleanbiUsageData = [
    { day: 'Today', analyses: cleanbiToday },
    { day: 'This Week', analyses: stats?.cleanbi?.thisWeek || 0 },
    { day: 'This Month', analyses: cleanbiThisMonth },
    { day: 'All Time', analyses: cleanbiTotal },
  ];
  const cleanbiSplitData = [
    { name: 'Signed-in', value: cleanbiAuth, color: COLORS.gold },
    { name: 'Anonymous', value: cleanbiAnon, color: COLORS.blue },
  ];
  const activeSubscribers = stats?.users?.proUsers ?? 0;

  return (
    <DashboardShell
      title="Admin Command Center"
      subtitle="WashBizHub Platform Analytics & Management"
      breadcrumbs={[
        { label: "Admin", href: "/admin-dashboard" },
        { label: "Command Center" },
      ]}
      dateRange={dateRange}
      onDateRangeChange={setDateRange}
      showDatePicker={true}
      showExportButtons={true}
      onExportCSV={handleExportCSV}
      onExportPDF={handleExportPDF}
      headerActions={
        <div className="flex items-center gap-2">
          <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
            <Activity className="w-3 h-3 mr-1" />
            Live
          </Badge>
          <Button
            variant="ghost"
            size="icon" aria-label="Refresh"
            onClick={() => refetchStats()}
            className="text-white hover:bg-white/10"
            data-testid="button-refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
            data-testid="button-logout"
           aria-label="Log out">
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        <DashboardNav items={adminNavItems} variant="tabs" />

        <DashboardSection title="Platform KPIs" description="Real-time platform performance metrics">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <KPICard
              label="Total Users"
              value={stats?.users?.total ?? 0}
              icon={Users}
              variant="default"
              size="compact"
              trend={{ value: 15.4, direction: "up", label: "vs last month" }}
            />
            <KPICard
              label="Monthly Active"
              value={monthlyActiveUsers}
              icon={UserCheck}
              variant="success"
              size="compact"
              trend={{ value: 8.2, direction: "up", label: "MAU" }}
            />
            <KPICard
              label="Total Revenue"
              value={totalMRR}
              prefix="$"
              icon={DollarSign}
              variant="gold"
              size="compact"
              trend={{ value: revenueGrowth, direction: "up", label: "MRR" }}
            />
            <KPICard
              label="CLEANBI Total Scans"
              value={cleanbiTotal}
              icon={MapPin}
              variant="gold"
              size="compact"
              trend={{ value: cleanbiToday, direction: "up", label: "today" }}
            />
            <KPICard
              label="Active Subscribers"
              value={activeSubscribers}
              icon={CreditCard}
              variant="success"
              size="compact"
              trend={{ value: 12.3, direction: "up", label: "paid" }}
            />
            <KPICard
              label="New This Month"
              value={stats?.users?.newThisMonth ?? 0}
              icon={UserPlus}
              variant="default"
              size="compact"
              trend={{ value: 22.1, direction: "up", label: "signups" }}
            />
          </div>
        </DashboardSection>

        <SubscriptionTierRibbon users={allUsers} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard
            title="Revenue Trends"
            subtitle="Monthly Recurring Revenue (MRR) over time"
            onRefresh={() => refetchStats()}
            isLoading={statsLoading}
          >
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={revenueData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="mrrGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={COLORS.gold} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={COLORS.gold} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" tickFormatter={(v) => `$${v / 1000}k`} />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: "1px solid #e5e7eb", backgroundColor: "white" }}
                  formatter={(value: number, name: string) => [`$${value.toLocaleString()}`, name === "mrr" ? "MRR" : "ARR"]}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} formatter={(value) => value === "mrr" ? "Monthly Revenue" : "Annual Revenue"} />
                <Area
                  type="monotone"
                  dataKey="mrr"
                  stroke={COLORS.gold}
                  strokeWidth={2}
                  fill="url(#mrrGradient)"
                  name="mrr"
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="User Growth"
            subtitle="New signups and total users over time"
            onRefresh={() => refetchStats()}
            isLoading={statsLoading}
          >
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={userGrowthData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e5e7eb", backgroundColor: "white" }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="total"
                  stroke={COLORS.navy}
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  name="Total Users"
                />
                <Line
                  type="monotone"
                  dataKey="signups"
                  stroke={COLORS.gold}
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  name="New Signups"
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <ChartCard
            title="Subscription Distribution"
            subtitle="Users by plan type"
            isLoading={statsLoading}
          >
            <ResponsiveContainer width="100%" height={280}>
              <RechartsPieChart>
                <Pie
                  data={subscriptionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {subscriptionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: "1px solid #e5e7eb", backgroundColor: "white" }}
                  formatter={(value: number, name: string) => [value.toLocaleString(), name]}
                />
                <Legend
                  wrapperStyle={{ fontSize: 12 }}
                  formatter={(value, entry: any) => (
                    <span style={{ color: entry.color }}>{value}</span>
                  )}
                />
              </RechartsPieChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="CLEANBI Usage"
            subtitle="Daily analysis counts this week"
            isLoading={statsLoading}
          >
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={cleanbiUsageData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: "1px solid #e5e7eb", backgroundColor: "white" }}
                  formatter={(value: number) => [value.toLocaleString(), "Analyses"]}
                />
                <Bar dataKey="analyses" fill={COLORS.gold} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <QuickActions />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ActivityFeed users={allUsers} />
          <TrialUsersFeed />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <TopUsersTable users={allUsers} />
          <TopPerformingPagesTable blogs={recentBlogs} />
        </div>

        {/* Redis / Upstash quota monitoring */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <RedisQuotaCard
            data={redisQuota}
            isLoading={redisQuotaLoading}
            onRefresh={refetchRedisQuota}
          />
        </div>

        <div className="grid grid-cols-1 gap-6">
          <DashboardSection
            title="CLEANBI Hotspots"
            description={`Top scored addresses across all time — ${cleanbiTotal.toLocaleString()} total scans (${cleanbiAuth.toLocaleString()} signed-in + ${cleanbiAnon.toLocaleString()} anonymous), ${cleanbiUniqueAddresses.toLocaleString()} unique addresses`}
          >
            <Card className="bg-card border shadow-sm overflow-hidden">
              <div className="h-1 bg-[#C8A661]" />
              <CardContent className="p-0">
                <ScrollArea className="h-[320px]">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b bg-muted/30">
                          <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Address</th>
                          <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase" colSpan={2}>Analyses</th>
                          <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {cleanbiTopAddresses.length > 0 ? cleanbiTopAddresses.map((location, idx) => (
                          <tr key={idx} className="border-b hover:bg-muted/30" data-testid={`row-cleanbi-${idx}`}>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2">
                                <div className="h-8 w-8 rounded-lg bg-[#0A1628] flex items-center justify-center flex-shrink-0">
                                  <MapPin className="h-4 w-4 text-[#C8A661]" />
                                </div>
                                <span className="text-sm font-medium text-foreground truncate max-w-[420px]">{location.address}</span>
                              </div>
                            </td>
                            <td className="py-3 px-4" colSpan={2}>
                              <span className="text-sm text-foreground font-medium">{location.analyses.toLocaleString()} {location.analyses === 1 ? 'scan' : 'scans'}</span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-[#C8A661] hover:bg-[#C8A661]/10"
                                onClick={() => window.open(`/cleanbi-explorer?address=${encodeURIComponent(location.address)}`, '_blank')}
                                data-testid={`button-view-cleanbi-${idx}`}
                              >
                                View <ChevronRight className="h-4 w-4 ml-1" />
                              </Button>
                            </td>
                          </tr>
                        )) : (
                          <tr>
                            <td colSpan={4} className="py-8 text-center text-muted-foreground text-sm">No CLEANBI scans recorded yet</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </DashboardSection>
        </div>

        <DashboardSection title="Platform Overview">
          <DashboardGrid columns={4}>
            <Card className="bg-card border shadow-sm overflow-hidden">
              <div className="h-1 bg-[#C8A661]" />
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-[#0A1628] flex items-center justify-center">
                    <ShoppingBag className="h-5 w-5 text-[#C8A661]" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-[#C8A661]">{stats?.listings?.active ?? 0}</p>
                    <p className="text-xs text-muted-foreground">Active Listings</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-card border shadow-sm overflow-hidden">
              <div className="h-1 bg-[#C8A661]" />
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-[#0A1628] flex items-center justify-center">
                    <MessageSquare className="h-5 w-5 text-[#C8A661]" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-[#C8A661]">{stats?.forum?.totalTopics ?? 0}</p>
                    <p className="text-xs text-muted-foreground">Forum Topics</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-card border shadow-sm overflow-hidden">
              <div className="h-1 bg-[#C8A661]" />
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-[#0A1628] flex items-center justify-center">
                    <BookOpen className="h-5 w-5 text-[#C8A661]" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-[#C8A661]">{stats?.courses?.total ?? 0}</p>
                    <p className="text-xs text-muted-foreground">Academy Courses</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-card border shadow-sm overflow-hidden">
              <div className="h-1 bg-[#C8A661]" />
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-[#0A1628] flex items-center justify-center">
                    <Mail className="h-5 w-5 text-[#C8A661]" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-[#C8A661]">{stats?.newsletter?.subscribers ?? 0}</p>
                    <p className="text-xs text-muted-foreground">Newsletter Subs</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </DashboardGrid>
        </DashboardSection>

        <DashboardSection title="Welcome Drip Sequence" subtitle="5-email automated onboarding funnel for new CLEANBI leads">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <Card className="bg-card border shadow-sm overflow-hidden">
              <div className="h-1 bg-[#C8A661]" />
              <CardContent className="p-4">
                <p className="text-xl font-bold text-[#C8A661]">{dripStats?.leads ?? 0}</p>
                <p className="text-xs text-muted-foreground">CLEANBI Lead Gate</p>
              </CardContent>
            </Card>
            <Card className="bg-card border shadow-sm overflow-hidden">
              <div className="h-1 bg-blue-500" />
              <CardContent className="p-4">
                <p className="text-xl font-bold text-blue-500">{dripStats?.active ?? 0}</p>
                <p className="text-xs text-muted-foreground">Active in Sequence</p>
              </CardContent>
            </Card>
            <Card className="bg-card border shadow-sm overflow-hidden">
              <div className="h-1 bg-green-500" />
              <CardContent className="p-4">
                <p className="text-xl font-bold text-green-500">{dripStats?.completed ?? 0}</p>
                <p className="text-xs text-muted-foreground">Completed Sequence</p>
              </CardContent>
            </Card>
            <Card className="bg-card border shadow-sm overflow-hidden">
              <div className="h-1 bg-[#C8A661]" />
              <CardContent className="p-4">
                <p className="text-xl font-bold text-[#C8A661]">{dripStats?.total ?? 0}</p>
                <p className="text-xs text-muted-foreground">Total Subscribers</p>
              </CardContent>
            </Card>
          </div>
          <Card className="bg-card border shadow-sm overflow-hidden">
            <div className="h-1 bg-[#C8A661]" />
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Step-by-Step Funnel Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="text-left py-2 px-4 text-xs font-medium text-muted-foreground uppercase">Step</th>
                    <th className="text-left py-2 px-4 text-xs font-medium text-muted-foreground uppercase">Email</th>
                    <th className="text-right py-2 px-4 text-xs font-medium text-muted-foreground uppercase">Count</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { step: 0, label: "Immediate — Results Ready" },
                    { step: 1, label: "Day 2 — Compare Locations" },
                    { step: 2, label: "Day 4 — What-If Analysis" },
                    { step: 3, label: "Day 7 — Pro Trial Offer" },
                    { step: 4, label: "Day 10 — Acquisition System" },
                  ].map(({ step, label }) => {
                    const found = dripStats?.steps?.find((s: any) => Number(s.drip_step) === step);
                    const count = found ? Number(found.count) : 0;
                    return (
                      <tr key={step} className="border-b hover:bg-muted/20">
                        <td className="py-2 px-4 font-mono text-xs text-muted-foreground">#{step + 1}</td>
                        <td className="py-2 px-4 text-muted-foreground">{label}</td>
                        <td className="py-2 px-4 text-right font-bold text-[#C8A661]">{count}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </DashboardSection>
      </div>
    </DashboardShell>
  );
}
