import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { SEO } from "@/components/SEO";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import SeasonalPlaybook from "@/components/SeasonalPlaybook";
import { MachineContext, useMachineContextState, useMachineContext } from "@/hooks/use-machine-context";
import { ActiveMachineBar } from "@/components/ActiveMachineBar";
import { ServiceGuyFAB } from "@/components/ServiceGuyFAB";
import {
 Wrench, AlertTriangle, CheckCircle2, Clock, CalendarCheck,
 Monitor, ChevronRight, Search, Plus, ArrowRight,
 Zap, Activity, Settings, FileText, Shield, Cpu, Timer,
 TrendingUp, CircleAlert, CircleCheck, BarChart3, WrenchIcon,
 Wifi, WifiOff, History, ThumbsUp, Download, QrCode,
 Award, Star, Target,
} from "lucide-react";

type RepairTicket = {
 id: string;
 ticketNumber: string;
 title: string;
 description?: string;
 status: string;
 priority: string;
 diagnosticCode?: string;
 createdAt: string;
 machineId?: string;
};

type MaintenancePlan = {
 id: string;
 name: string;
 taskType: string;
 nextDueDate?: string;
 lastCompletedDate?: string;
 isActive?: boolean;
 description?: string;
};

type MachineAsset = {
 id: string;
 machineNumber: string;
 machineName?: string;
 machineType: string;
 manufacturer?: string;
 model?: string;
 status: string;
 totalCycles?: number;
};

const PRIORITY_COLORS: Record<string, string> = {
 critical: "bg-red-500/20 text-red-400 border-red-500/30",
 urgent: "bg-[#C8A661]/50/20 text-[#C8A661] border-[#C8A661]/30",
 high: "bg-[#C8A661]/50/20 text-[#C8A661] border-[#C8A661]/30",
 medium: "bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30",
 low: "bg-blue-500/20 text-blue-400 border-blue-500/30",
};

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: typeof CheckCircle2 }> = {
 open: { label: "Open", color: "bg-red-500/20 text-red-400 border-red-500/30", icon: CircleAlert },
 in_progress: { label: "In Progress", color: "bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30", icon: WrenchIcon },
 waiting_parts: { label: "Parts Ordered", color: "bg-blue-500/20 text-blue-400 border-blue-500/30", icon: Clock },
 completed: { label: "Completed", color: "bg-[#22C55E]/20 text-[#22C55E] border-[#22C55E]/30", icon: CircleCheck },
 cancelled: { label: "Cancelled", color: "bg-gray-500/20 text-gray-400 border-gray-500/30", icon: CircleAlert },
};

function StatCard({ title, value, subtitle, icon: Icon, color }: {
 title: string; value: string | number; subtitle?: string; icon: typeof Wrench; color: string;
}) {
 return (
 <Card className="bg-white/[0.04] border-white/10">
 <CardContent className="p-5">
 <div className="flex items-start justify-between gap-3">
 <div className="flex-1 min-w-0">
 <p className="text-xs text-white/50 uppercase tracking-wider mb-1">{title}</p>
 <p className="text-2xl font-bold text-white" data-testid={`stat-${title.toLowerCase().replace(/\s+/g, "-")}`}>{value}</p>
 {subtitle && <p className="text-xs text-white/40 mt-1">{subtitle}</p>}
 </div>
 <div className={`p-2.5 rounded-lg ${color}`}>
 <Icon className="w-5 h-5" />
 </div>
 </div>
 </CardContent>
 </Card>
 );
}

