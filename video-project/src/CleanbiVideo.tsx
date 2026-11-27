import {
  AbsoluteFill,
  Sequence,
  Img,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  Easing,
  spring,
} from "remotion";

export const FPS = 30;
export const DURATION_SECONDS = 30;

const NAVY = "#0A1628";
const NAVY_DEEP = "#06101F";
const GOLD = "#C8A661";
const TEAL = "#2BB5B2";
const RED = "#EF4444";
const GREEN = "#10B981";
const AMBER = "#F59E0B";

const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

// ────────────────────────────────────────────────────────────────────────────
// Background — subtle radial gradient on navy. Re-used across all scenes for
// continuity. NEVER use CSS animations (forbidden in Remotion).
// ────────────────────────────────────────────────────────────────────────────
const Background: React.FC = () => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse at 50% 0%, #11243F 0%, ${NAVY} 55%, ${NAVY_DEEP} 100%)`,
    }}
  />
);

const TopBar: React.FC<{ opacity?: number }> = ({ opacity = 1 }) => (
  <div
    style={{
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 80,
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "0 32px",
      borderBottom: "1px solid rgba(200,166,97,0.18)",
      background: "rgba(6,16,31,0.6)",
      opacity,
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <Img src={staticFile("logo.png")} style={{ height: 48, width: 48, objectFit: "contain" }} />
      <span style={{ color: "#fff", fontWeight: 800, fontSize: 22, letterSpacing: 1 }}>
        WASH<span style={{ color: TEAL }}>BIZ</span>HUB
      </span>
    </div>
    <div
      style={{
        background: GOLD,
        color: NAVY_DEEP,
        fontWeight: 800,
        fontSize: 13,
        padding: "8px 16px",
        borderRadius: 6,
        letterSpacing: 0.5,
      }}
    >
      CLEANBI
    </div>
  </div>
);

// ────────────────────────────────────────────────────────────────────────────
// SCENE 1 (0-3s, 0-90) — Hook
// ────────────────────────────────────────────────────────────────────────────
const Scene1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const lineOpacity = (start: number) =>
    interpolate(frame, [start, start + 12], [0, 1], {
      extrapolateRight: "clamp",
      extrapolateLeft: "clamp",
      easing: easeOut,
    });
  const lineY = (start: number) =>
    interpolate(frame, [start, start + 18], [24, 0], {
      extrapolateRight: "clamp",
      extrapolateLeft: "clamp",
      easing: easeOut,
    });

  return (
    <AbsoluteFill style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 80 }}>
      <div style={{ textAlign: "center", maxWidth: 920 }}>
        <div
          style={{
            opacity: lineOpacity(0),
            transform: `translateY(${lineY(0)}px)`,
            color: GOLD,
            fontWeight: 700,
            fontSize: 28,
            letterSpacing: 4,
            marginBottom: 32,
            textTransform: "uppercase",
          }}
        >
          True Story
        </div>
        <div
          style={{
            opacity: lineOpacity(12),
            transform: `translateY(${lineY(12)}px)`,
            color: "#fff",
            fontWeight: 800,
            fontSize: 88,
            lineHeight: 1.05,
            letterSpacing: -2,
            marginBottom: 24,
          }}
        >
          Almost bought
          <br />
          this laundromat
        </div>
        <div
          style={{
            opacity: lineOpacity(34),
            transform: `translateY(${lineY(34)}px)`,
            color: "#fff",
            fontSize: 74,
            fontWeight: 900,
          }}
        >
          for{" "}
          <span style={{ color: GOLD }}>$410,000</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ────────────────────────────────────────────────────────────────────────────
// SCENE 2 (3-5s, 90-150) — Pivot
// ────────────────────────────────────────────────────────────────────────────
const Scene2Pivot: React.FC = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [0, 14], [0, 1], { extrapolateRight: "clamp", easing: easeOut });
  const ty = interpolate(frame, [0, 18], [20, 0], { extrapolateRight: "clamp", easing: easeOut });

  return (
    <AbsoluteFill style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 80 }}>
      <div style={{ textAlign: "center", opacity: op, transform: `translateY(${ty}px)` }}>
        <div style={{ color: "#fff", fontSize: 72, fontWeight: 800, lineHeight: 1.15 }}>
          Then I ran the address
          <br />
          through{" "}
          <span style={{ color: GOLD, borderBottom: `4px solid ${GOLD}`, paddingBottom: 4 }}>CLEANBI</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ────────────────────────────────────────────────────────────────────────────
