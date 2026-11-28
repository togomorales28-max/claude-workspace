import React from "react";
import {
  AbsoluteFill,
  Img,
  random,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { C } from "../theme";

/**
 * Luminous particles in 3D: each has a position in a box of depth,
 * projected through a moving camera. Near ones are bigger and softer (bokeh),
 * far ones are tiny sparks.
 */
export const Particles3D: React.FC<{
  count?: number;
  seed?: string;
  color?: string;
  /** camera forward speed (units per frame) */
  dolly?: number;
  rise?: number;
  opacity?: number;
  globalFrame?: number;
}> = ({
  count = 120,
  seed = "p",
  color = C.goldLight,
  dolly = 0.6,
  rise = 0.35,
  opacity = 1,
  globalFrame,
}) => {
  const local = useCurrentFrame();
  const f = globalFrame ?? local;
  const DEPTH = 1400;
  const FOCAL = 900;
  return (
    <AbsoluteFill style={{ opacity, overflow: "hidden" }}>
      {Array.from({ length: count }, (_, i) => {
        const x0 = (random(`${seed}x${i}`) - 0.5) * 2600;
        const y0 = (random(`${seed}y${i}`) - 0.5) * 3600;
        const z0 = random(`${seed}z${i}`) * DEPTH;
        // Camera moves forward: wrap depth so particles keep flowing past.
        const z = ((((z0 - f * dolly) % DEPTH) + DEPTH) % DEPTH) + 120;
        const y = y0 - f * rise * (1 + random(`${seed}s${i}`));
        const wrappedY = ((((y + 1800) % 3600) + 3600) % 3600) - 1800;
        const sway = Math.sin(f / 50 + i) * 20;
        const scale = FOCAL / z;
        const sx = 540 + (x0 + sway) * scale;
        const sy = 960 + wrappedY * scale;
        if (sx < -100 || sx > 1180 || sy < -100 || sy > 2020) return null;
        const base = 1.5 + random(`${seed}r${i}`) * 3.5;
        const r = base * scale * 1.6;
        const near = z < 420;
        const twinkle = 0.55 + 0.45 * Math.sin(f / (12 + (i % 7)) + i * 2.1);
        const fadeDepth =
          Math.min(1, (DEPTH + 120 - z) / 300) * Math.min(1, (z - 120) / 80);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: sx - r,
              top: sy - r,
              width: r * 2,
              height: r * 2,
              borderRadius: "50%",
              background: near
                ? `radial-gradient(circle, ${color}cc 0%, ${color}44 45%, transparent 70%)`
                : `radial-gradient(circle, #fff 0%, ${color} 35%, transparent 70%)`,
              opacity: twinkle * fadeDepth * (near ? 0.55 : 0.9),
              filter: near
                ? `blur(${Math.min(6, (420 - z) / 60)}px)`
                : undefined,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** Animated film grain: a grid of <Img> tiles, re-seeded and jittered every frame. */
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.09 }) => {
  const f = useCurrentFrame();
  const v = f % 4;
  const ox = Math.floor(random(`gx${f}`) * 256);
  const oy = Math.floor(random(`gy${f}`) * 256);
  const tiles: React.ReactNode[] = [];
  for (let y = -1; y < 8; y++) {
    for (let x = -1; x < 5; x++) {
      tiles.push(
        <Img
          key={`${x}-${y}`}
          src={staticFile(`despedida/textures/grain-${v}.png`)}
          style={{
            position: "absolute",
            left: x * 256 + ox,
            top: y * 256 + oy,
            width: 256,
            height: 256,
          }}
        />,
      );
    }
  }
  return (
    <AbsoluteFill
      style={{
        opacity,
        mixBlendMode: "overlay",
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      {tiles}
    </AbsoluteFill>
  );
};

/** Warm light leak: soft moving blobs of light, screen-blended. */
export const LightLeak: React.FC<{
  intensity: number;
  hue?: "warm" | "gold" | "rose";
}> = ({ intensity, hue = "warm" }) => {
  const f = useCurrentFrame();
  if (intensity <= 0.001) return null;
  const col =
    hue === "rose"
      ? "255,140,120"
      : hue === "gold"
        ? "255,206,120"
        : "255,160,80";
  const x1 = 30 + Math.sin(f / 23) * 25;
  const y1 = 25 + Math.cos(f / 31) * 15;
  const x2 = 70 + Math.cos(f / 19) * 20;
  const y2 = 70 + Math.sin(f / 27) * 18;
  return (
    <AbsoluteFill
      style={{
        mixBlendMode: "screen",
        opacity: intensity,
        background: `radial-gradient(ellipse 60% 40% at ${x1}% ${y1}%, rgba(${col},0.85), rgba(${col},0) 70%),
          radial-gradient(ellipse 50% 45% at ${x2}% ${y2}%, rgba(255,90,60,0.55), rgba(255,90,60,0) 70%)`,
        pointerEvents: "none",
      }}
    />
  );
};

/** Lens vignette + subtle letterbox-like top/bottom falloff. */
export const Vignette: React.FC<{ strength?: number }> = ({
  strength = 0.8,
}) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse 80% 70% at 50% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,${strength}) 100%)`,
      pointerEvents: "none",
    }}
  />
);

/** Horizontal anamorphic flare line, typical of cinema lenses. */
export const AnamorphicFlare: React.FC<{
  y: number;
  intensity: number;
  width?: number;
}> = ({ y, intensity, width = 1400 }) => {
  if (intensity <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: 540 - width / 2,
        top: y - 3,
        width,
        height: 6,
        borderRadius: 6,
        background: `linear-gradient(90deg, transparent, rgba(255,214,140,${0.9 * intensity}) 50%, transparent)`,
        boxShadow: `0 0 40px 10px rgba(255,190,110,${0.35 * intensity})`,
        filter: "blur(1px)",
        mixBlendMode: "screen",
      }}
    />
  );
};