function TicketRow({ ticket, onStatusChange }: { ticket: RepairTicket; onStatusChange: (id: string, status: string) => void }) {
 const cfg = STATUS_CONFIG[ticket.status] || STATUS_CONFIG.open;
 const StatusIcon = cfg.icon;
 const priorityClass = PRIORITY_COLORS[ticket.priority] || PRIORITY_COLORS.medium;
 const age = Math.floor((Date.now() - new Date(ticket.createdAt).getTime()) / 86400000);

 return (
 <div className="flex items-center gap-4 p-4 bg-white/[0.02] rounded-lg border border-white/5 hover-elevate" data-testid={`ticket-row-${ticket.id}`}>
 <div className="flex-shrink-0">
 <StatusIcon className="w-5 h-5 text-white/40" />
 </div>
 <div className="flex-1 min-w-0">
 <div className="flex items-center gap-2 flex-wrap mb-1">
 <span className="text-xs font-mono text-white/40">{ticket.ticketNumber}</span>
 <Badge className={`text-xs ${priorityClass} no-default-active-elevate`}>{ticket.priority}</Badge>
 {ticket.diagnosticCode && (
 <Badge className="text-xs bg-[#0A1628] text-white/60 border-white/10 no-default-active-elevate">{ticket.diagnosticCode}</Badge>
 )}
 </div>
 <p className="text-sm text-white font-medium truncate">{ticket.title}</p>
 <p className="text-xs text-white/40 mt-0.5">{age === 0 ? "Today" : age === 1 ? "Yesterday" : `${age} days ago`}</p>
 </div>
 <div className="flex-shrink-0">
 <Select value={ticket.status} onValueChange={(v) => onStatusChange(ticket.id, v)}>
 <SelectTrigger className="h-8 w-[140px] text-xs bg-white/5 border-white/10" data-testid={`select-status-${ticket.id}`}>
 <SelectValue />
 </SelectTrigger>
 <SelectContent>
 <SelectItem value="open">Open</SelectItem>
 <SelectItem value="in_progress">In Progress</SelectItem>
 <SelectItem value="waiting_parts">Parts Ordered</SelectItem>
 <SelectItem value="completed">Completed</SelectItem>
 </SelectContent>
 </Select>
 </div>
 </div>
 );
}

function MaintenanceItem({ plan, onComplete }: { plan: MaintenancePlan; onComplete: (id: string) => void }) {
 const isOverdue = plan.nextDueDate && new Date(plan.nextDueDate) < new Date();
 const dueDate = plan.nextDueDate ? new Date(plan.nextDueDate) : null;
 const daysUntilDue = dueDate ? Math.ceil((dueDate.getTime() - Date.now()) / 86400000) : null;

 return (
 <div className={`flex items-center gap-4 p-4 rounded-lg border ${isOverdue ? 'bg-red-500/5 border-red-500/20' : 'bg-white/[0.02] border-white/5'}`} data-testid={`maintenance-${plan.id}`}>
 <div className={`p-2 rounded-lg ${isOverdue ? 'bg-red-500/20 text-red-400' : 'bg-[#22C55E]/10 text-[#22C55E]'}`}>
 <CalendarCheck className="w-4 h-4" />
 </div>
 <div className="flex-1 min-w-0">
 <p className="text-sm font-medium text-white">{plan.name}</p>
 <div className="flex items-center gap-2 mt-0.5 flex-wrap">
 <Badge className="text-xs bg-white/5 text-white/50 border-white/10 no-default-active-elevate">{plan.taskType}</Badge>
 {dueDate && (
 <span className={`text-xs ${isOverdue ? 'text-red-400 font-semibold' : 'text-white/40'}`}>
 {isOverdue
 ? `Overdue by ${Math.abs(daysUntilDue!)} day${Math.abs(daysUntilDue!) !== 1 ? 's' : ''}`
 : daysUntilDue === 0 ? 'Due today' : `Due in ${daysUntilDue} day${daysUntilDue !== 1 ? 's' : ''}`
 }
 </span>
 )}
 </div>
 </div>
 <Button
 size="sm"
 variant={isOverdue ? "default" : "outline"}
 className={isOverdue ? "bg-red-500 text-white" : ""}
 onClick={() => onComplete(plan.id)}
 data-testid={`button-complete-${plan.id}`}
 >
 <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
 Done
 </Button>
 </div>
 );
}

