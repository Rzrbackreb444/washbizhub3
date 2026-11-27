import { motion } from "framer-motion";
import { Users, MapPin, Zap, TrendingUp, BarChart3 } from "lucide-react";

const CLEAN_STEPS = [
  { letter: "C", word: "Community", icon: Users, description: "Demographics & Density" },
  { letter: "L", word: "Lease", icon: MapPin, description: "Rent Ratio & Terms" },
  { letter: "E", word: "Equipment", icon: Zap, description: "Mix & Efficiency" },
  { letter: "A", word: "Accessibility", icon: TrendingUp, description: "Traffic & Visibility" },
  { letter: "N", word: "Numbers", icon: BarChart3, description: "Financials & ROI" },
];

interface CLEANMethodologyStripProps {
  activeStep?: number;
  variant?: "compact" | "full";
}

export function CLEANMethodologyStrip({ activeStep, variant = "compact" }: CLEANMethodologyStripProps) {
  if (variant === "compact") {
    return (
      <div className="flex items-center justify-center gap-1 py-2">
        {CLEAN_STEPS.map((step, i) => (
          <motion.div
            key={step.letter}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.08 }}
            className="flex items-center gap-0.5"
          >
            <div
              className={`w-6 h-6 rounded flex items-center justify-center text-xs font-black ${
                activeStep === i
                  ? "bg-[#C8A661] text-[#0A1628]"
                  : "bg-white/[0.06] text-[#C8A661]/70"
              }`}
            >
              {step.letter}
            </div>
            {i < CLEAN_STEPS.length - 1 && (
              <div className="w-2 h-px bg-white/10" />
            )}
          </motion.div>
        ))}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="rounded-lg overflow-hidden"
      style={{ background: "linear-gradient(135deg, #09152B 0%, #0d1e38 100%)" }}
    >
      <div className="px-4 pt-3 pb-1">
        <p className="text-xs font-bold tracking-[0.2em] uppercase text-[#C8A661]/60">
          The C.L.E.A.N. Methodology
        </p>
      </div>
      <div className="grid grid-cols-5 gap-0">
        {CLEAN_STEPS.map((step, i) => (
          <motion.div
            key={step.letter}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.06 }}
            className={`p-3 text-center border-r border-white/[0.04] last:border-r-0 ${
              activeStep === i ? "bg-[#C8A661]/10" : ""
            }`}
          >
            <div
              className={`w-8 h-8 rounded-lg mx-auto mb-1.5 flex items-center justify-center ${
                activeStep === i
                  ? "bg-[#C8A661] text-[#0A1628]"
                  : "bg-white/[0.06] text-[#C8A661]/60"
              }`}
            >
              <step.icon className="h-3.5 w-3.5" />
            </div>
            <p className={`text-xs font-black ${
              activeStep === i ? "text-[#C8A661]" : "text-white/60"
            }`}>
              {step.letter}
            </p>
            <p className="text-[9px] text-white/30 mt-0.5">{step.word}</p>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

const SOAP_STEPS = [
  { letter: "S", word: "Systems", description: "Daily machine & store audits" },
  { letter: "O", word: "Observe", description: "Customer flow analysis" },
  { letter: "A", word: "Adjust", description: "Dynamic pricing & ops" },
  { letter: "P", word: "Promote", description: "Authentic marketing" },
];

const DRY_STEPS = [
  { letter: "D", word: "Due Diligence", description: "Verify everything" },
  { letter: "R", word: "Risk Mgmt", description: "Compliance & insurance" },
  { letter: "Y", word: "Your Eyes Open", description: "Avoid turnkey traps" },
];

const WASH_STEPS = [
  { letter: "W", word: "Work", description: "Hands-on management" },
  { letter: "A", word: "Automate", description: "Systems & technology" },
  { letter: "S", word: "Staff", description: "Hire, train, retain" },
  { letter: "H", word: "Hustle", description: "Marketing & growth" },
];

interface DoctrineStripProps {
  doctrine: "SOAP" | "DRY" | "WASH";
  activeStep?: number;
}

export function DoctrineStrip({ doctrine, activeStep }: DoctrineStripProps) {
  const steps = doctrine === "SOAP" ? SOAP_STEPS : doctrine === "DRY" ? DRY_STEPS : WASH_STEPS;
  const colors = {
    SOAP: { bg: "#3B82F6", text: "#93C5FD" },
    DRY: { bg: "#C8A661", text: "#E0C98A" },
    WASH: { bg: "#22C55E", text: "#86EFAC" },
  };
  const c = colors[doctrine];

  return (
    <div className="flex items-center gap-1 py-1">
      <span className="text-[9px] font-bold tracking-wider text-white/30 mr-1">{doctrine}</span>
      {steps.map((step, i) => (
        <div
          key={step.letter}
          className={`w-5 h-5 rounded flex items-center justify-center text-xs font-black ${
            activeStep === i
              ? `text-[#0A1628]`
              : "bg-white/[0.06] text-white/30"
          }`}
          style={activeStep === i ? { backgroundColor: c.bg } : undefined}
          title={`${step.word}: ${step.description}`}
        >
          {step.letter}
        </div>
      ))}
    </div>
  );
}
