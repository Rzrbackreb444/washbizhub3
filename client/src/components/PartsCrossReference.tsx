import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { getPartsBuyLink } from "@/lib/parts-suppliers";
import {
  Search,
  ExternalLink,
  Loader2,
  Package,
  AlertTriangle,
  ShoppingCart,
  RefreshCcw,
  X,
} from "lucide-react";

const MANUFACTURERS = [
  "Dexter",
  "Speed Queen",
  "Continental Girbau",
  "Maytag",
  "Whirlpool",
  "LG",
  "Electrolux",
  "Wascomat",
  "Huebsch",
  "IPSO",
  "UniMac",
  "ADC",
  "Jensen",
  "Tolon",
  "GE",
];

const PART_TYPES = [
  "Belt",
  "Bearing",
  "Pump",
  "Motor",
  "Control Board",
  "Valve",
  "Door Latch",
  "Heating Element",
  "Thermostat",
  "Shock Absorber",
  "Drum Spider",
  "Coin Mechanism",
  "Sensor",
  "Seal",
  "Hose",
  "Filter",
  "Other",
];

interface Alternative {
  partNumber: string;
  manufacturer: string;
  compatibilityConfidence: number;
  approximatePrice: string;
  notes: string;
}

interface CrossRefResult {
  originalPart: {
    partNumber: string;
    manufacturer: string;
    partType: string;
    discontinued: boolean;
  };
  alternatives: Alternative[];
}

function getConfidenceColor(confidence: number): string {
  if (confidence >= 90) return "bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30";
  if (confidence >= 70) return "bg-[#C8A661]/15 text-[#C8A661] border-[#C8A661]/30";
  return "bg-red-500/15 text-red-400 border-red-500/30";
}

function getConfidenceLabel(confidence: number): string {
  if (confidence >= 90) return "High Match";
  if (confidence >= 70) return "Good Match";
  return "Low Match";
}

interface PartsCrossReferenceProps {
  defaultPartNumber?: string;
  defaultManufacturer?: string;
  defaultPartType?: string;
  compact?: boolean;
  onClose?: () => void;
}

