import { useEffect, useRef, useState } from "react";
import { useMap } from "@vis.gl/react-google-maps";
import { Play, Pause, SkipForward, X, ChevronLeft, ChevronRight, Film } from "lucide-react";

/**
 * Animated map story mode.
 *
 * Plays a guided camera fly-through across an array of stops, each with
 * its own narration. Drives the underlying Google Map with panTo + setZoom,
 * lets users pause / step / skip, and exits cleanly without leaving stale
 * map state behind.
 *
 * Stops are passed in by the parent — this component is dumb about what
 * a "competitor" or "subject" means; it just animates between coords.
 *
 * Lifecycle:
 *   - On enable, jumps to stop 0 and starts the auto-advance timer.
 *   - panTo + setZoom run synchronously; we wait `holdMs` before advancing.
 *   - On unmount or `enabled=false`, all timers are cleared.
 *
 * Note: We don't restore the prior camera position on close — leaving the
 * user where the story ended is usually what they want.
 */

export interface StoryStop {
  lat: number;
  lng: number;
  zoom: number;
  /** Headline shown in the narration card. */
  title: string;
  /** Short body — keep under ~140 chars to fit the card. */
  body: string;
  /** Hold time in ms before auto-advance. Default 3500. */
  holdMs?: number;
}

interface Props {
  enabled: boolean;
  stops: StoryStop[];
  onClose?: () => void;
}

const DEFAULT_HOLD = 3500;

export function MapStoryMode({ enabled, stops, onClose }: Props) {
  const map = useMap();
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const timerRef = useRef<number | null>(null);

  // Reset to start when story is opened or stops change.
  useEffect(() => {
    if (!enabled) return;
    setIdx(0);
    setPlaying(true);
  }, [enabled, stops]);

  // Drive the camera + auto-advance timer. Each idx change moves the map
  // and queues the next step. Pausing cancels the pending timer.
  useEffect(() => {
    if (!enabled || !map || stops.length === 0) return;
    const stop = stops[idx];
    if (!stop) return;

    map.panTo({ lat: stop.lat, lng: stop.lng });
    map.setZoom(stop.zoom);

    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (playing && idx < stops.length - 1) {
      timerRef.current = window.setTimeout(() => {
        setIdx((i) => Math.min(i + 1, stops.length - 1));
      }, stop.holdMs ?? DEFAULT_HOLD);
    }

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [enabled, map, idx, playing, stops]);

  if (!enabled || stops.length === 0) return null;

  const stop = stops[idx];
  const isLast = idx === stops.length - 1;
  const isFirst = idx === 0;

  return (
    <div
      className="absolute z-40 left-1/2 -translate-x-1/2 bottom-24 w-[min(560px,92vw)] rounded-xl shadow-2xl backdrop-blur-md"
      style={{
        background: "rgba(9,21,43,0.95)",
        border: "1px solid rgba(200,166,97,0.40)",
      }}
      data-testid="overlay-story-mode"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-white/10">
        <div className="flex items-center gap-1.5">
          <Film className="w-3.5 h-3.5 text-[#C8A661]" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-white/85">
            Market Tour
          </span>
          <span className="text-[10px] text-white/45 ml-2">
            {idx + 1} / {stops.length}
          </span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-white/50 hover:text-white -mr-1 p-0.5 rounded"
            aria-label="Exit market tour"
            data-testid="button-close-story-mode"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Narration */}
      <div className="px-4 py-3" key={idx /* re-mount = re-fade */}>
        <div className="text-base font-semibold text-white animate-in fade-in duration-500">
          {stop.title}
        </div>
        <div className="text-sm text-white/75 mt-1 leading-snug animate-in fade-in slide-in-from-bottom-1 duration-500">
          {stop.body}
        </div>
      </div>

      {/* Progress bar — animates across the hold duration when playing. */}
      <div className="h-0.5 bg-white/10 mx-4 rounded-full overflow-hidden">
        <div
          className="h-full bg-[#C8A661] transition-all"
          style={{
            width: playing && !isLast ? "100%" : `${((idx + 1) / stops.length) * 100}%`,
            transitionDuration:
              playing && !isLast ? `${stop.holdMs ?? DEFAULT_HOLD}ms` : "200ms",
            transitionTimingFunction: "linear",
          }}
        />
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between gap-2 px-4 py-2.5">
        <button
          type="button"
          onClick={() => setIdx((i) => Math.max(0, i - 1))}
          disabled={isFirst}
          className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs text-white/75 disabled:text-white/25 hover-elevate active-elevate-2 disabled:hover:bg-transparent"
          data-testid="button-story-prev"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Back
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-semibold text-[#091533]"
            style={{ background: "#C8A661" }}
            data-testid="button-story-playpause"
          >
            {playing ? (
              <>
                <Pause className="w-3.5 h-3.5" /> Pause
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" /> Play
              </>
            )}
          </button>
        </div>

        {isLast ? (
          <button
            type="button"
            onClick={() => { setIdx(0); setPlaying(true); }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs text-white/75 hover-elevate active-elevate-2"
            data-testid="button-story-replay"
          >
            <SkipForward className="w-3.5 h-3.5" />
            Replay
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setIdx((i) => Math.min(stops.length - 1, i + 1))}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs text-white/75 hover-elevate active-elevate-2"
            data-testid="button-story-next"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

export default MapStoryMode;
