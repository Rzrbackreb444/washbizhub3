import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, ChevronDown, ChevronUp, ShieldAlert } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  getApplicableProtocols,
  hasHighRiskWork,
  type SafetyProtocol,
} from "@/lib/safety-protocols";

interface SafetyAlertProps {
  machineType?: string;
  repairDescription?: string;
  errorCode?: string;
  onSafetyAcknowledged?: (acknowledged: boolean) => void;
  compact?: boolean;
}

export function SafetyAlert({
  machineType,
  repairDescription,
  errorCode,
  onSafetyAcknowledged,
  compact = false,
}: SafetyAlertProps) {
  const [acknowledged, setAcknowledged] = useState(false);
  const [expandedProtocols, setExpandedProtocols] = useState<Set<string>>(new Set());
  const [checkedSteps, setCheckedSteps] = useState<Set<string>>(new Set());

  const fullDescription = [repairDescription, errorCode].filter(Boolean).join(" ");
  const showAlert = hasHighRiskWork(fullDescription, machineType);
  const protocols = getApplicableProtocols(machineType, repairDescription, errorCode);

  useEffect(() => {
    onSafetyAcknowledged?.(acknowledged);
  }, [acknowledged, onSafetyAcknowledged]);

  if (!showAlert || protocols.length === 0) return null;

  const criticalSteps = protocols.flatMap((p) =>
    p.steps.filter((s) => s.critical).map((s) => s.id)
  );
  const allCriticalChecked =
    criticalSteps.length > 0 &&
    criticalSteps.every((id) => checkedSteps.has(id));

  const toggleProtocol = (id: string) => {
    setExpandedProtocols((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleStep = (stepId: string) => {
    setCheckedSteps((prev) => {
      const next = new Set(prev);
      if (next.has(stepId)) next.delete(stepId);
      else next.add(stepId);
      return next;
    });
  };

  const handleAcknowledge = () => {
    setAcknowledged(!acknowledged);
  };

  const getCategoryBadge = (protocol: SafetyProtocol) => {
    switch (protocol.category) {
      case "gas":
        return (
          <Badge variant="destructive" className="text-xs" data-testid={`badge-safety-category-${protocol.id}`}>
            GAS HAZARD
          </Badge>
        );
      case "electrical":
        return (
          <Badge className="bg-yellow-500 text-black text-xs" data-testid={`badge-safety-category-${protocol.id}`}>
            ELECTRICAL
          </Badge>
        );
      case "plumbing":
        return (
          <Badge className="bg-blue-500 text-white text-xs" data-testid={`badge-safety-category-${protocol.id}`}>
            PLUMBING
          </Badge>
        );
      case "ppe":
        return (
          <Badge variant="outline" className="text-xs border-[#C8A661] text-[#C8A661]" data-testid={`badge-safety-category-${protocol.id}`}>
            PPE
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-xs" data-testid={`badge-safety-category-${protocol.id}`}>
            SAFETY
          </Badge>
        );
    }
  };

  if (compact) {
    return (
      <div
        className="border-2 border-red-500/60 rounded-md p-3 bg-red-500/5"
        data-testid="safety-alert-compact"
      >
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-red-500 flex-shrink-0" />
          <span className="text-sm font-semibold text-red-600 dark:text-red-400">
            Safety protocols required for this repair
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <label
              className="flex items-center gap-2 cursor-pointer select-none"
              data-testid="label-safety-acknowledge-compact"
            >
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={handleAcknowledge}
                className="w-4 h-4 accent-[#22C55E]"
                data-testid="checkbox-safety-acknowledge-compact"
              />
              <span className="text-xs font-medium">Acknowledged</span>
            </label>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Card
      className="border-2 border-red-500/60 bg-[#09152B] overflow-visible"
      data-testid="safety-alert"
    >
      <CardContent className="p-4 space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-md bg-red-500/20 flex-shrink-0">
            <AlertTriangle className="w-6 h-6 text-red-500" />
          </div>
          <div className="flex-1">
            <h3
              className="font-bold text-red-500 text-lg flex items-center gap-2 flex-wrap"
              data-testid="text-safety-alert-title"
            >
              Safety Alert — Review Before Proceeding
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              This repair involves hazardous work. Complete all safety steps
              before beginning any repair procedures.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {protocols.map((protocol) => (
            <Collapsible
              key={protocol.id}
              open={expandedProtocols.has(protocol.id)}
              onOpenChange={() => toggleProtocol(protocol.id)}
              data-testid={`section-safety-protocol-${protocol.id}`}
            >
              <CollapsibleTrigger className="w-full" data-testid={`button-toggle-protocol-${protocol.id}`}>
                <div className="flex items-center justify-between gap-2 p-3 rounded-md bg-muted/30 hover-elevate">
                  <div className="flex items-center gap-2 flex-wrap">
                    {getCategoryBadge(protocol)}
                    <span className="font-semibold text-sm text-left">
                      {protocol.title}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      ({protocol.steps.length} steps)
                    </span>
                  </div>
                  {expandedProtocols.has(protocol.id) ? (
                    <ChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  )}
                </div>
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-2 space-y-1 pl-2">
                {protocol.steps.map((step) => (
                  <label
                    key={step.id}
                    className="flex items-start gap-3 p-2 rounded-md cursor-pointer select-none hover-elevate"
                    data-testid={`label-safety-step-${step.id}`}
                  >
                    <input
                      type="checkbox"
                      checked={checkedSteps.has(step.id)}
                      onChange={() => toggleStep(step.id)}
                      className="w-5 h-5 mt-0.5 accent-[#22C55E] flex-shrink-0"
                      data-testid={`checkbox-safety-step-${step.id}`}
                    />
                    <span
                      className={`text-sm ${
                        step.critical
                          ? "font-medium text-red-400"
                          : "text-muted-foreground"
                      } ${checkedSteps.has(step.id) ? "line-through opacity-60" : ""}`}
                    >
                      {step.critical && (
                        <Badge
                          variant="outline"
                          className="text-xs mr-1.5 border-red-500/50 text-red-400 align-middle"
                        >
                          CRITICAL
                        </Badge>
                      )}
                      {step.text}
                    </span>
                  </label>
                ))}
              </CollapsibleContent>
            </Collapsible>
          ))}
        </div>

        <div className="border-t border-red-500/20 pt-4">
          <label
            className="flex items-center gap-3 cursor-pointer select-none p-3 rounded-md bg-muted/20"
            data-testid="label-safety-acknowledge"
          >
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={handleAcknowledge}
              className="w-6 h-6 accent-[#22C55E] flex-shrink-0"
              data-testid="checkbox-safety-acknowledge"
            />
            <div>
              <span className="font-semibold text-sm">
                I have completed all safety steps
              </span>
              <p className="text-xs text-muted-foreground mt-0.5">
                {allCriticalChecked
                  ? "All critical steps verified. You may proceed with the repair."
                  : "Check off all critical steps above, then acknowledge to enable repair actions."}
              </p>
            </div>
          </label>
          {!acknowledged && (
            <p
              className="text-xs text-red-400 mt-2 flex items-center gap-1"
              data-testid="text-safety-warning"
            >
              <ShieldAlert className="w-3 h-3" />
              Action buttons are disabled until safety steps are acknowledged
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
