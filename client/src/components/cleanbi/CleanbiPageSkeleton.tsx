import { Target, MapPin, ShieldCheck, Database, BarChart3, Search } from "lucide-react";
import heroBg from "@assets/AdobeStock_561067303_1767586475576.webp";

export function CleanbiPageSkeleton() {
  return (
    <div className="min-h-screen bg-background" data-testid="cleanbi-page-skeleton">
      <div className="relative overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${heroBg})` }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-[#09152B]/90" aria-hidden="true" />
        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 text-center">
          <div className="inline-flex items-center gap-1.5 text-[#C8A661] text-sm font-semibold tracking-widest uppercase mb-4">
            <Target className="h-4 w-4" />
            CLEANBI™ Location Intelligence
          </div>
          <h1
            className="text-4xl sm:text-5xl font-black text-white tracking-tight mb-4 drop-shadow-md"
            style={{ fontFamily: "Bebas Neue, Impact, sans-serif" }}
          >
            Score Any Address in 30 Seconds
          </h1>
          <p className="text-white/90 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Drop in any US address — an empty lot you're scouting, a laundromat you're thinking of buying, or the one you already own. We score it on 17 demographic, traffic, and competition factors and give you an A–C grade in seconds. Free. No account required.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 mt-5 text-white/70 text-xs">
            <span className="flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5 text-[#C8A661]" />
              <span>
                <span className="text-white font-semibold">35,000+</span> U.S. laundromats analyzed
              </span>
            </span>
            <span className="hidden sm:inline text-white/30">·</span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#C8A661]" />
              <span>
                Powered by <span className="text-white font-semibold">U.S. Census + BLS + Google</span>
              </span>
            </span>
            <span className="hidden sm:inline text-white/30">·</span>
            <span className="flex items-center gap-1.5">
              <BarChart3 className="h-3.5 w-3.5 text-[#C8A661]" />
              <span>
                <span className="text-white font-semibold">17-factor</span> weighted scoring
              </span>
            </span>
          </div>
        </div>
      </div>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 -mt-6 relative z-10">
        <div className="rounded-md border border-border/60 bg-card shadow-lg p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
              <div className="h-10 rounded-md border border-input bg-background pl-10 pr-3 flex items-center text-sm text-muted-foreground">
                Street address, city, state, or zip code...
              </div>
            </div>
            <div
              className="h-10 px-4 rounded-md font-semibold inline-flex items-center justify-center gap-2 shrink-0 opacity-60"
              style={{ backgroundColor: "#C8A661", color: "#09152B" }}
            >
              <Search className="h-4 w-4" /> Grade This Location
            </div>
          </div>
          <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground/70">
            <span>17-factor weighted scoring</span>
            <span className="opacity-40">·</span>
            <span>Powered by U.S. Census + BLS + Google</span>
          </div>
        </div>
      </div>
    </div>
  );
}
