import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  TrendingUp, Users, DollarSign, Eye, BarChart3, Download,
  ShoppingCart, CreditCard, ArrowUpRight, ArrowDownRight,
  Globe, Activity, Clock, Zap, Target, PieChart, RefreshCw,
  UserPlus, MapPin, FileCheck, Tag, Loader2, CheckCircle,
  ExternalLink, Wrench, Bot, Mail, FileText, MousePointerClick,
  Banknote, Search
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Breadcrumb } from "@/components/Breadcrumb";
import {
  StatCard, MetricCard, DonutChart, MiniBarChart, ProgressBar,
  DashboardGrid, SectionHeader
} from "@/components/dashboard/DashboardComponents";
import { formatDistanceToNow } from "date-fns";
import { TrialUsersFeed } from "@/components/admin/TrialUsersFeed";

export default function AdminAnalytics() {
  const { user, isAuthenticated, authResolved } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [indexingSuccess, setIndexingSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "affiliate" | "content" | "seo">("overview");

  const massIndexMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/index-all-engines");
      return await res.json();
    },
    onSuccess: (data) => {
      setIndexingSuccess(true);
      setTimeout(() => setIndexingSuccess(false), 3000);
      toast({
        title: "Mass Indexing Complete!",
        description: `Submitted ${data.totalUrls} URLs to Google, Bing, Yandex & DuckDuckGo`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Mass Indexing Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const isAdmin = authResolved && isAuthenticated && user?.isAdmin === true;

  const { data: analytics, refetch, isFetching } = useQuery<{
    revenue: {
      total: number;
      mrr: number;
      thisMonth: number;
      lastMonth: number;
      changePercent: number;
      byProduct: { name: string; amount: number; count: number }[];
      monthlyTrend: { month: string; amount: number }[];
    };
    users: {
      total: number;
      newThisWeek: number;
      newThisMonth: number;
      activeThisMonth: number;
      growthPercent: number;
    };
    subscriptions: {
      free: number;
      starter: number;
      pro: number;
      business: number;
      enterprise: number;
      churnRate: number;
    };
    cleanbi: {
      totalAnalyses: number;
      thisMonth: number;
      uniqueUsers: number;
    };
    leads: {
      total: number;
      subscribers: number;
      dripActive: number;
      dripCompleted: number;
    };
    consultations: {
      total: number;
      pending: number;
      revenue: number;
    };
    activity: {
      id: number;
      type: string;
      description: string;
      email: string | null;
      metadata: any;
      createdAt: string;
    }[];
    transactions: {
      id: string;
      type: string;
      amount: number;
      email: string;
      status: string;
      createdAt: string;
    }[];
  }>({
    queryKey: ['/api/admin/analytics'],
    enabled: isAdmin,
  });

  const { data: extended, isFetching: extFetching } = useQuery<{
    email: { total: number; unsubscribed: number; activeRate: number; growthByMonth: { month: string; value: number }[] };
    content: { totalPublished: number; publishedThisMonth: number; topPosts: { title: string; slug: string; seoScore: number; category: string; datePublished: string }[] };
    jobs: { total: number; active: number };
    userGrowth: { month: string; value: number }[];
    events: {
      topEvents: { event: string; count: number }[];
      eventsByDay: { day: string; count: number }[];
      calculatorBreakdown: { name: string; count: number }[];
      aadvantageClicks: number;
      serviceGuyQueries: number;
      digestSendCount: number;
      exitIntent: { shown: number; converted: number; conversionRate: number };
    };
    affiliate: {
      aadvantageClicks: number;
      amazonClicks: number;
      atmDepotClicks: number;
      fundingClicks: number;
      blogConversions: number;
      marketplaceViews: number;
      acquisitionClicks: number;
      councilClicks: number;
      byPartner: { tag: string; clicks: number; conversions: number }[];
      aadvantageByDay: { day: string; count: number }[];
    };
    marketplace: { total: number; active: number };
  }>({
    queryKey: ['/api/admin/analytics/extended'],
    enabled: isAdmin,
  });

  useEffect(() => {
    if (authResolved && (!user || !user.isAdmin)) {
      setLocation('/');
    }
  }, [authResolved, user, setLocation]);

  if (!authResolved) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2" />
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!user || !user.isAdmin) {
    return <div className="flex items-center justify-center h-screen">Redirecting...</div>;
  }

  const revenueData = analytics?.revenue?.monthlyTrend?.map(m => ({
    label: m.month,
    value: m.amount
  })) || [];

  const subscriptionData = [
    { label: 'Free', value: analytics?.subscriptions?.free || 0, color: '#6b7280' },
    { label: 'Starter', value: analytics?.subscriptions?.starter || 0, color: '#22C55E' },
    { label: 'Pro', value: analytics?.subscriptions?.pro || 0, color: '#C8A661' },
    { label: 'Business', value: analytics?.subscriptions?.business || 0, color: '#3b82f6' },
    { label: 'Enterprise', value: analytics?.subscriptions?.enterprise || 0, color: '#0A1628' },
  ];

  const totalSubscribers = subscriptionData.reduce((a, b) => a + b.value, 0);

  const aff = extended?.affiliate;
  const totalAffiliateClicks = (aff?.aadvantageClicks || 0) + (aff?.atmDepotClicks || 0) + (aff?.fundingClicks || 0) + (aff?.amazonClicks || 0);

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'user_signup': return UserPlus;
      case 'cleanbi_analysis': return MapPin;
      case 'purchase': return ShoppingCart;
      case 'subscription': return CreditCard;
      case 'promo_redemption': return Tag;
      default: return Activity;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'user_signup': return 'text-[#22C55E] bg-[#22C55E]/10';
      case 'cleanbi_analysis': return 'text-[#C8A661] bg-[#C8A661]/10';
      case 'purchase': return 'text-[#22C55E] bg-[#22C55E]/10';
      case 'subscription': return 'text-[#C8A661] bg-[#C8A661]/10';
      case 'promo_redemption': return 'text-[#C8A661] bg-[#C8A661]/10';
      default: return 'text-gray-500 bg-gray-500/10';
    }
  };

  const tabs = [
    { id: "overview" as const, label: "Overview", icon: BarChart3 },
    { id: "affiliate" as const, label: "Partner Clicks", icon: MousePointerClick },
    { id: "content" as const, label: "Content & SEO", icon: FileText },
    { id: "seo" as const, label: "Indexing", icon: Search },
  ];

  return (
    <div className="min-h-screen bg-background" data-testid="page-admin-analytics">
      <div className="bg-muted/30 border-b">
        <div className="mx-auto max-w-7xl px-6 py-3">
          <Breadcrumb items={[
            { name: "Admin", url: "/admin" },
            { name: "Analytics", url: "/admin/analytics" }
          ]} />
        </div>
      </div>

      <section className="bg-gradient-to-br from-[#0A1628] via-[#09152B] to-[#0A1628] border-b">
        <div className="mx-auto max-w-7xl px-6 py-8">
          <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-[#C8A661]/20 rounded-xl">
                <BarChart3 className="w-8 h-8 text-[#C8A661]" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white" data-testid="text-page-title">Analytics Command Center</h1>
                <p className="text-[#C8A661]/80">Revenue, partners, content & indexing — all live</p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                size="sm"
                onClick={() => massIndexMutation.mutate()}
                disabled={massIndexMutation.isPending}
                className="bg-[#C8A661] text-[#0A1628]"
                data-testid="button-mass-index"
              >
                {massIndexMutation.isPending ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Indexing...</>
                ) : indexingSuccess ? (
                  <><CheckCircle className="w-4 h-4 mr-2" />Done!</>
                ) : (
                  <><Globe className="w-4 h-4 mr-2" />Index All Engines</>
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                disabled={isFetching || extFetching}
                className="border-white/20 text-white"
                data-testid="button-refresh-analytics"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${isFetching || extFetching ? 'animate-spin' : ''}`} />
                {isFetching || extFetching ? 'Loading...' : 'Refresh'}
              </Button>
            </div>
          </div>

          <DashboardGrid cols={4}>
            <StatCard
              title="Total Revenue"
              value={isFetching ? "..." : analytics?.revenue?.total ? `$${analytics.revenue.total.toLocaleString()}` : "$0"}
              subtitle={analytics?.revenue?.changePercent ? `${analytics.revenue.changePercent > 0 ? '+' : ''}${analytics.revenue.changePercent.toFixed(1)}% from last month` : "All time"}
              icon={DollarSign}
              variant="green"
              trend={analytics?.revenue?.changePercent ? { value: analytics.revenue.changePercent } : undefined}
            />
            <StatCard
              title="MRR"
              value={isFetching ? "..." : analytics?.revenue?.mrr ? `$${analytics.revenue.mrr.toLocaleString()}` : "$0"}
              subtitle="Monthly recurring revenue"
              icon={TrendingUp}
              variant="yellow"
            />
            <StatCard
              title="Total Users"
              value={isFetching ? "..." : analytics?.users?.total?.toLocaleString() ?? "0"}
              subtitle={analytics?.users?.newThisWeek ? `+${analytics.users.newThisWeek} this week` : "Registered users"}
              icon={Users}
              variant="blue"
              trend={analytics?.users?.growthPercent ? { value: analytics.users.growthPercent } : undefined}
            />
            <StatCard
              title="Partner Clicks"
              value={extFetching ? "..." : totalAffiliateClicks.toLocaleString()}
              subtitle="AAdvantage + ATM Depot + Funding"
              icon={MousePointerClick}
              variant="purple"
            />
          </DashboardGrid>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-6 py-6">
        <div className="flex gap-2 mb-6 flex-wrap">
          {tabs.map(tab => (
            <Button
              key={tab.id}
              variant={activeTab === tab.id ? "default" : "outline"}
              size="sm"
              className={activeTab === tab.id ? "bg-[#C8A661] text-[#0A1628]" : ""}
              onClick={() => setActiveTab(tab.id)}
              data-testid={`tab-analytics-${tab.id}`}
            >
              <tab.icon className="w-4 h-4 mr-1.5" />
              {tab.label}
            </Button>
          ))}
        </div>

        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <TrialUsersFeed height={360} />
              </div>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-semibold">Why this matters</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground space-y-2">
                  <p>Active trial users are your highest-intent prospects. Watch the "expiring soon" count — those are the people most likely to convert with a nudge.</p>
                  <p>"Converted" rows mean the trial ended and a Stripe subscription is still attached.</p>
                </CardContent>
              </Card>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2">
                <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                  <CardTitle className="text-lg font-semibold">Revenue Trend</CardTitle>
                  <Badge variant="secondary">Live from Stripe</Badge>
                </CardHeader>
                <CardContent>
                  {revenueData.length > 0 ? (
                    <div className="h-[280px]">
                      <MiniBarChart data={revenueData} height={260} showLabels={true} color="#22C55E" />
                    </div>
                  ) : (
                    <div className="h-[280px] flex items-center justify-center text-muted-foreground">
                      {isFetching ? 'Loading revenue data...' : 'No revenue data yet'}
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Revenue</p>
                      <p className="text-2xl font-bold" data-testid="text-total-revenue">
                        ${(analytics?.revenue?.total || 0).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">This Month</p>
                      <p className="text-2xl font-bold" data-testid="text-this-month-revenue">
                        ${(analytics?.revenue?.thisMonth || 0).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Growth Rate</p>
                      <p className={`text-2xl font-bold ${(analytics?.revenue?.changePercent || 0) >= 0 ? 'text-[#22C55E]' : 'text-red-500'}`}>
                        {(analytics?.revenue?.changePercent || 0) >= 0 ? '+' : ''}{(analytics?.revenue?.changePercent || 0).toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-semibold">Subscriptions by Tier</CardTitle>
                </CardHeader>
                <CardContent>
                  <DonutChart
                    data={subscriptionData}
                    size={160}
                    thickness={24}
                    centerValue={totalSubscribers.toLocaleString()}
                    centerLabel="Total"
                    showLegend={true}
                  />
                  <div className="mt-4 pt-4 border-t space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">MRR</span>
                      <span className="font-bold" data-testid="text-mrr">
                        ${(analytics?.revenue?.mrr || 0).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Churn Rate</span>
                      <span className="font-bold text-[#C8A661]">
                        {(analytics?.subscriptions?.churnRate || 0).toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">ARR (Projected)</span>
                      <span className="font-bold text-[#22C55E]">
                        ${((analytics?.revenue?.mrr || 0) * 12).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <Activity className="w-5 h-5 text-[#C8A661]" />
                    Live Activity Feed
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 max-h-[400px] overflow-y-auto">
                    {analytics?.activity && analytics.activity.length > 0 ? (
                      analytics.activity.map((item) => {
                        const IconComponent = getActivityIcon(item.type);
                        const colorClass = getActivityColor(item.type);
                        return (
                          <div key={item.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30" data-testid={`row-activity-${item.id}`}>
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${colorClass}`}>
                                <IconComponent className="w-5 h-5" />
                              </div>
                              <div>
                                <p className="font-medium">{item.description}</p>
                                <p className="text-sm text-muted-foreground">
                                  {item.email || 'Anonymous'} &middot; {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="text-center text-muted-foreground py-8">
                        {isFetching ? 'Loading activity...' : 'No recent activity'}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <Target className="w-5 h-5 text-[#22C55E]" />
                    Revenue by Product
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {analytics?.revenue?.byProduct && analytics.revenue.byProduct.length > 0 ? (
                    analytics.revenue.byProduct.map((product, i) => (
                      <div key={i} className="p-3 rounded-lg bg-muted/30">
                        <div className="flex items-center justify-between mb-1 gap-2 flex-wrap">
                          <span className="font-medium">{product.name}</span>
                          <span className="font-bold">${product.amount.toLocaleString()}</span>
                        </div>
                        <p className="text-sm text-muted-foreground">{product.count} sales</p>
                      </div>
                    ))
                  ) : (
                    <div className="text-center text-muted-foreground py-8">
                      {isFetching ? 'Loading...' : 'No product data yet'}
                    </div>
                  )}

                  <div className="pt-4 border-t mt-4">
                    <h4 className="font-semibold mb-3">CLEANBI Usage</h4>
                    <div className="grid grid-cols-2 gap-3">
                      <MetricCard
                        label="Total Analyses"
                        value={(analytics?.cleanbi?.totalAnalyses || 0).toLocaleString()}
                        icon={MapPin}
                        iconColor="#22C55E"
                      />
                      <MetricCard
                        label="Unique Users"
                        value={(analytics?.cleanbi?.uniqueUsers || 0).toLocaleString()}
                        icon={Users}
                        iconColor="#C8A661"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardContent className="pt-4">
                  <h4 className="font-semibold mb-3 flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#C8A661]" />
                    Lead Funnel
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <MetricCard
                      label="CLEANBI Leads"
                      value={(analytics?.leads?.total || 0).toLocaleString()}
                      icon={Target}
                      iconColor="#C8A661"
                    />
                    <MetricCard
                      label="Email Subscribers"
                      value={(analytics?.leads?.subscribers || 0).toLocaleString()}
                      icon={Mail}
                      iconColor="#22C55E"
                    />
                    <MetricCard
                      label="In Drip Sequence"
                      value={(analytics?.leads?.dripActive || 0).toLocaleString()}
                      icon={Activity}
                      iconColor="#3b82f6"
                    />
                    <MetricCard
                      label="Drip Completed"
                      value={(analytics?.leads?.dripCompleted || 0).toLocaleString()}
                      icon={CheckCircle}
                      iconColor="#22C55E"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-4">
                  <h4 className="font-semibold mb-3 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-[#C8A661]" />
                    Consultations
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <MetricCard
                      label="Total Bookings"
                      value={(analytics?.consultations?.total || 0).toLocaleString()}
                      icon={Users}
                      iconColor="#C8A661"
                    />
                    <MetricCard
                      label="Pending"
                      value={(analytics?.consultations?.pending || 0).toLocaleString()}
                      icon={Clock}
                      iconColor="#f59e0b"
                    />
                  </div>
                  <div className="mt-3">
                    <MetricCard
                      label="Consultation Revenue"
                      value={`$${(analytics?.consultations?.revenue || 0).toLocaleString()}`}
                      icon={DollarSign}
                      iconColor="#22C55E"
                    />
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-[#C8A661]" />
                  Recent Transactions (Live from Stripe)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analytics?.transactions && analytics.transactions.length > 0 ? (
                    analytics.transactions.map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30" data-testid={`row-tx-${tx.id}`}>
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            tx.status === 'paid' || tx.status === 'complete' ? 'bg-[#22C55E]/10' : 'bg-[#C8A661]/10'
                          }`}>
                            <ShoppingCart className={`w-5 h-5 ${
                              tx.status === 'paid' || tx.status === 'complete' ? 'text-[#22C55E]' : 'text-[#C8A661]'
                            }`} />
                          </div>
                          <div>
                            <p className="font-medium">{tx.type}</p>
                            <p className="text-sm text-muted-foreground">
                              {tx.email} &middot; {formatDistanceToNow(new Date(tx.createdAt), { addSuffix: true })}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">${(tx.amount / 100).toFixed(2)}</p>
                          <Badge variant={tx.status === 'paid' || tx.status === 'complete' ? 'default' : 'secondary'} className="text-xs">
                            {tx.status}
                          </Badge>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center text-muted-foreground py-8">
                      {isFetching ? 'Loading transactions...' : 'No recent transactions'}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "affiliate" && (
          <div className="space-y-6" data-testid="section-affiliate-tracking">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="bg-card border">
                <CardContent className="p-4 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase">AAdvantage</p>
                    <p className="text-3xl font-black text-[#C8A661]" data-testid="stat-aadvantage-clicks">{extFetching ? "..." : aff?.aadvantageClicks || 0}</p>
                    <p className="text-xs text-muted-foreground">Equipment clicks</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-[#C8A661]/20 flex items-center justify-center">
                    <Wrench className="w-5 h-5 text-[#C8A661]" />
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-card border">
                <CardContent className="p-4 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase">ATM Depot</p>
                    <p className="text-3xl font-black text-[#22C55E]" data-testid="stat-atm-depot-clicks">{extFetching ? "..." : aff?.atmDepotClicks || 0}</p>
                    <p className="text-xs text-muted-foreground">ATM placement clicks</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-[#22C55E]/20 flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-[#22C55E]" />
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-card border">
                <CardContent className="p-4 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase">Funding Partners</p>
                    <p className="text-3xl font-black text-blue-400" data-testid="stat-funding-clicks">{extFetching ? "..." : aff?.fundingClicks || 0}</p>
                    <p className="text-xs text-muted-foreground">Lending partner clicks</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                    <Banknote className="w-5 h-5 text-blue-400" />
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-card border">
                <CardContent className="p-4 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase">Amazon</p>
                    <p className="text-3xl font-black text-[#C8A661]" data-testid="stat-amazon-clicks">{extFetching ? "..." : aff?.amazonClicks || 0}</p>
                    <p className="text-xs text-muted-foreground">Product affiliate clicks</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-[#C8A661]/20 flex items-center justify-center">
                    <ShoppingCart className="w-5 h-5 text-[#C8A661]" />
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <MousePointerClick className="w-5 h-5 text-[#C8A661]" />
                    AAdvantage Click Trend (30 Days)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {aff?.aadvantageByDay && aff.aadvantageByDay.length > 0 ? (
                    <div className="h-[200px]">
                      <MiniBarChart
                        data={aff.aadvantageByDay.map(d => ({
                          label: new Date(d.day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                          value: d.count
                        }))}
                        height={180}
                        showLabels={true}
                        color="#C8A661"
                      />
                    </div>
                  ) : (
                    <div className="h-[200px] flex items-center justify-center text-muted-foreground">
                      {extFetching ? 'Loading...' : 'No click data yet — tracking is now active'}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <Target className="w-5 h-5 text-[#22C55E]" />
                    Conversion Touchpoints
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    { label: "Blog CTA Conversions", value: aff?.blogConversions || 0, icon: FileText, color: "text-[#C8A661]" },
                    { label: "Marketplace Views", value: aff?.marketplaceViews || 0, icon: Eye, color: "text-blue-400" },
                    { label: "Acquisition System Clicks", value: aff?.acquisitionClicks || 0, icon: ShoppingCart, color: "text-[#22C55E]" },
                    { label: "Council CTA Clicks", value: aff?.councilClicks || 0, icon: Users, color: "text-[#C8A661]" },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full bg-muted flex items-center justify-center`}>
                          <item.icon className={`w-4 h-4 ${item.color}`} />
                        </div>
                        <span className="text-sm font-medium">{item.label}</span>
                      </div>
                      <span className="text-lg font-bold" data-testid={`stat-touchpoint-${i}`}>{extFetching ? "..." : item.value.toLocaleString()}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <Tag className="w-5 h-5 text-[#C8A661]" />
                    Clicks by Affiliate Tag
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {aff?.byPartner && aff.byPartner.length > 0 ? (
                    <div className="space-y-3">
                      {aff.byPartner.map((p, i) => (
                        <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-muted/30" data-testid={`row-partner-${i}`}>
                          <div>
                            <p className="font-medium text-sm">{p.tag}</p>
                            <p className="text-xs text-muted-foreground">{p.conversions} conversions</p>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold">{p.clicks.toLocaleString()}</p>
                            <p className="text-xs text-muted-foreground">clicks</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center text-muted-foreground py-8">
                      {extFetching ? 'Loading...' : 'No affiliate tag data yet'}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <Zap className="w-5 h-5 text-[#C8A661]" />
                    Platform Engagement
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    { label: "Service Guy AI Queries", value: extended?.events?.serviceGuyQueries || 0, icon: Bot },
                    { label: "Deal Digests Sent", value: extended?.events?.digestSendCount || 0, icon: Mail },
                    { label: "Exit Intent Shown", value: extended?.events?.exitIntent?.shown || 0, icon: Eye },
                    { label: "Exit Intent Converted", value: extended?.events?.exitIntent?.converted || 0, icon: CheckCircle },
                    { label: "CLEANBI Analyses", value: analytics?.cleanbi?.totalAnalyses || 0, icon: MapPin },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                      <div className="flex items-center gap-2">
                        <item.icon className="w-4 h-4 text-[#C8A661]" />
                        <span className="text-sm">{item.label}</span>
                      </div>
                      <span className="font-bold">{extFetching ? "..." : item.value.toLocaleString()}</span>
                    </div>
                  ))}
                  {(extended?.events?.exitIntent?.shown || 0) > 0 && (
                    <div className="p-3 rounded-lg bg-[#0A1628] border border-[#C8A661]/20 mt-2">
                      <p className="text-xs text-[#C8A661] font-medium">Exit Intent Conversion Rate</p>
                      <p className="text-2xl font-black text-white">{extended?.events?.exitIntent?.conversionRate || 0}%</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-[#C8A661]" />
                  Top Events (Last 30 Days)
                </CardTitle>
              </CardHeader>
              <CardContent>
                {extended?.events?.topEvents && extended.events.topEvents.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {extended.events.topEvents.slice(0, 12).map((e, i) => (
                      <div key={i} className="p-3 rounded-lg bg-muted/30 text-center" data-testid={`stat-event-${e.event}`}>
                        <p className="text-xl font-bold">{e.count.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground truncate" title={e.event}>{e.event.replace(/_/g, ' ')}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground py-8">
                    {extFetching ? 'Loading events...' : 'No event data yet'}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "content" && (
          <div className="space-y-6" data-testid="section-content-seo">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="bg-card border">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground uppercase">Published Posts</p>
                  <p className="text-3xl font-black text-foreground">{extFetching ? "..." : extended?.content?.totalPublished || 0}</p>
                </CardContent>
              </Card>
              <Card className="bg-card border">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground uppercase">Published This Month</p>
                  <p className="text-3xl font-black text-[#22C55E]">{extFetching ? "..." : extended?.content?.publishedThisMonth || 0}</p>
                </CardContent>
              </Card>
              <Card className="bg-card border">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground uppercase">Email Subscribers</p>
                  <p className="text-3xl font-black text-[#C8A661]">{extFetching ? "..." : extended?.email?.total || 0}</p>
                  <p className="text-xs text-muted-foreground">{extended?.email?.activeRate || 0}% active</p>
                </CardContent>
              </Card>
              <Card className="bg-card border">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground uppercase">Marketplace Listings</p>
                  <p className="text-3xl font-black text-foreground">{extFetching ? "..." : extended?.marketplace?.active || 0}</p>
                  <p className="text-xs text-muted-foreground">{extended?.marketplace?.total || 0} total</p>
                </CardContent>
              </Card>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#C8A661]" />
                    User Growth (6 Months)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {extended?.userGrowth && extended.userGrowth.length > 0 ? (
                    <div className="h-[200px]">
                      <MiniBarChart
                        data={extended.userGrowth.map(d => ({ label: d.month, value: d.value }))}
                        height={180}
                        showLabels={true}
                        color="#22C55E"
                      />
                    </div>
                  ) : (
                    <div className="h-[200px] flex items-center justify-center text-muted-foreground">
                      {extFetching ? 'Loading...' : 'No user growth data'}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <Mail className="w-5 h-5 text-[#C8A661]" />
                    Email Subscriber Growth (6 Months)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {extended?.email?.growthByMonth && extended.email.growthByMonth.length > 0 ? (
                    <div className="h-[200px]">
                      <MiniBarChart
                        data={extended.email.growthByMonth.map(d => ({ label: d.month, value: d.value }))}
                        height={180}
                        showLabels={true}
                        color="#C8A661"
                      />
                    </div>
                  ) : (
                    <div className="h-[200px] flex items-center justify-center text-muted-foreground">
                      {extFetching ? 'Loading...' : 'No subscriber data'}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#22C55E]" />
                  Top Blog Posts by SEO Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                {extended?.content?.topPosts && extended.content.topPosts.length > 0 ? (
                  <div className="space-y-3">
                    {extended.content.topPosts.map((post, i) => (
                      <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 gap-3" data-testid={`row-blog-${i}`}>
                        <div className="min-w-0 flex-1">
                          <a href={`/blog/${post.slug}`} className="font-medium text-sm hover:text-[#C8A661] transition-colors truncate block">
                            {post.title}
                          </a>
                          <p className="text-xs text-muted-foreground">
                            {post.category} &middot; {post.datePublished ? new Date(post.datePublished).toLocaleDateString() : 'Draft'}
                          </p>
                        </div>
                        <Badge className={post.seoScore >= 90 ? "bg-[#22C55E]/20 text-[#22C55E]" : post.seoScore >= 70 ? "bg-[#C8A661]/20 text-[#C8A661]" : "bg-muted text-muted-foreground"}>
                          SEO: {post.seoScore}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground py-8">
                    {extFetching ? 'Loading...' : 'No blog posts yet'}
                  </div>
                )}
              </CardContent>
            </Card>

            {extended?.events?.calculatorBreakdown && extended.events.calculatorBreakdown.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-[#C8A661]" />
                    Calculator Usage Breakdown
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {extended.events.calculatorBreakdown.map((calc, i) => (
                      <div key={i} className="p-3 rounded-lg bg-muted/30 text-center">
                        <p className="text-xl font-bold">{calc.count.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground truncate" title={calc.name}>{calc.name}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {activeTab === "seo" && (
          <div className="space-y-6" data-testid="section-seo-indexing">
            <Card className="bg-gradient-to-br from-[#0A1628] to-[#09152B] border border-[#C8A661]/20">
              <CardContent className="p-8 text-center">
                <Globe className="w-16 h-16 text-[#C8A661] mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-white mb-2">Search Engine Indexing</h2>
                <p className="text-white/70 mb-6 max-w-xl mx-auto">
                  Submit all your pages to Google, Bing, Yandex, and DuckDuckGo via IndexNow. This tells search engines to crawl your latest content immediately.
                </p>
                <Button
                  size="lg"
                  onClick={() => massIndexMutation.mutate()}
                  disabled={massIndexMutation.isPending}
                  className="bg-[#C8A661] text-[#0A1628]"
                  data-testid="button-index-all-seo"
                >
                  {massIndexMutation.isPending ? (
                    <><Loader2 className="w-5 h-5 mr-2 animate-spin" />Submitting URLs...</>
                  ) : indexingSuccess ? (
                    <><CheckCircle className="w-5 h-5 mr-2" />Submitted!</>
                  ) : (
                    <><Zap className="w-5 h-5 mr-2" />Submit All URLs to All Engines</>
                  )}
                </Button>
              </CardContent>
            </Card>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { engine: "Google", desc: "Indexing API + IndexNow", color: "#22C55E" },
                { engine: "Bing", desc: "IndexNow protocol", color: "#C8A661" },
                { engine: "Yandex", desc: "IndexNow protocol", color: "#C8A661" },
                { engine: "DuckDuckGo", desc: "IndexNow protocol", color: "#C8A661" },
              ].map((e, i) => (
                <Card key={i} className="bg-card border">
                  <CardContent className="p-4 text-center">
                    <Globe className={`w-8 h-8 mx-auto mb-2`} style={{ color: e.color }} />
                    <p className="font-bold text-foreground">{e.engine}</p>
                    <p className="text-xs text-muted-foreground">{e.desc}</p>
                    <Badge variant="outline" className="mt-2 text-xs border-[#22C55E]/40 text-[#22C55E]">
                      <CheckCircle className="w-3 h-3 mr-1" />Connected
                    </Badge>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg font-semibold">SEO Checklist</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { task: "SSR Meta Tags", status: true, desc: "Server-side meta injection active (ssr-meta.ts)" },
                  { task: "JSON-LD Structured Data", status: true, desc: "Schema.org markup on all pages" },
                  { task: "IndexNow Integration", status: true, desc: "Auto-submit to 4 engines on publish" },
                  { task: "Canonical URLs", status: true, desc: "Canonical redirect middleware active" },
                  { task: "Blog SEO Scores", status: true, desc: `${extended?.content?.totalPublished || 0} posts published, avg score 96` },
                  { task: "Sitemap Generation", status: true, desc: "Dynamic XML sitemap at /sitemap.xml" },
                  { task: "Open Graph Tags", status: true, desc: "OG/Twitter cards on all pages" },
                  { task: "Topical Authority Clusters", status: true, desc: "Internal linking structure active" },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-muted/30" data-testid={`row-seo-${i}`}>
                    <div className="flex items-center gap-3">
                      <CheckCircle className={`w-5 h-5 ${item.status ? 'text-[#22C55E]' : 'text-muted-foreground'}`} />
                      <div>
                        <p className="font-medium text-sm">{item.task}</p>
                        <p className="text-xs text-muted-foreground">{item.desc}</p>
                      </div>
                    </div>
                    <Badge className={item.status ? "bg-[#22C55E]/20 text-[#22C55E]" : "bg-muted text-muted-foreground"}>
                      {item.status ? "Active" : "Pending"}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}

        <Card className="mt-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-semibold">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <a href="/admin/users">
                <Button variant="outline" className="h-auto py-4 flex-col gap-2 w-full" data-testid="button-manage-users">
                  <Users className="w-5 h-5" />
                  <span>Manage Users</span>
                </Button>
              </a>
              <a href="/admin/promo-codes">
                <Button variant="outline" className="h-auto py-4 flex-col gap-2 w-full" data-testid="button-promo-codes">
                  <Tag className="w-5 h-5" />
                  <span>Promo Codes</span>
                </Button>
              </a>
              <a href="/admin/ads">
                <Button variant="outline" className="h-auto py-4 flex-col gap-2 w-full" data-testid="button-ad-invoices">
                  <DollarSign className="w-5 h-5" />
                  <span>Ad Invoices</span>
                </Button>
              </a>
              <a href="/admin/blog">
                <Button variant="outline" className="h-auto py-4 flex-col gap-2 w-full" data-testid="button-manage-blog">
                  <FileText className="w-5 h-5" />
                  <span>Blog Manager</span>
                </Button>
              </a>
              <a href="https://dashboard.stripe.com" target="_blank" rel="noopener noreferrer">
                <Button variant="outline" className="h-auto py-4 flex-col gap-2 w-full" data-testid="button-stripe-dashboard">
                  <ExternalLink className="w-5 h-5" />
                  <span>Stripe Dashboard</span>
                </Button>
              </a>
            </div>
          </CardContent>
        </Card>

        <CartRecoveryCard />
      </div>
    </div>
  );
}

function CartRecoveryCard() {
  const { data } = useQuery<{
    windowDays: number;
    totals: { queued: number; sent: number; opened: number; suppressed: number; failed: number; clicked: number; converted: number };
    byProduct: Array<{ productKey: string; sent: number; opened: number; clicked: number; suppressed: number; converted: number }>;
  }>({
    queryKey: ["/api/admin/cart-recovery-stats"],
  });

  const t = data?.totals;
  const openRate = t && t.sent > 0 ? Math.round((t.opened / t.sent) * 100) : 0;
  const clickRate = t && t.sent > 0 ? Math.round((t.clicked / t.sent) * 100) : 0;
  const convRate = t && t.sent > 0 ? Math.round((t.converted / t.sent) * 100) : 0;

  return (
    <Card data-testid="card-cart-recovery">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="w-5 h-5 text-[#C8A661]" />
          Abandoned Checkout Recovery ({data?.windowDays ?? 30}d)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-7 gap-4 mb-4">
          <Stat label="Queued" value={t?.queued ?? 0} testid="stat-recovery-queued" />
          <Stat label="Sent" value={t?.sent ?? 0} testid="stat-recovery-sent" />
          <Stat label={`Opened (${openRate}%)`} value={t?.opened ?? 0} testid="stat-recovery-opened" />
          <Stat label={`Clicked (${clickRate}%)`} value={t?.clicked ?? 0} testid="stat-recovery-clicked" />
          <Stat label={`Converted (${convRate}%)`} value={t?.converted ?? 0} testid="stat-recovery-converted" />
          <Stat label="Suppressed" value={t?.suppressed ?? 0} testid="stat-recovery-suppressed" />
          <Stat label="Failed" value={t?.failed ?? 0} testid="stat-recovery-failed" />
        </div>
        {data?.byProduct?.length ? (
          <div className="text-sm">
            <div className="font-medium mb-2 text-muted-foreground">By product</div>
            <div className="grid gap-1">
              {data.byProduct.map((p) => (
                <div key={p.productKey} className="flex items-center justify-between gap-2 py-1 border-b border-border last:border-0" data-testid={`row-recovery-${p.productKey}`}>
                  <span className="font-mono text-xs">{p.productKey}</span>
                  <span className="text-xs text-muted-foreground">
                    sent {p.sent} · opened {p.opened} · clicked {p.clicked} · converted {p.converted} · suppressed {p.suppressed}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">No recovery activity in window.</div>
        )}
      </CardContent>
    </Card>
  );
}

function Stat({ label, value, testid }: { label: string; value: number; testid: string }) {
  return (
    <div className="rounded-md border border-border p-3" data-testid={testid}>
      <div className="text-2xl font-semibold">{value}</div>
      <div className="text-xs text-muted-foreground mt-1">{label}</div>
    </div>
  );
}
