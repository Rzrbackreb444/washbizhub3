import { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  MessageSquare,
  Copy,
  Mail,
  X,
  CheckCircle2,
  Package,
  AlertTriangle,
  Calendar,
  Wrench,
} from "lucide-react";

type TemplateId = "repair_complete" | "parts_on_order" | "replacement_recommended" | "preventive_maintenance" | "emergency_shutdown";

interface TemplateConfig {
  id: TemplateId;
  label: string;
  icon: typeof CheckCircle2;
  description: string;
  badgeColor: string;
}

const TEMPLATES: TemplateConfig[] = [
  {
    id: "repair_complete",
    label: "Repair Complete",
    icon: CheckCircle2,
    description: "Notify owner that a repair has been finished",
    badgeColor: "bg-[#22C55E]/10 text-[#22C55E] border-[#22C55E]/20",
  },
  {
    id: "parts_on_order",
    label: "Parts on Order",
    icon: Package,
    description: "Inform owner that parts have been ordered",
    badgeColor: "bg-[#C8A661]/10 text-[#C8A661] border-[#C8A661]/20",
  },
  {
    id: "replacement_recommended",
    label: "Replacement Recommended",
    icon: AlertTriangle,
    description: "Recommend replacing a machine",
    badgeColor: "bg-red-500/10 text-red-500 border-red-500/20",
  },
  {
    id: "preventive_maintenance",
    label: "Preventive Maintenance Due",
    icon: Calendar,
    description: "Remind owner about upcoming maintenance",
    badgeColor: "bg-[#C8A661]/10 text-[#C8A661] border-[#C8A661]/20",
  },
  {
    id: "emergency_shutdown",
    label: "Emergency Shutdown",
    icon: AlertTriangle,
    description: "Alert owner about a safety shutdown",
    badgeColor: "bg-red-500/10 text-red-500 border-red-500/20",
  },
];

interface CustomerCommsProps {
  open: boolean;
  onClose: () => void;
  machineNumber?: string;
  manufacturer?: string;
  model?: string;
  machineType?: string;
  diagnosticCode?: string;
  diagnosticDescription?: string;
  requiredParts?: string[];
  estimatedRepairTime?: number;
  techName?: string;
  ownerEmail?: string;
}

