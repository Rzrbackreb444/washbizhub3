import { useEffect, useState } from "react";
import { useSearch } from "wouter";

interface WidgetData {
  grade: string;
  score: number;
  gradeColor: string;
  opportunityLevel: string;
  strengths: { label: string; icon?: string }[];
  address: string;
  confidenceLevel?: "high" | "medium" | "low";
  dataCoverage?: number;
  cached?: boolean;
}

const GRADE_COLORS: Record<string, string> = {
  A: "#22C55E",
  B: "#A3E635",
  C: "#FBBF24",
  "Needs Work": "#C8A661",
};

function AnimatedArc({ score }: { score: number }) {
  const r = 48;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(100, Math.max(0, score)) / 100;
  const offset = circ * (1 - pct);

  return (
    <svg width="120" height="120" viewBox="0 0 120 120" style={{ transform: "rotate(-90deg)" }}>
      <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
      <circle
        cx="60" cy="60" r={r}
        fill="none"
        stroke="#C8A661"
        strokeWidth="8"
        strokeDasharray={`${circ}`}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 1.2s ease-in-out" }}
      />
    </svg>
  );
}

export default function WidgetCLEANBI() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const address = params.get("address") || "";
  const apiKey = params.get("key") || "";
  const theme = params.get("theme") || "dark";

  const [data, setData] = useState<WidgetData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const useCase = params.get("useCase") || "general";

  useEffect(() => {
    // Empty-state preview (no address yet) — show the empty widget chrome,
    // not a fake score. This is the iframe before the host page passes data.
    if (!address) {
      setData(null);
      setLoading(false);
      setErrorMsg(null);
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    fetch(`/api/widget/cleanbi?address=${encodeURIComponent(address)}&key=${encodeURIComponent(apiKey)}&useCase=${encodeURIComponent(useCase)}`)
      .then(async r => {
        const json = await r.json().catch(() => null);
        if (!r.ok || !json || !Array.isArray(json.strengths)) {
          setData(null);
          setErrorMsg(json?.error || "Could not score this location.");
        } else {
          setData(json);
        }
        setLoading(false);
      })
      .catch(() => {
        setData(null);
        setErrorMsg("Network error. Try again or visit washbizhub.com/cleanbi-explorer.");
        setLoading(false);
      });
  }, [address, apiKey, useCase]);

  const isDark = theme !== "light";
  const bg = isDark ? "#0A1628" : "#FFFFFF";
  const cardBg = isDark ? "rgba(255,255,255,0.04)" : "rgba(10,22,40,0.04)";
  const textPrimary = isDark ? "#FFFFFF" : "#0A1628";
  const textSecondary = isDark ? "rgba(255,255,255,0.55)" : "rgba(10,22,40,0.55)";
  const borderColor = isDark ? "rgba(200,166,97,0.15)" : "rgba(10,22,40,0.12)";
  const gradeColor = data ? (GRADE_COLORS[data.grade] || "#C8A661") : "#C8A661";

  return (
    <div style={{
      width: "320px",
      height: "420px",
      background: bg,
      fontFamily: "Inter, -apple-system, sans-serif",
      display: "flex",
      flexDirection: "column",
      overflow: "hidden",
      margin: "0 auto",
      border: `1px solid ${borderColor}`,
      borderRadius: "8px",
    }}>
      {/* Header */}
      <div style={{
        padding: "14px 16px 10px",
        borderBottom: `1px solid ${borderColor}`,
        background: isDark ? "rgba(200,166,97,0.06)" : "rgba(10,22,40,0.03)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ color: "#C8A661", fontFamily: "'Bebas Neue', serif", fontSize: "18px", letterSpacing: "0.05em" }}>
            CLEANBI™
          </span>
          <span style={{ color: textSecondary, fontSize: "11px" }}>Location Score</span>
          <div style={{ marginLeft: "auto", width: "8px", height: "8px", borderRadius: "50%", background: loading ? "#C8A661" : "#22C55E", animation: loading ? "pulse 1s infinite" : "none" }} />
        </div>
      </div>

      {/* Body */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", padding: "16px 16px 0", gap: "12px" }}>
        {loading ? (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: "12px", padding: "0 8px", textAlign: "center" }}>
            <div style={{ width: "40px", height: "40px", border: "3px solid rgba(200,166,97,0.2)", borderTopColor: "#C8A661", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
            <span style={{ color: textSecondary, fontSize: "12px", lineHeight: 1.4 }}>
              Scoring 17 location factors...<br/>
              <span style={{ fontSize: "10px", opacity: 0.7 }}>Census · Foot traffic · Competition</span>
            </span>
          </div>
        ) : errorMsg ? (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: "10px", padding: "0 12px", textAlign: "center" }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#C8A661" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span style={{ color: textPrimary, fontSize: "12px", fontWeight: 600 }}>Analysis unavailable</span>
            <span style={{ color: textSecondary, fontSize: "11px", lineHeight: 1.4 }}>{errorMsg}</span>
          </div>
        ) : !address ? (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: "10px", padding: "0 12px", textAlign: "center" }}>
            <span style={{ fontSize: "44px", fontFamily: "'Bebas Neue', serif", color: "#C8A661", lineHeight: 1 }}>—</span>
            <span style={{ color: textPrimary, fontSize: "12px", fontWeight: 600 }}>Pass an address</span>
            <span style={{ color: textSecondary, fontSize: "10px", lineHeight: 1.4 }}>
              ?address=YOUR_ADDRESS&amp;key=YOUR_KEY
            </span>
          </div>
        ) : data ? (
          <>
            {/* Score Arc + Grade */}
            <div style={{ position: "relative", width: "120px", height: "120px" }}>
              <AnimatedArc score={data.score} />
              <div style={{
                position: "absolute", inset: 0, display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center", transform: "rotate(90deg) translateX(0)",
              }}>
                <div style={{ transform: "rotate(-90deg)", display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <span style={{
                    fontSize: "38px", fontWeight: "900", color: gradeColor,
                    fontFamily: "'Bebas Neue', serif", lineHeight: 1,
                  }}>{data.grade}</span>
                  <span style={{ fontSize: "11px", color: textSecondary, fontWeight: 600 }}>{data.score}/100</span>
                </div>
              </div>
            </div>

            {/* Opportunity Badge */}
            <div style={{
              background: `${gradeColor}18`,
              border: `1px solid ${gradeColor}35`,
              borderRadius: "20px",
              padding: "4px 14px",
              fontSize: "11px",
              fontWeight: "700",
              color: gradeColor,
              letterSpacing: "0.03em",
            }}>
              {data.opportunityLevel}
            </div>

            {/* Address */}
            <div style={{
              width: "100%",
              background: cardBg,
              border: `1px solid ${borderColor}`,
              borderRadius: "6px",
              padding: "8px 10px",
              fontSize: "11px",
              color: textSecondary,
              textAlign: "center",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}>
              {data.address || "Location Analysis"}
            </div>

            {/* Strengths */}
            <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "6px" }}>
              {data.strengths.slice(0, 3).map((s, i) => (
                <div key={i} style={{
                  display: "flex", alignItems: "center", gap: "10px",
                  background: cardBg,
                  border: `1px solid ${borderColor}`,
                  borderRadius: "6px",
                  padding: "7px 10px",
                }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={gradeColor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span style={{ fontSize: "11px", color: textPrimary, fontWeight: "500" }}>{s.label}</span>
                </div>
              ))}
            </div>
          </>
        ) : null}
      </div>

      {/* Footer */}
      <div style={{
        padding: "10px 16px",
        borderTop: `1px solid ${borderColor}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}>
        <a
          href="https://washbizhub.com/cleanbi-explorer"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            fontSize: "10px",
            color: "#C8A661",
            textDecoration: "none",
            fontWeight: "700",
            letterSpacing: "0.05em",
          }}
        >
          GET FULL REPORT →
        </a>
        <a
          href="https://washbizhub.com"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            fontSize: "9px",
            color: textSecondary,
            textDecoration: "none",
            opacity: 0.6,
          }}
        >
          Powered by WashBizHub.com
        </a>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:.4; } }
      `}</style>
    </div>
  );
}
