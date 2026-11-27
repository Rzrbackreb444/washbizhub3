import { useEffect, useRef, useState } from "react";
import { useMap, useMapsLibrary } from "@vis.gl/react-google-maps";
import { Flame, X, Loader2 } from "lucide-react";

/**
 * Native CLEANBI heatmap overlay.
 *
 * Renders google.maps.visualization.HeatmapLayer over the current viewport,
 * fed by /api/maps/cleanbi-heatmap. Points are real scored CLEANBI reports
 * weighted by score (not synthetic). Refetches on map idle (zoom/pan stop)
 * with a debounce so we don't spam the endpoint.
 *
 * Lifecycle:
 *   - Loads `visualization` library on mount via useMapsLibrary.
 *   - Subscribes to map "idle" event for refetch trigger.
 *   - Cleans up layer + listener on unmount or `enabled=false`.
 */

interface Props {
  enabled: boolean;
  onClose?: () => void;
}

interface HeatPoint { lat: number; lng: number; weight: number; }

const HEAT_GRADIENT = [
  "rgba(0, 0, 0, 0)",
  "rgba(43, 181, 178, 0.35)",   // teal — low activity
  "rgba(43, 181, 178, 0.55)",
  "rgba(200, 166, 97, 0.65)",   // gold — medium
  "rgba(200, 166, 97, 0.85)",
  "rgba(239, 68, 68, 0.85)",    // red — high opportunity / high score
  "rgba(239, 68, 68, 1)",
];

export function CleanbiHeatmapLayer({ enabled, onClose }: Props) {
  const map = useMap();
  const visLib = useMapsLibrary("visualization");
  const layerRef = useRef<google.maps.visualization.HeatmapLayer | null>(null);
  const debounceRef = useRef<number | null>(null);
  const [count, setCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);

  // Fetch + render. Bounded by current viewport so the server never returns
  // a global firehose. Capped at 1000 points client-side too.
  useEffect(() => {
    if (!enabled || !map || !visLib) return;

    const fetchAndRender = async () => {
      const bounds = map.getBounds();
      if (!bounds) return;
      const ne = bounds.getNorthEast();
      const sw = bounds.getSouthWest();
      const params = new URLSearchParams({
        north: ne.lat().toFixed(5),
        south: sw.lat().toFixed(5),
        east: ne.lng().toFixed(5),
        west: sw.lng().toFixed(5),
        limit: "1000",
      });
      setLoading(true);
      try {
        const r = await fetch(`/api/maps/cleanbi-heatmap?${params.toString()}`);
        const json = await r.json();
        if (!r.ok || !Array.isArray(json.points)) return;

        const data = (json.points as HeatPoint[]).map((p) => ({
          location: new google.maps.LatLng(p.lat, p.lng),
          weight: p.weight,
        }));

        // Recreate the layer rather than mutate — HeatmapLayer mutates ok
        // but recreating with the new data array is simpler and equally fast.
        if (layerRef.current) {
          layerRef.current.setData(data);
        } else {
          layerRef.current = new visLib.HeatmapLayer({
            data,
            map,
            radius: 32,
            opacity: 0.75,
            dissipating: true,
            gradient: HEAT_GRADIENT,
          });
        }
        setCount(json.count ?? data.length);
      } catch {
        // Soft-fail — overlay just won't update; don't crash the map.
      } finally {
        setLoading(false);
      }
    };

    // Debounce idle: fast pans/zooms collapse to one fetch.
    const onIdle = () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
      debounceRef.current = window.setTimeout(fetchAndRender, 300);
    };

    fetchAndRender();
    const listener = map.addListener("idle", onIdle);

    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
      google.maps.event.removeListener(listener);
      if (layerRef.current) {
        layerRef.current.setMap(null);
        layerRef.current = null;
      }
    };
  }, [enabled, map, visLib]);

  if (!enabled) return null;

  return (
    <div
      className="absolute z-30 top-4 right-4 rounded-lg shadow-lg backdrop-blur-md text-xs"
      style={{ background: "rgba(9,21,43,0.92)", border: "1px solid rgba(200,166,97,0.30)", minWidth: 200 }}
      data-testid="overlay-cleanbi-heatmap-legend"
    >
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-white/10">
        <div className="flex items-center gap-1.5">
          <Flame className="w-3.5 h-3.5 text-[#EF4444]" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-white/85">
            CLEANBI Heat
          </span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-white/50 hover:text-white -mr-1 p-0.5 rounded"
            aria-label="Hide CLEANBI heatmap"
            data-testid="button-close-cleanbi-heatmap"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
      <div className="px-3 py-2 space-y-1.5">
        {/* Gradient bar — visualizes the same ramp the layer uses. */}
        <div
          className="h-2 rounded-sm w-full"
          style={{
            background:
              "linear-gradient(to right, rgba(43,181,178,0.55), rgba(200,166,97,0.85), rgba(239,68,68,1))",
          }}
        />
        <div className="flex justify-between text-[10px] text-white/60">
          <span>Lower score</span>
          <span>Higher score</span>
        </div>
        <div className="pt-1 border-t border-white/10 text-[10px] text-white/50 flex items-center gap-1.5">
          {loading ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin" /> Updating…
            </>
          ) : (
            <span>{count.toLocaleString()} scored points in view</span>
          )}
        </div>
      </div>
    </div>
  );
}

export default CleanbiHeatmapLayer;