function MachineCard({ machine }: { machine: MachineAsset }) {
 const [, navigate] = useLocation();
 const { activeMachine, setActiveMachine } = useMachineContext();
 const { toast } = useToast();
 const statusColors: Record<string, string> = {
 active: "bg-[#22C55E]/20 text-[#22C55E] border-[#22C55E]/30",
 maintenance: "bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30",
 offline: "bg-red-500/20 text-red-400 border-red-500/30",
 retired: "bg-gray-500/20 text-gray-400 border-gray-500/30",
 };
 const statusClass = statusColors[machine.status] || statusColors.active;

 return (
 <div className="p-4 bg-white/[0.03] rounded-lg border border-white/5 hover-elevate cursor-pointer" data-testid={`machine-card-${machine.id}`} onClick={() => navigate(`/machine/${machine.id}`)}>
 <div className="flex items-start justify-between gap-2 mb-2">
 <div className="flex items-center gap-2">
 <div className="p-1.5 rounded bg-[#0A1628]">
 <Monitor className="w-4 h-4 text-[#C8A661]" />
 </div>
 <span className="text-sm font-bold text-white font-mono">{machine.machineNumber}</span>
 </div>
 <div className="flex items-center gap-1">
 <Button
 size="icon" aria-label="QR code"
 variant="ghost"
 className="h-6 w-6 text-white/40"
 onClick={(e) => { e.stopPropagation(); navigate(`/machine/${machine.id}`); }}
 data-testid={`button-qr-${machine.id}`}
 >
 <QrCode className="w-3.5 h-3.5" />
 </Button>
 <Badge className={`text-xs ${statusClass} no-default-active-elevate`}>{machine.status}</Badge>
 </div>
 </div>
 <p className="text-xs text-white/60 mb-1">{machine.machineName || `${machine.manufacturer || ''} ${machine.model || ''}`}</p>
 <p className="text-xs text-white/40 capitalize">{machine.machineType}</p>
 {machine.totalCycles != null && (
 <p className="text-xs text-white/30 mt-2">{machine.totalCycles.toLocaleString()} cycles</p>
 )}
 <Button
 size="sm"
 variant={activeMachine?.id === machine.id ? "default" : "ghost"}
 className={`mt-2 w-full text-xs ${activeMachine?.id === machine.id ? "bg-[#C8A661] text-[#09152B]" : "text-white/50"}`}
 onClick={(e) => {
 e.stopPropagation();
 setActiveMachine({
 id: machine.id,
 machineNumber: machine.machineNumber,
 manufacturer: machine.manufacturer || "",
 model: machine.model || "",
 machineType: machine.machineType,
 serialNumber: "",
 });
 toast({ title: "Active Machine Set", description: `#${machine.machineNumber} is now active` });
 }}
 data-testid={`button-set-active-${machine.id}`}
 >
 {activeMachine?.id === machine.id ? (
 <><CheckCircle2 className="w-3 h-3 mr-1" /> Active</>
 ) : (
 <><Zap className="w-3 h-3 mr-1" /> Set Active</>
 )}
 </Button>
 </div>
 );
}

type DiagnosticHistoryEntry = {
 id: string;
 query?: string;
 errorCode?: string;
 manufacturer?: string;
 machineType?: string;
 source?: string;
 createdAt: string;
};

type TechStats = {
 stats: {
 totalRepairs: number;
 successRate: number;
 avgFixTimeMinutes: number | null;
 topManufacturers: string[];
 totalConfirmations: number;
 workedCount: number;
 };
 badge: {
 level: string;
 icon: string;
 nextLevelAt: number;
 nextLevelName: string;
 progressPercent: number;
 };
};

type PerformanceStats = {
 completedThisMonth: number;
 avgFixTimeMinutes: number | null;
 fastestFixMinutes: number | null;
 totalCompleted: number;
};

