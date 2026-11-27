import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Brain,
  Check,
  ChevronRight,
  Clock,
  Droplets,
  Eye,
  GraduationCap,
  Lightbulb,
  Lock,
  MapPin,
  Play,
  Search,
  Shield,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  Trophy,
  Users,
  Wrench,
  Zap,
} from "lucide-react";

interface DoctrineSectionProps {
  orders: any[];
  customers: any[];
  machines: any[];
  dashboardStats: any;
}

export function DoctrineSection({ orders, customers, machines, dashboardStats }: DoctrineSectionProps) {
  return (
              <div className="space-y-6" data-testid="doctrine-section">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                      <GraduationCap className="w-7 h-7 text-[#C8A661]" />
                      The Laundromat Bible
                    </h2>
                    <p className="text-muted-foreground mt-1">Master the proven doctrines for laundromat success</p>
                  </div>
                  <Link href="/pricing">
                    <Button className="bg-gradient-to-r from-[#1e3a5f] to-[#C8A661] text-white" data-testid="button-unlock-training">
                      <Crown className="w-4 h-4 mr-2" />
                      Unlock Advanced Training
                    </Button>
                  </Link>
                </div>

                {/* CLEAN Score Card */}
                <Card className="bg-gradient-to-r from-[#1e3a5f]/20 to-[#C8A661]/10 border border-[#C8A661]/30" data-testid="card-clean-score">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-[#C8A661]/20 flex items-center justify-center">
                          <Target className="w-8 h-8 text-[#C8A661]" />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-foreground">Your C.L.E.A.N. Score</h3>
                          <p className="text-muted-foreground text-sm">Based on KPIs you're tracking in POS</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-4xl font-bold text-[#C8A661]" data-testid="text-clean-score">
                          {Math.min(100, Math.round(
                            (dashboardStats.revenue > 0 ? 20 : 0) +
                            (dashboardStats.orders > 0 ? 20 : 0) +
                            (dashboardStats.customers.active > 0 ? 20 : 0) +
                            (machines.length > 0 ? 20 : 0) +
                            (dashboardStats.customers.retention > 50 ? 20 : 0)
                          ))}%
                        </div>
                        <p className="text-muted-foreground text-sm">5 of 5 KPIs tracked</p>
                      </div>
                    </div>
                    <div className="mt-4">
                      <div className="h-3 bg-background rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-[#1e3a5f] to-[#C8A661] rounded-full transition-all"
                          style={{ width: `${Math.min(100, Math.round((dashboardStats.revenue > 0 ? 20 : 0) + (dashboardStats.orders > 0 ? 20 : 0) + (dashboardStats.customers.active > 0 ? 20 : 0) + (machines.length > 0 ? 20 : 0) + (dashboardStats.customers.retention > 50 ? 20 : 0)))}%` }}
                        />
                      </div>
                      <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                        <span>Beginner</span>
                        <span>Intermediate</span>
                        <span>Expert</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Framework Cards Grid - Responsive */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:gap-6">
                  {/* C.L.E.A.N. Framework */}
                  <Card className="bg-white/5 backdrop-blur border border-white/10 hover-elevate" data-testid="card-clean-framework">
                    <CardHeader className="pb-2 sm:pb-3 p-3 sm:p-6">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-emerald-500/20 flex items-center justify-center shrink-0">
                            <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400" />
                          </div>
                          <div>
                            <CardTitle className="text-base sm:text-lg text-foreground">C.L.E.A.N.</CardTitle>
                            <p className="text-xs sm:text-xs text-muted-foreground">Business Foundation</p>
                          </div>
                        </div>
                        <Badge className="bg-emerald-500/20 text-emerald-400 text-xs sm:text-xs px-1.5 sm:px-2 shrink-0">Core</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2 sm:space-y-3 p-3 sm:p-6 pt-0">
                      <div className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm">
                        <div className="flex items-center gap-1.5 sm:gap-2 text-muted-foreground">
                          <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" />
                          <span><strong className="text-foreground">C</strong>ustomers - Build retention programs</span>
                        </div>
                        <div className="flex items-center gap-1.5 sm:gap-2 text-muted-foreground">
                          <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" />
                          <span><strong className="text-foreground">L</strong>ocation - Prime positioning</span>
                        </div>
                        <div className="flex items-center gap-1.5 sm:gap-2 text-muted-foreground">
                          <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" />
                          <span><strong className="text-foreground">E</strong>fficiency - AI & automation</span>
                        </div>
                        <div className="flex items-center gap-1.5 sm:gap-2 text-muted-foreground">
                          <Activity className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" />
                          <span><strong className="text-foreground">A</strong>dapt - Hybrid services</span>
                        </div>
                        <div className="flex items-center gap-1.5 sm:gap-2 text-muted-foreground">
                          <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" />
                          <span><strong className="text-foreground">N</strong>umbers - Track KPIs</span>
                        </div>
                      </div>
                      <div className="pt-2 sm:pt-3 border-t border-white/10">
                        <Link href="/pricing">
                          <Button variant="outline" size="sm" className="w-full border-emerald-500/30 text-emerald-400 h-8 sm:h-9 text-xs sm:text-sm" data-testid="button-learn-clean">
                            <Lock className="w-3 h-3 mr-1.5 sm:mr-2" />
                            Unlock Full Course
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>

                  {/* W.A.S.H. Framework */}
                  <Card className="bg-white/5 backdrop-blur border border-white/10 hover-elevate" data-testid="card-wash-framework">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-lg bg-blue-500/20 flex items-center justify-center">
                            <Droplets className="w-6 h-6 text-blue-400" />
                          </div>
                          <div>
                            <CardTitle className="text-lg text-foreground">W.A.S.H.</CardTitle>
                            <p className="text-xs text-muted-foreground">Growth Strategy</p>
                          </div>
                        </div>
                        <Badge className="bg-blue-500/20 text-blue-400">Growth</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Wrench className="w-4 h-4 text-blue-400" />
                          <span><strong className="text-foreground">W</strong>ork Biz - Hands-on approach</span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Target className="w-4 h-4 text-blue-400" />
                          <span><strong className="text-foreground">A</strong>lign Market - Demo days</span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <TrendingUp className="w-4 h-4 text-blue-400" />
                          <span><strong className="text-foreground">S</strong>cale Smart - Build systems</span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Wind className="w-4 h-4 text-blue-400" />
                          <span><strong className="text-foreground">H</strong>arness Trends - Eco focus</span>
                        </div>
                      </div>
                      <div className="pt-3 border-t border-white/10">
                        <Link href="/pricing">
                          <Button variant="outline" size="sm" className="w-full border-blue-500/30 text-blue-400" data-testid="button-learn-wash">
                            <Lock className="w-3 h-3 mr-2" />
                            Unlock Full Course
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>

                  {/* S.O.A.P. Framework with Daily Checklist */}
                  <Card className="bg-white/5 backdrop-blur border border-white/10 hover-elevate" data-testid="card-soap-framework">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-lg bg-[#C8A661]/20 flex items-center justify-center">
                            <Lightbulb className="w-6 h-6 text-[#C8A661]" />
                          </div>
                          <div>
                            <CardTitle className="text-lg text-foreground">S.O.A.P.</CardTitle>
                            <p className="text-xs text-muted-foreground">Daily Operations</p>
                          </div>
                        </div>
                        <Badge className="bg-[#C8A661]/20 text-[#C8A661]">Daily</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-sm text-muted-foreground mb-3">Today's Checklist</p>
                      <div className="space-y-2">
                        <label className="flex items-center gap-3 p-2 rounded-lg bg-background/50 cursor-pointer hover:bg-background transition-colors">
                          <Checkbox 
                            checked={soapChecklist.systemsCheck}
                            onCheckedChange={(checked) => setSoapChecklist(prev => ({ ...prev, systemsCheck: checked as boolean }))}
                            data-testid="checkbox-systems-check"
                          />
                          <div className="flex-1">
                            <span className="text-sm text-foreground">Systems Check</span>
                            <p className="text-xs text-muted-foreground">Daily machine inspection</p>
                          </div>
                        </label>
                        <label className="flex items-center gap-3 p-2 rounded-lg bg-background/50 cursor-pointer hover:bg-background transition-colors">
                          <Checkbox 
                            checked={soapChecklist.observeCustomers}
                            onCheckedChange={(checked) => setSoapChecklist(prev => ({ ...prev, observeCustomers: checked as boolean }))}
                            data-testid="checkbox-observe-customers"
                          />
                          <div className="flex-1">
                            <span className="text-sm text-foreground">Observe Customers</span>
                            <p className="text-xs text-muted-foreground">Monitor flow & behavior</p>
                          </div>
                        </label>
                        <label className="flex items-center gap-3 p-2 rounded-lg bg-background/50 cursor-pointer hover:bg-background transition-colors">
                          <Checkbox 
                            checked={soapChecklist.adjustOps}
                            onCheckedChange={(checked) => setSoapChecklist(prev => ({ ...prev, adjustOps: checked as boolean }))}
                            data-testid="checkbox-adjust-ops"
                          />
                          <div className="flex-1">
                            <span className="text-sm text-foreground">Adjust Operations</span>
                            <p className="text-xs text-muted-foreground">Optimize pricing & hours</p>
                          </div>
                        </label>
                        <label className="flex items-center gap-3 p-2 rounded-lg bg-background/50 cursor-pointer hover:bg-background transition-colors">
                          <Checkbox 
                            checked={soapChecklist.promoteBrand}
                            onCheckedChange={(checked) => setSoapChecklist(prev => ({ ...prev, promoteBrand: checked as boolean }))}
                            data-testid="checkbox-promote-brand"
                          />
                          <div className="flex-1">
                            <span className="text-sm text-foreground">Promote Brand</span>
                            <p className="text-xs text-muted-foreground">Authentic marketing</p>
                          </div>
                        </label>
                      </div>
                      <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">
                          {Object.values(soapChecklist).filter(Boolean).length}/4 completed today
                        </span>
                        <Link href="/pricing">
                          <Button variant="ghost" size="sm" className="text-[#C8A661]" data-testid="button-learn-soap">
                            <Lock className="w-3 h-3 mr-1" />
                            Full Training
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>

                  {/* D.R.Y. Framework */}
                  <Card className="bg-white/5 backdrop-blur border border-white/10 hover-elevate" data-testid="card-dry-framework">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-lg bg-red-500/20 flex items-center justify-center">
                            <Shield className="w-6 h-6 text-red-400" />
                          </div>
                          <div>
                            <CardTitle className="text-lg text-foreground">D.R.Y.</CardTitle>
                            <p className="text-xs text-muted-foreground">Buying & Selling</p>
                          </div>
                        </div>
                        <Badge className="bg-red-500/20 text-red-400">Risk</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Search className="w-4 h-4 text-red-400" />
                          <span><strong className="text-foreground">D</strong>ue Diligence - Verify everything</span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Shield className="w-4 h-4 text-red-400" />
                          <span><strong className="text-foreground">R</strong>isk Management - Compliance</span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Eye className="w-4 h-4 text-red-400" />
                          <span><strong className="text-foreground">Y</strong>our Eyes Open - Avoid traps</span>
                        </div>
                      </div>
                      <div className="p-3 bg-red-500/10 rounded-lg mt-2">
                        <p className="text-xs text-red-400">
                          <AlertCircle className="w-3 h-3 inline mr-1" />
                          Critical for acquisitions and exits
                        </p>
                      </div>
                      <div className="pt-3 border-t border-white/10">
                        <Link href="/pricing">
                          <Button variant="outline" size="sm" className="w-full border-red-500/30 text-red-400" data-testid="button-learn-dry">
                            <Lock className="w-3 h-3 mr-2" />
                            Unlock Full Course
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Quick Insights from Current Data */}
                <Card className="bg-card border" data-testid="card-doctrine-insights">
                  <CardHeader>
                    <CardTitle className="text-foreground flex items-center gap-2">
                      <Lightbulb className="w-5 h-5 text-[#C8A661]" />
                      Doctrine Insights from Your Data
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 rounded-lg bg-background">
                        <div className="flex items-center gap-2 mb-2">
                          <Sparkles className="w-4 h-4 text-emerald-400" />
                          <span className="text-sm font-medium text-foreground">C.L.E.A.N. Tip</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {dashboardStats.customers.retention > 70 
                            ? "Great retention! Focus on upselling to your loyal customers." 
                            : "Boost retention with a loyalty program - customers who return 3x spend 67% more."}
                        </p>
                      </div>
                      <div className="p-4 rounded-lg bg-background">
                        <div className="flex items-center gap-2 mb-2">
                          <Droplets className="w-4 h-4 text-blue-400" />
                          <span className="text-sm font-medium text-foreground">W.A.S.H. Tip</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {machines.length > 10 
                            ? "Consider route optimization software to scale your delivery service efficiently." 
                            : "Start with demo days to attract new customers and showcase your services."}
                        </p>
                      </div>
                      <div className="p-4 rounded-lg bg-background">
                        <div className="flex items-center gap-2 mb-2">
                          <Lightbulb className="w-4 h-4 text-[#C8A661]" />
                          <span className="text-sm font-medium text-foreground">S.O.A.P. Tip</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {Object.values(soapChecklist).filter(Boolean).length === 4
                            ? "All daily tasks complete! Consistency builds winning habits."
                            : "Complete your daily S.O.A.P. checklist above to build operational excellence."}
                        </p>
                      </div>
                      <div className="p-4 rounded-lg bg-background">
                        <div className="flex items-center gap-2 mb-2">
                          <Shield className="w-4 h-4 text-red-400" />
                          <span className="text-sm font-medium text-foreground">D.R.Y. Tip</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {machineStatusCounts.needsMaintenance > 0
                            ? `${machineStatusCounts.needsMaintenance} machines need attention - document all repairs for resale value.`
                            : "Keep detailed maintenance logs - buyers pay 15-20% more for well-documented operations."}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Upgrade CTA Banner */}
                <Card className="bg-gradient-to-r from-[#1e3a5f] to-[#1e3a5f]/80 border border-[#C8A661]/50" data-testid="card-upgrade-cta">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-full bg-[#C8A661]/20 flex items-center justify-center">
                          <Crown className="w-7 h-7 text-[#C8A661]" />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-white">Upgrade to Unlock Full Training</h3>
                          <p className="text-white/70 text-sm">Get personalized recommendations, video courses, and expert coaching</p>
                        </div>
                      </div>
                      <Link href="/pricing">
                        <Button className="bg-[#C8A661] hover:bg-[#9A7209] text-white" data-testid="button-upgrade-training">
                          View Plans
                          <ChevronRight className="w-4 h-4 ml-1" />
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </div>
  );
}
