import React from "react";
import { AbsoluteFill } from "remotion";
import { prog, useTime } from "../lib/time";

/** Destellos sincronizados con los cortes (cada uno tiene su SFX en el mix). */
export const CUTS: { t: number; kind: "flash" | "boom" | "whip" | "dark"; color?: string }[] = [
  { t: 6.0, kind: "whip", color: "#cfe6ff" },
  { t: 16.5, kind: "flash", color: "#ffffff" },
  { t: 37.2, kind: "whip", color: "#ffffff" },
  { t: 50.6, kind: "boom", color: "#bfe6ff" },
  { t: 60.0, kind: "flash", color: "#ffffff" },
];

export const Transitions: React.FC = () => {
  const t = useTime();
  return (
    <>
      {CUTS.map((c, i) => {
        const before = prog(t, c.t - 0.2, c.t), after = 1 - prog(t, c.t, c.t + (c.kind === "boom" ? 0.55 : 0.3));
        const k = t < c.t ? before * before : after;
        if (k <= 0.001) return null;
        if (c.kind === "whip") return (
          <AbsoluteFill key={i} style={{ background: `linear-gradient(90deg, transparent, ${c.color}cc 50%, transparent)`, opacity: k, transform: `translateX(${(t - c.t) * 6000}px) skewX(-20deg) scaleX(2)` }} />);
        return (
          <AbsoluteFill key={i} style={{ background: c.kind === "boom" ? `radial-gradient(circle at 50% 50%, #fff 0%, ${c.color} 30%, rgba(124,200,255,0.55) 55%, rgba(0,0,0,0) 80%)` : c.color, opacity: k * (c.kind === "flash" ? 0.85 : 1), mixBlendMode: "screen" }} />);
      })}
    </>
  );
};
