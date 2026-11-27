/**
 * CleanbiGallerySection — "See CLEANBI in Action" screenshot gallery with
 * lightbox. Self-contained; manages its own lightbox state internally so the
 * page component stays clean.
 */
import { useState, useEffect, useCallback } from "react";
import { Link } from "wouter";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Play,
  ZoomIn,
  ChevronRight,
  ChevronLeft,
  Search,
} from "lucide-react";

const CLEANBI_SCREENSHOTS = [
  {
    src: "/cleanbi-screenshots/01-grade-view.jpg",
    title: "A / B / C Grade Dashboard",
    description:
      "Compare multiple locations side-by-side. Each address gets a letter grade, composite score out of 100, industry percentile, and EBITDA valuation multiple so you can stack-rank opportunities at a glance.",
    badge: "Score Overview",
    badgeColor: "#22C55E",
  },
  {
    src: "/cleanbi-screenshots/02-competitor-map.jpg",
    title: "Live Competitor Intelligence Map",
    description:
      "Every laundromat within a 3-mile radius is plotted and ranked by threat level — names, star ratings, distances, and AI-generated market-gap notes so you know exactly where your opening is.",
    badge: "Competitor Map",
    badgeColor: "#EC4899",
  },
  {
    src: "/cleanbi-screenshots/03-factor-breakdown.jpg",
    title: "Full 17-Factor Scorecard",
    description:
      "See exactly how each of 17 weighted factors — financial, location, market, demographics, and operations — contributes to the final score. A radar chart and per-category detail show you what to fix first.",
    badge: "17-Factor Detail",
    badgeColor: "#C8A661",
  },
  {
    src: "/cleanbi-screenshots/04-pdf-cover.jpg",
    title: "Premium PDF Report Cover",
    description:
      "Every paid report ships as a branded, print-ready PDF — grade, EBITDA range, population stats, and a full table of contents ready to hand to a lender or partner.",
    badge: "PDF Report",
    badgeColor: "#3B82F6",
  },
];

