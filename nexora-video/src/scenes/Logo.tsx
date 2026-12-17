import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { display } from "../fonts";
import { PALETTE } from "../timeline";

const expoOut = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = Easing.bezier(0.6, 0, 0.4, 1);
const c = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// local time 0 = 15.5 s ; the flash lands at local 0.5 s (= 16 s)
const FLASH = 0.5;
const LOGO_Y = 930;
const LETTERS = ["N", "E", "X", "O", "R", "A"];

const Flash: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const k = interpolate(t, [FLASH - 0.06, FLASH, FLASH + 0.9], [0, 1, 0], {
    ...c,
    easing: Easing.out(Easing.quad),
  });
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% ${LOGO_Y}px, rgba(255,255,255,1) 0%, rgba(200,236,255,0.85) 18%, rgba(86,214,255,0.25) 45%, rgba(3,5,10,0) 75%)`,
        opacity: k * 0.95,
        mixBlendMode: "screen",
      }}
    />
  );
};

/** Anamorphic streak: the horizontal line of light the logo is born from. */
const Streak: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const width = interpolate(t, [FLASH - 0.05, FLASH + 0.35, FLASH + 4], [0, 1900, 1250], {
    ...c,
    easing: expoOut,
  });
  const o = interpolate(t, [FLASH - 0.05, FLASH, FLASH + 2.2, 4.5], [0, 1, 0.32, 0.22], c);
  const thick = interpolate(t, [FLASH, FLASH + 2], [1, 0.45], { ...c, easing: expoOut });
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen" }}>
      {/* wide haze */}
      <div
        style={{
          position: "absolute",
          left: 540 - width / 2,
          top: LOGO_Y - 90 * thick,
          width,
          height: 180 * thick,
          background:
            "radial-gradient(ellipse 50% 50% at 50% 50%, rgba(86,214,255,0.35) 0%, rgba(86,214,255,0.08) 45%, rgba(86,214,255,0) 70%)",
          opacity: o,
        }}
      />
      {/* hot core */}
      <div
        style={{
          position: "absolute",
          left: 540 - width / 2,
          top: LOGO_Y - 1.5,
          width,
          height: 3,
          background:
            "linear-gradient(90deg, rgba(86,214,255,0) 0%, rgba(120,220,255,0.7) 22%, #ffffff 50%, rgba(120,220,255,0.7) 78%, rgba(86,214,255,0) 100%)",
          boxShadow: "0 0 24px rgba(160,225,255,0.9)",
          opacity: Math.min(1, o * 1.4),
        }}
      />
    </AbsoluteFill>
  );
};

const Wordmark: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const tracking = interpolate(t, [FLASH + 0.1, 4.5], [0.7, 0.3], { ...c, easing: expoOut });
  const sweep = interpolate(t, [2.3, 3.6], [120, -20], { ...c, easing: inOut });
  const glow = interpolate(t, [FLASH + 0.2, 1.6, 4.5], [1, 0.5, 0.32], c);

  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        top: LOGO_Y - 100,
        height: 200,
        justifyContent: "center",
        scale: interpolate(t, [FLASH, 4.5], [1.06, 1], { ...c, easing: expoOut }),
      }}
    >
      <div
        style={{
          fontFamily: display,
          fontWeight: 300,
          fontSize: 132,
          letterSpacing: `${tracking}em`,
          marginRight: `-${tracking}em`, // optical centring of tracked type
          display: "flex",
          color: PALETTE.ice,
          textShadow: `0 0 ${40 * glow}px rgba(140,220,255,${0.55 * glow})`,
        }}
      >
        {LETTERS.map((ch, i) => {
          const fromCentre = Math.abs(i - 2.5) - 0.5; // 0,1,2 outward
          const d = FLASH + 0.12 + fromCentre * 0.11;
          const p = interpolate(t, [d, d + 1.0], [0, 1], { ...c, easing: expoOut });
          return (
            <span
              key={ch + i}
              style={{
                display: "inline-block",
                clipPath: `inset(${(1 - p) * 50}% -20% ${(1 - p) * 50}% -20%)`,
                opacity: interpolate(p, [0, 0.15], [0, 1], c),
                filter: `blur(${(1 - p) * 6}px)`,
                backgroundImage: `linear-gradient(100deg, ${PALETTE.ice} 0%, ${PALETTE.ice} 40%, #ffffff 48%, ${PALETTE.cyan} 52%, ${PALETTE.ice} 60%, ${PALETTE.ice} 100%)`,
                backgroundSize: "600% 100%",
                backgroundPosition: `${sweep + i * 4}% 0%`,
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                color: "transparent",
              }}
            >
              {ch}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const Rule: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <div
      style={{
        position: "absolute",
        left: 540 - 150,
        top: LOGO_Y + 118,
        width: 300,
        height: 1.5,
        background:
          "linear-gradient(90deg, rgba(230,241,255,0), rgba(230,241,255,0.75) 50%, rgba(230,241,255,0))",
        scale: `${interpolate(t, [1.5, 2.6], [0, 1], { ...c, easing: expoOut })} 1`,
        opacity: 0.8,
      }}
    />
  );
};

export const Logo: React.FC = () => (
  <AbsoluteFill>
    <Flash />
    <Streak />
    <Wordmark />
    <Rule />
  </AbsoluteFill>
);
