import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Building2, Star, AlertTriangle, Shield, TrendingDown, MapPin, Crosshair, ChevronDown, ChevronUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface Competitor {
  id: string;
  name: string;
  lat: number;
  lng: number;
  rating: number;
  reviewCount: number;
  distance: number;
}

interface CompetitorInsightsProps {
  competitors: Competitor[];
  address: string;
  cleanbiScore: number;
}

function getThreatLevel(comp: Competitor): { level: string; color: string; bg: string } {
  const score = (comp.rating * 15) + (Math.min(comp.reviewCount, 200) / 200 * 30) + ((3 - Math.min(comp.distance, 3)) / 3 * 55);
  if (score > 70) return { level: "High Threat", color: "#EF4444", bg: "rgba(239,68,68,0.08)" };
  if (score > 45) return { level: "Moderate", color: "#C8A661", bg: "rgba(200,166,97,0.08)" };
  return { level: "Low Threat", color: "#22C55E", bg: "rgba(34,197,94,0.08)" };
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => {
        const fill = rating >= s ? 1 : rating >= s - 0.5 ? 0.5 : 0;
        return (
          <div key={s} className="relative w-3 h-3">
            <Star className="w-3 h-3 text-white/10 absolute" />
            {fill > 0 && (
              <div className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className="w-3 h-3 text-[#C8A661] fill-[#C8A661]" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ProximityHeatmap({ competitors, hoveredId, onHover }: { competitors: Competitor[]; hoveredId: string | null; onHover: (id: string | null) => void }) {
  const size = 240;
  const cx = size / 2;
  const cy = size / 2;
  const maxDist = Math.max(...competitors.map(c => c.distance), 3);
  const rings = [1, 2, 3].filter(r => r <= Math.ceil(maxDist));

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.2, duration: 0.5 }}
      className="rounded-xl p-3 mb-4"
      style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }}
      data-testid="competitor-proximity-heatmap"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <Crosshair className="h-3 w-3 text-[#C8A661]" />
          <span className="text-xs font-bold text-[#C8A661] uppercase tracking-wider">Proximity Radar</span>
        </div>
        <div className="flex items-center gap-3">
          {[
            { label: "High", color: "#EF4444" },
            { label: "Mod", color: "#C8A661" },
            { label: "Low", color: "#22C55E" },
          ].map(l => (
            <div key={l.label} className="flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: l.color }} />
              <span className="text-[8px] text-white/30">{l.label}</span>
            </div>
          ))}
        </div>
      </div>

      <svg width="100%" viewBox={`0 0 ${size} ${size}`} className="mx-auto" style={{ maxWidth: size }}>
        {rings.map(r => {
          const radius = (r / Math.ceil(maxDist)) * (size / 2 - 20);
          return (
            <g key={r}>
              <circle cx={cx} cy={cy} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="4 3" />
              <text x={cx + radius + 3} y={cy - 3} fill="rgba(255,255,255,0.2)" fontSize="8" fontWeight="500">{r}mi</text>
            </g>
          );
        })}

        <circle cx={cx} cy={cy} r={size / 2 - 20} fill="none" stroke="rgba(200,166,97,0.08)" strokeWidth="1" />

        {[0, 45, 90, 135].map(angle => {
          const rad = (angle * Math.PI) / 180;
          const outerR = size / 2 - 20;
          return (
            <line key={angle} x1={cx - Math.cos(rad) * outerR} y1={cy - Math.sin(rad) * outerR}
              x2={cx + Math.cos(rad) * outerR} y2={cy + Math.sin(rad) * outerR}
              stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
          );
        })}

        {competitors.map((comp, i) => {
          const threat = getThreatLevel(comp);
          const angle = (i / competitors.length) * 2 * Math.PI - Math.PI / 2;
          const normalizedDist = comp.distance / Math.ceil(maxDist);
          const r = normalizedDist * (size / 2 - 25);
          const px = cx + Math.cos(angle) * r;
          const py = cy + Math.sin(angle) * r;
          const isHovered = hoveredId === comp.id;
          const dotSize = isHovered ? 10 : Math.max(5, Math.min(8, 3 + (comp.reviewCount / 50)));

          return (
            <g key={comp.id}
              onMouseEnter={() => onHover(comp.id)}
              onMouseLeave={() => onHover(null)}
              style={{ cursor: "pointer" }}
            >
              {isHovered && (
                <circle cx={px} cy={py} r={dotSize + 6} fill={threat.color} fillOpacity={0.12} />
              )}
              <motion.circle
                cx={px} cy={py} r={dotSize / 2}
                fill={threat.color}
                fillOpacity={isHovered ? 1 : 0.7}
                stroke={isHovered ? "#fff" : "none"}
                strokeWidth={isHovered ? 1.5 : 0}
                initial={{ r: 0 }}
                animate={{ r: dotSize / 2 }}
                transition={{ delay: 0.3 + i * 0.08, duration: 0.4, ease: "backOut" }}
                style={{ filter: isHovered ? `drop-shadow(0 0 4px ${threat.color})` : "none" }}
              />
              {isHovered && (
                <g>
                  <rect x={px - 50} y={py - 32} width={100} height={22} rx={4} fill="#0A1628" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                  <text x={px} y={py - 21} fill="white" fontSize="8" fontWeight="600" textAnchor="middle" dominantBaseline="middle">
                    {comp.name.length > 18 ? comp.name.slice(0, 18) + "..." : comp.name}
                  </text>
                  <text x={px} y={py - 13} fill="rgba(255,255,255,0.4)" fontSize="7" textAnchor="middle">
                    {comp.rating.toFixed(1)} · {comp.distance.toFixed(1)}mi
                  </text>
                </g>
              )}
            </g>
          );
        })}

        <circle cx={cx} cy={cy} r={6} fill="#C8A661" stroke="#09152B" strokeWidth="2" />
        <circle cx={cx} cy={cy} r={2} fill="#09152B" />
      </svg>
    </motion.div>
  );
}

