import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { SEO } from "@/components/SEO";
import { useAuth } from "@/hooks/useAuth";
import { useUsageQuota } from "@/hooks/useUsageQuota";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useQuery } from "@tanstack/react-query";
import { LazyGoogleMapsProvider } from "@/components/maps/LazyGoogleMapsProvider";
import {
  Map as GoogleMap, Marker, InfoWindow,
  useMap, useMapsLibrary,
} from "@vis.gl/react-google-maps";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Search, MapPin, Star, Loader2, X, ChevronRight,
  Satellite, Map as MapIcon, Navigation, Lock,
  Building2, TrendingUp, Crosshair, ZoomIn,
  BarChart3, ExternalLink, Bookmark, BookmarkCheck,
  History, Filter, Users, DollarSign, Footprints,
  ChevronDown, ChevronLeft, ArrowUpRight, Layers,
  Target, AlertCircle, CheckCircle2, MapPinned,
  GitCompareArrows, Shield, Sparkles, Crown, Store,
  FileText, Eye, Phone, Globe, Clock, Wifi,
  WashingMachine, Wind, CreditCard, Tag,
  BadgeCheck, Share2, CircleDot, LocateFixed,
  UserCheck, Edit2, Zap, Flame, Film,
} from "lucide-react";
import logoSquare from "@assets/wbh-icon-square.png";
import { useCompare, CompareBar, CompareView } from "@/components/cleanbi/CompareBar";
import { AnonymousLockOverlay } from "@/components/cleanbi/AnonymousLockOverlay";
import { DriveTimeIsochrones } from "@/components/maps/DriveTimeIsochrones";
import { CleanbiHeatmapLayer } from "@/components/maps/CleanbiHeatmapLayer";
import { MapStoryMode, type StoryStop } from "@/components/maps/MapStoryMode";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getOpenStatus(hours: Record<string, string> | null | undefined, is24h?: boolean): { isOpen: boolean | null; label: string; color: string } {
  if (is24h) return { isOpen: true, label: "Open 24 Hours", color: "#22C55E" };
  if (!hours || Object.keys(hours).length === 0) return { isOpen: null, label: "", color: "" };

  const days = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const now = new Date();
  const dayKey = days[now.getDay()];
  const todayHours = hours[dayKey] || hours[dayKey.charAt(0).toUpperCase() + dayKey.slice(1)];

  if (!todayHours || todayHours.toLowerCase() === "closed") {
    return { isOpen: false, label: "Closed Today", color: "#EF4444" };
  }

  const match = todayHours.match(/(\d{1,2}):?(\d{2})?\s*(am|pm)?\s*[-–]\s*(\d{1,2}):?(\d{2})?\s*(am|pm)?/i);
  if (!match) return { isOpen: null, label: todayHours, color: "#C8A661" };

  return { isOpen: null, label: `Today: ${todayHours}`, color: "#C8A661" };
}

const AMENITY_ICONS: Record<string, typeof Wifi> = {
  WiFi: Wifi, TV: Eye, Parking: MapPin, AC: Wind,
};

function getDataFreshness(updatedAt: string | null | undefined): { label: string; color: string; level: "fresh" | "aging" | "stale" } | null {
  if (!updatedAt) return null;
  const updated = new Date(updatedAt);
  if (isNaN(updated.getTime())) return null;
  const now = new Date();
  const diffMs = now.getTime() - updated.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 1) {
    return { label: "Verified today", color: "#22C55E", level: "fresh" };
  } else if (diffDays < 30) {
    return { label: `Verified ${diffDays}d ago`, color: "#22C55E", level: "fresh" };
  } else if (diffDays < 90) {
    const months = Math.floor(diffDays / 30);
    return { label: `Verified ${months}mo ago`, color: "#FBBF24", level: "aging" };
  } else {
    const months = Math.floor(diffDays / 30);
    return { label: `Verified ${months}mo ago`, color: "#9CA3AF", level: "stale" };
  }
}

// ─── Types ───────────────────────────────────────────────────────────────────

interface MapLaundromat {
  id: string;
  name: string;
  lat: number;
  lng: number;
  rating: number;
  reviewCount: number;
  address: string;
  city?: string;
  state?: string;
  source: "db" | "places";
  placeId?: string;
  phone?: string | null;
  website?: string | null;
  hoursOfOperation?: Record<string, string> | null;
  is24Hours?: boolean;
  amenities?: string[] | null;
  services?: string[] | null;
  paymentMethods?: string[] | null;
  washerCount?: number | null;
  dryerCount?: number | null;
  equipmentBrand?: string | null;
  hasLargeMachines?: boolean;
  priceRangeWash?: string | null;
  priceRangeDry?: string | null;
  washAndFoldPrice?: string | null;
  featuredImage?: string | null;
  description?: string | null;
  claimed?: boolean;
  verified?: boolean;
  updatedAt?: string | null;
}

interface CompetitorDetail {
  id: string;
  name: string;
  lat: number;
  lng: number;
  rating: number;
  reviewCount: number;
  distance: number;
  priceLevel?: number;
}

interface CleanbiAnalysis {
  grade: string;
  cleanbiScore: number;
  address: string;
  lat: number;
  lng: number;
  opportunityLevel?: string;
  medianIncome?: number;
  populationDensity?: number;
  competitorCount?: number;
  walkScore?: number;
  walkDescription?: string;
  transitScore?: number;
  transitDescription?: string;
  bikeScore?: number;
  bikeDescription?: string;
  trafficScore?: number;
  competitors?: CompetitorDetail[];
  deepIntelligence?: {
    laundryDemandIndex?: number;
    vacancyRate?: number;
    renterPercentage?: number;
    householdSize?: number;
    povertyRate?: number;
    medianAge?: number;
    growthScore?: {
      totalPermits?: number;
      newConstructionPermits?: number;
      homeValueChange1Yr?: number;
      homeValueChange5Yr?: number;
      score?: number;
    };
    marketScores?: {
      demographicPowerScore?: number;
      laundryDemandIndex?: number;
    };
    competitorInsights?: {
      totalCompetitors?: number;
      avgRating?: number;
      nearestDistance?: number;
      lowRatedCount?: number;
      marketSaturation?: string;
    };
    propertyIntelligence?: {
      assessedValue?: number;
      yearBuilt?: number;
      buildingSqFt?: number;
      zoning?: string;
      motivatedSellerScore?: number;
      hasLiens?: boolean;
      inForeclosure?: boolean;
    };
  };
  lockedFieldCount?: number;
  dataQuality?: {
    overallConfidence?: number;
    sourcesUsed?: string[];
  };
  locationIntelligence?: {
    locationType?: string;
    locationTypeConfidence?: number;
    locationTypeSignals?: string[];
    matchedLaundromat?: {
      name?: string;
      distance?: number;
      rating?: number;
    };
  };
}

interface SavedLocation {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  grade?: string;
  score?: number;
  savedAt: string;
}

interface RecentAnalysis {
  locationId: string;
  name: string;
  address: string;
  grade: string;
  score: number;
  lat: number;
  lng: number;
  analyzedAt: string;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const GRADE_COLORS: Record<string, string> = {
  A: "#22C55E", B: "#A3E635", C: "#FBBF24", "Needs Work": "#C8A661",
};
const GRADE_BG: Record<string, string> = {
  A: "rgba(34,197,94,0.12)", B: "rgba(163,230,53,0.12)",
  C: "rgba(251,191,36,0.12)", "Needs Work": "rgba(200,166,97,0.12)",
};
const GRADE_LABELS: Record<string, string> = {
  A: "Excellent Opportunity", B: "Good Opportunity",
  C: "Fair Opportunity", "Needs Work": "Needs Strategic Work",
};
const EBITDA_RANGE: Record<string, string> = {
  A: "4.0x – 5.5x EBITDA", B: "3.0x – 4.0x EBITDA",
  C: "2.0x – 3.0x EBITDA", "Needs Work": "1.5x – 2.0x EBITDA",
};
const OPPORTUNITY_LABELS: Record<string, { label: string; color: string }> = {
  goldmine: { label: "Gold Mine Zone", color: "#22C55E" },
  promising: { label: "High Opportunity", color: "#A3E635" },
  moderate: { label: "Good Potential", color: "#FBBF24" },
  saturated: { label: "Room to Grow", color: "#F59E0B" },
  oversaturated: { label: "Strategic Location", color: "#C8A661" },
};

const CLUSTER_ZOOM_THRESHOLD = 11;
const DEBOUNCE_MS = 500;
const SESSION_CACHE_KEY = "wbh_imap_cache";
const SAVED_KEY = "wbh_map_saved";
const RECENT_KEY = "wbh_map_recent";

// ─── Session Cache ────────────────────────────────────────────────────────────

const CACHE_TTL_MS = 10 * 60 * 1000;
interface CacheEntry { data: MapLaundromat[]; ts: number; }
function getCache(): Record<string, CacheEntry> {
  try { return JSON.parse(sessionStorage.getItem(SESSION_CACHE_KEY) || "{}"); } catch { return {}; }
}
function getCacheEntry(key: string): MapLaundromat[] | null {
  const c = getCache();
  const entry = c[key];
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) { delete c[key]; try { sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(c)); } catch {} return null; }
  return entry.data;
}
function setCache(key: string, data: MapLaundromat[]) {
  try {
    const c = getCache();
    c[key] = { data, ts: Date.now() };
    const keys = Object.keys(c);
    if (keys.length > 40) {
      const sorted = keys.sort((a, b) => (c[a]?.ts || 0) - (c[b]?.ts || 0));
      sorted.slice(0, keys.length - 30).forEach(k => delete c[k]);
    }
    sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(c));
  } catch {}
}
function boundsKey(n: number, s: number, e: number, w: number) {
  return `${n.toFixed(2)},${s.toFixed(2)},${e.toFixed(2)},${w.toFixed(2)}`;
}

// ─── Saved / Recent helpers ───────────────────────────────────────────────────

function getSaved(): SavedLocation[] {
  try { return JSON.parse(localStorage.getItem(SAVED_KEY) || "[]"); } catch { return []; }
}
function saveLocation(loc: SavedLocation) {
  const list = getSaved().filter(x => x.id !== loc.id);
  localStorage.setItem(SAVED_KEY, JSON.stringify([loc, ...list].slice(0, 50)));
}
function unsaveLocation(id: string) {
  localStorage.setItem(SAVED_KEY, JSON.stringify(getSaved().filter(x => x.id !== id)));
}

function getRecent(): RecentAnalysis[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); } catch { return []; }
}
function addRecent(r: RecentAnalysis) {
  const list = getRecent().filter(x => x.locationId !== r.locationId);
  localStorage.setItem(RECENT_KEY, JSON.stringify([r, ...list].slice(0, 20)));
}

// ─── Professional Map Pin SVG Icons ──────────────────────────────────────────

const pinSvgCache = new Map<string, string>();

function createPinSvg(fillColor: string, strokeColor: string, scale: number = 1, glow: boolean = false): string {
  const key = `pin:${fillColor}:${strokeColor}:${scale}:${glow}`;
  if (pinSvgCache.has(key)) return pinSvgCache.get(key)!;
  const w = Math.round(32 * scale);
  const h = Math.round(42 * scale);
  const cx = w / 2;
  const headR = w * 0.38;
  const dotR = headR * 0.35;
  const shadowBlur = glow ? 3 : 1.5;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><filter id="ds"><feDropShadow dx="0" dy="1" stdDeviation="${shadowBlur}" flood-color="#000" flood-opacity="${glow ? 0.5 : 0.35}"/></filter>${glow ? `<filter id="gl"><feGaussianBlur stdDeviation="3" result="b"/><feFlood flood-color="${fillColor}" flood-opacity="0.5"/><feComposite in2="b" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>` : ''}<radialGradient id="rg" cx="35%" cy="35%"><stop offset="0%" stop-color="#fff" stop-opacity="0.25"/><stop offset="100%" stop-color="#000" stop-opacity="0.1"/></radialGradient></defs><path d="M${cx} ${h - 1}C${cx - 1} ${h * 0.7} 1.5 ${headR * 1.6} 1.5 ${headR + 1.5}A${headR - 0.5} ${headR - 0.5} 0 1 1 ${w - 1.5} ${headR + 1.5}C${w - 1.5} ${headR * 1.6} ${cx + 1} ${h * 0.7} ${cx} ${h - 1}Z" fill="${fillColor}" stroke="${strokeColor}" stroke-width="1.5" filter="url(#ds)"${glow ? ' style="filter:url(#gl)"' : ''}/><path d="M${cx} ${h - 1}C${cx - 1} ${h * 0.7} 1.5 ${headR * 1.6} 1.5 ${headR + 1.5}A${headR - 0.5} ${headR - 0.5} 0 1 1 ${w - 1.5} ${headR + 1.5}C${w - 1.5} ${headR * 1.6} ${cx + 1} ${h * 0.7} ${cx} ${h - 1}Z" fill="url(#rg)"/><circle cx="${cx}" cy="${headR + 1.5}" r="${dotR}" fill="${strokeColor}"/></svg>`;
  const url = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  pinSvgCache.set(key, url);
  return url;
}

const clusterSvgCache = new Map<string, string>();

function createClusterSvg(count: number, fillColor: string, borderColor: string, size: number): string {
  const key = `cl:${fillColor}:${borderColor}:${size}`;
  if (clusterSvgCache.has(key)) return clusterSvgCache.get(key)!;
  const r = size / 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><defs><filter id="cs"><feDropShadow dx="0" dy="1" stdDeviation="3" flood-color="#000" flood-opacity="0.4"/></filter><radialGradient id="cg" cx="40%" cy="35%"><stop offset="0%" stop-color="#fff" stop-opacity="0.2"/><stop offset="100%" stop-color="#000" stop-opacity="0.15"/></radialGradient></defs><circle cx="${r}" cy="${r}" r="${r - 2}" fill="${fillColor}" stroke="${borderColor}" stroke-width="2.5" filter="url(#cs)"/><circle cx="${r}" cy="${r}" r="${r - 2}" fill="url(#cg)"/><circle cx="${r}" cy="${r}" r="${r * 0.7}" fill="none" stroke="${borderColor}" stroke-width="0.8" opacity="0.25"/></svg>`;
  const url = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  clusterSvgCache.set(key, url);
  return url;
}

function getClusterColor(count: number): { fill: string; border: string } {
  if (count > 500) return { fill: "#D4403A", border: "#FFF" };
  if (count > 200) return { fill: "#E8913A", border: "#FFF" };
  if (count > 50) return { fill: "#C8A661", border: "#FFF" };
  if (count > 10) return { fill: "#2BB5B2", border: "#FFF" };
  return { fill: "#3DCCC7", border: "#FFF" };
}

// ─── Clustering ───────────────────────────────────────────────────────────────

interface Cluster {
  lat: number;
  lng: number;
  count: number;
  items: MapLaundromat[];
}

function clusterMarkers(markers: MapLaundromat[], zoom: number): { clusters: Cluster[]; singles: MapLaundromat[] } {
  if (zoom >= 13) return { clusters: [], singles: markers };
  const cellDeg = 180 / Math.pow(2, zoom + 1);
  const grid = new Map<string, MapLaundromat[]>();
  for (const m of markers) {
    const key = `${Math.floor(m.lat / cellDeg)},${Math.floor(m.lng / cellDeg)}`;
    const arr = grid.get(key) || [];
    arr.push(m);
    grid.set(key, arr);
  }
  const clusters: Cluster[] = [];
  const singles: MapLaundromat[] = [];
  for (const items of grid.values()) {
    if (items.length === 1) { singles.push(items[0]); continue; }
    clusters.push({
      lat: items.reduce((s, m) => s + m.lat, 0) / items.length,
      lng: items.reduce((s, m) => s + m.lng, 0) / items.length,
      count: items.length,
      items,
    });
  }
  return { clusters, singles };
}

// ─── Revenue estimate from score ─────────────────────────────────────────────

function estimateRevenue(score: number): { min: number; max: number } {
  const base = 4000 + (score / 100) * 16000;
  return { min: Math.round(base * 0.8 / 1000) * 1000, max: Math.round(base * 1.2 / 1000) * 1000 };
}

// ─── Sub-components ──────────────────────────────────────────────────────────

// ─── MapLayer (inside APIProvider) ───────────────────────────────────────────