export function PartsCrossReference({
  defaultPartNumber = "",
  defaultManufacturer = "",
  defaultPartType = "",
  compact = false,
  onClose,
}: PartsCrossReferenceProps) {
  const [partNumber, setPartNumber] = useState(defaultPartNumber);
  const [manufacturer, setManufacturer] = useState(defaultManufacturer);
  const [partType, setPartType] = useState(defaultPartType);

  const crossRefMutation = useMutation({
    mutationFn: async (data: { partNumber: string; manufacturer: string; partType: string }) => {
      const res = await apiRequest("POST", "/api/service-guy/parts-crossref", data);
      return res.json() as Promise<CrossRefResult>;
    },
  });

  const handleSearch = () => {
    if (!partNumber.trim()) return;
    crossRefMutation.mutate({
      partNumber: partNumber.trim(),
      manufacturer,
      partType,
    });
  };

  const result = crossRefMutation.data;

  return (
    <Card className={`border-[#C8A661]/20 ${compact ? "" : "bg-[#09152B] text-white"}`} data-testid="parts-crossref-card">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Package className="w-5 h-5 text-[#C8A661]" />
          Parts Cross-Reference
        </CardTitle>
        {onClose && (
          <Button size="icon" variant="ghost" onClick={onClose} data-testid="button-close-crossref" aria-label="Close">
            <X className="w-4 h-4" />
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Part Number</Label>
            <Input
              value={partNumber}
              onChange={(e) => setPartNumber(e.target.value)}
              placeholder="e.g. 9732-164-001"
              data-testid="input-part-number"
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Manufacturer</Label>
            <Select value={manufacturer} onValueChange={setManufacturer}>
              <SelectTrigger data-testid="select-crossref-manufacturer">
                <SelectValue placeholder="Select brand" />
              </SelectTrigger>
              <SelectContent>
                {MANUFACTURERS.map((m) => (
                  <SelectItem key={m} value={m}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Part Type</Label>
            <Select value={partType} onValueChange={setPartType}>
              <SelectTrigger data-testid="select-crossref-part-type">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                {PART_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button
          onClick={handleSearch}
          disabled={!partNumber.trim() || crossRefMutation.isPending}
          className="w-full bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90"
          data-testid="button-find-alternatives"
        >
          {crossRefMutation.isPending ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Search className="w-4 h-4 mr-2" />
          )}
          Find Alternatives
        </Button>

        {crossRefMutation.isPending && (
          <div className="space-y-3" data-testid="skeleton-crossref-results">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        )}

        {crossRefMutation.isError && (
          <div className="flex items-center gap-2 p-3 rounded-md border border-red-500/30 bg-red-500/10 text-sm" data-testid="text-crossref-error">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <span>Failed to find alternatives. Please try again.</span>
            <Button size="sm" variant="ghost" onClick={handleSearch} data-testid="button-retry-crossref">
              <RefreshCcw className="w-3 h-3 mr-1" />
              Retry
            </Button>
          </div>
        )}

        {result && (
          <div className="space-y-4" data-testid="crossref-results">
            <div className="flex flex-wrap items-center gap-2 p-3 rounded-md border bg-muted/30" data-testid="text-original-part">
              <Badge variant="outline" className="font-mono text-xs">
                {result.originalPart.partNumber}
              </Badge>
              <span className="text-sm">{result.originalPart.manufacturer}</span>
              <Badge variant="secondary" className="text-xs">{result.originalPart.partType}</Badge>
              {result.originalPart.discontinued && (
                <Badge variant="destructive" className="text-xs" data-testid="badge-discontinued">
                  DISCONTINUED
                </Badge>
              )}
            </div>

            {result.originalPart.discontinued && (
              <div className="flex items-center gap-2 p-3 rounded-md border border-[#C8A661]/30 bg-[#C8A661]/10 text-sm" data-testid="text-discontinued-notice">
                <AlertTriangle className="w-4 h-4 text-[#C8A661] shrink-0" />
                <span>This part has been discontinued. Consider the alternatives below.</span>
              </div>
            )}

            {result.alternatives.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4" data-testid="text-no-alternatives">
                No compatible alternatives found for this part.
              </p>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  {result.alternatives.length} compatible alternative{result.alternatives.length > 1 ? "s" : ""} found
                </p>
                {result.alternatives.map((alt, i) => {
                  const { url: buyUrl, label: buyLabel } = getPartsBuyLink(alt.manufacturer);
                  return (
                    <Card key={i} className="bg-muted/20" data-testid={`card-alternative-${i}`}>
                      <CardContent className="p-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="outline" className="font-mono text-xs">
                              {alt.partNumber}
                            </Badge>
                            <span className="text-sm font-medium">{alt.manufacturer}</span>
                          </div>
                          <Badge
                            variant="outline"
                            className={`text-xs ${getConfidenceColor(alt.compatibilityConfidence)}`}
                            data-testid={`badge-confidence-${i}`}
                          >
                            {alt.compatibilityConfidence}% — {getConfidenceLabel(alt.compatibilityConfidence)}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm text-muted-foreground">{alt.approximatePrice}</span>
                          <a
                            href={buyUrl}
                            target="_blank"
                            rel="nofollow noopener noreferrer"
                            data-testid={`link-order-alt-${i}`}
                          >
                            <Button size="sm" variant="outline" className="text-xs">
                              <ShoppingCart className="w-3 h-3 mr-1" />
                              Order — {buyLabel}
                              <ExternalLink className="w-3 h-3 ml-1" />
                            </Button>
                          </a>
                        </div>
                        {alt.notes && (
                          <p className="text-xs text-muted-foreground" data-testid={`text-alt-notes-${i}`}>
                            {alt.notes}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
