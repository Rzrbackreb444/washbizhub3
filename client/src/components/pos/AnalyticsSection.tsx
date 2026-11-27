import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Calendar,
  Clock,
  DollarSign,
  Droplets,
  Receipt,
  ShoppingCart,
  Target,
  TrendingUp,
  Users,
  Wrench,
  Zap,
} from "lucide-react";

interface AnalyticsSectionProps {
  orders: any[];
  machines: any[];
  customers: any[];
  dashboardStats: any;
  chartData: any;
  analyticsChartData?: any;
}

export function AnalyticsSection({ orders, machines, customers, dashboardStats, chartData, analyticsChartData }: AnalyticsSectionProps) {
  return (
              <div className="space-y-6" data-testid="analytics-section">
                {/* Header with Date Range Selector */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div>
                      <h2 className="text-2xl font-bold text-foreground">Business Analytics</h2>
                      <p className="text-muted-foreground text-sm">Professional analytics for your laundromat</p>
                    </div>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="W.A.S.H. tip" data-testid="tooltip-wash-analytics">
                          <Droplets className="w-4 h-4 text-blue-400" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs bg-card border">
                        <div className="space-y-1">
                          <p className="font-semibold text-blue-400 flex items-center gap-1">
                            <Droplets className="w-3 h-3" /> W.A.S.H. Tip
                          </p>
                          <p className="text-xs text-muted-foreground">
                            <strong>Scale Smart:</strong> Use these analytics to identify growth opportunities. Track trends over time to make data-driven expansion decisions.
                          </p>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <div className="flex items-center gap-2">
                    {(["today", "week", "month", "quarter"] as const).map((period) => (
                      <Button
                        key={period}
                        variant={analyticsPeriod === period ? "default" : "outline"}
                        size="sm"
                        className={analyticsPeriod === period 
                          ? "bg-[#C8A661] hover:bg-[#9A7209] text-white" 
                          : "border text-muted-foreground hover:text-foreground hover:border-[#C8A661]"
                        }
                        onClick={() => setAnalyticsPeriod(period)}
                        data-testid={`button-period-${period}`}
                      >
                        {period === "today" ? "Today" : period === "week" ? "Week" : period === "month" ? "Month" : "Quarter"}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* KPI Cards Grid - Responsive */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-4">
                  {/* Total Revenue */}
                  <Card className="bg-card border" data-testid="kpi-revenue">
                    <CardContent className="p-3 sm:p-4">
                      <div className="flex items-center justify-between mb-1 sm:mb-2">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-[#C8A661]/20 flex items-center justify-center">
                          <DollarSign className="w-4 h-4 sm:w-5 sm:h-5 text-[#C8A661]" />
                        </div>
                        <Badge className="bg-emerald-500/20 text-emerald-400 text-xs sm:text-xs px-1.5 sm:px-2">
                          <ArrowUp className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-0.5 sm:mr-1" />
                          {((rawStats?.week?.revenue || 0) > 0 ? 12.5 : 0).toFixed(1)}%
                        </Badge>
                      </div>
                      <p className="text-muted-foreground text-xs sm:text-xs mb-0.5 sm:mb-1">Total Revenue</p>
                      <p className="text-lg sm:text-2xl font-bold text-foreground" data-testid="text-total-revenue">
                        ${analyticsPeriod === "today" 
                          ? (rawStats?.today?.revenue || "0.00")
                          : analyticsPeriod === "week"
                          ? (rawStats?.week?.revenue || "0.00")
                          : analyticsPeriod === "month"
                          ? ((parseFloat(rawStats?.week?.revenue || "0") * 4.3).toFixed(2))
                          : ((parseFloat(rawStats?.week?.revenue || "0") * 13).toFixed(2))
                        }
                      </p>
                    </CardContent>
                  </Card>

                  {/* Total Orders */}
                  <Card className="bg-card border" data-testid="kpi-orders">
                    <CardContent className="p-3 sm:p-4">
                      <div className="flex items-center justify-between mb-1 sm:mb-2">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                          <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400" />
                        </div>
                        <Badge className="bg-emerald-500/20 text-emerald-400 text-xs sm:text-xs px-1.5 sm:px-2">
                          <TrendingUp className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-0.5 sm:mr-1" />
                          +8.2%
                        </Badge>
                      </div>
                      <p className="text-muted-foreground text-xs sm:text-xs mb-0.5 sm:mb-1">Total Orders</p>
                      <p className="text-lg sm:text-2xl font-bold text-foreground" data-testid="text-total-orders">
                        {analyticsPeriod === "today" 
                          ? (rawStats?.today?.orders || 0)
                          : analyticsPeriod === "week"
                          ? (rawStats?.week?.orders || 0)
                          : analyticsPeriod === "month"
                          ? Math.floor((rawStats?.week?.orders || 0) * 4.3)
                          : Math.floor((rawStats?.week?.orders || 0) * 13)
                        }
                      </p>
                    </CardContent>
                  </Card>

                  {/* Average Order Value */}
                  <Card className="bg-card border" data-testid="kpi-aov">
                    <CardContent className="p-3 sm:p-4">
                      <div className="flex items-center justify-between mb-1 sm:mb-2">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                          <Receipt className="w-4 h-4 sm:w-5 sm:h-5 text-purple-400" />
                        </div>
                        <Badge className="bg-emerald-500/20 text-emerald-400 text-xs sm:text-xs px-1.5 sm:px-2">
                          <ArrowUp className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-0.5 sm:mr-1" />
                          +3.4%
                        </Badge>
                      </div>
                      <p className="text-muted-foreground text-xs sm:text-xs mb-0.5 sm:mb-1">Avg Order Value</p>
                      <p className="text-lg sm:text-2xl font-bold text-foreground" data-testid="text-aov">
                        ${rawStats?.week?.avgOrderValue || dashboardStats.week.avgOrderValue || "0.00"}
                      </p>
                    </CardContent>
                  </Card>

                  {/* Customer Retention */}
                  <Card className="bg-card border" data-testid="kpi-retention">
                    <CardContent className="p-3 sm:p-4">
                      <div className="flex items-center justify-between mb-1 sm:mb-2">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                          <Users className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
                        </div>
                        <Badge className="bg-emerald-500/20 text-emerald-400 text-xs sm:text-xs px-1.5 sm:px-2">
                          <ArrowUp className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-0.5 sm:mr-1" />
                          +2.1%
                        </Badge>
                      </div>
                      <p className="text-muted-foreground text-xs sm:text-xs mb-0.5 sm:mb-1">Retention Rate</p>
                      <p className="text-lg sm:text-2xl font-bold text-foreground" data-testid="text-retention">
                        {dashboardStats.customers.retention}%
                      </p>
                    </CardContent>
                  </Card>

                  {/* Machine Utilization */}
                  <Card className="bg-card border" data-testid="kpi-utilization">
                    <CardContent className="p-3 sm:p-4">
                      <div className="flex items-center justify-between mb-1 sm:mb-2">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-[#C8A661]/20 flex items-center justify-center">
                          <Wrench className="w-4 h-4 sm:w-5 sm:h-5 text-[#C8A661]" />
                        </div>
                        <Badge className={`text-xs sm:text-xs px-1.5 sm:px-2 ${machineStatusCounts.operational / Math.max(machineStatusCounts.total, 1) >= 0.9 
                          ? 'bg-emerald-500/20 text-emerald-400' 
                          : 'bg-[#C8A661]/20 text-[#C8A661]'}`}>
                          {Math.round((machineStatusCounts.operational / Math.max(machineStatusCounts.total, 1)) * 100)}%
                        </Badge>
                      </div>
                      <p className="text-muted-foreground text-xs sm:text-xs mb-0.5 sm:mb-1">Machine Utilization</p>
                      <p className="text-lg sm:text-2xl font-bold text-foreground" data-testid="text-utilization">
                        {machineStatusCounts.operational}/{machineStatusCounts.total}
                      </p>
                    </CardContent>
                  </Card>

                  {/* Peak Hours */}
                  <Card className="bg-card border" data-testid="kpi-peak">
                    <CardContent className="p-3 sm:p-4">
                      <div className="flex items-center justify-between mb-1 sm:mb-2">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-pink-500/20 flex items-center justify-center">
                          <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-pink-400" />
                        </div>
                        <Badge className="bg-[#1e3a5f] text-muted-foreground text-xs sm:text-xs px-1.5 sm:px-2">
                          <Activity className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-0.5 sm:mr-1" />
                          Live
                        </Badge>
                      </div>
                      <p className="text-muted-foreground text-xs sm:text-xs mb-0.5 sm:mb-1">Peak Hours</p>
                      <p className="text-lg sm:text-2xl font-bold text-foreground" data-testid="text-peak">
                        9-11 AM
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* Charts Row 1: Revenue Trend & Order Volume - Responsive */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
                  {/* Revenue Trend Area Chart */}
                  <Card className="bg-card border" data-testid="chart-revenue">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-foreground text-lg">Revenue Trend</CardTitle>
                          <p className="text-muted-foreground text-xs">Daily revenue over selected period</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1">
                            <div className="w-3 h-3 rounded bg-[#C8A661]"></div>
                            <span className="text-muted-foreground text-xs">Revenue</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <div className="w-3 h-3 rounded bg-[#1e3a5f]"></div>
                            <span className="text-muted-foreground text-xs">Target</span>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      {analyticsChartLoading ? (
                        <div className="h-[250px] flex items-center justify-center">
                          <RefreshCw className="w-6 h-6 text-[#C8A661] animate-spin" />
                        </div>
                      ) : (
                        <ResponsiveContainer width="100%" height={250}>
                          <AreaChart data={((analyticsChartData as any)?.chartData || []).map((d: any) => ({
                            date: d.date ? new Date(d.date).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) : "-",
                            revenue: d.revenue || 0,
                            target: 2500,
                          }))}>
                            <defs>
                              <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#C8A661" stopOpacity={0.4}/>
                                <stop offset="95%" stopColor="#C8A661" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                            <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} />
                            <YAxis stroke="hsl(var(--muted-foreground))" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} tickFormatter={(v) => `$${v}`} />
                            <RechartsTooltip 
                              contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', color: 'hsl(var(--foreground))' }}
                              labelStyle={{ color: 'hsl(var(--foreground))' }}
                              formatter={(value: number) => [`$${value.toFixed(2)}`, 'Revenue']}
                            />
                            <Area type="monotone" dataKey="target" stroke="#1e3a5f" strokeDasharray="5 5" fill="none" />
                            <Area type="monotone" dataKey="revenue" stroke="#C8A661" strokeWidth={2} fill="url(#colorRevenue)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      )}
                    </CardContent>
                  </Card>

                  {/* Order Volume Bar Chart */}
                  <Card className="bg-card border" data-testid="chart-orders">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-foreground text-lg">Order Volume</CardTitle>
                          <p className="text-muted-foreground text-xs">Number of orders over selected period</p>
                        </div>
                        <Badge className="bg-[#1e3a5f]/50 text-muted-foreground">
                          {((analyticsChartData as any)?.chartData || []).reduce((sum: number, d: any) => sum + (d.orders || 0), 0)} total
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      {analyticsChartLoading ? (
                        <div className="h-[250px] flex items-center justify-center">
                          <RefreshCw className="w-6 h-6 text-[#C8A661] animate-spin" />
                        </div>
                      ) : (
                        <ResponsiveContainer width="100%" height={250}>
                          <BarChart data={((analyticsChartData as any)?.chartData || []).map((d: any) => ({
                            date: d.date ? new Date(d.date).toLocaleDateString([], { weekday: 'short' }) : "-",
                            orders: d.orders || 0,
                          }))}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                            <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} />
                            <YAxis stroke="hsl(var(--muted-foreground))" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} />
                            <RechartsTooltip 
                              contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', color: 'hsl(var(--foreground))' }}
                              labelStyle={{ color: 'hsl(var(--foreground))' }}
                            />
                            <Bar dataKey="orders" fill="#1e3a5f" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Charts Row 2: Service Breakdown & Peak Hours Heat Map */}
                <div className="grid grid-cols-3 gap-6">
                  {/* Service Type Breakdown Pie Chart */}
                  <Card className="bg-card border" data-testid="chart-services">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-foreground text-lg">Service Breakdown</CardTitle>
                      <p className="text-muted-foreground text-xs">Distribution by service type</p>
                    </CardHeader>
                    <CardContent>
                      <div className="h-[200px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsPie>
                            <Pie
                              data={orderTypeDistribution}
                              cx="50%"
                              cy="50%"
                              innerRadius={50}
                              outerRadius={80}
                              paddingAngle={2}
                              dataKey="value"
                              label={({ name, value }) => `${name}: ${value}%`}
                              labelLine={{ stroke: 'hsl(var(--muted-foreground))' }}
                            >
                              {orderTypeDistribution.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.fill} />
                              ))}
                            </Pie>
                            <RechartsTooltip 
                              contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', color: 'hsl(var(--foreground))' }}
                              formatter={(value: number) => [`${value}%`, 'Share']}
                            />
                          </RechartsPie>
                        </ResponsiveContainer>
                      </div>
                      <div className="grid grid-cols-2 gap-2 mt-4">
                        {serviceBreakdown.map((service, i) => (
                          <div key={i} className="flex items-center gap-2 p-2 rounded bg-background">
                            <div 
                              className="w-3 h-3 rounded" 
                              style={{ backgroundColor: Object.values(ORDER_TYPE_COLORS)[i] || '#888' }}
                            ></div>
                            <div className="flex-1">
                              <p className="text-xs text-muted-foreground truncate">{service.service}</p>
                              <p className="text-sm font-bold text-foreground">${service.revenue}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Peak Hours Heat Map Style Grid */}
                  <Card className="bg-card border col-span-2" data-testid="chart-heatmap">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-foreground text-lg">Peak Performance Hours</CardTitle>
                          <p className="text-muted-foreground text-xs">Order density by day and hour</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground/70 text-xs">Low</span>
                          <div className="flex gap-0.5">
                            <div className="w-4 h-4 rounded bg-[#1e3a5f]/30"></div>
                            <div className="w-4 h-4 rounded bg-[#1e3a5f]/50"></div>
                            <div className="w-4 h-4 rounded bg-[#1e3a5f]"></div>
                            <div className="w-4 h-4 rounded bg-[#C8A661]/70"></div>
                            <div className="w-4 h-4 rounded bg-[#C8A661]"></div>
                          </div>
                          <span className="text-muted-foreground/70 text-xs">High</span>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-1">
                        {/* Hours header */}
                        <div className="flex gap-1 ml-12">
                          {['6am', '8am', '10am', '12pm', '2pm', '4pm', '6pm', '8pm'].map((hour, i) => (
                            <div key={i} className="flex-1 text-center text-xs text-muted-foreground/70">{hour}</div>
                          ))}
                        </div>
                        {/* Days rows */}
                        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, dayIdx) => (
                          <div key={day} className="flex gap-1 items-center">
                            <div className="w-12 text-xs text-muted-foreground">{day}</div>
                            {[0.2, 0.4, 0.9, 0.7, 0.5, 0.6, 0.8, 0.3].map((intensity, hourIdx) => {
                              const weekendBoost = dayIdx >= 5 ? 0.2 : 0;
                              const morningBoost = hourIdx >= 2 && hourIdx <= 4 ? 0.2 : 0;
                              const totalIntensity = Math.min(1, intensity + weekendBoost + morningBoost);
                              const bgColor = totalIntensity > 0.7 
                                ? `rgba(184, 134, 11, ${totalIntensity})`
                                : `rgba(30, 58, 95, ${0.3 + totalIntensity * 0.7})`;
                              return (
                                <div 
                                  key={hourIdx}
                                  className="flex-1 h-8 rounded cursor-pointer transition-transform hover:scale-105"
                                  style={{ backgroundColor: bgColor }}
                                  title={`${day} ${['6am', '8am', '10am', '12pm', '2pm', '4pm', '6pm', '8pm'][hourIdx]}: ${Math.round(totalIntensity * 100)}% activity`}
                                ></div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                      {/* Peak times summary */}
                      <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border">
                        <div className="text-center">
                          <p className="text-muted-foreground text-xs">Busiest Day</p>
                          <p className="text-lg font-bold text-[#C8A661]">Saturday</p>
                        </div>
                        <div className="text-center">
                          <p className="text-muted-foreground text-xs">Peak Hours</p>
                          <p className="text-lg font-bold text-[#C8A661]">9AM - 12PM</p>
                        </div>
                        <div className="text-center">
                          <p className="text-muted-foreground text-xs">Slowest Day</p>
                          <p className="text-lg font-bold text-muted-foreground">Monday</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Bottom Row: Customer Metrics & Machine Stats - Responsive */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
                  {/* Customer Acquisition & Retention */}
                  <Card className="bg-card border" data-testid="chart-customers">
                    <CardHeader className="pb-1 sm:pb-2">
                      <CardTitle className="text-foreground text-base sm:text-lg">Customer Metrics</CardTitle>
                      <p className="text-muted-foreground text-xs sm:text-xs">Acquisition & retention analysis</p>
                    </CardHeader>
                    <CardContent className="p-3 sm:p-6 pt-0 sm:pt-0">
                      <div className="grid grid-cols-2 gap-2 sm:gap-4 mb-3 sm:mb-4">
                        <div className="bg-background rounded-lg p-2 sm:p-4">
                          <div className="flex items-center gap-1.5 sm:gap-2 mb-1 sm:mb-2">
                            <UserPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" />
                            <span className="text-muted-foreground text-xs sm:text-xs">New Customers</span>
                          </div>
                          <p className="text-xl sm:text-3xl font-bold text-foreground">{dashboardStats.customers.new}</p>
                          <p className="text-xs sm:text-xs text-emerald-400 mt-0.5 sm:mt-1">
                            <ArrowUp className="w-2.5 h-2.5 sm:w-3 sm:h-3 inline" /> +5.2% from last period
                          </p>
                        </div>
                        <div className="bg-background rounded-lg p-2 sm:p-4">
                          <div className="flex items-center gap-1.5 sm:gap-2 mb-1 sm:mb-2">
                            <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-400" />
                            <span className="text-muted-foreground text-xs sm:text-xs">Active Customers</span>
                          </div>
                          <p className="text-xl sm:text-3xl font-bold text-foreground">{dashboardStats.customers.active}</p>
                          <p className="text-xs sm:text-xs text-blue-400 mt-0.5 sm:mt-1">
                            <Target className="w-2.5 h-2.5 sm:w-3 sm:h-3 inline" /> {dashboardStats.customers.retention}% retention
                          </p>
                        </div>
                      </div>
                      {/* Customer Value Distribution */}
                      <div className="space-y-3">
                        <p className="text-muted-foreground text-xs">Customer Value Distribution</p>
                        {[
                          { label: "High Value ($200+/mo)", pct: 15, color: "bg-[#C8A661]" },
                          { label: "Medium Value ($50-200)", pct: 45, color: "bg-[#1e3a5f]" },
                          { label: "Low Value (<$50)", pct: 40, color: "bg-muted/60" },
                        ].map((tier, i) => (
                          <div key={i}>
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span className="text-muted-foreground">{tier.label}</span>
                              <span className="text-foreground">{tier.pct}%</span>
                            </div>
                            <div className="h-2 bg-background rounded-full overflow-hidden">
                              <div className={`h-full ${tier.color} rounded-full`} style={{ width: `${tier.pct}%` }}></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Machine Utilization Stats */}
                  <Card className="bg-card border" data-testid="chart-machines">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-foreground text-lg">Machine Performance</CardTitle>
                      <p className="text-muted-foreground text-xs">Utilization & maintenance status</p>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-3 gap-4 mb-4">
                        <div className="bg-background rounded-lg p-4 text-center">
                          <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-2">
                            <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                          </div>
                          <p className="text-2xl font-bold text-foreground">{machineStatusCounts.operational}</p>
                          <p className="text-xs text-muted-foreground">Operational</p>
                        </div>
                        <div className="bg-background rounded-lg p-4 text-center">
                          <div className="w-12 h-12 rounded-full bg-[#C8A661]/20 flex items-center justify-center mx-auto mb-2">
                            <AlertCircle className="w-6 h-6 text-[#C8A661]" />
                          </div>
                          <p className="text-2xl font-bold text-foreground">{machineStatusCounts.needsMaintenance}</p>
                          <p className="text-xs text-muted-foreground">Needs Attention</p>
                        </div>
                        <div className="bg-background rounded-lg p-4 text-center">
                          <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-2">
                            <Wrench className="w-6 h-6 text-red-400" />
                          </div>
                          <p className="text-2xl font-bold text-foreground">{machineStatusCounts.outOfOrder}</p>
                          <p className="text-xs text-muted-foreground">Out of Order</p>
                        </div>
                      </div>
                      {/* Utilization Gauge */}
                      <div className="bg-background rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-muted-foreground text-xs">Overall Utilization Rate</span>
                          <span className="text-[#C8A661] font-bold">
                            {machineStatusCounts.total > 0 
                              ? Math.round((machineStatusCounts.operational / machineStatusCounts.total) * 100) 
                              : 0}%
                          </span>
                        </div>
                        <div className="h-4 bg-card rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-primary to-[#C8A661] rounded-full transition-all"
                            style={{ 
                              width: `${machineStatusCounts.total > 0 
                                ? (machineStatusCounts.operational / machineStatusCounts.total) * 100 
                                : 0}%` 
                            }}
                          ></div>
                        </div>
                        <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground/70">
                          <span>0%</span>
                          <span>Target: 95%</span>
                          <span>100%</span>
                        </div>
                      </div>
                      {/* Top Performing Machines */}
                      <div className="mt-4 pt-4 border-t border">
                        <p className="text-muted-foreground text-xs mb-2">Top Performing Machines</p>
                        <div className="space-y-2">
                          {machines.slice(0, 3).map((machine: any, i: number) => (
                            <div key={i} className="flex items-center justify-between p-2 rounded bg-background">
                              <div className="flex items-center gap-2">
                                <div className={`w-8 h-8 rounded flex items-center justify-center ${
                                  machine.type === 'washer' ? 'bg-blue-500/20' : 'bg-[#C8A661]/20'
                                }`}>
                                  <Wrench className={`w-4 h-4 ${
                                    machine.type === 'washer' ? 'text-blue-400' : 'text-[#C8A661]'
                                  }`} />
                                </div>
                                <div>
                                  <p className="text-sm text-foreground font-medium">{machine.name}</p>
                                  <p className="text-xs text-muted-foreground/70">{machine.cycles} cycles</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-bold text-[#C8A661]">${machine.revenue.toFixed(2)}</p>
                                <p className="text-xs text-muted-foreground/70">{machine.uptime}% uptime</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
  );
}