function MapLayer({
  onSelect, mapTypeId, setMapTypeId, onZoomChange, onCountChange, navigateToRef, mapMode,
  initialSearch, initialGeo, onSearchComplete,
  isochroneTarget, showIsochrones, onCloseIsochrones,
  showCleanbiHeatmap, onCloseCleanbiHeatmap,
  storyTarget, showStory, onCloseStory,
}: {
  onSelect: (loc: MapLaundromat) => void;
  mapTypeId: string; setMapTypeId: (t: string) => void;
  onZoomChange: (z: number) => void;
  onCountChange: (n: number) => void;
  navigateToRef: React.MutableRefObject<((lat: number, lng: number, zoom?: number) => void) | null>;
  mapMode: "locator" | "analysis";
  initialSearch?: string | null;
  initialGeo?: boolean;
  onSearchComplete?: () => void;
  isochroneTarget?: { lat: number; lng: number } | null;
  showIsochrones?: boolean;
  onCloseIsochrones?: () => void;
  showCleanbiHeatmap?: boolean;
  onCloseCleanbiHeatmap?: () => void;
  storyTarget?: MapLaundromat | null;
  showStory?: boolean;
  onCloseStory?: () => void;
}) {
  interface ServerCluster { lat: number; lng: number; count: number; avg_rating: number; }
  const map = useMap();
  const placesLib = useMapsLibrary("places");
  const [laundromats, setLaundromats] = useState<MapLaundromat[]>([]);
  const [serverClusters, setServerClusters] = useState<ServerCluster[]>([]);

  // Story-mode stops — built from the subject + 3 nearest competitors in
  // the current viewport. Memoized so MapLayer's frequent re-renders don't
  // recompute the haversine sort every paint.
  const storyStops: StoryStop[] = useMemo(() => {
    if (!storyTarget) return [];
    const dist = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
      const dLat = a.lat - b.lat;
      const dLng = a.lng - b.lng;
      return dLat * dLat + dLng * dLng; // squared, monotonic — fine for sort
    };
    const competitors = laundromats
      .filter((l) => l.id !== storyTarget.id && l.lat && l.lng)
      .map((l) => ({ l, d: dist(storyTarget, l) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 3)
      .map((x) => x.l);

    const subjectName = storyTarget.name || "this address";
    const stops: StoryStop[] = [
      {
        lat: storyTarget.lat, lng: storyTarget.lng, zoom: 11,
        title: "The market",
        body: `Zoom out — here's the competitive landscape around ${subjectName}.`,
        holdMs: 3200,
      },
      {
        lat: storyTarget.lat, lng: storyTarget.lng, zoom: 16,
        title: subjectName,
        body: `This is the subject location. ${competitors.length} competitors are within range.`,
        holdMs: 3500,
      },
    ];
    competitors.forEach((c, i) => {
      stops.push({
        lat: c.lat, lng: c.lng, zoom: 17,
        title: `Competitor ${i + 1}: ${c.name || "Nearby laundromat"}`,
        body: c.rating
          ? `${c.rating.toFixed(1)}★ on Google${c.reviewCount ? ` from ${c.reviewCount.toLocaleString()} reviews` : ""}.`
          : "No public review signal — soft target.",
        holdMs: 3500,
      });
    });
    stops.push({
      lat: storyTarget.lat, lng: storyTarget.lng, zoom: 14,
      title: "Take the score with you",
      body: "Run the full 17-factor CLEANBI report on this address to see the opportunity in numbers.",
      holdMs: 4500,
    });
    return stops;
  }, [storyTarget, laundromats]);

  const [selected, setSelected] = useState<MapLaundromat | null>(null);
  const [zoom, setZoom] = useState(13);
  const [isLoading, setIsLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);

  const initialSearchHandled = useRef(false);

  useEffect(() => {
    if (!map || !placesLib || !searchInputRef.current) return;
    autocompleteRef.current = new placesLib.Autocomplete(searchInputRef.current, {
      types: ["geocode"],
      fields: ["geometry", "formatted_address", "name"],
    });
    autocompleteRef.current.addListener("place_changed", () => {
      const place = autocompleteRef.current?.getPlace();
      if (place?.geometry?.location) {
        map.panTo(place.geometry.location);
        map.setZoom(14);
        if (searchInputRef.current) searchInputRef.current.value = place.formatted_address || place.name || "";
      }
    });
  }, [map, placesLib]);

  useEffect(() => {
    if (!map || !placesLib || initialSearchHandled.current) return;
    if (initialSearch) {
      initialSearchHandled.current = true;
      const geocoder = new google.maps.Geocoder();
      geocoder.geocode({ address: initialSearch }, (results, status) => {
        if (status === "OK" && results && results[0]) {
          const loc = results[0].geometry.location;
          map.panTo(loc);
          map.setZoom(14);
          if (searchInputRef.current) searchInputRef.current.value = results[0].formatted_address || initialSearch;
        }
        onSearchComplete?.();
      });
    } else if (initialGeo) {
      initialSearchHandled.current = true;
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            map.panTo({ lat: pos.coords.latitude, lng: pos.coords.longitude });
            map.setZoom(14);
            onSearchComplete?.();
          },
          () => { onSearchComplete?.(); },
          { enableHighAccuracy: false, timeout: 8000 }
        );
      } else {
        onSearchComplete?.();
      }
    }
  }, [map, placesLib, initialSearch, initialGeo]);

  useEffect(() => {
    if (!map) return;
    navigateToRef.current = (lat: number, lng: number, zoom?: number) => {
      map.panTo({ lat, lng });
      if (zoom) map.setZoom(zoom);
    };
    return () => { navigateToRef.current = null; };
  }, [map, navigateToRef]);

  const load = useCallback(async () => {
    if (!map) return;
    const z = map.getZoom() ?? 0;
    setZoom(z);
    onZoomChange(z);

    const bounds = map.getBounds();
    if (!bounds) return;
    const ne = bounds.getNorthEast(), sw = bounds.getSouthWest();
    const [n, s, e, w] = [ne.lat(), sw.lat(), ne.lng(), sw.lng()];

    if (z < CLUSTER_ZOOM_THRESHOLD) {
      setLaundromats([]);
      setIsLoading(true);
      try {
        const res = await fetch(`/api/laundromats/clusters?north=${n}&south=${s}&east=${e}&west=${w}&zoom=${z}`, { credentials: "include" });
        const data = await res.json();
        const sc = (data.clusters || []).map((c: any) => ({
          lat: parseFloat(c.lat), lng: parseFloat(c.lng),
          count: parseInt(c.count), avg_rating: parseFloat(c.avg_rating || "0"),
        })).filter((c: any) => !isNaN(c.lat) && !isNaN(c.lng));
        setServerClusters(sc);
        const total = sc.reduce((sum: number, c: any) => sum + c.count, 0);
        onCountChange(total);
      } catch (err) { console.error("Cluster load error:", err); }
      finally { setIsLoading(false); }
      return;
    }

    setServerClusters([]);
    const key = boundsKey(n, s, e, w);
    const cached = getCacheEntry(key);
    if (cached) { setLaundromats(cached); onCountChange(cached.length); return; }

    setIsLoading(true);
    try {
      const dbRes = await fetch(`/api/laundromats/bounds?north=${n}&south=${s}&east=${e}&west=${w}&limit=200`, { credentials: "include" });
      const dbData = await dbRes.json();
      const dbLocs: MapLaundromat[] = (dbData.locations || [])
        .map((l: any) => ({
          id: l.id, name: l.name,
          lat: parseFloat(l.latitude), lng: parseFloat(l.longitude),
          rating: parseFloat(l.rating || "0"), reviewCount: l.reviewCount || 0,
          address: l.address, city: l.city, state: l.state,
          source: "db" as const,
          phone: l.phone, website: l.website,
          hoursOfOperation: l.hoursOfOperation, is24Hours: l.is24Hours,
          amenities: l.amenities, services: l.services, paymentMethods: l.paymentMethods,
          washerCount: l.washerCount, dryerCount: l.dryerCount,
          equipmentBrand: l.equipmentBrand, hasLargeMachines: l.hasLargeMachines,
          priceRangeWash: l.priceRangeWash, priceRangeDry: l.priceRangeDry,
          washAndFoldPrice: l.washAndFoldPrice,
          featuredImage: l.featuredImage, description: l.description,
          claimed: l.claimed, verified: l.verified,
          updatedAt: l.updatedAt,
        }))
        .filter((l: MapLaundromat) => l.lat && l.lng && !isNaN(l.lat) && !isNaN(l.lng));

      if (dbLocs.length >= 3) {
        setLaundromats(dbLocs); onCountChange(dbLocs.length);
        setCache(key, dbLocs); setIsLoading(false); return;
      }

      const center = map.getCenter();
      if (!center) { setLaundromats(dbLocs); onCountChange(dbLocs.length); setIsLoading(false); return; }
      const radiusDeg = Math.abs(e - w) / 2;
      const radius = Math.min(Math.round(radiusDeg * 111000), 50000);
      const placesRes = await fetch("/api/intelligence-map/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ lat: center.lat(), lng: center.lng(), radius }),
      });
      const placesData = await placesRes.json();
      const placesLocs: MapLaundromat[] = (placesData.locations || []).map((p: any) => ({
        id: p.placeId || p.id, name: p.name,
        lat: p.lat, lng: p.lng,
        rating: p.rating || 0, reviewCount: p.reviewCount || 0,
        address: p.address, source: "places" as const, placeId: p.placeId,
      })).filter((l: MapLaundromat) => l.lat && l.lng);
      const ids = new Set(dbLocs.map(l => l.id));
      const combined = [...dbLocs, ...placesLocs.filter(l => !ids.has(l.id))];
      setLaundromats(combined); onCountChange(combined.length);
      setCache(key, combined);
    } catch (e) { console.error("Map load error:", e); }
    finally { setIsLoading(false); }
  }, [map, onZoomChange, onCountChange]);

  useEffect(() => {
    if (!map) return;
    const listener = map.addListener("idle", () => {
      clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(load, DEBOUNCE_MS);
    });
    return () => { google.maps.event.removeListener(listener); clearTimeout(debounceRef.current); };
  }, [map, load]);

  const { clusters, singles } = useMemo(() => clusterMarkers(laundromats, zoom), [laundromats, zoom]);

  const handleSingleClick = (loc: MapLaundromat) => {
    setSelected(loc); onSelect(loc);
  };

  const handleClusterClick = (cluster: Cluster) => {
    if (!map) return;
    const bounds = new google.maps.LatLngBounds();
    cluster.items.forEach(i => bounds.extend({ lat: i.lat, lng: i.lng }));
    map.fitBounds(bounds, 60);
  };

  return (
    <div className="relative w-full h-full">
      <GoogleMap
        defaultCenter={{ lat: 39.5, lng: -98.35 }}
        defaultZoom={5}
        mapTypeId={mapTypeId}
        disableDefaultUI={false}
        zoomControl={true}
        streetViewControl={true}
        fullscreenControl={false}
        mapTypeControl={false}
        style={{ width: "100%", height: "100%" }}
        colorScheme="DARK"
      >
        {serverClusters.map((sc, i) => {
          const sz = sc.count > 500 ? 56 : sc.count > 200 ? 48 : sc.count > 50 ? 42 : sc.count > 10 ? 36 : 30;
          const { fill, border } = getClusterColor(sc.count);
          return (
          <Marker
            key={`sc-${i}`}
            position={{ lat: sc.lat, lng: sc.lng }}
            onClick={() => { if (map) { map.panTo({ lat: sc.lat, lng: sc.lng }); map.setZoom(Math.min((map.getZoom() ?? 4) + 3, 14)); } }}
            zIndex={3}
            label={{
              text: sc.count > 999 ? `${(sc.count / 1000).toFixed(1)}k` : String(sc.count),
              color: "#FFFFFF",
              fontWeight: "700",
              fontSize: sc.count > 999 ? "10px" : "11px",
              className: "map-cluster-label",
            }}
            icon={{
              url: createClusterSvg(sc.count, fill, border, sz),
              scaledSize: new google.maps.Size(sz, sz),
              anchor: new google.maps.Point(sz / 2, sz / 2),
              labelOrigin: new google.maps.Point(sz / 2, sz / 2),
            }}
          />
          );
        })}

        {clusters.map((c, i) => {
          const sz = c.count > 50 ? 48 : c.count > 20 ? 40 : 34;
          const { fill, border } = getClusterColor(c.count);
          return (
          <Marker
            key={`cluster-${i}`}
            position={{ lat: c.lat, lng: c.lng }}
            onClick={() => handleClusterClick(c)}
            zIndex={3}
            label={{
              text: c.count > 99 ? "99+" : String(c.count),
              color: "#FFFFFF",
              fontWeight: "700",
              fontSize: "11px",
              className: "map-cluster-label",
            }}
            icon={{
              url: createClusterSvg(c.count, fill, border, sz),
              scaledSize: new google.maps.Size(sz, sz),
              anchor: new google.maps.Point(sz / 2, sz / 2),
              labelOrigin: new google.maps.Point(sz / 2, sz / 2),
            }}
          />
          );
        })}

        {singles.map(loc => {
          const isSelected = selected?.id === loc.id;
          const pinColor = isSelected ? (mapMode === "locator" ? "#2BB5B2" : "#C8A661") : (mapMode === "locator" ? "#2BB5B2" : "#C8A661");
          const pinStroke = isSelected ? "#FFFFFF" : "#0A1628";
          const pinScale = isSelected ? 1.3 : 1;
          return (
          <Marker
            key={loc.id}
            position={{ lat: loc.lat, lng: loc.lng }}
            title={loc.name}
            zIndex={isSelected ? 10 : 5}
            onClick={() => handleSingleClick(loc)}
            icon={{
              url: createPinSvg(pinColor, pinStroke, pinScale, isSelected),
              scaledSize: new google.maps.Size(Math.round(32 * pinScale), Math.round(42 * pinScale)),
              anchor: new google.maps.Point(Math.round(16 * pinScale), Math.round(42 * pinScale)),
            }}
          />
          );
        })}

        {selected && (() => {
          const openStatus = getOpenStatus(selected.hoursOfOperation, selected.is24Hours);
          const freshness = getDataFreshness(selected.updatedAt);
          return (
          <InfoWindow
            position={{ lat: selected.lat, lng: selected.lng }}
            onCloseClick={() => setSelected(null)}
            pixelOffset={[0, -18]}
          >
            <div style={{ padding: "10px 6px 8px", minWidth: 230, maxWidth: 290, fontFamily: "'Inter', -apple-system, sans-serif" }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 6, marginBottom: 4 }}>
                <p style={{ margin: 0, fontWeight: 700, fontSize: 14, color: "#111827", lineHeight: 1.3, letterSpacing: "-0.01em" }}>{selected.name}</p>
                {selected.verified && (
                  <span title="Verified listing" style={{ flexShrink: 0, marginTop: 1 }}><BadgeCheck style={{ width: 15, height: 15, color: "#3B82F6" }} /></span>
                )}
              </div>

              {selected.rating > 0 && (
                <div style={{ display: "flex", alignItems: "center", gap: 2, marginBottom: 5 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", marginRight: 3 }}>{selected.rating.toFixed(1)}</span>
                  {[1,2,3,4,5].map(s => {
                    const filled = s <= Math.floor(selected.rating);
                    const half = !filled && s === Math.ceil(selected.rating) && selected.rating % 1 >= 0.3;
                    return (
                      <Star key={s} style={{
                        width: 12, height: 12,
                        color: filled || half ? "#F59E0B" : "#D1D5DB",
                        fill: filled ? "#F59E0B" : half ? "#F59E0B" : "none",
                        opacity: filled ? 1 : half ? 0.5 : 0.3,
                      }} />
                    );
                  })}
                  {selected.reviewCount > 0 && <span style={{ fontSize: 11, color: "#9CA3AF", marginLeft: 3 }}>({selected.reviewCount.toLocaleString()})</span>}
                </div>
              )}

              <p style={{ margin: "0 0 4px", fontSize: 11, color: "#6B7280", lineHeight: 1.35 }}>{selected.address}{selected.city && selected.state ? `, ${selected.city}, ${selected.state}` : ""}</p>

              <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" as const, marginBottom: 2 }}>
                {openStatus.label && (
                  <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
                    <Clock style={{ width: 11, height: 11, color: openStatus.color }} />
                    <span style={{ fontSize: 11, fontWeight: 600, color: openStatus.color }}>{openStatus.label}</span>
                  </div>
                )}
                {freshness && (
                  <div style={{ display: "flex", alignItems: "center", gap: 3 }} data-testid="text-freshness-popup">
                    <div style={{ width: 5, height: 5, borderRadius: "50%", background: freshness.color, flexShrink: 0 }} />
                    <span style={{ fontSize: 10, color: freshness.color }}>{freshness.label}</span>
                  </div>
                )}
              </div>

              {(selected.washerCount || selected.dryerCount || selected.priceRangeWash) && (
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6, padding: "5px 0 0", borderTop: "1px solid #F3F4F6" }}>
                  {selected.washerCount != null && (
                    <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
                      <WashingMachine style={{ width: 11, height: 11, color: "#9CA3AF" }} />
                      <span style={{ fontSize: 11, color: "#6B7280" }}><strong style={{ color: "#374151" }}>{selected.washerCount}</strong> W</span>
                    </div>
                  )}
                  {selected.dryerCount != null && (
                    <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
                      <Wind style={{ width: 11, height: 11, color: "#9CA3AF" }} />
                      <span style={{ fontSize: 11, color: "#6B7280" }}><strong style={{ color: "#374151" }}>{selected.dryerCount}</strong> D</span>
                    </div>
                  )}
                  {selected.priceRangeWash && (
                    <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
                      <DollarSign style={{ width: 11, height: 11, color: "#9CA3AF" }} />
                      <span style={{ fontSize: 11, color: "#6B7280" }}>{selected.priceRangeWash}</span>
                    </div>
                  )}
                </div>
              )}

              <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 8, flexWrap: "wrap" as const }}>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lng}`}
                  target="_blank" rel="noopener noreferrer"
                  style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "5px 10px", borderRadius: 6, fontSize: 11, fontWeight: 600, color: "#FFFFFF", background: "#2BB5B2", textDecoration: "none", lineHeight: 1 }}
                  data-testid="button-popup-directions"
                >
                  <Navigation style={{ width: 12, height: 12 }} /> Directions
                </a>
                {selected.phone && (
                  <a
                    href={`tel:${selected.phone}`}
                    style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "5px 10px", borderRadius: 6, fontSize: 11, fontWeight: 600, color: "#374151", background: "#F3F4F6", textDecoration: "none", lineHeight: 1, border: "1px solid #E5E7EB" }}
                    data-testid="button-popup-call"
                  >
                    <Phone style={{ width: 12, height: 12 }} /> Call
                  </a>
                )}
                {selected.website && (
                  <a
                    href={selected.website}
                    target="_blank" rel="noopener noreferrer"
                    style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "5px 10px", borderRadius: 6, fontSize: 11, fontWeight: 600, color: "#374151", background: "#F3F4F6", textDecoration: "none", lineHeight: 1, border: "1px solid #E5E7EB" }}
                    data-testid="button-popup-website"
                  >
                    <Globe style={{ width: 12, height: 12 }} /> Website
                  </a>
                )}
              </div>

              <div style={{
                display: "flex", alignItems: "center", justifyContent: "center", gap: 5,
                marginTop: 8, padding: "6px 8px", borderRadius: 6,
                background: mapMode === "locator" ? "rgba(43,181,178,0.08)" : "rgba(200,166,97,0.08)",
                border: `1px solid ${mapMode === "locator" ? "rgba(43,181,178,0.15)" : "rgba(200,166,97,0.15)"}`,
                fontSize: 11, fontWeight: 600,
                color: mapMode === "locator" ? "#2BB5B2" : "#C8A661",
              }}>
                {mapMode === "locator"
                  ? <><MapPin style={{ width: 12, height: 12 }} /> Tap for full details</>
                  : <><Target style={{ width: 12, height: 12 }} /> View details + run CLEANBI</>
                }
                <ChevronRight style={{ width: 12, height: 12, opacity: 0.6 }} />
              </div>
            </div>
          </InfoWindow>
          );
        })()}

        {/* Drive-time isochrones — overlays 5/10/15 min driving polygons.
            Lives inside GoogleMap because DriveTimeIsochrones uses useMap()
            which requires the map context. Self-renders its own legend. */}
        {isochroneTarget && (
          <DriveTimeIsochrones
            lat={isochroneTarget.lat}
            lng={isochroneTarget.lng}
            enabled={!!showIsochrones}
            onClose={onCloseIsochrones}
          />
        )}

        {/* CLEANBI heatmap — viewport-bounded, fed by real scored reports. */}
        <CleanbiHeatmapLayer
          enabled={!!showCleanbiHeatmap}
          onClose={onCloseCleanbiHeatmap}
        />

        {/* Animated market tour. Stops are computed from the selected
            location plus the nearest competitors already loaded into the
            map, so it's always anchored in real data, never a canned demo.
            Memoized so the IIFE doesn't re-run on every MapLayer render. */}
        {storyTarget && (
          <MapStoryMode
            enabled={!!showStory}
            onClose={onCloseStory}
            stops={storyStops}
          />
        )}
      </GoogleMap>

      {/* Search bar overlay */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 px-3 w-full max-w-xl flex items-center gap-2">
        <div className="relative flex-1 group" style={{ filter: "drop-shadow(0 4px 24px rgba(0,0,0,0.65))" }}>
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#C8A661]/80 group-focus-within:text-[#C8A661] transition-colors duration-300 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder='Search any city, address, or ZIP code...'
            className="w-full pl-11 pr-5 py-3 rounded-lg text-sm font-medium bg-[#0B1A30]/95 border border-[#C8A661]/25 text-white placeholder:text-white/35 placeholder:font-normal focus:outline-none focus:border-[#C8A661]/70 focus:ring-2 focus:ring-[#C8A661]/15 focus:shadow-[0_0_20px_rgba(200,166,97,0.12)] backdrop-blur-md transition-all duration-300"
            data-testid="input-map-search"
          />
        </div>
        <button
          onClick={() => setMapTypeId(mapTypeId === "roadmap" ? "satellite" : "roadmap")}
          className="flex items-center gap-1.5 px-3.5 py-3 rounded-lg text-xs font-semibold bg-[#0B1A30]/95 border border-[#C8A661]/25 text-white/70 hover:border-[#C8A661]/60 hover:text-white transition-all duration-300 backdrop-blur-md whitespace-nowrap"
          style={{ filter: "drop-shadow(0 4px 24px rgba(0,0,0,0.65))" }}
          data-testid="button-map-type"
          title={mapTypeId === "roadmap" ? "Switch to satellite" : "Switch to map"}
        >
          {mapTypeId === "roadmap"
            ? <><Satellite className="w-4 h-4 text-[#C8A661]" /> Satellite</>
            : <><MapIcon className="w-4 h-4 text-[#C8A661]" /> Map</>
          }
        </button>
      </div>

      {/* Locate me button */}
      <button
        className="absolute top-[4.25rem] right-3 z-10 flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold bg-[#0B1A30]/95 border border-[#C8A661]/25 text-white/70 hover:border-[#C8A661]/60 hover:text-white transition-all duration-300 backdrop-blur-md"
        style={{ filter: "drop-shadow(0 4px 24px rgba(0,0,0,0.65))" }}
        data-testid="button-locate-me"
        title="Go to my location"
        onClick={() => {
          if (!navigator.geolocation || !map) return;
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              map.panTo({ lat: pos.coords.latitude, lng: pos.coords.longitude });
              map.setZoom(14);
            },
            () => {},
            { enableHighAccuracy: false, timeout: 8000 }
          );
        }}
      >
        <LocateFixed className="w-4 h-4 text-[#C8A661]" />
        <span>My Area</span>
      </button>

      {/* Status indicators */}
      {isLoading && (
        <div
          className="absolute bottom-12 left-1/2 -translate-x-1/2 z-10 flex items-center gap-3 px-5 py-2.5 rounded-full text-xs font-semibold backdrop-blur-md"
          style={{ background: "rgba(9,21,43,0.94)", border: "1px solid rgba(200,166,97,0.3)", boxShadow: "0 8px 32px rgba(0,0,0,0.5)" }}
        >
          <div className="relative w-5 h-5 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border-2 border-[#C8A661]/20" />
            <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#C8A661] animate-spin" />
            <div className="w-1.5 h-1.5 rounded-full bg-[#C8A661] animate-pulse" />
          </div>
          <span className="text-[#C8A661]">Scanning database...</span>
        </div>
      )}

      {!isLoading && singles.length === 0 && clusters.length === 0 && serverClusters.length === 0 && (
        <div
          className="absolute bottom-12 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5 px-6 py-3 rounded-xl text-center backdrop-blur-md"
          style={{ background: "rgba(9,21,43,0.94)", border: "1px solid rgba(255,255,255,0.08)", boxShadow: "0 8px 32px rgba(0,0,0,0.5)" }}
        >
          <div className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-white/30" />
            <span className="text-xs font-semibold text-white/60">No laundromats found in this area</span>
          </div>
          <span className="text-xs text-white/30">Try zooming in or searching a different location</span>
        </div>
      )}
    </div>
  );
}

// ─── Reusable UI Components ──────────────────────────────────────────────────

function MetricCard({ icon: Icon, label, value, sub }: { icon: any; label: string; value: string; sub: string }) {
  return (
    <div className="rounded-lg p-3" style={{ background: "linear-gradient(135deg, rgba(13,31,60,0.7) 0%, rgba(13,31,60,0.5) 100%)", border: "1px solid rgba(255,255,255,0.06)" }}>
      <div className="flex items-center gap-1.5 mb-1">
        <Icon className="w-3 h-3 text-[#C8A661]/50" />
        <span className="text-xs text-white/40 uppercase tracking-wider">{label}</span>
      </div>
      <div className="flex items-baseline gap-1.5">
        <p className="text-lg font-black text-white/95 tabular-nums leading-none">{value}</p>
        <p className="text-[9px] text-white/30">{sub}</p>
      </div>
    </div>
  );
}

function MiniStat({ label, value, hint, positive }: { label: string; value: string; hint?: string; positive?: boolean }) {
  return (
    <div className="rounded-md p-2.5" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.04)" }}>
      <p className="text-xs text-white/40 mb-1">{label}</p>
      <p className={`text-sm font-bold tabular-nums ${positive === true ? "text-[#22C55E]" : positive === false ? "text-[#FBBF24]" : "text-white/80"}`}>{value}</p>
      {hint && <p className="text-[9px] text-white/30 mt-0.5">{hint}</p>}
    </div>
  );
}

function ScoreBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-700 ease-out"
        style={{ background: `linear-gradient(90deg, ${color}cc, ${color})`, width: `${Math.min(value, 100)}%`, boxShadow: `0 0 6px ${color}40` }}
      />
    </div>
  );
}

function DeepDiveSection({ title, icon: Icon, children, defaultOpen = false }: { title: string; icon: any; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-xl overflow-hidden" style={{ background: "linear-gradient(135deg, rgba(13,31,60,0.6) 0%, rgba(13,31,60,0.4) 100%)", border: "1px solid rgba(255,255,255,0.06)" }}>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-3.5 py-3 text-left transition-colors"
        style={{ background: open ? "rgba(255,255,255,0.02)" : "transparent" }}
        data-testid={`button-section-${title.toLowerCase().replace(/\s+/g, "-")}`}
      >
        <div className="flex items-center gap-2">
          <Icon className="w-3.5 h-3.5 text-[#C8A661]/50" />
          <span className="text-xs font-bold text-white/60 uppercase tracking-wider">{title}</span>
        </div>
        <ChevronDown className={`w-3.5 h-3.5 text-white/30 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-3 pt-0.5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── CLEANBI Panel ────────────────────────────────────────────────────────────

function CleanbiPanel({
  location, onClose, canAnalyze, onAnalyzed, isSaved, onSave, onUnsave,
  onAddToCompare, isInCompare, user, mapMode, onNavigateToLocation,
}: {
  location: MapLaundromat;
  onClose: () => void;
  canAnalyze: boolean;
  onAnalyzed: (result: CleanbiAnalysis) => void;
  isSaved: boolean;
  onSave: () => void;
  onUnsave: () => void;
  onAddToCompare?: (result: CleanbiAnalysis) => void;
  isInCompare?: boolean;
  user?: any;
  mapMode: "locator" | "analysis";
  onNavigateToLocation?: (loc: MapLaundromat) => void;
}) {
  const [phase, setPhase] = useState<"idle" | "analyzing" | "done" | "error">("idle");
  const [result, setResult] = useState<CleanbiAnalysis | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showSuggestEdit, setShowSuggestEdit] = useState(false);
  const [suggestField, setSuggestField] = useState("hours");
  const [suggestValue, setSuggestValue] = useState("");
  const [suggestNote, setSuggestNote] = useState("");
  const [suggestSubmitting, setSuggestSubmitting] = useState(false);
  const [claimState, setClaimState] = useState<"idle" | "claiming" | "claimed" | "enriching" | "enriched">(
    location.claimed ? "claimed" : "idle"
  );
  const [isOwner, setIsOwner] = useState(false);
  const [enrichForm, setEnrichForm] = useState({
    description: location.description || "",
    phone: location.phone || "",
    website: location.website || "",
    washerCount: location.washerCount || 0,
    dryerCount: location.dryerCount || 0,
    equipmentBrand: location.equipmentBrand || "",
    hasLargeMachines: location.hasLargeMachines || false,
    priceRangeWash: location.priceRangeWash || "",
    priceRangeDry: location.priceRangeDry || "",
    washAndFoldPrice: location.washAndFoldPrice || "",
    is24Hours: location.is24Hours || false,
  });
  const [enrichSubmitting, setEnrichSubmitting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setClaimState(location.claimed ? "claimed" : "idle");
    setIsOwner(false);
    if (user && location.claimed && location.source === "db") {
      fetch(`/api/laundromats/${location.id}/is-owner`, { credentials: "include" })
        .then(r => r.ok ? r.json() : null)
        .then(d => { if (d?.isOwner) setIsOwner(true); })
        .catch(() => {});
    }
    setEnrichForm({
      description: location.description || "",
      phone: location.phone || "",
      website: location.website || "",
      washerCount: location.washerCount || 0,
      dryerCount: location.dryerCount || 0,
      equipmentBrand: location.equipmentBrand || "",
      hasLargeMachines: location.hasLargeMachines || false,
      priceRangeWash: location.priceRangeWash || "",
      priceRangeDry: location.priceRangeDry || "",
      washAndFoldPrice: location.washAndFoldPrice || "",
      is24Hours: location.is24Hours || false,
    });
    setShowSuggestEdit(false);
  }, [location.id]);

  const { data: nearbyData } = useQuery<{ nearby: any[]; count: number }>({
    queryKey: ["/api/laundromats/nearby", location.lat, location.lng, location.id],
    queryFn: async () => {
      const res = await fetch(`/api/laundromats/nearby?lat=${location.lat}&lng=${location.lng}&exclude=${location.id}&radius=2414&limit=5`);
      if (!res.ok) return { nearby: [], count: 0 };
      return res.json();
    },
    staleTime: 60000,
  });

  const handleSuggestSubmit = async () => {
    if (!suggestValue.trim()) return;
    setSuggestSubmitting(true);
    try {
      const res = await apiRequest("POST", `/api/laundromats/${location.id}/suggest-edit`, {
        field: suggestField,
        suggestedValue: suggestValue.trim(),
        submitterNote: suggestNote.trim() || undefined,
      });
      if (res.ok) {
        toast({ title: "Thank you!", description: "Your suggestion has been submitted for review." });
        setShowSuggestEdit(false);
        setSuggestValue("");
        setSuggestNote("");
      } else {
        const data = await res.json();
        toast({ title: "Error", description: data.error || "Could not submit suggestion", variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Network error. Please try again.", variant: "destructive" });
    }
    setSuggestSubmitting(false);
  };

  const handleClaim = async () => {
    if (!user) {
      toast({ title: "Sign in required", description: "Sign in to claim this listing as yours.", variant: "destructive" });
      return;
    }
    setClaimState("claiming");
    try {
      const res = await apiRequest("POST", `/api/laundromats/${location.id}/claim`);
      if (res.ok) {
        setClaimState("enriching");
        setIsOwner(true);
        toast({ title: "Listing claimed!", description: "Now add your details to make it stand out." });
      } else {
        const data = await res.json();
        toast({ title: "Could not claim", description: data.error || "Try again later.", variant: "destructive" });
        setClaimState("idle");
      }
    } catch {
      toast({ title: "Error", description: "Network error. Please try again.", variant: "destructive" });
      setClaimState("idle");
    }
  };

  const handleEnrichSubmit = async () => {
    setEnrichSubmitting(true);
    try {
      const payload: any = {};
      if (enrichForm.description) payload.description = enrichForm.description;
      if (enrichForm.phone) payload.phone = enrichForm.phone;
      if (enrichForm.website) payload.website = enrichForm.website;
      if (enrichForm.washerCount > 0) payload.washerCount = enrichForm.washerCount;
      if (enrichForm.dryerCount > 0) payload.dryerCount = enrichForm.dryerCount;
      if (enrichForm.equipmentBrand) payload.equipmentBrand = enrichForm.equipmentBrand;
      payload.hasLargeMachines = enrichForm.hasLargeMachines;
      if (enrichForm.priceRangeWash) payload.priceRangeWash = enrichForm.priceRangeWash;
      if (enrichForm.priceRangeDry) payload.priceRangeDry = enrichForm.priceRangeDry;
      if (enrichForm.washAndFoldPrice) payload.washAndFoldPrice = enrichForm.washAndFoldPrice;
      payload.is24Hours = enrichForm.is24Hours;

      const res = await apiRequest("PATCH", `/api/laundromats/${location.id}/enrich`, payload);
      if (res.ok) {
        setClaimState("enriched");
        toast({ title: "Listing updated!", description: "Your details are now live for customers to see." });
      } else {
        const data = await res.json();
        toast({ title: "Error", description: data.error || "Could not save.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Network error. Please try again.", variant: "destructive" });
    }
    setEnrichSubmitting(false);
  };

  const runAnalysis = async () => {
    if (!canAnalyze) {
      toast({ title: "Pro Feature", description: "Subscribe to unlock unlimited map analyses.", variant: "destructive" });
      return;
    }
    setPhase("analyzing");
    setErrorMsg(null);
    try {
      const res = await apiRequest("POST", "/api/cleanbi-explorer/analyze", {
        address: location.address || `${location.lat},${location.lng}`,
        businessName: location.name,
        radius: 3,
      });
      const data = await res.json();
      if (data.success && data.analysis) {
        const enriched = {
          ...data.analysis,
          competitors: data.competitors || [],
          deepIntelligence: data.deepIntelligence || data.analysis.deepIntelligence,
          dataQuality: data.dataQuality || data.analysis.dataQuality,
          locationIntelligence: data.locationIntelligence || data.analysis.locationIntelligence,
        };
        setResult(enriched);
        setPhase("done");
        onAnalyzed(enriched);
      } else if (data.rateLimited) {
        setErrorMsg("Daily analysis limit reached. Upgrade to Pro for unlimited analyses.");
        setPhase("error");
      } else {
        setErrorMsg(data.message || "Analysis failed. Please try again.");
        setPhase("error");
      }
    } catch {
      setErrorMsg("Network error. Please check your connection and try again.");
      setPhase("error");
    }
  };

  const gradeColor = result ? (GRADE_COLORS[result.grade] || "#C8A661") : "#C8A661";
  const gradeBg = result ? (GRADE_BG[result.grade] || "rgba(200,166,97,0.12)") : "";
  const opportunity = result?.opportunityLevel ? OPPORTUNITY_LABELS[result.opportunityLevel] : null;
  const revenue = result ? estimateRevenue(result.cleanbiScore) : null;

  return (
    <motion.div
      initial={{ x: "100%", opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: "100%", opacity: 0 }}
      transition={{ type: "spring", damping: 28, stiffness: 280 }}
      className="absolute top-0 right-0 h-full w-full sm:w-[380px] z-20 flex flex-col shadow-2xl overflow-hidden"
      style={{ background: "#0A1628" }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 shrink-0" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)", background: "linear-gradient(180deg, rgba(255,255,255,0.02) 0%, transparent 100%)" }}>
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: mapMode === "locator" ? "rgba(43,181,178,0.12)" : "rgba(200,166,97,0.12)" }}>
            {mapMode === "locator"
              ? <LocateFixed className="w-3.5 h-3.5 text-[#2BB5B2]" />
              : <Crosshair className="w-3.5 h-3.5 text-[#C8A661]" />
            }
          </div>
          <span className="text-xs font-bold tracking-wider uppercase" style={{ color: mapMode === "locator" ? "rgba(43,181,178,0.8)" : "rgba(200,166,97,0.8)" }}>
            {mapMode === "locator" ? "Location Details" : "Investment Analysis"}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={isSaved ? onUnsave : onSave}
            className="p-1.5 rounded-md text-white/40 hover:text-[#C8A661] transition-colors"
            title={isSaved ? "Remove from saved" : "Save this location"}
            data-testid="button-save-location"
            style={{ background: isSaved ? "rgba(200,166,97,0.1)" : "transparent" }}
          >
            {isSaved
              ? <BookmarkCheck className="w-4 h-4 text-[#C8A661]" />
              : <Bookmark className="w-4 h-4" />
            }
          </button>
          <button onClick={onClose} className="p-1.5 rounded-md text-white/40 hover:text-white/70 hover:bg-white/[0.05] transition-colors" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto">
        {/* Location info — premium locator header */}
        {(() => {
          const os = getOpenStatus(location.hoursOfOperation, location.is24Hours);
          const freshness = getDataFreshness(location.updatedAt);
          const hasDetails = location.phone || location.website || location.amenities?.length || location.services?.length || location.washerCount || location.priceRangeWash || (location.hoursOfOperation && Object.keys(location.hoursOfOperation).length > 0);
          return (
          <>
          <div className="px-4 pt-4 pb-3.5" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            <div className="flex items-start justify-between gap-2 mb-1">
              <h3 className="text-base font-bold text-white/95 leading-tight tracking-tight">{location.name}</h3>
              {location.claimed ? (
                <span title="Owner Verified" className="shrink-0 mt-0.5 flex items-center gap-1 px-1.5 py-0.5 rounded-md" style={{ background: "rgba(200,166,97,0.12)" }}>
                  <UserCheck className="w-3.5 h-3.5 text-[#C8A661]" />
                  <span className="text-[9px] font-semibold text-[#C8A661]/90 uppercase tracking-wide">Owner Verified</span>
                </span>
              ) : location.verified ? (
                <span title="Verified Business" className="shrink-0 mt-0.5 flex items-center gap-1 px-1.5 py-0.5 rounded-md" style={{ background: "rgba(43,181,178,0.1)" }}>
                  <BadgeCheck className="w-3.5 h-3.5 text-[#2BB5B2]" />
                  <span className="text-[9px] font-semibold text-[#2BB5B2]/80 uppercase tracking-wide">Verified</span>
                </span>
              ) : null}
            </div>
            <p className="text-[11.5px] text-white/45 leading-snug mb-2.5">
              {location.address}{location.city && location.state ? `, ${location.city}, ${location.state}` : ""}
            </p>
            <div className="flex items-center gap-3 flex-wrap mb-2.5">
              {location.rating > 0 && (
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-px">
                    {[1,2,3,4,5].map(s => {
                      const filled = s <= Math.floor(location.rating);
                      const half = !filled && s === Math.ceil(location.rating) && location.rating % 1 >= 0.3;
                      return (
                        <div key={s} className="relative w-3.5 h-3.5">
                          <Star className="w-3.5 h-3.5 text-white/10 absolute inset-0" />
                          {filled && <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 absolute inset-0" />}
                          {half && (
                            <div className="absolute inset-0 overflow-hidden" style={{ width: "50%" }}>
                              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <span className="text-[13px] font-bold text-white/70">{location.rating.toFixed(1)}</span>
                  {location.reviewCount > 0 && (
                    <span className="text-xs text-white/30">({location.reviewCount.toLocaleString()})</span>
                  )}
                </div>
              )}
              {os.label && (
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: os.color }} />
                  <span className="text-xs font-medium" style={{ color: os.color }}>{os.label}</span>
                </div>
              )}
            </div>
            {freshness && (
              <div className="flex items-center gap-1.5 mb-3" data-testid="text-freshness-panel">
                <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: freshness.color, boxShadow: `0 0 4px ${freshness.color}40` }} />
                <span className="text-xs font-medium" style={{ color: freshness.color }}>
                  {freshness.label}
                </span>
              </div>
            )}

            {/* Action buttons row */}
            <div className="flex gap-2 flex-wrap">
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${location.lat},${location.lng}`}
                target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-bold text-[#0A1628] transition-opacity hover:opacity-90"
                style={{ background: "#2BB5B2" }}
                data-testid="button-panel-directions"
              >
                <Navigation className="w-3.5 h-3.5" /> Directions
              </a>
              {location.phone && (
                <a
                  href={`tel:${location.phone}`}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold text-white/60 transition-colors hover:text-white/80 hover:bg-white/[0.04]"
                  style={{ border: "1px solid rgba(255,255,255,0.1)" }}
                  data-testid="button-panel-call"
                >
                  <Phone className="w-3.5 h-3.5" /> Call
                </a>
              )}
              {location.website && (
                <a
                  href={location.website}
                  target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold text-white/60 transition-colors hover:text-white/80 hover:bg-white/[0.04]"
                  style={{ border: "1px solid rgba(255,255,255,0.1)" }}
                  data-testid="button-panel-website"
                >
                  <Globe className="w-3.5 h-3.5" /> Website
                </a>
              )}
              <a
                href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${location.lat},${location.lng}`}
                target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold text-white/60 transition-colors hover:text-white/80 hover:bg-white/[0.04]"
                style={{ border: "1px solid rgba(255,255,255,0.1)" }}
                data-testid="button-panel-streetview"
              >
                <Eye className="w-3.5 h-3.5" /> Street View
              </a>
            </div>
          </div>

          {/* Rich location details */}
          {hasDetails && (
            <div className="px-4 py-3.5 space-y-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
              {/* Hours of operation */}
              {location.hoursOfOperation && Object.keys(location.hoursOfOperation).length > 0 && (() => {
                const dayNames = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
                const todayIdx = new Date().getDay();
                const todayKey = dayNames[todayIdx];
                return (
                <div>
                  <div className="flex items-center gap-1.5 mb-2">
                    <Clock className="w-3 h-3 text-white/25" />
                    <span className="text-xs font-bold tracking-widest uppercase text-white/35">Hours</span>
                  </div>
                  <div className="rounded-md overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.05)" }}>
                    {Object.entries(location.hoursOfOperation).map(([day, hours], idx) => {
                      const isToday = day.toLowerCase() === todayKey || day.toLowerCase() === dayNames[todayIdx];
                      return (
                        <div
                          key={day}
                          className="flex justify-between px-3 py-1.5"
                          style={{
                            background: isToday ? "rgba(43,181,178,0.08)" : idx % 2 === 0 ? "rgba(255,255,255,0.015)" : "transparent",
                            borderLeft: isToday ? "2px solid #2BB5B2" : "2px solid transparent",
                          }}
                        >
                          <span className={`text-xs capitalize ${isToday ? "font-bold text-[#2BB5B2]/90" : "text-white/40"}`}>{day}</span>
                          <span className={`text-xs ${isToday ? "font-semibold text-white/80" : "text-white/55"}`}>{hours as string}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                );
              })()}

              {/* Equipment info */}
              {(location.washerCount || location.dryerCount) && (
                <div>
                  <div className="flex items-center gap-1.5 mb-2">
                    <WashingMachine className="w-3 h-3 text-white/25" />
                    <span className="text-xs font-bold tracking-widest uppercase text-white/35">Equipment</span>
                  </div>
                  <div className="flex gap-2.5 flex-wrap items-center">
                    {location.washerCount && (
                      <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md" style={{ background: "rgba(43,181,178,0.06)", border: "1px solid rgba(43,181,178,0.12)" }}>
                        <WashingMachine className="w-3 h-3 text-[#2BB5B2]/60" />
                        <span className="text-xs text-white/60"><span className="font-bold text-white/80">{location.washerCount}</span> Washers</span>
                      </div>
                    )}
                    {location.dryerCount && (
                      <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md" style={{ background: "rgba(200,166,97,0.06)", border: "1px solid rgba(200,166,97,0.12)" }}>
                        <Wind className="w-3 h-3 text-[#C8A661]/60" />
                        <span className="text-xs text-white/60"><span className="font-bold text-white/80">{location.dryerCount}</span> Dryers</span>
                      </div>
                    )}
                    {location.equipmentBrand && (
                      <span className="text-xs text-white/40 font-medium">{location.equipmentBrand}</span>
                    )}
                    {location.hasLargeMachines && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-md text-[#C8A661]/80" style={{ background: "rgba(200,166,97,0.1)" }}>40lb+</span>
                    )}
                  </div>
                </div>
              )}

              {/* Pricing */}
              {(location.priceRangeWash || location.priceRangeDry || location.washAndFoldPrice) && (
                <div>
                  <div className="flex items-center gap-1.5 mb-2">
                    <DollarSign className="w-3 h-3 text-white/25" />
                    <span className="text-xs font-bold tracking-widest uppercase text-white/35">Pricing</span>
                  </div>
                  <div className="rounded-md overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.05)" }}>
                    {location.priceRangeWash && (
                      <div className="flex justify-between px-3 py-1.5" style={{ background: "rgba(255,255,255,0.015)" }}>
                        <span className="text-xs text-white/40">Self-Service Wash</span>
                        <span className="text-xs text-white/70 font-semibold">{location.priceRangeWash}</span>
                      </div>
                    )}
                    {location.priceRangeDry && (
                      <div className="flex justify-between px-3 py-1.5">
                        <span className="text-xs text-white/40">Dryer</span>
                        <span className="text-xs text-white/70 font-semibold">{location.priceRangeDry}</span>
                      </div>
                    )}
                    {location.washAndFoldPrice && (
                      <div className="flex justify-between px-3 py-1.5" style={{ background: "rgba(255,255,255,0.015)" }}>
                        <span className="text-xs text-white/40">Wash & Fold</span>
                        <span className="text-xs text-white/70 font-semibold">{location.washAndFoldPrice}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Amenities */}
              {location.amenities && location.amenities.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 mb-2">
                    <Wifi className="w-3 h-3 text-white/25" />
                    <span className="text-xs font-bold tracking-widest uppercase text-white/35">Amenities</span>
                  </div>
                  <div className="flex gap-1.5 flex-wrap">
                    {location.amenities.map(a => (
                      <span key={a} className="px-2.5 py-1 rounded-md text-xs font-medium text-white/55" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Services */}
              {location.services && location.services.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 mb-2">
                    <Tag className="w-3 h-3 text-white/25" />
                    <span className="text-xs font-bold tracking-widest uppercase text-white/35">Services</span>
                  </div>
                  <div className="flex gap-1.5 flex-wrap">
                    {location.services.map(s => (
                      <span key={s} className="px-2.5 py-1 rounded-md text-xs font-medium text-[#2BB5B2]/70" style={{ background: "rgba(43,181,178,0.06)", border: "1px solid rgba(43,181,178,0.12)" }}>
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Payment Methods */}
              {location.paymentMethods && location.paymentMethods.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 mb-2">
                    <CreditCard className="w-3 h-3 text-white/25" />
                    <span className="text-xs font-bold tracking-widest uppercase text-white/35">Payment</span>
                  </div>
                  <div className="flex gap-1.5 flex-wrap">
                    {location.paymentMethods.map(p => (
                      <span key={p} className="px-2.5 py-1 rounded-md text-xs font-medium text-white/45" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          </>
          );
        })()}

        {/* Nearby laundromats */}
        {nearbyData && nearbyData.nearby.length > 0 && (
          <div className="px-4 py-3.5" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-1.5">
                <MapPinned className="w-3 h-3 text-white/25" />
                <span className="text-xs font-bold tracking-widest uppercase text-white/35">
                  {mapMode === "locator" ? "Nearby Laundromats" : "Competitors Nearby"}
                </span>
              </div>
              <span className="text-xs font-medium text-white/20 px-1.5 py-0.5 rounded" style={{ background: "rgba(255,255,255,0.04)" }}>{nearbyData.count} found</span>
            </div>
            <div className="space-y-1.5">
              {nearbyData.nearby.map((nb: any, idx: number) => (
                <button
                  key={nb.id}
                  onClick={() => onNavigateToLocation?.({
                    id: nb.id, name: nb.name, lat: nb.lat, lng: nb.lng,
                    rating: nb.rating, reviewCount: nb.reviewCount,
                    address: nb.address, city: nb.city || "", state: nb.state || "",
                    phone: nb.phone, website: nb.website,
                    hoursOfOperation: nb.hoursOfOperation,
                    is24Hours: nb.is24Hours,
                    washerCount: nb.washerCount, dryerCount: nb.dryerCount,
                    verified: nb.verified, updatedAt: nb.updatedAt,
                    source: "db",
                  })}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-left transition-all hover:bg-white/[0.05] focus-visible:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C8A661]/30"
                  style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }}
                  data-testid={`button-nearby-${nb.id}`}
                >
                  <div className="w-7 h-7 rounded-md flex items-center justify-center shrink-0" style={{ background: "rgba(43,181,178,0.08)" }}>
                    <span className="text-xs font-bold text-[#2BB5B2]/70">{idx + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-white/75 truncate">{nb.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-white/30 font-medium">{nb.distanceMiles} mi</span>
                      {nb.rating > 0 && (
                        <span className="flex items-center gap-0.5">
                          <Star className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
                          <span className="text-xs text-white/45 font-medium">{nb.rating.toFixed(1)}</span>
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-white/15 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Claim / Edit Your Listing */}
        <div className="px-4 py-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          {claimState === "idle" && !location.claimed && (
            <button
              onClick={handleClaim}
              className="flex items-center gap-2.5 w-full py-2 px-3 rounded-md text-[11.5px] font-bold text-[#0A1628] transition-opacity hover:opacity-90"
              style={{ background: "linear-gradient(135deg, #C8A661 0%, #dab96e 100%)" }}
              data-testid="button-claim-listing"
            >
              <UserCheck className="w-4 h-4" />
              Own this laundromat? Claim it free
            </button>
          )}
          {claimState === "claiming" && (
            <div className="flex items-center gap-2 py-2 text-xs text-white/50">
              <Loader2 className="w-4 h-4 animate-spin text-[#C8A661]" /> Claiming listing...
            </div>
          )}
          {(claimState === "claimed" || claimState === "enriched") && !isOwner && location.claimed && (
            <div className="flex items-center gap-2 py-1">
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-md" style={{ background: "rgba(43,181,178,0.1)" }}>
                <BadgeCheck className="w-3.5 h-3.5 text-[#2BB5B2]" />
                <span className="text-xs font-semibold text-[#2BB5B2]/80 uppercase tracking-wide">Owner Verified</span>
              </div>
            </div>
          )}
          {isOwner && claimState !== "enriching" && (
            <button
              onClick={() => setClaimState("enriching")}
              className="flex items-center gap-2 w-full py-2 px-3 rounded-md text-xs font-semibold text-white/70 transition-colors hover:bg-white/[0.06]"
              style={{ border: "1px solid rgba(200,166,97,0.3)" }}
              data-testid="button-edit-listing"
            >
              <Edit2 className="w-3.5 h-3.5 text-[#C8A661]" />
              Edit Your Listing
            </button>
          )}

          {claimState === "enriching" && (
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Edit2 className="w-3 h-3 text-[#C8A661]" />
                  <span className="text-xs font-bold text-white/60 uppercase tracking-widest">Your Listing Details</span>
                </div>
                <button onClick={() => setClaimState(location.claimed ? "claimed" : "idle")} className="p-1 rounded hover:bg-white/[0.05] text-white/30 hover:text-white/50 transition-colors">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <textarea
                value={enrichForm.description}
                onChange={(e) => setEnrichForm(f => ({ ...f, description: e.target.value }))}
                placeholder="Describe your laundromat (hours, services, what makes you unique)"
                className="w-full px-3 py-2 rounded-md text-xs bg-white/[0.04] border border-white/8 text-white/70 placeholder:text-white/25 focus:outline-none focus:border-[#C8A661]/40 resize-none transition-colors"
                rows={2}
                data-testid="textarea-enrich-description"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={enrichForm.phone}
                  onChange={(e) => setEnrichForm(f => ({ ...f, phone: e.target.value }))}
                  placeholder="Phone"
                  className="px-3 py-2 rounded-md text-xs bg-white/[0.04] border border-white/8 text-white/70 placeholder:text-white/25 focus:outline-none focus:border-[#C8A661]/40 transition-colors"
                  data-testid="input-enrich-phone"
                />
                <input
                  value={enrichForm.website}
                  onChange={(e) => setEnrichForm(f => ({ ...f, website: e.target.value }))}
                  placeholder="Website"
                  className="px-3 py-2 rounded-md text-xs bg-white/[0.04] border border-white/8 text-white/70 placeholder:text-white/25 focus:outline-none focus:border-[#C8A661]/40 transition-colors"
                  data-testid="input-enrich-website"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[9px] text-white/30 uppercase tracking-wider mb-0.5 block">Washers</label>
                  <input
                    type="number" min={0}
                    value={enrichForm.washerCount || ""}
                    onChange={(e) => setEnrichForm(f => ({ ...f, washerCount: parseInt(e.target.value) || 0 }))}
                    placeholder="0"
                    className="w-full px-2.5 py-1.5 rounded-md text-xs bg-white/[0.04] border border-white/8 text-white/70 placeholder:text-white/25 focus:outline-none focus:border-[#C8A661]/40 transition-colors"
                    data-testid="input-enrich-washers"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-white/30 uppercase tracking-wider mb-0.5 block">Dryers</label>
                  <input
                    type="number" min={0}
                    value={enrichForm.dryerCount || ""}
                    onChange={(e) => setEnrichForm(f => ({ ...f, dryerCount: parseInt(e.target.value) || 0 }))}
                    placeholder="0"
                    className="w-full px-2.5 py-1.5 rounded-md text-xs bg-white/[0.04] border border-white/8 text-white/70 placeholder:text-white/25 focus:outline-none focus:border-[#C8A661]/40 transition-colors"
                    data-testid="input-enrich-dryers"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-white/30 uppercase tracking-wider mb-0.5 block">Brand</label>
                  <input
                    value={enrichForm.equipmentBrand}
                    onChange={(e) => setEnrichForm(f => ({ ...f, equipmentBrand: e.target.value }))}
                    placeholder="Speed Queen"
                    className="w-full px-2.5 py-1.5 rounded-md text-xs bg-white/[0.04] border border-white/8 text-white/70 placeholder:text-white/25 focus:outline-none focus:border-[#C8A661]/40 transition-colors"
                    data-testid="input-enrich-brand"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[9px] text-white/30 uppercase tracking-wider mb-0.5 block">Wash Price</label>
                  <input
                    value={enrichForm.priceRangeWash}
                    onChange={(e) => setEnrichForm(f => ({ ...f, priceRangeWash: e.target.value }))}
                    placeholder="$2.50-$5"
                    className="w-full px-2.5 py-1.5 rounded-md text-xs bg-white/[0.04] border border-white/8 text-white/70 placeholder:text-white/25 focus:outline-none focus:border-[#C8A661]/40 transition-colors"
                    data-testid="input-enrich-wash-price"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-white/30 uppercase tracking-wider mb-0.5 block">Dry Price</label>
                  <input
                    value={enrichForm.priceRangeDry}
                    onChange={(e) => setEnrichForm(f => ({ ...f, priceRangeDry: e.target.value }))}
                    placeholder="$0.25/min"
                    className="w-full px-2.5 py-1.5 rounded-md text-xs bg-white/[0.04] border border-white/8 text-white/70 placeholder:text-white/25 focus:outline-none focus:border-[#C8A661]/40 transition-colors"
                    data-testid="input-enrich-dry-price"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-white/30 uppercase tracking-wider mb-0.5 block">WDF/lb</label>
                  <input
                    value={enrichForm.washAndFoldPrice}
                    onChange={(e) => setEnrichForm(f => ({ ...f, washAndFoldPrice: e.target.value }))}
                    placeholder="$1.50/lb"
                    className="w-full px-2.5 py-1.5 rounded-md text-xs bg-white/[0.04] border border-white/8 text-white/70 placeholder:text-white/25 focus:outline-none focus:border-[#C8A661]/40 transition-colors"
                    data-testid="input-enrich-wdf-price"
                  />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enrichForm.hasLargeMachines}
                    onChange={(e) => setEnrichForm(f => ({ ...f, hasLargeMachines: e.target.checked }))}
                    className="rounded border-white/20 bg-white/5 text-[#C8A661] focus:ring-[#C8A661]/30 w-3.5 h-3.5"
                    data-testid="checkbox-enrich-large-machines"
                  />
                  <span className="text-xs text-white/50">40lb+ machines</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enrichForm.is24Hours}
                    onChange={(e) => setEnrichForm(f => ({ ...f, is24Hours: e.target.checked }))}
                    className="rounded border-white/20 bg-white/5 text-[#C8A661] focus:ring-[#C8A661]/30 w-3.5 h-3.5"
                    data-testid="checkbox-enrich-24h"
                  />
                  <span className="text-xs text-white/50">Open 24 hours</span>
                </label>
              </div>
              <Button
                size="sm"
                onClick={handleEnrichSubmit}
                disabled={enrichSubmitting}
                className="w-full text-xs font-bold tracking-wide"
                style={{ background: "#C8A661", color: "#0A1628" }}
                data-testid="button-submit-enrich"
              >
                {enrichSubmitting ? <Loader2 className="w-3 h-3 animate-spin mr-1.5" /> : <CheckCircle2 className="w-3 h-3 mr-1.5" />}
                Save Listing Details
              </Button>
            </div>
          )}

          {claimState === "enriched" && (
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center gap-2 p-2.5 rounded-md" style={{ background: "rgba(43,181,178,0.08)", border: "1px solid rgba(43,181,178,0.15)" }}>
                <CheckCircle2 className="w-4 h-4 text-[#2BB5B2] shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-white/80">Listing details saved</p>
                  <p className="text-xs text-white/40">Customers can now find accurate info about your business.</p>
                </div>
              </div>
              <Link href="/pricing">
                <div
                  className="flex items-center gap-2.5 w-full py-2.5 px-3 rounded-md text-xs font-bold cursor-pointer transition-opacity hover:opacity-90"
                  style={{ background: "linear-gradient(135deg, rgba(200,166,97,0.15) 0%, rgba(43,181,178,0.15) 100%)", border: "1px solid rgba(200,166,97,0.2)" }}
                  data-testid="link-pro-upgrade-after-claim"
                >
                  <div className="w-7 h-7 rounded-md flex items-center justify-center shrink-0" style={{ background: "rgba(200,166,97,0.2)" }}>
                    <Zap className="w-4 h-4 text-[#C8A661]" />
                  </div>
                  <div>
                    <p className="text-white/85 text-xs font-bold">Boost your visibility with Pro</p>
                    <p className="text-white/40 text-[9.5px]">Priority listing, analytics, and more customers</p>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-white/30 ml-auto shrink-0" />
                </div>
              </Link>
            </div>
          )}
        </div>

        {/* Suggest an Edit */}
        <div className="px-4 py-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          {!showSuggestEdit ? (
            <button
              onClick={() => setShowSuggestEdit(true)}
              className="flex items-center gap-2 text-xs text-white/30 hover:text-white/50 transition-colors w-full py-1"
              data-testid="button-suggest-edit"
            >
              <div className="w-5 h-5 rounded flex items-center justify-center shrink-0" style={{ background: "rgba(255,255,255,0.04)" }}>
                <FileText className="w-2.5 h-2.5" />
              </div>
              Suggest an edit to this listing
              <ChevronRight className="w-3 h-3 ml-auto opacity-50" />
            </button>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <FileText className="w-3 h-3 text-[#2BB5B2]/60" />
                  <span className="text-xs font-bold text-white/60 uppercase tracking-widest">Suggest an Edit</span>
                </div>
                <button onClick={() => setShowSuggestEdit(false)} className="p-1 rounded hover:bg-white/[0.05] text-white/30 hover:text-white/50 transition-colors">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <select
                value={suggestField}
                onChange={(e) => setSuggestField(e.target.value)}
                className="w-full px-3 py-2 rounded-md text-xs bg-white/[0.04] border border-white/8 text-white/70 focus:outline-none focus:border-[#2BB5B2]/40 transition-colors"
                data-testid="select-suggest-field"
              >
                <option value="hours">Hours of Operation</option>
                <option value="pricing">Pricing</option>
                <option value="amenities">Amenities</option>
                <option value="equipment">Equipment</option>
                <option value="services">Services</option>
                <option value="payment_methods">Payment Methods</option>
                <option value="phone">Phone Number</option>
                <option value="website">Website</option>
                <option value="name">Business Name</option>
                <option value="other">Other</option>
              </select>
              <textarea
                value={suggestValue}
                onChange={(e) => setSuggestValue(e.target.value)}
                placeholder="What's the correct information?"
                className="w-full px-3 py-2 rounded-md text-xs bg-white/[0.04] border border-white/8 text-white/70 placeholder:text-white/25 focus:outline-none focus:border-[#2BB5B2]/40 resize-none transition-colors"
                rows={2}
                data-testid="textarea-suggest-value"
              />
              <textarea
                value={suggestNote}
                onChange={(e) => setSuggestNote(e.target.value)}
                placeholder="Optional note (e.g. 'I visited today')"
                className="w-full px-3 py-2 rounded-md text-xs bg-white/[0.04] border border-white/8 text-white/30 placeholder:text-white/20 focus:outline-none focus:border-[#2BB5B2]/40 resize-none transition-colors"
                rows={1}
                data-testid="textarea-suggest-note"
              />
              <Button
                size="sm"
                onClick={handleSuggestSubmit}
                disabled={!suggestValue.trim() || suggestSubmitting}
                className="w-full text-xs font-bold tracking-wide"
                style={{ background: "#2BB5B2", color: "#0A1628" }}
                data-testid="button-submit-suggestion"
              >
                {suggestSubmitting ? <Loader2 className="w-3 h-3 animate-spin mr-1.5" /> : <CheckCircle2 className="w-3 h-3 mr-1.5" />}
                Submit Suggestion
              </Button>
            </div>
          )}
        </div>

        {/* Analysis section — only shown in analysis mode */}
        {mapMode === "analysis" && (
        <div className="px-4 py-4">
          {/* Idle state */}
          {phase === "idle" && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
              <div className="rounded-xl p-4 border border-white/[0.06]" style={{ background: "#0D1F3C" }}>
                <div className="flex items-center gap-2 mb-2">
                  <BarChart3 className="w-4 h-4 text-[#C8A661]" />
                  <span className="text-xs font-bold text-white/80">17-Factor CLEANBI Analysis</span>
                </div>
                <p className="text-xs text-white/50 leading-relaxed">
                  Score this location's investment potential across demographics, competition, accessibility, market saturation, income levels, and 12 more factors.
                </p>
              </div>
              {canAnalyze ? (
                <Button
                  onClick={runAnalysis}
                  className="w-full font-black tracking-wide h-11"
                  style={{ background: "#C8A661", color: "#0A1628" }}
                  data-testid="button-run-cleanbi"
                >
                  <Crosshair className="w-4 h-4 mr-2" /> Run CLEANBI Score
                </Button>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl p-5 text-center relative overflow-hidden" style={{ background: "linear-gradient(135deg, #0D1F3C 0%, #162544 100%)", border: "1px solid rgba(200,166,97,0.2)", boxShadow: "0 4px 24px rgba(200,166,97,0.08)" }}>
                    <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: "radial-gradient(circle at 50% 30%, #C8A661 0%, transparent 60%)" }} />
                    <div className="relative">
                      <div className="w-14 h-14 rounded-xl mx-auto mb-3 flex items-center justify-center" style={{ background: "linear-gradient(135deg, rgba(200,166,97,0.15), rgba(200,166,97,0.08))", border: "1px solid rgba(200,166,97,0.2)" }}>
                        <Lock className="w-6 h-6 text-[#C8A661]" />
                      </div>
                      <p className="text-[15px] font-black text-white mb-1">Your free analysis has been used</p>
                      <p className="text-xs text-white/45 mb-5">Unlock unlimited CLEANBI analyses on any US location</p>

                      <div className="text-left space-y-2.5 mb-5">
                        <p className="text-[9px] font-bold text-[#C8A661]/60 uppercase tracking-[0.15em] mb-2">What you get with Pro</p>
                        {[
                          { icon: BarChart3, label: "17-Factor CLEANBI Score & Grade" },
                          { icon: Users, label: "Full Demographic Breakdown" },
                          { icon: Target, label: "Competitor Analysis & Threat Map" },
                          { icon: TrendingUp, label: "Revenue & EBITDA Estimates" },
                          { icon: Footprints, label: "Walk, Transit & Bike Scores" },
                          { icon: FileText, label: "Downloadable PDF Report" },
                        ].map(({ icon: Icon, label }) => (
                          <div key={label} className="flex items-center gap-2.5">
                            <div className="w-5 h-5 rounded-md flex items-center justify-center shrink-0" style={{ background: "rgba(200,166,97,0.08)" }}>
                              <Icon className="w-3 h-3 text-[#C8A661]/70" />
                            </div>
                            <span className="text-xs text-white/65 font-medium">{label}</span>
                          </div>
                        ))}
                      </div>

                      <div className="rounded-xl p-3.5" style={{ background: "rgba(200,166,97,0.05)", border: "1px solid rgba(200,166,97,0.1)" }}>
                        <div className="flex items-center justify-center gap-4">
                          <div className="text-center">
                            <span className="text-xl font-black text-[#C8A661]">$49</span>
                            <span className="text-xs text-white/35 block mt-0.5">one-time report</span>
                          </div>
                          <div className="w-px h-8 bg-white/[0.08]" />
                          <div className="text-center">
                            <span className="text-xl font-black text-[#C8A661]">$149<span className="text-sm">/mo</span></span>
                            <span className="text-xs text-white/35 block mt-0.5">unlimited with Pro</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <Link href="/pricing?upgrade=cleanbi-pro">
                    <Button className="w-full font-black tracking-wide h-12" style={{ background: "linear-gradient(135deg, #D4B06A 0%, #C8A661 50%, #B8963F 100%)", color: "#0A1628", boxShadow: "0 2px 16px rgba(200,166,97,0.3)" }} data-testid="button-upgrade-map">
                      <Crown className="w-4 h-4 mr-2" /> Get Pro
                    </Button>
                  </Link>
                  <Link href="/saved-analyses">
                    <Button variant="outline" className="w-full text-xs font-semibold border-white/[0.08] text-white/45" data-testid="button-view-saved">
                      <Eye className="w-3.5 h-3.5 mr-1.5" /> View Your Saved Analysis
                    </Button>
                  </Link>
                </div>
              )}
            </motion.div>
          )}

          {/* Analyzing */}
          {phase === "analyzing" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              className="py-8 flex flex-col items-center gap-5"
            >
              <div className="relative w-20 h-20">
                <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(200,166,97,0.1)" strokeWidth="3" />
                  <circle cx="40" cy="40" r="34" fill="none" stroke="#C8A661" strokeWidth="3" strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 34}`} strokeDashoffset={`${2 * Math.PI * 34 * 0.25}`}
                    className="animate-spin" style={{ transformOrigin: "center", animationDuration: "1.5s", animationTimingFunction: "linear" }}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Crosshair className="w-6 h-6 text-[#C8A661]/60" />
                </div>
              </div>
              <div className="text-center space-y-1.5">
                <p className="text-sm font-bold text-white/85">Analyzing Location</p>
                <div className="flex items-center justify-center gap-3">
                  {["Census", "Competition", "Demographics"].map((step, i) => (
                    <span key={step} className="text-[9px] font-semibold uppercase tracking-wider text-[#C8A661]/50">{step}</span>
                  ))}
                </div>
                <p className="text-xs text-white/30 mt-1">Scoring 17 factors across multiple data sources</p>
              </div>
            </motion.div>
          )}

          {/* Error */}
          {phase === "error" && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
              <div className="rounded-xl p-4 border border-red-500/20 bg-red-500/10 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <p className="text-xs text-red-300">{errorMsg}</p>
              </div>
              <Button onClick={runAnalysis} variant="outline" className="w-full border-white/20 text-white/70 text-xs">
                Try Again
              </Button>
              {errorMsg?.includes("limit") && (
                <Link href="/pricing">
                  <Button className="w-full font-bold" style={{ background: "#C8A661", color: "#0A1628" }}>
                    Upgrade to Pro
                  </Button>
                </Link>
              )}
            </motion.div>
          )}

          {/* Results */}
          {phase === "done" && result && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
              {/* Grade card */}
              <div
                className="rounded-xl p-6 text-center relative overflow-hidden"
                style={{ background: `linear-gradient(135deg, ${gradeBg} 0%, rgba(10,22,40,0.95) 100%)`, border: `1px solid ${gradeColor}33`, boxShadow: `0 0 30px ${gradeColor}10, inset 0 1px 0 rgba(255,255,255,0.05)` }}
              >
                <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: `radial-gradient(circle at 50% 30%, ${gradeColor} 0%, transparent 60%)` }} />
                <div className="relative">
                  <div
                    className="text-5xl sm:text-7xl font-black leading-none mb-1"
                    style={{ color: gradeColor, fontFamily: "Bebas Neue, sans-serif", letterSpacing: 3, textShadow: `0 0 30px ${gradeColor}40` }}
                  >
                    {result.grade}
                  </div>
                  <div className="text-3xl font-black text-white tabular-nums mb-0.5">{result.cleanbiScore}</div>
                  <div className="text-xs text-white/35 uppercase tracking-[0.2em] mb-3">CLEANBI Score</div>
                  {opportunity && (
                    <span
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold"
                      style={{ background: opportunity.color + "18", color: opportunity.color, border: `1px solid ${opportunity.color}33`, boxShadow: `0 0 12px ${opportunity.color}15` }}
                    >
                      <CheckCircle2 className="w-3 h-3" /> {opportunity.label}
                    </span>
                  )}
                  {result.locationIntelligence?.locationType && (
                    <div className="mt-2.5">
                      {(() => {
                        const typeConfig: Record<string, { label: string; color: string; icon: typeof Store }> = {
                          existing_laundromat: { label: "Existing Laundromat", color: "#22C55E", icon: Store },
                          potential_site: { label: "New Site Opportunity", color: "#D4A017", icon: Target },
                          other_business: { label: "Market Opportunity", color: "#14B8A6", icon: TrendingUp },
                        };
                        const config = typeConfig[result.locationIntelligence!.locationType!] || typeConfig.other_business;
                        const TypeIcon = config.icon;
                        return (
                          <div className="flex flex-col items-center gap-1">
                            <span
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
                              style={{ background: config.color + "15", color: config.color, border: `1px solid ${config.color}30` }}
                              data-testid="badge-location-type"
                            >
                              <TypeIcon className="w-3 h-3" /> {config.label}
                            </span>
                            {result.locationIntelligence?.matchedLaundromat?.name && (
                              <span className="text-xs text-white/35" data-testid="text-matched-laundromat">
                                {result.locationIntelligence.matchedLaundromat.name}
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                  <div className="mt-4 pt-3" style={{ borderTop: `1px solid ${gradeColor}18` }}>
                    <p className="text-xs font-semibold text-white/55">{GRADE_LABELS[result.grade]}</p>
                  </div>
                </div>
              </div>

              {/* Executive Summary */}
              <div className="rounded-xl p-4 border border-white/[0.06]" style={{ background: "linear-gradient(135deg, #0D1F3C 0%, #0F2340 100%)" }}>
                <div className="flex items-center gap-1.5 mb-3">
                  <Sparkles className="w-3.5 h-3.5 text-[#C8A661]" />
                  <span className="text-xs font-bold text-white/50 uppercase tracking-[0.15em]">Quick Assessment</span>
                </div>
                <div className="space-y-2">
                  {(() => {
                    const bullets: { text: string; sentiment: "positive" | "neutral" | "caution" }[] = [];
                    if (result.medianIncome) {
                      bullets.push({
                        text: result.medianIncome > 55000
                          ? `Strong income area ($${Math.round(result.medianIncome / 1000)}k median)`
                          : `Moderate income area ($${Math.round(result.medianIncome / 1000)}k median)`,
                        sentiment: result.medianIncome > 55000 ? "positive" : "neutral",
                      });
                    }
                    if (result.competitorCount != null) {
                      bullets.push({
                        text: result.competitorCount <= 3
                          ? `Low competition (${result.competitorCount} competitors within 3mi)`
                          : result.competitorCount <= 7
                          ? `Moderate competition (${result.competitorCount} nearby)`
                          : `Competitive market (${result.competitorCount} competitors)`,
                        sentiment: result.competitorCount <= 3 ? "positive" : result.competitorCount <= 7 ? "neutral" : "caution",
                      });
                    }
                    if (result.walkScore != null) {
                      bullets.push({
                        text: result.walkScore >= 70
                          ? `Excellent walkability (${result.walkScore}/100)`
                          : result.walkScore >= 40
                          ? `Moderate foot traffic potential (Walk: ${result.walkScore})`
                          : `Car-dependent area (Walk: ${result.walkScore})`,
                        sentiment: result.walkScore >= 70 ? "positive" : result.walkScore >= 40 ? "neutral" : "caution",
                      });
                    }
                    if (bullets.length === 0) {
                      bullets.push({ text: `CLEANBI Score: ${result.cleanbiScore}/100`, sentiment: result.cleanbiScore >= 70 ? "positive" : "neutral" });
                    }
                    const sentimentColors = { positive: "#22C55E", neutral: "#FBBF24", caution: "#F97316" };
                    return bullets.map((b, i) => (
                      <div key={i} className="flex items-start gap-2.5 px-2.5 py-1.5 rounded-lg" style={{ background: `${sentimentColors[b.sentiment]}08` }}>
                        <div className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ background: sentimentColors[b.sentiment] }} />
                        <span className="text-xs text-white/65 leading-relaxed">{b.text}</span>
                      </div>
                    ));
                  })()}
                </div>
              </div>

              {/* Score bar */}
              <div className="rounded-xl p-3.5 border border-white/[0.06]" style={{ background: "linear-gradient(135deg, #0D1F3C 0%, #0F2340 100%)" }}>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs text-white/40 uppercase tracking-wider font-semibold">Investment Score</span>
                  <span className="text-sm font-black text-white tabular-nums">{result.cleanbiScore}<span className="text-white/30 font-normal text-xs">/100</span></span>
                </div>
                <div className="h-2.5 rounded-full bg-white/[0.08] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${result.cleanbiScore}%` }}
                    transition={{ duration: 1, ease: "easeOut", delay: 0.3 }}
                    className="h-full rounded-full"
                    style={{ background: `linear-gradient(90deg, ${gradeColor}aa, ${gradeColor})`, boxShadow: `0 0 8px ${gradeColor}40` }}
                  />
                </div>
              </div>

              {/* Key metrics at a glance */}
              <div className="grid grid-cols-2 gap-2">
                {result.medianIncome !== undefined && result.medianIncome !== null && (
                  <MetricCard icon={DollarSign} label="Income" value={`$${Math.round(result.medianIncome / 1000)}k`} sub="median" />
                )}
                {result.competitorCount !== undefined && result.competitorCount !== null ? (
                  <MetricCard icon={Building2} label="Competitors" value={String(result.competitorCount)} sub="within 3mi" />
                ) : null}
                {result.populationDensity !== undefined && (
                  <MetricCard icon={Users} label="Density" value={`${Math.round(result.populationDensity / 100) / 10}k`} sub="per mi\u00B2" />
                )}
                {result.walkScore !== undefined && (
                  <MetricCard icon={Footprints} label="Walk Score" value={String(result.walkScore)} sub={result.walkDescription || "/ 100"} />
                )}
              </div>

              {/* Revenue estimate */}
              {revenue && (
                <div className="rounded-xl p-4 relative overflow-hidden" style={{ background: "linear-gradient(135deg, #0D1F3C 0%, #0F2340 100%)", border: `1px solid ${gradeColor}22` }}>
                  <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: `radial-gradient(circle at 80% 50%, ${gradeColor} 0%, transparent 50%)` }} />
                  <div className="relative">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="w-3.5 h-3.5 text-[#C8A661]" />
                      <span className="text-xs text-white/45 uppercase tracking-wider font-semibold">Est. Monthly Revenue</span>
                    </div>
                    <p className="text-xl font-black text-white tabular-nums">
                      ${revenue.min.toLocaleString()} – ${revenue.max.toLocaleString()}
                    </p>
                    <p className="text-xs text-white/30 mt-1">{EBITDA_RANGE[result.grade]}</p>
                  </div>
                </div>
              )}

              {/* Expandable deep-dive sections */}
              <DeepDiveSection title="Demographics" icon={Users} defaultOpen>
                <div className="grid grid-cols-2 gap-2">
                  {result.deepIntelligence?.renterPercentage != null && (
                    <MiniStat label="Renters" value={`${Math.round(result.deepIntelligence.renterPercentage)}%`} hint="High = more demand" positive={result.deepIntelligence.renterPercentage > 40} />
                  )}
                  {result.deepIntelligence?.medianAge != null && (
                    <MiniStat label="Median Age" value={String(Math.round(result.deepIntelligence.medianAge))} />
                  )}
                  {result.deepIntelligence?.householdSize != null && (
                    <MiniStat label="Household Size" value={result.deepIntelligence.householdSize.toFixed(1)} />
                  )}
                  {result.deepIntelligence?.povertyRate != null && (
                    <MiniStat label="Poverty Rate" value={`${Math.round(result.deepIntelligence.povertyRate)}%`} />
                  )}
                  {result.deepIntelligence?.vacancyRate != null && (
                    <MiniStat label="Vacancy Rate" value={`${Math.round(result.deepIntelligence.vacancyRate)}%`} />
                  )}
                  {result.deepIntelligence?.laundryDemandIndex != null && (
                    <MiniStat label="Laundry Demand" value={String(Math.round(result.deepIntelligence.laundryDemandIndex))} hint="Higher = more need" positive={result.deepIntelligence.laundryDemandIndex > 50} />
                  )}
                </div>
              </DeepDiveSection>

              {!user ? (
                <AnonymousLockOverlay
                  subCopy="See competitor proximity, market saturation, and ratings breakdown with a free Pro trial."
                  minHeight={160}
                  lockedFieldCount={result.lockedFieldCount}
                >
                  <div className="p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white/50">Market Saturation</span>
                      <span className="text-xs font-bold text-white/80">—</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white/50">Nearest Competitor</span>
                      <span className="text-xs font-bold text-white/80">—</span>
                    </div>
                  </div>
                </AnonymousLockOverlay>
              ) : (
                <DeepDiveSection title="Competition" icon={Target}>
                  {result.deepIntelligence?.competitorInsights && (
                    <div className="space-y-2 mb-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-white/50">Market Saturation</span>
                        <span className="text-xs font-bold text-white/80">{result.deepIntelligence.competitorInsights.marketSaturation || "—"}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-white/50">Avg Competitor Rating</span>
                        <span className="text-xs font-bold text-white/80">{result.deepIntelligence.competitorInsights.avgRating?.toFixed(1) || "—"}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-white/50">Nearest Competitor</span>
                        <span className="text-xs font-bold text-white/80">{result.deepIntelligence.competitorInsights.nearestDistance ? `${result.deepIntelligence.competitorInsights.nearestDistance.toFixed(1)} mi` : "—"}</span>
                      </div>
                      {(result.deepIntelligence.competitorInsights.lowRatedCount ?? 0) > 0 && (
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-white/50">Low-Rated Competitors</span>
                          <span className="text-xs font-bold text-[#22C55E]">{result.deepIntelligence.competitorInsights.lowRatedCount} weak</span>
                        </div>
                      )}
                    </div>
                  )}
                  {result.competitors && result.competitors.length > 0 && (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {result.competitors.slice(0, 8).map((c, i) => (
                        <div key={c.id || i} className="flex items-center justify-between py-1.5 px-2 rounded-lg bg-white/[0.03]">
                          <div className="flex-1 min-w-0 mr-2">
                            <p className="text-xs font-semibold text-white/70 truncate">{c.name}</p>
                            <p className="text-xs text-white/30">{c.distance?.toFixed(1)} mi away</p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <Star className="w-2.5 h-2.5 text-yellow-400 fill-yellow-400" />
                            <span className="text-xs font-bold text-white/60">{c.rating?.toFixed(1)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </DeepDiveSection>
              )}

              <DeepDiveSection title="Foot Traffic & Accessibility" icon={Footprints}>
                <div className="space-y-3">
                  {result.trafficScore != null && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-white/50">Traffic Score</span>
                        <span className="text-xs font-bold text-white/80">{Math.round(result.trafficScore)} / 100</span>
                      </div>
                      <ScoreBar value={result.trafficScore} color="#C8A661" />
                    </div>
                  )}
                  {result.walkScore != null && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-white/50">Walk Score</span>
                        <span className="text-xs font-bold text-white/80">{result.walkScore} — {result.walkDescription || ""}</span>
                      </div>
                      <ScoreBar value={result.walkScore} color="#22C55E" />
                    </div>
                  )}
                  {result.transitScore != null && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-white/50">Transit Score</span>
                        <span className="text-xs font-bold text-white/80">{result.transitScore} — {result.transitDescription || ""}</span>
                      </div>
                      <ScoreBar value={result.transitScore} color="#3B82F6" />
                    </div>
                  )}
                  {result.bikeScore != null && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-white/50">Bike Score</span>
                        <span className="text-xs font-bold text-white/80">{result.bikeScore} — {result.bikeDescription || ""}</span>
                      </div>
                      <ScoreBar value={result.bikeScore} color="#A3E635" />
                    </div>
                  )}
                </div>
              </DeepDiveSection>

              {!user ? (
                <AnonymousLockOverlay
                  subCopy="Permit activity, home value trends, and neighborhood growth score — unlock with a free Pro trial."
                  minHeight={160}
                  lockedFieldCount={result.lockedFieldCount}
                >
                  <div className="p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white/50">Growth Score</span>
                      <span className="text-xs font-bold text-white/80">—</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white/50">Building Permits</span>
                      <span className="text-xs font-bold text-white/80">—</span>
                    </div>
                  </div>
                </AnonymousLockOverlay>
              ) : (
                <DeepDiveSection title="Growth Signals" icon={TrendingUp}>
                  {result.deepIntelligence?.growthScore ? (
                    <div className="space-y-2">
                      {result.deepIntelligence.growthScore.score != null && (
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-white/50">Growth Score</span>
                            <span className="text-xs font-bold text-white/80">{Math.round(result.deepIntelligence.growthScore.score)} / 100</span>
                          </div>
                          <ScoreBar value={result.deepIntelligence.growthScore.score} color="#C8A661" />
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        {result.deepIntelligence.growthScore.totalPermits != null && (
                          <MiniStat label="Building Permits" value={String(result.deepIntelligence.growthScore.totalPermits)} hint="Recent activity" />
                        )}
                        {result.deepIntelligence.growthScore.newConstructionPermits != null && (
                          <MiniStat label="New Construction" value={String(result.deepIntelligence.growthScore.newConstructionPermits)} />
                        )}
                        {result.deepIntelligence.growthScore.homeValueChange1Yr != null && (
                          <MiniStat label="Home Value (1yr)" value={`${result.deepIntelligence.growthScore.homeValueChange1Yr > 0 ? "+" : ""}${result.deepIntelligence.growthScore.homeValueChange1Yr.toFixed(1)}%`} positive={result.deepIntelligence.growthScore.homeValueChange1Yr > 0} />
                        )}
                        {result.deepIntelligence.growthScore.homeValueChange5Yr != null && (
                          <MiniStat label="Home Value (5yr)" value={`${result.deepIntelligence.growthScore.homeValueChange5Yr > 0 ? "+" : ""}${result.deepIntelligence.growthScore.homeValueChange5Yr.toFixed(1)}%`} positive={result.deepIntelligence.growthScore.homeValueChange5Yr > 0} />
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-white/30">Growth data not available for this area.</p>
                  )}
                </DeepDiveSection>
              )}

              {result.deepIntelligence?.propertyIntelligence && !user ? (
                <AnonymousLockOverlay
                  subCopy="Assessed value, year built, zoning, and motivated seller signals — available with a free Pro trial."
                  minHeight={160}
                  lockedFieldCount={result.lockedFieldCount}
                >
                  <div className="p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white/50">Assessed Value</span>
                      <span className="text-xs font-bold text-white/80">—</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white/50">Year Built</span>
                      <span className="text-xs font-bold text-white/80">—</span>
                    </div>
                  </div>
                </AnonymousLockOverlay>
              ) : result.deepIntelligence?.propertyIntelligence && user ? (
                <DeepDiveSection title="Property Intelligence" icon={Building2}>
                  <div className="space-y-2">
                    {result.deepIntelligence.propertyIntelligence.assessedValue != null && result.deepIntelligence.propertyIntelligence.assessedValue > 0 && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-white/50">Assessed Value</span>
                        <span className="text-xs font-bold text-white/80">${(result.deepIntelligence.propertyIntelligence.assessedValue / 1000).toFixed(0)}k</span>
                      </div>
                    )}
                    {result.deepIntelligence.propertyIntelligence.yearBuilt != null && result.deepIntelligence.propertyIntelligence.yearBuilt > 0 && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-white/50">Year Built</span>
                        <span className="text-xs font-bold text-white/80">{result.deepIntelligence.propertyIntelligence.yearBuilt}</span>
                      </div>
                    )}
                    {result.deepIntelligence.propertyIntelligence.buildingSqFt != null && result.deepIntelligence.propertyIntelligence.buildingSqFt > 0 && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-white/50">Building Size</span>
                        <span className="text-xs font-bold text-white/80">{result.deepIntelligence.propertyIntelligence.buildingSqFt.toLocaleString()} sq ft</span>
                      </div>
                    )}
                    {result.deepIntelligence.propertyIntelligence.zoning && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-white/50">Zoning</span>
                        <span className="text-xs font-bold text-white/80">{result.deepIntelligence.propertyIntelligence.zoning}</span>
                      </div>
                    )}
                    {result.deepIntelligence.propertyIntelligence.motivatedSellerScore != null && result.deepIntelligence.propertyIntelligence.motivatedSellerScore > 30 && (
                      <div className="rounded-lg p-2.5 border border-[#C8A661]/20 mt-2" style={{ background: "rgba(200,166,97,0.08)" }}>
                        <div className="flex items-center gap-1.5 mb-1">
                          <AlertCircle className="w-3 h-3 text-[#C8A661]" />
                          <span className="text-xs font-bold text-[#C8A661]">Motivated Seller Signal</span>
                        </div>
                        <p className="text-xs text-white/40">
                          Score: {result.deepIntelligence.propertyIntelligence.motivatedSellerScore}/100
                          {result.deepIntelligence.propertyIntelligence.hasLiens && " — Liens detected"}
                          {result.deepIntelligence.propertyIntelligence.inForeclosure && " — In foreclosure"}
                        </p>
                      </div>
                    )}
                  </div>
                </DeepDiveSection>
              ) : null}

              {/* Data confidence */}
              {result.dataQuality?.overallConfidence != null && (
                <div className="flex items-center justify-between px-1 py-1">
                  <span className="text-xs text-white/20">Data Confidence: {Math.round(result.dataQuality.overallConfidence)}%</span>
                  {result.dataQuality.sourcesUsed && (
                    <span className="text-xs text-white/15">{result.dataQuality.sourcesUsed.length} sources</span>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="space-y-2.5 pt-2">
                <Link href={`/cleanbi-explorer?address=${encodeURIComponent(result.address)}`}>
                  <Button
                    className="w-full font-black tracking-wide h-11"
                    style={{ background: "linear-gradient(135deg, #D4B06A 0%, #C8A661 50%, #B8963F 100%)", color: "#0A1628", boxShadow: "0 2px 12px rgba(200,166,97,0.25)" }}
                    data-testid="button-open-full-report"
                  >
                    <ArrowUpRight className="w-4 h-4 mr-2" /> Open Full Explorer Report
                  </Button>
                </Link>
                <div className="grid grid-cols-2 gap-2">
                  {onAddToCompare && (
                    <Button
                      variant="outline"
                      size="sm"
                      className={`w-full text-xs font-semibold ${isInCompare ? "text-[#2BB5B2] border-[#2BB5B2]/25" : "text-white/55 border-white/[0.1]"}`}
                      onClick={() => !isInCompare && onAddToCompare(result)}
                      disabled={isInCompare}
                      data-testid="button-add-to-compare-map"
                    >
                      <GitCompareArrows className="w-3 h-3 mr-1.5" />
                      {isInCompare ? "In Compare" : "Compare"}
                    </Button>
                  )}
                  {user && (
                    <Link href={`/my-laundromat?add=true&address=${encodeURIComponent(result.address)}&lat=${result.lat}&lng=${result.lng}&score=${result.cleanbiScore}`}>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full text-xs font-semibold border-white/[0.1] text-white/55"
                        data-testid="button-my-laundromat-map"
                      >
                        <Store className="w-3 h-3 mr-1.5" /> My Laundromat
                      </Button>
                    </Link>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${result.lat},${result.lng}`}
                    target="_blank" rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-medium text-white/40 transition-colors"
                    style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
                  >
                    <Navigation className="w-3 h-3" /> Directions
                  </a>
                  <a
                    href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${result.lat},${result.lng}`}
                    target="_blank" rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-medium text-white/40 transition-colors"
                    style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
                  >
                    <MapPinned className="w-3 h-3" /> Street View
                  </a>
                </div>
              </div>
            </motion.div>
          )}
        </div>
        )}

        {mapMode === "locator" && phase === "idle" && (
          <div className="px-4 py-3">
            <div className="rounded-lg p-3.5" style={{ background: "rgba(200,166,97,0.04)", border: "1px solid rgba(200,166,97,0.1)" }}>
              <div className="flex items-start gap-2.5">
                <BarChart3 className="w-4 h-4 text-[#C8A661] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[12px] font-semibold text-white/70 mb-1">Want investment analysis?</p>
                  <p className="text-xs text-white/35 leading-relaxed">
                    Switch to Analysis mode to unlock CLEANBI scoring with demographics, competition, and revenue estimates.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

// ─── Left Sidebar ─────────────────────────────────────────────────────────────

function LeftSidebar({
  isOpen, onClose, onNavigateTo, savedLocations, recentAnalyses,
}: {
  isOpen: boolean;
  onClose: () => void;
  onNavigateTo: (lat: number, lng: number, zoom?: number) => void;
  savedLocations: SavedLocation[];
  recentAnalyses: RecentAnalysis[];
}) {
  const [tab, setTab] = useState<"recent" | "saved">("recent");

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/40 z-10 sm:hidden"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            className="absolute top-0 left-0 h-full w-72 z-20 flex flex-col"
            style={{ background: "linear-gradient(180deg, #0C1A34 0%, #09152B 100%)", boxShadow: "4px 0 30px rgba(0,0,0,0.5)" }}
          >
            <div className="flex items-center justify-between px-4 py-3.5" style={{ borderBottom: "1px solid rgba(200,166,97,0.1)" }}>
              <div className="flex items-center gap-2">
                <MapPinned className="w-3.5 h-3.5 text-[#C8A661]/60" />
                <span className="text-xs font-black tracking-[0.12em] uppercase text-white/75">My Map</span>
              </div>
              <button onClick={onClose} className="p-1 rounded text-white/40 hover:text-white/70 hover:bg-white/[0.05] transition-colors" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
              {(["recent", "saved"] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-bold uppercase tracking-wider transition-all ${
                    tab === t ? "text-[#C8A661]" : "text-white/35 hover:text-white/55"
                  }`}
                  style={tab === t ? { borderBottom: "2px solid #C8A661", background: "rgba(200,166,97,0.04)" } : { borderBottom: "2px solid transparent" }}
                >
                  {t === "recent" ? <><History className="w-3.5 h-3.5" />Recent</> : <><Bookmark className="w-3.5 h-3.5" />Saved</>}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto py-1">
              {tab === "recent" && (
                recentAnalyses.length === 0 ? (
                  <div className="px-4 py-10 text-center">
                    <div className="w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center" style={{ background: "rgba(200,166,97,0.08)", border: "1px solid rgba(200,166,97,0.15)" }}>
                      <History className="w-5 h-5 text-[#C8A661]/40" />
                    </div>
                    <p className="text-xs font-semibold text-white/40 mb-1">No analyses yet</p>
                    <p className="text-xs text-white/30">Click a pin and run CLEANBI to get started</p>
                  </div>
                ) : (
                  recentAnalyses.map(r => (
                    <button
                      key={r.locationId}
                      onClick={() => r.lat != null && r.lng != null ? onNavigateTo(r.lat, r.lng, 15) : undefined}
                      className="w-full px-3 py-2.5 mx-1 text-left transition-colors rounded-lg"
                      style={{ marginBottom: "2px", width: "calc(100% - 8px)" }}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-semibold text-white/80 truncate">{r.name}</span>
                        <span
                          className="shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-lg text-sm font-black"
                          style={{ background: (GRADE_COLORS[r.grade] || "#C8A661") + "15", color: GRADE_COLORS[r.grade] || "#C8A661", border: `1px solid ${(GRADE_COLORS[r.grade] || "#C8A661")}25` }}
                        >
                          {r.grade}
                        </span>
                      </div>
                      <p className="text-xs text-white/30 truncate">{r.address}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs font-bold tabular-nums" style={{ color: GRADE_COLORS[r.grade] || "#C8A661" }}>{r.score}/100</span>
                        <span className="text-[9px] text-white/20">{GRADE_LABELS[r.grade]?.split(" — ")[0]}</span>
                      </div>
                    </button>
                  ))
                )
              )}

              {tab === "saved" && (
                savedLocations.length === 0 ? (
                  <div className="px-4 py-10 text-center">
                    <div className="w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center" style={{ background: "rgba(43,181,178,0.08)", border: "1px solid rgba(43,181,178,0.15)" }}>
                      <Bookmark className="w-5 h-5 text-[#2BB5B2]/40" />
                    </div>
                    <p className="text-xs font-semibold text-white/40 mb-1">No saved locations</p>
                    <p className="text-xs text-white/30">Bookmark locations to find them here</p>
                  </div>
                ) : (
                  savedLocations.map(s => (
                    <button
                      key={s.id}
                      onClick={() => onNavigateTo(s.lat, s.lng, 15)}
                      className="w-full px-3 py-2.5 mx-1 text-left transition-colors rounded-lg"
                      style={{ marginBottom: "2px", width: "calc(100% - 8px)" }}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-semibold text-white/80 truncate">{s.name}</span>
                        {s.grade ? (
                          <span
                            className="shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-lg text-sm font-black"
                            style={{ background: (GRADE_COLORS[s.grade] || "#C8A661") + "15", color: GRADE_COLORS[s.grade] || "#C8A661", border: `1px solid ${(GRADE_COLORS[s.grade] || "#C8A661")}25` }}
                          >
                            {s.grade}
                          </span>
                        ) : (
                          <span className="shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-bold text-white/25" style={{ border: "1px solid rgba(255,255,255,0.08)" }}>
                            --
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-white/30 truncate">{s.address}</p>
                      {s.score && (
                        <span className="text-xs font-bold tabular-nums mt-0.5 inline-block" style={{ color: GRADE_COLORS[s.grade || ""] || "#C8A661" }}>{s.score}/100</span>
                      )}
                    </button>
                  ))
                )
              )}
            </div>

            <div className="p-3.5" style={{ borderTop: "1px solid rgba(200,166,97,0.1)" }}>
              <Link href="/cleanbi-explorer">
                <Button className="w-full text-xs font-bold" variant="outline" style={{ borderColor: "rgba(200,166,97,0.3)", color: "#C8A661" }}>
                  <Crosshair className="w-3.5 h-3.5 mr-2" /> Open CLEANBI Explorer
                </Button>
              </Link>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Bottom Stats Bar ─────────────────────────────────────────────────────────

function StatsBar({ count, zoom }: { count: number; zoom: number }) {
  const { data: dbStats } = useQuery<{ total: number; states: number; cities: number }>({
    queryKey: ["/api/laundromats/stats"],
    staleTime: 300000,
  });

  return (
    <div
      className="absolute bottom-0 left-0 right-0 z-10 flex items-center justify-between gap-4 px-4 sm:px-5 py-2.5 pointer-events-auto"
      style={{ background: "linear-gradient(180deg, rgba(9,21,43,0.88) 0%, rgba(9,21,43,0.97) 100%)", borderTop: "1px solid rgba(200,166,97,0.1)", backdropFilter: "blur(12px)" }}
      data-testid="stats-bar-map"
    >
      <div className="flex items-center gap-4 sm:gap-5 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="relative">
            <div className="w-2 h-2 rounded-full bg-[#2BB5B2]" />
            <div className="absolute inset-0 w-2 h-2 rounded-full bg-[#2BB5B2] animate-ping opacity-40" />
          </div>
          <span className="text-xs font-bold text-white/75 tabular-nums">{count.toLocaleString()}</span>
          <span className="text-xs text-white/30">{zoom < CLUSTER_ZOOM_THRESHOLD ? "in view" : "visible"}</span>
        </div>
        {dbStats && (
          <>
            <div className="w-px h-3 bg-white/[0.08]" />
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="flex items-center gap-1.5">
                <Building2 className="w-3 h-3 text-[#C8A661]/70" />
                <span className="text-xs font-bold text-[#C8A661] tabular-nums">{dbStats.total.toLocaleString()}</span>
                <span className="text-[9px] text-white/25 hidden sm:inline">locations</span>
              </div>
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3 h-3 text-[#2BB5B2]/60" />
                <span className="text-xs font-semibold text-white/50 tabular-nums">{dbStats.states}</span>
                <span className="text-[9px] text-white/25 hidden sm:inline">states</span>
              </div>
              <div className="hidden sm:flex items-center gap-1.5">
                <Store className="w-3 h-3 text-white/20" />
                <span className="text-xs font-semibold text-white/45 tabular-nums">{dbStats.cities.toLocaleString()}</span>
                <span className="text-[9px] text-white/25">cities</span>
              </div>
            </div>
          </>
        )}
      </div>
      <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full" style={{ background: "rgba(200,166,97,0.06)", border: "1px solid rgba(200,166,97,0.12)" }}>
        <Shield className="w-2.5 h-2.5 text-[#C8A661]/60" />
        <span className="text-[9px] font-semibold tracking-[0.1em] uppercase text-[#C8A661]/60">WashBizHub</span>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

function SearchLanding({ onSearch, onNearMe }: { onSearch: (query: string) => void; onNearMe: () => void }) {
  const [query, setQuery] = useState("");
  const recentAnalyses = getRecent();
  const savedLocations = getSaved();

  const popularCities = [
    { name: "New York", state: "NY", lat: 40.7128, lng: -74.006 },
    { name: "Los Angeles", state: "CA", lat: 34.0522, lng: -118.2437 },
    { name: "Chicago", state: "IL", lat: 41.8781, lng: -87.6298 },
    { name: "Houston", state: "TX", lat: 29.7604, lng: -95.3698 },
    { name: "Miami", state: "FL", lat: 25.7617, lng: -80.1918 },
    { name: "Dallas", state: "TX", lat: 32.7767, lng: -96.797 },
    { name: "Atlanta", state: "GA", lat: 33.749, lng: -84.388 },
    { name: "Phoenix", state: "AZ", lat: 33.4484, lng: -112.074 },
    { name: "Philadelphia", state: "PA", lat: 39.9526, lng: -75.1652 },
    { name: "San Antonio", state: "TX", lat: 29.4241, lng: -98.4936 },
    { name: "Denver", state: "CO", lat: 39.7392, lng: -104.9903 },
    { name: "Seattle", state: "WA", lat: 47.6062, lng: -122.3321 },
  ];

  const { data: dbStats } = useQuery<{ total: number; states: number; cities: number }>({
    queryKey: ["/api/laundromats/stats"],
    staleTime: 300000,
  });

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden" style={{ background: "#0A1628" }}>
      <div className="flex-1 flex flex-col items-center justify-center px-4 relative overflow-y-auto">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "radial-gradient(circle at 50% 30%, #2BB5B2 0%, transparent 50%), radial-gradient(circle at 80% 70%, #C8A661 0%, transparent 40%)" }} />

        <div className="relative z-10 w-full max-w-2xl mx-auto text-center">
          <div className="flex items-center justify-center gap-3 mb-6">
            <img src={logoSquare} alt="WashBizHub" className="h-10 w-auto" />
            <div className="flex flex-col items-start leading-none">
              <span className="text-[13px] font-black tracking-[0.12em] uppercase text-[#2BB5B2]" style={{ textShadow: "0 0 20px rgba(43,181,178,0.3)" }}>
                Laundromat Locator
              </span>
              <span className="text-[9px] font-semibold tracking-wider uppercase text-white/25 mt-0.5">
                Find, Analyze & Compare
              </span>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-white mb-3 tracking-tight leading-tight">
            Find Laundromats Near You
          </h1>
          <p className="text-sm sm:text-base text-white/40 mb-8 max-w-lg mx-auto leading-relaxed">
            Search by city, address, ZIP code, or business name. Get directions, hours, reviews, competition analysis, and investment scores.
          </p>

          <div className="mb-4 flex flex-col sm:flex-row gap-2" style={{ filter: "drop-shadow(0 8px 32px rgba(0,0,0,0.4))" }}>
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#C8A661]/60 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && query.trim()) onSearch(query.trim());
                }}
                placeholder='Try "laundromats in Miami" or "123 Main St"'
                className="w-full pl-12 pr-4 py-4 sm:py-5 rounded-xl text-sm sm:text-base font-medium bg-[#0D1F3C] border border-[#C8A661]/20 text-white placeholder:text-white/25 focus:outline-none focus:border-[#C8A661]/50 focus:ring-2 focus:ring-[#C8A661]/15 transition-all duration-300"
                autoFocus
                data-testid="input-landing-search"
              />
            </div>
            <Button
              onClick={() => { if (query.trim()) onSearch(query.trim()); }}
              disabled={!query.trim()}
              className="sm:self-stretch px-6 py-4 sm:py-0 font-bold text-sm tracking-wide rounded-xl"
              style={{ background: query.trim() ? "#2BB5B2" : "rgba(43,181,178,0.2)", color: query.trim() ? "#0A1628" : "rgba(255,255,255,0.3)" }}
              data-testid="button-landing-search"
            >
              <Search className="w-4 h-4 mr-1.5" /> Search
            </Button>
          </div>

          <button
            onClick={onNearMe}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-[#2BB5B2]/80 transition-all duration-300 mb-10"
            style={{ background: "rgba(43,181,178,0.06)", border: "1px solid rgba(43,181,178,0.15)" }}
            data-testid="button-landing-near-me"
          >
            <LocateFixed className="w-4 h-4" />
            Use My Location
          </button>

          {dbStats && (
            <div className="flex items-center justify-center gap-6 mb-10 flex-wrap">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#C8A661]/60" />
                <span className="text-sm font-bold text-[#C8A661] tabular-nums">{dbStats.total.toLocaleString()}</span>
                <span className="text-xs text-white/30">locations</span>
              </div>
              <div className="w-px h-4 bg-white/[0.08]" />
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#2BB5B2]/60" />
                <span className="text-sm font-bold text-white/60 tabular-nums">{dbStats.states}</span>
                <span className="text-xs text-white/30">states</span>
              </div>
              <div className="w-px h-4 bg-white/[0.08]" />
              <div className="flex items-center gap-2">
                <Store className="w-4 h-4 text-white/30" />
                <span className="text-sm font-bold text-white/50 tabular-nums">{dbStats.cities.toLocaleString()}</span>
                <span className="text-xs text-white/30">cities</span>
              </div>
            </div>
          )}

          <div className="mb-8">
            <p className="text-xs font-bold text-white/25 uppercase tracking-[0.2em] mb-4">Popular Cities</p>
            <div className="flex flex-wrap justify-center gap-2">
              {popularCities.map(city => (
                <button
                  key={city.name}
                  onClick={() => onSearch(`${city.name}, ${city.state}`)}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold text-white/45 transition-all duration-200"
                  style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
                  data-testid={`button-city-${city.name.toLowerCase().replace(/\s/g, "-")}`}
                >
                  <MapPin className="w-3 h-3 inline mr-1 text-[#2BB5B2]/50" />
                  {city.name}, {city.state}
                </button>
              ))}
            </div>
          </div>

          {recentAnalyses.length > 0 && (
            <div className="mb-8">
              <p className="text-xs font-bold text-white/25 uppercase tracking-[0.2em] mb-3">Recent Analyses</p>
              <div className="flex flex-wrap justify-center gap-2">
                {recentAnalyses.slice(0, 5).map(r => (
                  <button
                    key={r.locationId}
                    onClick={() => onSearch(r.address)}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold text-white/50 transition-all duration-200"
                    style={{ background: "rgba(200,166,97,0.04)", border: "1px solid rgba(200,166,97,0.1)" }}
                  >
                    <span
                      className="inline-flex items-center justify-center w-5 h-5 rounded text-xs font-black"
                      style={{ background: (GRADE_COLORS[r.grade] || "#C8A661") + "15", color: GRADE_COLORS[r.grade] || "#C8A661" }}
                    >
                      {r.grade}
                    </span>
                    <span className="truncate max-w-[160px]">{r.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-lg mx-auto">
            {[
              { icon: Navigation, label: "Step-by-step directions", desc: "From your location" },
              { icon: Star, label: "Reviews & ratings", desc: "Real customer data" },
              { icon: BarChart3, label: "CLEANBI analysis", desc: "Investment scoring" },
            ].map(({ icon: Icon, label, desc }) => (
              <div key={label} className="flex items-center gap-3 px-3.5 py-3 rounded-lg text-left" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }}>
                <div className="w-8 h-8 rounded-md flex items-center justify-center shrink-0" style={{ background: "rgba(43,181,178,0.08)" }}>
                  <Icon className="w-4 h-4 text-[#2BB5B2]/60" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-white/60">{label}</p>
                  <p className="text-xs text-white/25">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CleanbiMapPage() {
  const { user, isAuthenticated } = useAuth();
  const [selectedLocation, setSelectedLocation] = useState<MapLaundromat | null>(null);
  const [mapTypeId, setMapTypeId] = useState("roadmap");
  const [mapMode, setMapMode] = useState<"locator" | "analysis">("locator");
  // Drive-time isochrone overlay — opt-in, defaults off so first-paint stays
  // fast and we don't burn Distance Matrix quota on every selection.
  const [showIsochrones, setShowIsochrones] = useState(false);
  // Native CLEANBI heatmap overlay (real scored reports, viewport-bounded).
  const [showCleanbiHeatmap, setShowCleanbiHeatmap] = useState(false);
  // Animated market story mode — guided fly-through from selectedLocation.
  const [showStory, setShowStory] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [zoom, setZoom] = useState(13);
  const [visibleCount, setVisibleCount] = useState(0);
  const [savedLocations, setSavedLocations] = useState<SavedLocation[]>(() => getSaved());
  const [recentAnalyses, setRecentAnalyses] = useState<RecentAnalysis[]>(() => getRecent());
  const [analysesUsed, setAnalysesUsed] = useState(0);
  const navigateToRef = useRef<((lat: number, lng: number, zoom?: number) => void) | null>(null);
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const hasUrlCoords = !isNaN(parseFloat(params.get("lat") || "")) && !isNaN(parseFloat(params.get("lng") || ""));
  const urlQuery = params.get("q") || params.get("search") || null;
  const [mapActive, setMapActive] = useState(hasUrlCoords || !!urlQuery);
  const [pendingSearch, setPendingSearch] = useState<string | null>(urlQuery);
  const [pendingGeo, setPendingGeo] = useState(false);

  const compare = useCompare();
  const [showCompareView, setShowCompareView] = useState(false);

  const { data: dbSavedAnalyses } = useQuery<{ analyses: any[] }>({
    queryKey: ["/api/analyses", { type: "cleanbi-map-save" }],
    queryFn: async () => {
      const res = await fetch("/api/analyses?type=cleanbi-map-save&limit=50", { credentials: "include" });
      if (!res.ok) return { analyses: [] };
      return res.json();
    },
    enabled: isAuthenticated,
    staleTime: 30000,
  });

  useEffect(() => {
    if (!dbSavedAnalyses?.analyses?.length) return;
    const dbLocations: SavedLocation[] = dbSavedAnalyses.analyses.map((a: any) => ({
      id: a.data?.locationId || `db-${a.id}`,
      name: a.title || a.data?.name || "Saved Location",
      address: a.data?.address || "",
      lat: a.data?.lat || 0,
      lng: a.data?.lng || 0,
      grade: a.data?.grade,
      score: a.data?.score,
      savedAt: a.createdAt || new Date().toISOString(),
    })).filter((loc: SavedLocation) => loc.lat && loc.lng);

    const localSaved = getSaved();
    const localIds = new Set(localSaved.map(s => s.id));
    const merged = [...localSaved];
    for (const dbLoc of dbLocations) {
      if (!localIds.has(dbLoc.id)) {
        merged.push(dbLoc);
      }
    }
    setSavedLocations(merged);
  }, [dbSavedAnalyses]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const lat = parseFloat(params.get("lat") || "");
    const lng = parseFloat(params.get("lng") || "");
    const z = parseInt(params.get("zoom") || "");
    if (!isNaN(lat) && !isNaN(lng)) {
      const tryNav = () => {
        if (navigateToRef.current) {
          navigateToRef.current(lat, lng, isNaN(z) ? 14 : z);
        } else {
          setTimeout(tryNav, 300);
        }
      };
      setTimeout(tryNav, 500);
    }
  }, []);

  const quota = useUsageQuota();
  const isSubscriber = quota.isUnlimited || (quota.tier !== "FREE" && quota.tier !== "ANONYMOUS");
  const freeLimit = 3;
  const canAnalyze = isAuthenticated
    ? (quota.isLoading || !quota.isAtLimit || quota.isUnlimited)
    : analysesUsed < freeLimit;

  const isSaved = selectedLocation ? savedLocations.some(s => s.id === selectedLocation.id) : false;

  const handleSave = async () => {
    if (!selectedLocation) return;
    const entry: SavedLocation = {
      id: selectedLocation.id,
      name: selectedLocation.name,
      address: selectedLocation.address,
      lat: selectedLocation.lat,
      lng: selectedLocation.lng,
      savedAt: new Date().toISOString(),
    };
    saveLocation(entry);
    setSavedLocations(getSaved());

    if (isAuthenticated) {
      try {
        const existing = dbSavedAnalyses?.analyses?.find(
          (a: any) => a.data?.locationId === selectedLocation.id
        );
        if (!existing) {
          await apiRequest("POST", "/api/analyses", {
            analysisType: "cleanbi-map-save",
            title: selectedLocation.name,
            data: {
              locationId: selectedLocation.id,
              name: selectedLocation.name,
              address: selectedLocation.address,
              lat: selectedLocation.lat,
              lng: selectedLocation.lng,
              rating: selectedLocation.rating,
              reviewCount: selectedLocation.reviewCount,
            },
          });
          queryClient.invalidateQueries({ queryKey: ["/api/analyses"] });
        }
      } catch (err) {
        console.error("Failed to save location to database:", err);
      }
    }
  };

  const handleUnsave = async () => {
    if (!selectedLocation) return;
    unsaveLocation(selectedLocation.id);
    setSavedLocations(getSaved());

    if (isAuthenticated) {
      try {
        const match = dbSavedAnalyses?.analyses?.find(
          (a: any) => a.data?.locationId === selectedLocation.id
        );
        if (match) {
          await apiRequest("DELETE", `/api/analyses/${match.id}`);
          queryClient.invalidateQueries({ queryKey: ["/api/analyses"] });
        }
      } catch (err) {
        console.error("Failed to remove location from database:", err);
      }
    }
  };

  const handleAnalyzed = (result: CleanbiAnalysis) => {
    if (!selectedLocation) return;
    if (!isAuthenticated) setAnalysesUsed(p => p + 1);
    quota.refetch();
    const entry: RecentAnalysis = {
      locationId: selectedLocation.id,
      name: selectedLocation.name,
      address: result.address || selectedLocation.address,
      grade: result.grade,
      score: result.cleanbiScore,
      lat: selectedLocation.lat,
      lng: selectedLocation.lng,
      analyzedAt: new Date().toISOString(),
    };
    addRecent(entry);
    setRecentAnalyses(getRecent());
    if (selectedLocation) {
      setSavedLocations(prev => prev.map(s =>
        s.id === selectedLocation.id ? { ...s, grade: result.grade, score: result.cleanbiScore } : s
      ));
    }
  };

  if (!mapActive) {
    return (
      <>
        <SEO
          title="Find Laundromats Near You — Hours & Reviews"
          description="Search for laundromats by city, address, or ZIP code. Get directions, hours, reviews, pricing, and investment analysis. 35,000+ US locations."
          canonicalUrl="/cleanbi-map"
          keywords="laundromat near me, find laundromat, laundromat locator, laundromat hours, laundromat reviews, coin laundry near me, self service laundry near me, laundromat directions, laundromat open now, 24 hour laundromat, laundromat with wifi, laundromat prices, laundromat finder, laundromat map, laundromat ratings, CLEANBI score, laundromat investment analysis, laundromat directory, washateria near me, laundry near me"
          type="website"
        />
        <SearchLanding
          onSearch={(q) => {
            setPendingSearch(q);
            setMapActive(true);
          }}
          onNearMe={() => {
            setPendingGeo(true);
            setMapActive(true);
          }}
        />
      </>
    );
  }

  return (
    <>
      <SEO
        title="Laundromat Locator — 35,000+ US Locations"
        description="Find the nearest laundromat with hours, ratings, reviews, directions, pricing, and amenities. Interactive map with 35,000+ verified US locations."
        canonicalUrl="/cleanbi-map"
        keywords="laundromat near me, find laundromat, laundromat locator, laundromat hours, laundromat reviews, coin laundry near me, self service laundry near me, laundromat directions, laundromat open now, 24 hour laundromat, laundromat with wifi, laundromat prices, laundromat finder, laundromat map, laundromat ratings, CLEANBI score, laundromat investment analysis, laundromat directory, washateria near me, laundry near me"
        type="website"
      />

      <div className="fixed inset-0 flex flex-col overflow-hidden" style={{ background: "#0A1628" }}>
        {/* Top header bar */}
        <div
          className="flex items-center justify-between px-3 sm:px-5 shrink-0 z-30 relative"
          style={{
            background: "linear-gradient(180deg, #0C1A34 0%, #09152B 100%)",
            minHeight: "52px",
          }}
        >
          <div className="absolute bottom-0 left-0 right-0 h-px" style={{ background: "linear-gradient(90deg, transparent 0%, rgba(43,181,178,0.25) 30%, rgba(200,166,97,0.2) 70%, transparent 100%)" }} />

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => { setMapActive(false); setPendingSearch(null); setPendingGeo(false); }}
              className="p-2 rounded-md text-white/45 hover:text-white/80 transition-colors"
              style={{ background: "rgba(255,255,255,0.04)" }}
              data-testid="button-back-to-search"
              title="Back to search"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-md text-white/45 hover:text-white/80 transition-colors"
              style={{ background: "rgba(255,255,255,0.04)" }}
              data-testid="button-open-sidebar"
            >
              <Filter className="w-4 h-4" />
            </button>
            <Link href="/">
              <img src={logoSquare} alt="WashBizHub" className="h-8 w-auto" />
            </Link>
            <div className="hidden sm:flex items-center gap-2 ml-1">
              <div className="w-px h-6 bg-white/[0.08]" />
              <Layers className="w-3.5 h-3.5" style={{ color: mapMode === "locator" ? "#2BB5B2" : "#C8A661" }} />
              <div className="flex flex-col leading-none">
                <span className="text-[11.5px] font-black tracking-[0.08em] uppercase" style={{ color: mapMode === "locator" ? "#2BB5B2" : "#C8A661", textShadow: `0 0 12px ${mapMode === "locator" ? "rgba(43,181,178,0.3)" : "rgba(200,166,97,0.3)"}` }}>
                  {mapMode === "locator" ? "Laundromat Locator" : "Investment Analysis"}
                </span>
                <span className="text-[8.5px] font-semibold tracking-wider uppercase text-white/25 mt-0.5">
                  {mapMode === "locator" ? "Find Laundromats Near You" : "Powered by CLEANBI"}
                </span>
              </div>
            </div>

            <div
              className="flex items-center ml-3 rounded-full p-[3px] cursor-pointer"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.07)", boxShadow: "inset 0 1px 2px rgba(0,0,0,0.2)" }}
              data-testid="toggle-map-mode"
            >
              <button
                onClick={() => setMapMode("locator")}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[10.5px] font-bold transition-all duration-300"
                style={mapMode === "locator"
                  ? { background: "#2BB5B2", color: "#0A1628", boxShadow: "0 0 10px rgba(43,181,178,0.4), 0 1px 3px rgba(0,0,0,0.3)" }
                  : { background: "transparent", color: "rgba(255,255,255,0.35)" }
                }
                data-testid="button-mode-locator"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Locator</span>
              </button>
              <button
                onClick={() => setMapMode("analysis")}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[10.5px] font-bold transition-all duration-300"
                style={mapMode === "analysis"
                  ? { background: "#C8A661", color: "#0A1628", boxShadow: "0 0 10px rgba(200,166,97,0.45), 0 1px 3px rgba(0,0,0,0.3)" }
                  : { background: "transparent", color: "rgba(255,255,255,0.35)" }
                }
                data-testid="button-mode-analysis"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Analysis</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {mapMode === "analysis" && (
              quota.isLoading ? null : isSubscriber ? (
                <span className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold tracking-wider uppercase"
                  style={{ background: "rgba(200,166,97,0.1)", color: "#C8A661", border: "1px solid rgba(200,166,97,0.18)", boxShadow: "0 0 8px rgba(200,166,97,0.1)" }}
                >
                  <Crown className="w-3.5 h-3.5" />
                  {quota.tier === "ENTERPRISE" ? "Enterprise" : quota.tier === "STARTER" ? "Starter" : "Pro"}
                </span>
              ) : (
                <Link href="/pricing?upgrade=cleanbi-pro">
                  <span className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all duration-200"
                    style={{
                      background: canAnalyze ? "rgba(200,166,97,0.07)" : "rgba(239,68,68,0.07)",
                      color: canAnalyze ? "#C8A661" : "#EF4444",
                      border: `1px solid ${canAnalyze ? "rgba(200,166,97,0.15)" : "rgba(239,68,68,0.18)"}`,
                    }}
                    data-testid="badge-free-analyses"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    {canAnalyze
                      ? `${isAuthenticated ? Math.max(0, quota.remaining) : Math.max(0, freeLimit - analysesUsed)} free left`
                      : "Upgrade for more"}
                  </span>
                </Link>
              )
            )}
            {mapMode === "analysis" && (
              <Link href="/cleanbi-explorer">
                <Button
                  size="sm"
                  className="text-xs font-black tracking-wide"
                  style={{ background: "linear-gradient(135deg, #D4B06A 0%, #C8A661 50%, #B8963F 100%)", color: "#0A1628", boxShadow: "0 0 14px rgba(200,166,97,0.3), 0 2px 4px rgba(0,0,0,0.3)" }}
                  data-testid="button-cleanbi-explorer"
                >
                  <Crosshair className="w-3.5 h-3.5 mr-1.5" />
                  <span className="hidden sm:inline">CLEANBI Explorer</span>
                  <span className="sm:hidden">Analyze</span>
                </Button>
              </Link>
            )}
            {!user && (
              <Link href="/sign-in">
                <Button size="sm" variant="outline" className="text-xs border-white/15 text-white/55 font-semibold">
                  Sign In
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Map area */}
        <div className="relative flex-1 overflow-hidden">
          <LazyGoogleMapsProvider>
            <MapLayer
              onSelect={setSelectedLocation}
              mapTypeId={mapTypeId}
              setMapTypeId={setMapTypeId}
              onZoomChange={setZoom}
              onCountChange={setVisibleCount}
              navigateToRef={navigateToRef}
              mapMode={mapMode}
              initialSearch={pendingSearch}
              initialGeo={pendingGeo}
              onSearchComplete={() => {
                setPendingSearch(null);
                setPendingGeo(false);
              }}
              isochroneTarget={selectedLocation ? { lat: selectedLocation.lat, lng: selectedLocation.lng } : null}
              showIsochrones={showIsochrones && !!selectedLocation}
              onCloseIsochrones={() => setShowIsochrones(false)}
              showCleanbiHeatmap={showCleanbiHeatmap}
              onCloseCleanbiHeatmap={() => setShowCleanbiHeatmap(false)}
              storyTarget={selectedLocation}
              showStory={showStory && !!selectedLocation}
              onCloseStory={() => setShowStory(false)}
            />

            {/* Layer toggles — bottom-left of map. Drive-time only enables
                when there's a selected location. Heatmap is always available.
                Each hides itself when on so the legend overlay drives off. */}
            <div className="absolute z-30 bottom-16 left-4 flex flex-col gap-2">
              {selectedLocation && !showIsochrones && (
                <button
                  type="button"
                  onClick={() => setShowIsochrones(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg shadow-lg backdrop-blur-md text-xs font-semibold transition-colors hover-elevate active-elevate-2"
                  style={{
                    background: "rgba(9,21,43,0.92)",
                    border: "1px solid rgba(200,166,97,0.30)",
                    color: "#C8A661",
                  }}
                  aria-label="Show drive-time isochrones"
                  data-testid="button-show-drive-time"
                >
                  <Clock className="w-3.5 h-3.5" />
                  Drive time
                </button>
              )}
              {!showCleanbiHeatmap && (
                <button
                  type="button"
                  onClick={() => setShowCleanbiHeatmap(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg shadow-lg backdrop-blur-md text-xs font-semibold transition-colors hover-elevate active-elevate-2"
                  style={{
                    background: "rgba(9,21,43,0.92)",
                    border: "1px solid rgba(239,68,68,0.40)",
                    color: "#EF4444",
                  }}
                  aria-label="Show CLEANBI heatmap"
                  data-testid="button-show-cleanbi-heatmap"
                >
                  <Flame className="w-3.5 h-3.5" />
                  CLEANBI heat
                </button>
              )}
              {selectedLocation && !showStory && (
                <button
                  type="button"
                  onClick={() => setShowStory(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg shadow-lg backdrop-blur-md text-xs font-semibold transition-colors hover-elevate active-elevate-2"
                  style={{
                    background: "rgba(9,21,43,0.92)",
                    border: "1px solid rgba(200,166,97,0.40)",
                    color: "#C8A661",
                  }}
                  aria-label="Play market tour"
                  data-testid="button-show-story-mode"
                >
                  <Film className="w-3.5 h-3.5" />
                  Market tour
                </button>
              )}
            </div>
          </LazyGoogleMapsProvider>

          {/* Left sidebar */}
          <LeftSidebar
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            onNavigateTo={(lat, lng, z) => {
              setSidebarOpen(false);
              navigateToRef.current?.(lat, lng, z);
            }}
            savedLocations={savedLocations}
            recentAnalyses={recentAnalyses}
          />

          {/* CLEANBI side panel */}
          <AnimatePresence>
            {selectedLocation && (
              <CleanbiPanel
                key={selectedLocation.id}
                location={selectedLocation}
                onClose={() => setSelectedLocation(null)}
                canAnalyze={canAnalyze}
                onAnalyzed={handleAnalyzed}
                isSaved={isSaved}
                onSave={handleSave}
                onUnsave={handleUnsave}
                user={user}
                mapMode={mapMode}
                onNavigateToLocation={(loc) => {
                  setSelectedLocation(loc);
                  navigateToRef.current?.(loc.lat, loc.lng, 15);
                }}
                onAddToCompare={(result) => {
                  compare.addToCompare({
                    address: result.address,
                    businessName: selectedLocation.name,
                    grade: result.grade,
                    score: result.cleanbiScore,
                    populationDensity: result.populationDensity,
                    medianIncome: result.medianIncome,
                    competitorCount: result.competitorCount,
                    trafficScore: result.trafficScore,
                    walkScore: result.walkScore,
                    transitScore: result.transitScore,
                    bikeScore: result.bikeScore,
                    opportunityLevel: result.opportunityLevel,
                    locationType: result.locationIntelligence?.locationType,
                  });
                }}
                isInCompare={compare.isInCompare(selectedLocation.address)}
              />
            )}
          </AnimatePresence>

          {/* Bottom stats bar */}
          <div className="absolute bottom-0 left-0 right-0 pointer-events-none z-10">
            <StatsBar count={visibleCount} zoom={zoom} />
          </div>
        </div>

        <CompareBar
          items={compare.items}
          onRemove={compare.removeFromCompare}
          onClear={compare.clearCompare}
          onCompare={() => setShowCompareView(true)}
        />

        {showCompareView && (
          <CompareView
            items={compare.items}
            onClose={() => setShowCompareView(false)}
          />
        )}
      </div>
    </>
  );
}
