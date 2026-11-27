import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertTriangle,
  Calculator,
  Calendar,
  Check,
  Coins,
  DollarSign,
  Droplets,
  PieChart,
  Receipt,
  Scale,
  Sparkles,
  TrendingUp,
  Users,
  Wrench,
  Zap,
} from "lucide-react";

interface CalculatorsSectionProps {
  activeCalculator: string;
  setActiveCalculator: (v: any) => void;
  pricingForm: any;
  setPricingForm: (v: any) => void;
  settingsForm: any;
  maintCalcForm: any;
  setMaintCalcForm: (v: any) => void;
  dtCalcForm: any;
  setDtCalcForm: (v: any) => void;
  toast: (opts: any) => void;
}

export function CalculatorsSection({
  activeCalculator,
  setActiveCalculator,
  pricingForm,
  setPricingForm,
  settingsForm,
  maintCalcForm,
  setMaintCalcForm,
  dtCalcForm,
  setDtCalcForm,
  toast,
}: CalculatorsSectionProps) {
  return (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                      <Calculator className="w-5 h-5 text-[#C8A661]" />
                      Business Calculators
                    </h2>
                    <p className="text-sm text-muted-foreground">Professional tools to optimize your laundromat operations</p>
                  </div>
                </div>

                {/* Calculator Tabs */}
                <div className="flex flex-wrap gap-2 border-b border-border pb-3">
                  {[
                    { id: "pricing", label: "Pricing", icon: DollarSign },
                    { id: "profitability", label: "Profitability", icon: TrendingUp },
                    { id: "labor", label: "Labor Cost", icon: Users },
                    { id: "roi", label: "ROI Projector", icon: PieChart },
                    { id: "maintenance", label: "Maint. Cost", icon: Wrench },
                    { id: "downtime", label: "Downtime Loss", icon: AlertTriangle },
                  ].map((tab) => (
                    <Button
                      key={tab.id}
                      variant={activeCalculator === tab.id ? "default" : "outline"}
                      className={`gap-2 ${activeCalculator === tab.id ? "bg-[#C8A661] hover:bg-[#9A7209]" : ""}`}
                      onClick={() => setActiveCalculator(tab.id as typeof activeCalculator)}
                      data-testid={`tab-calculator-${tab.id}`}
                    >
                      <tab.icon className="w-4 h-4" />
                      {tab.label}
                    </Button>
                  ))}
                </div>

                {/* Pricing Calculator */}
                {activeCalculator === "pricing" && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="bg-card border" data-testid="card-pricing-calculator">
                      <CardHeader>
                        <CardTitle className="text-foreground flex items-center gap-2">
                          <DollarSign className="w-5 h-5 text-[#C8A661]" />
                          Pricing Calculator
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-1.5">
                          <Label className="text-muted-foreground text-sm">Weight (lbs)</Label>
                          <div className="relative">
                            <Scale className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
                            <Input
                              type="number"
                              step="0.1"
                              placeholder="Enter weight"
                              className="bg-background border text-foreground pl-10"
                              value={pricingForm.weight}
                              onChange={(e) => setPricingForm({ ...pricingForm, weight: e.target.value })}
                              data-testid="input-pricing-weight"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-muted-foreground text-sm">Service Type</Label>
                          <Select 
                            value={pricingForm.serviceType}
                            onValueChange={(value: "wdf" | "dry_cleaning" | "pud") => setPricingForm({ ...pricingForm, serviceType: value })}
                          >
                            <SelectTrigger className="bg-background border text-foreground" data-testid="select-pricing-service">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="wdf">Wash-Dry-Fold</SelectItem>
                              <SelectItem value="dry_cleaning">Dry Cleaning</SelectItem>
                              <SelectItem value="pud">Pickup & Delivery</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-muted-foreground text-sm">Extras</Label>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="flex items-center space-x-2">
                              <Checkbox 
                                id="rush"
                                checked={pricingForm.rush}
                                onCheckedChange={(checked) => setPricingForm({ ...pricingForm, rush: !!checked })}
                                data-testid="checkbox-pricing-rush"
                              />
                              <Label htmlFor="rush" className="text-sm text-foreground flex items-center gap-1">
                                <Zap className="w-3 h-3 text-[#C8A661]" /> Rush
                              </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Checkbox 
                                id="starch"
                                checked={pricingForm.starch}
                                onCheckedChange={(checked) => setPricingForm({ ...pricingForm, starch: !!checked })}
                                data-testid="checkbox-pricing-starch"
                              />
                              <Label htmlFor="starch" className="text-sm text-foreground">Starch</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Checkbox 
                                id="fabricSoftener"
                                checked={pricingForm.fabricSoftener}
                                onCheckedChange={(checked) => setPricingForm({ ...pricingForm, fabricSoftener: !!checked })}
                                data-testid="checkbox-pricing-softener"
                              />
                              <Label htmlFor="fabricSoftener" className="text-sm text-foreground flex items-center gap-1">
                                <Droplets className="w-3 h-3 text-cyan-400" /> Fabric Softener
                              </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Checkbox 
                                id="specialCare"
                                checked={pricingForm.specialCare}
                                onCheckedChange={(checked) => setPricingForm({ ...pricingForm, specialCare: !!checked })}
                                data-testid="checkbox-pricing-special"
                              />
                              <Label htmlFor="specialCare" className="text-sm text-foreground flex items-center gap-1">
                                <Sparkles className="w-3 h-3 text-purple-400" /> Special Care
                              </Label>
                            </div>
                          </div>
                        </div>

                        <Button 
                          className="w-full bg-[#C8A661] hover:bg-[#9A7209] text-white"
                          onClick={() => pricingCalculatorMutation.mutate(pricingForm)}
                          disabled={!pricingForm.weight || pricingCalculatorMutation.isPending}
                          data-testid="button-calculate-pricing"
                        >
                          {pricingCalculatorMutation.isPending ? (
                            <>
                              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                              Calculating...
                            </>
                          ) : (
                            <>
                              <Calculator className="w-4 h-4 mr-2" />
                              Calculate Price
                            </>
                          )}
                        </Button>
                      </CardContent>
                    </Card>

                    {/* Pricing Results */}
                    <Card className="bg-gradient-to-br from-[#1e3a5f] to-[#1e3a5f]/80 border-[#C8A661]/20" data-testid="card-pricing-results">
                      <CardHeader>
                        <CardTitle className="text-white flex items-center gap-2">
                          <Receipt className="w-5 h-5 text-[#C8A661]" />
                          Price Breakdown
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {pricingResult ? (
                          <div className="space-y-4">
                            <div className="space-y-3">
                              <div className="flex justify-between items-center py-2 border-b border-white/10">
                                <span className="text-white/70">Base Price</span>
                                <span className="text-white font-semibold">${pricingResult.basePrice.toFixed(2)}</span>
                              </div>
                              <div className="flex justify-between items-center py-2 border-b border-white/10">
                                <span className="text-white/70">Extras</span>
                                <span className="text-white font-semibold">${pricingResult.extras.toFixed(2)}</span>
                              </div>
                              {pricingResult.rushSurcharge > 0 && (
                                <div className="flex justify-between items-center py-2 border-b border-white/10">
                                  <span className="text-[#C8A661] flex items-center gap-1">
                                    <Zap className="w-3 h-3" /> Rush Surcharge
                                  </span>
                                  <span className="text-[#C8A661] font-semibold">${pricingResult.rushSurcharge.toFixed(2)}</span>
                                </div>
                              )}
                              <div className="flex justify-between items-center py-2 border-b border-white/10">
                                <span className="text-white/70">Tax ({settingsForm.taxRate}%)</span>
                                <span className="text-white font-semibold">${pricingResult.tax.toFixed(2)}</span>
                              </div>
                            </div>
                            <div className="flex justify-between items-center py-4 bg-white/10 rounded-lg px-4">
                              <span className="text-white text-lg font-bold">Total</span>
                              <span className="text-3xl font-black text-[#C8A661]">${pricingResult.total.toFixed(2)}</span>
                            </div>
                            <Button 
                              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                              onClick={() => {
                                toast({
                                  title: "Applied to Order",
                                  description: `Price of $${pricingResult.total.toFixed(2)} applied to current order`,
                                });
                              }}
                              data-testid="button-apply-pricing"
                            >
                              <Check className="w-4 h-4 mr-2" />
                              Apply to Order
                            </Button>
                          </div>
                        ) : (
                          <div className="text-center py-8">
                            <Calculator className="w-12 h-12 text-white/30 mx-auto mb-3" />
                            <p className="text-white/50">Enter weight and options to calculate price</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* Profitability Calculator */}
                {activeCalculator === "profitability" && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <Card className="bg-card border" data-testid="card-profitability-calculator">
                      <CardHeader>
                        <CardTitle className="text-foreground flex items-center gap-2">
                          <TrendingUp className="w-5 h-5 text-[#C8A661]" />
                          Monthly Inputs
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-1.5">
                          <Label className="text-muted-foreground text-sm">Monthly Revenue</Label>
                          <div className="relative">
                            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
                            <Input
                              type="number"
                              placeholder="e.g., 50000"
                              className="bg-background border text-foreground pl-10"
                              value={profitabilityForm.monthlyRevenue}
                              onChange={(e) => setProfitabilityForm({ ...profitabilityForm, monthlyRevenue: e.target.value })}
                              data-testid="input-profit-revenue"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Labor Cost</Label>
                            <Input
                              type="number"
                              placeholder="0"
                              className="bg-background border text-foreground"
                              value={profitabilityForm.laborCost}
                              onChange={(e) => setProfitabilityForm({ ...profitabilityForm, laborCost: e.target.value })}
                              data-testid="input-profit-labor"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Utilities</Label>
                            <Input
                              type="number"
                              placeholder="0"
                              className="bg-background border text-foreground"
                              value={profitabilityForm.utilitiesCost}
                              onChange={(e) => setProfitabilityForm({ ...profitabilityForm, utilitiesCost: e.target.value })}
                              data-testid="input-profit-utilities"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Supplies</Label>
                            <Input
                              type="number"
                              placeholder="0"
                              className="bg-background border text-foreground"
                              value={profitabilityForm.suppliesCost}
                              onChange={(e) => setProfitabilityForm({ ...profitabilityForm, suppliesCost: e.target.value })}
                              data-testid="input-profit-supplies"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Rent</Label>
                            <Input
                              type="number"
                              placeholder="0"
                              className="bg-background border text-foreground"
                              value={profitabilityForm.rentCost}
                              onChange={(e) => setProfitabilityForm({ ...profitabilityForm, rentCost: e.target.value })}
                              data-testid="input-profit-rent"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Equipment</Label>
                            <Input
                              type="number"
                              placeholder="0"
                              className="bg-background border text-foreground"
                              value={profitabilityForm.equipmentCost}
                              onChange={(e) => setProfitabilityForm({ ...profitabilityForm, equipmentCost: e.target.value })}
                              data-testid="input-profit-equipment"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Other</Label>
                            <Input
                              type="number"
                              placeholder="0"
                              className="bg-background border text-foreground"
                              value={profitabilityForm.otherCosts}
                              onChange={(e) => setProfitabilityForm({ ...profitabilityForm, otherCosts: e.target.value })}
                              data-testid="input-profit-other"
                            />
                          </div>
                        </div>

                        <Button 
                          className="w-full bg-[#C8A661] hover:bg-[#9A7209] text-white"
                          onClick={() => profitabilityCalculatorMutation.mutate(profitabilityForm)}
                          disabled={!profitabilityForm.monthlyRevenue || profitabilityCalculatorMutation.isPending}
                          data-testid="button-calculate-profitability"
                        >
                          {profitabilityCalculatorMutation.isPending ? (
                            <>
                              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                              Analyzing...
                            </>
                          ) : (
                            <>
                              <Calculator className="w-4 h-4 mr-2" />
                              Analyze Profitability
                            </>
                          )}
                        </Button>
                      </CardContent>
                    </Card>

                    {/* Profitability Results */}
                    <Card className="bg-card border lg:col-span-2" data-testid="card-profitability-results">
                      <CardHeader>
                        <CardTitle className="text-foreground flex items-center gap-2">
                          <BarChart3 className="w-5 h-5 text-[#C8A661]" />
                          Profitability Analysis
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {profitabilityResult ? (
                          <div className="space-y-6">
                            {/* Key Metrics */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                              <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                                <p className="text-xs text-muted-foreground mb-1">Gross Profit</p>
                                <p className="text-xl font-bold text-emerald-400">${profitabilityResult.grossProfit?.toLocaleString()}</p>
                                <p className="text-xs text-emerald-400">{profitabilityResult.grossMargin?.toFixed(1)}% margin</p>
                              </div>
                              <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
                                <p className="text-xs text-muted-foreground mb-1">Net Profit</p>
                                <p className="text-xl font-bold text-blue-400">${profitabilityResult.netProfit?.toLocaleString()}</p>
                                <p className="text-xs text-blue-400">{profitabilityResult.netMargin?.toFixed(1)}% margin</p>
                              </div>
                              <div className="p-4 rounded-lg bg-[#C8A661]/10 border border-[#C8A661]/20">
                                <p className="text-xs text-muted-foreground mb-1">Break-Even</p>
                                <p className="text-xl font-bold text-[#C8A661]">{profitabilityResult.breakEven?.days || 0} days</p>
                                <p className="text-xs text-[#C8A661]">${profitabilityResult.breakEven?.revenue?.toLocaleString()}</p>
                              </div>
                              <div className="p-4 rounded-lg bg-purple-500/10 border border-purple-500/20">
                                <p className="text-xs text-muted-foreground mb-1">Health Score</p>
                                <p className="text-xl font-bold text-purple-400">{profitabilityResult.healthScore}/100</p>
                                <p className="text-xs text-purple-400">{profitabilityResult.healthScore >= 80 ? "Excellent" : profitabilityResult.healthScore >= 60 ? "Good" : "Needs Work"}</p>
                              </div>
                            </div>

                            {/* Yearly Projection & Growth Scenarios */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="p-4 rounded-lg bg-muted/30 border">
                                <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                                  <Calendar className="w-4 h-4 text-[#C8A661]" />
                                  Yearly Projection
                                </h4>
                                <div className="space-y-2">
                                  <div className="flex justify-between">
                                    <span className="text-sm text-muted-foreground">Annual Revenue</span>
                                    <span className="text-sm font-semibold text-foreground">${profitabilityResult.yearlyProjection?.revenue?.toLocaleString()}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-sm text-muted-foreground">Annual Profit</span>
                                    <span className="text-sm font-semibold text-emerald-400">${profitabilityResult.yearlyProjection?.profit?.toLocaleString()}</span>
                                  </div>
                                </div>
                              </div>
                              <div className="p-4 rounded-lg bg-muted/30 border">
                                <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                                  <TrendingUp className="w-4 h-4 text-[#C8A661]" />
                                  Growth Scenarios
                                </h4>
                                <div className="space-y-2">
                                  <div className="flex justify-between">
                                    <span className="text-sm text-muted-foreground">Conservative (+5%)</span>
                                    <span className="text-sm font-semibold text-foreground">${profitabilityResult.growthScenarios?.conservative?.yearlyProfit?.toLocaleString()}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-sm text-muted-foreground">Moderate (+10%)</span>
                                    <span className="text-sm font-semibold text-foreground">${profitabilityResult.growthScenarios?.moderate?.yearlyProfit?.toLocaleString()}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-sm text-muted-foreground">Aggressive (+20%)</span>
                                    <span className="text-sm font-semibold text-emerald-400">${profitabilityResult.growthScenarios?.aggressive?.yearlyProfit?.toLocaleString()}</span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Expense Breakdown */}
                            {profitabilityResult.expenseBreakdown && (
                              <div className="p-4 rounded-lg bg-muted/30 border">
                                <h4 className="text-sm font-semibold text-foreground mb-3">Expense Breakdown</h4>
                                <div className="space-y-2">
                                  {Object.entries(profitabilityResult.expenseBreakdown).map(([key, value]: [string, any]) => (
                                    <div key={key} className="flex items-center gap-3">
                                      <div className="flex-1">
                                        <div className="flex justify-between text-sm mb-1">
                                          <span className="text-muted-foreground capitalize">{key}</span>
                                          <span className="text-foreground">${value.amount?.toLocaleString()} ({value.percentage?.toFixed(1)}%)</span>
                                        </div>
                                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                                          <div 
                                            className="h-full bg-[#C8A661] rounded-full transition-all"
                                            style={{ width: `${Math.min(value.percentage || 0, 100)}%` }}
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Recommendations */}
                            {profitabilityResult.recommendations && profitabilityResult.recommendations.length > 0 && (
                              <div className="p-4 rounded-lg bg-[#1e3a5f]/10 border border-[#1e3a5f]/20">
                                <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                                  <Lightbulb className="w-4 h-4 text-[#C8A661]" />
                                  Recommendations
                                </h4>
                                <ul className="space-y-2">
                                  {profitabilityResult.recommendations.map((rec: string, idx: number) => (
                                    <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                                      <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                                      {rec}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="text-center py-12">
                            <BarChart3 className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                            <p className="text-muted-foreground">Enter your monthly figures to analyze profitability</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* Labor Cost Calculator */}
                {activeCalculator === "labor" && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="bg-card border" data-testid="card-labor-calculator">
                      <CardHeader>
                        <CardTitle className="text-foreground flex items-center gap-2">
                          <Users className="w-5 h-5 text-[#C8A661]" />
                          Labor Inputs
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Number of Employees</Label>
                            <Input
                              type="number"
                              placeholder="e.g., 5"
                              className="bg-background border text-foreground"
                              value={laborForm.numberOfEmployees}
                              onChange={(e) => setLaborForm({ ...laborForm, numberOfEmployees: e.target.value })}
                              data-testid="input-labor-employees"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Avg Hourly Wage ($)</Label>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="e.g., 15.00"
                              className="bg-background border text-foreground"
                              value={laborForm.averageHourlyWage}
                              onChange={(e) => setLaborForm({ ...laborForm, averageHourlyWage: e.target.value })}
                              data-testid="input-labor-wage"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Avg Hours/Week</Label>
                            <Input
                              type="number"
                              placeholder="e.g., 35"
                              className="bg-background border text-foreground"
                              value={laborForm.averageHoursPerWeek}
                              onChange={(e) => setLaborForm({ ...laborForm, averageHoursPerWeek: e.target.value })}
                              data-testid="input-labor-hours"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Payroll Tax (%)</Label>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="7.65"
                              className="bg-background border text-foreground"
                              value={laborForm.payrollTaxRate}
                              onChange={(e) => setLaborForm({ ...laborForm, payrollTaxRate: e.target.value })}
                              data-testid="input-labor-tax"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Benefits/Employee ($)</Label>
                            <Input
                              type="number"
                              placeholder="e.g., 200"
                              className="bg-background border text-foreground"
                              value={laborForm.benefitsCostPerEmployee}
                              onChange={(e) => setLaborForm({ ...laborForm, benefitsCostPerEmployee: e.target.value })}
                              data-testid="input-labor-benefits"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Monthly lbs (optional)</Label>
                            <Input
                              type="number"
                              placeholder="e.g., 10000"
                              className="bg-background border text-foreground"
                              value={laborForm.monthlyPounds}
                              onChange={(e) => setLaborForm({ ...laborForm, monthlyPounds: e.target.value })}
                              data-testid="input-labor-pounds"
                            />
                          </div>
                        </div>

                        <Button 
                          className="w-full bg-[#C8A661] hover:bg-[#9A7209] text-white"
                          onClick={() => laborCalculatorMutation.mutate(laborForm)}
                          disabled={!laborForm.numberOfEmployees || !laborForm.averageHourlyWage || laborCalculatorMutation.isPending}
                          data-testid="button-calculate-labor"
                        >
                          {laborCalculatorMutation.isPending ? (
                            <>
                              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                              Calculating...
                            </>
                          ) : (
                            <>
                              <Calculator className="w-4 h-4 mr-2" />
                              Calculate Labor Costs
                            </>
                          )}
                        </Button>
                      </CardContent>
                    </Card>

                    {/* Labor Results */}
                    <Card className="bg-gradient-to-br from-[#1e3a5f] to-[#1e3a5f]/80 border-[#C8A661]/20" data-testid="card-labor-results">
                      <CardHeader>
                        <CardTitle className="text-white flex items-center gap-2">
                          <Coins className="w-5 h-5 text-[#C8A661]" />
                          Labor Cost Analysis
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {laborResult ? (
                          <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div className="p-4 rounded-lg bg-white/10">
                                <p className="text-xs text-white/60 mb-1">Weekly Cost</p>
                                <p className="text-2xl font-bold text-white">${laborResult.weeklyLaborCost?.toLocaleString()}</p>
                              </div>
                              <div className="p-4 rounded-lg bg-white/10">
                                <p className="text-xs text-white/60 mb-1">Monthly Cost</p>
                                <p className="text-2xl font-bold text-[#C8A661]">${laborResult.monthlyLaborCost?.toLocaleString()}</p>
                              </div>
                              <div className="p-4 rounded-lg bg-white/10">
                                <p className="text-xs text-white/60 mb-1">Annual Cost</p>
                                <p className="text-2xl font-bold text-white">${laborResult.annualLaborCost?.toLocaleString()}</p>
                              </div>
                              <div className="p-4 rounded-lg bg-white/10">
                                <p className="text-xs text-white/60 mb-1">Cost per Hour</p>
                                <p className="text-2xl font-bold text-white">${laborResult.costPerHour?.toFixed(2)}</p>
                              </div>
                            </div>
                            {laborResult.costPerPound !== null && (
                              <div className="p-4 rounded-lg bg-emerald-500/20 border border-emerald-500/30">
                                <div className="flex justify-between items-center">
                                  <span className="text-white/80">Labor Cost per Pound</span>
                                  <span className="text-2xl font-bold text-emerald-400">${laborResult.costPerPound?.toFixed(3)}</span>
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="text-center py-12">
                            <Users className="w-12 h-12 text-white/30 mx-auto mb-3" />
                            <p className="text-white/50">Enter employee details to calculate labor costs</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* ROI Calculator */}
                {activeCalculator === "roi" && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="bg-card border" data-testid="card-roi-calculator">
                      <CardHeader>
                        <CardTitle className="text-foreground flex items-center gap-2">
                          <Cog className="w-5 h-5 text-[#C8A661]" />
                          Machine Investment
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-1.5">
                          <Label className="text-muted-foreground text-sm">Machine Cost ($)</Label>
                          <div className="relative">
                            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
                            <Input
                              type="number"
                              placeholder="e.g., 25000"
                              className="bg-background border text-foreground pl-10"
                              value={roiForm.machineCost}
                              onChange={(e) => setRoiForm({ ...roiForm, machineCost: e.target.value })}
                              data-testid="input-roi-cost"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Cycles per Day</Label>
                            <Input
                              type="number"
                              placeholder="e.g., 20"
                              className="bg-background border text-foreground"
                              value={roiForm.cyclesPerDay}
                              onChange={(e) => setRoiForm({ ...roiForm, cyclesPerDay: e.target.value })}
                              data-testid="input-roi-cycles"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Revenue per Cycle ($)</Label>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="e.g., 5.00"
                              className="bg-background border text-foreground"
                              value={roiForm.revenuePerCycle}
                              onChange={(e) => setRoiForm({ ...roiForm, revenuePerCycle: e.target.value })}
                              data-testid="input-roi-revenue"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Cost per Cycle ($)</Label>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="e.g., 1.50"
                              className="bg-background border text-foreground"
                              value={roiForm.operatingCostPerCycle}
                              onChange={(e) => setRoiForm({ ...roiForm, operatingCostPerCycle: e.target.value })}
                              data-testid="input-roi-opcost"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Discount Rate (%)</Label>
                            <Input
                              type="number"
                              step="0.1"
                              placeholder="10"
                              className="bg-background border text-foreground"
                              value={roiForm.discountRate}
                              onChange={(e) => setRoiForm({ ...roiForm, discountRate: e.target.value })}
                              data-testid="input-roi-discount"
                            />
                          </div>
                        </div>

                        <Button 
                          className="w-full bg-[#C8A661] hover:bg-[#9A7209] text-white"
                          onClick={() => roiCalculatorMutation.mutate(roiForm)}
                          disabled={!roiForm.machineCost || !roiForm.cyclesPerDay || roiCalculatorMutation.isPending}
                          data-testid="button-calculate-roi"
                        >
                          {roiCalculatorMutation.isPending ? (
                            <>
                              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                              Calculating...
                            </>
                          ) : (
                            <>
                              <Calculator className="w-4 h-4 mr-2" />
                              Calculate ROI
                            </>
                          )}
                        </Button>
                      </CardContent>
                    </Card>

                    {/* ROI Results */}
                    <Card className="bg-gradient-to-br from-[#1e3a5f] to-[#1e3a5f]/80 border-[#C8A661]/20" data-testid="card-roi-results">
                      <CardHeader>
                        <CardTitle className="text-white flex items-center gap-2">
                          <TrendingUp className="w-5 h-5 text-[#C8A661]" />
                          Return on Investment
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {roiResult ? (
                          <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div className="p-4 rounded-lg bg-white/10">
                                <p className="text-xs text-white/60 mb-1">Daily Profit</p>
                                <p className="text-2xl font-bold text-emerald-400">${roiResult.dailyProfit?.toFixed(2)}</p>
                              </div>
                              <div className="p-4 rounded-lg bg-white/10">
                                <p className="text-xs text-white/60 mb-1">Monthly Profit</p>
                                <p className="text-2xl font-bold text-[#C8A661]">${roiResult.monthlyProfit?.toLocaleString()}</p>
                              </div>
                              <div className="p-4 rounded-lg bg-white/10">
                                <p className="text-xs text-white/60 mb-1">Payback Period</p>
                                <p className="text-2xl font-bold text-white">{roiResult.paybackPeriodMonths?.toFixed(1)} mo</p>
                              </div>
                              <div className="p-4 rounded-lg bg-white/10">
                                <p className="text-xs text-white/60 mb-1">5-Year ROI</p>
                                <p className="text-2xl font-bold text-emerald-400">{roiResult.fiveYearROI?.toFixed(0)}%</p>
                              </div>
                            </div>
                            <div className="p-4 rounded-lg bg-purple-500/20 border border-purple-500/30">
                              <div className="flex justify-between items-center">
                                <span className="text-white/80">Net Present Value (NPV)</span>
                                <span className="text-2xl font-bold text-purple-400">${roiResult.npv?.toLocaleString()}</span>
                              </div>
                              <p className="text-xs text-white/50 mt-1">
                                {roiResult.npv > 0 ? "Positive NPV - Good investment!" : "Negative NPV - Consider alternatives"}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center py-12">
                            <Cog className="w-12 h-12 text-white/30 mx-auto mb-3" />
                            <p className="text-white/50">Enter machine details to calculate ROI</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                )}

                {activeCalculator === "maintenance" && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" data-testid="calculator-maintenance">
                    <Card className="bg-card border">
                      <CardHeader><CardTitle className="text-foreground flex items-center gap-2"><Wrench className="w-5 h-5 text-[#C8A661]" />Maintenance Cost Inputs</CardTitle></CardHeader>
                      <CardContent className="space-y-4">
                        {(() => {
                          const monthlyRevenue = (statsData as any)?.todayRevenue ? Math.round((statsData as any).todayRevenue * 30) : 0;
                          const costPerMachine = maintCalcForm.budget / (maintCalcForm.machines || 1);
                          const annualBudget = maintCalcForm.budget * 12;
                          const recommendedReserve = monthlyRevenue * 0.15;
                          const maintRatio = monthlyRevenue > 0 ? (maintCalcForm.lastMonthActual / monthlyRevenue * 100) : 0;
                          const isOverBudget = maintCalcForm.lastMonthActual > maintCalcForm.budget;
                          return (
                            <>
                              <div className="space-y-3">
                                {[
                                  { label: "Monthly repair budget ($)", key: "budget" },
                                  { label: "Number of machines", key: "machines" },
                                  { label: "Average machine age (years)", key: "machineAge" },
                                  { label: "Last month actual repair costs ($)", key: "lastMonthActual" },
                                  { label: "Emergency repair premium (%)", key: "emergencyPremium" },
                                ].map(field => (
                                  <div key={field.key} className="space-y-1">
                                    <Label className="text-xs text-muted-foreground">{field.label}</Label>
                                    <Input type="number" className="bg-background border" value={(maintCalcForm as any)[field.key]} onChange={e => setMaintCalcForm(p => ({ ...p, [field.key]: parseFloat(e.target.value) || 0 }))} />
                                  </div>
                                ))}
                              </div>
                              <div className="mt-4 p-4 bg-[#0A1628] rounded-lg space-y-2 border border-[#C8A661]/20">
                                <p className="text-sm font-semibold text-[#C8A661]">Results</p>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                  <span className="text-muted-foreground">Cost/machine/mo:</span><span className="text-foreground font-semibold">${costPerMachine.toFixed(0)}</span>
                                  <span className="text-muted-foreground">Annual budget:</span><span className="text-foreground font-semibold">${annualBudget.toLocaleString()}</span>
                                  {monthlyRevenue > 0 && <><span className="text-muted-foreground">Recommended reserve:</span><span className="text-foreground font-semibold">${recommendedReserve.toFixed(0)}/mo</span></>}
                                  <span className="text-muted-foreground">Budget vs Actual:</span><span className={isOverBudget ? "text-red-400 font-semibold" : "text-green-400 font-semibold"}>{isOverBudget ? `$${(maintCalcForm.lastMonthActual - maintCalcForm.budget).toFixed(0)} over` : `$${(maintCalcForm.budget - maintCalcForm.lastMonthActual).toFixed(0)} under`}</span>
                                  {monthlyRevenue > 0 && <><span className="text-muted-foreground">Maintenance ratio:</span><span className={maintRatio > 8 ? "text-red-400 font-semibold" : "text-green-400 font-semibold"}>{maintRatio.toFixed(1)}% {maintRatio > 8 ? "⚠ High" : "✓ OK"}</span></>}
                                </div>
                                {maintRatio > 8 && <p className="text-xs text-[#C8A661] mt-2">High maintenance ratio — consider equipment refresh or preventive maintenance program.</p>}
                              </div>
                            </>
                          );
                        })()}
                      </CardContent>
                    </Card>
                    <Card className="bg-card border">
                      <CardHeader><CardTitle className="text-foreground flex items-center gap-2"><TrendingUp className="w-5 h-5 text-[#C8A661]" />Maintenance Benchmarks</CardTitle></CardHeader>
                      <CardContent className="space-y-3">
                        {[
                          { label: "Industry average maintenance ratio", value: "6–8% of revenue", status: "good" },
                          { label: "Cost per machine per year (commercial)", value: "$800–$1,400", status: "good" },
                          { label: "Emergency repair premium vs planned", value: "40–60% higher", status: "warn" },
                          { label: "Equipment replacement threshold", value: "Repair cost >40% of value", status: "good" },
                          { label: "Recommended parts reserve", value: "2% of annual revenue", status: "good" },
                        ].map((b, i) => (
                          <div key={i} className="flex justify-between items-center p-2 bg-background rounded-lg">
                            <span className="text-sm text-muted-foreground">{b.label}</span>
                            <span className="text-sm font-semibold text-foreground">{b.value}</span>
                          </div>
                        ))}
                        <div className="pt-2">
                          <Button className="w-full bg-[#C8A661] text-[#09152B]" onClick={() => { setServiceGuyMessage("What is the optimal preventive maintenance strategy to minimize repair costs for a laundromat with " + (machines?.length || 0) + " machines?"); setServiceGuyOpen(true); }}>
                            <Bot className="w-4 h-4 mr-1" />Get AI Maintenance Plan
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {activeCalculator === "downtime" && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" data-testid="calculator-downtime">
                    <Card className="bg-card border">
                      <CardHeader><CardTitle className="text-foreground flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-[#C8A661]" />Downtime Loss Inputs</CardTitle></CardHeader>
                      <CardContent>
                        {(() => {
                          const machineRevLost = dtCalcForm.machinesAffected * dtCalcForm.daysDown * dtCalcForm.dailyRevenuePerMachine;
                          const wdfRevLost = dtCalcForm.wdfOrdersLost * dtCalcForm.daysDown * dtCalcForm.avgOrderValue;
                          const totalLoss = machineRevLost + wdfRevLost;
                          const customersAffected = Math.round(dtCalcForm.machinesAffected * dtCalcForm.daysDown * 2.5);
                          return (
                            <>
                              <div className="space-y-3">
                                {[
                                  { label: "Machines affected", key: "machinesAffected" },
                                  { label: "Days down", key: "daysDown" },
                                  { label: "Avg daily revenue per machine ($)", key: "dailyRevenuePerMachine" },
                                  { label: "WDF orders lost per day", key: "wdfOrdersLost" },
                                  { label: "Average WDF order value ($)", key: "avgOrderValue" },
                                ].map(field => (
                                  <div key={field.key} className="space-y-1">
                                    <Label className="text-xs text-muted-foreground">{field.label}</Label>
                                    <Input type="number" className="bg-background border" value={(dtCalcForm as any)[field.key]} onChange={e => setDtCalcForm(p => ({ ...p, [field.key]: parseFloat(e.target.value) || 0 }))} />
                                  </div>
                                ))}
                              </div>
                              <div className="mt-4 p-4 bg-[#0A1628] rounded-lg space-y-2 border border-[#C8A661]/20">
                                <p className="text-sm font-semibold text-[#C8A661]">Estimated Revenue Impact</p>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                  <span className="text-muted-foreground">Machine revenue lost:</span><span className="text-red-400 font-semibold">${machineRevLost.toLocaleString()}</span>
                                  <span className="text-muted-foreground">WDF revenue lost:</span><span className="text-red-400 font-semibold">${wdfRevLost.toLocaleString()}</span>
                                  <span className="text-muted-foreground font-semibold">Total estimated loss:</span><span className="text-red-400 font-black text-base">${totalLoss.toLocaleString()}</span>
                                  <span className="text-muted-foreground">Customers affected:</span><span className="text-foreground font-semibold">~{customersAffected}</span>
                                </div>
                                {dtCalcForm.daysDown > 3 && <p className="text-xs text-[#C8A661] mt-2">Warning: 3+ days down increases customer churn risk by ~15%</p>}
                              </div>
                              <Button className="w-full mt-3 bg-[#C8A661] text-[#09152B]" onClick={() => { setServiceGuyMessage("How do I quickly diagnose and fix a machine that's out of order to minimize downtime and revenue loss?"); setServiceGuyOpen(true); }}>
                                <Bot className="w-4 h-4 mr-1" />Diagnose with Service Guy AI
                              </Button>
                            </>
                          );
                        })()}
                      </CardContent>
                    </Card>
                    <Card className="bg-card border">
                      <CardHeader><CardTitle className="text-foreground flex items-center gap-2"><TrendingUp className="w-5 h-5 text-[#C8A661]" />Downtime Reduction Tips</CardTitle></CardHeader>
                      <CardContent className="space-y-3">
                        {[
                          "Keep 2–3 most-common replacement parts on hand (drain pumps, belts, elements)",
                          "Preventive maintenance reduces emergency breakdowns by 40–60%",
                          "IoT monitoring can detect issues 48–72 hours before failure",
                          "Average tech call-out takes 2–4 hours — diagnosis app can cut to 30 minutes",
                          "Offer customer rain checks when machines are down — reduces churn by 20%",
                        ].map((tip, i) => (
                          <div key={i} className="flex items-start gap-2 p-2 bg-background rounded-lg">
                            <CheckCircle2 className="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" />
                            <span className="text-sm text-foreground">{tip}</span>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  </div>
                )}

              </div>
  );
}