function generateTemplate(
  templateId: TemplateId,
  vars: {
    machineNumber: string;
    manufacturer: string;
    model: string;
    machineType: string;
    diagnosticCode: string;
    diagnosticDescription: string;
    requiredParts: string[];
    estimatedRepairTime: number;
    techName: string;
    followUpDate: string;
    partEta: string;
    machineStatus: string;
    machineAge: string;
    conditionSummary: string;
    safetyIssue: string;
    actionsTaken: string;
    ownerAction: string;
    maintenanceTasks: string;
    schedulingOptions: string;
    estimatedCost: string;
  }
): string {
  const machineLabel = vars.machineNumber
    ? `Machine #${vars.machineNumber}`
    : "the machine";
  const brandModel = [vars.manufacturer, vars.model].filter(Boolean).join(" ") || "N/A";
  const partsListFormatted = vars.requiredParts.length > 0
    ? vars.requiredParts.map((p) => `  - ${p}`).join("\n")
    : "  - None";

  switch (templateId) {
    case "repair_complete":
      return `Subject: Repair Complete — ${machineLabel}

Dear Owner,

This is to confirm that the repair on ${machineLabel} (${brandModel} ${vars.machineType}) has been completed successfully.

Issue Resolved: ${vars.diagnosticCode ? `[${vars.diagnosticCode}] ` : ""}${vars.diagnosticDescription || "General repair"}

Parts Replaced:
${partsListFormatted}

Estimated Repair Time: ${vars.estimatedRepairTime > 0 ? `${vars.estimatedRepairTime} minutes` : "N/A"}
Technician: ${vars.techName || "Service Tech"}

Recommended Follow-Up: ${vars.followUpDate || "30 days from today"}

The machine has been tested and is back in service. Please don't hesitate to reach out if you notice any issues.

Best regards,
${vars.techName || "Service Tech"}
— Powered by WashBizHub`;

    case "parts_on_order":
      return `Subject: Parts on Order — ${machineLabel}

Dear Owner,

This message is to inform you that parts have been ordered for ${machineLabel} (${brandModel} ${vars.machineType}).

Parts Ordered:
${partsListFormatted}

Estimated Arrival: ${vars.partEta || "3-5 business days"}
Machine Status: ${vars.machineStatus || "Out of service pending repair"}

${vars.diagnosticCode ? `Diagnostic Code: ${vars.diagnosticCode}\n` : ""}${vars.diagnosticDescription ? `Issue: ${vars.diagnosticDescription}\n` : ""}
We will schedule the repair as soon as parts arrive. You will be notified when the repair is complete.

Best regards,
${vars.techName || "Service Tech"}
— Powered by WashBizHub`;

    case "replacement_recommended":
      return `Subject: Replacement Recommended — ${machineLabel}

Dear Owner,

After a thorough inspection of ${machineLabel} (${brandModel} ${vars.machineType}), we are recommending replacement of this unit.

Machine Age: ${vars.machineAge || "Unknown"}
Current Condition: ${vars.conditionSummary || "Multiple components showing significant wear"}

${vars.diagnosticCode ? `Latest Diagnostic: [${vars.diagnosticCode}] ${vars.diagnosticDescription || ""}\n` : ""}
Recurring repair costs are likely to exceed the value of continued operation. Replacement with a newer, more efficient model will reduce downtime and lower long-term operating costs.

We recommend contacting your equipment dealer to discuss replacement options and available financing.

Best regards,
${vars.techName || "Service Tech"}
— Powered by WashBizHub`;

    case "preventive_maintenance":
      return `Subject: Preventive Maintenance Due — ${machineLabel}

Dear Owner,

This is a reminder that preventive maintenance is due for ${machineLabel} (${brandModel} ${vars.machineType}).

Upcoming Tasks:
${vars.maintenanceTasks || "  - General inspection and cleaning\n  - Belt and bearing check\n  - Drain and filter cleaning"}

Scheduling: ${vars.schedulingOptions || "Please contact us to schedule at your convenience"}
Estimated Cost: ${vars.estimatedCost || "Varies by task — contact for quote"}

Regular maintenance helps prevent costly breakdowns and extends machine life. We recommend scheduling at your earliest convenience.

Best regards,
${vars.techName || "Service Tech"}
— Powered by WashBizHub`;

    case "emergency_shutdown":
      return `Subject: URGENT — Emergency Shutdown — ${machineLabel}

Dear Owner,

This is an urgent notification regarding ${machineLabel} (${brandModel} ${vars.machineType}).

Safety Issue: ${vars.safetyIssue || "A safety concern has been identified that requires immediate attention"}

Actions Taken:
${vars.actionsTaken || "  - Machine has been powered down and locked out\n  - Area has been secured"}

WHAT YOU NEED TO DO IMMEDIATELY:
${vars.ownerAction || "  - Do NOT attempt to operate the machine\n  - Keep the area clear until repair is completed\n  - Contact us to schedule emergency repair"}

${vars.diagnosticCode ? `Diagnostic Code: ${vars.diagnosticCode}\n` : ""}${vars.diagnosticDescription ? `Details: ${vars.diagnosticDescription}\n` : ""}
This machine must NOT be operated until the issue has been resolved by a qualified technician.

Best regards,
${vars.techName || "Service Tech"}
— Powered by WashBizHub`;

    default:
      return "";
  }
}