function formatFixTime(minutes: number | null): string {
 if (minutes == null) return "-";
 if (minutes < 60) return `${minutes}m`;
 const h = Math.floor(minutes / 60);
 const m = minutes % 60;
 return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export default function TechDashboard() {
 const machineContextValue = useMachineContextState();
 return (
 <MachineContext.Provider value={machineContextValue}>
 <ActiveMachineBar />
 <TechDashboardInner />
 </MachineContext.Provider>
 );
}

function TechDashboardInner() {
 const { user } = useAuth();
 const { toast } = useToast();
 const queryClient = useQueryClient();
 const [, navigate] = useLocation();
 const [offlineReady, setOfflineReady] = useState(false);

 useState(() => {
 if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
 const channel = new MessageChannel();
 channel.port1.onmessage = (e) => {
 if (e.data?.type === 'cacheStatus' && e.data.ready) {
 setOfflineReady(true);
 }
 };
 navigator.serviceWorker.controller.postMessage('getCacheStatus', [channel.port2]);
 }
 });

 const { data: ticketsData } = useQuery<{ tickets: RepairTicket[] }>({
 queryKey: ["/api/service-guy/repair-tickets"],
 });
 const tickets: RepairTicket[] = Array.isArray(ticketsData) ? ticketsData : (ticketsData?.tickets || []);

 const { data: plansData } = useQuery<{ plans: MaintenancePlan[] }>({
 queryKey: ["/api/service-guy/maintenance-plans"],
 });
 const plans: MaintenancePlan[] = Array.isArray(plansData) ? plansData : (plansData?.plans || []);

 const { data: machinesData } = useQuery<{ machines: MachineAsset[] }>({
 queryKey: ["/api/service-guy/machines"],
 });
 const machines: MachineAsset[] = Array.isArray(machinesData) ? machinesData : (machinesData?.machines || []);

 const { data: errorCodeStats } = useQuery<{ totalCodes: number; totalBrands: number }>({
 queryKey: ["/api/error-codes/stats"],
 staleTime: 1000 * 60 * 30,
 });

 const { data: techStatsData } = useQuery<{ success: boolean } & TechStats>({
 queryKey: ["/api/service-guy/tech-stats"],
 });

 const { data: performanceData } = useQuery<{ success: boolean; performance: PerformanceStats }>({
 queryKey: ["/api/service-guy/repair-tickets/performance"],
 });
 const perf = performanceData?.performance;

 const { data: historyData } = useQuery<{ success: boolean; history: DiagnosticHistoryEntry[] }>({
 queryKey: ["/api/service-guy/history"],
 });
 const recentHistory = (historyData?.history || []).slice(0, 8);

 const updateTicketMutation = useMutation({
 mutationFn: async ({ id, status }: { id: string; status: string }) => {
 await apiRequest("PATCH", `/api/service-guy/repair-tickets/${id}`, { status });
 },
 onSuccess: () => {
 queryClient.invalidateQueries({ queryKey: ["/api/service-guy/repair-tickets"] });
 toast({ title: "Ticket updated" });
 },
 });

 const completeMaintenanceMutation = useMutation({
 mutationFn: async (id: string) => {
 await apiRequest("POST", `/api/service-guy/maintenance-plans/${id}/complete`, {});
 },
 onSuccess: () => {
 queryClient.invalidateQueries({ queryKey: ["/api/service-guy/maintenance-plans"] });
 toast({ title: "Task completed" });
 },
 });

 const openTickets = tickets.filter(t => t.status === "open" || t.status === "in_progress" || t.status === "waiting_parts");
 const criticalTickets = openTickets.filter(t => t.priority === "critical" || t.priority === "urgent");
 const completedThisMonth = tickets.filter(t => {
 if (t.status !== "completed") return false;
 const d = new Date(t.createdAt);
 const now = new Date();
 return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
 });

 const overduePlans = plans.filter(p => p.nextDueDate && new Date(p.nextDueDate) < new Date() && p.isActive !== false);
 const upcomingPlans = plans
 .filter(p => p.nextDueDate && new Date(p.nextDueDate) >= new Date() && p.isActive !== false)
 .sort((a, b) => new Date(a.nextDueDate!).getTime() - new Date(b.nextDueDate!).getTime())
 .slice(0, 5);

 const activeMachines = machines.filter(m => m.status === "active");
 const downMachines = machines.filter(m => m.status === "offline" || m.status === "maintenance");

 const firstName = user?.firstName || user?.username || "Tech";

 return (
 <>
 <SEO
 title="Technician Dashboard — Service Guy AI"
 description="Professional service technician workspace. Manage repair tickets, maintenance schedules, equipment inventory, and diagnostics from one command center."
 canonicalUrl="/tech-dashboard"
 />

 <div style={{ background: "#09152B", minHeight: "100vh" }}>
 <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">

 <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
 <div>
 <h1 className="text-2xl md:text-3xl font-bold text-white" data-testid="heading-tech-dashboard">
 Welcome back, {firstName}
 </h1>
 <p className="text-white/50 text-sm mt-1">Your technician command center</p>
 </div>
 <div className="flex items-center gap-2 flex-wrap">
 {offlineReady && (
 <Badge className="bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30 text-xs no-default-active-elevate" data-testid="badge-offline-ready">
 <Wifi className="w-3 h-3 mr-1" />
 Offline Ready
 </Badge>
 )}
 <Link href="/service-guy-ai">
 <Button size="sm" className="bg-[#C8A661] text-[#09152B] font-bold" data-testid="button-diagnostics">
 <Search className="w-4 h-4 mr-1.5" />
 Run Diagnostic
 </Button>
 </Link>
 <Link href="/error-codes">
 <Button size="sm" variant="outline" className="border-white/20 text-white" data-testid="button-error-codes">
 <FileText className="w-4 h-4 mr-1.5" />
 Error Codes
 </Button>
 </Link>
 </div>
 </div>

 {criticalTickets.length > 0 && (
 <div className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/20" data-testid="alert-critical">
 <div className="flex items-center gap-3">
 <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
 <div>
 <p className="text-sm font-semibold text-red-400">
 {criticalTickets.length} critical/urgent ticket{criticalTickets.length !== 1 ? 's' : ''} need attention
 </p>
 <p className="text-xs text-red-400/60 mt-0.5">
 {criticalTickets.map(t => t.ticketNumber).join(", ")}
 </p>
 </div>
 </div>
 </div>
 )}

 {techStatsData?.success && (
 <Card className="bg-gradient-to-r from-[#0A1628] to-[#0f2040] border-[#C8A661]/20 mb-8" data-testid="card-tech-profile">
 <CardContent className="p-5">
 <div className="flex flex-col sm:flex-row sm:items-center gap-5">
 <div className="flex items-center gap-4 flex-shrink-0">
 <div className="relative">
 <div className="w-16 h-16 rounded-lg bg-[#C8A661]/10 border-2 border-[#C8A661]/40 flex items-center justify-center">
 <Award className="w-8 h-8 text-[#C8A661]" />
 </div>
 {techStatsData.badge.level === "Grand Master" && (
 <Star className="w-4 h-4 text-[#C8A661] absolute -top-1 -right-1" />
 )}
 </div>
 <div>
 <p className="text-xs text-white/40 uppercase tracking-wider mb-0.5">Tech Level</p>
 <p className="text-xl font-bold text-[#C8A661]" data-testid="text-badge-level">{techStatsData.badge.level}</p>
 <p className="text-xs text-white/50 mt-0.5">{techStatsData.stats.totalRepairs} total repairs</p>
 </div>
 </div>

 <div className="flex-1 min-w-0">
 <div className="grid grid-cols-3 gap-4 mb-3">
 <div>
 <p className="text-xs text-white/40 uppercase tracking-wider mb-1">Success Rate</p>
 <p className="text-lg font-bold text-[#22C55E]" data-testid="text-success-rate">
 {techStatsData.stats.totalConfirmations > 0 ? `${techStatsData.stats.successRate}%` : "-"}
 </p>
 </div>
 <div>
 <p className="text-xs text-white/40 uppercase tracking-wider mb-1">Avg Fix Time</p>
 <p className="text-lg font-bold text-white" data-testid="text-avg-fix-time">
 {formatFixTime(techStatsData.stats.avgFixTimeMinutes)}
 </p>
 </div>
 <div>
 <p className="text-xs text-white/40 uppercase tracking-wider mb-1">Confirmations</p>
 <p className="text-lg font-bold text-white" data-testid="text-confirmations">
 {techStatsData.stats.totalConfirmations}
 </p>
 </div>
 </div>

 {techStatsData.stats.topManufacturers.length > 0 && (
 <div className="flex items-center gap-2 mb-3 flex-wrap">
 <span className="text-xs text-white/40">Specialties:</span>
 {techStatsData.stats.topManufacturers.map((mfg) => (
 <Badge key={mfg} className="text-xs bg-[#C8A661]/10 text-[#C8A661] border-[#C8A661]/30 no-default-active-elevate" data-testid={`badge-specialty-${mfg}`}>
 {mfg}
 </Badge>
 ))}
 </div>
 )}

 {techStatsData.badge.nextLevelAt > 0 && (
 <div>
 <div className="flex items-center justify-between mb-1">
 <span className="text-xs text-white/40">
 Progress to {techStatsData.badge.nextLevelName}
 </span>
 <span className="text-xs text-white/40">
 {techStatsData.stats.totalRepairs}/{techStatsData.badge.nextLevelAt}
 </span>
 </div>
 <div className="w-full h-1.5 rounded-full bg-white/10" data-testid="progress-next-level">
 <div
 className="h-full rounded-full bg-[#C8A661] transition-all duration-500"
 style={{ width: `${techStatsData.badge.progressPercent}%` }}
 />
 </div>
 </div>
 )}
 {techStatsData.badge.level === "Grand Master" && (
 <div className="flex items-center gap-1.5">
 <Star className="w-3 h-3 text-[#C8A661]" />
 <span className="text-xs text-[#C8A661] font-medium">Max level achieved</span>
 </div>
 )}
 </div>
 </div>
 </CardContent>
 </Card>
 )}

 <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
 <StatCard
 title="Open Tickets"
 value={openTickets.length}
 subtitle={criticalTickets.length > 0 ? `${criticalTickets.length} critical` : undefined}
 icon={Wrench}
 color="bg-red-500/15 text-red-400"
 />
 <StatCard
 title="Completed (Month)"
 value={completedThisMonth.length}
 icon={CheckCircle2}
 color="bg-[#22C55E]/15 text-[#22C55E]"
 />
 <StatCard
 title="Overdue Maintenance"
 value={overduePlans.length}
 subtitle={overduePlans.length > 0 ? "Needs attention" : "All on track"}
 icon={CalendarCheck}
 color={overduePlans.length > 0 ? "bg-[#C8A661]/50/15 text-[#C8A661]" : "bg-[#22C55E]/15 text-[#22C55E]"}
 />
 <StatCard
 title="Machines"
 value={machines.length}
 subtitle={downMachines.length > 0 ? `${downMachines.length} down` : "All operational"}
 icon={Monitor}
 color="bg-blue-500/15 text-blue-400"
 />
 </div>

 {perf && (
 <Card className="bg-white/[0.03] border-white/10 mb-8" data-testid="card-performance">
 <CardContent className="p-5">
 <div className="flex items-center gap-2 mb-4">
 <TrendingUp className="w-5 h-5 text-[#C8A661]" />
 <h3 className="text-white font-bold text-sm">Performance This Month</h3>
 </div>
 <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
 <div>
 <p className="text-xs text-white/50 uppercase tracking-wider mb-1">Completed</p>
 <p className="text-xl font-bold text-[#22C55E]" data-testid="stat-perf-completed">{perf.completedThisMonth}</p>
 </div>
 <div>
 <p className="text-xs text-white/50 uppercase tracking-wider mb-1">Avg Fix Time</p>
 <p className="text-xl font-bold text-[#C8A661]" data-testid="stat-perf-avg-time">{formatFixTime(perf.avgFixTimeMinutes)}</p>
 </div>
 <div>
 <p className="text-xs text-white/50 uppercase tracking-wider mb-1">Fastest Fix</p>
 <p className="text-xl font-bold text-[#22C55E]" data-testid="stat-perf-fastest">{formatFixTime(perf.fastestFixMinutes)}</p>
 </div>
 <div>
 <p className="text-xs text-white/50 uppercase tracking-wider mb-1">All-Time</p>
 <p className="text-xl font-bold text-white" data-testid="stat-perf-total">{perf.totalCompleted}</p>
 </div>
 </div>
 </CardContent>
 </Card>
 )}

 <div className="mb-8">
 <SeasonalPlaybook compact />
 </div>

 <div className="grid lg:grid-cols-3 gap-6 mb-8">

 <div className="lg:col-span-2 space-y-6">
 <Card className="bg-white/[0.03] border-white/10">
 <CardHeader className="pb-3">
 <div className="flex items-center justify-between gap-4 flex-wrap">
 <CardTitle className="text-white text-lg flex items-center gap-2">
 <Wrench className="w-5 h-5 text-[#C8A661]" />
 Active Repair Tickets
 </CardTitle>
 <Link href="/service-guy-ai">
 <Button size="sm" variant="ghost" className="text-[#C8A661] text-xs" data-testid="button-view-all-tickets">
 View All <ChevronRight className="w-3.5 h-3.5 ml-1" />
 </Button>
 </Link>
 </div>
 </CardHeader>
 <CardContent className="pt-0">
 {openTickets.length === 0 ? (
 <div className="text-center py-8">
 <CheckCircle2 className="w-10 h-10 text-[#22C55E]/40 mx-auto mb-3" />
 <p className="text-white/50 text-sm">No open tickets</p>
 <p className="text-white/30 text-xs mt-1">All caught up</p>
 </div>
 ) : (
 <div className="space-y-2">
 {openTickets.slice(0, 8).map(ticket => (
 <TicketRow
 key={ticket.id}
 ticket={ticket}
 onStatusChange={(id, status) => updateTicketMutation.mutate({ id, status })}
 />
 ))}
 {openTickets.length > 8 && (
 <p className="text-center text-white/40 text-xs pt-2">
 +{openTickets.length - 8} more tickets
 </p>
 )}
 </div>
 )}
 </CardContent>
 </Card>

 <Card className="bg-white/[0.03] border-white/10">
 <CardHeader className="pb-3">
 <div className="flex items-center justify-between gap-4 flex-wrap">
 <CardTitle className="text-white text-lg flex items-center gap-2">
 <CalendarCheck className="w-5 h-5 text-[#C8A661]" />
 Maintenance Schedule
 </CardTitle>
 <Link href="/service-guy-ai">
 <Button size="sm" variant="ghost" className="text-[#C8A661] text-xs" data-testid="button-view-all-maintenance">
 View All <ChevronRight className="w-3.5 h-3.5 ml-1" />
 </Button>
 </Link>
 </div>
 </CardHeader>
 <CardContent className="pt-0">
 {overduePlans.length === 0 && upcomingPlans.length === 0 ? (
 <div className="text-center py-8">
 <CalendarCheck className="w-10 h-10 text-[#22C55E]/40 mx-auto mb-3" />
 <p className="text-white/50 text-sm">No maintenance tasks</p>
 <Link href="/service-guy-ai">
 <Button size="sm" variant="outline" className="mt-3 border-white/20 text-white text-xs" data-testid="button-create-plan">
 <Plus className="w-3.5 h-3.5 mr-1" /> Create Plan
 </Button>
 </Link>
 </div>
 ) : (
 <div className="space-y-2">
 {overduePlans.map(plan => (
 <MaintenanceItem
 key={plan.id}
 plan={plan}
 onComplete={(id) => completeMaintenanceMutation.mutate(id)}
 />
 ))}
 {upcomingPlans.map(plan => (
 <MaintenanceItem
 key={plan.id}
 plan={plan}
 onComplete={(id) => completeMaintenanceMutation.mutate(id)}
 />
 ))}
 </div>
 )}
 </CardContent>
 </Card>
 {recentHistory.length > 0 && (
 <Card className="bg-white/[0.03] border-white/10">
 <CardHeader className="pb-3">
 <div className="flex items-center justify-between gap-4 flex-wrap">
 <CardTitle className="text-white text-lg flex items-center gap-2">
 <History className="w-5 h-5 text-[#C8A661]" />
 Recent Diagnoses
 </CardTitle>
 <Link href="/service-guy-ai">
 <Button size="sm" variant="ghost" className="text-[#C8A661] text-xs" data-testid="button-view-all-history">
 View All <ChevronRight className="w-3.5 h-3.5 ml-1" />
 </Button>
 </Link>
 </div>
 </CardHeader>
 <CardContent className="pt-0">
 <div className="space-y-2">
 {recentHistory.map((entry) => {
 const age = Math.floor((Date.now() - new Date(entry.createdAt).getTime()) / 86400000);
 return (
 <div
 key={entry.id}
 className="flex items-center gap-3 p-3 rounded-lg bg-white/[0.02] border border-white/5"
 data-testid={`history-${entry.id}`}
 >
 <div className="p-1.5 rounded bg-[#0A1628]">
 <Search className="w-3.5 h-3.5 text-[#C8A661]" />
 </div>
 <div className="flex-1 min-w-0">
 <p className="text-sm text-white font-medium truncate">
 {entry.errorCode || entry.query || "Diagnosis"}
 </p>
 <div className="flex items-center gap-2 mt-0.5 flex-wrap">
 {entry.manufacturer && (
 <span className="text-xs text-white/40">{entry.manufacturer}</span>
 )}
 {entry.source && (
 <Badge className="text-xs bg-white/5 text-white/50 border-white/10 no-default-active-elevate">
 {entry.source}
 </Badge>
 )}
 </div>
 </div>
 <span className="text-xs text-white/30 flex-shrink-0">
 {age === 0 ? "Today" : age === 1 ? "Yesterday" : `${age}d ago`}
 </span>
 </div>
 );
 })}
 </div>
 </CardContent>
 </Card>
 )}
 </div>

 <div className="space-y-6">
 <Card className="bg-white/[0.03] border-white/10">
 <CardHeader className="pb-3">
 <CardTitle className="text-white text-lg flex items-center gap-2">
 <Zap className="w-5 h-5 text-[#C8A661]" />
 Quick Actions
 </CardTitle>
 </CardHeader>
 <CardContent className="pt-0 space-y-2">
 <Link href="/service-guy-ai">
 <div className="flex items-center gap-3 p-3 rounded-lg bg-white/[0.03] border border-white/5 hover-elevate cursor-pointer" data-testid="action-diagnose">
 <Search className="w-4 h-4 text-[#C8A661]" />
 <div className="flex-1">
 <p className="text-sm text-white font-medium">Diagnose Error Code</p>
 <p className="text-xs text-white/40">{errorCodeStats?.totalCodes?.toLocaleString() || 81}+ codes across {errorCodeStats?.totalBrands || 74} brands</p>
 </div>
 <ArrowRight className="w-4 h-4 text-white/20" />
 </div>
 </Link>
 <Link href="/service-guy-ai">
 <div className="flex items-center gap-3 p-3 rounded-lg bg-white/[0.03] border border-white/5 hover-elevate cursor-pointer" data-testid="action-photo-diagnose">
 <Cpu className="w-4 h-4 text-[#C8A661]" />
 <div className="flex-1">
 <p className="text-sm text-white font-medium">Photo Diagnosis</p>
 <p className="text-xs text-white/40">AI vision-powered analysis</p>
 </div>
 <ArrowRight className="w-4 h-4 text-white/20" />
 </div>
 </Link>
 <Link href="/error-codes">
 <div className="flex items-center gap-3 p-3 rounded-lg bg-white/[0.03] border border-white/5 hover-elevate cursor-pointer" data-testid="action-browse-codes">
 <FileText className="w-4 h-4 text-[#C8A661]" />
 <div className="flex-1">
 <p className="text-sm text-white font-medium">Browse Error Codes</p>
 <p className="text-xs text-white/40">Full diagnostic database</p>
 </div>
 <ArrowRight className="w-4 h-4 text-white/20" />
 </div>
 </Link>
 <Link href="/service-tech-academy">
 <div className="flex items-center gap-3 p-3 rounded-lg bg-white/[0.03] border border-white/5 hover-elevate cursor-pointer" data-testid="action-academy">
 <Shield className="w-4 h-4 text-[#C8A661]" />
 <div className="flex-1">
 <p className="text-sm text-white font-medium">Tech Academy</p>
 <p className="text-xs text-white/40">Training &amp; certifications</p>
 </div>
 <ArrowRight className="w-4 h-4 text-white/20" />
 </div>
 </Link>
 </CardContent>
 </Card>

 <Card className="bg-white/[0.03] border-white/10">
 <CardHeader className="pb-3">
 <div className="flex items-center justify-between gap-4 flex-wrap">
 <CardTitle className="text-white text-lg flex items-center gap-2">
 <Monitor className="w-5 h-5 text-[#C8A661]" />
 Equipment
 </CardTitle>
 <Link href="/service-guy-ai">
 <Button size="sm" variant="ghost" className="text-[#C8A661] text-xs" data-testid="button-view-all-machines">
 All <ChevronRight className="w-3.5 h-3.5 ml-1" />
 </Button>
 </Link>
 </div>
 </CardHeader>
 <CardContent className="pt-0">
 {machines.length === 0 ? (
 <div className="text-center py-6">
 <Monitor className="w-8 h-8 text-white/20 mx-auto mb-2" />
 <p className="text-white/40 text-xs mb-3">No machines registered</p>
 <Link href="/service-guy-ai">
 <Button size="sm" variant="outline" className="border-white/20 text-white text-xs" data-testid="button-register-machine">
 <Plus className="w-3.5 h-3.5 mr-1" /> Register Machine
 </Button>
 </Link>
 </div>
 ) : (
 <>
 <div className="flex items-center gap-3 mb-3 text-xs text-white/40">
 <span className="flex items-center gap-1">
 <div className="w-2 h-2 rounded-full bg-[#22C55E]" />
 {activeMachines.length} active
 </span>
 {downMachines.length > 0 && (
 <span className="flex items-center gap-1">
 <div className="w-2 h-2 rounded-full bg-red-500" />
 {downMachines.length} down
 </span>
 )}
 </div>
 <div className="grid grid-cols-2 gap-2">
 {(downMachines.length > 0 ? [...downMachines, ...activeMachines] : machines)
 .slice(0, 6)
 .map(machine => (
 <MachineCard key={machine.id} machine={machine} />
 ))}
 </div>
 {machines.length > 6 && (
 <p className="text-center text-white/30 text-xs mt-3">+{machines.length - 6} more</p>
 )}
 </>
 )}
 </CardContent>
 </Card>

 <Card className="bg-gradient-to-br from-[#0A1628] to-[#0f2040] border-[#C8A661]/20">
 <CardContent className="p-5">
 <div className="flex items-center gap-2 mb-3">
 <BarChart3 className="w-5 h-5 text-[#C8A661]" />
 <h3 className="text-white font-bold text-sm">Service Guy AI</h3>
 </div>
 <div className="space-y-2 text-xs text-white/50">
 <div className="flex justify-between">
 <span>Error Codes</span>
 <span className="text-[#C8A661] font-mono">{errorCodeStats?.totalCodes?.toLocaleString() || 81}+</span>
 </div>
 <div className="flex justify-between">
 <span>Brands Covered</span>
 <span className="text-[#C8A661] font-mono">{errorCodeStats?.totalBrands || 74}</span>
 </div>
 <div className="flex justify-between">
 <span>Machine Types</span>
 <span className="text-[#C8A661] font-mono">5</span>
 </div>
 <div className="flex justify-between">
 <span>AI Diagnosis</span>
 <span className="text-[#22C55E] font-mono">Active</span>
 </div>
 </div>
 <div className="mt-4 pt-3 border-t border-white/10">
 <p className="text-xs text-white/30 text-center">
 &copy; 2026 WashBizHub Proprietary Database
 </p>
 </div>
 </CardContent>
 </Card>
 </div>
 </div>

 </div>
 </div>
 <ServiceGuyFAB />
 </>
 );
}
