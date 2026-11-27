import { useEffect, useRef, useState } from "react";
import { useRoute, Link } from "wouter";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Loader2, Download, ArrowLeft, Share2, Image as ImageIcon } from "lucide-react";
import html2canvas from "html2canvas";
import { GRADE_COLORS, GRADE_LABELS, normalizeGrade } from "@shared/cleanbi-grades";

interface SharePayload {
  ok: boolean;
  shareSlug: string;
  address: string;
  score: number;
  grade: string;
  opportunityLevel?: string | null;
  viewCount: number;
  createdAt: string;
}

function gradeColor(g: string) {
  return GRADE_COLORS[normalizeGrade(g || "")];
}
function gradeLabel(g: string) {
  return GRADE_LABELS[normalizeGrade(g || "")];
}

export default function CleanbiReportCardPage() {
  const [, params] = useRoute("/r/:slug/card");
  const slug = params?.slug || "";
  const [data, setData] = useState<SharePayload | null>(null);
  const [error, setError] = useState("");
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!slug) return;
    fetch(`/api/cleanbi/share/${encodeURIComponent(slug)}`)
      .then((r) => r.json())
      .then((j: SharePayload) => (j.ok ? setData(j) : setError(j as any)));
  }, [slug]);

  const downloadPNG = async () => {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: "#0A1628",
        scale: 2,
        useCORS: true,
        logging: false,
      });
      const link = document.createElement("a");
      link.download = `cleanbi-${slug}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  const shareNative = async () => {
    if (!cardRef.current) return;
    try {
      const canvas = await html2canvas(cardRef.current, { backgroundColor: "#0A1628", scale: 2 });
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], `cleanbi-${slug}.png`, { type: "image/png" });
        if (navigator.share && navigator.canShare?.({ files: [file] })) {
          await navigator.share({
            title: `CLEANBI Report Card`,
            text: data ? `${data.address} — Grade ${data.grade}` : "CLEANBI Report",
            files: [file],
          });
        } else {
          downloadPNG();
        }
      });
    } catch {
      downloadPNG();
    }
  };

  if (!data && !error) {
    return (
      <div className="min-h-screen bg-[#0A1628] text-white flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#C8A661]" />
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#0A1628] text-white flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-white/70 mb-4">Could not load this report card.</p>
          <Link href="/cleanbi-explorer">
            <Button data-testid="link-explorer">Open CLEANBI Explorer</Button>
          </Link>
        </div>
      </div>
    );
  }

  const color = gradeColor(data.grade);
  const label = gradeLabel(data.grade);
  const dateStr = new Date(data.createdAt).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric",
  });

  return (
    <div className="min-h-screen bg-[#0A1628] text-white">
      <Helmet>
        <title>Report Card — CLEANBI {data.grade} | WashBizHub</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <header className="border-b border-white/10 px-4 py-3 flex items-center justify-between sticky top-0 bg-[#0A1628] z-40">
        <Link href={`/r/${slug}`}>
          <Button variant="ghost" size="sm" className="text-white/70" data-testid="link-back">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to report
          </Button>
        </Link>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={shareNative}
            className="border-[#C8A661]/40 text-[#C8A661]"
            data-testid="button-share-card"
          >
            <Share2 className="h-4 w-4 mr-1.5" /> Share
          </Button>
          <Button
            size="sm"
            onClick={downloadPNG}
            disabled={downloading}
            className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90"
            data-testid="button-download-card"
          >
            {downloading ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Download className="h-4 w-4 mr-1.5" />}
            Download PNG
          </Button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-4 sm:p-8">
        <div className="text-center mb-4">
          <p className="text-xs text-white/60 uppercase tracking-wider flex items-center justify-center gap-1.5">
            <ImageIcon className="h-3 w-3" />
            Shareable one-page summary — text it to your lender, partner, or broker
          </p>
        </div>

        {/* The card itself — 1200x1500 portrait at 2x scale = 2400x3000 PNG.
            Uses inline styles only because html2canvas doesn't reliably parse all Tailwind. */}
        <div
          ref={cardRef}
          data-testid="report-card-canvas"
          style={{
            width: "100%",
            maxWidth: 600,
            margin: "0 auto",
            background: "linear-gradient(180deg, #0A1628 0%, #0d1e3a 100%)",
            border: "2px solid #C8A661",
            borderRadius: 12,
            padding: 32,
            color: "#fff",
            fontFamily: "Inter, system-ui, sans-serif",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 32, height: 32, borderRadius: 6, background: "#C8A661", display: "flex", alignItems: "center", justifyContent: "center", color: "#0A1628", fontWeight: 800, fontSize: 18 }}>W</div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 0.5 }}>WashBizHub</div>
                <div style={{ fontSize: 10, color: "#C8A661", letterSpacing: 1, textTransform: "uppercase" }}>CLEANBI System</div>
              </div>
            </div>
            <div style={{ fontSize: 10, color: "#fff", opacity: 0.5, textAlign: "right" }}>
              <div>Generated</div>
              <div style={{ fontWeight: 600, opacity: 0.8 }}>{dateStr}</div>
            </div>
          </div>

          <div style={{ textAlign: "center", padding: "20px 0 32px" }}>
            <div style={{ fontSize: 11, color: "#C8A661", letterSpacing: 2, textTransform: "uppercase", marginBottom: 12 }}>
              Laundromat Location Grade
            </div>
            <div
              style={{
                width: 220,
                height: 220,
                borderRadius: "50%",
                background: `radial-gradient(circle at 30% 30%, ${color}, ${color}cc)`,
                margin: "0 auto",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: `0 0 60px ${color}55`,
                border: `4px solid ${color}`,
              }}
            >
              <div style={{ fontSize: 100, fontWeight: 900, lineHeight: 1, color: "#0A1628" }}>{data.grade.toUpperCase()}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#0A1628", opacity: 0.85 }}>{data.score}/100</div>
            </div>
            <div style={{ marginTop: 16, fontSize: 18, fontWeight: 700, color }}>{label}</div>
            {data.opportunityLevel && (
              <div style={{ marginTop: 6, fontSize: 12, color: "#fff", opacity: 0.7 }}>{data.opportunityLevel}</div>
            )}
          </div>

          <div style={{ borderTop: "1px solid rgba(255,255,255,0.1)", borderBottom: "1px solid rgba(255,255,255,0.1)", padding: "20px 0", marginBottom: 24 }}>
            <div style={{ fontSize: 10, color: "#C8A661", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 6 }}>Property</div>
            <div style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.4 }}>{data.address}</div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
            <div style={{ background: "rgba(200,166,97,0.08)", border: "1px solid rgba(200,166,97,0.25)", borderRadius: 8, padding: 12 }}>
              <div style={{ fontSize: 9, color: "#C8A661", letterSpacing: 1, textTransform: "uppercase" }}>Methodology</div>
              <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>17-Factor Weighted</div>
              <div style={{ fontSize: 10, color: "#fff", opacity: 0.6, marginTop: 4 }}>Demographics · Competition · Traffic · Demand</div>
            </div>
            <div style={{ background: "rgba(43,181,178,0.08)", border: "1px solid rgba(43,181,178,0.25)", borderRadius: 8, padding: 12 }}>
              <div style={{ fontSize: 9, color: "#2BB5B2", letterSpacing: 1, textTransform: "uppercase" }}>Score Range</div>
              <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>{data.score >= 85 ? "Top Tier" : data.score >= 70 ? "Strong" : data.score >= 55 ? "Workable" : "Needs Strategy"}</div>
              <div style={{ fontSize: 10, color: "#fff", opacity: 0.6, marginTop: 4 }}>A 85+ · B 70-84 · C 55-69</div>
            </div>
          </div>

          <div style={{ background: "rgba(200,166,97,0.06)", border: "1px solid rgba(200,166,97,0.2)", borderRadius: 8, padding: 16, marginBottom: 16 }}>
            <div style={{ fontSize: 10, color: "#C8A661", letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 }}>What this grade means for buyers & lenders</div>
            <div style={{ fontSize: 12, color: "#fff", opacity: 0.85, lineHeight: 1.5 }}>
              {data.score >= 85 && "Top decile location. Strong demographics, manageable competition, durable demand. Aggressive financing posture justified."}
              {data.score >= 70 && data.score < 85 && "Above-market fundamentals. Investable with standard underwriting and a clear operating plan."}
              {data.score >= 55 && data.score < 70 && "Workable site with specific gaps. Document the strategic offsets in your business plan and price for the risk."}
              {data.score < 55 && "Site has structural challenges. Either negotiate steep discounts, identify high-conviction offsets, or pass."}
            </div>
          </div>

          <div style={{ textAlign: "center", paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.1)" }}>
            <div style={{ fontSize: 10, color: "#fff", opacity: 0.5, marginBottom: 4 }}>Full report at</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#C8A661", letterSpacing: 0.5 }}>washbizhub.com/r/{slug}</div>
          </div>
        </div>

        <div className="text-center mt-6 text-xs text-white/50">
          Tip: this card prints clean. Save it as a PDF too (use your browser's Print → Save as PDF).
        </div>
      </main>
    </div>
  );
}
