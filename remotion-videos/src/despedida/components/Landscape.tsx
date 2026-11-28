import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  interpolateColors,
  random,
} from "remotion";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const HORIZON = 1120;

const mix = (a: string, b: string, t: number) =>
  interpolateColors(t, [0, 1], [a, b]);

/**
 * Golden-hour coast that slowly turns into twilight.
 *  - `frame`: frames since the landscape started (drives motion)
 *  - `dusk`: 0 = golden sunset, 1 = blue twilight with stars
 *  - `zoom`: camera (1 = wide). Each layer scales by its own depth -> parallax
 */
export const Landscape: React.FC<{
  frame: number;
  dusk: number;
  zoom: number;
}> = ({ frame, dusk, zoom }) => {
  const layer = (depth: number): React.CSSProperties => ({
    position: "absolute",
    inset: 0,
    transformOrigin: `540px ${HORIZON - 80}px`,
    transform: `scale(${1 + (zoom - 1) * depth})`,
  });

  const sky = {
    top: mix("#1c2350", "#03061a", dusk),
    mid: mix("#5b3561", "#121638", dusk),
    low: mix("#e0796a", "#3b2a55", dusk),
    horizon: mix("#ffc073", "#c76a48", dusk),
  };
  const sunY = interpolate(
    dusk,
    [0, 0.7, 1],
    [985, HORIZON + 40, HORIZON + 140],
  );
  const sunGlow = interpolate(dusk, [0, 0.8, 1], [1, 0.45, 0.25]);

  return (
    <AbsoluteFill style={{ overflow: "hidden", background: sky.top }}>
      {/* Sky */}
      <div style={layer(0.15)}>
        <AbsoluteFill
          style={{
            background: `linear-gradient(180deg, ${sky.top} 0%, ${sky.mid} 34%, ${sky.low} 52%, ${sky.horizon} 58.3%, ${sky.horizon} 100%)`,
          }}
        />
        <Stars
          frame={frame}
          opacity={interpolate(dusk, [0.35, 1], [0, 1], clamp)}
        />
        {/* Sun + atmospheric glow */}
        <div
          style={{
            position: "absolute",
            left: 540 - 700,
            top: sunY - 700,
            width: 1400,
            height: 1400,
            borderRadius: "50%",
            background: `radial-gradient(circle, rgba(255,214,150,${0.75 * sunGlow}) 0%, rgba(255,150,90,${0.35 * sunGlow}) 22%, rgba(255,120,80,0) 60%)`,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 540 - 105,
            top: sunY - 105,
            width: 210,
            height: 210,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, #fff6dc 0%, #ffd890 55%, #ffb066 100%)",
            boxShadow: `0 0 80px 30px rgba(255,190,110,${0.6 * sunGlow})`,
            opacity: interpolate(dusk, [0.75, 0.95], [1, 0], clamp),
          }}
        />
        <Clouds frame={frame} dusk={dusk} />
      </div>

      {/* Far mountains */}
      <div style={layer(0.3)}>
        <svg
          width={1080}
          height={1920}
          style={{ position: "absolute", inset: 0 }}
        >
          <path
            d={`M-40 ${HORIZON} L-40 1040 C 90 990 170 1010 250 1050 C 300 1030 340 1000 420 1030 L 500 ${HORIZON} Z`}
            fill={mix("#7b4a64", "#1d1c3d", dusk)}
            opacity={0.85}
          />
          <path
            d={`M620 ${HORIZON} C 700 1060 760 1020 850 1000 C 930 985 1000 1020 1120 1050 L 1120 ${HORIZON} Z`}
            fill={mix("#6b4060", "#191936", dusk)}
            opacity={0.9}
          />
        </svg>
      </div>

      {/* Sea with the sun's reflection */}
      <div style={layer(0.55)}>
        <div
          style={{
            position: "absolute",
            left: -200,
            right: -200,
            top: HORIZON,
            bottom: -200,
            background: `linear-gradient(180deg, ${mix("#d9875e", "#2a2546", dusk)} 0%, ${mix("#53304c", "#0b0f26", dusk)} 30%, ${mix("#1a1838", "#04071a", dusk)} 100%)`,
          }}
        />
        <Reflection frame={frame} dusk={dusk} />
      </div>

      <Birds frame={frame} dusk={dusk} />

      {/* Foreground cliff with the two silhouettes */}
      <div style={layer(1)}>
        <Cliff frame={frame} dusk={dusk} />
      </div>
    </AbsoluteFill>
  );
};

