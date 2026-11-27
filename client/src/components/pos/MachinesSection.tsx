import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import {
  Activity,
  AlertTriangle,
  Ban,
  BarChart3,
  Brain,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  DollarSign,
  Droplets,
  Edit,
  Eye,
  Filter,
  Plus,
  Power,
  RotateCcw,
  Search,
  SendHorizontal,
  Settings,
  Shield,
  ThermometerSun,
  Timer,
  TrendingUp,
  Wrench,
  WrenchIcon,
  Zap,
} from "lucide-react";

interface MachinesSectionProps {
  machines: any[];
  repairTicketsData: any;
}

export function MachinesSection({ machines, repairTicketsData }: MachinesSectionProps) {
  const [machineFilter, setMachineFilter] = useState("all");
  const [machineSearch, setMachineSearch] = useState("");
  const [expandedMachine, setExpandedMachine] = useState<string | null>(null);

  const filteredMachines = machines.filter((m: any) => {
    const matchesFilter = machineFilter === "all" || m.status === machineFilter || m.type === machineFilter;
    const matchesSearch = !machineSearch || m.name?.toLowerCase().includes(machineSearch.toLowerCase()) || m.model?.toLowerCase().includes(machineSearch.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
              <div className="space-y-4">
                {/* Header with search and action */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg sm:text-xl font-bold text-foreground">Machine Hub</h2>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-6 w-6" aria-label="D.R.Y. tip" data-testid="tooltip-dry-machines">
                          <Shield className="w-4 h-4 text-red-400" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs bg-card border">
                        <div className="space-y-1">
                          <p className="font-semibold text-red-400 flex items-center gap-1">
                            <Shield className="w-3 h-3" /> D.R.Y. Tip
                          </p>
                          <p className="text-xs text-muted-foreground">
                            <strong>Due Diligence:</strong> Document all machine repairs and maintenance. Detailed records increase your business value by 15-20% when selling.
                          </p>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:flex-none">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
                      <Input 
                        placeholder="Search machines..." 
                        className="w-full sm:w-64 bg-background border text-foreground pl-10 min-h-[44px] sm:h-9"
                        value={machineSearchQuery}
                        onChange={(e) => setMachineSearchQuery(e.target.value)}
                        data-testid="input-machine-search"
                      />
                    </div>
                    <Button 
                      className="bg-[#C8A661] hover:bg-[#9A7209] min-h-[44px] sm:h-9"
                      onClick={() => setNewMachineOpen(true)}
                      data-testid="button-new-machine"
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      New Machine
                    </Button>
                    <Button
                      variant="outline"
                      className="border-[#C8A661]/50 text-[#C8A661] min-h-[44px] sm:h-9"
                      data-testid="button-predictive-analysis"
                      onClick={() => {
                        setServiceGuyMessage(`Analyze my laundromat fleet for predictive maintenance needs. Fleet: ${machineStatusCounts.total} total machines, ${machineStatusCounts.operational} operational, ${machineStatusCounts.needsMaintenance} needing maintenance, ${machineStatusCounts.outOfOrder} out of order. Which machines are highest risk? What maintenance should I prioritize this week to prevent breakdowns?`);
                        setServiceGuyOpen(true);
                      }}
                    >
                      <Brain className="w-4 h-4 mr-1" />Predictive Analysis
                    </Button>
                  </div>
                </div>

                {/* Status Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <Card className="bg-gradient-to-br from-primary to-primary/90 border">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Machines</p>
                        <p className="text-3xl font-black text-foreground" data-testid="stat-total-machines">{machineStatusCounts.total}</p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-[#C8A661]/20 flex items-center justify-center">
                        <Wrench className="w-5 h-5 text-[#C8A661]" />
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-card border">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Operational</p>
                        <p className="text-3xl font-black text-green-400" data-testid="stat-operational-machines">
                          {machineStatusCounts.operational}
                        </p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                        <CheckCircle2 className="w-5 h-5 text-green-400" />
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-card border">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Needs Maintenance</p>
                        <p className="text-3xl font-black text-[#C8A661]" data-testid="stat-maintenance-machines">
                          {machineStatusCounts.needsMaintenance}
                        </p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-[#C8A661]/20 flex items-center justify-center">
                        <Wrench className="w-5 h-5 text-[#C8A661]" />
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-card border">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Out of Order</p>
                        <p className="text-3xl font-black text-red-400" data-testid="stat-outoforder-machines">
                          {machineStatusCounts.outOfOrder}
                        </p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                        <AlertCircle className="w-5 h-5 text-red-400" />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Machine Cards Grid */}
                {machinesLoading ? (
                  <div className="flex items-center justify-center h-48">
                    <div className="flex flex-col items-center gap-3">
                      <RefreshCw className="w-8 h-8 text-[#C8A661] animate-spin" />
                      <p className="text-muted-foreground text-sm">Loading machines...</p>
                    </div>
                  </div>
                ) : filteredMachines.length === 0 ? (
                  <div className="flex items-center justify-center h-48">
                    <div className="text-center">
                      <div className="w-16 h-16 rounded-full bg-[#1e3a5f]/50 flex items-center justify-center mx-auto mb-4">
                        <Wrench className="w-8 h-8 text-[#C8A661]" />
                      </div>
                      <h3 className="text-lg font-bold text-foreground mb-2">
                        {machineSearchQuery ? "No machines found" : "No machines yet"}
                      </h3>
                      <p className="text-muted-foreground text-sm mb-4">
                        {machineSearchQuery 
                          ? "Try adjusting your search query" 
                          : "Add your first machine to get started"}
                      </p>
                      {!machineSearchQuery && (
                        <Button 
                          className="bg-[#C8A661] hover:bg-[#9A7209]"
                          onClick={() => setNewMachineOpen(true)}
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Add First Machine
                        </Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                    {filteredMachines.map((machine: any) => (
                      <Card 
                        key={machine.id} 
                        className={`border transition-colors ${
                          machine.status === 'operational' ? 'bg-card border hover:border-[#C8A661]/50' :
                          machine.status === 'needs_maintenance' ? 'bg-[#C8A661]/5 border-[#C8A661]/30 hover:border-[#C8A661]/50' :
                          'bg-red-500/5 border-red-500/30 hover:border-red-500/50'
                        }`}
                        data-testid={`card-machine-${machine.id}`}
                      >
                        <CardContent className="p-4">
                          {/* Machine Header */}
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                                machine.type === 'washer' ? 'bg-blue-500/20' :
                                machine.type === 'dryer' ? 'bg-[#C8A661]/20' :
                                machine.type === 'combo' ? 'bg-purple-500/20' :
                                machine.type === 'ironer' ? 'bg-cyan-500/20' :
                                'bg-green-500/20'
                              }`}>
                                <Wrench className={`w-5 h-5 ${
                                  machine.type === 'washer' ? 'text-blue-400' :
                                  machine.type === 'dryer' ? 'text-[#C8A661]' :
                                  machine.type === 'combo' ? 'text-purple-400' :
                                  machine.type === 'ironer' ? 'text-cyan-400' :
                                  'text-green-400'
                                }`} />
                              </div>
                              <div>
                                <p className="font-bold text-foreground" data-testid={`text-machine-name-${machine.id}`}>
                                  {machine.name}
                                </p>
                                <p className="text-xs text-muted-foreground capitalize">{machine.type.replace('_', ' ')}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge 
                                className={
                                  machine.status === 'operational' ? 'bg-green-500/20 text-green-400' :
                                  machine.status === 'needs_maintenance' ? 'bg-[#C8A661]/20 text-[#C8A661]' :
                                  'bg-red-500/20 text-red-400'
                                }
                                data-testid={`badge-machine-status-${machine.id}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                                  machine.status === 'operational' ? 'bg-green-400' :
                                  machine.status === 'needs_maintenance' ? 'bg-[#C8A661]' :
                                  'bg-red-400'
                                }`}></span>
                                {machine.status === 'operational' ? 'Operational' :
                                 machine.status === 'needs_maintenance' ? 'Maintenance' :
                                 'Out of Order'}
                              </Badge>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground/70 hover:text-foreground" aria-label="More options">
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>

                          {/* Machine Stats */}
                          <div className="grid grid-cols-2 gap-3 mb-3">
                            <div className="bg-background rounded-lg p-3">
                              <div className="flex items-center gap-2 mb-1">
                                <Activity className="w-3 h-3 text-muted-foreground/70" />
                                <p className="text-xs text-muted-foreground">Cycle Count</p>
                              </div>
                              <p className="text-xl font-bold text-foreground" data-testid={`text-machine-cycles-${machine.id}`}>
                                {machine.cycles.toLocaleString()}
                              </p>
                            </div>
                            <div className="bg-background rounded-lg p-3">
                              <div className="flex items-center gap-2 mb-1">
                                <DollarSign className="w-3 h-3 text-[#C8A661]" />
                                <p className="text-xs text-muted-foreground">Revenue</p>
                              </div>
                              <p className="text-xl font-bold text-[#C8A661]" data-testid={`text-machine-revenue-${machine.id}`}>
                                ${machine.revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </p>
                            </div>
                          </div>

                          {/* Uptime Bar */}
                          <div className="mb-3">
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span className="text-muted-foreground">Uptime</span>
                              <span className={`font-medium ${
                                machine.uptime >= 95 ? 'text-green-400' :
                                machine.uptime >= 85 ? 'text-[#C8A661]' :
                                'text-red-400'
                              }`}>{machine.uptime}%</span>
                            </div>
                            <div className="h-2 bg-muted/50 rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full transition-all ${
                                  machine.uptime >= 95 ? 'bg-green-500' :
                                  machine.uptime >= 85 ? 'bg-[#C8A661]' :
                                  'bg-red-500'
                                }`}
                                style={{ width: `${machine.uptime}%` }}
                              ></div>
                            </div>
                          </div>

                          {/* Machine Details */}
                          <div className="space-y-2 text-sm border-t border pt-3">
                            {(machine.manufacturer || machine.model) && (
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <Package className="w-3.5 h-3.5" />
                                <span className="truncate">
                                  {machine.manufacturer}{machine.manufacturer && machine.model ? ' - ' : ''}{machine.model}
                                </span>
                              </div>
                            )}
                            {machine.installDate && (
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <Calendar className="w-3.5 h-3.5" />
                                <span>Installed: {machine.installDate}</span>
                              </div>
                            )}
                            {machine.lastMaintenanceDate && (
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <Wrench className="w-3.5 h-3.5" />
                                <span>Last Service: {machine.lastMaintenanceDate}</span>
                              </div>
                            )}
                            {machine.iotDeviceId && (
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <Activity className="w-3.5 h-3.5" />
                                <span className="truncate">IoT: {machine.iotDeviceId}</span>
                              </div>
                            )}
                          </div>

                          {/* Machine Actions */}
                          <div className="flex gap-2 mt-3 border-t pt-3">
                            {machine.status !== 'operational' && (
                              <Button
                                size="sm"
                                className="bg-[#C8A661] text-[#09152B] text-xs h-7"
                                data-testid={`button-diagnose-${machine.id}`}
                                onClick={() => {
                                  setServiceGuyMachineType(machine.type || machine.machineType || "washer");
                                  setServiceGuyManufacturer(machine.manufacturer || "");
                                  setServiceGuyModel(machine.model || machine.name);
                                  setServiceGuyMessage(`Diagnose this ${machine.manufacturer || ""} ${machine.model || machine.name}: Status is "${machine.status}". Error code: "${machine.errorCode || "none reported"}". Last maintenance: ${machine.lastMaintenanceDate ? new Date(machine.lastMaintenanceDate).toLocaleDateString() : "unknown"}. What is the likely fault? Provide step-by-step diagnosis and repair instructions with part numbers.`);
                                  setServiceGuyOpen(true);
                                }}
                              >
                                <Bot className="w-3 h-3 mr-1" />Diagnose
                              </Button>
                            )}
                            <div className="flex items-center gap-1 ml-auto">
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground/70 hover:text-foreground" aria-label="View machine">
                                <Eye className="w-3.5 h-3.5" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground/70 hover:text-[#C8A661]" aria-label="Edit machine">
                                <Edit className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}

                {/* Repair Logs & Maintenance Section */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 mt-6">
                  {/* Repair Log Panel */}
                  <Card className="bg-card/80 backdrop-blur border border-[#1e3a5f]/30">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between gap-2">
                        <CardTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                          <ClipboardList className="w-5 h-5 text-[#C8A661]" />
                          Repair Logs
                        </CardTitle>
                        <Button 
                          size="sm" 
                          className="bg-[#C8A661] hover:bg-[#9A7209] h-8"
                          onClick={() => setNewRepairLogOpen(true)}
                          data-testid="button-new-repair-log"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          New Log
                        </Button>
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        {(["all", "open", "in_progress", "completed"] as const).map((tab) => (
                          <Button
                            key={tab}
                            size="sm"
                            variant={repairLogsTab === tab ? "default" : "outline"}
                            className={`h-7 text-xs ${repairLogsTab === tab ? "bg-[#1e3a5f] hover:bg-[#2a4a6f]" : ""}`}
                            onClick={() => setRepairLogsTab(tab)}
                            data-testid={`button-repair-filter-${tab}`}
                          >
                            {tab === "all" ? "All" : tab === "open" ? "Open" : tab === "in_progress" ? "In Progress" : "Completed"}
                          </Button>
                        ))}
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <ScrollArea className="h-64">
                        {repairTicketsLoading ? (
                          <div className="flex items-center justify-center h-32">
                            <RefreshCw className="w-6 h-6 text-[#C8A661] animate-spin" />
                          </div>
                        ) : ((repairTicketsData as any)?.tickets || []).filter((t: any) => 
                          repairLogsTab === "all" || t.status === repairLogsTab
                        ).length === 0 ? (
                          <div className="text-center py-8 text-muted-foreground">
                            <ClipboardList className="w-8 h-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">No repair logs found</p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {((repairTicketsData as any)?.tickets || [])
                              .filter((t: any) => repairLogsTab === "all" || t.status === repairLogsTab)
                              .map((ticket: any) => (
                                <div 
                                  key={ticket.id} 
                                  className="p-3 bg-background rounded-lg border hover:border-[#C8A661]/30 transition-colors"
                                  data-testid={`repair-ticket-${ticket.id}`}
                                >
                                  <div className="flex items-start justify-between gap-2 mb-2">
                                    <div className="flex-1 min-w-0">
                                      <p className="font-medium text-foreground text-sm truncate">{ticket.title}</p>
                                      <p className="text-xs text-muted-foreground truncate">{ticket.machineName}</p>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <Badge 
                                        className={`text-xs ${
                                          ticket.priority === "urgent" || ticket.priority === "critical" ? "bg-red-500/20 text-red-400" :
                                          ticket.priority === "high" ? "bg-[#C8A661]/20 text-[#C8A661]" :
                                          ticket.priority === "medium" ? "bg-[#C8A661]/20 text-[#C8A661]" :
                                          "bg-gray-500/20 text-gray-400"
                                        }`}
                                      >
                                        {ticket.priority}
                                      </Badge>
                                      <Badge 
                                        className={`text-xs ${
                                          ticket.status === "completed" || ticket.status === "closed" ? "bg-green-500/20 text-green-400" :
                                          ticket.status === "in_progress" ? "bg-blue-500/20 text-blue-400" :
                                          "bg-[#C8A661]/20 text-[#C8A661]"
                                        }`}
                                      >
                                        {ticket.status === "in_progress" ? "In Progress" : ticket.status}
                                      </Badge>
                                    </div>
                                  </div>
                                  <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{ticket.description}</p>
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs text-muted-foreground">
                                      {ticket.reportedAt ? new Date(ticket.reportedAt).toLocaleDateString() : "N/A"}
                                    </span>
                                    {ticket.status !== "completed" && ticket.status !== "closed" && (
                                      <div className="flex items-center gap-1">
                                        {ticket.status === "open" && (
                                          <Button 
                                            size="sm" 
                                            variant="ghost" 
                                            className="h-6 text-xs text-blue-400 hover:text-blue-300"
                                            onClick={() => updateRepairTicketMutation.mutate({ id: ticket.id, updates: { status: "in_progress" } })}
                                          >
                                            Start
                                          </Button>
                                        )}
                                        {ticket.status === "in_progress" && (
                                          <Button 
                                            size="sm" 
                                            variant="ghost" 
                                            className="h-6 text-xs text-green-400 hover:text-green-300"
                                            onClick={() => updateRepairTicketMutation.mutate({ id: ticket.id, updates: { status: "completed" } })}
                                          >
                                            Complete
                                          </Button>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              ))}
                          </div>
                        )}
                      </ScrollArea>
                    </CardContent>
                  </Card>

                  {/* Maintenance Schedule Card */}
                  <Card className="bg-card/80 backdrop-blur border border-[#1e3a5f]/30">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                        <CalendarDays className="w-5 h-5 text-[#C8A661]" />
                        Maintenance Schedule
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <ScrollArea className="h-64">
                        {maintenanceScheduleLoading ? (
                          <div className="flex items-center justify-center h-32">
                            <RefreshCw className="w-6 h-6 text-[#C8A661] animate-spin" />
                          </div>
                        ) : ((maintenanceScheduleData as any)?.schedule || []).length === 0 ? (
                          <div className="text-center py-8 text-muted-foreground">
                            <CalendarDays className="w-8 h-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">No scheduled maintenance</p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {((maintenanceScheduleData as any)?.overdue || []).length > 0 && (
                              <div className="mb-3">
                                <p className="text-xs font-semibold text-red-400 uppercase mb-2">Overdue</p>
                                {((maintenanceScheduleData as any)?.overdue || []).map((task: any) => (
                                  <div 
                                    key={task.id} 
                                    className="p-3 bg-red-500/10 rounded-lg border border-red-500/30 mb-2"
                                    data-testid={`maintenance-overdue-${task.id}`}
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="flex-1 min-w-0">
                                        <p className="font-medium text-foreground text-sm">{task.planName}</p>
                                        <p className="text-xs text-muted-foreground">{task.machineName}</p>
                                      </div>
                                      <Badge className="bg-red-500/20 text-red-400 text-xs">
                                        {Math.abs(task.daysUntilDue)} days overdue
                                      </Badge>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                            {((maintenanceScheduleData as any)?.upcoming || []).length > 0 && (
                              <div>
                                <p className="text-xs font-semibold text-[#C8A661] uppercase mb-2">Upcoming</p>
                                {((maintenanceScheduleData as any)?.upcoming || []).map((task: any) => (
                                  <div 
                                    key={task.id} 
                                    className="p-3 bg-background rounded-lg border hover:border-[#C8A661]/30 transition-colors mb-2"
                                    data-testid={`maintenance-upcoming-${task.id}`}
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="flex-1 min-w-0">
                                        <p className="font-medium text-foreground text-sm">{task.planName}</p>
                                        <p className="text-xs text-muted-foreground">{task.machineName}</p>
                                      </div>
                                      <Badge className={`text-xs ${
                                        task.daysUntilDue <= 7 ? "bg-[#C8A661]/20 text-[#C8A661]" : "bg-blue-500/20 text-blue-400"
                                      }`}>
                                        {task.daysUntilDue === 0 ? "Today" : `${task.daysUntilDue} days`}
                                      </Badge>
                                    </div>
                                    {task.checklistItems && task.checklistItems.length > 0 && (
                                      <div className="mt-2 text-xs text-muted-foreground">
                                        {task.checklistItems.slice(0, 2).map((item: string, i: number) => (
                                          <div key={i} className="flex items-center gap-1">
                                            <CheckCircle2 className="w-3 h-3 text-muted-foreground/50" />
                                            <span className="truncate">{item}</span>
                                          </div>
                                        ))}
                                        {task.checklistItems.length > 2 && (
                                          <span className="text-muted-foreground/50">+{task.checklistItems.length - 2} more</span>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </ScrollArea>
                    </CardContent>
                  </Card>
                </div>

                {/* Predictive Maintenance Dashboard */}
                <Card className="bg-card/80 backdrop-blur border border-[#1e3a5f]/30 mt-4">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                      <Activity className="w-5 h-5 text-[#C8A661]" />
                      Predictive Maintenance Dashboard
                      <Badge className="bg-[#C8A661]/20 text-[#C8A661] text-xs ml-2">AI-Powered</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    {predictiveMaintenanceLoading ? (
                      <div className="flex items-center justify-center h-32">
                        <RefreshCw className="w-6 h-6 text-[#C8A661] animate-spin" />
                      </div>
                    ) : (
                      <>
                        {/* Summary Stats */}
                        <div className="grid grid-cols-5 gap-3 mb-4">
                          <div className="bg-background rounded-lg p-3 text-center">
                            <p className="text-2xl font-bold text-foreground">{(predictiveMaintenanceData as any)?.summary?.total || 0}</p>
                            <p className="text-xs text-muted-foreground">Total Machines</p>
                          </div>
                          <div className="bg-background rounded-lg p-3 text-center">
                            <p className="text-2xl font-bold text-red-400">{(predictiveMaintenanceData as any)?.summary?.critical || 0}</p>
                            <p className="text-xs text-muted-foreground">Critical</p>
                          </div>
                          <div className="bg-background rounded-lg p-3 text-center">
                            <p className="text-2xl font-bold text-[#C8A661]">{(predictiveMaintenanceData as any)?.summary?.high || 0}</p>
                            <p className="text-xs text-muted-foreground">High Risk</p>
                          </div>
                          <div className="bg-background rounded-lg p-3 text-center">
                            <p className="text-2xl font-bold text-[#C8A661]">{(predictiveMaintenanceData as any)?.summary?.medium || 0}</p>
                            <p className="text-xs text-muted-foreground">Medium Risk</p>
                          </div>
                          <div className="bg-background rounded-lg p-3 text-center">
                            <p className="text-2xl font-bold text-green-400">{(predictiveMaintenanceData as any)?.summary?.healthy || 0}</p>
                            <p className="text-xs text-muted-foreground">Healthy</p>
                          </div>
                        </div>

                        {/* Machine Health Cards */}
                        <div className="grid grid-cols-4 gap-3">
                          {((predictiveMaintenanceData as any)?.predictions || []).slice(0, 8).map((prediction: any) => (
                            <div 
                              key={prediction.machineId} 
                              className={`p-3 rounded-lg border ${
                                prediction.urgency === "critical" ? "bg-red-500/10 border-red-500/30" :
                                prediction.urgency === "high" ? "bg-[#C8A661]/10 border-[#C8A661]/30" :
                                prediction.urgency === "medium" ? "bg-[#C8A661]/10 border-[#C8A661]/30" :
                                "bg-green-500/10 border-green-500/30"
                              }`}
                              data-testid={`prediction-card-${prediction.machineId}`}
                            >
                              <div className="flex items-start justify-between gap-2 mb-2">
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-foreground text-sm truncate">{prediction.machineName}</p>
                                  <p className="text-xs text-muted-foreground capitalize">{prediction.machineType}</p>
                                </div>
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
                                  prediction.healthScore >= 80 ? "bg-green-500/20 text-green-400" :
                                  prediction.healthScore >= 50 ? "bg-[#C8A661]/20 text-[#C8A661]" :
                                  "bg-red-500/20 text-red-400"
                                }`}>
                                  {prediction.healthScore}
                                </div>
                              </div>
                              <div className="h-1.5 bg-muted/50 rounded-full overflow-hidden mb-2">
                                <div 
                                  className={`h-full rounded-full ${
                                    prediction.healthScore >= 80 ? "bg-green-500" :
                                    prediction.healthScore >= 50 ? "bg-[#C8A661]" :
                                    "bg-red-500"
                                  }`}
                                  style={{ width: `${prediction.healthScore}%` }}
                                ></div>
                              </div>
                              <p className="text-xs text-muted-foreground">{prediction.recommendedAction}</p>
                              {prediction.predictedDaysUntilMaintenance <= 14 && (
                                <p className="text-xs mt-1 font-medium text-[#C8A661]">
                                  Service in ~{prediction.predictedDaysUntilMaintenance} days
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                {/* Service Guy AI Chat Widget */}
                <Card className="bg-gradient-to-br from-[#1e3a5f] to-[#1e3a5f]/80 border border-[#C8A661]/30 mt-4">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-[#C8A661]" />
                        Service Guy AI
                        <Badge className="bg-[#C8A661] text-white text-xs">Expert Technician</Badge>
                      </CardTitle>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="border-[#C8A661]/50 text-[#C8A661] hover:bg-[#C8A661]/20 h-8"
                        onClick={() => setServiceGuyOpen(!serviceGuyOpen)}
                        data-testid="button-toggle-service-guy"
                      >
                        {serviceGuyOpen ? "Collapse" : "Expand"}
                      </Button>
                    </div>
                    <p className="text-sm text-white/70">Get AI-powered diagnostics and repair guidance for your equipment</p>
                  </CardHeader>
                  
                  {serviceGuyOpen && (
                    <CardContent className="pt-0">
                      {/* Machine Context */}
                      <div className="grid grid-cols-3 gap-3 mb-4">
                        <Select value={serviceGuyMachineType} onValueChange={setServiceGuyMachineType}>
                          <SelectTrigger className="bg-white/10 border-white/20 text-white h-9">
                            <SelectValue placeholder="Machine Type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="washer">Washer</SelectItem>
                            <SelectItem value="dryer">Dryer</SelectItem>
                            <SelectItem value="combo">Combo</SelectItem>
                            <SelectItem value="folder">Folder</SelectItem>
                            <SelectItem value="ironer">Ironer</SelectItem>
                          </SelectContent>
                        </Select>
                        <Input 
                          placeholder="Manufacturer" 
                          className="bg-white/10 border-white/20 text-white placeholder:text-white/50 h-9"
                          value={serviceGuyManufacturer}
                          onChange={(e) => setServiceGuyManufacturer(e.target.value)}
                          data-testid="input-service-guy-manufacturer"
                        />
                        <Input 
                          placeholder="Model" 
                          className="bg-white/10 border-white/20 text-white placeholder:text-white/50 h-9"
                          value={serviceGuyModel}
                          onChange={(e) => setServiceGuyModel(e.target.value)}
                          data-testid="input-service-guy-model"
                        />
                      </div>

                      {/* Chat History */}
                      <ScrollArea className="h-48 bg-black/20 rounded-lg p-3 mb-3">
                        {serviceGuyHistory.length === 0 ? (
                          <div className="text-center text-white/50 py-8">
                            <Sparkles className="w-8 h-8 mx-auto mb-2" />
                            <p className="text-sm">Ask me about any equipment issue!</p>
                            <p className="text-xs mt-1">I can diagnose problems, suggest parts, and guide you through repairs.</p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {serviceGuyHistory.map((msg, i) => (
                              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                                <div className={`max-w-[80%] p-3 rounded-lg ${
                                  msg.role === "user" 
                                    ? "bg-[#C8A661] text-white" 
                                    : "bg-white/10 text-white"
                                }`}>
                                  <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                                </div>
                              </div>
                            ))}
                            {serviceGuyAIMutation.isPending && (
                              <div className="flex justify-start">
                                <div className="bg-white/10 text-white p-3 rounded-lg">
                                  <RefreshCw className="w-4 h-4 animate-spin" />
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </ScrollArea>

                      {/* Input Area */}
                      <div className="flex gap-2">
                        <Input 
                          placeholder="Describe the issue (e.g., 'Washer not draining, making grinding noise')"
                          className="bg-white/10 border-white/20 text-white placeholder:text-white/50 flex-1"
                          value={serviceGuyMessage}
                          onChange={(e) => setServiceGuyMessage(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey && serviceGuyMessage.trim()) {
                              e.preventDefault();
                              const userMsg = serviceGuyMessage.trim();
                              setServiceGuyHistory(prev => [...prev, { role: "user", content: userMsg }]);
                              setServiceGuyMessage("");
                              serviceGuyAIMutation.mutate({
                                message: userMsg,
                                machineType: serviceGuyMachineType || undefined,
                                machineManufacturer: serviceGuyManufacturer || undefined,
                                machineModel: serviceGuyModel || undefined,
                                symptoms: serviceGuySymptoms.length > 0 ? serviceGuySymptoms : undefined,
                                previousMessages: serviceGuyHistory.map(m => ({ role: m.role, content: m.content })),
                              });
                            }
                          }}
                          data-testid="input-service-guy-message"
                        />
                        <Button 
                          className="bg-[#C8A661] hover:bg-[#9A7209]"
                          disabled={!serviceGuyMessage.trim() || serviceGuyAIMutation.isPending}
                          onClick={() => {
                            if (serviceGuyMessage.trim()) {
                              const userMsg = serviceGuyMessage.trim();
                              setServiceGuyHistory(prev => [...prev, { role: "user", content: userMsg }]);
                              setServiceGuyMessage("");
                              serviceGuyAIMutation.mutate({
                                message: userMsg,
                                machineType: serviceGuyMachineType || undefined,
                                machineManufacturer: serviceGuyManufacturer || undefined,
                                machineModel: serviceGuyModel || undefined,
                                symptoms: serviceGuySymptoms.length > 0 ? serviceGuySymptoms : undefined,
                                previousMessages: serviceGuyHistory.map(m => ({ role: m.role, content: m.content })),
                              });
                            }
                          }}
                          data-testid="button-service-guy-send"
                        >
                          <SendHorizontal className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  )}
                </Card>
              </div>
  );
}
