import { useQuery } from "@tanstack/react-query";
import { Star, ShieldCheck, Play } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useState } from "react";

interface Testimonial {
  id: string;
  displayName: string;
  cityState?: string | null;
  rating: number;
  quote: string;
  gradeReceived?: string | null;
  verifiedPurchase: boolean;
  videoUrl?: string | null;
  ageDays: number;
}

interface TestimonialsResponse {
  testimonials: Testimonial[];
}

const GRADE_COLOR: Record<string, string> = {
  A: "#22C55E",
  B: "#A3E635",
  C: "#FBBF24",
  "Needs Work": "#C8A661",
};

function formatAge(days: number): string {
  if (days <= 1) return "yesterday";
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

export function CleanbiTestimonials() {
  const { data } = useQuery<TestimonialsResponse>({
    queryKey: ["/api/cleanbi/testimonials"],
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });

  const items = data?.testimonials ?? [];
  if (items.length === 0) return null;

  return (
    <section className="py-8" data-testid="section-testimonials">
      <div className="text-center mb-6">
        <div className="flex items-center justify-center gap-2 mb-1.5">
          <div className="flex">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} className="h-4 w-4 fill-[#C8A661] text-[#C8A661]" />
            ))}
          </div>
          <span className="text-sm font-semibold text-foreground">
            What buyers and operators say
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          Reviews from buyers and operators using CLEANBI
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {items.slice(0, 3).map((t) => (
          <TestimonialCard key={t.id} t={t} />
        ))}
      </div>
    </section>
  );
}

function TestimonialCard({ t }: { t: Testimonial }) {
  const [playing, setPlaying] = useState(false);
  const gradeColor = t.gradeReceived ? GRADE_COLOR[t.gradeReceived] : null;

  return (
    <Card className="border-border/60 overflow-hidden flex flex-col" data-testid={`card-testimonial-${t.id}`}>
      {t.videoUrl && (
        <div className="relative aspect-video bg-black">
          {playing ? (
            <video
              src={t.videoUrl}
              controls
              autoPlay
              playsInline
              className="w-full h-full object-cover"
              data-testid={`video-testimonial-${t.id}`}
            />
          ) : (
            <button
              type="button"
              onClick={() => setPlaying(true)}
              className="group relative w-full h-full"
              data-testid={`button-play-${t.id}`}
              aria-label={`Play video testimonial from ${t.displayName}`}
            >
              {/* Poster: native first-frame */}
              <video
                src={t.videoUrl + "#t=0.5"}
                preload="metadata"
                muted
                className="w-full h-full object-cover pointer-events-none"
              />
              <div className="absolute inset-0 bg-black/40 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                <div className="rounded-full bg-[#C8A661] p-3 shadow-lg">
                  <Play className="h-5 w-5 text-[#0A1628] fill-[#0A1628]" />
                </div>
              </div>
            </button>
          )}
        </div>
      )}
      <CardContent className="p-5 flex-1 flex flex-col">
        <div className="flex items-center gap-1 mb-3">
          {[1, 2, 3, 4, 5].map((s) => (
            <Star
              key={s}
              className={`h-3.5 w-3.5 ${
                s <= t.rating
                  ? "fill-[#C8A661] text-[#C8A661]"
                  : "text-muted-foreground/30"
              }`}
            />
          ))}
        </div>
        <p className="text-sm text-foreground/90 leading-relaxed mb-4 italic flex-1">
          "{t.quote}"
        </p>
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-border/40">
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-foreground truncate">
              {t.displayName}
            </div>
            {t.cityState && (
              <div className="text-xs text-muted-foreground truncate">
                {t.cityState}
              </div>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {t.gradeReceived && gradeColor && (
              <span
                className="inline-flex items-center justify-center rounded text-xs font-bold px-1.5 py-0.5 leading-none"
                style={{ backgroundColor: `${gradeColor}1A`, color: gradeColor }}
                title={`Grade received: ${t.gradeReceived}`}
              >
                {t.gradeReceived}
              </span>
            )}
            {t.verifiedPurchase && (
              <span
                className="inline-flex items-center gap-1 rounded text-xs font-medium px-1.5 py-0.5 leading-none bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                title="Verified purchase"
              >
                <ShieldCheck className="h-2.5 w-2.5" />
                Verified
              </span>
            )}
            <span className="text-xs text-muted-foreground/60 tabular-nums">
              {formatAge(t.ageDays)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