export function CleanbiGallerySection() {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const openLightbox = useCallback((index: number) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  }, []);

  const lightboxPrev = useCallback(() => {
    setLightboxIndex(
      (i) => (i - 1 + CLEANBI_SCREENSHOTS.length) % CLEANBI_SCREENSHOTS.length,
    );
  }, []);

  const lightboxNext = useCallback(() => {
    setLightboxIndex((i) => (i + 1) % CLEANBI_SCREENSHOTS.length);
  }, []);

  useEffect(() => {
    if (!lightboxOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") lightboxPrev();
      if (e.key === "ArrowRight") lightboxNext();
      if (e.key === "Escape") setLightboxOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [lightboxOpen, lightboxPrev, lightboxNext]);

  return (
    <>
      <section
        className="py-20 border-t border-[#E2E8F0]"
        style={{ background: "#F8FAFC" }}
        data-testid="section-cleanbi-gallery"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <span
              className="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest uppercase px-3 py-1 rounded-full mb-4"
              style={{
                background: "rgba(43,181,178,0.12)",
                color: "#2BB5B2",
                border: "1px solid rgba(43,181,178,0.25)",
              }}
            >
              <Play className="h-3 w-3" /> See CLEANBI in Action
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1D3461] mb-3 tracking-tight">
              What the dashboard looks like
            </h2>
            <p className="text-sm text-[#1D3461]/55 max-w-xl mx-auto leading-relaxed">
              Illustrative previews built from the real CLEANBI dashboard — the
              same screens, data layout, and grading logic your report uses.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {CLEANBI_SCREENSHOTS.map((shot, index) => (
              <button
                key={index}
                type="button"
                aria-label={`View full size: ${shot.title}`}
                className="group relative text-left w-full rounded-2xl overflow-hidden transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2BB5B2] focus-visible:ring-offset-2"
                style={{
                  border: "1px solid #E2E8F0",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                }}
                onClick={() => openLightbox(index)}
                data-testid={`gallery-card-${index}`}
              >
                <div
                  className="relative overflow-hidden bg-[#09152B]"
                  style={{ aspectRatio: "16/8.4" }}
                >
                  <img
                    src={shot.src}
                    alt={shot.title}
                    className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-all duration-300 flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center gap-2 bg-black/75 text-white px-4 py-2 rounded-full text-sm font-semibold backdrop-blur-sm">
                      <ZoomIn className="h-4 w-4" /> View Full Size
                    </div>
                  </div>
                  <div className="absolute top-3 left-3">
                    <span
                      className="text-xs font-bold px-3 py-1 rounded-full text-white"
                      style={{ backgroundColor: shot.badgeColor }}
                    >
                      {shot.badge}
                    </span>
                  </div>
                  <div className="absolute top-3 right-3 w-7 h-7 rounded-full bg-black/60 flex items-center justify-center text-xs font-bold text-white backdrop-blur-sm">
                    {index + 1}
                  </div>
                </div>
                <div className="p-5" style={{ background: "white" }}>
                  <h3 className="font-bold text-base text-[#1D3461] mb-1.5">
                    {shot.title}
                  </h3>
                  <p className="text-sm text-[#1D3461]/55 leading-relaxed">
                    {shot.description}
                  </p>
                </div>
              </button>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link href="/cleanbi-explorer#score">
              <Button
                className="font-bold h-12 px-8 text-base"
                style={{ background: "#2BB5B2", color: "white" }}
                data-testid="button-gallery-cta"
              >
                <Search className="h-4 w-4 mr-2" /> Score Your First Location Free
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            </Link>
            <p className="text-xs text-[#1D3461]/35 mt-3">
              No signup · No credit card · A–C grade on every address
            </p>
          </div>
        </div>
      </section>

      {/* Lightbox */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent
          className="max-w-5xl w-[95vw] p-0 overflow-hidden"
          style={{
            background: "#09152B",
            border: "1px solid rgba(255,255,255,0.1)",
          }}
          data-testid="gallery-lightbox"
        >
          <DialogTitle className="sr-only">
            {CLEANBI_SCREENSHOTS[lightboxIndex]?.title}
          </DialogTitle>
          <div className="relative">
            <img
              src={CLEANBI_SCREENSHOTS[lightboxIndex]?.src}
              alt={CLEANBI_SCREENSHOTS[lightboxIndex]?.title}
              className="w-full block"
            />
            <button
              onClick={(e) => {
                e.stopPropagation();
                lightboxPrev();
              }}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full flex items-center justify-center text-white transition-colors"
              style={{ background: "rgba(0,0,0,0.7)" }}
              aria-label="Previous screenshot"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                lightboxNext();
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full flex items-center justify-center text-white transition-colors"
              style={{ background: "rgba(0,0,0,0.7)" }}
              aria-label="Next screenshot"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
              {CLEANBI_SCREENSHOTS.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setLightboxIndex(i)}
                  className="w-2 h-2 rounded-full transition-colors"
                  style={{
                    background:
                      i === lightboxIndex ? "#2BB5B2" : "rgba(255,255,255,0.35)",
                  }}
                  aria-label={`Screenshot ${i + 1}`}
                />
              ))}
            </div>
          </div>
          <div
            className="px-6 py-4"
            style={{
              borderTop: "1px solid rgba(255,255,255,0.08)",
              background: "#0D1E38",
            }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className="text-xs font-bold px-2 py-0.5 rounded-full text-white"
                    style={{
                      backgroundColor:
                        CLEANBI_SCREENSHOTS[lightboxIndex]?.badgeColor,
                    }}
                  >
                    {CLEANBI_SCREENSHOTS[lightboxIndex]?.badge}
                  </span>
                  <span className="text-xs text-white/35">
                    {lightboxIndex + 1} / {CLEANBI_SCREENSHOTS.length}
                  </span>
                </div>
                <h3 className="font-bold text-white text-sm">
                  {CLEANBI_SCREENSHOTS[lightboxIndex]?.title}
                </h3>
                <p className="text-xs text-white/50 mt-0.5 leading-relaxed max-w-2xl">
                  {CLEANBI_SCREENSHOTS[lightboxIndex]?.description}
                </p>
              </div>
              <Link
                href="/cleanbi-explorer#score"
                onClick={() => setLightboxOpen(false)}
              >
                <Button
                  size="sm"
                  className="font-bold shrink-0"
                  style={{ background: "#2BB5B2", color: "white" }}
                >
                  Try it Free <ChevronRight className="h-3 w-3 ml-1" />
                </Button>
              </Link>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
