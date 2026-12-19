import React from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Cam, Env, Fog, LightBeam } from "../three/common";
import { Bison } from "../three/Animals";
import { Field, Particles, Burst } from "../three/World";
import { cue } from "../lib/cues";
import { C, FONT_COND, FONT_DISPLAY } from "../lib/theme";
import { easeInExpo, easeOutBack, easeOutExpo, lerp, prog, rng, shake, useTime } from "../lib/time";
import { Kicker, Reveal } from "../overlays/Text";

export const S4Bison: React.FC = () => {
  const t = useTime();
  const L = t - 18;
  const shot = L < 2 ? 0 : L < 4 ? 1 : L < 6 ? 2 : L < 8 ? 3 : 4;
  const x = lerp(-30, 30, L / 10);
  const phase = L * 1.7;
  const charge = easeInExpo(prog(L, 8.4, 10));
  const cams: { pos: [number, number, number]; look: [number, number, number]; fov: number }[] = [
    { pos: [x + 5, 3, 20], look: [x + 1, 3.2, 0], fov: 44 },               // travelling lateral
    { pos: [x + 18, 2.2, 8], look: [x + 1, 3.4, 0], fov: 40 },               // frontal bajo
    { pos: [x - 5, 13, 22], look: [x + 3, 2, 0], fov: 46 },               // grúa alta
    { pos: [x + 11, 4.5, 7], look: [x + 3, 3.4, 0], fov: 34 },          // primer plano cabeza
    { pos: [x + lerp(18, 7, charge), 2.4, 0.6], look: [x + 3, 3.2, 0], fov: lerp(40, 70, charge) }, // embestida
  ];
  const c = cams[shot];
  const hoof = Math.max(0, Math.sin(phase * Math.PI * 2)) ** 6;
  const sh = shake(t, 0.04 + hoof * 0.06 + charge * 0.4);
  return (
    <AbsoluteFill>
      <ThreeCanvas width={1080} height={1920} camera={{ fov: 44, position: [0, 3, 12] }}>
        <color attach="background" args={["#0a1224"]} />
        <Fog color="#0d1830" near={10} far={90} />
        <Env intensity={0.35} />
        <Cam pos={[c.pos[0] + sh.x, c.pos[1] + sh.y, c.pos[2]]} look={c.look} fov={c.fov} />
        <hemisphereLight args={["#b9d2ff", "#1a2232", 0.7]} />
        <directionalLight position={[-10, 25, 15]} intensity={3} color="#e8f0ff" />
        <directionalLight position={[20, 6, -12]} intensity={1.6} color={C.bufRed} />
        <directionalLight position={[-20, 6, -12]} intensity={1.8} color={C.bufBlue} />
        <group>
          <Field left={C.bufBlue} right={C.bufRed} />
          {/* capa de nieve sobre el césped */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}><planeGeometry args={[170, 100]} /><meshStandardMaterial color="#dfe8f5" transparent opacity={0.42} roughness={0.7} /></mesh>
        </group>
        <group position={[x, 0, 0]} scale={2.4}>
          <Bison phase={phase} rim={C.bufBlue} />
        </group>
        {/* nieve levantada por las pezuñas */}
        {[...Array(6)].map((_, i) => { const t0 = 18 + i * 1.6; const k = prog(t, t0, t0 + 1.4); return k > 0 && k < 1 ? <Burst key={i} k={k} origin={[lerp(-30, 30, (t0 - 18) / 10) - 1, 0.2, 0]} color="#eef4ff" count={260} speed={7} size={0.18} seed={40 + i} gravity={5} /> : null; })}
        <Particles t={t} count={3500} area={[70, 30, 50]} center={[x, 14, 0]} color="#ffffff" size={0.16} fall={3.2} drift={1.1} seed={8} />
        <Particles t={t} count={900} area={[30, 14, 20]} center={[x, 6, 3]} color="#ffffff" size={0.32} fall={4.5} drift={1.5} seed={9} opacity={0.7} />
        <LightBeam position={[x - 18, 40, -30]} target={[x, 0, 0]} opacity={0.12} length={60} radius={10} color="#d8e6ff" />
        <LightBeam position={[x + 18, 40, -30]} target={[x, 0, 0]} opacity={0.1} length={60} radius={10} color="#ffd0d0" />
      </ThreeCanvas>
      <Reveal t={t} a={18.25} b={cue("s4", "Perdía") - 0.2} style={{ top: 180, left: 70 }}>
        <Kicker bg={C.bufRed} color="#fff">Buffalo · Semana 14 · en Green Bay</Kicker>
      </Reveal>
      <Scoreboard t={t} />
    </AbsoluteFill>
  );
};

