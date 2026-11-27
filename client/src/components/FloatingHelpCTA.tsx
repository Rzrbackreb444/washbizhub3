import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { HelpCircle, X } from "lucide-react";

interface FloatingHelpCTAProps {
  className?: string;
}

export function FloatingHelpCTA({ className = "" }: FloatingHelpCTAProps) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div 
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 ${className}`}
      style={{ visibility: 'visible' }}
    >
      <Link href="/qualifier">
        <Button 
          className="bg-[#c8a661] hover:bg-[#b8965a] text-[#0a1628] font-semibold shadow-lg gap-2 px-5 py-5"
          data-testid="floating-cta-help"
        >
          <HelpCircle className="w-5 h-5" />
          Need Help?
        </Button>
      </Link>
      <button
        onClick={() => setDismissed(true)}
        className="p-1.5 rounded-full bg-gray-800/80 hover:bg-gray-700 text-gray-400 hover:text-white transition-colors"
        aria-label="Dismiss"
        data-testid="floating-cta-dismiss"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export default FloatingHelpCTA;
