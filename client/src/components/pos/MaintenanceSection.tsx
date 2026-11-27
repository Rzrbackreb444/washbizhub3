import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Droplets,
  Plus,
  Settings,
  Tool,
  Wrench,
} from "lucide-react";

interface MaintenanceSectionProps {
  machines: any[];
}

export function MaintenanceSection({ machines }: MaintenanceSectionProps) {
  return (
          <div className="space-y-6" data-testid="maintenance-section">
            {/* Header */}
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-bold text-foreground">Preventive Maintenance</h2>
                <Badge variant="outline" className="border-[#C8A661]/40 text-[#C8A661]">Keep Machines Running</Badge>
              </div>
              <div className="flex items-center gap-3">
                <Button variant="outline" onClick={() => setNewRepairLogOpen(true)} data-testid="button-log-service">
                  <Plus className="w-4 h-4 mr-1" />Log Service
                </Button>
                <Button className="bg-[#C8A661] text-[#09152B]" data-testid="button-ai-schedule"
                  onClick={() => {
                    setServiceGuyMessage(`Create a preventive maintenance schedule for a commercial laundromat with ${machineStatusCounts.total} machines. Include washers and dryers. List tasks by frequency (daily, weekly, monthly, quarterly, annual) with estimated time and cost per task.`);
                    setServiceGuyOpen(true);
                  }}>
                  <Bot className="w-4 h-4 mr-1" />AI Schedule Builder
                </Button>
              </div>
            </div>

            {/* Summary Stats */}
            {(() => {
              const tasks = (maintenanceScheduleData as any)?.tasks || [];
              const now = new Date();
              const in7Days = new Date(now.getTime() + 7 * 24 * 3600000);
              const dueThisWeek = tasks.filter((t: any) => t.dueDate && new Date(t.dueDate) <= in7Days && t.status !== 'completed').length;
              const overdue = tasks.filter((t: any) => t.dueDate && new Date(t.dueDate) < now && t.status !== 'completed').length;
              const thisMonth = now.getMonth(); const thisYear = now.getFullYear();
              const completedMTD = tasks.filter((t: any) => {
                if (t.status !== 'completed' || !t.completedAt) return false;
                const d = new Date(t.completedAt);
                return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
              }).length;
              return (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card className="bg-card border"><CardContent className="p-4 flex items-center justify-between">
                    <div><p className="text-xs text-muted-foreground uppercase">Due This Week</p><p className="text-3xl font-black text-[#C8A661]">{dueThisWeek}</p></div>
                    <div className="w-10 h-10 rounded-full bg-[#C8A661]/20 flex items-center justify-center"><Calendar className="w-5 h-5 text-[#C8A661]" /></div>
                  </CardContent></Card>
                  <Card className="bg-card border"><CardContent className="p-4 flex items-center justify-between">
                    <div><p className="text-xs text-muted-foreground uppercase">Overdue</p><p className="text-3xl font-black text-red-400">{overdue}</p></div>
                    <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center"><AlertTriangle className="w-5 h-5 text-red-400" /></div>
                  </CardContent></Card>
                  <Card className="bg-card border"><CardContent className="p-4 flex items-center justify-between">
                    <div><p className="text-xs text-muted-foreground uppercase">Completed MTD</p><p className="text-3xl font-black text-green-400">{completedMTD}</p></div>
                    <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center"><CheckCircle2 className="w-5 h-5 text-green-400" /></div>
                  </CardContent></Card>
                  <Card className="bg-card border"><CardContent className="p-4 flex items-center justify-between">
                    <div><p className="text-xs text-muted-foreground uppercase">Service Interval</p><p className="text-3xl font-black text-[#C8A661]">30d</p></div>
                    <div className="w-10 h-10 rounded-full bg-[#C8A661]/20 flex items-center justify-center"><Clock className="w-5 h-5 text-[#C8A661]" /></div>
                  </CardContent></Card>
                </div>
              );
            })()}

            {/* Machine Maintenance Status Grid */}
            <div>
              <h3 className="text-base font-semibold text-foreground mb-3 flex items-center gap-2">
                <Wrench className="w-4 h-4 text-[#C8A661]" />Machine Service Status
              </h3>
              {machines.length === 0 ? (
                <Card className="bg-card border"><CardContent className="py-8 text-center text-muted-foreground">No machines found. Add machines in the Machine Hub to track maintenance.</CardContent></Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {machines.map((machine: any) => {
                    const nextDate = machine.nextMaintenanceDate ? new Date(machine.nextMaintenanceDate) : null;
                    const now = new Date();
                    const daysUntil = nextDate ? Math.round((nextDate.getTime() - now.getTime()) / 86400000) : null;
                    const statusColor = daysUntil === null ? 'text-muted-foreground' : daysUntil < 0 ? 'text-red-400' : daysUntil <= 14 ? 'text-[#C8A661]' : 'text-green-400';
                    return (
                      <Card key={machine.id} className="bg-card border" data-testid={`card-machine-maint-${machine.id}`}>
                        <CardContent className="p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-medium text-foreground text-sm">{machine.name}</p>
                            <Badge variant="outline" className="text-xs">{machine.type || machine.machineType || 'Machine'}</Badge>
                          </div>
                          <div className="space-y-1 text-xs text-muted-foreground">
                            <p>Last Service: <span className="text-foreground">{machine.lastMaintenanceDate ? new Date(machine.lastMaintenanceDate).toLocaleDateString() : "Never"}</span></p>
                            <p>Next Due: <span className={statusColor}>{nextDate ? nextDate.toLocaleDateString() : "Not scheduled"}{daysUntil !== null ? ` (${daysUntil < 0 ? Math.abs(daysUntil) + "d overdue" : daysUntil + "d away"})` : ""}</span></p>
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" className="text-xs flex-1 h-7" data-testid={`button-log-service-${machine.id}`}
                              onClick={() => setNewRepairLogOpen(true)}>
                              <CheckCircle2 className="w-3 h-3 mr-1" />Log Service
                            </Button>
                            <Button size="sm" className="bg-[#C8A661] text-[#09152B] text-xs h-7" data-testid={`button-ai-checklist-${machine.id}`}
                              onClick={() => {
                                setServiceGuyMachineType(machine.type || "washer");
                                setServiceGuyManufacturer(machine.manufacturer || "");
                                setServiceGuyModel(machine.model || machine.name);
                                setServiceGuyMessage(`Generate a complete preventive maintenance checklist for ${machine.manufacturer || ""} ${machine.model || machine.name} commercial laundry equipment. Include all inspection points, cleaning tasks, and part replacement intervals.`);
                                setServiceGuyOpen(true);
                              }}>
                              <Bot className="w-3 h-3 mr-1" />AI Checklist
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Standard Checklists */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Washer Checklist */}
              <Card className="bg-card border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2 text-[#C8A661]">
                    <Droplets className="w-4 h-4" />Washer Maintenance Checklist
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {["Clean door gasket/seal", "Inspect drain filter and pump screen", "Check water inlet valve screens", "Inspect bearing and drum for noise", "Clean detergent dispenser drawer", "Check belt tension and condition", "Test all wash cycles", "Verify water temperature settings"].map((item, i) => (
                    <label key={i} className="flex items-center gap-3 cursor-pointer group">
                      <input type="checkbox" className="rounded" data-testid={`check-washer-${i}`} />
                      <span className="text-sm text-foreground">{item}</span>
                    </label>
                  ))}
                </CardContent>
              </Card>

              {/* Dryer Checklist */}
              <Card className="bg-card border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2 text-[#C8A661]">
                    <Wind className="w-4 h-4" />Dryer Maintenance Checklist
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {["Clean lint screen/trap", "Inspect exhaust duct for blockages", "Check drive belt and rollers", "Inspect burner/heating element", "Clean moisture sensors", "Check door switch operation", "Lubricate motor bearings", "Verify thermostat"].map((item, i) => (
                    <label key={i} className="flex items-center gap-3 cursor-pointer group">
                      <input type="checkbox" className="rounded" data-testid={`check-dryer-${i}`} />
                      <span className="text-sm text-foreground">{item}</span>
                    </label>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* Predictive Analysis */}
            <Card className="bg-[#0A1628] border border-[#C8A661]/20 overflow-hidden">
              <div className="bg-[#C8A661]/10 px-4 py-2 border-b border-[#C8A661]/20 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#C8A661]" />
                  <span className="text-xs font-bold text-[#C8A661] uppercase tracking-wider">Service Guy AI Predictive Analysis</span>
                </div>
                <Badge className="bg-[#C8A661] text-[#0A1628] text-xs">PREMIUM FEATURE</Badge>
              </div>
              <CardContent className="p-4">
                <div className="flex flex-col md:flex-row items-center gap-6">
                  <div className="flex-1 space-y-3">
                    <p className="text-white font-medium">Identify potential failures before they happen.</p>
                    <p className="text-sm text-muted-foreground">Our AI analyzes machine age, cycle counts, and past repair history to predict when components like drain pumps, belts, and bearings will likely fail.</p>
                    <div className="flex flex-wrap gap-4 pt-2">
                      <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-green-500" /><span className="text-xs text-white">94% Accuracy</span></div>
                      <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-[#C8A661]" /><span className="text-xs text-white">Reduces Downtime by 40%</span></div>
                    </div>
                  </div>
                  <Button className="bg-[#C8A661] text-[#09152B] whitespace-nowrap"
                    data-testid="button-predictive-analysis"
                    onClick={() => {
                      setServiceGuyMessage("Run a predictive maintenance analysis on my machine fleet. Who is at highest risk of failure this month?");
                      setServiceGuyOpen(true);
                    }}>
                    <Bot className="w-4 h-4 mr-1" />Run AI Analysis
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
  );
}
