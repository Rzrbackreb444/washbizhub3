import { motion } from "framer-motion";
import { Link } from "wouter";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer,
} from "recharts";
import {
  MapPin, Users, DollarSign, Building2, TrendingUp,
  BarChart3, Award, ShieldCheck, Car, Footprints, Train,
  Sparkles, Lock, Target
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CLEANBIGradeBadge } from "@/components/cleanbi/CLEANBIGradeBadge";
import { RevenueProjection } from "@/components/cleanbi/RevenueProjection";
import { LocationIntelPanel } from "@/components/cleanbi/LocationIntelPanel";
import { CompetitorInsights } from "@/components/cleanbi/CompetitorInsights";

const DEMO = {
  address: "3200 Westheimer Rd, Houston, TX 77098",
  lat: 29.7419,
  lng: -95.4317,
  score: 87,
  grade: "A",
  percentile: 6,
  populationDensity: 4820,
  medianIncome: 72500,
  competitorCount: 4,
  trafficScore: 82,
  walkScore: 71,
  walkDescription: "Very Walkable",
  transitScore: 42,
  transitDescription: "Some Transit",
  bikeScore: 58,
  bikeDescription: "Bikeable",
  opportunityLevel: "goldmine" as const,
};

const DEMO_COMPETITORS = [
  { id: "d1", name: "Wash World Laundry", lat: 29.743, lng: -95.424, rating: 3.2, reviewCount: 47, distance: 0.8 },
  { id: "d2", name: "Super Clean Laundromat", lat: 29.738, lng: -95.440, rating: 4.1, reviewCount: 128, distance: 1.3 },
  { id: "d3", name: "Spin City Wash", lat: 29.750, lng: -95.450, rating: 2.9, reviewCount: 31, distance: 2.1 },
  { id: "d4", name: "Fresh Laundry Express", lat: 29.735, lng: -95.460, rating: 4.4, reviewCount: 203, distance: 2.7 },
];

const GRADE_COLORS: Record<string, string> = {
  "A": "#22C55E", "B": "#A3E635", "C": "#FBBF24", "Needs Work": "#C8A661"
};

const DEMO_CATEGORIES = [
  { name: "Customer Base", score: 91, icon: Users, desc: "Population & income density" },
  { name: "Location Quality", score: 82, icon: MapPin, desc: "Traffic, visibility & access" },
  { name: "Competition", score: 84, icon: Building2, desc: "Market saturation analysis" },
  { name: "Income Level", score: 90, icon: DollarSign, desc: "Area household income" },
  { name: "Growth Potential", score: 88, icon: TrendingUp, desc: "Future development outlook" },
  { name: "Walkability", score: 71, icon: Footprints, desc: "Walk, transit & bike scores" },
];

function getGradeFromScore(score: number): string {
  if (score >= 85) return "A";
  if (score >= 70) return "B";
  if (score >= 55) return "C";
  return "Needs Work";
}

interface DemoPreviewProps {
  onTryAddress: (address: string) => void;
}

