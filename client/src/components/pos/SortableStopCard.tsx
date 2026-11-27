import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { GripVertical, Check, Phone } from "lucide-react";

export function SortableStopCard({ stop, idx }: { stop: any; idx: number }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: stop.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1, zIndex: isDragging ? 50 : undefined };
  const formatTime = (d: string | null) => {
    if (!d) return "—";
    return new Date(d).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  };
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
        stop.status === 'completed' ? 'bg-green-500/5 border-green-500/20' :
        stop.status === 'in_transit' ? 'bg-blue-500/5 border-blue-500/20' :
        'bg-background border-border/50 hover:border-[#C8A661]/30'
      }`}
      data-testid={`stop-card-${stop.id}`}
    >
      <div className="text-muted-foreground/50 cursor-grab active:cursor-grabbing" {...attributes} {...listeners}>
        <GripVertical className="w-4 h-4" />
      </div>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
        stop.status === 'completed' ? 'bg-green-500 text-white' :
        stop.status === 'in_transit' ? 'bg-blue-500 text-white animate-pulse' :
        'bg-muted text-muted-foreground'
      }`}>
        {stop.status === 'completed' ? <Check className="w-4 h-4" /> : idx + 1}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-medium text-foreground truncate">{stop.customerName}</p>
          <Badge className={(stop.stopType || stop.type) === 'pickup' ? 'bg-[#C8A661]/20 text-[#C8A661] text-xs' : 'bg-blue-500/20 text-blue-400 text-xs'}>
            {(stop.stopType || stop.type) === 'pickup' ? 'Pickup' : 'Delivery'}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground truncate">{stop.address}</p>
      </div>
      <div className="text-right">
        <p className="text-xs text-muted-foreground">ETA</p>
        <p className="text-sm font-semibold text-foreground">{formatTime(stop.scheduledArrival || stop.eta)}</p>
      </div>
      {stop.customerPhone && (
        <Button variant="ghost" size="icon" className="shrink-0" aria-label="Call customer">
          <Phone className="w-3 h-3" />
        </Button>
      )}
    </div>
  );
}