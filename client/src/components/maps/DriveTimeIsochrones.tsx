import { useEffect, useRef, useState } from "react";
import { useMap } from "@vis.gl/react-google-maps";
import { Loader2, Clock, X } from "lucide-react";

/**
 * Drive-time isochrones overlay.
 *
 * Renders 5 / 10 / 15 minute drive-time polygons fetched from
 * POST /api/maps/isochrones. Imperative — uses google.maps.Polygon directly
 * because @vis.gl/react-google-maps does not export a Polygon component.
 *
 * Lifecycle: fetch on (lat, lng, minutes) change, recreate polygons,
 * remove on unmount or when toggled off via `enabled=false`.
 */

type LatLng = { lat: number; lng: number };
type IsochronePolygon = { minutes: number; points: LatLng[]; estimated: boolean };

interface Props {
  lat: number;
  lng: number;
  enabled: boolean;
  minutes?: number[];
  /** Re-position the map to fit all polygons after first load. Default false. */
  fitBounds?: boolean;
  onClose?: () => void;
}

// Color ramp tuned to read on dark map themes too.
const BAND_STYLES: Record<number, { fill: string; stroke: string; label: string }> = {
  5:  { fill: "#2BB5B2", stroke: "#2BB5B2", label: "5 min" },
  10: { fill: "#C8A661", stroke: "#C8A661", label: "10 min" },
  15: { fill: "#94A3B8", stroke: "#94A3B8", label: "15 min" },
};
function styleFor(min: number) {
  return BAND_STYLES[min] ?? { fill: "#6366F1", stroke: "#6366F1", label: `${min} min` };
}

export function DriveTimeIsochrones({
  lat, lng, enabled, minutes = [5, 10, 15], fitBounds = false, onClose,
}: Props) {
  const map = useMap();
  const polysRef = useRef<google.maps.Polygon[]>([]);
  const [loading, setLoading] = useState(false);
  const [polygons, setPolygons] = useState<IsochronePolygon[] | null>(null);
  const [estimated, setEstimated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch on coords/minutes change
  useEffect(() => {
    if (!enabled) { setPolygons(null); return; }
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch("/api/maps/isochrones", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lat, lng, minutes }),
    })
      .then(async (r) => {
        const json = await r.json();
        if (cancelled) return;
        if (!r.ok || !Array.isArray(json.polygons)) {
          setError("Couldn't load drive-time data.");
          return;
        }
        setPolygons(json.polygons);
        // Surface a heads-up when the server fell back to the geometric
        // approximation so the UI doesn't lie about precision.
        setEstimated(json.polygons.some((p: IsochronePolygon) => p.estimated));
      })
      .catch(() => { if (!cancelled) setError("Network error loading drive-time."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [enabled, lat, lng, minutes.join(",")]);

  // Render / clean up polygons whenever data or map changes
  useEffect(() => {
    polysRef.current.forEach((p) => p.setMap(null));
    polysRef.current = [];
    if (!map || !enabled || !polygons) return;

    // Largest band first so smaller bands draw on top.
    const sorted = [...polygons].sort((a, b) => b.minutes - a.minutes);
    sorted.forEach((band) => {
      const s = styleFor(band.minutes);
      const polygon = new google.maps.Polygon({
        paths: band.points,
        strokeColor: s.stroke,
        strokeOpacity: 0.85,
        strokeWeight: 2,
        fillColor: s.fill,
        fillOpacity: 0.18,
        clickable: false,
        zIndex: 100 - band.minutes, // smaller bands on top
        map,
      });
      polysRef.current.push(polygon);
    });

    if (fitBounds && polygons.length > 0) {
      const bounds = new google.maps.LatLngBounds();
      polygons.forEach((p) => p.points.forEach((pt) => bounds.extend(pt)));
      map.fitBounds(bounds, 40);
    }

    return () => {
      polysRef.current.forEach((p) => p.setMap(null));
      polysRef.current = [];
    };
  }, [map, enabled, polygons, fitBounds]);

  if (!enabled) return null;

  return (
    <div
      className="absolute z-30 top-4 right-4 rounded-lg shadow-lg backdrop-blur-md text-xs"
      style={{ background: "rgba(9,21,43,0.92)", border: "1px solid rgba(200,166,97,0.30)", minWidth: 168 }}
      data-testid="overlay-drive-time-legend"
    >
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-white/10">
        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-[#C8A661]" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-white/85">
            Drive Time
          </span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-white/50 hover:text-white -mr-1 p-0.5 rounded"
            aria-label="Hide drive-time overlay"
            data-testid="button-close-drive-time"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
      <div className="px-3 py-2 space-y-1">
        {loading && (
          <div className="flex items-center gap-1.5 text-white/60 py-1">
            <Loader2 className="w-3 h-3 animate-spin" />
            <span>Calculating…</span>
          </div>
        )}
        {error && <div className="text-red-300/90">{error}</div>}
        {!loading && !error && polygons && (
          <>
            {polygons
              .slice()
              .sort((a, b) => a.minutes - b.minutes)
              .map((band) => {
                const s = styleFor(band.minutes);
                return (
                  <div key={band.minutes} className="flex items-center gap-2" data-testid={`legend-band-${band.minutes}`}>
                    <span
                      className="inline-block w-3 h-3 rounded-sm border"
                      style={{ background: `${s.fill}30`, borderColor: s.stroke }}
                      aria-hidden="true"
                    />
                    <span className="text-white/85 font-medium">{s.label}</span>
                    <span className="text-white/40 text-[10px] ml-auto">drive</span>
                  </div>
                );
              })}
            {estimated && (
              <div className="text-[10px] text-white/40 pt-1 border-t border-white/10 mt-1.5">
                Estimated (no live traffic data)
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default DriveTimeIsochrones;
