import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, MapPin, Users, Building2, Footprints, TrendingUp, BarChart3, DollarSign, Shield } from "lucide-react";

const STEPS = [
  { icon: MapPin, label: "Geocoding address", detail: "Resolving coordinates & validating location" },
  { icon: Users, label: "Pulling demographics", detail: "Population density, median income, renter %" },
  { icon: Building2, label: "Mapping competitors", detail: "Scanning laundromats within 3-mile radius" },
  { icon: Footprints, label: "Analyzing walkability", detail: "Walk Score, Transit Score, Bike Score" },
  { icon: DollarSign, label: "Evaluating economics", detail: "Income levels, household spending, growth trends" },
  { icon: TrendingUp, label: "Calculating traffic", detail: "Foot traffic patterns & vehicle counts" },
  { icon: BarChart3, label: "Scoring 17 factors", detail: "Running CLEANBI weighted algorithm" },
  { icon: Shield, label: "Generating report", detail: "Compiling intelligence report" },
];

export function AnalysisLoadingSequence() {
  const [activeStep, setActiveStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    
    STEPS.forEach((_, i) => {
      timers.push(setTimeout(() => {
        setActiveStep(i);
        if (i > 0) {
          setCompletedSteps(prev => [...prev, i - 1]);
        }
      }, i * 600 + 200));
    });

    timers.push(setTimeout(() => {
      setCompletedSteps(prev => [...prev, STEPS.length - 1]);
    }, STEPS.length * 600 + 400));

    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div className="py-8" data-testid="status-analyzing">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md mx-auto"
      >
        <div className="text-center mb-8">
          <div className="relative inline-flex items-center justify-center mb-4">
            <motion.div
              className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #09152B 0%, #162544 100%)", border: "1px solid rgba(200,166,97,0.3)" }}
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            >
              <BarChart3 className="h-7 w-7 text-[#C8A661]" />
            </motion.div>
            <motion.div
              className="absolute inset-0 rounded-2xl"
              style={{ border: "2px solid rgba(200,166,97,0.2)" }}
              animate={{ scale: [1, 1.3, 1], opacity: [0.5, 0, 0.5] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            />
          </div>
          <h3 className="text-lg font-bold text-foreground mb-1">Analyzing Location</h3>
          <p className="text-sm text-muted-foreground">Running 17-factor CLEANBI intelligence scan</p>
        </div>

        <div className="space-y-1">
          {STEPS.map((step, i) => {
            const isCompleted = completedSteps.includes(i);
            const isActive = activeStep === i && !isCompleted;
            const isPending = i > activeStep;

            return (
              <motion.div
                key={step.label}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 }}
                className="flex items-center gap-3 py-2 px-3 rounded-lg"
                style={{
                  backgroundColor: isActive ? "rgba(200,166,97,0.06)" : "transparent",
                }}
              >
                <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0" style={{
                  backgroundColor: isCompleted ? "rgba(34,197,94,0.12)" : isActive ? "rgba(200,166,97,0.15)" : "transparent",
                }}>
                  <AnimatePresence mode="wait">
                    {isCompleted ? (
                      <motion.div
                        key="check"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      >
                        <Check className="h-3.5 w-3.5 text-green-500" />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="icon"
                        animate={isActive ? { opacity: [0.5, 1, 0.5] } : {}}
                        transition={{ duration: 1.2, repeat: Infinity }}
                      >
                        <step.icon className="h-3.5 w-3.5" style={{
                          color: isActive ? "#C8A661" : isPending ? "hsl(var(--muted-foreground))" : "#C8A661",
                          opacity: isPending ? 0.3 : 1,
                        }} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium" style={{
                    color: isCompleted ? "hsl(var(--foreground))" : isActive ? "hsl(var(--foreground))" : "hsl(var(--muted-foreground))",
                    opacity: isPending ? 0.4 : 1,
                  }}>
                    {step.label}
                  </p>
                  {isActive && (
                    <motion.p
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="text-xs text-muted-foreground"
                    >
                      {step.detail}
                    </motion.p>
                  )}
                </div>

                {isActive && (
                  <motion.div
                    className="w-4 h-4 rounded-full border-2 border-t-transparent shrink-0"
                    style={{ borderColor: "#C8A661", borderTopColor: "transparent" }}
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  />
                )}
              </motion.div>
            );
          })}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-6"
        >
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ background: "linear-gradient(90deg, #C8A661, #22C55E)" }}
              initial={{ width: "0%" }}
              animate={{ width: `${Math.min(100, ((completedSteps.length) / STEPS.length) * 100 + 5)}%` }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            />
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
