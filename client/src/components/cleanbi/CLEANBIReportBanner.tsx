import { ShieldCheck, MapPin, Calendar } from "lucide-react";

interface CLEANBIReportBannerProps {
  address?: string;
  generatedAt?: string;
  label?: string;
  compact?: boolean;
}

export function CLEANBIReportBanner({
  address,
  generatedAt,
  label = "CLEANBI™ Intelligence Report",
  compact = false,
}: CLEANBIReportBannerProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-white/10 ${
        compact ? "min-h-20" : "min-h-28"
      }`}
      style={{
        background:
          "linear-gradient(135deg, #0A1628 0%, #0F1E3A 55%, #0A1628 100%)",
      }}
      data-testid="banner-cleanbi-report"
    >
      <div
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 88% 18%, #2BB5B2, transparent 45%), radial-gradient(circle at 12% 85%, #C8A661, transparent 45%)",
        }}
      />
      <div
        className={`relative z-10 flex items-center justify-between gap-4 ${
          compact ? "px-4 sm:px-6 py-3" : "px-5 sm:px-8 py-5"
        }`}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 mb-1.5">
            <ShieldCheck
              className={`${
                compact ? "h-3 w-3" : "h-3.5 w-3.5"
              } text-[#C8A661] flex-shrink-0`}
            />
            <span className="text-[9px] sm:text-xs font-bold tracking-[0.18em] uppercase text-[#C8A661]">
              {label}
            </span>
          </div>
          <h2
            className={`${
              compact ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl"
            } font-black text-white tracking-wide leading-none`}
            style={{ fontFamily: "Bebas Neue, Impact, sans-serif" }}
          >
            WashBizHub
            <span className="text-[#C8A661]">.com</span>
          </h2>
          {address && (
            <p className="sm:hidden mt-1.5 flex items-center gap-1 text-white/55 text-xs truncate">
              <MapPin className="h-3 w-3 flex-shrink-0" />
              <span className="truncate">{address}</span>
            </p>
          )}
        </div>
        <div className="hidden sm:flex flex-col items-end gap-1 max-w-[55%]">
          {address && (
            <p className="flex items-center gap-1.5 text-white/65 text-xs leading-snug text-right">
              <MapPin className="h-3 w-3 flex-shrink-0" />
              <span className="truncate max-w-[260px]">{address}</span>
            </p>
          )}
          {generatedAt && (
            <p className="flex items-center gap-1.5 text-white/40 text-xs">
              <Calendar className="h-3 w-3" />
              {generatedAt}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
