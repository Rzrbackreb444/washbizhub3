import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Building,
  Zap,
  Target,
  DollarSign,
  TrendingUp,
  ChevronRight,
  Brain,
  Shield,
  FileText,
  ClipboardList,
  Rocket,
  Calculator,
  BarChart3,
  AlertTriangle,
  Check,
  MapPin,
  Crown,
} from "lucide-react";

interface InvestorSectionsProps {
  activeSection: string;
  navigate: (path: string) => void;
  setActiveSection: (section: string) => void;
  sdeForm: { grossRevenue: string; ownerSalary: string; addBacks: string; multiple: string };
  setSdeForm: (fn: (prev: any) => any) => void;
  capRateForm: { noi: string; capRate: string };
  setCapRateForm: (fn: (prev: any) => any) => void;
  revMultipleForm: { annualRevenue: string; multiple: string };
  setRevMultipleForm: (fn: (prev: any) => any) => void;
}

export function InvestorSections({
  activeSection,
  navigate,
  setActiveSection,
  sdeForm,
  setSdeForm,
  capRateForm,
  setCapRateForm,
  revMultipleForm,
  setRevMultipleForm,
}: InvestorSectionsProps) {
  return (
    <>
      {activeSection === "investor-overview" && (
        <div className="space-y-6" data-testid="investor-overview-section">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold text-foreground">Portfolio Overview</h2>
              <Badge variant="outline" className="border-[#C8A661]/40 text-[#C8A661]">Investor Dashboard</Badge>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => navigate("/marketplace")} data-testid="button-browse-deals">
                <Building className="w-4 h-4 mr-1" />Browse Deals
              </Button>
              <Button size="sm" className="bg-[#C8A661] text-[#09152B]" onClick={() => navigate("/cleanbi-explorer")} data-testid="button-run-cleanbi">
                <Zap className="w-4 h-4 mr-1" />Run CLEANBI
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="bg-card border"><CardContent className="p-4 flex items-center justify-between">
              <div><p className="text-xs text-muted-foreground uppercase">Deals Tracked</p>
                <p className="text-3xl font-black text-[#C8A661]" data-testid="stat-deals-tracked">0</p></div>
              <div className="w-10 h-10 rounded-full bg-[#C8A661]/20 flex items-center justify-center"><Target className="w-5 h-5 text-[#C8A661]" /></div>
            </CardContent></Card>
            <Card className="bg-card border"><CardContent className="p-4 flex items-center justify-between">
              <div><p className="text-xs text-muted-foreground uppercase">Total Investment</p>
                <p className="text-3xl font-black text-foreground" data-testid="stat-total-investment">$0</p></div>
              <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center"><DollarSign className="w-5 h-5 text-green-400" /></div>
            </CardContent></Card>
            <Card className="bg-card border"><CardContent className="p-4 flex items-center justify-between">
              <div><p className="text-xs text-muted-foreground uppercase">Avg. Cap Rate</p>
                <p className="text-3xl font-black text-green-400" data-testid="stat-avg-cap-rate">—</p></div>
              <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center"><TrendingUp className="w-5 h-5 text-blue-400" /></div>
            </CardContent></Card>
            <Card className="bg-card border"><CardContent className="p-4 flex items-center justify-between">
              <div><p className="text-xs text-muted-foreground uppercase">CLEANBI Analyses</p>
                <p className="text-3xl font-black text-blue-400" data-testid="stat-cleanbi-analyses">0</p></div>
              <div className="w-10 h-10 rounded-full bg-[#C8A661]/20 flex items-center justify-center"><Zap className="w-5 h-5 text-[#C8A661]" /></div>
            </CardContent></Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="bg-card border">
              <CardHeader className="pb-3">
                <CardTitle className="text-foreground flex items-center gap-2">
                  <Target className="w-5 h-5 text-[#C8A661]" />Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {[
                  { label: "Analyze a Location with CLEANBI", desc: "17-factor location scoring", icon: Zap, href: "/cleanbi-explorer" },
                  { label: "Browse Marketplace Listings", desc: "Active laundromats for sale", icon: Building, href: "/marketplace" },
                  { label: "Run What-If Scenario", desc: "Model 10+ variables", icon: Brain, href: "/what-if-analysis" },
                  { label: "Check SBA Loan Readiness", desc: "Pre-qualify your deal", icon: Shield, href: "/sba-loan-readiness" },
                  { label: "Generate AI Business Plan", desc: "SBA-ready in minutes", icon: FileText, href: "/ai-business-plan" },
                  { label: "Due Diligence Checklist", desc: "47-point inspection guide", icon: ClipboardList, action: () => setActiveSection("investor-duediligence") },
                ].map((action, i) => (
                  <Button
                    key={i}
                    onClick={() => action.href ? navigate(action.href) : (action as any).action?.()}
                    className="w-full flex items-center gap-3 p-3 bg-background rounded-lg text-left hover:bg-muted/50 transition-colors"
                    data-testid={`action-investor-${i}`}
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#0A1628] flex items-center justify-center flex-shrink-0">
                      <action.icon className="w-4 h-4 text-[#C8A661]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground">{action.label}</p>
                      <p className="text-xs text-muted-foreground">{action.desc}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  </Button>
                ))}
              </CardContent>
            </Card>

            <Card className="bg-card border">
              <CardHeader className="pb-3">
                <CardTitle className="text-foreground flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-[#C8A661]" />Industry Benchmarks
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { label: "Average Laundromat Revenue", value: "$300K–$500K/yr", color: "text-[#C8A661]" },
                  { label: "Typical Cap Rate", value: "15–25%", color: "text-green-400" },
                  { label: "SDE Multiple", value: "2.5x–4.0x", color: "text-blue-400" },
                  { label: "Average Transaction Size", value: "$5–$8", color: "text-foreground" },
                  { label: "Revenue per Sq Ft", value: "$30–$50/yr", color: "text-foreground" },
                  { label: "Machine Revenue (Washer)", value: "$18K–$25K/yr", color: "text-[#C8A661]" },
                  { label: "Profit Margin", value: "20–35%", color: "text-green-400" },
                  { label: "Payback Period", value: "3–5 years", color: "text-blue-400" },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-2 bg-background rounded-lg">
                    <span className="text-sm text-muted-foreground">{item.label}</span>
                    <span className={`text-sm font-semibold ${item.color}`}>{item.value}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <Card className="bg-[#0A1628] border border-[#C8A661]/20">
            <CardContent className="p-6 flex flex-col md:flex-row items-center gap-6">
              <div className="flex-1 space-y-2">
                <h3 className="text-lg font-bold text-white">Laundromat Acquisition System</h3>
                <p className="text-sm text-white/70">Complete $297 bundle: Due Diligence Checklist, AI Business Plan, CLEANBI Report, and Deal Snapshot — everything you need to evaluate and acquire a laundromat.</p>
              </div>
              <Button className="bg-[#C8A661] text-[#09152B] whitespace-nowrap" onClick={() => navigate("/laundromat-acquisition-system")} data-testid="button-acquisition-system">
                <Rocket className="w-4 h-4 mr-1" />View Bundle
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {activeSection === "deal-pipeline" && (
        <DealPipelineSection navigate={navigate} />
      )}

      {activeSection === "investor-roi" && (
        <InvestorROISection navigate={navigate} />
      )}

      {activeSection === "investor-duediligence" && (
        <DueDiligenceSection />
      )}

      {activeSection === "investor-market" && (
        <MarketResearchSection navigate={navigate} />
      )}

      {activeSection === "investor-valuations" && (
        <ValuationToolsSection
          navigate={navigate}
          sdeForm={sdeForm}
          setSdeForm={setSdeForm}
          capRateForm={capRateForm}
          setCapRateForm={setCapRateForm}
          revMultipleForm={revMultipleForm}
          setRevMultipleForm={setRevMultipleForm}
        />
      )}
    </>
  );
}

function DealPipelineSection({ navigate }: { navigate: (p: string) => void }) {
  return (
    <div className="space-y-6" data-testid="deal-pipeline-section">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-foreground">Deal Pipeline</h2>
          <Badge variant="outline" className="border-[#C8A661]/40 text-[#C8A661]">Track Opportunities</Badge>
        </div>
        <Button size="sm" className="bg-[#C8A661] text-[#09152B]" onClick={() => navigate("/marketplace")} data-testid="button-find-deals">
          <Building className="w-4 h-4 mr-1" />Find Deals
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Prospecting", count: 0, color: "text-blue-400" },
          { label: "Under Review", count: 0, color: "text-[#C8A661]" },
          { label: "Due Diligence", count: 0, color: "text-purple-400" },
          { label: "Closed/Won", count: 0, color: "text-green-400" },
        ].map((stage, i) => (
          <Card key={i} className="bg-card border">
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground uppercase">{stage.label}</p>
              <p className={`text-3xl font-black ${stage.color}`}>{stage.count}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="bg-card border">
        <CardContent className="p-8 text-center">
          <Target className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <h3 className="font-semibold text-foreground mb-1">No Deals in Pipeline</h3>
          <p className="text-sm text-muted-foreground mb-4">Start tracking laundromat opportunities by browsing the marketplace or running a CLEANBI analysis.</p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <Button variant="outline" onClick={() => navigate("/marketplace")} data-testid="button-browse-marketplace">
              <Building className="w-4 h-4 mr-1" />Browse Marketplace
            </Button>
            <Button className="bg-[#C8A661] text-[#09152B]" onClick={() => navigate("/cleanbi-explorer")} data-testid="button-analyze-location">
              <Zap className="w-4 h-4 mr-1" />Analyze Location
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function InvestorROISection({ navigate }: { navigate: (p: string) => void }) {
  return (
    <div className="space-y-6" data-testid="investor-roi-section">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-foreground">ROI Projections</h2>
          <Badge variant="outline" className="border-[#C8A661]/40 text-[#C8A661]">Financial Modeling</Badge>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate("/calculators")} data-testid="button-full-calculators">
          <Calculator className="w-4 h-4 mr-1" />Full Calculator Suite
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {[
          { title: "5-Year Projection", desc: "Model revenue growth, expenses, and equipment replacement costs", icon: TrendingUp, color: "text-green-400" },
          { title: "Cash-on-Cash Return", desc: "Calculate annual returns relative to your initial investment", icon: DollarSign, color: "text-[#C8A661]" },
          { title: "Break-Even Analysis", desc: "Determine when your investment becomes profitable", icon: Target, color: "text-blue-400" },
        ].map((tool, i) => (
          <Card key={i} className="bg-card border">
            <CardContent className="p-6 text-center">
              <div className="w-14 h-14 rounded-xl bg-[#0A1628] flex items-center justify-center mx-auto mb-4">
                <tool.icon className={`w-7 h-7 ${tool.color}`} />
              </div>
              <h3 className="font-semibold text-foreground mb-1">{tool.title}</h3>
              <p className="text-sm text-muted-foreground mb-4">{tool.desc}</p>
              <Button variant="outline" className="w-full" onClick={() => navigate("/calculators")} data-testid={`button-roi-tool-${i}`}>
                Open Calculator
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function DueDiligenceSection() {
  return (
    <div className="space-y-6" data-testid="investor-duediligence-section">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-foreground">Due Diligence</h2>
          <Badge variant="outline" className="border-[#C8A661]/40 text-[#C8A661]">47-Point Checklist</Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          { category: "Financial Verification", items: ["2–3 years tax returns", "P&L statements verified", "Bank statements match reported revenue", "Utility bills cross-referenced", "Vendor invoices reviewed"] },
          { category: "Physical Inspection", items: ["Equipment age & condition", "Plumbing & drainage status", "HVAC system inspection", "Parking lot condition", "ADA compliance check"] },
          { category: "Lease & Legal", items: ["Lease term remaining (5+ yrs ideal)", "Rent escalation clauses", "Assignment/sublease rights", "Exclusive use provisions", "Environmental compliance"] },
          { category: "Market Analysis", items: ["Competition within 3-mile radius", "Population density & demographics", "Traffic patterns & visibility", "Anchor tenants nearby", "Area growth trajectory"] },
        ].map((group, i) => (
          <Card key={i} className="bg-card border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-[#C8A661]">{group.category}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {group.items.map((item, j) => (
                <div key={j} className="flex items-center gap-2 p-2 bg-background rounded-lg">
                  <div className="w-5 h-5 rounded border border-muted-foreground/30 flex items-center justify-center flex-shrink-0">
                    <Check className="w-3 h-3 text-transparent" />
                  </div>
                  <span className="text-sm text-foreground">{item}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function MarketResearchSection({ navigate }: { navigate: (p: string) => void }) {
  return (
    <div className="space-y-6" data-testid="investor-market-section">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-foreground">Market Research</h2>
          <Badge variant="outline" className="border-[#C8A661]/40 text-[#C8A661]">Data & Insights</Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[
          { title: "CLEANBI Location Intelligence", desc: "17-factor weighted scoring with demographic data, competitor mapping, and revenue projections", icon: MapPin, href: "/cleanbi-explorer" },
          { title: "Industry Data Center", desc: "Access laundromat industry statistics, benchmarks, and trends from our proprietary database", icon: BarChart3, href: "/industry-data" },
          { title: "City Market Guides", desc: "Deep-dive analysis of specific metro areas for laundromat investment opportunities", icon: Building, href: "/city-guides" },
          { title: "Competitive Analysis Maps", desc: "Interactive maps showing competitor density, market gaps, and opportunity zones", icon: Target, href: "/cleanbi-map" },
        ].map((tool, i) => (
          <Card key={i} className="bg-card border hover-elevate cursor-pointer" onClick={() => navigate(tool.href)} data-testid={`card-market-tool-${i}`}>
            <CardContent className="p-5 flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#0A1628] flex items-center justify-center flex-shrink-0">
                <tool.icon className="w-6 h-6 text-[#C8A661]" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1">{tool.title}</h3>
                <p className="text-sm text-muted-foreground">{tool.desc}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function ValuationToolsSection({
  navigate,
  sdeForm,
  setSdeForm,
  capRateForm,
  setCapRateForm,
  revMultipleForm,
  setRevMultipleForm,
}: {
  navigate: (p: string) => void;
  sdeForm: { grossRevenue: string; ownerSalary: string; addBacks: string; multiple: string };
  setSdeForm: (fn: (prev: any) => any) => void;
  capRateForm: { noi: string; capRate: string };
  setCapRateForm: (fn: (prev: any) => any) => void;
  revMultipleForm: { annualRevenue: string; multiple: string };
  setRevMultipleForm: (fn: (prev: any) => any) => void;
}) {
  return (
    <div className="space-y-6" data-testid="investor-valuations-section">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-foreground">Valuation Tools</h2>
          <Badge variant="outline" className="border-[#C8A661]/40 text-[#C8A661]">Price Analysis</Badge>
        </div>
        <Button size="sm" className="bg-[#C8A661] text-[#09152B]" onClick={() => navigate("/calculators")} data-testid="button-all-calculators">
          <Calculator className="w-4 h-4 mr-1" />Full Calculator Suite
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="bg-card border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-foreground">SDE Multiple Method</CardTitle>
            <p className="text-xs text-muted-foreground">Most common for laundromats under $1M</p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="p-3 bg-[#0A1628] rounded-lg">
              <p className="text-sm font-mono text-[#C8A661]">Value = SDE x Multiple (2.5x–4.0x)</p>
            </div>
            <div className="space-y-2">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Annual Gross Revenue</Label>
                <Input type="number" className="bg-background border" placeholder="e.g., 350000" value={sdeForm.grossRevenue} onChange={e => setSdeForm((p: any) => ({ ...p, grossRevenue: e.target.value }))} data-testid="input-sde-revenue" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Owner Salary/Benefits</Label>
                <Input type="number" className="bg-background border" placeholder="e.g., 60000" value={sdeForm.ownerSalary} onChange={e => setSdeForm((p: any) => ({ ...p, ownerSalary: e.target.value }))} data-testid="input-sde-salary" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Add-backs (depreciation, one-time)</Label>
                <Input type="number" className="bg-background border" placeholder="e.g., 25000" value={sdeForm.addBacks} onChange={e => setSdeForm((p: any) => ({ ...p, addBacks: e.target.value }))} data-testid="input-sde-addbacks" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Multiple (2.5x–4.0x)</Label>
                <Input type="number" step="0.1" className="bg-background border" value={sdeForm.multiple} onChange={e => setSdeForm((p: any) => ({ ...p, multiple: e.target.value }))} data-testid="input-sde-multiple" />
              </div>
            </div>
            {(() => {
              const rev = parseFloat(sdeForm.grossRevenue) || 0;
              const salary = parseFloat(sdeForm.ownerSalary) || 0;
              const adds = parseFloat(sdeForm.addBacks) || 0;
              const mult = parseFloat(sdeForm.multiple) || 3.0;
              const sde = rev > 0 ? rev * 0.30 + salary + adds : 0;
              const value = sde * mult;
              if (value <= 0) return <p className="text-xs text-muted-foreground/70 p-2 bg-background rounded">SDE = Net Income + Owner Salary + Add-backs</p>;
              return (
                <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-lg space-y-1">
                  <div className="flex justify-between text-xs"><span className="text-muted-foreground">SDE</span><span className="text-foreground font-medium">${sde.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span></div>
                  <div className="flex justify-between text-xs"><span className="text-muted-foreground">Multiple</span><span className="text-foreground font-medium">{mult}x</span></div>
                  <div className="flex justify-between text-sm border-t border-green-500/20 pt-1"><span className="text-green-400 font-semibold">Estimated Value</span><span className="text-green-400 font-bold">${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span></div>
                </div>
              );
            })()}
          </CardContent>
        </Card>

        <Card className="bg-card border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-foreground">Cap Rate Method</CardTitle>
            <p className="text-xs text-muted-foreground">Preferred by commercial investors</p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="p-3 bg-[#0A1628] rounded-lg">
              <p className="text-sm font-mono text-[#C8A661]">Value = NOI / Cap Rate</p>
            </div>
            <div className="space-y-2">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Net Operating Income (annual)</Label>
                <Input type="number" className="bg-background border" placeholder="e.g., 80000" value={capRateForm.noi} onChange={e => setCapRateForm((p: any) => ({ ...p, noi: e.target.value }))} data-testid="input-cap-noi" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Target Cap Rate (%)</Label>
                <Input type="number" step="0.5" className="bg-background border" placeholder="e.g., 8" value={capRateForm.capRate} onChange={e => setCapRateForm((p: any) => ({ ...p, capRate: e.target.value }))} data-testid="input-cap-rate" />
              </div>
            </div>
            {(() => {
              const noi = parseFloat(capRateForm.noi) || 0;
              const rate = parseFloat(capRateForm.capRate) || 0;
              const value = rate > 0 && noi > 0 ? noi / (rate / 100) : 0;
              if (value <= 0) return <p className="text-xs text-muted-foreground/70 p-2 bg-background rounded">Higher cap rate = higher return but potentially higher risk</p>;
              return (
                <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-lg space-y-1">
                  <div className="flex justify-between text-xs"><span className="text-muted-foreground">NOI</span><span className="text-foreground font-medium">${noi.toLocaleString()}</span></div>
                  <div className="flex justify-between text-xs"><span className="text-muted-foreground">Cap Rate</span><span className="text-foreground font-medium">{rate}%</span></div>
                  <div className="flex justify-between text-sm border-t border-green-500/20 pt-1"><span className="text-green-400 font-semibold">Estimated Value</span><span className="text-green-400 font-bold">${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span></div>
                </div>
              );
            })()}
          </CardContent>
        </Card>

        <Card className="bg-card border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-foreground">Revenue Multiple</CardTitle>
            <p className="text-xs text-muted-foreground">Quick estimation method</p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="p-3 bg-[#0A1628] rounded-lg">
              <p className="text-sm font-mono text-[#C8A661]">Value = Annual Revenue x 1.0–2.5x</p>
            </div>
            <div className="space-y-2">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Annual Gross Revenue</Label>
                <Input type="number" className="bg-background border" placeholder="e.g., 300000" value={revMultipleForm.annualRevenue} onChange={e => setRevMultipleForm((p: any) => ({ ...p, annualRevenue: e.target.value }))} data-testid="input-rev-revenue" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Multiple (1.0–2.5x)</Label>
                <Input type="number" step="0.1" className="bg-background border" value={revMultipleForm.multiple} onChange={e => setRevMultipleForm((p: any) => ({ ...p, multiple: e.target.value }))} data-testid="input-rev-multiple" />
              </div>
            </div>
            {(() => {
              const rev = parseFloat(revMultipleForm.annualRevenue) || 0;
              const mult = parseFloat(revMultipleForm.multiple) || 0;
              const value = rev * mult;
              if (value <= 0) return <p className="text-xs text-muted-foreground/70 p-2 bg-background rounded">Use 1.0x for distressed, 2.5x for turnkey with strong growth</p>;
              return (
                <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-lg space-y-1">
                  <div className="flex justify-between text-xs"><span className="text-muted-foreground">Revenue</span><span className="text-foreground font-medium">${rev.toLocaleString()}</span></div>
                  <div className="flex justify-between text-xs"><span className="text-muted-foreground">Multiple</span><span className="text-foreground font-medium">{mult}x</span></div>
                  <div className="flex justify-between text-sm border-t border-green-500/20 pt-1"><span className="text-green-400 font-semibold">Estimated Value</span><span className="text-green-400 font-bold">${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span></div>
                </div>
              );
            })()}
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card border">
        <CardHeader className="pb-3">
          <CardTitle className="text-foreground flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-[#C8A661]" />Red Flags in Valuation
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {[
              "Seller refuses to share tax returns",
              "Revenue can't be verified with bank deposits",
              "Lease has less than 5 years remaining",
              "Equipment is 15+ years old",
              "Asking price above 4x SDE",
              "No explanation for revenue fluctuations",
              "Deferred maintenance visible on-site",
              "Unusually low utility bills relative to revenue",
            ].map((flag, i) => (
              <div key={i} className="flex items-start gap-2 p-2 bg-background rounded-lg">
                <AlertTriangle className="w-4 h-4 text-[#C8A661] flex-shrink-0 mt-0.5" />
                <span className="text-sm text-foreground">{flag}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
