import React from "react";
import captions from "../data/captions.json";
import { C, FONT_COND } from "../lib/theme";
import { easeOutBack, prog, useTime } from "../lib/time";

type W = { t: string; s: number; hl: boolean };
type B = { scene: string; start: number; end: number; words: W[] };

/** Subtítulos dinámicos: bloques de ≤4 palabras, entrada palabra a palabra, cifras en amarillo. */
export const Captions: React.FC = () => {
  const t = useTime();
  const blocks = captions.blocks as B[];
  const i = blocks.findIndex((b, k) => t >= b.start - 0.04 && t < Math.min(b.end + 0.35, blocks[k + 1]?.start ?? 99));
  if (i < 0) return null;
  const b = blocks[i];
  const top = b.scene === "s7" ? 1300 : 1210;
  return (
    <div style={{ position: "absolute", left: 70, right: 150, top, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 22px" }}>
      {b.words.map((w, k) => {
        const p = prog(t, w.s - 0.05, w.s + 0.13);
        const pop = easeOutBack(p);
        const active = t >= w.s && (k === b.words.length - 1 || t < b.words[k + 1].s);
        return (
          <span key={k} style={{
            fontFamily: FONT_COND, fontWeight: 800, fontStyle: "italic", fontSize: w.hl ? 104 : 92, lineHeight: 1.08,
            textTransform: "uppercase", letterSpacing: 1,
            color: w.hl ? C.yellow : active ? "#ffffff" : "#e8ecf3",
            opacity: p, transform: `translateY(${(1 - pop) * 40}px) scale(${0.7 + pop * 0.3 + (active ? 0.04 : 0)})`,
            display: "inline-block",
            textShadow: `0 6px 0 rgba(0,0,0,0.55), 0 0 28px rgba(0,0,0,0.65)${w.hl ? `, 0 0 40px ${C.yellow}55` : ""}`,
            WebkitTextStroke: "3px rgba(0,0,0,0.85)", paintOrder: "stroke fill",
          }}>{w.t}</span>
        );
      })}
    </div>
  );
};