// SCENE 3 (5-12s, 150-360) — Address typing + score reveal
// Sub-frames are local to this Sequence (frame=0 at 150 globally)
// ────────────────────────────────────────────────────────────────────────────
const ADDRESS = "740 Myrtle Ave, Brooklyn, NY";

const Scene3Score: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Typing: 0-2s = 60 frames. ~28 chars → 2.1f per char.
  const typedLen = Math.min(ADDRESS.length, Math.floor(frame / 2.1));
  const typed = ADDRESS.slice(0, typedLen);
  const showCursor = Math.floor(frame / 12) % 2 === 0 && typedLen < ADDRESS.length;

  // Click "Score" at 2.2s = 66
  const buttonScale = spring({ frame: frame - 66, fps, config: { damping: 12, stiffness: 200 }, durationInFrames: 12 });
  const buttonPress = frame > 66 && frame < 80 ? 0.96 : 1;

  // Card slides in 80-110
  const cardY = interpolate(frame, [80, 110], [60, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeOut });
  const cardOp = interpolate(frame, [80, 110], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeOut });

  // Score counter: rolls 0 → 58 from 105-165
  const scoreVal = Math.round(
    interpolate(frame, [105, 165], [0, 58], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeOut })
  );
  const grade = scoreVal >= 85 ? "A" : scoreVal >= 70 ? "B" : scoreVal >= 55 ? "C" : "D";
  const gradeColor = grade === "A" ? GREEN : grade === "B" ? TEAL : grade === "C" ? AMBER : RED;

  // Grade letter scale-in at 165
  const gradeScale = spring({ frame: frame - 165, fps, config: { damping: 10, stiffness: 180 }, durationInFrames: 20 });

  // Stamp at 180
  const stampScale = spring({ frame: frame - 180, fps, config: { damping: 8, stiffness: 220 }, durationInFrames: 18 });
  const stampRot = interpolate(stampScale, [0, 1], [-25, -8]);

  return (
    <AbsoluteFill>
      <TopBar />
      {/* Address bar */}
      <div
        style={{
          position: "absolute",
          top: 130,
          left: 80,
          right: 80,
          background: "rgba(255,255,255,0.04)",
          border: `1.5px solid ${GOLD}`,
          borderRadius: 12,
          padding: "20px 24px",
          display: "flex",
          alignItems: "center",
          gap: 16,
        }}
      >
        <div style={{ color: GOLD, fontSize: 24 }}>📍</div>
        <div style={{ flex: 1, color: "#fff", fontSize: 26, fontWeight: 500 }}>
          {typed}
          <span style={{ opacity: showCursor ? 1 : 0, color: GOLD }}>|</span>
        </div>
        <div
          style={{
            background: GOLD,
            color: NAVY_DEEP,
            fontWeight: 800,
            fontSize: 18,
            padding: "12px 28px",
            borderRadius: 8,
            transform: `scale(${frame > 66 ? buttonPress * (0.5 + 0.5 * Math.min(buttonScale, 1)) : 1})`,
          }}
        >
          Score Address →
        </div>
      </div>

      {/* Result card */}
      <div
        style={{
          position: "absolute",
          top: 260,
          left: 80,
          right: 80,
          opacity: cardOp,
          transform: `translateY(${cardY}px)`,
          background: "linear-gradient(180deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)",
          border: "1.5px solid rgba(200,166,97,0.35)",
          borderRadius: 18,
          padding: 36,
          minHeight: 600,
        }}
      >
        <div style={{ color: "rgba(255,255,255,0.55)", fontSize: 16, fontWeight: 600, letterSpacing: 2, marginBottom: 8 }}>
          CLEANBI LOCATION SCORE — 17 FACTORS
        </div>
        <div style={{ color: "#fff", fontSize: 26, fontWeight: 700, marginBottom: 32 }}>
          740 Myrtle Ave, Brooklyn, NY
        </div>

        {/* Big grade circle */}
        <div style={{ display: "flex", alignItems: "center", gap: 48 }}>
          <div
            style={{
              width: 280,
              height: 280,
              borderRadius: "50%",
              border: `8px solid ${gradeColor}`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              background: "rgba(0,0,0,0.25)",
              position: "relative",
            }}
          >
            <div style={{ color: "rgba(255,255,255,0.6)", fontSize: 16, fontWeight: 600, letterSpacing: 2 }}>
              SCORE
            </div>
            <div style={{ color: "#fff", fontSize: 110, fontWeight: 900, lineHeight: 1, marginTop: -6 }}>
              {scoreVal}
            </div>
            <div
              style={{
                color: gradeColor,
                fontSize: 56,
                fontWeight: 900,
                lineHeight: 1,
                marginTop: 6,
                transform: `scale(${Math.min(gradeScale, 1)})`,
              }}
            >
              {grade}
            </div>
          </div>

          {/* Mini factor bars */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 14 }}>
            {[
              { name: "Rent / Revenue", val: 28, color: RED },
              { name: "Market Saturation", val: 35, color: RED },
              { name: "Median Income", val: 42, color: AMBER },
              { name: "Traffic Score", val: 71, color: GREEN },
              { name: "Equipment Mix", val: 64, color: AMBER },
            ].map((f, i) => {
              const start = 130 + i * 8;
              const fillW = interpolate(frame, [start, start + 24], [0, f.val], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: easeOut,
              });
              const op = interpolate(frame, [start, start + 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
              return (
                <div key={f.name} style={{ opacity: op }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ color: "rgba(255,255,255,0.85)", fontSize: 18, fontWeight: 600 }}>{f.name}</span>
                    <span style={{ color: f.color, fontSize: 18, fontWeight: 800 }}>{Math.round(fillW)}/100</span>
                  </div>
                  <div style={{ height: 10, background: "rgba(255,255,255,0.08)", borderRadius: 5, overflow: "hidden" }}>
                    <div style={{ width: `${fillW}%`, height: "100%", background: f.color, borderRadius: 5 }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* WALK AWAY stamp */}
        {frame > 180 && (
          <div
            style={{
              position: "absolute",
              top: 60,
              right: 60,
              border: `5px solid ${RED}`,
              color: RED,
              fontSize: 38,
              fontWeight: 900,
              padding: "10px 28px",
              borderRadius: 8,
              letterSpacing: 4,
              transform: `scale(${Math.min(stampScale, 1)}) rotate(${stampRot}deg)`,
              opacity: 0.92,
            }}
          >
            WALK AWAY
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

// ────────────────────────────────────────────────────────────────────────────
// SCENE 4 (12-22s, 360-660) — 3 red flags revealed
// ────────────────────────────────────────────────────────────────────────────
const FLAGS = [
  {
    headline: "3 competitors within 0.4 mi",
    detail: "Trade-area saturation 2.7× the breakeven density.",
  },
  {
    headline: "Rent at 22% of revenue",
    detail: "Operator threshold is 18%. Margin is gone before payroll.",
  },
  {
    headline: "Water rate hike approved",
    detail: "Municipal vote passed Q3 — utilities about to jump 14%.",
  },
];

const Scene4Flags: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleOp = interpolate(frame, [0, 18], [0, 1], { extrapolateRight: "clamp", easing: easeOut });
  const titleY = interpolate(frame, [0, 24], [20, 0], { extrapolateRight: "clamp", easing: easeOut });

  return (
    <AbsoluteFill style={{ padding: 80, display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <div style={{ opacity: titleOp, transform: `translateY(${titleY}px)`, marginBottom: 56 }}>
        <div style={{ color: GOLD, fontSize: 22, fontWeight: 700, letterSpacing: 4, marginBottom: 12 }}>
          THE 3 RED FLAGS
        </div>
        <div style={{ color: "#fff", fontSize: 56, fontWeight: 800, lineHeight: 1.1 }}>
          The broker didn't mention.
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
        {FLAGS.map((f, i) => {
          const start = 40 + i * 60;
          const sp = spring({
            frame: frame - start,
            fps,
            config: { damping: 14, stiffness: 140 },
            durationInFrames: 24,
          });
          const op = interpolate(frame, [start, start + 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          const x = interpolate(sp, [0, 1], [-60, 0]);
          return (
            <div
              key={f.headline}
              style={{
                opacity: op,
                transform: `translateX(${x}px)`,
                background: "linear-gradient(90deg, rgba(239,68,68,0.12) 0%, rgba(239,68,68,0.02) 100%)",
                border: "1.5px solid rgba(239,68,68,0.5)",
                borderLeft: `6px solid ${RED}`,
                borderRadius: 12,
                padding: "26px 30px",
                display: "flex",
                alignItems: "center",
                gap: 24,
              }}
            >
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: "50%",
                  background: RED,
                  color: "#fff",
                  fontWeight: 900,
                  fontSize: 38,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                {i + 1}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ color: "#fff", fontSize: 32, fontWeight: 800, marginBottom: 6 }}>{f.headline}</div>
                <div style={{ color: "rgba(255,255,255,0.7)", fontSize: 21, fontWeight: 500, lineHeight: 1.4 }}>
                  {f.detail}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ────────────────────────────────────────────────────────────────────────────
// SCENE 5 (22-26s, 660-780) — Outcome
// ────────────────────────────────────────────────────────────────────────────
const Scene5Outcome: React.FC = () => {
  const frame = useCurrentFrame();
  const op1 = interpolate(frame, [0, 14], [0, 1], { extrapolateRight: "clamp", easing: easeOut });
  const ty1 = interpolate(frame, [0, 18], [20, 0], { extrapolateRight: "clamp", easing: easeOut });
  const op2 = interpolate(frame, [30, 46], [0, 1], { extrapolateRight: "clamp", easing: easeOut });
  const ty2 = interpolate(frame, [30, 50], [20, 0], { extrapolateRight: "clamp", easing: easeOut });
  const op3 = interpolate(frame, [60, 78], [0, 1], { extrapolateRight: "clamp", easing: easeOut });
  const scale3 = interpolate(frame, [60, 90], [0.92, 1], { extrapolateRight: "clamp", easing: easeOut });

  return (
    <AbsoluteFill style={{ padding: 80, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
      <div style={{ opacity: op1, transform: `translateY(${ty1}px)`, color: "#fff", fontSize: 56, fontWeight: 800, marginBottom: 16 }}>
        I walked.
      </div>
      <div style={{ opacity: op2, transform: `translateY(${ty2}px)`, color: "rgba(255,255,255,0.7)", fontSize: 32, fontWeight: 500, marginBottom: 40 }}>
        Two weeks later, that same store relisted at:
      </div>
      <div
        style={{
          opacity: op3,
          transform: `scale(${scale3})`,
          color: GOLD,
          fontSize: 140,
          fontWeight: 900,
          letterSpacing: -3,
          textShadow: "0 4px 30px rgba(200,166,97,0.4)",
        }}
      >
        $329,000
      </div>
      <div style={{ opacity: op3, color: "rgba(255,255,255,0.55)", fontSize: 24, fontWeight: 600, marginTop: 12, letterSpacing: 1 }}>
        $81,000 saved. One score.
      </div>
    </AbsoluteFill>
  );
};

// ────────────────────────────────────────────────────────────────────────────
// SCENE 6 (26-30s, 780-900) — CTA
// ────────────────────────────────────────────────────────────────────────────
const Scene6CTA: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const op1 = interpolate(frame, [0, 16], [0, 1], { extrapolateRight: "clamp", easing: easeOut });
  const ty1 = interpolate(frame, [0, 22], [24, 0], { extrapolateRight: "clamp", easing: easeOut });

  const urlSp = spring({ frame: frame - 18, fps, config: { damping: 12, stiffness: 160 }, durationInFrames: 28 });
  const urlScale = interpolate(urlSp, [0, 1], [0.9, 1]);
  const urlOp = interpolate(frame, [18, 38], [0, 1], { extrapolateRight: "clamp" });

  const sub1Op = interpolate(frame, [55, 75], [0, 1], { extrapolateRight: "clamp" });
  const sub2Op = interpolate(frame, [75, 95], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at 50% 50%, #11243F 0%, ${NAVY_DEEP} 100%)`,
        padding: 80,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Img src={staticFile("logo.png")} style={{ height: 120, width: 120, opacity: op1, transform: `translateY(${ty1}px)`, marginBottom: 24 }} />

      <div style={{ opacity: op1, transform: `translateY(${ty1}px)`, color: "#fff", fontSize: 56, fontWeight: 800, textAlign: "center", lineHeight: 1.1, marginBottom: 36 }}>
        Score your address.
        <br />
        <span style={{ color: GOLD }}>Before you wire a dime.</span>
      </div>

      <div
        style={{
          opacity: urlOp,
          transform: `scale(${urlScale})`,
          background: GOLD,
          color: NAVY_DEEP,
          fontSize: 44,
          fontWeight: 900,
          padding: "22px 44px",
          borderRadius: 14,
          letterSpacing: -0.5,
          boxShadow: "0 12px 40px rgba(200,166,97,0.35)",
          marginBottom: 32,
        }}
      >
        washbizhub.com/cleanbi-map
      </div>

      <div style={{ display: "flex", gap: 28, opacity: sub1Op }}>
        <div style={{ color: "rgba(255,255,255,0.85)", fontSize: 22, fontWeight: 600 }}>
          ✓ Free demo address
        </div>
        <div style={{ color: "rgba(255,255,255,0.85)", fontSize: 22, fontWeight: 600 }}>
          ✓ $49 per real address
        </div>
        <div style={{ color: "rgba(255,255,255,0.85)", fontSize: 22, fontWeight: 600 }}>
          ✓ Pro = unlimited
        </div>
      </div>

      <div style={{ opacity: sub2Op, marginTop: 36, color: "rgba(255,255,255,0.55)", fontSize: 18, fontWeight: 600, letterSpacing: 2 }}>
        17 FACTORS · 35,000+ LOCATIONS · 89,000+ COMMUNITY
      </div>
    </AbsoluteFill>
  );
};

// ────────────────────────────────────────────────────────────────────────────
// MAIN
// ────────────────────────────────────────────────────────────────────────────
export const CleanbiVideo: React.FC = () => {
  const fps = FPS;

  return (
    <AbsoluteFill>
      <Background />

      <Sequence durationInFrames={3 * fps} layout="none">
        <Scene1Hook />
      </Sequence>

      <Sequence from={3 * fps} durationInFrames={2 * fps} layout="none">
        <Scene2Pivot />
      </Sequence>

      <Sequence from={5 * fps} durationInFrames={7 * fps} layout="none">
        <Scene3Score />
      </Sequence>

      <Sequence from={12 * fps} durationInFrames={10 * fps} layout="none">
        <Scene4Flags />
      </Sequence>

      <Sequence from={22 * fps} durationInFrames={4 * fps} layout="none">
        <Scene5Outcome />
      </Sequence>

      <Sequence from={26 * fps} durationInFrames={4 * fps} layout="none">
        <Scene6CTA />
      </Sequence>
    </AbsoluteFill>
  );
};
