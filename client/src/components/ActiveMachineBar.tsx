import { Monitor, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useMachineContext } from "@/hooks/use-machine-context";

export function ActiveMachineBar() {
  const { activeMachine, clearActiveMachine } = useMachineContext();

  if (!activeMachine) return null;

  return (
    <div
      className="sticky top-0 z-50 flex items-center justify-between gap-3 px-4 py-2 border-l-4"
      style={{
        backgroundColor: "#0A1628",
        borderLeftColor: "#C8A661",
      }}
      data-testid="bar-active-machine"
    >
      <div className="flex items-center gap-3 min-w-0">
        <Monitor className="w-4 h-4 flex-shrink-0" style={{ color: "#C8A661" }} />
        <span className="text-sm font-medium text-white truncate" data-testid="text-active-machine">
          <span className="font-mono font-bold">#{activeMachine.machineNumber}</span>
          {" "}
          {activeMachine.manufacturer} {activeMachine.model}
        </span>
        <Badge
          className="text-xs bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30 no-default-active-elevate flex-shrink-0"
          data-testid="badge-active-machine"
        >
          Active
        </Badge>
      </div>
      <Button
        size="icon"
        variant="ghost"
        className="text-white/50 flex-shrink-0"
        onClick={clearActiveMachine}
        data-testid="button-clear-active-machine"
       aria-label="Close">
        <X className="w-4 h-4" />
      </Button>
    </div>
  );
}
