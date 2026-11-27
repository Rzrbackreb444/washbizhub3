import { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import {
  DollarSign,
  Wrench,
  Copy,
  Printer,
  X,
  ChevronDown,
  ChevronUp,
  Clock,
} from "lucide-react";

interface PartPricing {
  id: string;
  name: string;
  lowPrice: number;
  highPrice: number;
  category: string;
}

const PARTS_CATALOG: PartPricing[] = [
  { id: "belt", name: "Belt", lowPrice: 15, highPrice: 45, category: "drive" },
  { id: "bearing", name: "Bearing", lowPrice: 25, highPrice: 80, category: "drive" },
  { id: "pump", name: "Pump", lowPrice: 40, highPrice: 120, category: "plumbing" },
  { id: "motor", name: "Motor", lowPrice: 80, highPrice: 250, category: "electrical" },
  { id: "control_board", name: "Control Board", lowPrice: 150, highPrice: 400, category: "electrical" },
  { id: "valve", name: "Valve", lowPrice: 20, highPrice: 60, category: "plumbing" },
  { id: "door_latch", name: "Door Latch", lowPrice: 15, highPrice: 40, category: "mechanical" },
  { id: "heating_element", name: "Heating Element", lowPrice: 30, highPrice: 90, category: "electrical" },
  { id: "thermostat", name: "Thermostat", lowPrice: 15, highPrice: 45, category: "electrical" },
  { id: "shock_absorber", name: "Shock Absorber", lowPrice: 20, highPrice: 50, category: "mechanical" },
  { id: "drum_spider", name: "Drum Spider", lowPrice: 40, highPrice: 100, category: "mechanical" },
  { id: "coin_mechanism", name: "Coin Mechanism", lowPrice: 30, highPrice: 80, category: "payment" },
];

const REPAIR_TYPES = [
  { id: "belt_replacement", name: "Belt Replacement", defaultParts: ["belt"], difficulty: 2, laborHours: 1 },
  { id: "bearing_replacement", name: "Bearing Replacement", defaultParts: ["bearing"], difficulty: 4, laborHours: 2.5 },
  { id: "pump_replacement", name: "Pump Replacement", defaultParts: ["pump"], difficulty: 3, laborHours: 1.5 },
  { id: "motor_replacement", name: "Motor Replacement", defaultParts: ["motor"], difficulty: 4, laborHours: 3 },
  { id: "control_board_replacement", name: "Control Board Replacement", defaultParts: ["control_board"], difficulty: 3, laborHours: 1.5 },
  { id: "valve_replacement", name: "Valve Replacement", defaultParts: ["valve"], difficulty: 2, laborHours: 1 },
  { id: "door_latch_repair", name: "Door Latch Repair", defaultParts: ["door_latch"], difficulty: 1, laborHours: 0.5 },
  { id: "heating_element_replacement", name: "Heating Element Replacement", defaultParts: ["heating_element"], difficulty: 3, laborHours: 1.5 },
  { id: "thermostat_replacement", name: "Thermostat Replacement", defaultParts: ["thermostat"], difficulty: 2, laborHours: 1 },
  { id: "shock_absorber_replacement", name: "Shock Absorber Replacement", defaultParts: ["shock_absorber"], difficulty: 3, laborHours: 2 },
  { id: "drum_spider_replacement", name: "Drum Spider Replacement", defaultParts: ["drum_spider"], difficulty: 5, laborHours: 3.5 },
  { id: "coin_mechanism_repair", name: "Coin Mechanism Repair", defaultParts: ["coin_mechanism"], difficulty: 2, laborHours: 1 },
  { id: "custom", name: "Custom Repair", defaultParts: [], difficulty: 3, laborHours: 1 },
];

const LABOR_RATE_LOW = 75;
const LABOR_RATE_HIGH = 125;

interface RepairCostEstimatorProps {
  onClose?: () => void;
  initialRepairType?: string;
  initialParts?: string[];
  diagnosticCode?: string;
  manufacturer?: string;
}

export function RepairCostEstimator({
  onClose,
  initialRepairType,
  initialParts,
  diagnosticCode,
  manufacturer,
}: RepairCostEstimatorProps) {
  const { toast } = useToast();
  const [selectedRepairType, setSelectedRepairType] = useState(initialRepairType || "");
  const [selectedParts, setSelectedParts] = useState<string[]>(initialParts || []);
  const [laborHours, setLaborHours] = useState(1);
  const [difficulty, setDifficulty] = useState(3);
  const [laborRate, setLaborRate] = useState(100);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [showPrintView, setShowPrintView] = useState(false);

  const handleRepairTypeChange = useCallback((repairTypeId: string) => {
    setSelectedRepairType(repairTypeId);
    const repairType = REPAIR_TYPES.find(r => r.id === repairTypeId);
    if (repairType) {
      setSelectedParts(repairType.defaultParts);
      setLaborHours(repairType.laborHours);
      setDifficulty(repairType.difficulty);
    }
  }, []);

  const togglePart = useCallback((partId: string) => {
    setSelectedParts(prev =>
      prev.includes(partId)
        ? prev.filter(p => p !== partId)
        : [...prev, partId]
    );
  }, []);

  const getSelectedPartsPricing = () => {
    return selectedParts.map(partId => {
      const part = PARTS_CATALOG.find(p => p.id === partId);
      return part || null;
    }).filter(Boolean) as PartPricing[];
  };

  const calculateEstimate = () => {
    const parts = getSelectedPartsPricing();
    const partsLow = parts.reduce((sum, p) => sum + p.lowPrice, 0);
    const partsHigh = parts.reduce((sum, p) => sum + p.highPrice, 0);
    const laborLow = laborHours * LABOR_RATE_LOW;
    const laborHigh = laborHours * LABOR_RATE_HIGH;
    const totalLow = partsLow + laborLow;
    const totalHigh = partsHigh + laborHigh;

    return {
      parts,
      partsLow,
      partsHigh,
      laborLow,
      laborHigh,
      laborHours,
      totalLow,
      totalHigh,
      difficulty,
    };
  };

  const estimate = calculateEstimate();

  const formatCurrency = (amount: number) => `$${amount.toFixed(0)}`;

  const generateTextSummary = () => {
    const repairType = REPAIR_TYPES.find(r => r.id === selectedRepairType);
    const lines = [
      "=== REPAIR COST ESTIMATE ===",
      `Date: ${new Date().toLocaleDateString()}`,
      diagnosticCode ? `Diagnostic Code: ${diagnosticCode}` : "",
      manufacturer ? `Manufacturer: ${manufacturer}` : "",
      repairType ? `Repair Type: ${repairType.name}` : "Repair Type: Custom",
      `Difficulty: ${difficulty}/5`,
      "",
      "--- Parts Breakdown ---",
      ...estimate.parts.map(p => `  ${p.name}: ${formatCurrency(p.lowPrice)} - ${formatCurrency(p.highPrice)}`),
      `  Subtotal: ${formatCurrency(estimate.partsLow)} - ${formatCurrency(estimate.partsHigh)}`,
      "",
      "--- Labor ---",
      `  Hours: ${laborHours}`,
      `  Rate: ${formatCurrency(LABOR_RATE_LOW)} - ${formatCurrency(LABOR_RATE_HIGH)}/hr`,
      `  Subtotal: ${formatCurrency(estimate.laborLow)} - ${formatCurrency(estimate.laborHigh)}`,
      "",
      "--- Total Estimate ---",
      `  ${formatCurrency(estimate.totalLow)} - ${formatCurrency(estimate.totalHigh)}`,
      "",
      "Provided by WashBizHub Service Guy AI",
    ].filter(Boolean);

    return lines.join("\n");
  };

  const handleCopyEstimate = async () => {
    try {
      await navigator.clipboard.writeText(generateTextSummary());
      toast({ title: "Copied", description: "Cost estimate copied to clipboard" });
    } catch {
      toast({ title: "Error", description: "Failed to copy to clipboard", variant: "destructive" });
    }
  };

  const handleGenerateQuote = () => {
    setShowPrintView(true);
    setTimeout(() => {
      window.print();
      setShowPrintView(false);
    }, 300);
  };

  const renderWrenches = (level: number) => {
    return (
      <div className="flex items-center gap-0.5" data-testid="display-difficulty-rating">
        {[1, 2, 3, 4, 5].map(i => (
          <Wrench
            key={i}
            className={`w-4 h-4 ${i <= level ? "text-[#C8A661]" : "text-muted-foreground/30"}`}
          />
        ))}
      </div>
    );
  };

  return (
    <Card className="border-[#C8A661]/30" data-testid="card-repair-cost-estimator">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-[#C8A661]" />
            Repair Cost Estimator
          </CardTitle>
          {onClose && (
            <Button size="icon" variant="ghost" onClick={onClose} aria-label="Close estimator" data-testid="button-close-estimator">
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
        <CardDescription>
          Get instant cost estimates with parts breakdown
          {diagnosticCode && (
            <Badge variant="outline" className="ml-2 text-[#C8A661] border-[#C8A661]/50">
              {diagnosticCode}
            </Badge>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Repair Type</Label>
            <Select value={selectedRepairType} onValueChange={handleRepairTypeChange}>
              <SelectTrigger data-testid="select-repair-type">
                <SelectValue placeholder="Select repair type" />
              </SelectTrigger>
              <SelectContent>
                {REPAIR_TYPES.map(rt => (
                  <SelectItem key={rt.id} value={rt.id}>{rt.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Labor Hours</Label>
            <Input
              type="number"
              min={0.5}
              max={24}
              step={0.5}
              value={laborHours}
              onChange={e => setLaborHours(parseFloat(e.target.value) || 1)}
              data-testid="input-labor-hours"
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Parts Needed</Label>
            <span className="text-xs text-muted-foreground">{selectedParts.length} selected</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {PARTS_CATALOG.map(part => (
              <label
                key={part.id}
                className="flex items-center gap-2 p-2 rounded-md border cursor-pointer hover-elevate"
                data-testid={`checkbox-part-${part.id}`}
              >
                <Checkbox
                  checked={selectedParts.includes(part.id)}
                  onCheckedChange={() => togglePart(part.id)}
                />
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-medium truncate block">{part.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatCurrency(part.lowPrice)}-{formatCurrency(part.highPrice)}
                  </span>
                </div>
              </label>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Difficulty Rating</Label>
          <div className="flex items-center gap-4">
            {renderWrenches(difficulty)}
            <Select value={String(difficulty)} onValueChange={v => setDifficulty(parseInt(v))}>
              <SelectTrigger className="w-32" data-testid="select-difficulty">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">1 - Easy</SelectItem>
                <SelectItem value="2">2 - Simple</SelectItem>
                <SelectItem value="3">3 - Moderate</SelectItem>
                <SelectItem value="4">4 - Complex</SelectItem>
                <SelectItem value="5">5 - Expert</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {(selectedParts.length > 0 || laborHours > 0) && (
          <div className="rounded-md border border-[#C8A661]/30 bg-[#09152B]/5 dark:bg-[#09152B]/40 p-4 space-y-4" data-testid="section-cost-breakdown">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-[#C8A661]" />
                Cost Estimate
              </h4>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setShowBreakdown(!showBreakdown)}
                data-testid="button-toggle-breakdown"
              >
                {showBreakdown ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                {showBreakdown ? "Hide" : "Show"} Details
              </Button>
            </div>

            {showBreakdown && (
              <div className="space-y-3 text-sm">
                {estimate.parts.length > 0 && (
                  <div className="space-y-1">
                    <div className="font-medium text-muted-foreground uppercase text-xs">Parts</div>
                    {estimate.parts.map(part => (
                      <div key={part.id} className="flex items-center justify-between">
                        <span>{part.name}</span>
                        <span className="font-mono">{formatCurrency(part.lowPrice)} - {formatCurrency(part.highPrice)}</span>
                      </div>
                    ))}
                    <div className="flex items-center justify-between border-t pt-1 font-medium">
                      <span>Parts Subtotal</span>
                      <span className="font-mono">{formatCurrency(estimate.partsLow)} - {formatCurrency(estimate.partsHigh)}</span>
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <div className="font-medium text-muted-foreground uppercase text-xs">Labor</div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {laborHours} hr{laborHours !== 1 ? "s" : ""} @ {formatCurrency(LABOR_RATE_LOW)}-{formatCurrency(LABOR_RATE_HIGH)}/hr
                    </span>
                    <span className="font-mono">{formatCurrency(estimate.laborLow)} - {formatCurrency(estimate.laborHigh)}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between border-t pt-3">
              <div>
                <div className="text-lg font-bold" data-testid="text-total-estimate">
                  {formatCurrency(estimate.totalLow)} - {formatCurrency(estimate.totalHigh)}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  {renderWrenches(difficulty)}
                  <span className="text-xs text-muted-foreground">
                    {difficulty <= 2 ? "Easy" : difficulty <= 3 ? "Moderate" : difficulty <= 4 ? "Complex" : "Expert"} repair
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">{laborHours} hr{laborHours !== 1 ? "s" : ""}</span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2 justify-end">
        <Button
          variant="outline"
          onClick={handleCopyEstimate}
          disabled={selectedParts.length === 0 && laborHours === 0}
          data-testid="button-copy-estimate"
        >
          <Copy className="w-4 h-4 mr-2" />
          Copy Estimate
        </Button>
        <Button
          onClick={handleGenerateQuote}
          disabled={selectedParts.length === 0 && laborHours === 0}
          data-testid="button-generate-quote"
        >
          <Printer className="w-4 h-4 mr-2" />
          Generate Quote
        </Button>
      </CardFooter>
    </Card>
  );
}
