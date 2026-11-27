import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  LayoutGrid,
  DollarSign, 
  Users, 
  FileText, 
  Mail, 
  BookOpen, 
  Store, 
  MessageSquare,
  TrendingUp,
  Settings,
  Monitor,
  Search,
  Ticket,
  RefreshCw,
  Sparkles,
  Target,
  MousePointerClick,
  Zap,
  Activity,
  Download,
  Command,
  Clock
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { AdminGlobalSearch, useAdminSearch } from "@/components/admin/AdminGlobalSearch";
import { AdminActivityLog } from "@/components/admin/AdminActivityLog";
import { AdminExportTools } from "@/components/admin/AdminExportTools";
import { CleanbiActivityInlineCard } from "@/components/admin/CleanbiActivityInlineCard";
import { AllActivityInlineCard } from "@/components/admin/AllActivityInlineCard";
import { AcquisitionMemoFunnelCard } from "@/components/admin/AcquisitionMemoFunnelCard";

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState("overview");
  const { open: searchOpen, setOpen: setSearchOpen } = useAdminSearch();
  
  // Check admin auth on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch("/api/admin/check", { credentials: "include" });
        const data = await response.json();
        if (data.authenticated) {
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
          setLocation("/admin/login");
        }
      } catch {
        setIsAuthenticated(false);
        setLocation("/admin/login");
      }
    };
    checkAuth();
  }, [setLocation]);
  
  // Fetch stats only when authenticated
  const { data: stats, refetch, isFetching } = useQuery({
    queryKey: ['/api/admin/dashboard/stats'],
    enabled: isAuthenticated === true,
    queryFn: async () => {
      const res = await fetch('/api/admin/dashboard/stats', { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch stats');
      return res.json();
    }
  });

  // Show loading while checking auth
  if (isAuthenticated === null) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2" />
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  // If not authenticated, show redirecting
  if (!isAuthenticated) {
    return <div className="flex items-center justify-center h-screen">Redirecting to login...</div>;
  }

  const contentModules = [
    {
      title: "Blog Factory",
      description: "AI-powered content creation with multi-AI orchestration",
      icon: Sparkles,
      href: "/blog-factory",
      color: "text-[#C8A661]",
      stats: null,
      badge: "Pro",
    },
    {
      title: "Blog Management",
      description: "Create, edit, and manage SEO-optimized blog posts",
      icon: FileText,
      href: "/admin/blog",
      color: "text-purple-500",
      stats: stats?.posts || 0,
    },
    {
      title: "Newsletter",
      description: "Compose and send newsletters",
      icon: Mail,
      href: "/admin/newsletter",
      color: "text-green-500",
      stats: stats?.subscribers || 0,
    },
  ];

  const modules = [
    {
      title: "Advertisements",
      description: "Manage all ads across the platform",
      icon: Monitor,
      href: "/admin/ads",
      color: "text-blue-500",
      stats: stats?.ads || 0,
    },
    {
      title: "Courses",
      description: "Manage courses and lessons",
      icon: BookOpen,
      href: "/admin/courses",
      color: "text-yellow-500",
      stats: stats?.courses || 0,
    },
    {
      title: "Resources",
      description: "Templates, calculators, guides",
      icon: LayoutGrid,
      href: "/admin/resources",
      color: "text-pink-500",
      stats: stats?.resources || 0,
    },
    {
      title: "Marketplace",
      description: "Vendors, products, storefronts",
      icon: Store,
      href: "/admin/marketplace",
      color: "text-[#C8A661]",
      stats: stats?.vendors || 0,
    },
    {
      title: "Forum",
      description: "Moderate discussions and topics",
      icon: MessageSquare,
      href: "/admin/forum",
      color: "text-indigo-500",
      stats: stats?.topics || 0,
    },
    {
      title: "Users",
      description: "Manage user accounts and roles",
      icon: Users,
      href: "/admin/users",
      color: "text-red-500",
      stats: stats?.users || 0,
    },
    {
      title: "Free Trials",
      description: "See who's on a 30-day money-back guarantee",
      icon: Clock,
      href: "/admin/trials",
      color: "text-amber-500",
      stats: stats?.trialActive ?? null,
    },
    {
      title: "Analytics",
      description: "Revenue, engagement, conversions",
      icon: TrendingUp,
      href: "/admin/analytics",
      color: "text-teal-500",
      stats: null,
    },
    {
      title: "SEO / Indexing",
      description: "Search engine indexing control",
      icon: Search,
      href: "/admin/indexing",
      color: "text-cyan-500",
      stats: null,
    },
    {
      title: "Promo Codes",
      description: "Create discount codes for Facebook group",
      icon: Ticket,
      href: "/admin/promo-codes",
      color: "text-[#C8A661]",
      stats: stats?.promoCodes || 0,
    },
    {
      title: "Settings",
      description: "Platform configuration",
      icon: Settings,
      href: "/admin/settings",
      color: "text-gray-500",
      stats: null,
    },
  ];

  return (
    <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-8">
      <AdminGlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
      
      {/* Header */}
      <div className="mb-6 sm:mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-2" style={{ color: '#C8A661' }}>
            Admin Control Center
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base lg:text-lg">
            Full control over every aspect of WashBizHub
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSearchOpen(true)}
            className="gap-2"
            data-testid="button-admin-search"
          >
            <Search className="w-4 h-4" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden md:inline-flex h-5 items-center gap-1 rounded border bg-muted px-1.5 text-xs font-medium text-muted-foreground">
              <Command className="h-3 w-3" />K
            </kbd>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            data-testid="button-refresh-stats"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>
      
      {/* Tabs for different views */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
        <TabsList className="grid w-full grid-cols-3 lg:w-[400px]">
          <TabsTrigger value="overview" className="gap-2" data-testid="tab-overview">
            <LayoutGrid className="w-4 h-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="activity" className="gap-2" data-testid="tab-activity">
            <Activity className="w-4 h-4" />
            Activity
          </TabsTrigger>
          <TabsTrigger value="export" className="gap-2" data-testid="tab-export">
            <Download className="w-4 h-4" />
            Export
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Tab Content */}
      {activeTab === "overview" && (
        <>
      {/* CLEANBI Activity — top of dashboard so every run is visible at a glance */}
      <div className="mb-6">
        <CleanbiActivityInlineCard />
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 mb-6 sm:mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats?.revenue?.toLocaleString() || '0'}</div>
            <p className="text-xs text-muted-foreground">+20.1% from last month</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Qualifier Leads</CardTitle>
            <Target className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.qualifierLeads || '0'}</div>
            <p className="text-xs text-muted-foreground">From blog CTAs</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.activeUsers || '0'}</div>
            <p className="text-xs text-muted-foreground">+180 this week</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Subscribers</CardTitle>
            <Mail className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.subscribers || '0'}</div>
            <p className="text-xs text-muted-foreground">+12% growth</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Content Items</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalContent || '0'}</div>
            <p className="text-xs text-muted-foreground">Across all modules</p>
          </CardContent>
        </Card>
      </div>

      {/* Content & Publishing */}
      <div className="mb-8">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Zap className="h-5 w-5 text-[#C8A661]" />
          Content & Publishing
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
          {contentModules.map((module) => (
            <a
              key={module.href}
              href={module.href}
              className="block"
              data-testid={`link-admin-${module.title.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <Card className="hover-elevate active-elevate-2 cursor-pointer h-full border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                    <module.icon className={`h-8 w-8 ${module.color}`} />
                    <div className="flex items-center gap-2">
                      {module.badge && (
                        <Badge className="bg-[#C8A661] text-[#0A1628] border-[#C8A661]">
                          {module.badge}
                        </Badge>
                      )}
                      {module.stats !== null && (
                        <span className="text-2xl font-bold text-muted-foreground">
                          {module.stats}
                        </span>
                      )}
                    </div>
                  </div>
                  <CardTitle className="text-xl">{module.title}</CardTitle>
                  <CardDescription>{module.description}</CardDescription>
                </CardHeader>
              </Card>
            </a>
          ))}
        </div>
      </div>

      {/* Admin Modules Grid */}
      <div className="mb-4">
        <h2 className="text-lg font-semibold mb-4">Platform Management</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
        {modules.map((module) => (
          <a
            key={module.href}
            href={module.href}
            className="block"
            data-testid={`link-admin-${module.title.toLowerCase().replace(/\s+/g, '-')}`}
          >
            <Card className="hover-elevate active-elevate-2 cursor-pointer h-full">
              <CardHeader>
                <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                  <module.icon className={`h-8 w-8 ${module.color}`} />
                  {module.stats !== null && (
                    <span className="text-2xl font-bold text-muted-foreground">
                      {module.stats}
                    </span>
                  )}
                </div>
                <CardTitle className="text-xl">{module.title}</CardTitle>
                <CardDescription>{module.description}</CardDescription>
              </CardHeader>
            </Card>
          </a>
        ))}
      </div>
        </>
      )}

      {activeTab === "activity" && (
        <div className="space-y-6">
          <AcquisitionMemoFunnelCard />
          <AllActivityInlineCard />
          <CleanbiActivityInlineCard />
          <AdminActivityLog />
        </div>
      )}

      {activeTab === "export" && (
        <AdminExportTools />
      )}
    </div>
  );
}
