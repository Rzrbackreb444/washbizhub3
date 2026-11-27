import { useQuery } from "@tanstack/react-query";
import { Star, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

type Item = {
  rating: number;
  comment: string;
  verified: boolean;
  createdAt: string;
};

type Props = {
  targetType:
    | "cleanbi_report"
    | "acquisition_memo"
    | "service_guy_diagnosis"
    | "consulting_session"
    | "equipment_listing"
    | "laundromat_listing";
  title?: string;
  subtitle?: string;
  limit?: number;
  tone?: "light" | "dark";
  className?: string;
};

function timeAgo(iso: string): string {
  const t = new Date(iso).getTime();
  if (!t) return "";
  const diff = (Date.now() - t) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86_400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604_800) return `${Math.floor(diff / 86_400)}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function ReviewShowcase({
  targetType,
  title = "What operators are saying",
  subtitle,
  limit = 6,
  tone = "light",
  className = "",
}: Props) {
  const { data } = useQuery<{ items: Item[] }>({
    queryKey: ["/api/reviews", targetType, "showcase", limit],
    queryFn: async () => {
      const res = await fetch(`/api/reviews/${encodeURIComponent(targetType)}/showcase?limit=${limit}`);
      if (!res.ok) throw new Error("showcase failed");
      return res.json();
    },
    staleTime: 60_000,
  });

  const items = data?.items ?? [];
  // Tasteful: never render "0 reviews" placeholder. Hide the section until we
  // have at least 2 real reviews so it doesn't look empty.
  if (items.length < 2) return null;

  const isDark = tone === "dark";
  const wrap = cn(
    "py-10 md:py-12",
    isDark ? "bg-[#0A1628]" : "bg-slate-50 dark:bg-slate-950",
    className,
  );
  const headColor = isDark ? "text-white" : "text-[#0A1628] dark:text-white";
  const subColor  = isDark ? "text-white/55" : "text-muted-foreground";
  const card = cn(
    "rounded-md border p-4 flex flex-col gap-2 h-full",
    isDark
      ? "bg-white/[0.04] border-white/10"
      : "bg-background border-border/60",
  );

  return (
    <section className={wrap} data-testid={`review-showcase-${targetType}`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-6">
          <p className="text-xs font-bold tracking-widest uppercase text-[#C8A661] mb-1.5">
            Verified reviews
          </p>
          <h2 className={cn("text-xl md:text-2xl font-bold tracking-tight", headColor)}>{title}</h2>
          {subtitle && <p className={cn("text-sm mt-1.5", subColor)}>{subtitle}</p>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.slice(0, limit).map((it, i) => (
            <div key={`${it.createdAt}-${i}`} className={card} data-testid={`review-card-${i}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={cn(
                        "h-3.5 w-3.5",
                        n <= it.rating
                          ? "fill-[#C8A661] text-[#C8A661]"
                          : isDark ? "text-white/15" : "text-muted-foreground/25",
                      )}
                    />
                  ))}
                </div>
                {it.verified && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-xs font-semibold tracking-wide",
                      isDark ? "text-emerald-300/80" : "text-emerald-700 dark:text-emerald-300",
                    )}
                    title="Submitted while signed in"
                  >
                    <ShieldCheck className="h-3 w-3" /> VERIFIED
                  </span>
                )}
              </div>
              <p className={cn("text-sm leading-relaxed", isDark ? "text-white/85" : "text-foreground")}>
                "{it.comment}"
              </p>
              <p className={cn("text-xs mt-auto", subColor)}>{timeAgo(it.createdAt)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default ReviewShowcase;