export function DemoPreview({ onTryAddress }: DemoPreviewProps) {
  const gradeColor = GRADE_COLORS[DEMO.grade];

  return (
    <div className="space-y-5" data-testid="section-demo-preview">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-center">
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full mb-3"
          style={{ backgroundColor: "rgba(200,166,97,0.1)", border: "1px solid rgba(200,166,97,0.2)" }}>
          <Sparkles className="h-3 w-3 text-[#C8A661]" />
          <span className="text-xs font-bold text-[#C8A661] tracking-wider uppercase">Sample Report Preview</span>
        </div>
        <h2 className="text-lg font-bold text-foreground mb-1">See What You Get With Every CLEANBI Report</h2>
        <p className="text-sm text-muted-foreground max-w-lg mx-auto">
          Here's a real analysis for {DEMO.address.split(",")[0]} — showing exactly what a full report includes.
        </p>
      </motion.div>

      {/* Grade Hero — matches actual results */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Card
          className="overflow-hidden border-0 shadow-xl"
          style={{ background: "linear-gradient(135deg, #09152B 0%, #0f1d35 50%, #162544 100%)" }}
        >
          <CardContent className="p-6 sm:p-8">
            <div className="flex items-center justify-between gap-2 mb-6">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#C8A661]" />
                <span className="text-xs font-bold tracking-[0.2em] uppercase text-[#C8A661]">
                  CLEANBI™ Intelligence Report
                </span>
              </div>
              <Badge className="no-default-hover-elevate no-default-active-elevate border-0 text-[9px] font-bold bg-[#C8A661]/15 text-[#C8A661]">
                Sample
              </Badge>
            </div>

            <div className="flex flex-col items-center text-center mb-6">
              <div className="mb-5">
                <CLEANBIGradeBadge score={DEMO.score} grade={DEMO.grade} size="xl" percentile={DEMO.percentile} showPercentile animated={false} />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white leading-tight mb-3">
                {DEMO.address}
              </h2>
              <Badge className="no-default-hover-elevate no-default-active-elevate text-white border-0 font-semibold text-xs px-3 py-1" style={{ backgroundColor: gradeColor }}>
                Excellent Opportunity
              </Badge>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { icon: Users, label: "Population", value: `${DEMO.populationDensity.toLocaleString()}`, unit: "/mi\u00B2" },
                { icon: DollarSign, label: "Median Income", value: `$${Math.round(DEMO.medianIncome / 1000)}k`, unit: "/yr" },
                { icon: Building2, label: "Competitors", value: `${DEMO.competitorCount}`, unit: "nearby" },
                { icon: Award, label: "Percentile", value: `Top ${DEMO.percentile}%`, unit: "nationally" },
              ].map((stat) => (
                <div key={stat.label} className="bg-white/[0.06] rounded-lg p-3.5 border border-white/[0.06]">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-7 h-7 rounded-md flex items-center justify-center bg-[#C8A661]/15">
                      <stat.icon className="h-3.5 w-3.5 text-[#C8A661]" />
                    </div>
                    <p className="text-xs font-medium text-white/50 uppercase tracking-wider">{stat.label}</p>
                  </div>
                  <p className="text-lg font-black text-white tabular-nums leading-none">
                    {stat.value}
                    <span className="text-xs font-medium text-white/40 ml-1">{stat.unit}</span>
                  </p>
                </div>
              ))}
            </div>

            <div
              className="flex items-center justify-between px-4 py-4 rounded-lg mt-4"
              style={{ backgroundColor: `${gradeColor}12`, border: `1px solid ${gradeColor}25` }}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${gradeColor}20` }}>
                  <TrendingUp className="h-4 w-4" style={{ color: gradeColor }} />
                </div>
                <div>
                  <p className="text-xs font-medium text-white/45 uppercase tracking-wider mb-0.5">Typical Valuation Range</p>
                  <p style={{ color: gradeColor }} className="font-black text-base leading-none">
                    4.0x – 5.5x EBITDA
                  </p>
                </div>
              </div>
              <Badge className="no-default-hover-elevate no-default-active-elevate border-0 text-[9px] font-bold" style={{ backgroundColor: `${gradeColor}15`, color: gradeColor }}>
                Grade A
              </Badge>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Executive Analysis Summary */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-start gap-3 mb-3">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#C8A661]/10 shrink-0 mt-0.5">
                <BarChart3 className="h-4 w-4 text-[#C8A661]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <h3 className="text-sm font-bold text-foreground">Analysis Summary</h3>
                  <Badge className="no-default-hover-elevate no-default-active-elevate border-0 text-[9px] font-bold" style={{ backgroundColor: `${gradeColor}15`, color: gradeColor }}>
                    Grade A
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  This Houston, TX location scores in the top tier of all U.S. laundromat sites we've analyzed.
                </p>
              </div>
            </div>

            <div className="space-y-2 mb-3">
              {[
                { label: "Dense customer base", detail: "4,820 people/mi² — above the 2,500 threshold for strong self-service demand", color: "#22C55E" },
                { label: "Premium pricing zone", detail: "$73k median income with only 4 competitors — supports above-market vend prices", color: "#22C55E" },
                { label: "Vulnerable competitors", detail: "2 nearby laundromats rated below 3.5 stars — dissatisfied customers ready to switch", color: "#22C55E" },
              ].map((b, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.06 }}
                  className="flex items-start gap-2.5 rounded-lg p-2.5"
                  style={{ backgroundColor: `${b.color}08`, border: `1px solid ${b.color}12` }}
                >
                  <div className="w-3.5 h-3.5 rounded-full shrink-0 mt-0.5 flex items-center justify-center" style={{ backgroundColor: `${b.color}20` }}>
                    <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: b.color }} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-foreground">{b.label}</span>
                    <span className="text-xs text-muted-foreground ml-1">— {b.detail}</span>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="rounded-lg p-3" style={{ backgroundColor: `${gradeColor}08`, border: `1px solid ${gradeColor}15` }}>
              <p className="text-xs text-muted-foreground leading-relaxed">
                <span className="font-semibold text-foreground">Bottom line:</span> This location checks the key boxes for a profitable laundromat investment. Move quickly — Grade A sites don't stay available long.
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Revenue Projection — actual component */}
      <RevenueProjection
        cleanbiScore={DEMO.score}
        grade={DEMO.grade}
        populationDensity={DEMO.populationDensity}
        medianIncome={DEMO.medianIncome}
        competitorCount={DEMO.competitorCount}
        walkScore={DEMO.walkScore}
      />

      {/* Location Intelligence — actual component */}
      <LocationIntelPanel
        address={DEMO.address}
        lat={DEMO.lat}
        lng={DEMO.lng}
        populationDensity={DEMO.populationDensity}
        medianIncome={DEMO.medianIncome}
        walkScore={DEMO.walkScore}
        walkDescription={DEMO.walkDescription}
        transitScore={DEMO.transitScore}
        transitDescription={DEMO.transitDescription}
        bikeScore={DEMO.bikeScore}
      />

      {/* Score Breakdown with Radar Chart + Radial Progress */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <CardTitle className="flex items-center gap-2.5 text-base">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#C8A661]/10">
                  <BarChart3 className="h-4 w-4 text-[#C8A661]" />
                </div>
                Score Breakdown
              </CardTitle>
              <Badge className="no-default-hover-elevate no-default-active-elevate border-0 text-[9px] font-bold bg-muted text-muted-foreground">
                6 Categories
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-5 pt-2">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3, duration: 0.5 }}
              className="rounded-xl p-3 mb-2"
              style={{ background: "rgba(200,166,97,0.04)", border: "1px solid rgba(200,166,97,0.08)" }}
            >
              <div className="flex items-center gap-2 mb-2">
                <Target className="h-3.5 w-3.5 text-[#C8A661]" />
                <span className="text-xs font-bold text-[#C8A661] uppercase tracking-wider">Performance Shape</span>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <RadarChart data={DEMO_CATEGORIES.map(c => ({ metric: c.name.split(" ")[0], value: c.score, fullMark: 100 }))} cx="50%" cy="50%" outerRadius="72%">
                  <PolarGrid stroke="hsl(var(--border))" />
                  <PolarAngleAxis dataKey="metric" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10, fontWeight: 500 }} />
                  <PolarRadiusAxis tick={false} axisLine={false} domain={[0, 100]} />
                  <Radar dataKey="value" stroke={gradeColor} fill={gradeColor} fillOpacity={0.2} strokeWidth={2.5} dot={{ r: 3, fill: gradeColor }} isAnimationActive animationDuration={1200} />
                </RadarChart>
              </ResponsiveContainer>
            </motion.div>

            {DEMO_CATEGORIES.map((cat, i) => {
              const grade = getGradeFromScore(cat.score);
              const color = GRADE_COLORS[grade];
              const bg = `${color}18`;
              const radius = 22;
              const circumference = 2 * Math.PI * radius;
              const offset = circumference - (cat.score / 100) * circumference;
              return (
                <div key={cat.name} className="flex items-center gap-3">
                  <div className="shrink-0 relative" style={{ width: 52, height: 52 }}>
                    <svg width={52} height={52} viewBox="0 0 52 52" className="transform -rotate-90">
                      <circle cx={26} cy={26} r={radius} fill="none" stroke="hsl(var(--muted))" strokeWidth="4" />
                      <circle cx={26} cy={26} r={radius} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"
                        strokeDasharray={circumference} strokeDashoffset={offset}
                        style={{ filter: `drop-shadow(0 0 3px ${color}40)` }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-xs font-black" style={{ color }}>{cat.score}</span>
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: bg, border: `1px solid ${color}20` }}>
                          <cat.icon className="h-3.5 w-3.5" style={{ color }} />
                        </div>
                        <div className="min-w-0">
                          <span className="text-sm font-semibold text-foreground truncate block">{cat.name}</span>
                          <span className="text-xs text-muted-foreground leading-tight">{cat.desc}</span>
                        </div>
                      </div>
                      <div className="text-xs font-bold px-2 py-1 rounded-md shrink-0" style={{ backgroundColor: bg, color }}>
                        {grade}
                      </div>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ backgroundColor: color, width: `${cat.score}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </motion.div>

      {/* Key Metrics with Circular Gauges */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Traffic Score", value: DEMO.trafficScore, sub: "out of 100", icon: Car, color: "#22C55E", gaugeScore: DEMO.trafficScore },
            { label: "Walk Score", value: DEMO.walkScore, sub: DEMO.walkDescription, icon: Footprints, color: "#A3E635", gaugeScore: DEMO.walkScore },
            { label: "Transit Score", value: DEMO.transitScore, sub: DEMO.transitDescription, icon: Train, color: "#C8A661", gaugeScore: DEMO.transitScore },
            { label: "Median Income", value: `$${Math.round(DEMO.medianIncome / 1000)}k`, sub: "household/yr", icon: DollarSign, color: "#22C55E", gaugeScore: Math.round(Math.min(100, DEMO.medianIncome / 800)) },
          ].map((m) => {
            const gaugeRadius = 24;
            const gaugeCircumference = 2 * Math.PI * gaugeRadius;
            const gaugeOffset = gaugeCircumference - (m.gaugeScore / 100) * gaugeCircumference;
            const gaugeGrade = getGradeFromScore(m.gaugeScore);
            return (
              <Card key={m.label} className="overflow-visible">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="shrink-0 relative" style={{ width: 56, height: 56 }}>
                      <svg width={56} height={56} viewBox="0 0 56 56" className="transform -rotate-90">
                        <circle cx={28} cy={28} r={gaugeRadius} fill="none" stroke="hsl(var(--muted))" strokeWidth="4" />
                        <circle cx={28} cy={28} r={gaugeRadius} fill="none" stroke={m.color} strokeWidth="4" strokeLinecap="round"
                          strokeDasharray={gaugeCircumference} strokeDashoffset={gaugeOffset}
                          style={{ filter: `drop-shadow(0 0 3px ${m.color}40)` }}
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-sm font-black" style={{ color: m.color }}>{m.gaugeScore}</span>
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="text-2xl font-black text-foreground tabular-nums leading-none">{m.value}</p>
                      <p className="text-xs font-medium text-muted-foreground leading-tight mt-0.5">{m.label}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <m.icon className="h-3 w-3" style={{ color: m.color }} />
                    {m.sub && <p className="text-xs text-muted-foreground leading-tight">{m.sub}</p>}
                    <Badge className="no-default-hover-elevate no-default-active-elevate border-0 text-[8px] font-bold ml-auto" style={{ backgroundColor: `${m.color}18`, color: m.color }}>
                      {gaugeGrade === "Needs Work" ? "NW" : gaugeGrade}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </motion.div>

      {/* Competitor Insights — actual component */}
      <CompetitorInsights
        competitors={DEMO_COMPETITORS}
        address={DEMO.address}
        cleanbiScore={DEMO.score}
      />

      {/* CTA */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
        <Card className="border-0 overflow-hidden shadow-xl"
          style={{ background: "linear-gradient(135deg, #09152B 0%, #0f1d35 50%, #162544 100%)" }}>
          <CardContent className="p-6 sm:p-8 text-center">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4"
              style={{ backgroundColor: "rgba(200,166,97,0.12)", border: "1px solid rgba(200,166,97,0.2)" }}>
              <Sparkles className="h-5 w-5 text-[#C8A661]" />
            </div>
            <h3 className="font-bold text-white text-lg mb-2">Ready to Grade Your Location?</h3>
            <p className="text-white/50 text-sm mb-4 max-w-md mx-auto leading-relaxed">
              Professional site consultants charge $3,000 to $7,000 for this level of analysis. Get the same depth from 6 institutional data sources in seconds.
            </p>

            <div className="flex items-center justify-center gap-4 py-2 mb-4 flex-wrap">
              <div className="text-center">
                <p className="text-xs text-white/30 uppercase tracking-wider">Consultant</p>
                <p className="text-base font-bold text-white/30 line-through">$5,000</p>
              </div>
              <div className="w-px h-7 bg-white/10" />
              <div className="text-center">
                <p className="text-xs text-[#C8A661] uppercase tracking-wider font-bold">CLEANBI</p>
                <p className="text-xl font-black text-white">Free Grade</p>{/* copy-guard-ok: intentional demo-UI label showing the product tier name */}
              </div>
              <div className="w-px h-7 bg-white/10" />
              <div className="text-center">
                <p className="text-xs text-white/30 uppercase tracking-wider">Full Report</p>
                <p className="text-base font-bold text-white">$49</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button
                className="font-bold shadow-lg"
                style={{ backgroundColor: "#C8A661", color: "#09152B" }}
                onClick={() => {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                  setTimeout(() => {
                    const input = document.querySelector('[data-testid="input-cleanbi-address"]') as HTMLInputElement;
                    if (input) input.focus();
                  }, 500);
                }}
                data-testid="button-demo-try-own"
              >
                <MapPin className="h-4 w-4 mr-2" /> Grade My Address
              </Button>
              <span className="text-white/25 text-xs">or try:</span>
              {[
                { label: "Houston, TX", addr: "3200 Westheimer Rd, Houston, TX" },
                { label: "Seattle, WA", addr: "1500 NW Market St, Seattle, WA" },
                { label: "Phoenix, AZ", addr: "2100 E Camelback Rd, Phoenix, AZ" },
              ].map((city) => (
                <Button
                  key={city.label}
                  variant="outline"
                  size="sm"
                  className="border-white/10 text-white/60"
                  onClick={() => onTryAddress(city.addr)}
                  data-testid={`button-demo-sample-${city.label.split(",")[0].toLowerCase()}`}
                >
                  {city.label}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