/** Dígito de marcador electrónico que "gira" como una ruleta y se detiene en el valor final.
 *  Durante el giro los números son aleatorios (no representan anotaciones reales). */
const Digits: React.FC<{ t: number; from: number; to: number; a: number; b: number; color: string; seed: number }> = ({ t, from, to, a, b, color, seed }) => {
  let v = from;
  if (t >= b) v = to; else if (t > a) { const r = rng(seed + Math.floor(t * 30)); v = Math.floor(r() * 99); }
  const spinning = t > a && t < b;
  return (
    <span style={{ fontFamily: FONT_DISPLAY, fontSize: 230, lineHeight: 0.9, color, minWidth: 230, display: "inline-block", textAlign: "center", fontVariantNumeric: "tabular-nums",
      textShadow: `0 0 18px ${color}, 0 0 50px ${color}99`, filter: spinning ? "blur(9px)" : "none", opacity: spinning ? 0.55 : 1, transform: spinning ? `translateY(${((t * 40) % 1) * 30 - 15}px) scaleY(1.25)` : "none" }}>{String(v).padStart(2, "0")}</span>
  );
};

/** Marcador enganchado a la voz: aparece con "Perdía", gira con "terminó" y se fija en "cuarenta". */
export const scoreCues = () => ({ show: cue("s4", "Perdía") - 0.2, spin: cue("s4", "contra"), land: cue("s4", "40") + 0.1 });

const Scoreboard: React.FC<{ t: number }> = ({ t }) => {
  const { show, spin, land } = scoreCues();
  if (t < show) return null;
  const k = easeOutExpo(prog(t, show, show + 0.5));
  const flash = 1 - prog(t, land, land + 0.5);
  const final = t >= land;
  const pulse = 0.5 + 0.5 * Math.sin(t * 12);
  return (
    <>
      <div style={{ position: "absolute", top: 300, left: 60, right: 60, transform: `perspective(1400px) rotateX(${(1 - k) * 70}deg) scale(${0.8 + k * 0.2})`, opacity: k, transformOrigin: "top center" }}>
        <div style={{ background: "repeating-linear-gradient(0deg, #05060a 0 5px, #0b0d14 5px 7px), #05060a", border: "6px solid #1b1f2a", borderRadius: 12, boxShadow: `0 30px 80px rgba(0,0,0,0.75), 0 0 ${final ? 120 * flash + 40 : 30}px ${final ? C.yellow : "#ff2a2a"}55`, padding: "26px 30px 18px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: FONT_COND, fontWeight: 700, fontSize: 46, letterSpacing: 6, color: final ? C.yellow : "#ff5a5a" }}>
            <span>{final ? "FINAL" : "3ER CUARTO"}</span>
            <span style={{ opacity: final ? 1 : pulse }}>{final ? "REMONTADA" : "▼ 17"}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 10 }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontFamily: FONT_DISPLAY, fontSize: 88, color: "#fff", background: `linear-gradient(90deg, ${C.bufBlue}, ${C.bufRed})`, padding: "4px 24px 0" }}>BUF</div>
              <Digits t={t} from={13} to={40} a={spin} b={land} color={final ? C.yellow : "#ff9b3d"} seed={100} />
            </div>
            <span style={{ fontFamily: FONT_DISPLAY, fontSize: 120, color: "#3a4152" }}>-</span>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontFamily: FONT_DISPLAY, fontSize: 88, color: "#fff", background: "linear-gradient(90deg, #1f3d2b, #c9a227)", padding: "4px 24px 0" }}>GB</div>
              <Digits t={t} from={30} to={37} a={spin} b={land - 0.12} color="#ff9b3d" seed={200} />
            </div>
          </div>
        </div>
      </div>
      {final && (
        <div style={{ position: "absolute", top: 860, left: 0, right: 0, textAlign: "center", transform: `scale(${easeOutBack(prog(t, land + 0.15, land + 0.5))})` }}>
          <span style={{ fontFamily: FONT_COND, fontWeight: 800, fontStyle: "italic", fontSize: 84, color: C.ink, background: C.yellow, padding: "8px 34px 0", boxShadow: "0 20px 50px rgba(0,0,0,0.6)" }}>REMONTADA DE 17 PUNTOS</span>
        </div>
      )}
    </>
  );
};
