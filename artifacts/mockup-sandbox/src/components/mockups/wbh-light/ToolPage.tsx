import React from "react";
import {
  ArrowLeft,
  Download,
  Bookmark,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  TrendingUp,
  Users,
  Building2,
  Share2,
  Printer,
  Mail,
  ChevronRight,
  BarChart3,
  Car,
  DollarSign,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export function ToolPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-600 pb-20">
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <button className="flex items-center gap-2 text-slate-500 hover:text-slate-900 transition-colors font-medium">
            <ArrowLeft className="w-4 h-4" />
            Back to Search
          </button>
          <div className="h-6 w-px bg-slate-200"></div>
          <div className="flex items-center gap-2 text-[#0A1628] font-semibold text-lg">
            <MapPin className="w-5 h-5 text-[#2BB5B2]" />
            1847 W Chicago Ave, Chicago IL
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="border-[#2BB5B2] text-[#2BB5B2] hover:bg-[#2BB5B2]/10 gap-2">
            <Download className="w-4 h-4" />
            Export PDF
          </Button>
          <Button className="bg-[#2BB5B2] hover:bg-[#2BB5B2]/90 text-white gap-2">
            <Bookmark className="w-4 h-4" />
            Save
          </Button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        {/* Hero Score Banner */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 border-l-4 border-l-[#2BB5B2] p-6 flex flex-col md:flex-row items-center gap-8">
          <div className="flex items-center gap-6 pr-8 border-r border-slate-200">
            <div className="relative w-24 h-24 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="none"
                  stroke="#F1F5F9"
                  strokeWidth="8"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="none"
                  stroke="#2BB5B2"
                  strokeWidth="8"
                  strokeDasharray={`${2 * Math.PI * 45}`}
                  strokeDashoffset={`${2 * Math.PI * 45 * (1 - 78 / 100)}`}
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-[#0A1628]">78</span>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">/ 100</span>
              </div>
            </div>
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-1">CLEANBI Score</h2>
              <div className="flex items-center gap-3">
                <span className="text-4xl font-extrabold text-[#0A1628]">B</span>
                <Badge className="bg-[#C8A661]/10 text-[#C8A661] hover:bg-[#C8A661]/20 font-semibold border-none px-3 py-1">
                  Good Opportunity
                </Badge>
              </div>
            </div>
          </div>

          <div className="flex-1 grid grid-cols-2 md:grid-cols-5 gap-6">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm font-medium text-slate-500">
                <div className="flex items-center gap-1.5"><Users className="w-4 h-4 text-[#2BB5B2]" /> Demo</div>
                <span className="text-[#0A1628] font-bold">82</span>
              </div>
              <Progress value={82} className="h-1.5 [&>div]:bg-[#2BB5B2]" />
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm font-medium text-slate-500">
                <div className="flex items-center gap-1.5"><Building2 className="w-4 h-4 text-amber-500" /> Comp</div>
                <span className="text-[#0A1628] font-bold">71</span>
              </div>
              <Progress value={71} className="h-1.5 [&>div]:bg-amber-500" />
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm font-medium text-slate-500">
                <div className="flex items-center gap-1.5"><Car className="w-4 h-4 text-[#2BB5B2]" /> Traffic</div>
                <span className="text-[#0A1628] font-bold">85</span>
              </div>
              <Progress value={85} className="h-1.5 [&>div]:bg-[#2BB5B2]" />
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm font-medium text-slate-500">
                <div className="flex items-center gap-1.5"><TrendingUp className="w-4 h-4 text-amber-500" /> Econ</div>
                <span className="text-[#0A1628] font-bold">74</span>
              </div>
              <Progress value={74} className="h-1.5 [&>div]:bg-amber-500" />
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm font-medium text-slate-500">
                <div className="flex items-center gap-1.5"><Activity className="w-4 h-4 text-rose-500" /> Infra</div>
                <span className="text-[#0A1628] font-bold">68</span>
              </div>
              <Progress value={68} className="h-1.5 [&>div]:bg-rose-500" />
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column (2/3) */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Revenue Projection */}
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="border-b border-slate-100 bg-white pb-4">
                <CardTitle className="text-[#0A1628] text-lg flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-[#2BB5B2]" />
                  Revenue Projection
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="flex flex-col md:flex-row items-center gap-8">
                  <div className="flex-1">
                    <p className="text-sm font-medium uppercase tracking-wider text-slate-500 mb-2">Estimated Annual Revenue</p>
                    <div className="text-4xl font-extrabold text-[#0A1628] mb-4">$180K – $240K</div>
                    <p className="text-sm text-slate-500 leading-relaxed">
                      Based on local demographics, competitive density, and average capture rates for a standard 2,500 sq ft store in this market.
                    </p>
                  </div>
                  <div className="flex-1 w-full h-40 bg-slate-50 rounded-lg border border-slate-100 flex items-end justify-around p-4 gap-2">
                    {/* Placeholder Bar Chart */}
                    <div className="w-full bg-[#2BB5B2]/20 rounded-t-sm h-[40%] relative group">
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs font-bold text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">Yr 1</div>
                    </div>
                    <div className="w-full bg-[#2BB5B2]/40 rounded-t-sm h-[65%] relative group">
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs font-bold text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">Yr 2</div>
                    </div>
                    <div className="w-full bg-[#2BB5B2]/70 rounded-t-sm h-[85%] relative group">
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs font-bold text-[#2BB5B2] opacity-0 group-hover:opacity-100 transition-opacity">Yr 3</div>
                    </div>
                    <div className="w-full bg-[#2BB5B2] rounded-t-sm h-[100%] relative group">
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs font-bold text-[#0A1628] opacity-0 group-hover:opacity-100 transition-opacity">Yr 4</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Demographics Breakdown */}
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="border-b border-slate-100 bg-white pb-4">
                <CardTitle className="text-[#0A1628] text-lg flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#2BB5B2]" />
                  Demographics Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6 grid grid-cols-2 md:grid-cols-4 gap-6">
                <div>
                  <div className="text-sm font-medium text-slate-500 mb-1">Median Income</div>
                  <div className="text-2xl font-bold text-[#0A1628]">$54,200</div>
                  <div className="text-xs text-emerald-600 font-medium mt-1 flex items-center">
                    <TrendingUp className="w-3 h-3 mr-1" /> Ideal Range
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-slate-500 mb-1">Pop. Density</div>
                  <div className="text-2xl font-bold text-[#0A1628]">18.5k</div>
                  <div className="text-xs text-slate-400 mt-1">per sq mile</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-slate-500 mb-1">Renter %</div>
                  <div className="text-2xl font-bold text-[#0A1628]">68%</div>
                  <div className="text-xs text-emerald-600 font-medium mt-1 flex items-center">
                    <TrendingUp className="w-3 h-3 mr-1" /> High Demand
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-slate-500 mb-1">Usage Index</div>
                  <div className="text-2xl font-bold text-[#0A1628]">114</div>
                  <div className="text-xs text-slate-400 mt-1">National avg = 100</div>
                </div>
              </CardContent>
            </Card>

            {/* Competition Analysis */}
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="border-b border-slate-100 bg-white pb-4">
                <CardTitle className="text-[#0A1628] text-lg flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-[#2BB5B2]" />
                  Competition Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-slate-100">
                  <div className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded bg-slate-100 flex items-center justify-center text-slate-400">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-semibold text-[#0A1628]">Suds & Duds Laundromat</div>
                        <div className="text-sm text-slate-500">0.4 miles away • 3.8 ★ (124 reviews)</div>
                      </div>
                    </div>
                    <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-200 border-none">Medium Threat</Badge>
                  </div>
                  <div className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded bg-slate-100 flex items-center justify-center text-slate-400">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-semibold text-[#0A1628]">Wash & Fold Express</div>
                        <div className="text-sm text-slate-500">0.8 miles away • 4.5 ★ (89 reviews)</div>
                      </div>
                    </div>
                    <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-200 border-none">Low Threat</Badge>
                  </div>
                  <div className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded bg-slate-100 flex items-center justify-center text-slate-400">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-semibold text-[#0A1628]">Mega Wash Laundromat</div>
                        <div className="text-sm text-slate-500">1.2 miles away • 4.2 ★ (312 reviews)</div>
                      </div>
                    </div>
                    <Badge className="bg-rose-100 text-rose-700 hover:bg-rose-200 border-none">High Threat</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Strengths */}
              <Card className="border-slate-200 shadow-sm">
                <CardHeader className="border-b border-slate-100 bg-white pb-3">
                  <CardTitle className="text-[#0A1628] text-base flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#2BB5B2]" />
                    Location Strengths
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  <ul className="space-y-3">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#2BB5B2] mt-0.5 shrink-0" />
                      <span className="text-sm text-slate-600">High renter concentration (68%) strongly correlates with laundromat usage.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#2BB5B2] mt-0.5 shrink-0" />
                      <span className="text-sm text-slate-600">Excellent visibility on main thoroughfare with 24k daily vehicles.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#2BB5B2] mt-0.5 shrink-0" />
                      <span className="text-sm text-slate-600">Proximity to two large multi-family housing developments lacking in-unit laundry.</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>

              {/* Improvement Areas */}
              <Card className="border-slate-200 shadow-sm">
                <CardHeader className="border-b border-slate-100 bg-white pb-3">
                  <CardTitle className="text-[#0A1628] text-base flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-amber-500" />
                    Improvement Areas
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  <ul className="space-y-3">
                    <li className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                      <span className="text-sm text-slate-600">Limited dedicated parking (only 8 spots) may constrain peak hour volume.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                      <span className="text-sm text-slate-600">Nearest competitor is relatively close (0.4 miles) requiring strong differentiation.</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>

          </div>

          {/* Right Column (1/3) Sidebar */}
          <div className="space-y-6">
            
            {/* Take Action */}
            <Card className="border-slate-200 shadow-sm bg-[#F8FAFC]">
              <CardHeader className="pb-3">
                <CardTitle className="text-[#0A1628] text-lg">Take Action</CardTitle>
                <p className="text-sm text-slate-500 mt-1">Ready to move forward with this location?</p>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button className="w-full bg-[#2BB5B2] hover:bg-[#2BB5B2]/90 text-white font-medium justify-between group">
                  Request Equipment Quote
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Button>
                <Button className="w-full bg-[#0A1628] hover:bg-[#0A1628]/90 text-white font-medium justify-between group">
                  Get Funding Options
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Button>
                <Button className="w-full bg-[#C8A661] hover:bg-[#C8A661]/90 text-white font-medium justify-between group shadow-sm">
                  Acquisition Bundle
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </CardContent>
            </Card>

            {/* Market Opportunity */}
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-[#0A1628] text-base flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-[#2BB5B2]" />
                  Market Opportunity
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-[#2BB5B2]/10 text-[#2BB5B2] font-bold text-center py-2 rounded-md mb-4 border border-[#2BB5B2]/20">
                  High Opportunity
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  This location scores in the top 20% of analyzed sites for laundromat viability. The strong demographic fit outweighs the minor parking constraints.
                </p>
              </CardContent>
            </Card>

            {/* Saved & Shared */}
            <Card className="border-slate-200 shadow-sm">
              <CardContent className="p-4 flex justify-around">
                <button className="flex flex-col items-center gap-1 text-slate-400 hover:text-[#2BB5B2] transition-colors">
                  <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center hover:bg-[#2BB5B2]/10 transition-colors">
                    <Bookmark className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-medium">Save</span>
                </button>
                <button className="flex flex-col items-center gap-1 text-slate-400 hover:text-[#2BB5B2] transition-colors">
                  <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center hover:bg-[#2BB5B2]/10 transition-colors">
                    <Mail className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-medium">Email</span>
                </button>
                <button className="flex flex-col items-center gap-1 text-slate-400 hover:text-[#2BB5B2] transition-colors">
                  <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center hover:bg-[#2BB5B2]/10 transition-colors">
                    <Printer className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-medium">Print</span>
                </button>
                <button className="flex flex-col items-center gap-1 text-slate-400 hover:text-[#2BB5B2] transition-colors">
                  <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center hover:bg-[#2BB5B2]/10 transition-colors">
                    <Share2 className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-medium">Share</span>
                </button>
              </CardContent>
            </Card>

          </div>
        </div>
      </main>

      {/* Bottom CTA Banner */}
      <div className="fixed bottom-0 left-0 right-0 bg-[#0A1628] text-white shadow-[0_-4px_20px_rgba(0,0,0,0.1)] z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white/10 rounded-lg flex items-center justify-center">
              <Download className="w-6 h-6 text-[#2BB5B2]" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Unlock Full CLEANBI Report</h3>
              <p className="text-sm text-slate-300">Get detailed 20-page market analysis, zoning details, and deep competitor data.</p>
            </div>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <span className="text-slate-300 font-medium">$49 or 1 Credit</span>
            <Button className="bg-[#2BB5B2] hover:bg-[#2BB5B2]/90 text-white px-8 h-11 text-base font-bold shadow-lg shadow-[#2BB5B2]/20">
              Unlock Report
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
