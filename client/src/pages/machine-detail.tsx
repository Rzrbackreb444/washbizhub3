import { useState, useRef } from "react";
import { useRoute, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { SEO } from "@/components/SEO";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { QRCodeSVG } from "qrcode.react";
import {
  Monitor, Wrench, ArrowLeft, Printer, CalendarCheck,
  Clock, Hash, Factory, Tag, Shield, Activity,
  ShoppingCart, BookOpen, ExternalLink,
} from "lucide-react";
import { getPartsBuyLink, getPartsCatalogLink } from "@/lib/parts-suppliers";

type MachineAsset = {
  id: string;
  machineNumber: string;
  machineName?: string;
  machineType: string;
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  status: string;
  warrantyExpiration?: string;
  installDate?: string;
  totalCycles?: number;
};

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
  machineId?: string;
};

const STATUS_COLORS: Record<string, string> = {
  active: "bg-[#22C55E]/20 text-[#22C55E] border-[#22C55E]/30",
  maintenance: "bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30",
  offline: "bg-red-500/20 text-red-400 border-red-500/30",
  retired: "bg-gray-500/20 text-gray-400 border-gray-500/30",
};

const PRIORITY_COLORS: Record<string, string> = {
  critical: "bg-red-500/20 text-red-400 border-red-500/30",
  urgent: "bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30",
  high: "bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30",
  medium: "bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30",
  low: "bg-blue-500/20 text-blue-400 border-blue-500/30",
};

