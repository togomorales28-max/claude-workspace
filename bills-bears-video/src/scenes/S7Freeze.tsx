import React from "react";
import { AbsoluteFill } from "remotion";
import { ClashWorld } from "./S6Clash";
import { S1Intro } from "./S1Intro";
import { C, FONT_COND, FONT_DISPLAY } from "../lib/theme";
import { easeInOutCubic, easeOutBack, easeOutExpo, lerp, prog, useTime } from "../lib/time";

/** Cuenta regresiva: 5 → 1, un número por segundo. */
export const COUNT_START = 44.6;

export const S7Freeze: React.FC = () => {
  const t = useTime();
  const L = t - 44;
  const push = easeInOutCubic(prog(L, 0, 6));
  const split = easeOutExpo(prog(t, 44.05, 44.6));
  const n = 5 - Math.floor(t - COUNT_START);
  const within = (t - COUNT_START) % 1;
  const loopK = prog(t, 49.35, 49.85); // cierre: vuelta al balón del inicio
  return (
    <AbsoluteFill>
      <ClashWorld t={t} freeze={44.0} cam={{ pos: [lerp(0, 0, push), lerp(0.8, 1.6, push), lerp(14, 10.5, push)], look: [0, 4.4, 0], fov: 50 }} />
      {/* pantalla dividida con los colores de cada equipo */}
      <AbsoluteFill style={{ clipPath: `polygon(0 0, ${lerp(0, 58, split)}% 0, ${lerp(0, 42, split)}% 100%, 0 100%)`, background: `linear-gradient(160deg, ${C.bufBlue}cc, ${C.bufBlueDeep}99 50%, ${C.bufRed}bb)`, mixBlendMode: "hard-light" }} />
      <AbsoluteFill style={{ clipPath: `polygon(${lerp(100, 58, split)}% 0, 100% 0, 100% 100%, ${lerp(100, 42, split)}% 100%)`, background: `linear-gradient(200deg, ${C.chiOrange}bb, ${C.chiNavy}cc 55%, ${C.chiNavyLight}cc)`, mixBlendMode: "hard-light" }} />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <line x1={1080 * 0.58} y1={0} x2={1080 * 0.42} y2={1920} stroke="#fff" strokeWidth={8} opacity={split} style={{ filter: "drop-shadow(0 0 18px #fff)" }} />
      </svg>
      {/* textos */}
      <div style={{ position: "absolute", top: 170, left: 0, right: 0, textAlign: "center", opacity: split }}>
        <div style={{ fontFamily: FONT_COND, fontWeight: 700, fontSize: 46, letterSpacing: 8, color: "#fff" }}>DEJA TU PREDICCIÓN</div>
      </div>
      <div style={{ position: "absolute", top: 230, left: 50, transform: `translateX(${(1 - split) * -400}px)` }}>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 170, color: "#fff", lineHeight: 0.85, textShadow: `0 0 40px ${C.bufBlue}` }}>BUFFALO</div>
      </div>
      <div style={{ position: "absolute", top: 480, right: 50, transform: `translateX(${(1 - split) * 400}px)` }}>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 170, color: "#fff", lineHeight: 0.85, textShadow: `0 0 40px ${C.chiOrange}` }}>CHICAGO</div>
      </div>
      <div style={{ position: "absolute", top: 385, left: 0, right: 0, textAlign: "center", fontFamily: FONT_COND, fontWeight: 800, fontStyle: "italic", fontSize: 90, color: C.yellow, transform: `scale(${easeOutBack(prog(t, 44.3, 44.7))})` }}>¿O?</div>
      {/* cuenta regresiva */}
      {t >= COUNT_START && n >= 1 && (
        <div style={{ position: "absolute", top: 700, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          <div style={{ position: "relative", width: 300, height: 300 }}>
            <svg width={300} height={300} style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }}>
              <circle cx={150} cy={150} r={130} fill="rgba(5,8,14,0.7)" stroke="rgba(255,255,255,0.15)" strokeWidth={14} />
              <circle cx={150} cy={150} r={130} fill="none" stroke={C.yellow} strokeWidth={14} strokeLinecap="round" strokeDasharray={2 * Math.PI * 130} strokeDashoffset={2 * Math.PI * 130 * within} />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_DISPLAY, fontSize: 230, color: "#fff", paddingTop: 20, transform: `scale(${1.35 - 0.35 * easeOutExpo(prog(within, 0, 0.35))})`, textShadow: "0 0 40px rgba(255,214,10,0.6)" }}>{n}</div>
          </div>
        </div>
      )}
      {t > 46.4 && t < 49.4 && (
        <div style={{ position: "absolute", top: 1060, left: 0, right: 0, textAlign: "center", opacity: prog(t, 46.4, 46.7) }}>
          <span style={{ fontFamily: FONT_COND, fontWeight: 700, fontSize: 46, letterSpacing: 4, color: C.ink, background: C.yellow, padding: "6px 22px 0" }}>+ EL MARCADOR EXACTO EN COMENTARIOS</span>
        </div>
      )}
      {/* vuelta al inicio para un bucle perfecto */}
      {loopK > 0 && (
        <AbsoluteFill style={{ opacity: Math.min(1, loopK * 1.6) }}>
          <S1Intro at={t - 50} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
