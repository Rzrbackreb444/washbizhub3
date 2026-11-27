import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { Camera, Mic, Wrench, Search, X, Tag } from "lucide-react";

// Match the homepage SmartHelpWidget pill — Navy gradient w/ teal accent.
const N = "#0A1628";
const G = "#2BB5B2";
const GOLD = "#C8A661";

interface ServiceGuyFABProps {
  onPhotoDiagnosis?: () => void;
  onVoiceDiagnosis?: () => void;
  onNewTicket?: () => void;
  onQuickLookup?: () => void;
}

const FAB_ACTIONS = [
  { id: "photo", label: "Photo Diagnosis", icon: Camera },
  { id: "voice", label: "Voice Diagnosis", icon: Mic },
  { id: "ticket", label: "New Ticket", icon: Wrench },
  { id: "lookup", label: "Quick Lookup", icon: Search },
  { id: "pricing", label: "View Plans & Pricing", icon: Tag },
] as const;

export function ServiceGuyFAB({
  onPhotoDiagnosis,
  onVoiceDiagnosis,
  onNewTicket,
  onQuickLookup,
}: ServiceGuyFABProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [, setLocation] = useLocation();
  const [location] = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isValidPage = location === "/service-guy-ai" || location === "/tech-dashboard";
  if (!isValidPage) return null;

  const handleAction = (actionId: string) => {
    setIsOpen(false);
    switch (actionId) {
      case "photo":
        if (onPhotoDiagnosis) {
          onPhotoDiagnosis();
        } else {
          fileInputRef.current?.click();
        }
        break;
      case "voice":
        onVoiceDiagnosis?.();
        break;
      case "ticket":
        onNewTicket?.();
        break;
      case "lookup":
        onQuickLookup?.();
        break;
      case "pricing":
        setLocation("/service-guy-pricing");
        break;
    }
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        data-testid="fab-photo-input"
      />

      {isOpen && (
        <div
          className="fixed inset-0 z-[998] bg-black/40 transition-opacity"
          onClick={() => setIsOpen(false)}
          data-testid="fab-backdrop"
        />
      )}

      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[999] flex flex-col-reverse items-end gap-3">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 pl-3.5 pr-4 py-2.5 rounded-full shadow-xl transition-transform hover:scale-105 active:scale-95"
          style={{
            background: `linear-gradient(135deg, ${N} 0%, #0f1f38 100%)`,
            border: `1.5px solid ${G}40`,
            boxShadow: `0 6px 30px rgba(0,0,0,0.5), 0 0 0 1px ${G}10`,
            minHeight: 44,
          }}
          aria-label={isOpen ? "Close Service Guy menu" : "Open Service Guy quick actions"}
          aria-expanded={isOpen}
          data-testid="fab-main-button"
        >
          {isOpen ? (
            <>
              <X className="w-4 h-4" style={{ color: G }} />
              <span className="text-[13px] font-bold text-white/90">Close</span>
            </>
          ) : (
            <>
              <Wrench className="w-4 h-4" style={{ color: G }} />
              <span className="text-[13px] font-bold text-white/90">Service Guy</span>
            </>
          )}
        </button>

        {FAB_ACTIONS.map((action, index) => {
          const Icon = action.icon;
          const isPricing = action.id === "pricing";
          return (
            <button
              key={action.id}
              type="button"
              onClick={() => handleAction(action.id)}
              className="flex items-center gap-2 bg-transparent border-0 p-0 cursor-pointer"
              style={{
                opacity: isOpen ? 1 : 0,
                transform: isOpen ? "translateY(0)" : "translateY(16px)",
                transition: `opacity 200ms ${index * 50}ms, transform 200ms ${index * 50}ms`,
                pointerEvents: isOpen ? "auto" : "none",
              }}
              data-testid={`fab-action-${action.id}`}
              aria-label={action.label}
            >
              <span
                className="text-xs font-medium text-white whitespace-nowrap px-2 py-1 rounded"
                style={{
                  backgroundColor: isPricing ? "rgba(200, 166, 97, 0.95)" : "rgba(10, 22, 40, 0.85)",
                  color: isPricing ? "#09152B" : undefined,
                  fontWeight: isPricing ? 700 : undefined,
                }}
              >
                {action.label}
              </span>
              <span
                className="flex items-center justify-center rounded-full shadow-md"
                style={{
                  width: 40,
                  height: 40,
                  minWidth: 40,
                  minHeight: 40,
                  backgroundColor: isPricing ? "#C8A661" : "#09152B",
                }}
              >
                <Icon className={`w-4 h-4 ${isPricing ? "text-[#09152B]" : "text-white"}`} />
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
