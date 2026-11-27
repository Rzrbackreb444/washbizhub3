import { useEffect, useRef, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Users,
  DollarSign,
  Flame,
  MapPin,
  Loader2,
  ZoomIn,
  ZoomOut,
  Layers,
  Info
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export type VisualizationType = "heatmap" | "dotDensity" | "income";

interface DotDensityMapProps {
  lat: number;
  lng: number;
  address?: string;
  population?: number;
  medianIncome?: number;
  radius?: number; // in miles
  showControls?: boolean;
  initialView?: VisualizationType;
  onViewChange?: (view: VisualizationType) => void;
  height?: string;
  competitors?: Array<{
    lat: number;
    lng: number;
    name: string;
    rating?: number;
    reviewCount?: number;
    distance?: number;
  }>;
  className?: string;
}

// Generate random points within a radius (simulating census tract distribution)
function generateDotDensityPoints(
  centerLat: number,
  centerLng: number,
  population: number,
  radiusMiles: number,
  dotsPerPerson: number = 50 // 1 dot per X people
): Array<{ lat: number; lng: number; weight: number }> {
  const numDots = Math.min(Math.floor(population / dotsPerPerson), 2000); // Cap at 2000 dots for performance
  const points: Array<{ lat: number; lng: number; weight: number }> = [];
  
  // Convert miles to degrees (approximate)
  const latDegrees = radiusMiles / 69;
  const lngDegrees = radiusMiles / (69 * Math.cos(centerLat * Math.PI / 180));
  
  for (let i = 0; i < numDots; i++) {
    // Generate random point within circle using rejection sampling
    let x, y;
    do {
      x = (Math.random() * 2 - 1);
      y = (Math.random() * 2 - 1);
    } while (x * x + y * y > 1);
    
    // Apply realistic clustering - more dots near center (urban), fewer at edges (suburban)
    const clusterFactor = Math.pow(Math.random(), 0.7); // Bias toward center
    x *= clusterFactor;
    y *= clusterFactor;
    
    points.push({
      lat: centerLat + y * latDegrees,
      lng: centerLng + x * lngDegrees,
      weight: 1
    });
  }
  
  return points;
}

// Generate income-colored points
function generateIncomePoints(
  centerLat: number,
  centerLng: number,
  population: number,
  medianIncome: number,
  radiusMiles: number
): Array<{ lat: number; lng: number; incomeLevel: 'high' | 'medium' | 'low' }> {
  const numDots = Math.min(Math.floor(population / 75), 1500);
  const points: Array<{ lat: number; lng: number; incomeLevel: 'high' | 'medium' | 'low' }> = [];
  
  const latDegrees = radiusMiles / 69;
  const lngDegrees = radiusMiles / (69 * Math.cos(centerLat * Math.PI / 180));
  
  // Income distribution based on median
  const highIncomeThreshold = medianIncome * 1.5;
  const lowIncomeThreshold = medianIncome * 0.6;
  
  for (let i = 0; i < numDots; i++) {
    let x, y;
    do {
      x = (Math.random() * 2 - 1);
      y = (Math.random() * 2 - 1);
    } while (x * x + y * y > 1);
    
    // Simulate income clustering - higher income further from center typically
    const distanceFromCenter = Math.sqrt(x * x + y * y);
    const baseIncome = medianIncome * (0.7 + distanceFromCenter * 0.6 + Math.random() * 0.4);
    
    let incomeLevel: 'high' | 'medium' | 'low';
    if (baseIncome >= highIncomeThreshold) {
      incomeLevel = 'high';
    } else if (baseIncome <= lowIncomeThreshold) {
      incomeLevel = 'low';
    } else {
      incomeLevel = 'medium';
    }
    
    points.push({
      lat: centerLat + y * latDegrees,
      lng: centerLng + x * lngDegrees,
      incomeLevel
    });
  }
  
  return points;
}

const INCOME_COLORS = {
  high: "#22C55E", // green
  medium: "#3B82F6", // blue
  low: "#F97316", // low income
};

const VIEW_LABELS = {
  heatmap: { label: "Opportunity Heatmap", icon: Flame, description: "Shows business opportunity zones" },
  dotDensity: { label: "Population Density", icon: Users, description: "Each dot = 50 households" },
  income: { label: "Income Overlay", icon: DollarSign, description: "Color-coded by income level" },
};

export function DotDensityMap({
  lat,
  lng,
  address,
  population = 50000,
  medianIncome = 65000,
  radius = 3,
  showControls = true,
  initialView = "dotDensity",
  onViewChange,
  height = "400px",
  competitors = [],
  className = "",
}: DotDensityMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const heatmapRef = useRef<google.maps.visualization.HeatmapLayer | null>(null);
  const circlesRef = useRef<google.maps.Circle[]>([]);
  const centerMarkerRef = useRef<google.maps.Marker | null>(null);
  
  const [isLoaded, setIsLoaded] = useState(false);
  const [viewType, setViewType] = useState<VisualizationType>(initialView);
  const [dotSize, setDotSize] = useState(4);
  const [showCompetitors, setShowCompetitors] = useState(true);
  const [showRadiusRings, setShowRadiusRings] = useState(true);

  // Load Google Maps
  useEffect(() => {
    const loadGoogleMaps = () => {
      if (window.google?.maps) {
        setIsLoaded(true);
        return;
      }
      
      const existingScript = document.querySelector('script[src*="maps.googleapis.com"]');
      if (existingScript) {
        existingScript.addEventListener('load', () => setIsLoaded(true));
        return;
      }
      
      const script = document.createElement("script");
      script.src = `https://maps.googleapis.com/maps/api/js?key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY}&libraries=visualization,places`;
      script.async = true;
      script.defer = true;
      script.onload = () => setIsLoaded(true);
      document.head.appendChild(script);
    };
    
    loadGoogleMaps();
  }, []);

  // Initialize map
  useEffect(() => {
    if (!isLoaded || !mapRef.current || !window.google) return;
    
    mapInstance.current = new window.google.maps.Map(mapRef.current, {
      center: { lat, lng },
      zoom: 12,
      mapTypeId: "roadmap",
      styles: [
        { featureType: "poi", stylers: [{ visibility: "off" }] },
        { featureType: "transit", stylers: [{ visibility: "simplified" }] },
      ],
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: true,
    });
    
    // Add center marker
    centerMarkerRef.current = new window.google.maps.Marker({
      position: { lat, lng },
      map: mapInstance.current,
      icon: {
        path: window.google.maps.SymbolPath.CIRCLE,
        scale: 12,
        fillColor: "#C8A661",
        fillOpacity: 1,
        strokeColor: "#FFFFFF",
        strokeWeight: 3,
      },
      title: address || "Analysis Location",
      zIndex: 1000,
    });
    
    // Add radius rings
    if (showRadiusRings) {
      addRadiusRings();
    }
    
    // Initial render
    renderVisualization();
    
    return () => {
      clearAllLayers();
    };
  }, [isLoaded, lat, lng]);

  // Update visualization when view type changes
  useEffect(() => {
    if (!mapInstance.current) return;
    renderVisualization();
  }, [viewType, dotSize, population, medianIncome, radius]);

  // Update competitors
  useEffect(() => {
    if (!mapInstance.current) return;
    renderCompetitors();
  }, [showCompetitors, competitors, isLoaded]);

  // Update radius rings
  useEffect(() => {
    if (!mapInstance.current) return;
    clearRadiusRings();
    if (showRadiusRings) {
      addRadiusRings();
    }
  }, [showRadiusRings, radius]);

  const clearAllLayers = useCallback(() => {
    // Clear markers
    markersRef.current.forEach(m => m.setMap(null));
    markersRef.current = [];
    
    // Clear heatmap
    if (heatmapRef.current) {
      heatmapRef.current.setMap(null);
      heatmapRef.current = null;
    }
    
    // Clear circles
    circlesRef.current.forEach(c => c.setMap(null));
    circlesRef.current = [];
  }, []);

  const clearRadiusRings = useCallback(() => {
    circlesRef.current.forEach(c => c.setMap(null));
    circlesRef.current = [];
  }, []);

  const addRadiusRings = useCallback(() => {
    if (!mapInstance.current) return;
    
    const radiusOptions = [1, 3, 5]; // miles
    const colors = ["#C8A661", "#C8A661", "#C8A661"];
    
    radiusOptions.forEach((r, i) => {
      if (r <= radius) {
        const circle = new window.google.maps.Circle({
          map: mapInstance.current!,
          center: { lat, lng },
          radius: r * 1609.34, // Convert miles to meters
          strokeColor: colors[i],
          strokeOpacity: 0.6,
          strokeWeight: 2,
          fillColor: "transparent",
          fillOpacity: 0,
        });
        circlesRef.current.push(circle);
      }
    });
  }, [lat, lng, radius]);

  const renderCompetitors = useCallback(() => {
    // Clear existing competitor markers (but keep dot density markers)
    const competitorMarkers = markersRef.current.filter(m => (m as any).isCompetitor);
    competitorMarkers.forEach(m => m.setMap(null));
    markersRef.current = markersRef.current.filter(m => !(m as any).isCompetitor);
    
    if (!showCompetitors || !mapInstance.current) return;
    
    competitors.forEach((comp) => {
      const marker = new window.google.maps.Marker({
        position: { lat: comp.lat, lng: comp.lng },
        map: mapInstance.current!,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: "#EF4444",
          fillOpacity: 0.9,
          strokeColor: "#FFFFFF",
          strokeWeight: 2,
        },
        title: comp.name,
        zIndex: 500,
      });
      
      (marker as any).isCompetitor = true;
      
      const infoWindow = new window.google.maps.InfoWindow({
        content: `
          <div style="padding: 8px; font-family: system-ui; min-width: 140px;">
            <div style="font-weight: bold; font-size: 13px; margin-bottom: 4px;">${comp.name}</div>
            ${comp.rating ? `<div style="font-size: 12px; color: #666;">★ ${comp.rating} (${comp.reviewCount || 0} reviews)</div>` : ''}
            ${comp.distance ? `<div style="font-size: 11px; color: #888; margin-top: 2px;">${comp.distance.toFixed(1)} mi away</div>` : ''}
          </div>
        `,
      });
      
      marker.addListener("click", () => infoWindow.open(mapInstance.current!, marker));
      markersRef.current.push(marker);
    });
  }, [showCompetitors, competitors]);

  const renderVisualization = useCallback(() => {
    if (!mapInstance.current || !window.google) return;
    
    // Clear existing visualization markers (not competitor markers)
    const vizMarkers = markersRef.current.filter(m => !(m as any).isCompetitor);
    vizMarkers.forEach(m => m.setMap(null));
    markersRef.current = markersRef.current.filter(m => (m as any).isCompetitor);
    
    // Clear heatmap
    if (heatmapRef.current) {
      heatmapRef.current.setMap(null);
      heatmapRef.current = null;
    }
    
    switch (viewType) {
      case "heatmap":
        renderHeatmap();
        break;
      case "dotDensity":
        renderDotDensity();
        break;
      case "income":
        renderIncomeOverlay();
        break;
    }
  }, [viewType, dotSize, population, medianIncome, radius, lat, lng]);

  const renderHeatmap = useCallback(() => {
    if (!mapInstance.current) return;
    
    const points = generateDotDensityPoints(lat, lng, population, radius, 30);
    
    heatmapRef.current = new window.google.maps.visualization.HeatmapLayer({
      data: points.map(p => ({
        location: new window.google.maps.LatLng(p.lat, p.lng),
        weight: p.weight,
      })),
      map: mapInstance.current,
      radius: 40,
      opacity: 0.7,
      gradient: [
        "rgba(0, 255, 0, 0)",
        "rgba(0, 255, 0, 0.4)",
        "rgba(255, 255, 0, 0.6)",
        "rgba(255, 165, 0, 0.8)",
        "rgba(255, 0, 0, 1)",
      ],
    });
  }, [lat, lng, population, radius]);

  const renderDotDensity = useCallback(() => {
    if (!mapInstance.current) return;
    
    const points = generateDotDensityPoints(lat, lng, population, radius, 50);
    
    points.forEach(point => {
      const marker = new window.google.maps.Marker({
        position: { lat: point.lat, lng: point.lng },
        map: mapInstance.current!,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: dotSize,
          fillColor: "#3B82F6",
          fillOpacity: 0.6,
          strokeColor: "#1E40AF",
          strokeWeight: 0.5,
        },
        clickable: false,
      });
      markersRef.current.push(marker);
    });
  }, [lat, lng, population, radius, dotSize]);

  const renderIncomeOverlay = useCallback(() => {
    if (!mapInstance.current) return;
    
    const points = generateIncomePoints(lat, lng, population, medianIncome, radius);
    
    points.forEach(point => {
      const marker = new window.google.maps.Marker({
        position: { lat: point.lat, lng: point.lng },
        map: mapInstance.current!,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: dotSize,
          fillColor: INCOME_COLORS[point.incomeLevel],
          fillOpacity: 0.7,
          strokeColor: "#FFFFFF",
          strokeWeight: 0.3,
        },
        clickable: false,
      });
      markersRef.current.push(marker);
    });
  }, [lat, lng, population, medianIncome, radius, dotSize]);

  const handleViewChange = (newView: VisualizationType) => {
    setViewType(newView);
    onViewChange?.(newView);
  };

  const handleZoom = (direction: 'in' | 'out') => {
    if (!mapInstance.current) return;
    const currentZoom = mapInstance.current.getZoom() || 12;
    mapInstance.current.setZoom(direction === 'in' ? currentZoom + 1 : currentZoom - 1);
  };

  return (
    <div className={`relative ${className}`}>
      {showControls && (
        <div className="absolute top-3 left-3 z-10 flex flex-col gap-2">
          <Card className="bg-background/95 backdrop-blur shadow-lg">
            <CardContent className="p-2">
              <Tabs value={viewType} onValueChange={(v) => handleViewChange(v as VisualizationType)}>
                <TabsList className="grid grid-cols-3 h-8">
                  <TabsTrigger value="heatmap" className="text-xs gap-1 px-2" data-testid="tab-heatmap">
                    <Flame className="w-3 h-3" />
                    <span className="hidden sm:inline">Heatmap</span>
                  </TabsTrigger>
                  <TabsTrigger value="dotDensity" className="text-xs gap-1 px-2" data-testid="tab-dot-density">
                    <Users className="w-3 h-3" />
                    <span className="hidden sm:inline">Population</span>
                  </TabsTrigger>
                  <TabsTrigger value="income" className="text-xs gap-1 px-2" data-testid="tab-income">
                    <DollarSign className="w-3 h-3" />
                    <span className="hidden sm:inline">Income</span>
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      )}

      {showControls && (
        <div className="absolute top-3 right-3 z-10 flex flex-col gap-2">
          <Card className="bg-background/95 backdrop-blur shadow-lg">
            <CardContent className="p-2 space-y-2">
              <div className="flex items-center gap-2">
                <Button size="icon" aria-label="Zoom in" variant="ghost" className="h-7 w-7" onClick={() => handleZoom('in')} data-testid="button-zoom-in">
                  <ZoomIn className="w-4 h-4" />
                </Button>
                <Button size="icon" aria-label="Zoom out" variant="ghost" className="h-7 w-7" onClick={() => handleZoom('out')} data-testid="button-zoom-out">
                  <ZoomOut className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="competitors"
                  checked={showCompetitors}
                  onCheckedChange={setShowCompetitors}
                  className="scale-75"
                />
                <Label htmlFor="competitors" className="text-xs cursor-pointer">
                  Competitors
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="radius"
                  checked={showRadiusRings}
                  onCheckedChange={setShowRadiusRings}
                  className="scale-75"
                />
                <Label htmlFor="radius" className="text-xs cursor-pointer">
                  Radius Rings
                </Label>
              </div>
              {(viewType === "dotDensity" || viewType === "income") && (
                <div className="pt-1 border-t">
                  <Label className="text-xs text-muted-foreground">Dot Size</Label>
                  <Slider
                    value={[dotSize]}
                    onValueChange={([v]) => setDotSize(v)}
                    min={2}
                    max={8}
                    step={1}
                    className="w-20 mt-1"
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Legend */}
      <div className="absolute bottom-3 left-3 z-10">
        <Card className="bg-background/95 backdrop-blur shadow-lg">
          <CardContent className="p-3">
            <div className="flex items-center gap-1 text-xs font-medium mb-2">
              <Layers className="w-3 h-3" />
              Legend
            </div>
            
            {viewType === "heatmap" && (
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <span>High Opportunity</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <div className="w-3 h-3 rounded-full bg-yellow-500" />
                  <span>Medium Opportunity</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <span>Lower Density</span>
                </div>
              </div>
            )}
            
            {viewType === "dotDensity" && (
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs">
                  <div className="w-3 h-3 rounded-full bg-blue-500" />
                  <span>1 dot = 50 households</span>
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {Math.min(Math.floor(population / 50), 2000).toLocaleString()} dots shown
                </div>
              </div>
            )}
            
            {viewType === "income" && (
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: INCOME_COLORS.high }} />
                  <span>High Income ($100K+)</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: INCOME_COLORS.medium }} />
                  <span>Medium Income</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: INCOME_COLORS.low }} />
                  <span>Lower Income (&lt;$40K)</span>
                </div>
              </div>
            )}
            
            <div className="border-t mt-2 pt-2 space-y-1">
              <div className="flex items-center gap-2 text-xs">
                <div className="w-3 h-3 rounded-full bg-[#C8A661] border border-white" />
                <span>Your Location</span>
              </div>
              {showCompetitors && competitors.length > 0 && (
                <div className="flex items-center gap-2 text-xs">
                  <div className="w-3 h-3 rounded-full bg-red-500 border border-white" />
                  <span>Competitor ({competitors.length})</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Map Container */}
      <div
        ref={mapRef}
        style={{ height }}
        className="w-full rounded-lg overflow-hidden border"
      />
      
      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted/50 rounded-lg">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Loading map...</span>
          </div>
        </div>
      )}
    </div>
  );
}

// Simplified version for reports/embeds
export function DotDensityMapSimple({
  lat,
  lng,
  population = 50000,
  medianIncome = 65000,
  radius = 3,
  height = "300px",
}: {
  lat: number;
  lng: number;
  population?: number;
  medianIncome?: number;
  radius?: number;
  height?: string;
}) {
  return (
    <DotDensityMap
      lat={lat}
      lng={lng}
      population={population}
      medianIncome={medianIncome}
      radius={radius}
      height={height}
      showControls={false}
      initialView="dotDensity"
    />
  );
}
