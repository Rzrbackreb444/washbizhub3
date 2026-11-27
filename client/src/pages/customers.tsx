import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Star, Quote, Video, ArrowRight, ShieldCheck, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { LiveReportsCounter } from "@/components/LiveReportsCounter";

const NAVY = "#0A1628";
const GOLD = "#C8A661";

interface PublicTestimonial {
  id: string;
  displayName: string;
  cityState?: string;
  rating: number;
  quote: string;
  gradeReceived?: string;
  verifiedPurchase: boolean;
  ageDays: number;
  videoUrl?: string;
}

export default function CustomersPage() {
  const { data, isLoading } = useQuery<{ testimonials: PublicTestimonial[] }>({
    queryKey: ["/api/cleanbi/testimonials"],
    staleTime: 5 * 60_000,
  });

  const testimonials = data?.testimonials || [];
  const verifiedCount = testimonials.filter((t) => t.verifiedPurchase).length;
  const videoCount = testimonials.filter((t) => t.videoUrl).length;

  return (
    <>
      <Helmet>
        <title>Real WashBizHub Customers — Reviews & Video Testimonials</title>
        <meta
          name="description"
          content="Real laundromat owners and brokers using WashBizHub. Reviews, video testimonials, and stories from customers across the United States."
        />
        <link rel="canonical" href="https://washbizhub.com/customers" />
      </Helmet>

      <div className="min-h-screen" style={{ backgroundColor: NAVY }}>
        {/* HERO */}
        <section className="border-b border-white/5">
          <div className="max-w-5xl mx-auto px-6 lg:px-8 py-16 md:py-20 text-center">
            <Badge variant="outline" className="mb-5 border-[#C8A661]/40 text-[#C8A661] bg-[#C8A661]/10">
              <Users className="w-3 h-3 mr-1.5" />
              Real customers, real addresses
            </Badge>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white leading-tight">
              People actually using <span style={{ color: GOLD }}>WashBizHub</span>.
            </h1>
            <p className="text-lg text-white/70 mt-5 max-w-2xl mx-auto leading-relaxed">
              No stock photos, no fabricated quotes. Real laundromat operators, buyers, and brokers — with
              the address they scored, the grade they got, and the unedited words they used.
            </p>
            <div className="mt-8 flex justify-center">
              <LiveReportsCounter variant="dark" />
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-3 text-sm text-white/60">
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-emerald-400" /> Reviews displayed only after submitter approval</span>
              <span className="flex items-center gap-1.5"><Video className="h-4 w-4 text-[#C8A661]" /> {videoCount} video testimonials</span>
              <span className="flex items-center gap-1.5"><Star className="h-4 w-4 text-yellow-400 fill-yellow-400" /> {verifiedCount} verified purchases</span>
            </div>
          </div>
        </section>

        {/* TESTIMONIAL GRID */}
        <section className="py-12 md:py-16">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            {isLoading ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="h-56 rounded-lg bg-white/5 border border-white/10 animate-pulse" />
                ))}
              </div>
            ) : testimonials.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                {testimonials.map((t) => <TestimonialCard key={t.id} t={t} />)}
              </div>
            )}
          </div>
        </section>

        {/* CTA — JOIN THE WALL */}
        <section className="py-16 md:py-20 border-t border-white/5 bg-[#0A1628]">
          <div className="max-w-3xl mx-auto px-6 lg:px-8 text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-white">
              Want a free $79 CLEANBI report?
            </h2>
            <p className="text-white/70 mt-4 leading-relaxed">
              We're paying for honest video reviews — with reports, not cash. Tell us the address, get
              the report, send a 60-second selfie-mode video. That's it.
            </p>
            <Link href="/free-grade-for-video">
              <Button
                size="lg"
                className="mt-8 font-semibold"
                style={{ backgroundColor: GOLD, color: NAVY }}
                data-testid="button-customers-cta-fgfv"
              >
                Claim a free report
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}

function TestimonialCard({ t }: { t: PublicTestimonial }) {
  const initials = t.displayName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  return (
    <Card className="bg-white/5 border-white/10 h-full" data-testid={`testimonial-${t.id}`}>
      <CardContent className="p-6 flex flex-col h-full">
        <div className="flex items-start gap-3 mb-4">
          <Avatar className="h-11 w-11 border border-[#C8A661]/30">
            <AvatarFallback className="bg-[#C8A661]/15 text-[#C8A661] font-semibold">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-semibold text-white truncate">{t.displayName}</p>
              {t.verifiedPurchase && (
                <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30 text-xs px-1.5 h-4">Verified</Badge>
              )}
            </div>
            {t.cityState && <p className="text-xs text-white/50">{t.cityState}</p>}
            <div className="flex gap-0.5 mt-1">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className={`w-3 h-3 ${i < t.rating ? "text-yellow-400 fill-yellow-400" : "text-white/15"}`} />
              ))}
            </div>
          </div>
          {t.gradeReceived && (
            <Badge variant="outline" className="border-[#C8A661]/30 text-[#C8A661] bg-[#C8A661]/5 font-bold">
              {t.gradeReceived}
            </Badge>
          )}
        </div>

        <div className="relative flex-1">
          <Quote className="absolute -top-1 -left-1 w-5 h-5 text-[#C8A661]/20" />
          <p className="text-sm text-white/80 pl-5 italic leading-relaxed">"{t.quote}"</p>
        </div>

        {t.videoUrl && (
          <div className="mt-4 rounded-md overflow-hidden bg-black aspect-video">
            <video
              src={t.videoUrl}
              controls
              preload="metadata"
              playsInline
              className="w-full h-full object-cover"
              data-testid={`video-testimonial-${t.id}`}
            >
              <Video className="h-3.5 w-3.5" />
            </video>
          </div>
        )}

        <div className="mt-3 pt-3 border-t border-white/10 text-xs text-white/40">
          {t.ageDays === 1 ? "1 day ago" : `${t.ageDays} days ago`}
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-16">
      <p className="text-white/60">No customer reviews yet — be one of the first.</p>
      <Link href="/free-grade-for-video">
        <Button className="mt-6 font-semibold" style={{ backgroundColor: GOLD, color: NAVY }}>
          Get a free report in exchange for a video
        </Button>
      </Link>
    </div>
  );
}
