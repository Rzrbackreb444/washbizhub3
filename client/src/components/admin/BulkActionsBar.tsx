import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, 
  DropdownMenuSeparator, DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { 
  CheckSquare, Trash2, Archive, CheckCircle2, XCircle, 
  MoreHorizontal, ChevronDown, AlertTriangle, X
} from "lucide-react";

export interface BulkItem {
  id: string | number;
  name?: string;
  status?: string;
  [key: string]: any;
}

interface BulkAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  variant?: "default" | "destructive";
  confirmMessage?: string;
}

interface BulkActionsBarProps {
  items: BulkItem[];
  selectedIds: Set<string | number>;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onToggleSelect: (id: string | number) => void;
  onBulkAction: (action: string, ids: (string | number)[]) => Promise<void>;
  customActions?: BulkAction[];
  itemType?: string;
}

const DEFAULT_ACTIONS: BulkAction[] = [
  { id: "approve", label: "Approve Selected", icon: <CheckCircle2 className="w-4 h-4" />, confirmMessage: "Are you sure you want to approve these items?" },
  { id: "reject", label: "Reject Selected", icon: <XCircle className="w-4 h-4" />, confirmMessage: "Are you sure you want to reject these items?" },
  { id: "archive", label: "Archive Selected", icon: <Archive className="w-4 h-4" />, confirmMessage: "Are you sure you want to archive these items?" },
  { id: "delete", label: "Delete Selected", icon: <Trash2 className="w-4 h-4" />, variant: "destructive", confirmMessage: "Are you sure you want to delete these items? This action cannot be undone." },
];

export function BulkActionsBar({
  items,
  selectedIds,
  onSelectAll,
  onClearSelection,
  onToggleSelect,
  onBulkAction,
  customActions,
  itemType = "items"
}: BulkActionsBarProps) {
  const { toast } = useToast();
  const [confirmAction, setConfirmAction] = useState<BulkAction | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const actions = customActions || DEFAULT_ACTIONS;
  const selectedCount = selectedIds.size;
  const allSelected = items.length > 0 && selectedIds.size === items.length;
  const someSelected = selectedIds.size > 0 && selectedIds.size < items.length;

  const handleAction = async (action: BulkAction) => {
    if (action.confirmMessage) {
      setConfirmAction(action);
    } else {
      await executeAction(action);
    }
  };

  const executeAction = async (action: BulkAction) => {
    setIsProcessing(true);
    try {
      await onBulkAction(action.id, Array.from(selectedIds));
      toast({
        title: "Action Complete",
        description: `Successfully performed "${action.label}" on ${selectedCount} ${itemType}`,
      });
      onClearSelection();
    } catch (error) {
      toast({
        title: "Action Failed",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
      setConfirmAction(null);
    }
  };

  if (selectedCount === 0) {
    return null;
  }

  return (
    <>
      <div className="sticky top-0 z-10 bg-[#0A1628] text-white rounded-lg p-3 shadow-lg flex items-center justify-between gap-4 mb-4 animate-in slide-in-from-top-2">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Checkbox
              checked={allSelected}
              onCheckedChange={() => allSelected ? onClearSelection() : onSelectAll()}
              className="border-white/50 data-[state=checked]:bg-[#C8A661] data-[state=checked]:border-[#C8A661]"
              data-testid="checkbox-select-all"
            />
            <Badge variant="outline" className="border-white/30 text-white">
              {selectedCount} selected
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearSelection}
            className="text-white/70 hover:text-white hover:bg-white/10"
            data-testid="button-clear-selection"
          >
            <X className="w-4 h-4 mr-1" />
            Clear
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {actions.slice(0, 2).map(action => (
            <Button
              key={action.id}
              variant={action.variant === "destructive" ? "destructive" : "secondary"}
              size="sm"
              onClick={() => handleAction(action)}
              disabled={isProcessing}
              className={action.variant !== "destructive" ? "bg-white/10 hover:bg-white/20 text-white border-0" : ""}
              data-testid={`button-bulk-${action.id}`}
            >
              {action.icon}
              <span className="ml-2 hidden sm:inline">{action.label.replace(" Selected", "")}</span>
            </Button>
          ))}

          {actions.length > 2 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isProcessing}
                  className="bg-white/10 hover:bg-white/20 text-white border-0"
                  data-testid="button-bulk-more"
                 aria-label="More options">
                  <MoreHorizontal className="w-4 h-4" />
                  <ChevronDown className="w-3 h-3 ml-1" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {actions.slice(2).map((action, index) => (
                  <DropdownMenuItem
                    key={action.id}
                    onClick={() => handleAction(action)}
                    className={action.variant === "destructive" ? "text-red-600 focus:text-red-600" : ""}
                    data-testid={`dropdown-bulk-${action.id}`}
                  >
                    {action.icon}
                    <span className="ml-2">{action.label}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      <Dialog open={!!confirmAction} onOpenChange={() => setConfirmAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {confirmAction?.variant === "destructive" && (
                <AlertTriangle className="w-5 h-5 text-red-500" />
              )}
              Confirm Action
            </DialogTitle>
            <DialogDescription>
              {confirmAction?.confirmMessage}
              <div className="mt-2 text-foreground">
                This will affect <strong>{selectedCount} {itemType}</strong>.
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setConfirmAction(null)}
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button
              variant={confirmAction?.variant === "destructive" ? "destructive" : "default"}
              onClick={() => confirmAction && executeAction(confirmAction)}
              disabled={isProcessing}
              className={confirmAction?.variant !== "destructive" ? "bg-[#C8A661] hover:bg-[#B8964D]" : ""}
            >
              {isProcessing ? "Processing..." : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function useBulkSelection<T extends { id: string | number }>(items: T[]) {
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set());

  const onSelectAll = () => {
    setSelectedIds(new Set(items.map(item => item.id)));
  };

  const onClearSelection = () => {
    setSelectedIds(new Set());
  };

  const onToggleSelect = (id: string | number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const isSelected = (id: string | number) => selectedIds.has(id);

  return {
    selectedIds,
    onSelectAll,
    onClearSelection,
    onToggleSelect,
    isSelected,
    selectedCount: selectedIds.size,
  };
}
