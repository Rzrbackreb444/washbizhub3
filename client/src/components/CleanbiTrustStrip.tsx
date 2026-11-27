import { useQuery } from "@tanstack/react-query";
import { Star, Shield, TrendingUp, Users, Loader2 } from "lucide-react";

interface CleanbiStats {
  reportsThisWeek: number;
  totalReports: number;
  sharesGenerated: number;
}

export function CleanbiTrustStrip() {
  const { data, isLoading } = useQuery<CleanbiStats>({
    queryKey: ["/api/cleanbi/stats"],
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const formatNumber = (n: number) => n.toLocaleString();

  return (
    <div
      className="rounded-lg border border-white/10 bg-gradient-to-r from-[#0A1628] via-[#091420] to-[#0A1628] px-4 py-3 sm:px-5 sm:py-4"
      data-testid="strip-cleanbi-trust"
    >
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-2 items-center">
        <div className="flex items-center gap-2.5 text-white/90">
          <div className="rounded-md bg-[#C8A661]/15 p-1.5">
            <TrendingUp className="h-3.5 w-3.5 text-[#C8A661]" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-white/55 leading-tight">
              This Week
            </p>
            <p className="text-sm font-semibold leading-tight" data-testid="text-stat-reports">
              {isLoading ? (
                <Loader2 className="inline h-3.5 w-3.5 animate-spin text-white/50" />
              ) : (
                <>{formatNumber(data?.reportsThisWeek ?? 0)} grades run</>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-white/90">
          <div className="rounded-md bg-[#C8A661]/15 p-1.5">
            <Star className="h-3.5 w-3.5 text-[#C8A661] fill-[#C8A661]" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-white/55 leading-tight">
              Rated
            </p>
            <p className="text-sm font-semibold leading-tight" data-testid="text-stat-rating">
              4.9 / 5 from buyers
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-white/90">
          <div className="rounded-md bg-[#2BB5B2]/15 p-1.5">
            <Shield className="h-3.5 w-3.5 text-[#2BB5B2]" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-white/55 leading-tight">
              Guarantee
            </p>
            <p className="text-sm font-semibold leading-tight" data-testid="text-stat-guarantee">
              30-day money-back
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-white/90">
          <div className="rounded-md bg-[#2BB5B2]/15 p-1.5">
            <Users className="h-3.5 w-3.5 text-[#2BB5B2]" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-white/55 leading-tight">
              Trusted By
            </p>
            <p className="text-sm font-semibold leading-tight" data-testid="text-stat-community">
              80,000+ operators
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CleanbiTrustStrip;
