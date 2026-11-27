import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eye, Satellite, Building2, ExternalLink, Navigation, Star,
  Loader2, MapPin, Crosshair, TrendingUp, AlertTriangle,
  Shield, ChevronDown, ChevronUp, BarChart3, ArrowUpRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LazyGoogleMapsProvider } from "@/components/maps/LazyGoogleMapsProvider";
import { Map as GoogleMap, Marker, InfoWindow, useMap, useMapsLibrary } from "@vis.gl/react-google-maps";

// ─── Types ────────────────────────────────────────────────────────────────────

type MapView = "street" | "aerial" | "competition";
type SortKey = "distance" | "rating" | "threat";

interface Competitor {
  id: string;
  name: string;
  lat: number;
  lng: number;
  rating: number;
  reviewCount: number;
  distance: number;
}

interface MapIntelligenceHubProps {
  address: string;
  lat: number;
  lng: number;
  competitors: Competitor[];
  cleanbiScore: number;
  grade: string;
  onAnalyzeAddress?: (address: string) => void;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const GRADE_COLORS: Record<string, string> = {
  A: "#22C55E", B: "#A3E635", C: "#FBBF24", "Needs Work": "#C8A661",
};

// ─── Threat scoring (0–100, higher = bigger threat to your business) ─────────

function threatScore(competitor: Competitor): number {
  // Distance component: closer = more threatening (max 60 pts at 0 miles)
  const distanceScore = Math.max(0, 60 - competitor.distance * 20);
  // Rating component: higher-rated = more threatening (max 40 pts at 5.0 stars)
  const ratingScore = competitor.rating > 0 ? (competitor.rating / 5) * 40 : 20;
  return Math.round(distanceScore + ratingScore);
}

function threatLabel(score: number): { label: string; color: string; bg: string } {
  if (score >= 70) return { label: "High Threat", color: "#EF4444", bg: "rgba(239,68,68,0.12)" };
  if (score >= 45) return { label: "Moderate", color: "#F59E0B", bg: "rgba(245,158,11,0.12)" };
  return { label: "Low Threat", color: "#22C55E", bg: "rgba(34,197,94,0.12)" };
}

// ─── Radius circle overlay ────────────────────────────────────────────────────

function RadiusCircle({ lat, lng, radiusMiles }: { lat: number; lng: number; radiusMiles: number }) {
  const map = useMap();
  const mapsLib = useMapsLibrary("maps");
  const ref = useRef<google.maps.Circle | null>(null);

  useEffect(() => {
    if (!map || !mapsLib) return;
    ref.current?.setMap(null);
    ref.current = new mapsLib.Circle({
      map, center: { lat, lng },
      radius: radiusMiles * 1609.34,
      strokeColor: "#C8A661", strokeOpacity: 0.5, strokeWeight: 1.5,
      fillColor: "#C8A661", fillOpacity: 0.04,
    });
    return () => { ref.current?.setMap(null); };
  }, [map, mapsLib, lat, lng, radiusMiles]);

  return null;
}

// ─── Competition Map (inside APIProvider) ────────────────────────────────────

function CompetitionMap({
  lat, lng, competitors, grade, onAnalyzeAddress,
}: {
  lat: number; lng: number; competitors: Competitor[];
  grade: string; onAnalyzeAddress?: (address: string) => void;
}) {
  const [selected, setSelected] = useState<Competitor | null>(null);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [mapType, setMapType] = useState<"roadmap" | "satellite">("roadmap");

  const handleAnalyze = useCallback((c: Competitor) => {
    if (!onAnalyzeAddress) return;
    setAnalyzingId(c.id);
    onAnalyzeAddress(`${c.lat},${c.lng}`);
    setTimeout(() => setAnalyzingId(null), 4000);
    setSelected(null);
  }, [onAnalyzeAddress]);

  const subjectColor = GRADE_COLORS[grade] || "#C8A661";

  return (
    <div className="relative w-full h-72 sm:h-80">
      <GoogleMap
        defaultCenter={{ lat, lng }}
        defaultZoom={13}
        mapTypeId={mapType}
        disableDefaultUI={false}
        zoomControl={true}
        streetViewControl={false}
        mapTypeControl={false}
        fullscreenControl={true}
        colorScheme="DARK"
        style={{ width: "100%", height: "100%" }}
      >
        <RadiusCircle lat={lat} lng={lng} radiusMiles={3} />

        {/* Subject property */}
        <Marker
          position={{ lat, lng }}
          title="Subject Property"
          zIndex={10}
          icon={{
            path: google.maps.SymbolPath.CIRCLE,
            fillColor: subjectColor,
            fillOpacity: 1,
            strokeColor: "#FFFFFF",
            strokeWeight: 2.5,
            scale: 12,
          }}
        />

        {/* Competitor pins */}
        {competitors.slice(0, 20).map((c, i) => {
          const threat = threatScore(c);
          const { color } = threatLabel(threat);
          return (
            <Marker
              key={c.id}
              position={{ lat: c.lat, lng: c.lng }}
              title={c.name}
              zIndex={selected?.id === c.id ? 9 : 5}
              onClick={() => setSelected(c)}
              label={{
                text: String.fromCharCode(65 + i),
                color: "#FFFFFF",
                fontWeight: "900",
                fontSize: "9px",
              }}
              icon={{
                path: google.maps.SymbolPath.CIRCLE,
                fillColor: color,
                fillOpacity: 1,
                strokeColor: "#FFFFFF",
                strokeWeight: 2,
                scale: 10,
              }}
            />
          );
        })}

        {/* Info window */}
        {selected && (() => {
          const threat = threatScore(selected);
          const tl = threatLabel(threat);
          return (
            <InfoWindow
              position={{ lat: selected.lat, lng: selected.lng }}
              onCloseClick={() => setSelected(null)}
            >
              <div className="p-1 min-w-[190px]">
                <p className="font-bold text-sm text-gray-900 mb-1 leading-snug">{selected.name}</p>
                <div className="flex items-center gap-2 mb-1">
                  <div className="flex items-center gap-0.5">
                    <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                    <span className="text-xs text-gray-600">{selected.rating > 0 ? selected.rating.toFixed(1) : "N/A"}</span>
                    {selected.reviewCount > 0 && <span className="text-xs text-gray-400 ml-0.5">({selected.reviewCount})</span>}
                  </div>
                  <span
                    className="text-xs font-bold px-1.5 py-0.5 rounded"
                    style={{ background: tl.bg, color: tl.color }}
                  >{tl.label}</span>
                </div>
                <p className="text-xs text-gray-500 mb-2">{selected.distance.toFixed(2)} mi away · Threat: {threat}/100</p>
                <div className="flex gap-1.5">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lng}`}
                    target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-gray-600 border border-gray-200 hover:bg-gray-50"
                  >
                    <Navigation className="w-2.5 h-2.5" /> Directions
                  </a>
                  {onAnalyzeAddress && (
                    <button
                      onClick={() => handleAnalyze(selected)}
                      disabled={analyzingId === selected.id}
                      className="flex items-center gap-1 px-2 py-1 rounded text-xs font-bold text-white disabled:opacity-60"
                      style={{ background: "#0A1628" }}
                    >
                      {analyzingId === selected.id
                        ? <><Loader2 className="w-2.5 h-2.5 animate-spin" /> Analyzing…</>
                        : <><Crosshair className="w-2.5 h-2.5" /> CLEANBI</>
                      }
                    </button>
                  )}
                </div>
              </div>
            </InfoWindow>
          );
        })()}
      </GoogleMap>

      {/* Map type toggle */}
      <div className="absolute top-2 right-2">
        <button
          onClick={() => setMapType(t => t === "roadmap" ? "satellite" : "roadmap")}
          className="flex items-center gap-1 px-2 py-1 rounded text-xs font-bold bg-black/70 text-white/80 border border-white/20 hover:border-white/40 transition-colors"
        >
          {mapType === "roadmap" ? <Satellite className="w-3 h-3" /> : <BarChart3 className="w-3 h-3" />}
          {mapType === "roadmap" ? "Satellite" : "Map"}
        </button>
      </div>

      {/* Legend */}
      <div className="absolute bottom-2 left-2 flex items-center gap-2 pointer-events-none">
        <span className="flex items-center gap-1 bg-black/60 rounded px-1.5 py-0.5 text-[9px] text-white/70">
          <span className="w-2 h-2 rounded-full inline-block" style={{ background: subjectColor }} />
          Subject
        </span>
        <span className="flex items-center gap-1 bg-black/60 rounded px-1.5 py-0.5 text-[9px] text-white/70">
          <span className="w-2 h-2 rounded-full inline-block bg-red-500" /> High threat
        </span>
        <span className="flex items-center gap-1 bg-black/60 rounded px-1.5 py-0.5 text-[9px] text-white/70">
          <span className="w-2 h-2 rounded-full inline-block bg-amber-500" /> Moderate
        </span>
        <span className="flex items-center gap-1 bg-black/60 rounded px-1.5 py-0.5 text-[9px] text-white/70">
          <span className="w-2 h-2 rounded-full inline-block bg-green-500" /> Low
        </span>
      </div>
    </div>
  );
}

// ─── Competitor threat table ──────────────────────────────────────────────────

function CompetitorTable({
  competitors, onAnalyze,
}: {
  competitors: Competitor[];
  onAnalyze?: (c: Competitor) => void;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("distance");
  const [sortAsc, setSortAsc] = useState(true);
  const [expanded, setExpanded] = useState(false);

  const sorted = useMemo(() => {
    return [...competitors].sort((a, b) => {
      let diff = 0;
      if (sortKey === "distance") diff = a.distance - b.distance;
      else if (sortKey === "rating") diff = b.rating - a.rating;
      else diff = threatScore(b) - threatScore(a);
      return sortAsc ? diff : -diff;
    });
  }, [competitors, sortKey, sortAsc]);

  const visible = expanded ? sorted : sorted.slice(0, 5);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) { setSortAsc(p => !p); } else { setSortKey(key); setSortAsc(true); }
  };

  const SortIcon = ({ k }: { k: SortKey }) => sortKey === k
    ? (sortAsc ? <ChevronUp className="w-2.5 h-2.5 inline ml-0.5" /> : <ChevronDown className="w-2.5 h-2.5 inline ml-0.5" />)
    : null;

  // Market gap analysis
  const weakCompetitors = competitors.filter(c => c.rating < 3.5 || c.reviewCount < 20);
  const avgThreat = competitors.length > 0
    ? Math.round(competitors.reduce((s, c) => s + threatScore(c), 0) / competitors.length)
    : 0;
  const marketOpportunity = avgThreat < 40 ? "Strong" : avgThreat < 60 ? "Moderate" : "Challenging";
  const marketColor = avgThreat < 40 ? "#22C55E" : avgThreat < 60 ? "#FBBF24" : "#EF4444";

  return (
    <div className="space-y-3">
      {/* Market intelligence summary */}
      <div className="grid grid-cols-3 gap-2">
        <div className="p-2.5 rounded-lg border border-white/[0.06] text-center" style={{ background: "#0D1F3C" }}>
          <p className="text-base font-black text-white">{competitors.length}</p>
          <p className="text-[9px] text-white/35 uppercase tracking-wider">Total</p>
        </div>
        <div className="p-2.5 rounded-lg border border-white/[0.06] text-center" style={{ background: "#0D1F3C" }}>
          <p className="text-base font-black" style={{ color: marketColor }}>{marketOpportunity}</p>
          <p className="text-[9px] text-white/35 uppercase tracking-wider">Market</p>
        </div>
        <div className="p-2.5 rounded-lg border border-white/[0.06] text-center" style={{ background: "#0D1F3C" }}>
          <p className="text-base font-black text-white">{weakCompetitors.length}</p>
          <p className="text-[9px] text-white/35 uppercase tracking-wider">Weak Rivals</p>
        </div>
      </div>

      {/* Table */}
      {competitors.length > 0 && (
        <div className="rounded-lg overflow-hidden border border-white/[0.06]">
          {/* Header */}
          <div className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-0 border-b border-white/[0.06]" style={{ background: "#061222" }}>
            <button onClick={() => handleSort("distance")} className="px-3 py-2 text-[9px] font-bold uppercase tracking-wider text-white/40 text-left hover:text-white/60 transition-colors">
              Competitor <SortIcon k="distance" />
            </button>
            <button onClick={() => handleSort("distance")} className="px-2 py-2 text-[9px] font-bold uppercase tracking-wider text-white/40 hover:text-white/60 transition-colors whitespace-nowrap">
              Dist <SortIcon k="distance" />
            </button>
            <button onClick={() => handleSort("rating")} className="px-2 py-2 text-[9px] font-bold uppercase tracking-wider text-white/40 hover:text-white/60 transition-colors">
              ★ <SortIcon k="rating" />
            </button>
            <button onClick={() => handleSort("threat")} className="px-2 py-2 text-[9px] font-bold uppercase tracking-wider text-white/40 hover:text-white/60 transition-colors whitespace-nowrap">
              Threat <SortIcon k="threat" />
            </button>
            <div className="px-2 py-2 text-[9px] font-bold uppercase tracking-wider text-white/40 text-center">
              Act
            </div>
          </div>

          {/* Rows */}
          {visible.map((c, i) => {
            const threat = threatScore(c);
            const tl = threatLabel(threat);
            const letter = String.fromCharCode(65 + sorted.findIndex(x => x.id === c.id));
            return (
              <div
                key={c.id}
                className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-0 border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors"
                style={{ background: "#0A1628" }}
              >
                <div className="px-3 py-2.5 flex items-center gap-2 min-w-0">
                  <span
                    className="w-4 h-4 rounded-full text-[8px] font-black flex items-center justify-center shrink-0"
                    style={{ background: tl.color + "33", color: tl.color }}
                  >{letter}</span>
                  <span className="text-xs text-white/70 truncate">{c.name}</span>
                </div>
                <div className="px-2 py-2.5 flex items-center">
                  <span className="text-xs text-white/50 whitespace-nowrap">{c.distance.toFixed(1)}mi</span>
                </div>
                <div className="px-2 py-2.5 flex items-center">
                  <span className="text-xs text-white/70 whitespace-nowrap">
                    {c.rating > 0 ? c.rating.toFixed(1) : "—"}
                  </span>
                </div>
                <div className="px-2 py-2.5 flex items-center">
                  <span
                    className="text-[9px] font-bold px-1.5 py-0.5 rounded whitespace-nowrap"
                    style={{ background: tl.bg, color: tl.color }}
                  >{threat}</span>
                </div>
                <div className="px-2 py-2.5 flex items-center justify-center">
                  {onAnalyze && (
                    <button
                      onClick={() => onAnalyze(c)}
                      className="w-5 h-5 rounded flex items-center justify-center text-white/30 hover:text-[#C8A661] hover:bg-white/[0.05] transition-colors"
                      title="Run CLEANBI on this competitor"
                    >
                      <Crosshair className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Show more / less */}
      {competitors.length > 5 && (
        <button
          onClick={() => setExpanded(p => !p)}
          className="w-full py-2 text-xs font-medium text-white/40 hover:text-white/60 transition-colors flex items-center justify-center gap-1"
        >
          {expanded
            ? <><ChevronUp className="w-3 h-3" /> Show less</>
            : <><ChevronDown className="w-3 h-3" /> Show all {competitors.length} competitors</>
          }
        </button>
      )}

      {/* Market gap alert */}
      {weakCompetitors.length >= 2 && (
        <div className="rounded-lg p-3 border border-green-500/20 bg-green-500/[0.06] flex items-start gap-2">
          <TrendingUp className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-bold text-green-400">Market Gap Detected</p>
            <p className="text-xs text-white/50 mt-0.5">
              {weakCompetitors.length} nearby competitors have low ratings or minimal reviews — opportunity to dominate with a well-run operation.
            </p>
          </div>
        </div>
      )}

      {avgThreat >= 65 && (
        <div className="rounded-lg p-3 border border-amber-500/20 bg-amber-500/[0.06] flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-bold text-amber-400">Competitive Market</p>
            <p className="text-xs text-white/50 mt-0.5">
              Strong competitors nearby. Success here requires premium equipment, superior customer experience, and aggressive pricing.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function MapIntelligenceHub({
  address, lat, lng, competitors, cleanbiScore, grade, onAnalyzeAddress,
}: MapIntelligenceHubProps) {
  const [activeView, setActiveView] = useState<MapView>("street");
  const [tableAnalyzingId, setTableAnalyzingId] = useState<string | null>(null);
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  const streetViewUrl = apiKey
    ? `https://maps.googleapis.com/maps/api/streetview?size=640x400&location=${lat},${lng}&fov=90&heading=235&pitch=10&key=${apiKey}`
    : null;

  const aerialUrl = apiKey
    ? `https://maps.googleapis.com/maps/api/staticmap?center=${lat},${lng}&zoom=17&size=640x400&scale=2&maptype=satellite&markers=color:0xC8A661|${lat},${lng}&key=${apiKey}`
    : null;

  const handleTableAnalyze = useCallback((c: Competitor) => {
    if (!onAnalyzeAddress) return;
    setTableAnalyzingId(c.id);
    onAnalyzeAddress(`${c.lat},${c.lng}`);
    setTimeout(() => setTableAnalyzingId(null), 4000);
  }, [onAnalyzeAddress]);

  const closeCompetitors = competitors.filter(c => c.distance <= 1);
  const avgRating = competitors.length > 0
    ? (competitors.reduce((s, c) => s + (c.rating || 0), 0) / competitors.length).toFixed(1)
    : "N/A";
  const highestRated = competitors.length > 0
    ? competitors.reduce((best, c) => c.rating > best.rating ? c : best)
    : null;

  const views = [
    { id: "street" as MapView, label: "Street View", icon: Eye },
    { id: "aerial" as MapView, label: "Aerial / Satellite", icon: Satellite },
    { id: "competition" as MapView, label: "Competition Map", icon: Building2 },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
      <Card className="border-0 overflow-hidden shadow-xl" style={{ background: "#0D1F3C" }}>
        <CardContent className="p-0">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.07]">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded flex items-center justify-center" style={{ background: "#C8A661" }}>
                <Navigation className="h-2.5 w-2.5 text-[#0A1628]" />
              </div>
              <span className="text-xs font-black tracking-wider uppercase text-[#C8A661]">Map Intelligence Hub</span>
            </div>
            <div className="flex items-center gap-0.5">
              {views.map(v => (
                <button
                  key={v.id}
                  onClick={() => setActiveView(v.id)}
                  data-testid={`button-map-view-${v.id}`}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-bold tracking-wide transition-all ${
                    activeView === v.id
                      ? "bg-[#C8A661] text-[#0A1628]"
                      : "text-white/45 hover:text-white/70 hover:bg-white/[0.05]"
                  }`}
                >
                  <v.icon className="h-3 w-3" />
                  <span className="hidden md:inline">{v.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* View panels */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              {/* Street View */}
              {activeView === "street" && (
                <div className="relative">
                  {streetViewUrl ? (
                    <>
                      <img
                        src={streetViewUrl}
                        alt={`Street view of ${address}`}
                        className="w-full h-72 sm:h-80 object-cover"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#09152B] via-transparent to-transparent pointer-events-none" />
                      <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                        <div>
                          <p className="text-xs font-bold text-white/90 truncate max-w-[240px]">{address}</p>
                          <p className="text-xs text-white/40 mt-0.5">Street-level view · Static imagery</p>
                        </div>
                        <a
                          href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`}
                          target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-black/50 border border-white/20 text-white/70 text-xs font-medium hover:border-white/40 transition-colors"
                        >
                          <ArrowUpRight className="w-3 h-3" /> Live View
                        </a>
                      </div>
                    </>
                  ) : (
                    <div className="h-72 flex flex-col items-center justify-center gap-2 text-white/30">
                      <Eye className="w-8 h-8 opacity-30" />
                      <p className="text-sm">Street view unavailable</p>
                    </div>
                  )}
                </div>
              )}

              {/* Aerial */}
              {activeView === "aerial" && (
                <div className="relative">
                  {aerialUrl ? (
                    <>
                      <img
                        src={aerialUrl}
                        alt={`Aerial view of ${address}`}
                        className="w-full h-72 sm:h-80 object-cover"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#09152B] via-transparent to-transparent pointer-events-none" />
                      <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                        <div>
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <Satellite className="h-3.5 w-3.5 text-[#C8A661]" />
                            <span className="text-xs font-bold tracking-wider uppercase text-[#C8A661]">Satellite Imagery</span>
                          </div>
                          <p className="text-xs text-white/40">Overhead view of property & surroundings</p>
                        </div>
                        <div className="flex gap-1.5">
                          <a
                            href={`https://www.google.com/maps/@${lat},${lng},300m/data=!3m1!1e3`}
                            target="_blank" rel="noopener noreferrer"
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-black/50 border border-white/20 text-white/70 text-xs font-medium hover:border-white/40 transition-colors"
                          >
                            <ExternalLink className="w-3 h-3" /> Open Full
                          </a>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="h-72 flex flex-col items-center justify-center gap-2 text-white/30">
                      <Satellite className="w-8 h-8 opacity-30" />
                      <p className="text-sm">Aerial view unavailable</p>
                    </div>
                  )}
                </div>
              )}

              {/* Competition Map */}
              {activeView === "competition" && (
                <LazyGoogleMapsProvider>
                  <CompetitionMap
                    lat={lat} lng={lng}
                    competitors={competitors}
                    grade={grade}
                    onAnalyzeAddress={onAnalyzeAddress}
                  />
                </LazyGoogleMapsProvider>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Quick stats bar */}
          <div className="grid grid-cols-4 gap-0 border-t border-white/[0.06]">
            <div className="p-3 text-center border-r border-white/[0.06]">
              <p className="text-lg font-black text-white">{competitors.length}</p>
              <p className="text-[9px] text-white/35 uppercase tracking-wider">Competitors</p>
            </div>
            <div className="p-3 text-center border-r border-white/[0.06]">
              <p className="text-lg font-black text-white">{closeCompetitors.length}</p>
              <p className="text-[9px] text-white/35 uppercase tracking-wider">Within 1mi</p>
            </div>
            <div className="p-3 text-center border-r border-white/[0.06]">
              <p className="text-lg font-black text-white">{avgRating}</p>
              <p className="text-[9px] text-white/35 uppercase tracking-wider">Avg Rating</p>
            </div>
            <div className="p-3 text-center">
              <p className="text-lg font-black" style={{ color: highestRated?.rating ? "#EF4444" : "#C8A661" }}>
                {highestRated?.rating.toFixed(1) || "—"}
              </p>
              <p className="text-[9px] text-white/35 uppercase tracking-wider">Top Rival</p>
            </div>
          </div>

          {/* Competitor threat table (always visible) */}
          {competitors.length > 0 && (
            <div className="px-4 pb-4 pt-3 border-t border-white/[0.06] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-white/50 uppercase tracking-wider">Competitive Intelligence</span>
                {onAnalyzeAddress && (
                  <span className="text-xs text-white/30">Click ⊕ to run CLEANBI on any rival</span>
                )}
              </div>
              <CompetitorTable
                competitors={competitors}
                onAnalyze={onAnalyzeAddress ? handleTableAnalyze : undefined}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
