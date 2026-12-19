import React from "react";
import { C, FONT_COND, FONT_DISPLAY } from "../lib/theme";
import { easeOutCubic, easeOutExpo, prog } from "../lib/time";

/** Título con barrido de máscara (entrada) y salida por desvanecimiento. */
export const Reveal: React.FC<{ t: number; a: number; b: number; children: React.ReactNode; style?: React.CSSProperties; dir?: 1 | -1 }> = ({ t, a, b, children, style, dir = 1 }) => {
  const i = easeOutExpo(prog(t, a, a + 0.45));
  const o = 1 - prog(t, b - 0.25, b);
  if (t < a || t > b) return null;
  return (
    <div style={{ position: "absolute", ...(i < 0.999 ? { clipPath: `inset(0 ${dir > 0 ? (1 - i) * 100 : 0}% 0 ${dir < 0 ? (1 - i) * 100 : 0}%)`, transform: `translateX(${(1 - i) * -40 * dir}px)` } : {}), opacity: o, ...style }}>
      {children}
    </div>
  );
};

export const Kicker: React.FC<{ children: React.ReactNode; color?: string; bg?: string; size?: number }> = ({ children, color = C.ink, bg = C.yellow, size = 40 }) => (
  <span style={{ fontFamily: FONT_COND, fontWeight: 700, fontSize: size, letterSpacing: 6, textTransform: "uppercase", color, background: bg, padding: "6px 18px 2px", display: "inline-block" }}>{children}</span>
);

export const Big: React.FC<{ children: React.ReactNode; size?: number; color?: string; glow?: string; style?: React.CSSProperties }> = ({ children, size = 200, color = "#fff", glow, style }) => (
  <div style={{ fontFamily: FONT_DISPLAY, fontSize: size, lineHeight: 0.86, color, letterSpacing: 2, textShadow: `0 10px 30px rgba(0,0,0,0.6)${glow ? `, 0 0 60px ${glow}` : ""}`, ...style }}>{children}</div>
);

/** Contador animado (enteros). */
export const Counter: React.FC<{ t: number; a: number; b: number; from: number; to: number; style?: React.CSSProperties }> = ({ t, a, b, from, to, style }) => {
  const v = Math.round(from + (to - from) * easeOutCubic(prog(t, a, b)));
  return <span style={{ fontVariantNumeric: "tabular-nums", ...style }}>{v}</span>;
};