const TICKET_STATUS: Record<string, { label: string; color: string }> = {
  open: { label: "Open", color: "bg-red-500/20 text-red-400 border-red-500/30" },
  in_progress: { label: "In Progress", color: "bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30" },
  waiting_parts: { label: "Parts Ordered", color: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  completed: { label: "Completed", color: "bg-[#22C55E]/20 text-[#22C55E] border-[#22C55E]/30" },
  cancelled: { label: "Cancelled", color: "bg-gray-500/20 text-gray-400 border-gray-500/30" },
};

function PrintableQRGrid({ machines }: { machines: MachineAsset[] }) {
  const baseUrl = "https://washbizhub.com/machine";

  return (
    <div className="print-only hidden print:block p-4">
      <div className="grid grid-cols-3 gap-4">
        {machines.slice(0, 6).map((machine) => (
          <div key={machine.id} className="border border-gray-300 rounded-md p-3 text-center break-inside-avoid">
            <QRCodeSVG
              value={`${baseUrl}/${machine.id}`}
              size={120}
              level="M"
              className="mx-auto mb-2"
            />
            <p className="text-sm font-bold">{machine.machineNumber}</p>
            <p className="text-xs text-gray-600">{machine.manufacturer} {machine.model}</p>
            <p className="text-xs text-gray-400 mt-1">{machine.machineType}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function MachineDetail() {
  const [, params] = useRoute("/machine/:id");
  const machineId = params?.id;
  const printRef = useRef<HTMLDivElement>(null);
  const [showStickerGrid, setShowStickerGrid] = useState(false);

  const { data: machinesData } = useQuery<{ machines: MachineAsset[] }>({
    queryKey: ["/api/service-guy/machines"],
  });
  const machines: MachineAsset[] = Array.isArray(machinesData) ? machinesData : (machinesData?.machines || []);
  const machine = machines.find((m) => m.id === machineId);

  const { data: ticketsData } = useQuery<{ tickets: RepairTicket[] }>({
    queryKey: ["/api/service-guy/repair-tickets"],
  });
  const allTickets: RepairTicket[] = Array.isArray(ticketsData) ? ticketsData : (ticketsData?.tickets || []);
  const machineTickets = allTickets.filter((t) => t.machineId === machineId);

  const { data: plansData } = useQuery<{ plans: MaintenancePlan[] }>({
    queryKey: ["/api/service-guy/maintenance-plans"],
  });
  const allPlans: MaintenancePlan[] = Array.isArray(plansData) ? plansData : (plansData?.plans || []);
  const machinePlans = allPlans.filter((p) => p.machineId === machineId);

  const qrUrl = `https://washbizhub.com/machine/${machineId}`;

  const handlePrintStickers = () => {
    setShowStickerGrid(true);
    setTimeout(() => {
      window.print();
    }, 100);
  };

  if (!machine) {
    return (
      <div style={{ background: "#09152B", minHeight: "100vh" }}>
        <div className="max-w-4xl mx-auto px-4 py-12 text-center">
          <Monitor className="w-16 h-16 text-white/20 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2" data-testid="heading-machine-not-found">Machine Not Found</h1>
          <p className="text-white/50 mb-6">This machine may not exist or has been removed.</p>
          <Link href="/tech-dashboard">
            <Button variant="outline" className="border-white/20 text-white" data-testid="button-back-dashboard">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const statusClass = STATUS_COLORS[machine.status] || STATUS_COLORS.active;

  return (
    <>
      <SEO
        title={`Machine ${machine.machineNumber} — Service Guy AI`}
        description={`Details, repair history, and maintenance schedule for machine ${machine.machineNumber} - ${machine.manufacturer || ""} ${machine.model || ""}`}
        canonicalUrl={`/machine/${machineId}`}
      />

      <div style={{ background: "#09152B", minHeight: "100vh" }} ref={printRef}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">

          <div className="flex items-center gap-3 mb-6 flex-wrap">
            <Link href="/tech-dashboard">
              <Button size="sm" variant="ghost" className="text-white/60" data-testid="button-back">
                <ArrowLeft className="w-4 h-4 mr-1" />
                Dashboard
              </Button>
            </Link>
            <span className="text-white/20">/</span>
            <span className="text-white/60 text-sm">Machine {machine.machineNumber}</span>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">

            <div className="lg:col-span-2 space-y-6">
              <Card className="bg-white/[0.04] border-white/10">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div>
                      <CardTitle className="text-white text-xl flex items-center gap-3" data-testid="heading-machine-number">
                        <div className="p-2 rounded-lg bg-[#0A1628]">
                          <Monitor className="w-5 h-5 text-[#C8A661]" />
                        </div>
                        {machine.machineNumber}
                      </CardTitle>
                      {machine.machineName && (
                        <p className="text-white/50 text-sm mt-1 ml-12" data-testid="text-machine-name">{machine.machineName}</p>
                      )}
                    </div>
                    <Badge className={`${statusClass} no-default-active-elevate`} data-testid="badge-status">{machine.status}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-2">
                      <Tag className="w-4 h-4 text-white/30" />
                      <div>
                        <p className="text-xs text-white/40 uppercase tracking-wider">Type</p>
                        <p className="text-sm text-white capitalize" data-testid="text-machine-type">{machine.machineType}</p>
                      </div>
                    </div>
                    {machine.manufacturer && (
                      <div className="flex items-center gap-2">
                        <Factory className="w-4 h-4 text-white/30" />
                        <div>
                          <p className="text-xs text-white/40 uppercase tracking-wider">Manufacturer</p>
                          <p className="text-sm text-white" data-testid="text-manufacturer">{machine.manufacturer}</p>
                        </div>
                      </div>
                    )}
                    {machine.model && (
                      <div className="flex items-center gap-2">
                        <Hash className="w-4 h-4 text-white/30" />
                        <div>
                          <p className="text-xs text-white/40 uppercase tracking-wider">Model</p>
                          <p className="text-sm text-white" data-testid="text-model">{machine.model}</p>
                        </div>
                      </div>
                    )}
                    {machine.serialNumber && (
                      <div className="flex items-center gap-2">
                        <Hash className="w-4 h-4 text-white/30" />
                        <div>
                          <p className="text-xs text-white/40 uppercase tracking-wider">Serial Number</p>
                          <p className="text-sm text-white font-mono" data-testid="text-serial">{machine.serialNumber}</p>
                        </div>
                      </div>
                    )}
                    {machine.installDate && (
                      <div className="flex items-center gap-2">
                        <CalendarCheck className="w-4 h-4 text-white/30" />
                        <div>
                          <p className="text-xs text-white/40 uppercase tracking-wider">Install Date</p>
                          <p className="text-sm text-white" data-testid="text-install-date">{new Date(machine.installDate).toLocaleDateString()}</p>
                        </div>
                      </div>
                    )}
                    {machine.warrantyExpiration && (
                      <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-white/30" />
                        <div>
                          <p className="text-xs text-white/40 uppercase tracking-wider">Warranty</p>
                          <p className={`text-sm ${new Date(machine.warrantyExpiration) < new Date() ? 'text-red-400' : 'text-white'}`} data-testid="text-warranty">
                            {new Date(machine.warrantyExpiration).toLocaleDateString()}
                            {new Date(machine.warrantyExpiration) < new Date() && " (Expired)"}
                          </p>
                        </div>
                      </div>
                    )}
                    {machine.totalCycles != null && machine.totalCycles > 0 && (
                      <div className="flex items-center gap-2">
                        <Activity className="w-4 h-4 text-white/30" />
                        <div>
                          <p className="text-xs text-white/40 uppercase tracking-wider">Total Cycles</p>
                          <p className="text-sm text-white" data-testid="text-cycles">{machine.totalCycles.toLocaleString()}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {machine.manufacturer && (
                    <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-white/10">
                      {(() => {
                        const supplier = getPartsBuyLink(machine.manufacturer);
                        const catalog = getPartsCatalogLink(machine.manufacturer);
                        return (
                          <>
                            <a href={supplier.url} target="_blank" rel="noopener noreferrer">
                              <Button size="sm" data-testid="button-order-parts">
                                <ShoppingCart className="w-3 h-3 mr-1" />
                                Order Parts ({supplier.label})
                              </Button>
                            </a>
                            <a href={catalog.url} target="_blank" rel="noopener noreferrer">
                              <Button size="sm" variant="outline" className="border-white/20 text-white" data-testid="button-parts-catalog">
                                <BookOpen className="w-3 h-3 mr-1" />
                                Parts Catalog
                              </Button>
                            </a>
                          </>
                        );
                      })()}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="bg-white/[0.04] border-white/10">
                <CardHeader className="pb-3">
                  <CardTitle className="text-white text-lg flex items-center gap-2">
                    <Wrench className="w-5 h-5 text-[#C8A661]" />
                    Repair History
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  {machineTickets.length === 0 ? (
                    <div className="text-center py-6">
                      <Wrench className="w-8 h-8 text-white/20 mx-auto mb-2" />
                      <p className="text-white/40 text-sm" data-testid="text-no-repairs">No repair tickets for this machine</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {machineTickets.map((ticket) => {
                        const cfg = TICKET_STATUS[ticket.status] || TICKET_STATUS.open;
                        const priorityClass = PRIORITY_COLORS[ticket.priority] || PRIORITY_COLORS.medium;
                        const age = Math.floor((Date.now() - new Date(ticket.createdAt).getTime()) / 86400000);
                        return (
                          <div
                            key={ticket.id}
                            className="p-3 bg-white/[0.02] rounded-lg border border-white/5"
                            data-testid={`ticket-history-${ticket.id}`}
                          >
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span className="text-xs font-mono text-white/40">{ticket.ticketNumber}</span>
                              <Badge className={`text-xs ${cfg.color} no-default-active-elevate`}>{cfg.label}</Badge>
                              <Badge className={`text-xs ${priorityClass} no-default-active-elevate`}>{ticket.priority}</Badge>
                              {ticket.diagnosticCode && (
                                <Badge className="text-xs bg-[#0A1628] text-white/60 border-white/10 no-default-active-elevate">{ticket.diagnosticCode}</Badge>
                              )}
                            </div>
                            <p className="text-sm text-white font-medium">{ticket.title}</p>
                            <p className="text-xs text-white/40 mt-0.5">
                              {age === 0 ? "Today" : age === 1 ? "Yesterday" : `${age} days ago`}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="bg-white/[0.04] border-white/10">
                <CardHeader className="pb-3">
                  <CardTitle className="text-white text-lg flex items-center gap-2">
                    <CalendarCheck className="w-5 h-5 text-[#C8A661]" />
                    Maintenance Schedule
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  {machinePlans.length === 0 ? (
                    <div className="text-center py-6">
                      <CalendarCheck className="w-8 h-8 text-white/20 mx-auto mb-2" />
                      <p className="text-white/40 text-sm" data-testid="text-no-maintenance">No maintenance plans for this machine</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {machinePlans.map((plan) => {
                        const isOverdue = plan.nextDueDate && new Date(plan.nextDueDate) < new Date();
                        const dueDate = plan.nextDueDate ? new Date(plan.nextDueDate) : null;
                        const daysUntilDue = dueDate ? Math.ceil((dueDate.getTime() - Date.now()) / 86400000) : null;
                        return (
                          <div
                            key={plan.id}
                            className={`p-3 rounded-lg border ${isOverdue ? 'bg-red-500/5 border-red-500/20' : 'bg-white/[0.02] border-white/5'}`}
                            data-testid={`maintenance-plan-${plan.id}`}
                          >
                            <p className="text-sm font-medium text-white">{plan.name}</p>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              <Badge className="text-xs bg-white/5 text-white/50 border-white/10 no-default-active-elevate">{plan.taskType}</Badge>
                              {dueDate && (
                                <span className={`text-xs ${isOverdue ? 'text-red-400 font-semibold' : 'text-white/40'}`}>
                                  {isOverdue
                                    ? `Overdue by ${Math.abs(daysUntilDue!)} day${Math.abs(daysUntilDue!) !== 1 ? 's' : ''}`
                                    : daysUntilDue === 0 ? 'Due today' : `Due in ${daysUntilDue} day${daysUntilDue !== 1 ? 's' : ''}`
                                  }
                                </span>
                              )}
                              {plan.lastCompletedDate && (
                                <span className="text-xs text-white/30">
                                  Last: {new Date(plan.lastCompletedDate).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card className="bg-white/[0.04] border-white/10">
                <CardHeader className="pb-3">
                  <CardTitle className="text-white text-lg text-center">QR Code</CardTitle>
                </CardHeader>
                <CardContent className="pt-0 flex flex-col items-center">
                  <div className="bg-white p-4 rounded-lg mb-4" data-testid="qr-code-display">
                    <QRCodeSVG
                      value={qrUrl}
                      size={180}
                      level="M"
                      includeMargin={false}
                    />
                  </div>
                  <p className="text-xs text-white/40 text-center mb-4 break-all">{qrUrl}</p>
                  <div className="flex flex-col gap-2 w-full">
                    <Button
                      variant="outline"
                      className="border-white/20 text-white w-full"
                      onClick={() => window.print()}
                      data-testid="button-print-qr"
                    >
                      <Printer className="w-4 h-4 mr-2" />
                      Print QR Code
                    </Button>
                    <Button
                      variant="outline"
                      className="border-[#C8A661]/30 text-[#C8A661] w-full"
                      onClick={handlePrintStickers}
                      data-testid="button-print-stickers"
                    >
                      <Printer className="w-4 h-4 mr-2" />
                      Print QR Stickers (2x3)
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/[0.04] border-white/10">
                <CardContent className="p-5">
                  <h3 className="text-white font-bold text-sm mb-3">Quick Stats</h3>
                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-white/50">Total Repairs</span>
                      <span className="text-white font-mono" data-testid="stat-total-repairs">{machineTickets.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/50">Open Tickets</span>
                      <span className="text-white font-mono" data-testid="stat-open-tickets">
                        {machineTickets.filter((t) => t.status === "open" || t.status === "in_progress").length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/50">Maintenance Plans</span>
                      <span className="text-white font-mono" data-testid="stat-maintenance-plans">{machinePlans.length}</span>
                    </div>
                    {machine.totalCycles != null && (
                      <div className="flex justify-between">
                        <span className="text-white/50">Lifetime Cycles</span>
                        <span className="text-[#C8A661] font-mono" data-testid="stat-lifetime-cycles">{machine.totalCycles.toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>

      {showStickerGrid && (
        <PrintableQRGrid machines={machines.length > 0 ? machines : [machine]} />
      )}

      <style>{`
        @media print {
          .print-only { display: block !important; }
          body > *:not(.print-only) { display: none !important; }
        }
      `}</style>
    </>
  );
}