export function CompetitorInsights({ competitors, address, cleanbiScore }: CompetitorInsightsProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  if (competitors.length === 0) return null;

  const avgRating = competitors.reduce((sum, c) => sum + c.rating, 0) / competitors.length;
  const avgReviews = Math.round(competitors.reduce((sum, c) => sum + c.reviewCount, 0) / competitors.length);
  const closeComps = competitors.filter(c => c.distance <= 1).length;
  const weakComps = competitors.filter(c => c.rating < 3.5).length;

  const sentimentLabel = avgRating >= 4.2 ? "Strong competitors" :
    avgRating >= 3.5 ? "Moderate competition" : "Weak competition — opportunity";
  const sentimentColor = avgRating >= 4.2 ? "#EF4444" : avgRating >= 3.5 ? "#C8A661" : "#22C55E";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 }}
    >
      <Card
        className="border-0 overflow-visible"
        style={{ background: "linear-gradient(135deg, #09152B 0%, #0d1e38 50%, #132847 100%)" }}
        data-testid="card-competitor-insights"
      >
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: "rgba(200,166,97,0.12)" }}>
                <Building2 className="h-3.5 w-3.5 text-[#C8A661]" />
              </div>
              <div>
                <p className="text-xs font-bold tracking-wider uppercase text-[#C8A661]">Competition Analysis</p>
                <p className="text-xs text-white/40">{competitors.length} laundromats within 3-mile radius</p>
              </div>
            </div>
            <Badge
              className="no-default-hover-elevate no-default-active-elevate border-0 text-xs font-bold"
              style={{ backgroundColor: `${sentimentColor}18`, color: sentimentColor }}
            >
              {sentimentLabel}
            </Badge>
          </div>

          <div className="grid grid-cols-4 gap-2 mb-2">
            {[
              { label: "Total", value: competitors.length, icon: Building2, color: "#C8A661" },
              { label: "Within 1 mi", value: closeComps, icon: MapPin, color: closeComps > 3 ? "#EF4444" : "#22C55E" },
              { label: "Avg Rating", value: avgRating.toFixed(1), icon: Star, color: avgRating > 4 ? "#C8A661" : "#22C55E" },
              { label: "Weak (<3.5)", value: weakComps, icon: TrendingDown, color: "#22C55E" },
            ].map((stat) => (
              <div key={stat.label} className="bg-white/[0.04] rounded-lg p-2.5 text-center">
                <stat.icon className="h-3 w-3 mx-auto mb-1" style={{ color: stat.color }} />
                <p className="text-sm font-bold text-white">{stat.value}</p>
                <p className="text-[9px] text-white/35">{stat.label}</p>
              </div>
            ))}
          </div>
          <p className="text-[9px] text-white/35 leading-snug mb-3">
            {competitors.length <= 3
              ? "Low competition in this area — fewer competitors means less price pressure and more room to capture market share."
              : competitors.length <= 7
              ? "Moderate competition — enough demand exists to support multiple operators. Differentiation through service quality and hours is key."
              : "Competitive market — strong demand exists but you'll need to stand out with better equipment, hours, or added services like WDF."
            }
            {closeComps > 3 ? ` ${closeComps} competitors within 1 mile increases customer acquisition costs — consider how you'll differentiate.` : ""}
            {weakComps > 0 ? ` ${weakComps} competitor${weakComps > 1 ? "s" : ""} rated below 3.5 stars — dissatisfied customers nearby are looking for a better option.` : ""}
          </p>

          <ProximityHeatmap competitors={competitors} hoveredId={hoveredId} onHover={setHoveredId} />

          <div className="space-y-0">
            {competitors.slice(0, 6).map((comp, i) => {
              const threat = getThreatLevel(comp);
              return (
                <motion.div
                  key={comp.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + i * 0.05 }}
                  className="flex items-center gap-3 py-2.5 border-b border-white/[0.04] last:border-0 rounded-md px-1 transition-colors"
                  style={{ backgroundColor: hoveredId === comp.id ? "rgba(200,166,97,0.06)" : "transparent" }}
                  onMouseEnter={() => setHoveredId(comp.id)}
                  onMouseLeave={() => setHoveredId(null)}
                >
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                    style={{ backgroundColor: threat.color + "25", color: threat.color }}
                  >
                    {i + 1}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{comp.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <StarRating rating={comp.rating} />
                      <span className="text-xs text-white/40">{comp.rating.toFixed(1)} ({comp.reviewCount})</span>
                      <span className="text-xs text-white/25">·</span>
                      <span className="text-xs text-white/40">{comp.distance.toFixed(1)} mi</span>
                    </div>
                  </div>

                  <Badge
                    className="no-default-hover-elevate no-default-active-elevate border-0 text-[9px] font-bold shrink-0"
                    style={{ backgroundColor: threat.bg, color: threat.color }}
                  >
                    {threat.level}
                  </Badge>
                </motion.div>
              );
            })}
          </div>

          {weakComps > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="mt-3 flex items-start gap-2 bg-green-500/[0.06] rounded-lg p-3"
            >
              <Shield className="h-3.5 w-3.5 text-green-400 mt-0.5 shrink-0" />
              <p className="text-xs text-white/60">
                <span className="text-green-400 font-semibold">{weakComps} competitor{weakComps > 1 ? "s" : ""} rated below 3.5 stars</span> — customers are dissatisfied. A well-run operation here captures significant market share.
              </p>
            </motion.div>
          )}

          {closeComps === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="mt-3 flex items-start gap-2 bg-green-500/[0.06] rounded-lg p-3"
            >
              <Shield className="h-3.5 w-3.5 text-green-400 mt-0.5 shrink-0" />
              <p className="text-xs text-white/60">
                <span className="text-green-400 font-semibold">No competitors within 1 mile</span> — this location has a natural geographic moat.
              </p>
            </motion.div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
