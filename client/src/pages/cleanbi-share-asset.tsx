import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Download, ArrowLeft, Camera } from "lucide-react";
import { HeroCleanbiPhone } from "@/components/HeroCleanbiPhone";

const navy = "#09152B";
const gold = "#C8A661";
const teal = "#2BB5B2";

/**
 * Social-share asset page (nav-unlinked). Renders the CLEANBI result inside a
 * realistic phone frame on a branded backdrop — built to screenshot or download
 * and post to the FB group / IG / X / LinkedIn. The phone frame is the right
 * visual language for a social feed; the platform itself keeps the clean native
 * card. One canonical component (HeroCleanbiPhone), two presentations.
 */
export default function CleanbiShare() {
  const captureRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    document.title = "Share a CLEANBI result | WashBizHub";
  }, []);

  async function handleDownload() {
    if (!captureRef.current || downloading) return;
    setDownloading(true);
    try {
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(captureRef.current, {
        backgroundColor: navy,
        scale: 2,
        useCORS: true,
        logging: false,
      });
      const link = document.createElement("a");
      link.download = "cleanbi-result.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch {
      // If capture fails for any reason, the card is still fully screenshot-able.
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div
      className="min-h-screen w-full flex flex-col items-center justify-center px-4 py-12"
      style={{ background: `radial-gradient(circle at 50% 0%, #11244a 0%, ${navy} 55%, #060d1c 100%)` }}
    >
      {/* Capture target — the complete shareable graphic. */}
      <div
        ref={captureRef}
        className="relative w-full max-w-md rounded-2xl px-6 pt-8 pb-7"
        style={{
          background: `linear-gradient(160deg, #0d1f40 0%, ${navy} 60%, #070f20 100%)`,
          border: "1px solid rgba(255,255,255,0.06)",
          boxShadow: "0 30px 80px -30px rgba(0,0,0,0.8)",
        }}
        data-testid="share-capture"
      >
        {/* subtle gold glow */}
        <div
          className="absolute inset-x-0 top-0 h-40 pointer-events-none"
          style={{ background: `radial-gradient(circle at 50% 0%, ${gold}1a 0%, transparent 70%)` }}
        />

        {/* brand lockup */}
        <div className="relative flex flex-col items-center text-center mb-6">
          <span className="text-lg font-black tracking-tight text-white" style={{ fontFamily: "Bebas Neue, sans-serif", letterSpacing: 1 }}>
            WASH<span style={{ color: gold }}>BIZ</span>HUB
          </span>
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] mt-1" style={{ color: teal }}>
            Real result, graded in seconds
          </span>
        </div>

        <HeroCleanbiPhone framed />

        <p className="relative text-center text-xs text-white/40 mt-6">
          17-factor location intelligence · washbizhub.com
        </p>
      </div>

      {/* Controls — outside the captured graphic. */}
      <div className="flex flex-col items-center gap-3 mt-8 w-full max-w-md">
        <Button
          onClick={handleDownload}
          disabled={downloading}
          className="w-full h-11 font-bold rounded-lg border-0"
          style={{ background: gold, color: navy }}
          data-testid="button-download-share"
        >
          <Download className="w-4 h-4 mr-2" />
          {downloading ? "Preparing image…" : "Download image"}
        </Button>

        <div className="flex items-center gap-2 text-xs text-white/45" data-testid="text-screenshot-hint">
          <Camera className="w-3.5 h-3.5" />
          <span>On mobile, just screenshot the card above to share.</span>
        </div>

        <Link href="/" className="mt-2" data-testid="link-back-home">
          <Button variant="ghost" className="text-white/60 hover:text-white" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to WashBizHub
          </Button>
        </Link>
      </div>
    </div>
  );
}