export function CustomerComms({
  open,
  onClose,
  machineNumber = "",
  manufacturer = "",
  model = "",
  machineType = "",
  diagnosticCode = "",
  diagnosticDescription = "",
  requiredParts = [],
  estimatedRepairTime = 0,
  techName = "",
  ownerEmail = "",
}: CustomerCommsProps) {
  const { toast } = useToast();
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId>("repair_complete");
  const [messageText, setMessageText] = useState("");
  const [emailInput, setEmailInput] = useState(ownerEmail);
  const [hasGenerated, setHasGenerated] = useState(false);

  const [followUpDate, setFollowUpDate] = useState("");
  const [partEta, setPartEta] = useState("");
  const [machineStatus, setMachineStatus] = useState("Out of service");
  const [machineAge, setMachineAge] = useState("");
  const [conditionSummary, setConditionSummary] = useState("");
  const [safetyIssue, setSafetyIssue] = useState("");
  const [actionsTaken, setActionsTaken] = useState("");
  const [ownerAction, setOwnerAction] = useState("");
  const [maintenanceTasks, setMaintenanceTasks] = useState("");
  const [schedulingOptions, setSchedulingOptions] = useState("");
  const [estimatedCost, setEstimatedCost] = useState("");

  const handleGenerate = useCallback(() => {
    const text = generateTemplate(selectedTemplate, {
      machineNumber,
      manufacturer,
      model,
      machineType,
      diagnosticCode,
      diagnosticDescription,
      requiredParts,
      estimatedRepairTime,
      techName,
      followUpDate,
      partEta,
      machineStatus,
      machineAge,
      conditionSummary,
      safetyIssue,
      actionsTaken,
      ownerAction,
      maintenanceTasks,
      schedulingOptions,
      estimatedCost,
    });
    setMessageText(text);
    setHasGenerated(true);
  }, [
    selectedTemplate, machineNumber, manufacturer, model, machineType,
    diagnosticCode, diagnosticDescription, requiredParts, estimatedRepairTime,
    techName, followUpDate, partEta, machineStatus, machineAge,
    conditionSummary, safetyIssue, actionsTaken, ownerAction,
    maintenanceTasks, schedulingOptions, estimatedCost,
  ]);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      toast({ title: "Copied", description: "Message copied to clipboard" });
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = messageText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      toast({ title: "Copied", description: "Message copied to clipboard" });
    }
  }, [messageText, toast]);

  const handleEmail = useCallback(() => {
    const lines = messageText.split("\n");
    const subjectLine = lines[0]?.startsWith("Subject:") ? lines[0].replace("Subject: ", "") : "Service Update";
    const body = lines.slice(1).join("\n").trim();
    const mailto = `mailto:${emailInput}?subject=${encodeURIComponent(subjectLine)}&body=${encodeURIComponent(body)}`;
    window.open(mailto, "_blank");
  }, [messageText, emailInput]);

  if (!open) return null;

  const currentTemplate = TEMPLATES.find((t) => t.id === selectedTemplate)!;
  const TemplateIcon = currentTemplate.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      data-testid="modal-customer-comms"
    >
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#09152B] text-white border-[#C8A661]/30">
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-white">
              <MessageSquare className="w-5 h-5 text-[#C8A661]" />
              Owner Communication
            </CardTitle>
            <CardDescription className="text-gray-400">
              Generate professional messages to send to the laundromat owner
            </CardDescription>
          </div>
          <Button
            size="icon"
            variant="ghost"
            onClick={onClose}
            className="text-gray-400"
            data-testid="button-close-comms"
           aria-label="Close">
            <X className="w-5 h-5" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label className="text-gray-300">Template</Label>
            <Select
              value={selectedTemplate}
              onValueChange={(v) => {
                setSelectedTemplate(v as TemplateId);
                setHasGenerated(false);
              }}
            >
              <SelectTrigger
                className="bg-[#0A1628] border-[#C8A661]/20 text-white"
                data-testid="select-comms-template"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TEMPLATES.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="outline" className={currentTemplate.badgeColor}>
                <TemplateIcon className="w-3 h-3 mr-1" />
                {currentTemplate.label}
              </Badge>
              <span className="text-xs text-gray-500">{currentTemplate.description}</span>
            </div>
          </div>

          {selectedTemplate === "repair_complete" && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs text-gray-400">Tech Name</Label>
                  <Input
                    value={techName}
                    disabled
                    className="bg-[#0A1628] border-[#C8A661]/20 text-white text-sm"
                    data-testid="input-comms-tech-name"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-gray-400">Follow-Up Date</Label>
                  <Input
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    placeholder="e.g., 30 days from today"
                    className="bg-[#0A1628] border-[#C8A661]/20 text-white text-sm"
                    data-testid="input-comms-followup"
                  />
                </div>
              </div>
            </div>
          )}

          {selectedTemplate === "parts_on_order" && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs text-gray-400">Part ETA</Label>
                  <Input
                    value={partEta}
                    onChange={(e) => setPartEta(e.target.value)}
                    placeholder="e.g., 3-5 business days"
                    className="bg-[#0A1628] border-[#C8A661]/20 text-white text-sm"
                    data-testid="input-comms-part-eta"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-gray-400">Machine Status</Label>
                  <Select value={machineStatus} onValueChange={setMachineStatus}>
                    <SelectTrigger
                      className="bg-[#0A1628] border-[#C8A661]/20 text-white text-sm"
                      data-testid="select-comms-machine-status"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Out of service">Out of service</SelectItem>
                      <SelectItem value="Operational with limitations">Operational with limitations</SelectItem>
                      <SelectItem value="Fully operational">Fully operational</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}

          {selectedTemplate === "replacement_recommended" && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs text-gray-400">Machine Age</Label>
                  <Input
                    value={machineAge}
                    onChange={(e) => setMachineAge(e.target.value)}
                    placeholder="e.g., 12 years"
                    className="bg-[#0A1628] border-[#C8A661]/20 text-white text-sm"
                    data-testid="input-comms-machine-age"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-gray-400">Condition Summary</Label>
                  <Input
                    value={conditionSummary}
                    onChange={(e) => setConditionSummary(e.target.value)}
                    placeholder="e.g., Multiple worn components"
                    className="bg-[#0A1628] border-[#C8A661]/20 text-white text-sm"
                    data-testid="input-comms-condition"
                  />
                </div>
              </div>
            </div>
          )}

          {selectedTemplate === "preventive_maintenance" && (
            <div className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs text-gray-400">Maintenance Tasks</Label>
                <Textarea
                  value={maintenanceTasks}
                  onChange={(e) => setMaintenanceTasks(e.target.value)}
                  placeholder="List upcoming tasks, one per line..."
                  rows={3}
                  className="bg-[#0A1628] border-[#C8A661]/20 text-white text-sm"
                  data-testid="input-comms-tasks"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs text-gray-400">Scheduling Options</Label>
                  <Input
                    value={schedulingOptions}
                    onChange={(e) => setSchedulingOptions(e.target.value)}
                    placeholder="e.g., Next Tuesday or Thursday"
                    className="bg-[#0A1628] border-[#C8A661]/20 text-white text-sm"
                    data-testid="input-comms-scheduling"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-gray-400">Estimated Cost</Label>
                  <Input
                    value={estimatedCost}
                    onChange={(e) => setEstimatedCost(e.target.value)}
                    placeholder="e.g., $150-250"
                    className="bg-[#0A1628] border-[#C8A661]/20 text-white text-sm"
                    data-testid="input-comms-cost"
                  />
                </div>
              </div>
            </div>
          )}

          {selectedTemplate === "emergency_shutdown" && (
            <div className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs text-gray-400">Safety Issue</Label>
                <Input
                  value={safetyIssue}
                  onChange={(e) => setSafetyIssue(e.target.value)}
                  placeholder="Describe the safety concern..."
                  className="bg-[#0A1628] border-[#C8A661]/20 text-white text-sm"
                  data-testid="input-comms-safety-issue"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-gray-400">Actions Taken</Label>
                <Textarea
                  value={actionsTaken}
                  onChange={(e) => setActionsTaken(e.target.value)}
                  placeholder="What steps have been taken..."
                  rows={2}
                  className="bg-[#0A1628] border-[#C8A661]/20 text-white text-sm"
                  data-testid="input-comms-actions-taken"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-gray-400">Owner Immediate Action Required</Label>
                <Textarea
                  value={ownerAction}
                  onChange={(e) => setOwnerAction(e.target.value)}
                  placeholder="What the owner needs to do..."
                  rows={2}
                  className="bg-[#0A1628] border-[#C8A661]/20 text-white text-sm"
                  data-testid="input-comms-owner-action"
                />
              </div>
            </div>
          )}

          <Button
            className="w-full bg-[#C8A661] text-[#09152B] font-semibold"
            onClick={handleGenerate}
            data-testid="button-generate-message"
          >
            <Wrench className="w-4 h-4 mr-2" />
            Generate Message
          </Button>

          {hasGenerated && (
            <div className="space-y-3">
              <Label className="text-gray-300">Message Preview</Label>
              <Textarea
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                rows={12}
                className="bg-[#0A1628] border-[#C8A661]/20 text-white text-sm font-mono"
                data-testid="textarea-comms-message"
              />

              <div className="space-y-3">
                <div className="space-y-1">
                  <Label className="text-xs text-gray-400">Owner Email (optional)</Label>
                  <Input
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="owner@example.com"
                    type="email"
                    className="bg-[#0A1628] border-[#C8A661]/20 text-white text-sm"
                    data-testid="input-comms-email"
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <Button
                    className="flex-1 bg-[#C8A661] text-[#09152B] font-semibold"
                    onClick={handleCopy}
                    data-testid="button-copy-message"
                  >
                    <Copy className="w-4 h-4 mr-2" />
                    Copy to Clipboard
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1 border-[#C8A661]/30 text-[#C8A661]"
                    onClick={handleEmail}
                    disabled={!emailInput}
                    data-testid="button-send-email"
                  >
                    <Mail className="w-4 h-4 mr-2" />
                    Send via Email
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
