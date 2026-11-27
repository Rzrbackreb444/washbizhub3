import React from 'react';
import { 
  LayoutDashboard, 
  BarChart3, 
  Wrench, 
  TrendingUp, 
  Bot, 
  FileText, 
  Settings, 
  Plus, 
  ArrowUpRight, 
  ArrowDownRight, 
  Activity, 
  Star,
  MapPin,
  MoreVertical,
  CheckCircle2,
  AlertCircle,
  Zap,
  Droplets,
  DollarSign,
  Clock,
  ShieldCheck,
  Building
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';

export function Dashboard() {
  return (
    <div className="flex h-screen bg-[#F3F4F6] text-[#374151] font-sans overflow-hidden">
      
      {/* Sidebar */}
      <div className="w-60 bg-white border-r border-gray-200 flex flex-col justify-between shrink-0 h-full">
        <div>
          <div className="p-6">
            <h1 className="text-2xl font-bold text-[#0A1628] tracking-tight">WashBizHub</h1>
          </div>
          
          <div className="px-4 pb-4">
            <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer border border-transparent hover:border-gray-100">
              <Avatar className="h-10 w-10 border border-gray-200">
                <AvatarFallback className="bg-teal-50 text-[#2BB5B2] font-semibold">NL</AvatarFallback>
              </Avatar>
              <div className="flex flex-col">
                <span className="text-sm font-medium text-[#0A1628]">Nick's Laundromat</span>
                <span className="text-xs text-[#6B7280]">Owner</span>
              </div>
            </div>
          </div>

          <nav className="px-3 space-y-1">
            <a href="#" className="flex items-center gap-3 px-3 py-2.5 bg-[#2BB5B2]/10 text-[#2BB5B2] rounded-md font-medium text-sm">
              <LayoutDashboard className="h-4 w-4" />
              Overview
            </a>
            <a href="#" className="flex items-center gap-3 px-3 py-2.5 text-[#6B7280] hover:bg-gray-50 hover:text-[#0A1628] rounded-md font-medium text-sm transition-colors">
              <BarChart3 className="h-4 w-4" />
              Financials
            </a>
            <a href="#" className="flex items-center gap-3 px-3 py-2.5 text-[#6B7280] hover:bg-gray-50 hover:text-[#0A1628] rounded-md font-medium text-sm transition-colors">
              <Wrench className="h-4 w-4" />
              Equipment
            </a>
            <a href="#" className="flex items-center gap-3 px-3 py-2.5 text-[#6B7280] hover:bg-gray-50 hover:text-[#0A1628] rounded-md font-medium text-sm transition-colors">
              <TrendingUp className="h-4 w-4" />
              Valuation
            </a>
            <a href="#" className="flex items-center gap-3 px-3 py-2.5 text-[#6B7280] hover:bg-gray-50 hover:text-[#0A1628] rounded-md font-medium text-sm transition-colors">
              <Bot className="h-4 w-4" />
              Service Guy AI
            </a>
            <a href="#" className="flex items-center gap-3 px-3 py-2.5 text-[#6B7280] hover:bg-gray-50 hover:text-[#0A1628] rounded-md font-medium text-sm transition-colors">
              <FileText className="h-4 w-4" />
              Reports
            </a>
            <a href="#" className="flex items-center gap-3 px-3 py-2.5 text-[#6B7280] hover:bg-gray-50 hover:text-[#0A1628] rounded-md font-medium text-sm transition-colors mt-4">
              <Settings className="h-4 w-4" />
              Settings
            </a>
          </nav>
        </div>

        <div className="p-4">
          <Card className="bg-gradient-to-br from-[#0A1628] to-[#1a2b42] border-none text-white shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Star className="h-4 w-4 text-[#C8A661] fill-[#C8A661]" />
                <h4 className="font-semibold text-sm text-[#C8A661]">Pro Member</h4>
              </div>
              <p className="text-xs text-gray-300 mb-3 leading-relaxed">
                You have access to advanced analytics and Service Guy AI.
              </p>
              <Button variant="outline" size="sm" className="w-full bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white h-8 text-xs">
                Manage Plan
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        <div className="p-8 max-w-7xl mx-auto space-y-6">
          
          {/* Header */}
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <h2 className="text-2xl font-bold text-[#0A1628]">My Laundromat</h2>
              <Badge variant="secondary" className="bg-white border-gray-200 text-[#374151] hover:bg-gray-50 flex items-center gap-1 font-medium px-2.5 py-1">
                <MapPin className="h-3 w-3 text-[#2BB5B2]" /> Main St. Location
              </Badge>
            </div>
            <Button variant="outline" className="border-[#2BB5B2] text-[#2BB5B2] hover:bg-[#2BB5B2]/5 font-medium shadow-sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Location
            </Button>
          </header>

          {/* Health Score Banner */}
          <Card className="border border-gray-200 shadow-sm overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center p-6 gap-6 md:gap-8">
              {/* Left: Score */}
              <div className="flex items-center gap-5 md:border-r border-gray-100 md:pr-8 shrink-0">
                <div className="relative h-20 w-20 flex items-center justify-center rounded-full border-4 border-gray-100">
                  <svg className="absolute top-0 left-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
                    <circle 
                      cx="50" cy="50" r="46" 
                      fill="none" 
                      stroke="#2BB5B2" 
                      strokeWidth="8" 
                      strokeDasharray="289" 
                      strokeDashoffset="52" 
                      strokeLinecap="round" 
                    />
                  </svg>
                  <span className="text-2xl font-bold text-[#0A1628]">82</span>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#6B7280] uppercase tracking-wider mb-1">Business Health</h3>
                  <div className="flex items-center gap-2">
                    <span className="text-xl font-bold text-[#0A1628]">Excellent</span>
                  </div>
                </div>
              </div>
              
              {/* Middle: Sub-metrics */}
              <div className="flex-1 grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-[#6B7280] mb-1 font-medium">Revenue Trend</p>
                  <p className="text-sm font-semibold text-[#0A1628] flex items-center gap-1">
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#2BB5B2]" /> Growing
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#6B7280] mb-1 font-medium">Equipment Health</p>
                  <p className="text-sm font-semibold text-[#0A1628] flex items-center gap-1">
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#2BB5B2]" /> Stable
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#6B7280] mb-1 font-medium">Cleanliness Score</p>
                  <p className="text-sm font-semibold text-[#0A1628] flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#2BB5B2]" /> 9.2/10
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#6B7280] mb-1 font-medium">Customer Flow</p>
                  <p className="text-sm font-semibold text-[#0A1628] flex items-center gap-1">
                    <Activity className="h-3.5 w-3.5 text-[#6B7280]" /> Optimal
                  </p>
                </div>
              </div>

              {/* Right: CTA */}
              <div className="shrink-0">
                <Button className="bg-[#2BB5B2] hover:bg-[#239996] text-white shadow-sm font-medium">
                  Run Full Diagnostic
                </Button>
              </div>
            </div>
          </Card>

          {/* KPI Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border border-gray-200 shadow-sm hover:border-[#2BB5B2]/30 transition-colors">
              <CardContent className="p-5">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-2 bg-gray-50 rounded-md">
                    <DollarSign className="h-5 w-5 text-[#6B7280]" />
                  </div>
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 font-medium px-2 flex gap-1">
                    <ArrowUpRight className="h-3 w-3" /> 12%
                  </Badge>
                </div>
                <p className="text-sm font-medium text-[#6B7280]">Gross Revenue</p>
                <h3 className="text-2xl font-bold text-[#0A1628] mt-1">$14,200<span className="text-sm font-normal text-[#6B7280]">/mo</span></h3>
              </CardContent>
            </Card>

            <Card className="border border-gray-200 shadow-sm hover:border-[#2BB5B2]/30 transition-colors">
              <CardContent className="p-5">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-2 bg-gray-50 rounded-md">
                    <TrendingUp className="h-5 w-5 text-[#6B7280]" />
                  </div>
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 font-medium px-2 flex gap-1">
                    <ArrowUpRight className="h-3 w-3" /> 8%
                  </Badge>
                </div>
                <p className="text-sm font-medium text-[#6B7280]">Net Profit</p>
                <h3 className="text-2xl font-bold text-[#0A1628] mt-1">$3,840<span className="text-sm font-normal text-[#6B7280]">/mo</span></h3>
              </CardContent>
            </Card>

            <Card className="border border-gray-200 shadow-sm hover:border-[#2BB5B2]/30 transition-colors">
              <CardContent className="p-5">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-2 bg-gray-50 rounded-md">
                    <Clock className="h-5 w-5 text-[#6B7280]" />
                  </div>
                  <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 font-medium px-2 flex gap-1">
                    <ArrowDownRight className="h-3 w-3" /> 2%
                  </Badge>
                </div>
                <p className="text-sm font-medium text-[#6B7280]">Machine Uptime</p>
                <h3 className="text-2xl font-bold text-[#0A1628] mt-1">94%</h3>
              </CardContent>
            </Card>

            <Card className="border border-gray-200 shadow-sm hover:border-[#2BB5B2]/30 transition-colors">
              <CardContent className="p-5">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-2 bg-gray-50 rounded-md">
                    <Zap className="h-5 w-5 text-[#6B7280]" />
                  </div>
                  <Badge variant="outline" className="bg-gray-100 text-gray-700 border-gray-200 font-medium px-2">
                    Stable
                  </Badge>
                </div>
                <p className="text-sm font-medium text-[#6B7280]">Active Machines</p>
                <h3 className="text-2xl font-bold text-[#0A1628] mt-1">24<span className="text-sm font-normal text-[#6B7280]"> / 26</span></h3>
              </CardContent>
            </Card>
          </div>

          {/* Two Columns */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* LEFT COLUMN */}
            <div className="lg:col-span-2 space-y-6">
              {/* Revenue Chart */}
              <Card className="border border-gray-200 shadow-sm">
                <CardHeader className="pb-2 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-lg text-[#0A1628]">Revenue Overview</CardTitle>
                    <CardDescription>Last 6 months performance</CardDescription>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreVertical className="h-4 w-4 text-[#6B7280]" />
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="h-[240px] w-full flex items-end gap-2 pt-6">
                    {/* Placeholder Chart */}
                    {[40, 55, 45, 60, 75, 85].map((h, i) => (
                      <div key={i} className="flex-1 flex flex-col justify-end group">
                        <div 
                          className="w-full bg-[#2BB5B2]/20 hover:bg-[#2BB5B2]/40 rounded-t-sm transition-all border-t-2 border-[#2BB5B2]" 
                          style={{ height: `${h}%` }}
                        ></div>
                        <div className="text-center mt-2 text-xs text-[#6B7280] font-medium">
                          {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'][i]}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Recent Activity */}
              <Card className="border border-gray-200 shadow-sm">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg text-[#0A1628]">Recent Activity</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y divide-gray-100">
                    <div className="p-4 flex gap-4 hover:bg-gray-50 transition-colors">
                      <div className="h-10 w-10 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                        <Droplets className="h-5 w-5 text-blue-500" />
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start">
                          <p className="text-sm font-medium text-[#0A1628]">Water Bill Analyzed</p>
                          <span className="text-xs text-[#6B7280]">2 hours ago</span>
                        </div>
                        <p className="text-sm text-[#6B7280] mt-1">Usage is 4% higher than expected. Check for leaks in Washer #12.</p>
                      </div>
                    </div>
                    
                    <div className="p-4 flex gap-4 hover:bg-gray-50 transition-colors">
                      <div className="h-10 w-10 rounded-full bg-amber-50 flex items-center justify-center shrink-0">
                        <Wrench className="h-5 w-5 text-amber-500" />
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start">
                          <p className="text-sm font-medium text-[#0A1628]">Maintenance Ticket Completed</p>
                          <span className="text-xs text-[#6B7280]">Yesterday</span>
                        </div>
                        <p className="text-sm text-[#6B7280] mt-1">Dryer #04 heating element replaced by John D.</p>
                      </div>
                    </div>

                    <div className="p-4 flex gap-4 hover:bg-gray-50 transition-colors">
                      <div className="h-10 w-10 rounded-full bg-[#2BB5B2]/10 flex items-center justify-center shrink-0">
                        <DollarSign className="h-5 w-5 text-[#2BB5B2]" />
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start">
                          <p className="text-sm font-medium text-[#0A1628]">Weekly Collection Logged</p>
                          <span className="text-xs text-[#6B7280]">2 days ago</span>
                        </div>
                        <p className="text-sm text-[#6B7280] mt-1">$3,450 deposited from coin changers and card readers.</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* RIGHT COLUMN */}
            <div className="space-y-6">
              {/* Valuation Card */}
              <Card className="bg-[#0A1628] border-none text-white shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#2BB5B2] opacity-10 rounded-full blur-2xl -mr-10 -mt-10"></div>
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2 text-gray-300 mb-1">
                    <ShieldCheck className="h-4 w-4" />
                    <span className="text-xs font-semibold uppercase tracking-wider">Live Valuation</span>
                  </div>
                  <CardTitle className="text-3xl font-bold text-white">$420K <span className="text-xl text-gray-400 font-normal">– $520K</span></CardTitle>
                  <CardDescription className="text-gray-400 mt-1">Estimated market value</CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="space-y-3">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-400">Cap Rate</span>
                      <span className="font-medium text-white">22%</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-400">Gross Multiplier</span>
                      <span className="font-medium text-white">3.1x</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-400">Lease Remaining</span>
                      <span className="font-medium text-[#C8A661]">12 Years</span>
                    </div>
                  </div>
                  <Button className="w-full mt-6 bg-white text-[#0A1628] hover:bg-gray-100 font-medium">
                    View Full Report
                  </Button>
                </CardContent>
              </Card>

              {/* Equipment Health */}
              <Card className="border border-gray-200 shadow-sm">
                <CardHeader className="pb-4">
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-lg text-[#0A1628]">Equipment Status</CardTitle>
                    <Badge variant="outline" className="bg-red-50 text-red-600 border-red-100">2 Issues</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-3 rounded-lg border border-gray-100 bg-white shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="h-2.5 w-2.5 rounded-full bg-red-500"></div>
                      <div>
                        <p className="text-sm font-medium text-[#0A1628]">Washer #12</p>
                        <p className="text-xs text-[#6B7280]">Dexter T-400 • Error F1</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" className="text-[#2BB5B2] hover:bg-[#2BB5B2]/10 h-8">Fix</Button>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg border border-gray-100 bg-white shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="h-2.5 w-2.5 rounded-full bg-amber-500"></div>
                      <div>
                        <p className="text-sm font-medium text-[#0A1628]">Dryer #08</p>
                        <p className="text-xs text-[#6B7280]">SpeedQueen • Slow Heat</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" className="text-[#2BB5B2] hover:bg-[#2BB5B2]/10 h-8">Fix</Button>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg border border-gray-100 bg-white shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="h-2.5 w-2.5 rounded-full bg-green-500"></div>
                      <div>
                        <p className="text-sm font-medium text-[#0A1628]">Washer #01 - #11</p>
                        <p className="text-xs text-[#6B7280]">All Operational</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Bottom Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-8">
            <Card className="border border-amber-200 bg-amber-50/30 shadow-sm">
              <CardContent className="p-5 flex items-start gap-4">
                <div className="p-3 bg-amber-100 rounded-lg shrink-0">
                  <AlertCircle className="h-6 w-6 text-amber-600" />
                </div>
                <div>
                  <h4 className="text-base font-semibold text-[#0A1628]">1 Open Service Ticket</h4>
                  <p className="text-sm text-[#6B7280] mt-1 mb-3">Service Guy AI recommends addressing Washer #12 immediately to prevent bearing failure.</p>
                  <Button size="sm" className="bg-amber-500 hover:bg-amber-600 text-white shadow-sm">
                    View Ticket
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-gray-200 shadow-sm">
              <CardContent className="p-5 flex items-start gap-4">
                <div className="p-3 bg-blue-50 rounded-lg shrink-0">
                  <Building className="h-6 w-6 text-blue-600" />
                </div>
                <div className="w-full">
                  <div className="flex justify-between items-start mb-1">
                    <h4 className="text-base font-semibold text-[#0A1628]">Upcoming Expenses</h4>
                    <span className="text-sm font-bold text-[#0A1628]">$4,250</span>
                  </div>
                  <p className="text-sm text-[#6B7280] mb-3">Rent & Utilities due in 4 days.</p>
                  <Progress value={85} className="h-2 bg-gray-100" />
                </div>
              </CardContent>
            </Card>
          </div>

        </div>
      </div>
    </div>
  );
}
