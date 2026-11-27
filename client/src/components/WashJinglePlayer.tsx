import { useEffect, useRef, useState } from "react";
import { Music2, Pause, Play, Volume2, VolumeX, X } from "lucide-react";

export function WashJinglePlayer() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Only show once per session
    if (sessionStorage.getItem("wbh_jingle_dismissed")) {
      setDismissed(true);
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;

    // Show the player after a brief delay so it doesn't snap in instantly
    const showTimer = setTimeout(() => setVisible(true), 1200);

    // Try autoplay
    const playTimer = setTimeout(() => {
      audio.volume = 0.55;
      audio.play().then(() => {
        setPlaying(true);
        setBlocked(false);
      }).catch(() => {
        // Autoplay blocked by browser — show prompt instead
        setBlocked(true);
      });
    }, 1800);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(playTimer);
    };
  }, []);

  const handleToggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio.play().then(() => {
        setPlaying(true);
        setBlocked(false);
      }).catch(() => setBlocked(true));
    }
  };

  const handleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !muted;
    setMuted(!muted);
  };

  const handleDismiss = () => {
    audioRef.current?.pause();
    setPlaying(false);
    setDismissed(true);
    sessionStorage.setItem("wbh_jingle_dismissed", "1");
  };

  const handleEnded = () => {
    setPlaying(false);
  };

  if (dismissed || !visible) return (
    <audio
      ref={audioRef}
      src="/audio/wash-and-fold.mp3"
      onEnded={handleEnded}
      preload="auto"
    />
  );

  return (
    <>
      <audio
        ref={audioRef}
        src="/audio/wash-and-fold.mp3"
        onEnded={handleEnded}
        preload="auto"
      />

      <div
        className="fixed bottom-6 left-5 z-[9990] flex flex-col items-start gap-2 pointer-events-none"
        style={{ animation: "slideUpFade 0.5s ease both" }}
      >
        <style>{`
          @keyframes slideUpFade {
            from { opacity: 0; transform: translateY(16px); }
            to   { opacity: 1; transform: translateY(0); }
          }
          @keyframes pulseGlow {
            0%, 100% { box-shadow: 0 0 0 0 rgba(200,166,97,0.35); }
            50%       { box-shadow: 0 0 0 8px rgba(200,166,97,0); }
          }
        `}</style>

        {/* Prompt badge when autoplay blocked */}
        {blocked && !playing && (
          <div
            className="pointer-events-auto bg-[#C8A661] text-[#09152B] text-xs font-bold px-3 py-1 rounded-full cursor-pointer hover-elevate"
            style={{ animation: "pulseGlow 2s infinite" }}
            onClick={handleToggle}
          >
            Tap to hear our jingle
          </div>
        )}

        {/* Main player pill */}
        <div className="pointer-events-auto flex items-center gap-2 bg-[#09152B]/90 backdrop-blur-md border border-[#C8A661]/30 rounded-full px-3 py-2 shadow-xl">
          {/* Animated music icon */}
          <div
            className="flex items-center justify-center w-7 h-7 rounded-full bg-[#C8A661]/15 shrink-0"
            style={playing ? { animation: "pulseGlow 1.8s infinite" } : {}}
          >
            <Music2 className="w-3.5 h-3.5 text-[#C8A661]" />
          </div>

          {/* Label */}
          <div className="text-xs leading-tight shrink-0">
            <div className="text-white/90 font-semibold whitespace-nowrap">Wash &amp; Fold</div>
            <div className="text-white/40" style={{ fontSize: "10px" }}>
              {playing ? "Now playing" : "WashBizHub"}
            </div>
          </div>

          {/* Play / Pause */}
          <button
            onClick={handleToggle}
            data-testid="button-jingle-play"
            className="w-7 h-7 rounded-full flex items-center justify-center bg-[#C8A661]/20 hover-elevate active-elevate-2 transition-all text-[#C8A661]"
            aria-label={playing ? "Pause jingle" : "Play jingle"}
          >
            {playing
              ? <Pause className="w-3.5 h-3.5" />
              : <Play className="w-3.5 h-3.5 translate-x-px" />
            }
          </button>

          {/* Mute toggle */}
          <button
            onClick={handleMute}
            data-testid="button-jingle-mute"
            className="w-7 h-7 rounded-full flex items-center justify-center bg-white/5 hover-elevate active-elevate-2 transition-all text-white/50 hover:text-white/80"
            aria-label={muted ? "Unmute" : "Mute"}
          >
            {muted
              ? <VolumeX className="w-3 h-3" />
              : <Volume2 className="w-3 h-3" />
            }
          </button>

          {/* Dismiss */}
          <button
            onClick={handleDismiss}
            data-testid="button-jingle-dismiss"
            className="w-6 h-6 rounded-full flex items-center justify-center text-white/30 hover:text-white/60 hover-elevate transition-all"
            aria-label="Dismiss player"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>
    </>
  );
}