const Stars: React.FC<{ frame: number; opacity: number }> = ({
  frame,
  opacity,
}) => {
  if (opacity <= 0) return null;
  return (
    <AbsoluteFill style={{ opacity }}>
      {Array.from({ length: 90 }, (_, i) => {
        const x = random(`sx${i}`) * 1080;
        const y = random(`sy${i}`) * 880;
        const r = 0.8 + random(`sr${i}`) * 1.8;
        const tw = 0.5 + 0.5 * Math.sin(frame / (9 + (i % 6)) + i);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: r * 2,
              height: r * 2,
              borderRadius: "50%",
              background: "#fff8e6",
              opacity: tw * (1 - y / 1100),
              boxShadow:
                r > 2 ? "0 0 6px 1px rgba(255,248,230,0.7)" : undefined,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

const Clouds: React.FC<{ frame: number; dusk: number }> = ({ frame, dusk }) => {
  const clouds = [
    { y: 760, w: 760, h: 46, x: -120, speed: 0.18, o: 0.75 },
    { y: 840, w: 560, h: 30, x: 520, speed: -0.14, o: 0.6 },
    { y: 690, w: 480, h: 26, x: 380, speed: 0.1, o: 0.45 },
    { y: 905, w: 900, h: 22, x: -60, speed: 0.08, o: 0.5 },
  ];
  const lit = mix("#ffb58a", "#6a4a72", dusk);
  const body = mix("#8a4d6c", "#20214a", dusk);
  return (
    <>
      {clouds.map((c, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: c.x + frame * c.speed,
            top: c.y,
            width: c.w,
            height: c.h,
            borderRadius: c.h,
            background: `linear-gradient(180deg, ${body} 0%, ${body} 45%, ${lit} 100%)`,
            opacity: c.o,
            filter: "blur(6px)",
          }}
        />
      ))}
    </>
  );
};

const Reflection: React.FC<{ frame: number; dusk: number }> = ({
  frame,
  dusk,
}) => {
  const strength = interpolate(dusk, [0, 0.85], [1, 0.15], clamp);
  return (
    <>
      {Array.from({ length: 46 }, (_, i) => {
        const depth = i / 46; // 0 = horizon, 1 = near
        const y = HORIZON + 6 + Math.pow(depth, 1.6) * 760;
        const spread = 60 + depth * 260;
        const w = (40 + random(`rw${i}`) * 140) * (0.6 + depth);
        const shimmer =
          0.4 + 0.6 * Math.abs(Math.sin(frame / (7 + (i % 5)) + i * 1.7));
        const x =
          540 +
          (random(`rx${i}`) - 0.5) * spread +
          Math.sin(frame / 30 + i) * 10;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - w / 2,
              top: y,
              width: w,
              height: 2 + depth * 5,
              borderRadius: 4,
              background: "#ffd9a0",
              opacity: shimmer * strength * (1 - depth * 0.55),
              filter: "blur(1px)",
            }}
          />
        );
      })}
    </>
  );
};

const Birds: React.FC<{ frame: number; dusk: number }> = ({ frame, dusk }) => {
  const start = 30;
  const t = frame - start;
  if (t < 0 || t > 420) return null;
  const flock = [
    [0, 0],
    [-46, 22],
    [-92, 40],
    [40, 26],
    [84, 48],
    [-130, 62],
    [128, 70],
  ];
  const cx = 1180 - t * 3.1;
  const cy = 820 - t * 0.35 + Math.sin(t / 40) * 12;
  const color = mix("#2a1a2e", "#0a0a1a", dusk);
  return (
    <>
      {flock.map(([dx, dy], i) => {
        const flap = Math.sin(t / 3.2 + i * 1.3);
        return (
          <svg
            key={i}
            width={40}
            height={20}
            viewBox="-20 -10 40 20"
            style={{
              position: "absolute",
              left: cx + dx * 0.9 - 20,
              top: cy + dy * 0.9 - 10,
              overflow: "visible",
            }}
          >
            <path
              d={`M -16 ${-4 * flap} Q -8 ${-8 * flap - 2} 0 2 Q 8 ${-8 * flap - 2} 16 ${-4 * flap}`}
              stroke={color}
              strokeWidth={2.6}
              fill="none"
              strokeLinecap="round"
            />
          </svg>
        );
      })}
    </>
  );
};

