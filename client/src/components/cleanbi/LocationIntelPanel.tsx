import { motion } from "framer-motion";
import { MapPin } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface LocationIntelPanelProps {
  address: string;
  lat: number;
  lng: number;
  populationDensity: number;
  medianIncome: number;
  walkScore?: number;
  walkDescription?: string;
  transitScore?: number | null;
  transitDescription?: string | null;
  bikeScore?: number | null;
}

function ScoreRing({ value, label, size = 40, color }: { value: number; label: string; size?: number; color: string }) {
  const radius = (size - 6) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="transform -rotate-90">
          <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="3" />
          <motion.circle
            cx={size/2} cy={size/2} r={radius} fill="none" stroke={color}
            strokeWidth="3" strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1, ease: "easeOut", delay: 0.5 }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xs font-bold text-white">{value}</span>
        </div>
      </div>
      <span className="text-[9px] text-white/40 text-center leading-tight">{label}</span>
    </div>
  );
}

function DemographicBar({ label, value, maxValue, format, color, delay, insight }: {
  label: string; value: number; maxValue: number; format: string; color: string; delay: number; insight?: string;
}) {
  const pct = Math.min(100, (value / maxValue) * 100);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-xs text-white/50">{label}</span>
        <span className="text-xs font-semibold text-white">{format}</span>
      </div>
      <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: "easeOut", delay }}
        />
      </div>
      {insight && (
        <p className="text-[9px] text-white/35 leading-snug">{insight}</p>
      )}
    </div>
  );
}

function getWalkScoreContext(score: number): string {
  if (score >= 90) return "Walker's paradise — most customers can walk here, driving high foot traffic";
  if (score >= 70) return "Very walkable — strong foot traffic drives repeat visits without car dependency";
  if (score >= 50) return "Somewhat walkable — mix of walk-in and drive-in customers expected";
  if (score >= 25) return "Car-dependent — need ample parking and strong signage to attract customers";
  return "Very car-dependent — parking and visibility are critical for this location";
}

function getTransitScoreContext(score: number): string {
  if (score >= 70) return "Excellent transit access — expands your customer radius well beyond walking distance";
  if (score >= 50) return "Good transit options — customers without cars can still reach you easily";
  if (score >= 25) return "Some transit access — won't be a major customer driver but helps";
  return "Limited transit — most customers will need to drive here";
}

function getDensityInsight(density: number): string {
  if (density >= 8000) return "Very high density — strong demand for laundromat services in this area";
  if (density >= 5000) return "High density — well above the 3,000 threshold where laundromats thrive";
  if (density >= 3000) return "Good density — meets the minimum for a profitable laundromat location";
  if (density >= 1500) return "Below optimal density — may need to draw customers from a wider radius";
  return "Low density area — consider whether enough demand exists within a reasonable drive";
}

function getIncomeInsight(income: number): string {
  if (income >= 100000) return "High income area — residents may prefer in-unit laundry. Consider premium WDF services";
  if (income >= 75000) return "Upper-middle income — mix of in-unit and walk-in. Premium services could do well";
  if (income >= 50000) return "Sweet spot for laundromats — steady demand from cost-conscious households";
  if (income >= 35000) return "Strong laundromat demand — many households rely on coin-op laundry services";
  return "High demand area — price sensitivity is key, keep vend prices competitive";
}

function getRenterInsight(pct: number): string {
  if (pct >= 60) return "Renter-heavy area — renters are 4x more likely to use laundromats than homeowners";
  if (pct >= 45) return "Good renter mix — solid base of customers who likely don't have in-unit laundry";
  if (pct >= 30) return "Moderate renter presence — some demand, but many residents have home machines";
  return "Mostly homeowners — lower natural demand, but WDF services can still attract customers";
}

function getHouseholdInsight(size: number): string {
  if (size >= 3.5) return "Large households generate more laundry per visit — higher revenue per customer";
  if (size >= 2.8) return "Average household size — expect standard machine usage and visit frequency";
  return "Smaller households — customers do fewer loads, but may visit more frequently";
}

export function LocationIntelPanel(props: LocationIntelPanelProps) {
  const renterPct = props.medianIncome < 50000 ? 62 : props.medianIncome < 70000 ? 48 : 35;
  const householdSize = props.medianIncome < 50000 ? 3.2 : props.medianIncome < 70000 ? 2.8 : 2.4;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
    >
      <Card
        className="border-0 overflow-hidden"
        style={{ background: "linear-gradient(135deg, #09152B 0%, #0d1e38 50%, #132847 100%)" }}
        data-testid="card-location-intel"
      >
        <CardContent className="p-5 space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <MapPin className="h-3.5 w-3.5 text-[#C8A661]" />
              <span className="text-xs font-bold tracking-wider uppercase text-[#C8A661]">Location Intelligence</span>
            </div>

            <div className="flex items-center justify-around bg-white/[0.03] rounded-lg py-3 mb-1">
              {props.walkScore !== undefined && props.walkScore !== null && (
                <ScoreRing value={props.walkScore} label="Walk" color="#22C55E" />
              )}
              {props.transitScore !== undefined && props.transitScore !== null && (
                <ScoreRing value={props.transitScore} label="Transit" color="#3B82F6" />
              )}
              {props.bikeScore !== undefined && props.bikeScore !== null && (
                <ScoreRing value={props.bikeScore} label="Bike" color="#A3E635" />
              )}
              <ScoreRing
                value={Math.min(100, Math.round(props.populationDensity / 80))}
                label="Density"
                color="#C8A661"
              />
            </div>

            {(props.walkScore !== undefined && props.walkScore !== null) && (
              <p className="text-[9px] text-white/35 leading-snug mb-2">{getWalkScoreContext(props.walkScore)}{props.transitScore !== undefined && props.transitScore !== null ? `. ${getTransitScoreContext(props.transitScore)}` : ""}</p>
            )}

            <div className="space-y-2.5">
              <DemographicBar
                label="Population Density"
                value={props.populationDensity}
                maxValue={10000}
                format={`${Math.round(props.populationDensity).toLocaleString()}/mi²`}
                color="#C8A661"
                delay={0.3}
                insight={getDensityInsight(props.populationDensity)}
              />
              <DemographicBar
                label="Median Household Income"
                value={props.medianIncome}
                maxValue={120000}
                format={`$${Math.round(props.medianIncome / 1000)}k/yr`}
                color="#22C55E"
                delay={0.4}
                insight={getIncomeInsight(props.medianIncome)}
              />
              <DemographicBar
                label="Est. Renter Percentage"
                value={renterPct}
                maxValue={100}
                format={`${renterPct}%`}
                color="#3B82F6"
                delay={0.5}
                insight={getRenterInsight(renterPct)}
              />
              <DemographicBar
                label="Avg Household Size"
                value={householdSize}
                maxValue={5}
                format={`${householdSize} people`}
                color="#A3E635"
                delay={0.6}
                insight={getHouseholdInsight(householdSize)}
              />
            </div>

          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