/** Cliff on the left with two figures (Rubén & Katy) watching the horizon. */
const Cliff: React.FC<{ frame: number; dusk: number }> = ({ frame, dusk }) => {
  const ink = mix("#1a0f1c", "#03040c", dusk);
  const rim = mix("rgba(255,180,110,0.75)", "rgba(140,140,220,0.35)", dusk);
  const sway = (i: number) => Math.sin(frame / 22 + i) * 3;
  return (
    <svg
      width={1080}
      height={1920}
      style={{ position: "absolute", inset: 0, overflow: "visible" }}
    >
      <defs>
        <linearGradient id="cliffRim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0.6" stopColor={rim} stopOpacity={0} />
          <stop offset="1" stopColor={rim} />
        </linearGradient>
      </defs>
      <path
        d="M -60 1290 C 80 1270 220 1262 330 1270 C 420 1276 470 1290 520 1330 C 560 1362 590 1420 620 1520 L 660 2000 L -60 2000 Z"
        fill={ink}
      />
      <path
        d="M 330 1270 C 420 1276 470 1290 520 1330 C 560 1362 590 1420 620 1520"
        fill="none"
        stroke="url(#cliffRim)"
        strokeWidth={3}
        opacity={0.9}
      />
      {/* grass on the edge */}
      {Array.from({ length: 22 }, (_, i) => {
        const x = 40 + i * 21 + random(`gx${i}`) * 8;
        const base =
          1290 -
          Math.max(0, (x - 300) * -0.02) +
          (x > 330 ? (x - 330) * 0.2 : 0);
        const h = 16 + random(`gh${i}`) * 22;
        return (
          <path
            key={i}
            d={`M ${x} ${base + 4} Q ${x + sway(i) * 0.5} ${base - h / 2} ${x + sway(i)} ${base - h}`}
            stroke={ink}
            strokeWidth={3}
            fill="none"
            strokeLinecap="round"
          />
        );
      })}
      {/* Figures, side by side, holding hands */}
      <g transform="translate(250 1272) scale(2.3)" fill={ink}>
        {/* Rubén */}
        <circle cx={0} cy={-63} r={7.2} />
        <path d="M -9 -52 Q -11 -32 -8 -24 L -7 0 L -2.5 0 L -1 -20 L 1 -20 L 2.5 0 L 7 0 L 8 -24 Q 11 -32 9 -52 Q 0 -56 -9 -52 Z" />
        <path
          d="M 8.5 -48 Q 13 -36 15 -27"
          stroke={ink}
          strokeWidth={3.6}
          strokeLinecap="round"
          fill="none"
        />
        {/* Katy */}
        <g transform="translate(26 4) scale(0.92)">
          <circle cx={0} cy={-63} r={7} />
          <path d="M -7.5 -66 Q -10 -56 -8.5 -46 L -5 -50 Q -4 -58 -5 -64 Z" />
          <path d="M -8 -51 Q -10 -34 -9 -26 L -11 -8 L -3 -8 L -2.5 0 L 2.5 0 L 3 -8 L 11 -8 L 9 -26 Q 10 -34 8 -51 Q 0 -55 -8 -51 Z" />
          <path
            d="M -8 -47 Q -12 -36 -13 -30"
            stroke={ink}
            strokeWidth={3.6}
            strokeLinecap="round"
            fill="none"
          />
        </g>
      </g>
    </svg>
  );
};

/** Sky lanterns rising in depth (finale). */
export const Lanterns: React.FC<{ frame: number; count?: number }> = ({
  frame,
  count = 28,
}) => {
  return (
    <AbsoluteFill style={{ perspective: 1200, overflow: "hidden" }}>
      {Array.from({ length: count }, (_, i) => {
        const delay = random(`ld${i}`) * 170;
        const t = frame - delay;
        if (t < 0) return null;
        const z = random(`lz${i}`); // 0 near .. 1 far
        const scale = interpolate(z, [0, 1], [1.5, 0.35]);
        const x0 = 120 + random(`lx${i}`) * 860;
        const speed =
          interpolate(z, [0, 1], [2.6, 0.9]) * (0.8 + random(`lv${i}`) * 0.4);
        const y = interpolate(z, [0, 1], [1750, 1250]) - t * speed;
        const x = x0 + Math.sin(t / 45 + i) * 18 * scale;
        const flicker = 0.85 + 0.15 * Math.sin(t / 3 + i * 3.1);
        const fadeIn = interpolate(t, [0, 20], [0, 1], clamp);
        const w = 26 * scale;
        const h = 34 * scale;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - w / 2,
              top: y - h / 2,
              width: w,
              height: h,
              borderRadius: `${w * 0.28}px ${w * 0.28}px ${w * 0.18}px ${w * 0.18}px`,
              background:
                "linear-gradient(180deg, #ffe7b0 0%, #ffb35c 55%, #e5652e 100%)",
              boxShadow: `0 0 ${18 * scale}px ${6 * scale}px rgba(255,170,80,${0.55 * flicker}), 0 ${10 * scale}px ${40 * scale}px rgba(255,140,60,0.35)`,
              opacity: fadeIn * flicker * interpolate(z, [0, 1], [1, 0.7]),
              filter:
                z > 0.75 ? "blur(0.8px)" : z < 0.12 ? "blur(2px)" : undefined,
              transform: `rotate(${Math.sin(t / 30 + i) * 4}deg)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

export const cameraPullBack = (frame: number, dur: number) =>
  interpolate(frame, [0, dur], [1.38, 1], {
    ...clamp,
    easing: Easing.bezier(0.25, 0.1, 0.25, 1),
  });
